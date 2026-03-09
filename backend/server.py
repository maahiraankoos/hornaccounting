from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import asyncio
import resend

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION_HOURS = int(os.environ.get('JWT_EXPIRATION_HOURS', 72))

RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL')
resend.api_key = RESEND_API_KEY

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: Literal["admin", "agent"]
    phone: Optional[str] = None
    status: Literal["active", "inactive"] = "active"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: Literal["admin", "agent"]
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Customer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    customer_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: str
    address: Optional[str] = None
    passport_number: Optional[str] = None
    date_of_birth: Optional[str] = None
    nationality: Optional[str] = None
    notes: Optional[str] = None
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CustomerCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    address: Optional[str] = None
    passport_number: Optional[str] = None
    date_of_birth: Optional[str] = None
    nationality: Optional[str] = None
    notes: Optional[str] = None

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    booking_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str
    customer_name: str
    customer_email: EmailStr
    agent_id: str
    agent_name: str
    booking_type: Literal["flight", "hotel", "package", "visa"]
    destination: str
    start_date: str
    end_date: Optional[str] = None
    travelers: int = 1
    total_amount: float
    paid_amount: float = 0.0
    commission_amount: float = 0.0
    status: Literal["pending", "confirmed", "cancelled", "completed"] = "pending"
    payment_status: Literal["unpaid", "partial", "paid"] = "unpaid"
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BookingCreate(BaseModel):
    customer_id: str
    booking_type: Literal["flight", "hotel", "package", "visa"]
    destination: str
    start_date: str
    end_date: Optional[str] = None
    travelers: int = 1
    total_amount: float
    paid_amount: float = 0.0
    commission_amount: float = 0.0
    notes: Optional[str] = None

class Commission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    commission_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    booking_id: str
    agent_id: str
    agent_name: str
    amount: float
    status: Literal["pending", "paid", "cancelled"] = "pending"
    paid_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    transaction_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    transaction_type: Literal["revenue", "expense", "commission"]
    category: str
    amount: float
    description: str
    reference_id: Optional[str] = None
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TransactionCreate(BaseModel):
    transaction_type: Literal["revenue", "expense", "commission"]
    category: str
    amount: float
    description: str
    reference_id: Optional[str] = None

class ActivityLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    log_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    action: str
    entity_type: str
    entity_id: str
    details: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Itinerary(BaseModel):
    model_config = ConfigDict(extra="ignore")
    itinerary_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str
    customer_name: str
    customer_email: EmailStr
    title: str
    destination: str
    duration_days: int
    suggested_price: float
    description: Optional[str] = None
    daily_activities: dict  # {day: activities list}
    status: Literal["draft", "sent", "accepted", "rejected"] = "draft"
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ItineraryCreate(BaseModel):
    customer_id: str
    title: str
    destination: str
    duration_days: int
    suggested_price: float
    description: Optional[str] = None
    daily_activities: dict

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def log_activity(user_id: str, user_name: str, action: str, entity_type: str, entity_id: str, details: Optional[str] = None):
    log = ActivityLog(
        user_id=user_id,
        user_name=user_name,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details
    )
    doc = log.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.activity_logs.insert_one(doc)

