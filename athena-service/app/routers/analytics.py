from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, timedelta
from ..database import get_db
from ..services.metrics_aggregator import MetricsAggregator
from ..services.sentiment_analyzer import SentimentAnalyzer
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/productivity-health-check")
async def get_productivity_health_check(
    week_start: Optional[str] = Query(None, description="Week start date (YYYY-MM-DD)"),
    user_id: Optional[int] = Query(None, description="Filter by user ID"),
    db: Session = Depends(get_db)
):
    """
    Get weekly productivity health check metrics
    """
    try:
        aggregator = MetricsAggregator(db)
        
        if week_start:
            week_date = datetime.strptime(week_start, "%Y-%m-%d").date()
        else:
            # Default to current week
            today = datetime.now().date()
            week_date = today - timedelta(days=today.weekday())
        
        metrics = aggregator.get_productivity_health_check(week_date, user_id)
        return metrics
    except Exception as e:
        logger.error(f"Error fetching productivity health check: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/collaboration-graph")
async def get_collaboration_graph(
    week_start: Optional[str] = Query(None, description="Week start date (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """
    Get collaboration graph data showing team interactions
    """
    try:
        aggregator = MetricsAggregator(db)
        
        if week_start:
            week_date = datetime.strptime(week_start, "%Y-%m-%d").date()
        else:
            today = datetime.now().date()
            week_date = today - timedelta(days=today.weekday())
        
        graph_data = aggregator.get_collaboration_graph(week_date)
        return graph_data
    except Exception as e:
        logger.error(f"Error fetching collaboration graph: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sentiment-trends")
async def get_sentiment_trends(
    days: int = Query(30, ge=1, le=365, description="Number of days to analyze"),
    user_id: Optional[int] = Query(None, description="Filter by user ID"),
    db: Session = Depends(get_db)
):
    """
    Get sentiment trends over time
    """
    try:
        analyzer = SentimentAnalyzer(db)
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        trends = analyzer.get_sentiment_trends(start_date, end_date, user_id)
        return trends
    except Exception as e:
        logger.error(f"Error fetching sentiment trends: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/action-items")
async def get_action_items(
    status: Optional[str] = Query(None, description="Filter by status"),
    assignee_id: Optional[int] = Query(None, description="Filter by assignee"),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Get extracted action items
    """
    try:
        from sqlalchemy import select
        from ..models.action_item import ActionItem
        
        query = select(ActionItem)
        
        if status:
            query = query.where(ActionItem.status == status)
        if assignee_id:
            query = query.where(ActionItem.assignee_id == assignee_id)
        
        query = query.order_by(ActionItem.created_at.desc()).limit(limit)
        
        result = db.execute(query)
        items = result.scalars().all()
        
        return [{
            "id": item.id,
            "message_id": item.message_id,
            "extracted_text": item.extracted_text,
            "assignee_id": item.assignee_id,
            "status": item.status,
            "due_date": item.due_date.isoformat() if item.due_date else None,
            "created_at": item.created_at.isoformat()
        } for item in items]
    except Exception as e:
        logger.error(f"Error fetching action items: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/decisions")
async def get_decisions(
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Get extracted decisions
    """
    try:
        from sqlalchemy import select
        from ..models.decision import Decision
        
        query = select(Decision).order_by(Decision.created_at.desc()).limit(limit)
        result = db.execute(query)
        decisions = result.scalars().all()
        
        return [{
            "id": decision.id,
            "message_id": decision.message_id,
            "decision_text": decision.decision_text,
            "participants": decision.participants,
            "created_at": decision.created_at.isoformat()
        } for decision in decisions]
    except Exception as e:
        logger.error(f"Error fetching decisions: {e}")
        raise HTTPException(status_code=500, detail=str(e))

