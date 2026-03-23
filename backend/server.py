from fastapi import FastAPI, APIRouter, Request, Response, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import random
import httpx
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

ADMIN_EMAIL = "dhruveloper2005@gmail.com"
ADMIN_PASSWORD = "0312Dhruv*"

CURRENCY_MAP = {
    "US": {"code": "USD", "symbol": "$", "rate": 1},
    "IN": {"code": "INR", "symbol": "₹", "rate": 83},
    "GB": {"code": "GBP", "symbol": "£", "rate": 0.79},
    "DE": {"code": "EUR", "symbol": "€", "rate": 0.92},
    "FR": {"code": "EUR", "symbol": "€", "rate": 0.92},
    "JP": {"code": "JPY", "symbol": "¥", "rate": 149},
    "CA": {"code": "CAD", "symbol": "CA$", "rate": 1.36},
    "AU": {"code": "AUD", "symbol": "A$", "rate": 1.53},
    "BR": {"code": "BRL", "symbol": "R$", "rate": 4.97},
    "MX": {"code": "MXN", "symbol": "MX$", "rate": 17.15},
    "KR": {"code": "KRW", "symbol": "₩", "rate": 1320},
    "CN": {"code": "CNY", "symbol": "¥", "rate": 7.24},
    "AE": {"code": "AED", "symbol": "د.إ", "rate": 3.67},
}

# --- Pydantic Models ---
class SignupRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str
    height: Optional[float] = None
    weight: Optional[float] = None
    dob: Optional[str] = None
    gender: Optional[str] = None
    blood_type: Optional[str] = None
    allergies: Optional[str] = None
    location_city: Optional[str] = None
    location_country: Optional[str] = None
    location_lat: Optional[float] = None
    location_lng: Optional[float] = None
    specialization: Optional[str] = None
    bio: Optional[str] = None
    experience_years: Optional[int] = None
    cost_min: Optional[float] = None
    cost_max: Optional[float] = None
    shift: Optional[str] = None
    qualifications: Optional[str] = None
    photo: Optional[str] = None

class SigninRequest(BaseModel):
    email: str
    password: str
    captcha_id: str
    captcha_answer: int

class GoogleAuthRequest(BaseModel):
    session_id: str
    role: Optional[str] = "patient"

class BookConsultationRequest(BaseModel):
    doctor_id: str
    date: str
    time_slot: str

class RescheduleRequest(BaseModel):
    date: str
    time_slot: str

class CreateReportRequest(BaseModel):
    consultation_id: str
    patient_id: str
    title: str
    content: str

class CreateComplaintRequest(BaseModel):
    doctor_id: str
    consultation_id: str
    subject: str
    description: str

class CreatePrescriptionRequest(BaseModel):
    consultation_id: str
    patient_id: str
    medicines: List[Dict[str, str]]
    notes: Optional[str] = ""

# --- Auth Helpers ---
async def get_current_user(request: Request):
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if user.get("is_banned"):
        raise HTTPException(status_code=403, detail="Account is banned")
    return user

async def create_session(user_id: str, response: Response):
    session_token = f"sess_{uuid.uuid4().hex}"
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "session_token": session_token,
        "user_id": user_id,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    response.set_cookie(
        key="session_token", value=session_token,
        httponly=True, secure=True, samesite="none",
        path="/", max_age=7*24*60*60
    )
    return session_token

