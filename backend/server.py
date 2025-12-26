from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from PyPDF2 import PdfReader
import io
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'focusflow_secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Security
security = HTTPBearer()

# Create the main app
app = FastAPI(title="FocusFlow API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    created_at: str
    has_completed_assessment: bool = False

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class AssessmentQuestion(BaseModel):
    question_id: str
    answer: str

class AssessmentSubmit(BaseModel):
    answers: List[AssessmentQuestion]

class PreferencesResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    preferred_output: str = "text"
    detail_level: str = "medium"
    language: str = "en"
    color_theme: str = "light"
    audio_speed: float = 1.0
    video_speed: float = 1.0
    focus_session_length: int = 25
    break_length: int = 5
    progress_visibility: str = "visible"
    scroll_speed: str = "normal"
    energy_level: str = "medium"

class PreferencesUpdate(BaseModel):
    preferred_output: Optional[str] = None
    detail_level: Optional[str] = None
    language: Optional[str] = None
    color_theme: Optional[str] = None
    audio_speed: Optional[float] = None
    video_speed: Optional[float] = None
    focus_session_length: Optional[int] = None
    break_length: Optional[int] = None
    progress_visibility: Optional[str] = None
    scroll_speed: Optional[str] = None
    energy_level: Optional[str] = None

class ProgressResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    focus_streak: int = 0
    completed_sessions: int = 0
    total_study_time: int = 0
    skills: Dict[str, Any] = {}
    last_active: Optional[str] = None

class ContentOutput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    content_id: str
    user_id: str
    input_type: str
    title: str
    original_text: Optional[str] = None
    summary: Optional[str] = None
    bionic_text: Optional[str] = None
    flowchart: Optional[Dict[str, Any]] = None
    created_at: str

class ContentProcessRequest(BaseModel):
    text: str
    title: str
    output_format: str = "bionic"

class SessionStart(BaseModel):
    content_id: Optional[str] = None
    session_type: str = "focus"

class SessionEnd(BaseModel):
    session_id: str
    duration_minutes: int

# ==================== HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=30)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def convert_to_bionic(text: str) -> str:
    """Convert text to bionic reading format with HTML markup"""
    words = text.split()
    bionic_words = []
    for word in words:
        if len(word) <= 1:
            bionic_words.append(f'<span class="bionic-highlight">{word}</span>')
        elif len(word) <= 3:
            bionic_words.append(f'<span class="bionic-highlight">{word[:1]}</span><span class="bionic-rest">{word[1:]}</span>')
        elif len(word) <= 6:
            mid = len(word) // 2
            bionic_words.append(f'<span class="bionic-highlight">{word[:mid]}</span><span class="bionic-rest">{word[mid:]}</span>')
        else:
            mid = len(word) // 2 + 1
            bionic_words.append(f'<span class="bionic-highlight">{word[:mid]}</span><span class="bionic-rest">{word[mid:]}</span>')
    return ' '.join(bionic_words)

async def generate_summary_with_ai(text: str, detail_level: str = "medium") -> str:
    """Generate AI summary using emergent integrations"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        detail_instructions = {
            "low": "Provide a very brief summary in 2-3 sentences.",
            "medium": "Provide a comprehensive summary with key points.",
            "high": "Provide a detailed summary with all important information."
        }
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message=f"You are a study assistant that creates clear, educational summaries. {detail_instructions.get(detail_level, detail_instructions['medium'])}"
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=f"Please summarize the following content for studying:\n\n{text[:8000]}")
        response = await chat.send_message(user_message)
        return response
    except Exception as e:
        logger.error(f"AI Summary error: {e}")
        # Fallback to simple extraction
        sentences = text.split('.')
        return '. '.join(sentences[:5]) + '.' if len(sentences) > 5 else text

async def generate_flowchart_with_ai(text: str) -> Dict[str, Any]:
    """Generate flowchart data using AI"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message="You are a study assistant that creates structured flowcharts. Return JSON with 'nodes' array (each with id, label, type) and 'edges' array (each with source, target)."
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=f"Create a flowchart structure for studying this content. Return valid JSON only:\n\n{text[:4000]}")
        response = await chat.send_message(user_message)
        
        # Try to parse JSON from response
        import json
        try:
            # Find JSON in response
            start = response.find('{')
            end = response.rfind('}') + 1
            if start != -1 and end > start:
                return json.loads(response[start:end])
        except:
            pass
        
        # Default flowchart structure
        return {
            "nodes": [
                {"id": "1", "label": "Main Topic", "type": "main"},
                {"id": "2", "label": "Key Point 1", "type": "point"},
                {"id": "3", "label": "Key Point 2", "type": "point"},
                {"id": "4", "label": "Summary", "type": "summary"}
            ],
            "edges": [
                {"source": "1", "target": "2"},
                {"source": "1", "target": "3"},
                {"source": "2", "target": "4"},
                {"source": "3", "target": "4"}
            ]
        }
    except Exception as e:
        logger.error(f"AI Flowchart error: {e}")
        return {
            "nodes": [{"id": "1", "label": "Content", "type": "main"}],
            "edges": []
        }

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "password_hash": hash_password(user_data.password),
        "created_at": now,
        "last_login": now,
        "has_completed_assessment": False,
        "content_list": []
    }
    
    await db.users.insert_one(user_doc)
    
    # Create default preferences
    pref_doc = {
        "user_id": user_id,
        "preferred_output": "text",
        "detail_level": "medium",
        "language": "en",
        "color_theme": "light",
        "audio_speed": 1.0,
        "video_speed": 1.0,
        "focus_session_length": 25,
        "break_length": 5,
        "progress_visibility": "visible",
        "scroll_speed": "normal",
        "energy_level": "medium",
        "last_edit": now
    }
    await db.preferences.insert_one(pref_doc)
    
    # Create default progress
    progress_doc = {
        "user_id": user_id,
        "focus_streak": 0,
        "completed_sessions": 0,
        "total_study_time": 0,
        "skills": {},
        "last_active": now
    }
    await db.progress.insert_one(progress_doc)
    
    token = create_token(user_id, user_data.email)
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            created_at=now,
            has_completed_assessment=False
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Update last login
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"last_login": datetime.now(timezone.utc).isoformat()}}
    )
    
    token = create_token(user["id"], user["email"])
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            created_at=user["created_at"],
            has_completed_assessment=user.get("has_completed_assessment", False)
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        created_at=user["created_at"],
        has_completed_assessment=user.get("has_completed_assessment", False)
    )

