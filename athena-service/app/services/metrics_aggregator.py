import logging
from datetime import date, timedelta
from typing import Optional, Dict, List
from sqlalchemy.orm import Session
from sqlalchemy import select, func, text
from ..models.team_metrics import TeamMetrics
from ..models.collaboration_graph import CollaborationGraph
from ..services.sentiment_analyzer import SentimentAnalyzer

logger = logging.getLogger(__name__)


class MetricsAggregator:
    def __init__(self, db: Session):
        self.db = db
        self.sentiment_analyzer = SentimentAnalyzer(db)
    
    def get_productivity_health_check(self, week_start: date, user_id: Optional[int] = None) -> Dict:
        """
        Get productivity health check metrics for a week
        """
        try:
            if user_id:
                query = select(TeamMetrics).where(
                    TeamMetrics.week_start == week_start,
                    TeamMetrics.user_id == user_id
                )
            else:
                query = select(TeamMetrics).where(TeamMetrics.week_start == week_start)
            
            result = self.db.execute(query)
            metrics_list = result.scalars().all()
            
            if not metrics_list:
                # Try to aggregate if no pre-computed metrics exist
                return self._compute_weekly_metrics(week_start, user_id)
            
            if user_id and metrics_list:
                metric = metrics_list[0]
                return {
                    'week_start': week_start.isoformat(),
                    'user_id': user_id,
                    'productivity_score': float(metric.productivity_score) if metric.productivity_score else None,
                    'engagement_score': float(metric.engagement_score) if metric.engagement_score else None,
                    'burnout_risk': float(metric.burnout_risk) if metric.burnout_risk else None,
                    'message_count': metric.message_count,
                    'avg_sentiment': float(metric.avg_sentiment) if metric.avg_sentiment else None
                }
            else:
                # Aggregate all users
                return {
                    'week_start': week_start.isoformat(),
                    'users': [
                        {
                            'user_id': m.user_id,
                            'productivity_score': float(m.productivity_score) if m.productivity_score else None,
                            'engagement_score': float(m.engagement_score) if m.engagement_score else None,
                            'burnout_risk': float(m.burnout_risk) if m.burnout_risk else None,
                            'message_count': m.message_count,
                            'avg_sentiment': float(m.avg_sentiment) if m.avg_sentiment else None
                        }
                        for m in metrics_list
                    ]
                }
        except Exception as e:
            logger.error(f"Error getting productivity health check: {e}")
            return {'week_start': week_start.isoformat(), 'error': str(e)}
    
    def _compute_weekly_metrics(self, week_start: date, user_id: Optional[int] = None) -> Dict:
        """Compute weekly metrics on the fly"""
        try:
            week_end = week_start + timedelta(days=7)
            
            query = text("""
                SELECT 
                    u.id as user_id,
                    COUNT(m.id) as message_count,
                    AVG(sa.sentiment_score) as avg_sentiment
                FROM users u
                LEFT JOIN messages m ON (m.sender_id = u.id OR m.receiver_id = u.id)
                    AND m.created_at >= :week_start
                    AND m.created_at < :week_end
                LEFT JOIN sentiment_analyses sa ON sa.message_id = m.id
                WHERE (:user_id IS NULL OR u.id = :user_id)
                GROUP BY u.id
            """)
            
            result = self.db.execute(query, {
                'week_start': week_start,
                'week_end': week_end,
                'user_id': user_id
            })
            
            metrics = []
            for row in result:
                burnout_risk = self.sentiment_analyzer.calculate_burnout_risk(row.user_id, 30)
                
                # Simple productivity score based on message count and sentiment
                message_count = row.message_count or 0
                avg_sentiment = float(row.avg_sentiment) if row.avg_sentiment else 0.0
                
                productivity_score = min(100, (message_count * 2) + ((avg_sentiment + 1) * 50))
                engagement_score = min(100, message_count * 5) if message_count else 0
                
                metrics.append({
                    'user_id': row.user_id,
                    'productivity_score': round(productivity_score, 2),
                    'engagement_score': round(engagement_score, 2),
                    'burnout_risk': round(burnout_risk, 2),
                    'message_count': message_count,
                    'avg_sentiment': round(avg_sentiment, 4) if avg_sentiment else None
                })
            
            if user_id and metrics:
                return {
                    'week_start': week_start.isoformat(),
                    **metrics[0]
                }
            else:
                return {
                    'week_start': week_start.isoformat(),
                    'users': metrics
                }
        except Exception as e:
            logger.error(f"Error computing weekly metrics: {e}")
            return {'week_start': week_start.isoformat(), 'error': str(e)}
    
    def get_collaboration_graph(self, week_start: date) -> Dict:
        """
        Get collaboration graph data for a week
        """
        try:
            query = select(CollaborationGraph).where(
                CollaborationGraph.week_start == week_start
            )
            
            result = self.db.execute(query)
            graphs = result.scalars().all()
            
            if not graphs:
                # Compute on the fly
                return self._compute_collaboration_graph(week_start)
            
            nodes = set()
            edges = []
            
            for graph in graphs:
                nodes.add(graph.user1_id)
                nodes.add(graph.user2_id)
                edges.append({
                    'source': graph.user1_id,
                    'target': graph.user2_id,
                    'weight': graph.interaction_count,
                    'last_interaction': graph.last_interaction.isoformat() if graph.last_interaction else None
                })
            
            return {
                'week_start': week_start.isoformat(),
                'nodes': [{'id': node_id} for node_id in nodes],
                'edges': edges
            }
        except Exception as e:
            logger.error(f"Error getting collaboration graph: {e}")
            return {'week_start': week_start.isoformat(), 'nodes': [], 'edges': []}
    
    def _compute_collaboration_graph(self, week_start: date) -> Dict:
        """Compute collaboration graph on the fly"""
        try:
            week_end = week_start + timedelta(days=7)
            
            query = text("""
                SELECT 
                    LEAST(m.sender_id, m.receiver_id) as user1_id,
                    GREATEST(m.sender_id, m.receiver_id) as user2_id,
                    COUNT(*) as interaction_count,
                    MAX(m.created_at) as last_interaction
                FROM messages m
                WHERE m.created_at >= :week_start
                  AND m.created_at < :week_end
                  AND m.sender_id != m.receiver_id
                GROUP BY LEAST(m.sender_id, m.receiver_id), GREATEST(m.sender_id, m.receiver_id)
            """)
            
            result = self.db.execute(query, {
                'week_start': week_start,
                'week_end': week_end
            })
            
            nodes = set()
            edges = []
            
            for row in result:
                nodes.add(row.user1_id)
                nodes.add(row.user2_id)
                edges.append({
                    'source': row.user1_id,
                    'target': row.user2_id,
                    'weight': row.interaction_count,
                    'last_interaction': row.last_interaction.isoformat() if row.last_interaction else None
                })
            
            return {
                'week_start': week_start.isoformat(),
                'nodes': [{'id': node_id} for node_id in nodes],
                'edges': edges
            }
        except Exception as e:
            logger.error(f"Error computing collaboration graph: {e}")
            return {'week_start': week_start.isoformat(), 'nodes': [], 'edges': []}
    
    def aggregate_weekly_metrics(self, week_start: date):
        """
        Aggregate and store weekly metrics for all users
        Should be run as a scheduled job
        """
        try:
            logger.info(f"Aggregating weekly metrics for week starting {week_start}")
            
            # Delete existing metrics for this week
            self.db.execute(
                text("DELETE FROM team_metrics WHERE week_start = :week_start"),
                {'week_start': week_start}
            )
            
            # Compute and store metrics
            metrics_data = self._compute_weekly_metrics(week_start)
            
            if 'users' in metrics_data:
                for user_metrics in metrics_data['users']:
                    metric = TeamMetrics(
                        user_id=user_metrics['user_id'],
                        week_start=week_start,
                        productivity_score=user_metrics.get('productivity_score'),
                        engagement_score=user_metrics.get('engagement_score'),
                        burnout_risk=user_metrics.get('burnout_risk'),
                        message_count=user_metrics.get('message_count', 0),
                        avg_sentiment=user_metrics.get('avg_sentiment')
                    )
                    self.db.add(metric)
            
            # Aggregate collaboration graph
            self._aggregate_collaboration_graph(week_start)
            
            self.db.commit()
            logger.info(f"Successfully aggregated metrics for week {week_start}")
        except Exception as e:
            logger.error(f"Error aggregating weekly metrics: {e}")
            self.db.rollback()
    
    def _aggregate_collaboration_graph(self, week_start: date):
        """Aggregate collaboration graph for a week"""
        try:
            week_end = week_start + timedelta(days=7)
            
            # Delete existing
            self.db.execute(
                text("DELETE FROM collaboration_graphs WHERE week_start = :week_start"),
                {'week_start': week_start}
            )
            
            query = text("""
                INSERT INTO collaboration_graphs (user1_id, user2_id, interaction_count, last_interaction, week_start)
                SELECT 
                    LEAST(m.sender_id, m.receiver_id) as user1_id,
                    GREATEST(m.sender_id, m.receiver_id) as user2_id,
                    COUNT(*) as interaction_count,
                    MAX(m.created_at) as last_interaction,
                    :week_start
                FROM messages m
                WHERE m.created_at >= :week_start
                  AND m.created_at < :week_end
                  AND m.sender_id != m.receiver_id
                GROUP BY LEAST(m.sender_id, m.receiver_id), GREATEST(m.sender_id, m.receiver_id)
            """)
            
            self.db.execute(query, {
                'week_start': week_start,
                'week_end': week_end
            })
        except Exception as e:
            logger.error(f"Error aggregating collaboration graph: {e}")

