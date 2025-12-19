import logging
import json
from typing import List, Dict
from sqlalchemy.orm import Session
from sqlalchemy import select, text
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field

from ..models.decision import Decision
from ..prompts.extraction_prompts import DECISION_EXTRACTION_PROMPT
from ..config import settings

logger = logging.getLogger(__name__)


class DecisionModel(BaseModel):
    decision_text: str = Field(description="What was decided")
    participants: List[str] = Field(description="Who was involved")
    confidence: float = Field(description="Confidence score 0-1")


class DecisionsResponse(BaseModel):
    decisions: List[DecisionModel]


class DecisionExtractor:
    def __init__(self, db: Session):
        self.db = db
        if settings.gemini_api_key:
            self.llm = ChatGoogleGenerativeAI(
                model="gemini-pro",
                temperature=0,
                google_api_key=settings.gemini_api_key
            )
        else:
            self.llm = None
            logger.warning("Gemini API key not set. Decision extraction will use fallback method.")
    
    def _get_conversation_context(self, message_id: int, sender_id: int, receiver_id: int, limit: int = 5) -> str:
        """Get recent conversation context"""
        try:
            query = text("""
                SELECT m.message, u.name as sender_name
                FROM messages m
                JOIN users u ON m.sender_id = u.id
                WHERE ((m.sender_id = :sender_id AND m.receiver_id = :receiver_id)
                   OR (m.sender_id = :receiver_id AND m.receiver_id = :sender_id))
                  AND m.id <= :message_id
                ORDER BY m.created_at DESC
                LIMIT :limit
            """)
            
            result = self.db.execute(query, {
                'sender_id': sender_id,
                'receiver_id': receiver_id,
                'message_id': message_id,
                'limit': limit
            })
            
            messages = []
            for row in result:
                messages.append(f"{row.sender_name}: {row.message}")
            
            return "\n".join(reversed(messages))
        except Exception as e:
            logger.error(f"Error getting conversation context: {e}")
            return ""
    
    def _extract_with_llm(self, message: str, context: str) -> List[Dict]:
        """Extract decisions using LLM"""
        if not self.llm:
            return []
        
        try:
            prompt = ChatPromptTemplate.from_template(DECISION_EXTRACTION_PROMPT)
            
            chain = prompt | self.llm
            
            response = chain.invoke({
                "message": message,
                "context": context
            })
            
            content = response.content if hasattr(response, 'content') else str(response)
            
            # Clean up markdown if present
            content = content.strip()
            if content.startswith('```json'):
                content = content.replace('```json', '').replace('```', '').strip()
            elif content.startswith('```'):
                content = content.replace('```', '').strip()
            
            # Extract JSON if there's extra text
            import re
            json_match = re.search(r'\{[\s\S]*\}', content)
            if json_match:
                content = json_match.group(0)
            
            data = json.loads(content)
            
            return data.get('decisions', [])
        except Exception as e:
            logger.error(f"Error extracting with LLM: {e}")
            return []
    
    def _find_user_ids_by_names(self, names: List[str]) -> List[int]:
        """Find user IDs by names"""
        if not names:
            return []
        
        try:
            placeholders = ','.join([f":name_{i}" for i in range(len(names))])
            query = text(f"""
                SELECT id FROM users 
                WHERE LOWER(name) IN ({placeholders})
            """)
            
            params = {f'name_{i}': name.lower() for i, name in enumerate(names)}
            result = self.db.execute(query, params)
            
            return [row[0] for row in result]
        except Exception as e:
            logger.error(f"Error finding user IDs: {e}")
            return []
    
    def extract_decisions(
        self,
        message_id: int,
        message_text: str,
        sender_id: int,
        receiver_id: int
    ) -> List[Decision]:
        """
        Extract decisions from a message and store in database
        """
        try:
            # Check if already extracted
            existing = self.db.execute(
                select(Decision).where(Decision.message_id == message_id)
            ).scalars().all()
            
            if existing:
                return existing
            
            # Get conversation context
            context = self._get_conversation_context(message_id, sender_id, receiver_id)
            
            # Extract decisions
            decisions_data = self._extract_with_llm(message_text, context) if self.llm else []
            
            decisions = []
            for decision_data in decisions_data:
                # Find participant IDs
                participants = []
                if decision_data.get('participants'):
                    participant_names = decision_data['participants']
                    participants = self._find_user_ids_by_names(participant_names)
                    # Always include sender and receiver
                    if sender_id not in participants:
                        participants.append(sender_id)
                    if receiver_id not in participants:
                        participants.append(receiver_id)
                else:
                    participants = [sender_id, receiver_id]
                
                decision = Decision(
                    message_id=message_id,
                    decision_text=decision_data['decision_text'],
                    participants=participants,
                    confidence=decision_data.get('confidence', 0.5)
                )
                
                self.db.add(decision)
                decisions.append(decision)
            
            if decisions:
                self.db.commit()
                for decision in decisions:
                    self.db.refresh(decision)
            
            return decisions
        except Exception as e:
            logger.error(f"Error extracting decisions from message {message_id}: {e}")
            self.db.rollback()
            return []

