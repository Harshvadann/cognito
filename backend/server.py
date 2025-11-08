from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import PyPDF2
import io
import docx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Get EMERGENT_LLM_KEY from environment
LLM_API_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# System prompt for Cognito
COGNITO_SYSTEM_PROMPT = """You are Cognito, a helpful, concise, privacy-first conversational assistant for students and developers. You should ask clarifying questions only when absolutely necessary. Keep answers step-by-step for technical topics, include code samples when requested, and always provide references when quoting facts. Respect user privacy — never store or expose personal data without explicit consent."""

# Define Models
class Conversation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    memory_enabled: bool = True
    temperature: float = 0.7
    max_tokens: int = 2000
    model: str = "gpt-4o-mini"
    provider: str = "openai"

class ConversationCreate(BaseModel):
    title: str = "New Conversation"

class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    conversation_id: str
    role: str  # 'user' or 'assistant'
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    conversation_id: str
    message: str
    memory_enabled: bool = True
    temperature: float = 0.7
    max_tokens: int = 2000
    model: str = "gpt-4o-mini"
    provider: str = "openai"

class ChatResponse(BaseModel):
    message: Message
    conversation: Conversation

# Helper function to extract text from uploaded files
async def extract_text_from_file(file: UploadFile) -> str:
    content = await file.read()
    
    if file.filename.endswith('.txt'):
        return content.decode('utf-8')
    
    elif file.filename.endswith('.pdf'):
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(content))
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text()
        return text
    
    elif file.filename.endswith('.docx'):
        doc = docx.Document(io.BytesIO(content))
        text = "\n".join([para.text for para in doc.paragraphs])
        return text
    
    else:
        raise HTTPException(status_code=400, detail="Unsupported file type")

# Routes
@api_router.get("/")
async def root():
    return {"message": "Cognito API"}

# Conversation routes
@api_router.post("/conversations", response_model=Conversation)
async def create_conversation(input: ConversationCreate):
    conversation = Conversation(title=input.title)
    doc = conversation.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.conversations.insert_one(doc)
    return conversation

@api_router.get("/conversations", response_model=List[Conversation])
async def get_conversations():
    conversations = await db.conversations.find({}, {"_id": 0}).sort("updated_at", -1).to_list(1000)
    
    for conv in conversations:
        if isinstance(conv['created_at'], str):
            conv['created_at'] = datetime.fromisoformat(conv['created_at'])
        if isinstance(conv['updated_at'], str):
            conv['updated_at'] = datetime.fromisoformat(conv['updated_at'])
    
    return conversations

@api_router.get("/conversations/{conversation_id}", response_model=dict)
async def get_conversation(conversation_id: str):
    conversation = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    if isinstance(conversation['created_at'], str):
        conversation['created_at'] = datetime.fromisoformat(conversation['created_at'])
    if isinstance(conversation['updated_at'], str):
        conversation['updated_at'] = datetime.fromisoformat(conversation['updated_at'])
    
    messages = await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    
    for msg in messages:
        if isinstance(msg['timestamp'], str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    
    return {"conversation": conversation, "messages": messages}

@api_router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str):
    result = await db.conversations.delete_one({"id": conversation_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Delete all messages in this conversation
    await db.messages.delete_many({"conversation_id": conversation_id})
    
    return {"message": "Conversation deleted"}

# Chat route
@api_router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    # Check if conversation exists
    conversation = await db.conversations.find_one({"id": request.conversation_id}, {"_id": 0})
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Save user message
    user_message = Message(
        conversation_id=request.conversation_id,
        role="user",
        content=request.message
    )
    user_msg_doc = user_message.model_dump()
    user_msg_doc['timestamp'] = user_msg_doc['timestamp'].isoformat()
    await db.messages.insert_one(user_msg_doc)
    
    # Get conversation history if memory is enabled
    history_messages = []
    if request.memory_enabled:
        messages = await db.messages.find(
            {"conversation_id": request.conversation_id},
            {"_id": 0}
        ).sort("timestamp", 1).to_list(100)
        
        # Build history for context (excluding the current user message)
        for msg in messages[:-1]:  # Exclude last message (current one)
            history_messages.append(f"{msg['role']}: {msg['content']}")
    
    # Initialize LLM chat
    chat_session = LlmChat(
        api_key=LLM_API_KEY,
        session_id=request.conversation_id,
        system_message=COGNITO_SYSTEM_PROMPT
    ).with_model(request.provider, request.model)
    
    # Prepare the full context message
    context = "\n".join(history_messages) if history_messages else ""
    full_message = f"{context}\nuser: {request.message}" if context else request.message
    
    # Get AI response
    user_msg = UserMessage(text=full_message)
    ai_response = await chat_session.send_message(user_msg)
    
    # Save assistant message
    assistant_message = Message(
        conversation_id=request.conversation_id,
        role="assistant",
        content=ai_response
    )
    assistant_msg_doc = assistant_message.model_dump()
    assistant_msg_doc['timestamp'] = assistant_msg_doc['timestamp'].isoformat()
    await db.messages.insert_one(assistant_msg_doc)
    
    # Update conversation updated_at
    await db.conversations.update_one(
        {"id": request.conversation_id},
        {"$set": {
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "temperature": request.temperature,
            "max_tokens": request.max_tokens,
            "model": request.model,
            "provider": request.provider,
            "memory_enabled": request.memory_enabled
        }}
    )
    
    # Get updated conversation
    updated_conv = await db.conversations.find_one({"id": request.conversation_id}, {"_id": 0})
    if isinstance(updated_conv['created_at'], str):
        updated_conv['created_at'] = datetime.fromisoformat(updated_conv['created_at'])
    if isinstance(updated_conv['updated_at'], str):
        updated_conv['updated_at'] = datetime.fromisoformat(updated_conv['updated_at'])
    
    return ChatResponse(
        message=assistant_message,
        conversation=Conversation(**updated_conv)
    )

# File upload route
@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...), conversation_id: str = Form(...)):
    try:
        # Extract text from file
        text = await extract_text_from_file(file)
        
        # Save as a system message in the conversation
        context_message = Message(
            conversation_id=conversation_id,
            role="system",
            content=f"[File Context from {file.filename}]:\n{text[:5000]}"  # Limit to 5000 chars
        )
        context_msg_doc = context_message.model_dump()
        context_msg_doc['timestamp'] = context_msg_doc['timestamp'].isoformat()
        await db.messages.insert_one(context_msg_doc)
        
        return {
            "message": "File uploaded and processed",
            "filename": file.filename,
            "text_length": len(text)
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Export conversation
@api_router.get("/conversations/{conversation_id}/export")
async def export_conversation(conversation_id: str, format: str = "json"):
    conversation = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    messages = await db.messages.find(
        {"conversation_id": conversation_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(1000)
    
    if format == "txt":
        # Format as plain text
        text_content = f"Conversation: {conversation['title']}\n"
        text_content += f"Created: {conversation['created_at']}\n\n"
        
        for msg in messages:
            if msg['role'] != 'system':
                text_content += f"{msg['role'].upper()}: {msg['content']}\n\n"
        
        return {"content": text_content, "format": "txt"}
    
    # Default to JSON
    return {
        "conversation": conversation,
        "messages": messages,
        "format": "json"
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()