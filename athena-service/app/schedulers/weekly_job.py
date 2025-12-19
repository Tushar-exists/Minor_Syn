import logging
from datetime import date, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from ..database import SessionLocal
from ..services.metrics_aggregator import MetricsAggregator

logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler()


def aggregate_weekly_metrics_job():
    """Job to run weekly aggregation"""
    db = None
    try:
        db = SessionLocal()
        aggregator = MetricsAggregator(db)
        
        # Aggregate for last week
        today = date.today()
        last_monday = today - timedelta(days=today.weekday() + 7)
        
        logger.info(f"Running weekly aggregation for week starting {last_monday}")
        aggregator.aggregate_weekly_metrics(last_monday)
        
    except Exception as e:
        logger.error(f"Error in weekly aggregation job: {e}", exc_info=True)
    finally:
        if db:
            db.close()


def start_scheduler():
    """Start the weekly aggregation scheduler"""
    try:
        # Run every Monday at 2 AM
        scheduler.add_job(
            aggregate_weekly_metrics_job,
            trigger=CronTrigger(day_of_week='mon', hour=2, minute=0),
            id='weekly_aggregation',
            name='Weekly Metrics Aggregation',
            replace_existing=True
        )
        
        scheduler.start()
        logger.info("Weekly aggregation scheduler started")
    except Exception as e:
        logger.error(f"Error starting scheduler: {e}", exc_info=True)

