from sqlalchemy import Column, Integer, Text, DateTime, ForeignKey, Numeric, ARRAY
from sqlalchemy.sql import func
from ..database import Base


class Decision(Base):
    __tablename__ = "decisions"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(Integer, ForeignKey("messages.id", ondelete="CASCADE"), index=True)
    decision_text = Column(Text, nullable=False)
    participants = Column(ARRAY(Integer))
    confidence = Column(Numeric(5, 4), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

