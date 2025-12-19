import logging
from datetime import datetime
from typing import Optional, List, Dict
from sqlalchemy.orm import Session
from sqlalchemy import select, func
from nltk.sentiment import SentimentIntensityAnalyzer
import nltk

from ..models.sentiment import SentimentAnalysis
from ..config import settings

logger = logging.getLogger(__name__)

# Download NLTK data if not present
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

try:
    nltk.data.find('vader_lexicon/vader_lexicon.zip')
except LookupError:
    nltk.download('vader_lexicon')


class SentimentAnalyzer:
    def __init__(self, db: Session):
        self.db = db
        self.sia = SentimentIntensityAnalyzer()
    
    def analyze_sentiment(self, text: str) -> Dict:
        """
        Analyze sentiment of a text string
        Returns: {
            'sentiment_score': float (-1 to 1),
            'emotion': str,
            'confidence': float
        }
        """
        if not text or not text.strip():
            return {
                'sentiment_score': 0.0,
                'emotion': 'neutral',
                'confidence': 0.0
            }
        
        scores = self.sia.polarity_scores(text)
        compound = scores['compound']
        
        # Determine emotion based on compound score
        if compound >= 0.5:
            emotion = 'joy'
        elif compound >= 0.1:
            emotion = 'positive'
        elif compound <= -0.5:
            emotion = 'stress'  # or 'frustration'
        elif compound <= -0.1:
            emotion = 'negative'
        else:
            emotion = 'neutral'
        
        # Confidence is based on how far from neutral
        confidence = abs(compound)
        
        return {
            'sentiment_score': float(compound),
            'emotion': emotion,
            'confidence': float(confidence)
        }
    
    def analyze_message(self, message_id: int, message_text: str) -> Optional[SentimentAnalysis]:
        """
        Analyze sentiment of a message and store in database
        """
        try:
            # Check if analysis already exists
            existing = self.db.execute(
                select(SentimentAnalysis).where(SentimentAnalysis.message_id == message_id)
            ).scalar_one_or_none()
            
            if existing:
                return existing
            
            # Analyze sentiment
            result = self.analyze_sentiment(message_text)
            
            # Store in database
            analysis = SentimentAnalysis(
                message_id=message_id,
                sentiment_score=result['sentiment_score'],
                emotion=result['emotion'],
                confidence=result['confidence']
            )
            
            self.db.add(analysis)
            self.db.commit()
            self.db.refresh(analysis)
            
            return analysis
        except Exception as e:
            logger.error(f"Error analyzing message {message_id}: {e}")
            self.db.rollback()
            return None
    
    def get_sentiment_trends(
        self, 
        start_date: datetime, 
        end_date: datetime, 
        user_id: Optional[int] = None
    ) -> Dict:
        """
        Get sentiment trends over time
        """
        try:
            query = (
                select(
                    func.date(SentimentAnalysis.analyzed_at).label('date'),
                    func.avg(SentimentAnalysis.sentiment_score).label('avg_sentiment'),
                    func.count(SentimentAnalysis.id).label('count')
                )
                .where(SentimentAnalysis.analyzed_at >= start_date)
                .where(SentimentAnalysis.analyzed_at <= end_date)
                .group_by(func.date(SentimentAnalysis.analyzed_at))
                .order_by(func.date(SentimentAnalysis.analyzed_at))
            )
            
            if user_id:
                # Join with messages to filter by user
                from sqlalchemy import text
                query = text("""
                    SELECT 
                        DATE(sa.analyzed_at) as date,
                        AVG(sa.sentiment_score) as avg_sentiment,
                        COUNT(sa.id) as count
                    FROM sentiment_analyses sa
                    JOIN messages m ON sa.message_id = m.id
                    WHERE sa.analyzed_at >= :start_date
                      AND sa.analyzed_at <= :end_date
                      AND (m.sender_id = :user_id OR m.receiver_id = :user_id)
                    GROUP BY DATE(sa.analyzed_at)
                    ORDER BY DATE(sa.analyzed_at)
                """)
                result = self.db.execute(query, {
                    'start_date': start_date,
                    'end_date': end_date,
                    'user_id': user_id
                })
            else:
                result = self.db.execute(query)
            
            trends = []
            for row in result:
                trends.append({
                    'date': row.date.isoformat() if hasattr(row.date, 'isoformat') else str(row.date),
                    'avg_sentiment': float(row.avg_sentiment) if row.avg_sentiment else 0.0,
                    'count': row.count
                })
            
            return {
                'trends': trends,
                'start_date': start_date.isoformat(),
                'end_date': end_date.isoformat()
            }
        except Exception as e:
            logger.error(f"Error getting sentiment trends: {e}")
            return {'trends': [], 'start_date': start_date.isoformat(), 'end_date': end_date.isoformat()}
    
    def calculate_burnout_risk(self, user_id: int, days: int = 30) -> float:
        """
        Calculate burnout risk based on sentiment patterns
        Higher negative sentiment and stress indicators = higher risk
        Returns: 0-100 score
        """
        try:
            from datetime import timedelta
            from sqlalchemy import text
            
            end_date = datetime.now()
            start_date = end_date - timedelta(days=days)
            
            query = text("""
                SELECT 
                    AVG(CASE WHEN sa.sentiment_score < -0.3 THEN ABS(sa.sentiment_score) ELSE 0 END) as negative_intensity,
                    COUNT(CASE WHEN sa.emotion IN ('stress', 'frustration') THEN 1 END)::float / NULLIF(COUNT(*), 0) as stress_ratio,
                    COUNT(*) as total_messages
                FROM sentiment_analyses sa
                JOIN messages m ON sa.message_id = m.id
                WHERE sa.analyzed_at >= :start_date
                  AND sa.analyzed_at <= :end_date
                  AND (m.sender_id = :user_id OR m.receiver_id = :user_id)
            """)
            
            result = self.db.execute(query, {
                'start_date': start_date,
                'end_date': end_date,
                'user_id': user_id
            }).fetchone()
            
            if not result or result.total_messages == 0:
                return 0.0
            
            negative_intensity = float(result.negative_intensity) if result.negative_intensity else 0.0
            stress_ratio = float(result.stress_ratio) if result.stress_ratio else 0.0
            
            # Calculate risk score (0-100)
            # Higher negative intensity and stress ratio = higher risk
            risk_score = min(100, (negative_intensity * 50) + (stress_ratio * 50))
            
            return risk_score
        except Exception as e:
            logger.error(f"Error calculating burnout risk for user {user_id}: {e}")
            return 0.0

