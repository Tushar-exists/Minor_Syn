from sqlalchemy import Column, Integer, Numeric, Date, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func
from ..database import Base


class TeamMetrics(Base):
    __tablename__ = "team_metrics"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    week_start = Column(Date, nullable=False)
    productivity_score = Column(Numeric(5, 2), nullable=True)
    engagement_score = Column(Numeric(5, 2), nullable=True)
    burnout_risk = Column(Numeric(5, 2), nullable=True)  # 0-100
    message_count = Column(Integer, default=0)
    avg_sentiment = Column(Numeric(5, 4), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint('user_id', 'week_start', name='_user_week_uc'),
    )