# ==================== ASSESSMENT ROUTES ====================

@api_router.post("/assessment/submit")
async def submit_assessment(data: AssessmentSubmit, user: dict = Depends(get_current_user)):
    # Process assessment answers and update preferences
    prefs = {}
    
    for answer in data.answers:
        qid = answer.question_id
        val = answer.answer
        
        # Map answers to preferences
        if qid == "focus_duration":
            if val == "less_10": prefs["focus_session_length"] = 10
            elif val == "10_20": prefs["focus_session_length"] = 15
            elif val == "20_30": prefs["focus_session_length"] = 25
            else: prefs["focus_session_length"] = 45
        elif qid == "break_duration":
            if val == "less_10": prefs["break_length"] = 5
            elif val == "10_20": prefs["break_length"] = 15
            elif val == "20_30": prefs["break_length"] = 25
            else: prefs["break_length"] = 30
        elif qid == "content_format":
            prefs["preferred_output"] = val
        elif qid == "detail_preference":
            prefs["detail_level"] = val
        elif qid == "color_theme":
            prefs["color_theme"] = val
        elif qid == "audio_speed":
            if val == "slower": prefs["audio_speed"] = 0.75
            elif val == "faster": prefs["audio_speed"] = 1.5
            else: prefs["audio_speed"] = 1.0
        elif qid == "video_speed":
            if val == "slower": prefs["video_speed"] = 0.75
            elif val == "faster": prefs["video_speed"] = 1.5
            else: prefs["video_speed"] = 1.0
        elif qid == "progress_tracking":
            prefs["progress_visibility"] = val
        elif qid == "energy_level":
            prefs["energy_level"] = val
        elif qid == "scroll_speed":
            prefs["scroll_speed"] = val
    
    prefs["last_edit"] = datetime.now(timezone.utc).isoformat()
    
    # Update preferences
    await db.preferences.update_one(
        {"user_id": user["id"]},
        {"$set": prefs}
    )
    
    # Mark assessment as completed
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"has_completed_assessment": True}}
    )
    
    return {"success": True, "message": "Assessment completed"}

