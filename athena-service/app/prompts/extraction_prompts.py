# Prompt templates for LLM-based extraction

ACTION_ITEM_EXTRACTION_PROMPT = """You are an AI assistant that extracts action items from chat messages. 
Analyze the following message and conversation context, then extract any action items mentioned.

Action items are tasks, to-dos, or commitments that someone needs to complete.
Look for phrases like: "I'll do X", "Can you do Y", "We need to Z", "Let's complete A", etc.

Message: {message}

Conversation Context (last 5 messages):
{context}

Extract all action items as a JSON array. For each action item, provide:
- text: The extracted action item text
- assignee: The name or identifier of who should do it (if mentioned), otherwise null
- due_date: Any mentioned date or deadline (in ISO format), otherwise null

Return ONLY valid JSON in this format:
{{
  "action_items": [
    {{
      "text": "action item description",
      "assignee": "name or null",
      "due_date": "YYYY-MM-DD or null",
      "confidence": 0.0-1.0
    }}
  ]
}}

If no action items are found, return: {{"action_items": []}}"""


DECISION_EXTRACTION_PROMPT = """You are an AI assistant that extracts decisions made during conversations.
Analyze the following message and conversation context, then extract any decisions that were made.

Decisions are choices, agreements, or conclusions reached by the participants.
Look for phrases like: "We decided to X", "Let's go with Y", "I choose Z", "We agreed on A", etc.

Message: {message}

Conversation Context (last 5 messages):
{context}

Extract all decisions as a JSON object. Provide:
- decision_text: A clear summary of what was decided
- participants: Array of participant names/IDs mentioned in the conversation

Return ONLY valid JSON in this format:
{{
  "decisions": [
    {{
      "decision_text": "what was decided",
      "participants": ["participant1", "participant2"],
      "confidence": 0.0-1.0
    }}
  ]
}}

If no decisions are found, return: {{"decisions": []}}"""