# --- Captcha ---
@api_router.get("/auth/captcha")
async def get_captcha():
    num1 = random.randint(1, 20)
    num2 = random.randint(1, 15)
    op = random.choice(["+", "-"])
    if op == "-" and num2 > num1:
        num1, num2 = num2, num1
    question = f"{num1} {op} {num2}"
    answer = num1 + num2 if op == "+" else num1 - num2
    captcha_id = f"cap_{uuid.uuid4().hex[:12]}"
    await db.captchas.insert_one({
        "captcha_id": captcha_id, "answer": answer,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    return {"captcha_id": captcha_id, "question": question}

# --- Auth Endpoints ---
@api_router.post("/auth/signup")
async def signup(req: SignupRequest, response: Response):
    existing = await db.users.find_one({"email": req.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    if req.role not in ["patient", "doctor"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    user_id = f"{'pat' if req.role == 'patient' else 'doc'}_{uuid.uuid4().hex[:12]}"
    password_hash = pwd_context.hash(req.password)
    user_doc = {
        "user_id": user_id, "email": req.email, "password_hash": password_hash,
        "name": req.name, "role": req.role, "auth_type": "manual",
        "picture": req.photo or "", "is_banned": False, "is_soft_banned": False,
        "profile_complete": True, "created_at": datetime.now(timezone.utc).isoformat()
    }
    if req.role == "patient":
        country_code = req.location_country or "US"
        currency_info = CURRENCY_MAP.get(country_code, CURRENCY_MAP["US"])
        user_doc.update({
            "height": req.height, "weight": req.weight, "dob": req.dob,
            "gender": req.gender, "blood_type": req.blood_type,
            "allergies": req.allergies,
            "location": {"city": req.location_city or "", "country": country_code,
                         "lat": req.location_lat, "lng": req.location_lng},
            "currency": currency_info
        })
    elif req.role == "doctor":
        user_doc.update({
            "specialization": req.specialization or "", "bio": req.bio or "",
            "experience_years": req.experience_years or 0,
            "cost_min": req.cost_min or 0, "cost_max": req.cost_max or 0,
            "shift": req.shift or "both", "qualifications": req.qualifications or "",
            "rating": 0, "rating_count": 0
        })
    await db.users.insert_one(user_doc)
    await create_session(user_id, response)
    safe_user = {k: v for k, v in user_doc.items() if k not in ["password_hash", "_id"]}
    return safe_user

@api_router.post("/auth/signin")
async def signin(req: SigninRequest, response: Response):
    # Admin check - skip captcha for admin
    if req.email == ADMIN_EMAIL:
        if req.password != ADMIN_PASSWORD:
            raise HTTPException(status_code=400, detail="Invalid password")
        admin = await db.users.find_one({"email": ADMIN_EMAIL}, {"_id": 0})
        if not admin:
            admin_id = f"admin_{uuid.uuid4().hex[:12]}"
            admin = {
                "user_id": admin_id, "email": ADMIN_EMAIL, "name": "Admin",
                "role": "admin", "auth_type": "manual", "picture": "",
                "is_banned": False, "is_soft_banned": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.users.insert_one(admin)
        await create_session(admin["user_id"], response)
        return {k: v for k, v in admin.items() if k not in ["password_hash", "_id"]}
    # Verify captcha
    captcha = await db.captchas.find_one({"captcha_id": req.captcha_id}, {"_id": 0})
    if not captcha or captcha["answer"] != req.captcha_answer:
        raise HTTPException(status_code=400, detail="Invalid captcha answer")
    await db.captchas.delete_one({"captcha_id": req.captcha_id})
    user = await db.users.find_one({"email": req.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=400, detail="Account not found. Please sign up first.")
    if not user.get("password_hash"):
        raise HTTPException(status_code=400, detail="This account uses Google sign-in")
    if not pwd_context.verify(req.password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Invalid password")
    if user.get("is_banned"):
        raise HTTPException(status_code=403, detail="Account is banned")
    await create_session(user["user_id"], response)
    return {k: v for k, v in user.items() if k not in ["password_hash", "_id"]}

@api_router.post("/auth/session")
async def exchange_session(req: GoogleAuthRequest, response: Response):
    try:
        async with httpx.AsyncClient() as http_client:
            resp = await http_client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": req.session_id}
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            google_data = resp.json()
    except httpx.RequestError:
        raise HTTPException(status_code=500, detail="Auth service unavailable")
    email = google_data["email"]
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        await create_session(existing["user_id"], response)
        return {k: v for k, v in existing.items() if k != "password_hash"}
    role = req.role or "patient"
    user_id = f"{'pat' if role == 'patient' else 'doc'}_{uuid.uuid4().hex[:12]}"
    user = {
        "user_id": user_id, "email": email,
        "name": google_data.get("name", ""), "role": role,
        "auth_type": "google", "picture": google_data.get("picture", ""),
        "is_banned": False, "is_soft_banned": False,
        "profile_complete": False, "created_at": datetime.now(timezone.utc).isoformat()
    }
    if role == "patient":
        user.update({
            "height": None, "weight": None, "dob": None, "gender": None,
            "blood_type": None, "allergies": None,
            "location": {"city": "", "country": "US", "lat": None, "lng": None},
            "currency": CURRENCY_MAP["US"]
        })
    elif role == "doctor":
        user.update({
            "specialization": "", "bio": "", "experience_years": 0,
            "cost_min": 0, "cost_max": 0, "shift": "both",
            "qualifications": "", "rating": 0, "rating_count": 0
        })
    await db.users.insert_one(user)
    await create_session(user_id, response)
    return {k: v for k, v in user.items() if k not in ["password_hash", "_id"]}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return {k: v for k, v in user.items() if k != "password_hash"}

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/", secure=True, samesite="none")
    return {"message": "Logged out"}

# --- Doctors ---
@api_router.get("/doctors")
async def list_doctors(shift: Optional[str] = None, sort_price: Optional[str] = None, search: Optional[str] = None):
    query = {"role": "doctor", "is_banned": False}
    if shift and shift not in ["all", ""]:
        query["$or"] = [{"shift": shift}, {"shift": "both"}]
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    doctors = await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(100)
    if sort_price == "low_to_high":
        doctors.sort(key=lambda d: d.get("cost_min", 0))
    elif sort_price == "high_to_low":
        doctors.sort(key=lambda d: d.get("cost_max", 0), reverse=True)
    return doctors

@api_router.get("/doctors/{doctor_id}")
async def get_doctor(doctor_id: str):
    doctor = await db.users.find_one({"user_id": doctor_id, "role": "doctor"}, {"_id": 0, "password_hash": 0})
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

# --- Consultations ---
@api_router.post("/consultations")
async def book_consultation(req: BookConsultationRequest, request: Request, response: Response):
    user = await get_current_user(request)
    if user["role"] != "patient":
        raise HTTPException(status_code=403, detail="Only patients can book")
    doctor = await db.users.find_one({"user_id": req.doctor_id, "role": "doctor"}, {"_id": 0})
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    consultation_id = f"cons_{uuid.uuid4().hex[:12]}"
    zoom_link = f"https://zoom.us/j/mock-{uuid.uuid4().hex[:8]}"
    consultation = {
        "consultation_id": consultation_id,
        "patient_id": user["user_id"], "patient_name": user["name"],
        "doctor_id": req.doctor_id, "doctor_name": doctor["name"],
        "date": req.date, "time_slot": req.time_slot,
        "duration_minutes": 30, "status": "booked", "zoom_link": zoom_link,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.consultations.insert_one(consultation)
    return {k: v for k, v in consultation.items() if k != "_id"}

@api_router.get("/consultations/patient")
async def get_patient_consultations(request: Request):
    user = await get_current_user(request)
    return await db.consultations.find({"patient_id": user["user_id"]}, {"_id": 0}).sort("date", -1).to_list(100)

@api_router.get("/consultations/doctor")
async def get_doctor_consultations(request: Request):
    user = await get_current_user(request)
    if user["role"] not in ["doctor", "admin"]:
        raise HTTPException(status_code=403)
    return await db.consultations.find({"doctor_id": user["user_id"]}, {"_id": 0}).sort("date", -1).to_list(100)

@api_router.put("/consultations/{cid}/reschedule")
async def reschedule_consultation(cid: str, req: RescheduleRequest, request: Request):
    user = await get_current_user(request)
    c = await db.consultations.find_one({"consultation_id": cid}, {"_id": 0})
    if not c:
        raise HTTPException(status_code=404)
    if c["patient_id"] != user["user_id"] and c["doctor_id"] != user["user_id"]:
        raise HTTPException(status_code=403)
    zoom_link = f"https://zoom.us/j/mock-{uuid.uuid4().hex[:8]}"
    await db.consultations.update_one(
        {"consultation_id": cid},
        {"$set": {"date": req.date, "time_slot": req.time_slot, "status": "booked", "zoom_link": zoom_link}}
    )
    return {"message": "Rescheduled"}

@api_router.put("/consultations/{cid}/status")
async def update_status(cid: str, request: Request):
    body = await request.json()
    await get_current_user(request)
    await db.consultations.update_one({"consultation_id": cid}, {"$set": {"status": body.get("status", "completed")}})
    return {"message": "Updated"}

# --- Reports ---
@api_router.post("/reports")
async def create_report(req: CreateReportRequest, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ["doctor", "admin"]:
        raise HTTPException(status_code=403)
    report_id = f"rep_{uuid.uuid4().hex[:12]}"
    report = {
        "report_id": report_id, "consultation_id": req.consultation_id,
        "patient_id": req.patient_id, "doctor_id": user["user_id"],
        "doctor_name": user["name"], "title": req.title,
        "content": req.content, "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.reports.insert_one(report)
    return {k: v for k, v in report.items() if k != "_id"}

@api_router.get("/reports/patient")
async def get_patient_reports(request: Request):
    user = await get_current_user(request)
    return await db.reports.find({"patient_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)

# --- Complaints ---
@api_router.post("/complaints")
async def create_complaint(req: CreateComplaintRequest, request: Request):
    user = await get_current_user(request)
    if user["role"] != "patient":
        raise HTTPException(status_code=403)
    complaint_id = f"comp_{uuid.uuid4().hex[:12]}"
    complaint = {
        "complaint_id": complaint_id, "patient_id": user["user_id"],
        "patient_name": user["name"], "doctor_id": req.doctor_id,
        "consultation_id": req.consultation_id, "subject": req.subject,
        "description": req.description, "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.complaints.insert_one(complaint)
    return {k: v for k, v in complaint.items() if k != "_id"}

@api_router.get("/complaints/patient")
async def get_patient_complaints(request: Request):
    user = await get_current_user(request)
    return await db.complaints.find({"patient_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)

@api_router.get("/complaints")
async def get_all_complaints(request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403)
    return await db.complaints.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)

# --- Prescriptions ---
@api_router.post("/prescriptions")
async def create_prescription(req: CreatePrescriptionRequest, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ["doctor", "admin"]:
        raise HTTPException(status_code=403)
    pres_id = f"pres_{uuid.uuid4().hex[:12]}"
    prescription = {
        "prescription_id": pres_id, "consultation_id": req.consultation_id,
        "patient_id": req.patient_id, "doctor_id": user["user_id"],
        "doctor_name": user["name"], "medicines": req.medicines,
        "notes": req.notes, "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.prescriptions.insert_one(prescription)
    return {k: v for k, v in prescription.items() if k != "_id"}

@api_router.get("/prescriptions/patient")
async def get_patient_prescriptions(request: Request):
    user = await get_current_user(request)
    return await db.prescriptions.find({"patient_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)

# --- Dashboard ---
@api_router.get("/dashboard/patient")
async def patient_dashboard(request: Request):
    user = await get_current_user(request)
    consultations = await db.consultations.find({"patient_id": user["user_id"]}, {"_id": 0}).sort("date", -1).to_list(50)
    pres_count = await db.prescriptions.count_documents({"patient_id": user["user_id"]})
    rep_count = await db.reports.count_documents({"patient_id": user["user_id"]})
    return {
        "upcoming": [c for c in consultations if c.get("status") == "booked"][:5],
        "recent": consultations[:5],
        "total_consultations": len(consultations),
        "prescriptions_count": pres_count,
        "reports_count": rep_count
    }

@api_router.get("/dashboard/doctor")
async def doctor_dashboard(request: Request):
    user = await get_current_user(request)
    if user["role"] not in ["doctor", "admin"]:
        raise HTTPException(status_code=403)
    consultations = await db.consultations.find({"doctor_id": user["user_id"]}, {"_id": 0}).sort("date", -1).to_list(100)
    unique_patients = set(c["patient_id"] for c in consultations)
    return {
        "upcoming": [c for c in consultations if c.get("status") == "booked"][:5],
        "recent": consultations[:5],
        "total_consultations": len(consultations),
        "total_patients": len(unique_patients)
    }

# --- User Profile ---
@api_router.put("/users/profile")
async def update_profile(request: Request):
    user = await get_current_user(request)
    body = await request.json()
    for k in ["password_hash", "user_id", "email", "role", "is_banned", "is_soft_banned"]:
        body.pop(k, None)
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": body})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return updated

@api_router.delete("/users/me")
async def delete_account(request: Request, response: Response):
    user = await get_current_user(request)
    active = await db.consultations.count_documents({"patient_id": user["user_id"], "status": "booked"})
    if active > 0:
        raise HTTPException(status_code=400, detail="Cannot delete account with active consultations")
    await db.users.delete_one({"user_id": user["user_id"]})
    await db.user_sessions.delete_many({"user_id": user["user_id"]})
    response.delete_cookie("session_token", path="/", secure=True, samesite="none")
    return {"message": "Account deleted"}

# --- Emergency ---
@api_router.post("/emergency")
async def trigger_emergency(request: Request):
    user = await get_current_user(request)
    emg_id = f"emg_{uuid.uuid4().hex[:12]}"
    await db.emergencies.insert_one({
        "emergency_id": emg_id, "patient_id": user["user_id"],
        "patient_name": user["name"], "status": "triggered",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    return {"message": "Emergency alert sent. Help is on the way.", "emergency_id": emg_id}

# --- Admin ---
@api_router.get("/admin/users")
async def admin_list_users(request: Request, role: Optional[str] = None):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403)
    query = {"role": role} if role else {}
    return await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(1000)

@api_router.put("/admin/users/{uid}/ban")
async def admin_ban(uid: str, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403)
    await db.users.update_one({"user_id": uid}, {"$set": {"is_banned": True}})
    return {"message": "User banned"}

@api_router.put("/admin/users/{uid}/softban")
async def admin_softban(uid: str, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403)
    await db.users.update_one({"user_id": uid}, {"$set": {"is_soft_banned": True}})
    return {"message": "User soft-banned"}

@api_router.put("/admin/users/{uid}/unban")
async def admin_unban(uid: str, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403)
    await db.users.update_one({"user_id": uid}, {"$set": {"is_banned": False, "is_soft_banned": False}})
    return {"message": "User unbanned"}

@api_router.get("/currency")
async def get_currency_map():
    return CURRENCY_MAP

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