@api_router.get("/assessment/questions")
async def get_assessment_questions():
    """Return assessment questions"""
    return {
        "sections": [
            {
                "title": "Attention & Focus",
                "questions": [
                    {
                        "id": "focus_duration",
                        "question": "How long can you usually stay focused on one task?",
                        "options": [
                            {"value": "less_10", "label": "Less than 10 minutes"},
                            {"value": "10_20", "label": "10–20 minutes"},
                            {"value": "20_30", "label": "20–30 minutes"},
                            {"value": "more_30", "label": "More than 30 minutes"}
                        ]
                    },
                    {
                        "id": "break_duration",
                        "question": "What should be the ideal break length time?",
                        "options": [
                            {"value": "less_10", "label": "Less than 10 minutes"},
                            {"value": "10_20", "label": "10–20 minutes"},
                            {"value": "20_30", "label": "20–30 minutes"},
                            {"value": "more_30", "label": "More than 30 minutes"}
                        ]
                    },
                    {
                        "id": "focus_breakers",
                        "question": "What usually breaks your focus first?",
                        "multiple": True,
                        "max_select": 2,
                        "options": [
                            {"value": "notifications", "label": "Notifications / tabs"},
                            {"value": "long_text", "label": "Long paragraphs"},
                            {"value": "unstructured_video", "label": "Videos without structure"},
                            {"value": "noise", "label": "Background noise"},
                            {"value": "unsure", "label": "I'm not sure"}
                        ]
                    }
                ]
            },
            {
                "title": "Content Format Preference",
                "questions": [
                    {
                        "id": "content_format",
                        "question": "When learning something new, you prefer:",
                        "options": [
                            {"value": "bullet", "label": "Bullet points"},
                            {"value": "flowchart", "label": "Visual diagrams / flowcharts"},
                            {"value": "audio", "label": "Listening (audio)"},
                            {"value": "video", "label": "Watching short videos"}
                        ]
                    },
                    {
                        "id": "detail_preference",
                        "question": "Long explanations feel:",
                        "options": [
                            {"value": "low", "label": "Overwhelming"},
                            {"value": "medium", "label": "Okay if structured"},
                            {"value": "high", "label": "Keep it detailed"}
                        ]
                    }
                ]
            },
            {
                "title": "Sensory Comfort",
                "questions": [
                    {
                        "id": "color_theme",
                        "question": "Which screen style feels most comfortable?",
                        "options": [
                            {"value": "light", "label": "Light and clean"},
                            {"value": "dark", "label": "Dark and calm"},
                            {"value": "soft", "label": "Soft colors (low contrast)"}
                        ]
                    },
                    {
                        "id": "playback_speed",
                        "question": "Do you like adjusting playback speed?",
                        "options": [
                            {"value": "slower", "label": "Yes, slower helps me focus"},
                            {"value": "faster", "label": "Yes, faster keeps me engaged"},
                            {"value": "normal", "label": "I prefer normal speed"}
                        ]
                    }
                ]
            },
            {
                "title": "Learning Rhythm",
                "questions": [
                    {
                        "id": "session_style",
                        "question": "What helps you stay consistent?",
                        "options": [
                            {"value": "short", "label": "Short sessions with breaks"},
                            {"value": "long", "label": "Longer deep-focus sessions"},
                            {"value": "flexible", "label": "Flexible, no strict timing"}
                        ]
                    },
                    {
                        "id": "progress_tracking",
                        "question": "How do you feel about progress tracking?",
                        "options": [
                            {"value": "visible", "label": "Motivating"},
                            {"value": "neutral", "label": "Neutral"},
                            {"value": "hidden", "label": "Stressful"}
                        ]
                    }
                ]
            },
            {
                "title": "Self-Awareness",
                "questions": [
                    {
                        "id": "energy_level",
                        "question": "On most days, your energy while studying is:",
                        "options": [
                            {"value": "low", "label": "Low"},
                            {"value": "medium", "label": "Medium"},
                            {"value": "high", "label": "High"}
                        ]
                    },
                    {
                        "id": "scroll_speed",
                        "question": "Your preferred scroll/reading speed:",
                        "options": [
                            {"value": "slow", "label": "Slow and careful"},
                            {"value": "normal", "label": "Normal pace"},
                            {"value": "fast", "label": "Quick skimming"}
                        ]
                    }
                ]
            }
        ]
    }

# ==================== PREFERENCES ROUTES ====================

@api_router.get("/preferences", response_model=PreferencesResponse)
async def get_preferences(user: dict = Depends(get_current_user)):
    prefs = await db.preferences.find_one({"user_id": user["id"]}, {"_id": 0})
    if not prefs:
        raise HTTPException(status_code=404, detail="Preferences not found")
    return prefs