async def send_booking_email(booking: Booking, customer_email: str):
    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0077C0 0%, #00A99D 100%); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">Horn Travel</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #0077C0;">Booking Confirmation</h2>
            <p style="font-size: 16px; color: #333;">Dear {booking.customer_name},</p>
            <p style="font-size: 14px; color: #666;">Your booking has been confirmed. Here are the details:</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Booking ID:</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">{booking.booking_id}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Type:</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">{booking.booking_type.upper()}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Destination:</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">{booking.destination}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Travel Date:</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">{booking.start_date}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Travelers:</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">{booking.travelers}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px;"><strong>Total Amount:</strong></td>
                        <td style="padding: 10px; color: #00A99D; font-size: 18px; font-weight: bold;">${booking.total_amount:,.2f}</td>
                    </tr>
                </table>
            </div>
            
            <p style="font-size: 14px; color: #666;">Your travel agent <strong>{booking.agent_name}</strong> will contact you shortly with further details.</p>
            <p style="font-size: 14px; color: #666;">Thank you for choosing Horn Travel!</p>
        </div>
        <div style="background: #0F172A; padding: 20px; text-align: center; color: #94a3b8; font-size: 12px;">
            <p>Horn Travel | info@horntravel.com.au</p>
        </div>
    </div>
    """
    
    try:
        await asyncio.to_thread(
            resend.Emails.send,
            {
                "from": SENDER_EMAIL,
                "to": [customer_email, "info@horntravel.com.au"],
                "subject": f"Booking Confirmation - {booking.booking_type.upper()} to {booking.destination}",
                "html": html_content
            }
        )
        logger.info(f"Booking email sent for {booking.booking_id}")
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_pw = hash_password(user_data.password)
    user = User(**user_data.model_dump(exclude={"password"}))
    
    doc = user.model_dump()
    doc['password'] = hashed_pw
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    token = create_token(user.user_id, user.email, user.role)
    
    return {"token": token, "user": user.model_dump()}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if user_doc['status'] != 'active':
        raise HTTPException(status_code=403, detail="Account is inactive")
    
    token = create_token(user_doc['user_id'], user_doc['email'], user_doc['role'])
    user_doc.pop('password')
    
    return {"token": token, "user": user_doc}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"user_id": current_user['user_id']}, {"_id": 0, "password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return user_doc

@api_router.get("/agents", response_model=List[User])
async def get_agents(current_user: dict = Depends(get_current_user)):
    agents = await db.users.find({"role": "agent"}, {"_id": 0, "password": 0}).to_list(1000)
    for agent in agents:
        if isinstance(agent.get('created_at'), str):
            agent['created_at'] = datetime.fromisoformat(agent['created_at'])
    return agents

@api_router.post("/agents", response_model=User)
async def create_agent(user_data: UserCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can create agents")
    
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_pw = hash_password(user_data.password)
    user = User(**user_data.model_dump(exclude={"password"}))
    
    doc = user.model_dump()
    doc['password'] = hashed_pw
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Created agent", "agent", user.user_id, f"Created agent: {user.name}")
    
    return user

@api_router.put("/agents/{agent_id}")
async def update_agent(agent_id: str, update_data: dict, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can update agents")
    
    update_data.pop('password', None)
    update_data.pop('user_id', None)
    
    result = await db.users.update_one({"user_id": agent_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Updated agent", "agent", agent_id)
    return {"message": "Agent updated successfully"}

@api_router.delete("/agents/{agent_id}")
async def delete_agent(agent_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can delete agents")
    
    result = await db.users.delete_one({"user_id": agent_id, "role": "agent"})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Deleted agent", "agent", agent_id)
    return {"message": "Agent deleted successfully"}

@api_router.get("/customers", response_model=List[Customer])
async def get_customers(current_user: dict = Depends(get_current_user)):
    customers = await db.customers.find({}, {"_id": 0}).to_list(1000)
    for customer in customers:
        if isinstance(customer.get('created_at'), str):
            customer['created_at'] = datetime.fromisoformat(customer['created_at'])
    return customers

@api_router.get("/customers/{customer_id}")
async def get_customer(customer_id: str, current_user: dict = Depends(get_current_user)):
    customer = await db.customers.find_one({"customer_id": customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    if isinstance(customer.get('created_at'), str):
        customer['created_at'] = datetime.fromisoformat(customer['created_at'])
    
    return customer

@api_router.post("/customers", response_model=Customer)
async def create_customer(customer_data: CustomerCreate, current_user: dict = Depends(get_current_user)):
    customer = Customer(**customer_data.model_dump(), created_by=current_user['user_id'])
    
    doc = customer.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.customers.insert_one(doc)
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Created customer", "customer", customer.customer_id, f"Created customer: {customer.name}")
    
    return customer

@api_router.put("/customers/{customer_id}")
async def update_customer(customer_id: str, update_data: dict, current_user: dict = Depends(get_current_user)):
    update_data.pop('customer_id', None)
    update_data.pop('created_at', None)
    
    result = await db.customers.update_one({"customer_id": customer_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Updated customer", "customer", customer_id)
    return {"message": "Customer updated successfully"}

@api_router.delete("/customers/{customer_id}")
async def delete_customer(customer_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.customers.delete_one({"customer_id": customer_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Deleted customer", "customer", customer_id)
    return {"message": "Customer deleted successfully"}

@api_router.get("/bookings", response_model=List[Booking])
async def get_bookings(current_user: dict = Depends(get_current_user), booking_type: Optional[str] = None):
    filter_query = {}
    if current_user['role'] == 'agent':
        filter_query['agent_id'] = current_user['user_id']
    if booking_type:
        filter_query['booking_type'] = booking_type
    
    bookings = await db.bookings.find(filter_query, {"_id": 0}).to_list(1000)
    for booking in bookings:
        if isinstance(booking.get('created_at'), str):
            booking['created_at'] = datetime.fromisoformat(booking['created_at'])
    return bookings

@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking_data: BookingCreate, current_user: dict = Depends(get_current_user)):
    customer = await db.customers.find_one({"customer_id": booking_data.customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    agent = await db.users.find_one({"user_id": current_user['user_id']}, {"_id": 0})
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    commission_amount = booking_data.commission_amount
    
    paid_amount = booking_data.paid_amount
    if paid_amount >= booking_data.total_amount:
        payment_status = "paid"
    elif paid_amount > 0:
        payment_status = "partial"
    else:
        payment_status = "unpaid"
    
    booking = Booking(
        **booking_data.model_dump(),
        customer_name=customer['name'],
        customer_email=customer['email'],
        agent_id=current_user['user_id'],
        agent_name=agent['name'],
        payment_status=payment_status
    )
    
    doc = booking.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.bookings.insert_one(doc)
    
    if commission_amount > 0:
        commission = Commission(
            booking_id=booking.booking_id,
            agent_id=current_user['user_id'],
            agent_name=agent['name'],
            amount=commission_amount
        )
        comm_doc = commission.model_dump()
        comm_doc['created_at'] = comm_doc['created_at'].isoformat()
        await db.commissions.insert_one(comm_doc)
    
    transaction = Transaction(
        transaction_type="revenue",
        category=booking.booking_type,
        amount=booking_data.total_amount,
        description=f"Booking revenue: {booking.booking_type} to {booking.destination}",
        reference_id=booking.booking_id,
        created_by=current_user['user_id']
    )
    trans_doc = transaction.model_dump()
    trans_doc['created_at'] = trans_doc['created_at'].isoformat()
    await db.transactions.insert_one(trans_doc)
    
    await log_activity(current_user['user_id'], agent['name'], "Created booking", "booking", booking.booking_id, f"Created {booking.booking_type} booking for {customer['name']}")
    
    asyncio.create_task(send_booking_email(booking, customer['email']))
    
    return booking

@api_router.get("/bookings/{booking_id}")
async def get_booking(booking_id: str, current_user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({"booking_id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if isinstance(booking.get('created_at'), str):
        booking['created_at'] = datetime.fromisoformat(booking['created_at'])
    
    return booking

@api_router.put("/bookings/{booking_id}")
async def update_booking(booking_id: str, update_data: dict, current_user: dict = Depends(get_current_user)):
    update_data.pop('booking_id', None)
    update_data.pop('created_at', None)
    update_data.pop('customer_name', None)
    update_data.pop('customer_email', None)
    update_data.pop('agent_id', None)
    update_data.pop('agent_name', None)
    
    result = await db.bookings.update_one({"booking_id": booking_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Updated booking", "booking", booking_id)
    return {"message": "Booking updated successfully"}

@api_router.delete("/bookings/{booking_id}")
async def delete_booking(booking_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.bookings.delete_one({"booking_id": booking_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Deleted booking", "booking", booking_id)
    return {"message": "Booking deleted successfully"}

@api_router.put("/bookings/{booking_id}/status")
async def update_booking_status(booking_id: str, status_data: dict, current_user: dict = Depends(get_current_user)):
    new_status = status_data.get('status')
    if new_status not in ['pending', 'confirmed', 'cancelled', 'completed']:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.bookings.update_one({"booking_id": booking_id}, {"$set": {"status": new_status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), f"Updated booking status to {new_status}", "booking", booking_id)
    return {"message": "Booking status updated successfully"}

@api_router.get("/commissions", response_model=List[Commission])
async def get_commissions(current_user: dict = Depends(get_current_user)):
    filter_query = {}
    if current_user['role'] == 'agent':
        filter_query['agent_id'] = current_user['user_id']
    
    commissions = await db.commissions.find(filter_query, {"_id": 0}).to_list(1000)
    for comm in commissions:
        if isinstance(comm.get('created_at'), str):
            comm['created_at'] = datetime.fromisoformat(comm['created_at'])
        if comm.get('paid_date') and isinstance(comm['paid_date'], str):
            comm['paid_date'] = datetime.fromisoformat(comm['paid_date'])
    return commissions

@api_router.get("/commissions/{commission_id}")
async def get_commission(commission_id: str, current_user: dict = Depends(get_current_user)):
    commission = await db.commissions.find_one({"commission_id": commission_id}, {"_id": 0})
    if not commission:
        raise HTTPException(status_code=404, detail="Commission not found")
    
    if isinstance(commission.get('created_at'), str):
        commission['created_at'] = datetime.fromisoformat(commission['created_at'])
    if commission.get('paid_date') and isinstance(commission['paid_date'], str):
        commission['paid_date'] = datetime.fromisoformat(commission['paid_date'])
    
    return commission

@api_router.put("/commissions/{commission_id}")
async def update_commission(commission_id: str, update_data: dict, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can update commissions")
    
    update_data.pop('commission_id', None)
    update_data.pop('created_at', None)
    update_data.pop('agent_id', None)
    update_data.pop('booking_id', None)
    
    result = await db.commissions.update_one({"commission_id": commission_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Commission not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Updated commission", "commission", commission_id)
    return {"message": "Commission updated successfully"}

@api_router.delete("/commissions/{commission_id}")
async def delete_commission(commission_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can delete commissions")
    
    result = await db.commissions.delete_one({"commission_id": commission_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Commission not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Deleted commission", "commission", commission_id)
    return {"message": "Commission deleted successfully"}

@api_router.put("/commissions/{commission_id}/cancel")
async def cancel_commission(commission_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can cancel commissions")
    
    commission = await db.commissions.find_one({"commission_id": commission_id}, {"_id": 0})
    if not commission:
        raise HTTPException(status_code=404, detail="Commission not found")
    
    if commission['status'] == 'paid':
        raise HTTPException(status_code=400, detail="Cannot cancel a paid commission")
    
    result = await db.commissions.update_one(
        {"commission_id": commission_id},
        {"$set": {"status": "cancelled"}}
    )
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Cancelled commission", "commission", commission_id, f"Cancelled commission for {commission['agent_name']}")
    
    return {"message": "Commission cancelled successfully"}

@api_router.put("/commissions/{commission_id}/pay")
async def pay_commission(commission_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can pay commissions")
    
    commission = await db.commissions.find_one({"commission_id": commission_id}, {"_id": 0})
    if not commission:
        raise HTTPException(status_code=404, detail="Commission not found")
    
    if commission['status'] == 'paid':
        raise HTTPException(status_code=400, detail="Commission already paid")
    
    paid_date = datetime.now(timezone.utc).isoformat()
    await db.commissions.update_one(
        {"commission_id": commission_id},
        {"$set": {"status": "paid", "paid_date": paid_date}}
    )
    
    transaction = Transaction(
        transaction_type="commission",
        category="agent_commission",
        amount=commission['amount'],
        description=f"Commission paid to {commission['agent_name']}",
        reference_id=commission_id,
        created_by=current_user['user_id']
    )
    trans_doc = transaction.model_dump()
    trans_doc['created_at'] = trans_doc['created_at'].isoformat()
    await db.transactions.insert_one(trans_doc)
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Paid commission", "commission", commission_id, f"Paid ${commission['amount']} to {commission['agent_name']}")
    
    return {"message": "Commission paid successfully"}

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can view all transactions")
    
    transactions = await db.transactions.find({}, {"_id": 0}).to_list(1000)
    for trans in transactions:
        if isinstance(trans.get('created_at'), str):
            trans['created_at'] = datetime.fromisoformat(trans['created_at'])
    return transactions

@api_router.get("/transactions/{transaction_id}")
async def get_transaction(transaction_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can view transactions")
    
    transaction = await db.transactions.find_one({"transaction_id": transaction_id}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    if isinstance(transaction.get('created_at'), str):
        transaction['created_at'] = datetime.fromisoformat(transaction['created_at'])
    
    return transaction

@api_router.put("/transactions/{transaction_id}")
async def update_transaction(transaction_id: str, update_data: dict, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can update transactions")
    
    update_data.pop('transaction_id', None)
    update_data.pop('created_at', None)
    update_data.pop('created_by', None)
    
    result = await db.transactions.update_one({"transaction_id": transaction_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Updated transaction", "transaction", transaction_id)
    return {"message": "Transaction updated successfully"}

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can delete transactions")
    
    result = await db.transactions.delete_one({"transaction_id": transaction_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Deleted transaction", "transaction", transaction_id)
    return {"message": "Transaction deleted successfully"}

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(trans_data: TransactionCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can create transactions")
    
    transaction = Transaction(**trans_data.model_dump(), created_by=current_user['user_id'])
    
    doc = transaction.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.transactions.insert_one(doc)
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Created transaction", "transaction", transaction.transaction_id)
    
    return transaction

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    if current_user['role'] == 'admin':
        total_bookings = await db.bookings.count_documents({})
        total_customers = await db.customers.count_documents({})
        total_agents = await db.users.count_documents({"role": "agent"})
        
        bookings = await db.bookings.find({}, {"_id": 0}).to_list(10000)
        total_revenue = sum(b['total_amount'] for b in bookings)
        
        pending_commissions = await db.commissions.find({"status": "pending"}, {"_id": 0}).to_list(10000)
        total_pending_commission = sum(c['amount'] for c in pending_commissions)
        
        transactions = await db.transactions.find({}, {"_id": 0}).to_list(10000)
        total_expenses = sum(t['amount'] for t in transactions if t['transaction_type'] == 'expense')
        
        return {
            "total_bookings": total_bookings,
            "total_customers": total_customers,
            "total_agents": total_agents,
            "total_revenue": total_revenue,
            "total_expenses": total_expenses,
            "pending_commissions": total_pending_commission,
            "net_profit": total_revenue - total_expenses - total_pending_commission
        }
    else:
        agent_bookings = await db.bookings.find({"agent_id": current_user['user_id']}, {"_id": 0}).to_list(10000)
        total_bookings = len(agent_bookings)
        total_revenue = sum(b['total_amount'] for b in agent_bookings)
        
        agent_commissions = await db.commissions.find({"agent_id": current_user['user_id']}, {"_id": 0}).to_list(10000)
        total_commission = sum(c['amount'] for c in agent_commissions)
        pending_commission = sum(c['amount'] for c in agent_commissions if c['status'] == 'pending')
        paid_commission = sum(c['amount'] for c in agent_commissions if c['status'] == 'paid')
        
        return {
            "total_bookings": total_bookings,
            "total_revenue": total_revenue,
            "total_commission": total_commission,
            "pending_commission": pending_commission,
            "paid_commission": paid_commission
        }

@api_router.get("/activity-logs", response_model=List[ActivityLog])
async def get_activity_logs(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can view activity logs")
    
    logs = await db.activity_logs.find({}, {"_id": 0}).sort("timestamp", -1).to_list(100)
    for log in logs:
        if isinstance(log.get('timestamp'), str):
            log['timestamp'] = datetime.fromisoformat(log['timestamp'])
    return logs

@api_router.get("/reports/monthly")
async def get_monthly_report(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can view reports")
    
    from datetime import datetime
    from collections import defaultdict
    
    bookings = await db.bookings.find({}, {"_id": 0}).to_list(10000)
    
    monthly_data = defaultdict(lambda: {"bookings": 0, "revenue": 0})
    
    for booking in bookings:
        created_at = booking.get('created_at')
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
        
        month_key = created_at.strftime("%Y-%m")
        monthly_data[month_key]["bookings"] += 1
        monthly_data[month_key]["revenue"] += booking['total_amount']
    
    result = [{"month": k, **v} for k, v in sorted(monthly_data.items())]
    
    return result

@api_router.get("/settings")
async def get_settings(current_user: dict = Depends(get_current_user)):
    settings = await db.settings.find_one({}, {"_id": 0})
    if not settings:
        default_settings = {
            "company_name": "Horn Travel",
            "company_address": "",
            "company_phone": "",
            "company_email": "info@horntravel.com.au",
            "company_logo": "",
            "tax_rate": 0,
            "currency": "AUD"
        }
        await db.settings.insert_one(default_settings)
        return default_settings
    return settings

@api_router.put("/settings")
async def update_settings(settings_data: dict, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can update settings")
    
    result = await db.settings.update_one({}, {"$set": settings_data}, upsert=True)
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Updated settings", "settings", "company_settings")
    
    return {"message": "Settings updated successfully"}

@api_router.get("/bookings/{booking_id}/receipt")
async def get_booking_receipt(booking_id: str, current_user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({"booking_id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if isinstance(booking.get('created_at'), str):
        booking['created_at'] = datetime.fromisoformat(booking['created_at'])
    
    customer = await db.customers.find_one({"customer_id": booking['customer_id']}, {"_id": 0})
    settings = await db.settings.find_one({}, {"_id": 0})
    
    if not settings:
        settings = {
            "company_name": "Horn Travel",
            "company_address": "",
            "company_phone": "",
            "company_email": "info@horntravel.com.au",
            "company_logo": ""
        }
    
    receipt_data = {
        "booking": booking,
        "customer": customer,
        "settings": settings,
        "receipt_number": f"REC-{booking_id[:8].upper()}",
        "generated_at": datetime.now(timezone.utc).isoformat()
    }
    
    return receipt_data

@api_router.put("/bookings/{booking_id}/payment")
async def update_booking_payment(booking_id: str, payment_data: dict, current_user: dict = Depends(get_current_user)):
    paid_amount = float(payment_data.get('paid_amount', 0))
    
    booking = await db.bookings.find_one({"booking_id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    total_amount = booking['total_amount']
    
    if paid_amount >= total_amount:
        payment_status = "paid"
    elif paid_amount > 0:
        payment_status = "partial"
    else:
        payment_status = "unpaid"
    
    result = await db.bookings.update_one(
        {"booking_id": booking_id},
        {"$set": {"paid_amount": paid_amount, "payment_status": payment_status}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), f"Updated payment for booking", "booking", booking_id, f"Paid: ${paid_amount}")
    
    return {"message": "Payment updated successfully", "payment_status": payment_status}

@api_router.get("/itineraries", response_model=List[Itinerary])
async def get_itineraries(current_user: dict = Depends(get_current_user)):
    filter_query = {}
    if current_user['role'] == 'agent':
        filter_query['created_by'] = current_user['user_id']
    
    itineraries = await db.itineraries.find(filter_query, {"_id": 0}).to_list(1000)
    for itinerary in itineraries:
        if isinstance(itinerary.get('created_at'), str):
            itinerary['created_at'] = datetime.fromisoformat(itinerary['created_at'])
    return itineraries

@api_router.get("/itineraries/{itinerary_id}")
async def get_itinerary(itinerary_id: str, current_user: dict = Depends(get_current_user)):
    itinerary = await db.itineraries.find_one({"itinerary_id": itinerary_id}, {"_id": 0})
    if not itinerary:
        raise HTTPException(status_code=404, detail="Itinerary not found")
    
    if isinstance(itinerary.get('created_at'), str):
        itinerary['created_at'] = datetime.fromisoformat(itinerary['created_at'])
    
    return itinerary

@api_router.post("/itineraries", response_model=Itinerary)
async def create_itinerary(itinerary_data: ItineraryCreate, current_user: dict = Depends(get_current_user)):
    customer = await db.customers.find_one({"customer_id": itinerary_data.customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    itinerary = Itinerary(
        **itinerary_data.model_dump(),
        customer_name=customer['name'],
        customer_email=customer['email'],
        created_by=current_user['user_id']
    )
    
    doc = itinerary.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.itineraries.insert_one(doc)
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Created itinerary", "itinerary", itinerary.itinerary_id, f"Created itinerary: {itinerary.title}")
    
    return itinerary

@api_router.put("/itineraries/{itinerary_id}")
async def update_itinerary(itinerary_id: str, update_data: dict, current_user: dict = Depends(get_current_user)):
    update_data.pop('itinerary_id', None)
    update_data.pop('created_at', None)
    update_data.pop('created_by', None)
    update_data.pop('customer_name', None)
    update_data.pop('customer_email', None)
    
    result = await db.itineraries.update_one({"itinerary_id": itinerary_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Itinerary not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Updated itinerary", "itinerary", itinerary_id)
    return {"message": "Itinerary updated successfully"}

@api_router.delete("/itineraries/{itinerary_id}")
async def delete_itinerary(itinerary_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.itineraries.delete_one({"itinerary_id": itinerary_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Itinerary not found")
    
    await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Deleted itinerary", "itinerary", itinerary_id)
    return {"message": "Itinerary deleted successfully"}

@api_router.post("/itineraries/{itinerary_id}/send")
async def send_itinerary(itinerary_id: str, current_user: dict = Depends(get_current_user)):
    itinerary = await db.itineraries.find_one({"itinerary_id": itinerary_id}, {"_id": 0})
    if not itinerary:
        raise HTTPException(status_code=404, detail="Itinerary not found")
    
    settings = await db.settings.find_one({}, {"_id": 0})
    if not settings:
        settings = {
            "company_name": "Horn Travel",
            "company_email": "info@horntravel.com.au"
        }
    
    # Build daily activities HTML
    activities_html = ""
    for day, activities in sorted(itinerary.get('daily_activities', {}).items(), key=lambda x: int(x[0])):
        activities_html += f"""
        <div style="margin-bottom: 20px; padding: 15px; background: white; border-radius: 8px;">
            <h3 style="color: #0077C0; margin: 0 0 10px 0;">Day {day}</h3>
            <ul style="margin: 0; padding-left: 20px;">
        """
        for activity in activities:
            activities_html += f"<li style='margin: 5px 0; color: #333;'>{activity}</li>"
        activities_html += "</ul></div>"
    
    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0077C0 0%, #00A99D 100%); padding: 40px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 32px;">Your Custom Itinerary</h1>
            <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">{settings['company_name']}</p>
        </div>
        
        <div style="padding: 30px; background: #f8f9fa;">
            <div style="background: white; padding: 25px; border-radius: 8px; margin-bottom: 20px;">
                <h2 style="color: #0077C0; margin: 0 0 15px 0;">{itinerary['title']}</h2>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px;">
                    <div>
                        <p style="margin: 5px 0; color: #666; font-size: 14px;"><strong>Destination:</strong> {itinerary['destination']}</p>
                        <p style="margin: 5px 0; color: #666; font-size: 14px;"><strong>Duration:</strong> {itinerary['duration_days']} days</p>
                    </div>
                    <div>
                        <p style="margin: 5px 0; color: #00A99D; font-size: 24px; font-weight: bold; text-align: right;">
                            ${itinerary['suggested_price']:,.2f}
                        </p>
                        <p style="margin: 0; color: #666; font-size: 14px; text-align: right;">Suggested Price</p>
                    </div>
                </div>
                {f'<p style="color: #666; line-height: 1.6;">{itinerary.get("description", "")}</p>' if itinerary.get('description') else ''}
            </div>
            
            <h2 style="color: #0077C0; margin: 30px 0 15px 0;">Daily Itinerary</h2>
            {activities_html}
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin-top: 30px; text-align: center;">
                <p style="color: #666; margin: 0 0 15px 0;">Interested in this itinerary?</p>
                <p style="margin: 0;">
                    <a href="mailto:{settings['company_email']}" style="background: #0077C0; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                        Contact Us to Book
                    </a>
                </p>
            </div>
        </div>
        
        <div style="background: #0F172A; padding: 20px; text-align: center; color: #94a3b8; font-size: 12px;">
            <p>{settings['company_name']} | {settings['company_email']}</p>
        </div>
    </div>
    """
    
    try:
        await asyncio.to_thread(
            resend.Emails.send,
            {
                "from": SENDER_EMAIL,
                "to": [itinerary['customer_email']],
                "cc": [settings['company_email']],
                "subject": f"Your Custom Itinerary: {itinerary['title']}",
                "html": html_content
            }
        )
        
        await db.itineraries.update_one(
            {"itinerary_id": itinerary_id},
            {"$set": {"status": "sent"}}
        )
        
        await log_activity(current_user['user_id'], current_user.get('name', 'Unknown'), "Sent itinerary", "itinerary", itinerary_id, f"Sent to {itinerary['customer_email']}")
        
        return {"message": "Itinerary sent successfully"}
    except Exception as e:
        logger.error(f"Failed to send itinerary: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to send itinerary email")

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