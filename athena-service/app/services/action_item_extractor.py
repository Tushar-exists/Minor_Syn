import logging
import json
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from sqlalchemy import select, text
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.prompts import ChatPromptTemplate
from langchain.output_parsers import PydanticOutputParser
from pydantic import BaseModel, Field

from ..models.action_item import ActionItem
from ..prompts.extraction_prompts import ACTION_ITEM_EXTRACTION_PROMPT
from ..config import settings

logger = logging.getLogger(__name__)


class ActionItemModel(BaseModel):
    text: str = Field(description="The action item text")
    assignee: Optional[str] = Field(None, description="Who should do it")
    due_date: Optional[str] = Field(None, description="Due date in YYYY-MM-DD format")
    confidence: float = Field(description="Confidence score 0-1")


class ActionItemsResponse(BaseModel):
    action_items: List[ActionItemModel]


class ActionItemExtractor:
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
            logger.warning("Gemini API key not set. Action item extraction will use fallback method.")
    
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
        """Extract action items using LLM"""
        if not self.llm:
            return []
        
        try:
            prompt = ChatPromptTemplate.from_template(ACTION_ITEM_EXTRACTION_PROMPT)
            
            chain = prompt | self.llm
            
            response = chain.invoke({
                "message": message,
                "context": context
            })
            
            # Parse JSON response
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
            
            return data.get('action_items', [])
        except Exception as e:
            logger.error(f"Error extracting with LLM: {e}")
            return []
    
    def _simple_extraction(self, message: str) -> List[Dict]:
        """Fallback simple extraction using keyword matching"""
        action_items = []
        keywords = [
            "need to", "should do", "will do", "must do", "have to",
            "can you", "could you", "please do", "let's", "we should"
        ]
        
        message_lower = message.lower()
        for keyword in keywords:
            if keyword in message_lower:
                # Simple extraction - take sentence containing keyword
                sentences = message.split('.')
                for sentence in sentences:
                    if keyword in sentence.lower():
                        action_items.append({
                            'text': sentence.strip(),
                            'assignee': None,
                            'due_date': None,
                            'confidence': 0.5
                        })
                        break
        
        return action_items
    
    def _find_user_by_name(self, name: str) -> Optional[int]:
        """Find user ID by name"""
        try:
            query = text("SELECT id FROM users WHERE LOWER(name) = LOWER(:name) LIMIT 1")
            result = self.db.execute(query, {'name': name})
            row = result.fetchone()
            return row[0] if row else None
        except Exception as e:
            logger.error(f"Error finding user by name: {e}")
            return None
    
    def extract_action_items(
        self, 
        message_id: int, 
        message_text: str, 
        sender_id: int, 
        receiver_id: int
    ) -> List[ActionItem]:
        """
        Extract action items from a message and store in database
        """
        try:
            # Check if already extracted
            existing = self.db.execute(
                select(ActionItem).where(ActionItem.message_id == message_id)
            ).scalars().all()
            
            if existing:
                return existing
            
            # Get conversation context
            context = self._get_conversation_context(message_id, sender_id, receiver_id)
            
            # Extract action items
            if self.llm:
                items_data = self._extract_with_llm(message_text, context)
            else:
                items_data = self._simple_extraction(message_text)
            
            action_items = []
            for item_data in items_data:
                assignee_id = None
                if item_data.get('assignee'):
                    assignee_id = self._find_user_by_name(item_data['assignee'])
                
                # Parse due_date if present
                due_date = None
                if item_data.get('due_date'):
                    try:
                        from datetime import datetime
                        due_date = datetime.strptime(item_data['due_date'], "%Y-%m-%d")
                    except:
                        pass
                
                action_item = ActionItem(
                    message_id=message_id,
                    extracted_text=item_data['text'],
                    assignee_id=assignee_id,
                    due_date=due_date,
                    confidence=item_data.get('confidence', 0.5)
                )
                
                self.db.add(action_item)
                action_items.append(action_item)
            
            if action_items:
                self.db.commit()
                for item in action_items:
                    self.db.refresh(item)
            
            return action_items
        except Exception as e:
            logger.error(f"Error extracting action items from message {message_id}: {e}")
            self.db.rollback()
            return []

