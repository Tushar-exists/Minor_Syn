import logging
import pika
import json
from threading import Thread
from sqlalchemy.orm import Session
from ..database import SessionLocal
from ..services.sentiment_analyzer import SentimentAnalyzer
from ..services.action_item_extractor import ActionItemExtractor
from ..services.decision_extractor import DecisionExtractor
from ..config import settings

logger = logging.getLogger(__name__)

QUEUE_NAME = "message_analysis"
EXCHANGE_NAME = "synapse"


def process_message(ch, method, properties, body):
    """Process a message from RabbitMQ"""
    db: Session = None
    try:
        db = SessionLocal()
        
        message_data = json.loads(body.decode('utf-8'))
        logger.info(f"Processing message: {message_data.get('id')}")
        
        message_id = message_data.get('id')
        message_text = message_data.get('message')
        sender_id = message_data.get('sender_id')
        receiver_id = message_data.get('receiver_id')
        
        if not all([message_id, message_text, sender_id, receiver_id]):
            logger.warning(f"Incomplete message data: {message_data}")
            ch.basic_ack(delivery_tag=method.delivery_tag)
            return
        
        # Analyze sentiment (non-blocking if fails)
        try:
            sentiment_analyzer = SentimentAnalyzer(db)
            sentiment_analyzer.analyze_message(message_id, message_text)
        except Exception as e:
            logger.error(f"Error in sentiment analysis for message {message_id}: {e}")
            # Continue processing other steps
        
        # Extract action items (non-blocking if fails)
        try:
            action_extractor = ActionItemExtractor(db)
            action_extractor.extract_action_items(
                message_id, message_text, sender_id, receiver_id
            )
        except Exception as e:
            logger.error(f"Error extracting action items for message {message_id}: {e}")
            # Continue processing
        
        # Extract decisions (non-blocking if fails)
        try:
            decision_extractor = DecisionExtractor(db)
            decision_extractor.extract_decisions(
                message_id, message_text, sender_id, receiver_id
            )
        except Exception as e:
            logger.error(f"Error extracting decisions for message {message_id}: {e}")
            # Continue processing
        
        db.commit()
        ch.basic_ack(delivery_tag=method.delivery_tag)
        logger.info(f"Successfully processed message {message_id}")
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse message JSON: {e}")
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=False)
    except Exception as e:
        logger.error(f"Error processing message: {e}", exc_info=True)
        if db:
            db.rollback()
        # Reject and don't requeue if it's a processing error
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=False)
    finally:
        if db:
            db.close()


def start_consumers():
    """Start RabbitMQ consumers in background thread"""
    def consume():
        try:
            # Parse RabbitMQ URL
            import urllib.parse
            parsed = urllib.parse.urlparse(settings.rabbitmq_url)
            
            credentials = pika.PlainCredentials(
                settings.rabbitmq_user,
                settings.rabbitmq_pass
            )
            
            parameters = pika.ConnectionParameters(
                host=parsed.hostname or 'rabbitmq',
                port=parsed.port or 5672,
                credentials=credentials,
                virtual_host=parsed.path.lstrip('/') or '/'
            )
            
            connection = pika.BlockingConnection(parameters)
            channel = connection.channel()
            
            # Declare exchange
            channel.exchange_declare(exchange=EXCHANGE_NAME, exchange_type='topic', durable=True)
            
            # Declare queue
            channel.queue_declare(queue=QUEUE_NAME, durable=True)
            
            # Bind queue
            channel.queue_bind(
                exchange=EXCHANGE_NAME,
                queue=QUEUE_NAME,
                routing_key="message.created"
            )
            
            channel.basic_qos(prefetch_count=1)
            channel.basic_consume(
                queue=QUEUE_NAME,
                on_message_callback=process_message
            )
            
            logger.info("RabbitMQ consumer started. Waiting for messages...")
            channel.start_consuming()
            
        except Exception as e:
            logger.error(f"Error in RabbitMQ consumer: {e}", exc_info=True)
    
    # Start consumer in background thread
    consumer_thread = Thread(target=consume, daemon=True)
    consumer_thread.start()
    logger.info("RabbitMQ consumer thread started")