@api_router.patch("/preferences", response_model=PreferencesResponse)
async def update_preferences(updates: PreferencesUpdate, user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    update_data["last_edit"] = datetime.now(timezone.utc).isoformat()
    
    await db.preferences.update_one(
        {"user_id": user["id"]},
        {"$set": update_data}
    )
    
    prefs = await db.preferences.find_one({"user_id": user["id"]}, {"_id": 0})
    return prefs

# ==================== PROGRESS ROUTES ====================

@api_router.get("/progress", response_model=ProgressResponse)
async def get_progress(user: dict = Depends(get_current_user)):
    progress = await db.progress.find_one({"user_id": user["id"]}, {"_id": 0})
    if not progress:
        raise HTTPException(status_code=404, detail="Progress not found")
    return progress

@api_router.post("/sessions/start")
async def start_session(data: SessionStart, user: dict = Depends(get_current_user)):
    session_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    session_doc = {
        "session_id": session_id,
        "user_id": user["id"],
        "content_id": data.content_id,
        "session_type": data.session_type,
        "started_at": now,
        "ended_at": None,
        "duration_minutes": 0
    }
    
    await db.sessions.insert_one(session_doc)
    
    return {"session_id": session_id, "started_at": now}

@api_router.post("/sessions/end")
async def end_session(data: SessionEnd, user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    await db.sessions.update_one(
        {"session_id": data.session_id, "user_id": user["id"]},
        {"$set": {"ended_at": now, "duration_minutes": data.duration_minutes}}
    )
    
    # Update progress
    await db.progress.update_one(
        {"user_id": user["id"]},
        {
            "$inc": {"completed_sessions": 1, "total_study_time": data.duration_minutes},
            "$set": {"last_active": now}
        }
    )
    
    # Update streak if needed
    progress = await db.progress.find_one({"user_id": user["id"]}, {"_id": 0})
    if progress:
        last_active = progress.get("last_active")
        if last_active:
            last_date = datetime.fromisoformat(last_active.replace('Z', '+00:00')).date()
            today = datetime.now(timezone.utc).date()
            if (today - last_date).days <= 1:
                await db.progress.update_one(
                    {"user_id": user["id"]},
                    {"$inc": {"focus_streak": 1}}
                )
    
    return {"success": True}

# ==================== CONTENT ROUTES ====================

@api_router.post("/content/process/text", response_model=ContentOutput)
async def process_text_content(data: ContentProcessRequest, user: dict = Depends(get_current_user)):
    content_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Get user preferences for detail level
    prefs = await db.preferences.find_one({"user_id": user["id"]}, {"_id": 0})
    detail_level = prefs.get("detail_level", "medium") if prefs else "medium"
    
    # Process based on output format
    summary = None
    bionic_text = None
    flowchart = None
    
    if data.output_format in ["summary", "bionic"]:
        summary = await generate_summary_with_ai(data.text, detail_level)
    
    if data.output_format in ["bionic", "text"]:
        bionic_text = convert_to_bionic(data.text)
    
    if data.output_format == "flowchart":
        flowchart = await generate_flowchart_with_ai(data.text)
    
    content_doc = {
        "content_id": content_id,
        "user_id": user["id"],
        "input_type": "text",
        "title": data.title,
        "original_text": data.text,
        "summary": summary,
        "bionic_text": bionic_text,
        "flowchart": flowchart,
        "created_at": now
    }
    
    await db.content_outputs.insert_one(content_doc)
    
    # Update user's content list
    await db.users.update_one(
        {"id": user["id"]},
        {"$push": {"content_list": content_id}}
    )
    
    return ContentOutput(**{k: v for k, v in content_doc.items() if k != "_id"})

@api_router.post("/content/process/pdf", response_model=ContentOutput)
async def process_pdf_content(
    file: UploadFile = File(...),
    title: str = Form(...),
    output_format: str = Form("bionic"),
    user: dict = Depends(get_current_user)
):
    # Read PDF
    content = await file.read()
    pdf_reader = PdfReader(io.BytesIO(content))
    
    text = ""
    for page in pdf_reader.pages:
        text += page.extract_text() or ""
    
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from PDF")
    
    # Process the extracted text
    data = ContentProcessRequest(text=text, title=title, output_format=output_format)
    return await process_text_content(data, user)

@api_router.get("/content", response_model=List[ContentOutput])
async def get_user_content(user: dict = Depends(get_current_user)):
    contents = await db.content_outputs.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return contents

@api_router.get("/content/{content_id}", response_model=ContentOutput)
async def get_content(content_id: str, user: dict = Depends(get_current_user)):
    content = await db.content_outputs.find_one(
        {"content_id": content_id, "user_id": user["id"]},
        {"_id": 0}
    )
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")
    return content

@api_router.delete("/content/{content_id}")
async def delete_content(content_id: str, user: dict = Depends(get_current_user)):
    result = await db.content_outputs.delete_one(
        {"content_id": content_id, "user_id": user["id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Content not found")
    
    await db.users.update_one(
        {"id": user["id"]},
        {"$pull": {"content_list": content_id}}
    )
    
    return {"success": True}

# ==================== STATS ROUTES ====================

@api_router.get("/stats/dashboard")
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    progress = await db.progress.find_one({"user_id": user["id"]}, {"_id": 0})
    content_count = await db.content_outputs.count_documents({"user_id": user["id"]})
    
    # Get recent sessions
    recent_sessions = await db.sessions.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("started_at", -1).limit(7).to_list(7)
    
    return {
        "focus_streak": progress.get("focus_streak", 0) if progress else 0,
        "completed_sessions": progress.get("completed_sessions", 0) if progress else 0,
        "total_study_time": progress.get("total_study_time", 0) if progress else 0,
        "content_count": content_count,
        "recent_sessions": recent_sessions
    }

# ==================== ROOT ====================

@api_router.get("/")
async def root():
    return {"message": "FocusFlow API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
