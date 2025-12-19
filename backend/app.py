"""
FastAPI Main Application
4You Broadband ISP Management System - Complete Backend
Version: 1.0.0
"""

from fastapi import FastAPI, Depends, HTTPException, status, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta, date
from pathlib import Path
import uuid
import os
from dotenv import load_dotenv

from database import get_db, init_db
from models import Admin, BroadbandPlan, User
from schemas import (
    AdminLogin, AdminChangePassword, Token, AdminInfo,
    PlanCreate, PlanUpdate, PlanResponse,
    UserCreate, UserUpdate, UserResponse,
    BillingUpdate, OldPendingUpdate,
    PhotoUploadResponse, DocumentsUploadResponse, DeleteResponse
)
from auth import (
    verify_password, get_password_hash, create_access_token,
    get_current_admin, ACCESS_TOKEN_EXPIRE_MINUTES, authenticate_admin
)

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="4You Broadband ISP Management API",
    description="Complete ISP management system with user, plan, billing, and document management",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ==================== CORS Configuration ====================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== File Upload Configuration ====================

# Create upload directories
UPLOAD_DIR = Path("uploads")
PHOTO_DIR = UPLOAD_DIR / "photos"
DOCUMENT_DIR = UPLOAD_DIR / "documents"

PHOTO_DIR.mkdir(parents=True, exist_ok=True)
DOCUMENT_DIR.mkdir(parents=True, exist_ok=True)

# Serve static files
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# File upload limits
MAX_PHOTO_SIZE = int(os.getenv("MAX_PHOTO_SIZE_MB", "5")) * 1024 * 1024
MAX_DOCUMENT_SIZE = int(os.getenv("MAX_DOCUMENT_SIZE_MB", "10")) * 1024 * 1024
MAX_DOCUMENTS_PER_UPLOAD = int(os.getenv("MAX_DOCUMENTS_PER_UPLOAD", "10"))



"""
FastAPI Main Application
4You Broadband ISP Management System - Complete Backend with Auto Backup
Version: 1.0.1
"""

from fastapi import FastAPI, Depends, HTTPException, status, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta, date
from pathlib import Path
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import uuid
import os
from dotenv import load_dotenv

from database import get_db, init_db
from models import Admin, BroadbandPlan, User
from schemas import (
    AdminLogin, AdminChangePassword, Token, AdminInfo,
    PlanCreate, PlanUpdate, PlanResponse,
    UserCreate, UserUpdate, UserResponse,
    BillingUpdate, OldPendingUpdate,
    PhotoUploadResponse, DocumentsUploadResponse, DeleteResponse
)
from auth import (
    verify_password, get_password_hash, create_access_token,
    get_current_admin, ACCESS_TOKEN_EXPIRE_MINUTES, authenticate_admin
)
from backup import get_backup_manager, perform_backup

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="4You Broadband ISP Management API",
    description="Complete ISP management system with user, plan, billing, document management, and auto-backup",
    version="1.0.1",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ==================== CORS Configuration ====================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== File Upload Configuration ====================

UPLOAD_DIR = Path("uploads")
PHOTO_DIR = UPLOAD_DIR / "photos"
DOCUMENT_DIR = UPLOAD_DIR / "documents"

PHOTO_DIR.mkdir(parents=True, exist_ok=True)
DOCUMENT_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

MAX_PHOTO_SIZE = int(os.getenv("MAX_PHOTO_SIZE_MB", "5")) * 1024 * 1024
MAX_DOCUMENT_SIZE = int(os.getenv("MAX_DOCUMENT_SIZE_MB", "10")) * 1024 * 1024
MAX_DOCUMENTS_PER_UPLOAD = int(os.getenv("MAX_DOCUMENTS_PER_UPLOAD", "10"))






# ==================== Startup Event ====================

@app.on_event("startup")
async def startup_event():
    """
    Initialize database and seed default data on application startup.
    """
    print("=" * 70)
    print("🚀 Starting 4You Broadband ISP Management System")
    print("=" * 70)
    
    # Initialize database
    init_db()
    
    # Get database session
    db = next(get_db())
    
    try:
        # Create admin if not exists
        admin = db.query(Admin).filter(Admin.email == os.getenv("ADMIN_EMAIL")).first()
        if not admin:
            admin = Admin(
                email=os.getenv("ADMIN_EMAIL"),
                hashed_password=get_password_hash(os.getenv("ADMIN_PASSWORD"))
            )
            db.add(admin)
            db.commit()
            print(f"✅ Admin created: {admin.email}")
        else:
            print(f"ℹ️  Admin exists: {admin.email}")
        
        # Create default plans if not exist
        if db.query(BroadbandPlan).count() == 0:
            plans = [
                BroadbandPlan(
                    id="p1",
                    name="Basic Blast",
                    price=499,
                    speed="50 Mbps",
                    data_limit="200 GB",
                    commitment="1 Month"
                ),
                BroadbandPlan(
                    id="p2",
                    name="Standard Surge",
                    price=999,
                    speed="100 Mbps",
                    data_limit="Unlimited",
                    commitment="3 Months"
                ),
                BroadbandPlan(
                    id="p3",
                    name="Premium Power",
                    price=1499,
                    speed="300 Mbps",
                    data_limit="Unlimited",
                    commitment="6 Months"
                ),
            ]
            for plan in plans:
                db.add(plan)
            db.commit()
            print(f"✅ Created {len(plans)} default plans")
        else:
            print(f"ℹ️  Plans exist: {db.query(BroadbandPlan).count()}")
        
        # Create sample users if not exist
        if db.query(User).count() == 0:
            today = date.today()
            overdue = (today - timedelta(days=5)).strftime("%Y-%m-%d")
            future = (today + timedelta(days=18)).strftime("%Y-%m-%d")
            
            users = [
                User(
                    id="usr_001", cs_id="CS_P001", name="Priya Sharma",
                    phone="9876543210", email="priya@sharma.com", user_password="priaP",
                    address="12-B, Indiranagar, Bangalore",
                    photo="https://i.pravatar.cc/300?img=5",
                    broadband_plan_id="p2", payment_status="Verified", status="Active",
                    created_at="2024-10-25",
                    document_url="https://placehold.co/600x400/007bff/ffffff?text=Priya",
                    documents=[],
                    old_pending_amount=0, payment_due_date="Paid"
                ),
                User(
                    id="usr_002", cs_id="CS_A002", name="Amit Singh",
                    phone="9900112233", email="amit@singh.in", user_password="amits",
                    address="Flat 502, DLF Towers, Gurgaon",
                    photo="https://i.pravatar.cc/300?img=12",
                    broadband_plan_id="p3", payment_status="Pending", status="Suspended",
                    created_at="2024-11-01", documents=[],
                    old_pending_amount=1500, payment_due_date=overdue
                ),
                User(
                    id="usr_003", cs_id="CS_S003", name="Sunita Rao",
                    phone="8787878787", email="sunita@rao.org", user_password="sunitaR",
                    address="Old Market Road, Pune",
                    photo="https://i.pravatar.cc/300?img=9",
                    broadband_plan_id="p1", payment_status="Verified", status="Active",
                    created_at="2024-11-10",
                    document_url="https://placehold.co/600x400/28a745/ffffff?text=Sunita",
                    documents=[], old_pending_amount=500, payment_due_date="Paid"
                ),
            ]
            for user in users:
                db.add(user)
            db.commit()
            print(f"✅ Created {len(users)} sample users")
        else:
            print(f"ℹ️  Users exist: {db.query(User).count()}")
        
        print("=" * 70)
        print("✅ Startup complete! API ready at http://localhost:8000")
        print("📚 Docs: http://localhost:8000/docs")
        print("=" * 70)
        
    except Exception as e:
        print(f"❌ Startup error: {e}")
        db.rollback()
    finally:
        db.close()


# ==================== Root Endpoint ====================

@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "name": "4You Broadband ISP Management API",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
        "redoc": "/redoc",
        "features": [
            "User Management",
            "Plan Management",
            "Billing & Payments",
            "Photo Upload",
            "Document Management",
            "JWT Authentication"
        ]
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "database": "connected"
    }


# ==================== AUTH ENDPOINTS ====================

@app.post("/api/auth/login", response_model=Token, tags=["Authentication"])
async def login(credentials: AdminLogin, db: Session = Depends(get_db)):
    """Admin login - returns JWT access token"""
    admin = authenticate_admin(db, credentials.email, credentials.password)
    
    if not admin:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication Failed: Username or password is incorrect.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": admin.email}, 
        expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}


@app.post("/api/auth/change-password", tags=["Authentication"])
async def change_password(
    password_data: AdminChangePassword,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Change admin password"""
    if not verify_password(password_data.old_password, current_admin.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The existing password is not correct. Check your keys, Admin!"
        )
    
    current_admin.hashed_password = get_password_hash(password_data.new_password)
    db.commit()
    
    return {"message": "Password updated successfully"}


@app.get("/api/auth/me", response_model=AdminInfo, tags=["Authentication"])
async def get_current_admin_info(current_admin: Admin = Depends(get_current_admin)):
    """Get current authenticated admin information"""
    return {"email": current_admin.email}


# ==================== UPLOAD ENDPOINTS ====================

@app.post("/api/upload/photo", response_model=PhotoUploadResponse, tags=["Upload"])
async def upload_photo(
    file: UploadFile = File(...),
    current_admin: Admin = Depends(get_current_admin)
):
    """
    Upload user photo
    - Accepts: JPG, JPEG, PNG, GIF, WEBP
    - Max size: 5MB
    """
    allowed_types = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type. Allowed: {', '.join(allowed_types)}"
        )
    
    contents = await file.read()
    
    if len(contents) > MAX_PHOTO_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds {MAX_PHOTO_SIZE // (1024*1024)}MB limit"
        )
    
    file_ext = Path(file.filename).suffix
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = PHOTO_DIR / unique_filename
    
    with open(file_path, "wb") as f:
        f.write(contents)
    
    photo_url = f"/uploads/photos/{unique_filename}"
    
    return {
        "photo_url": photo_url,
        "filename": unique_filename,
        "size": len(contents),
        "content_type": file.content_type
    }


@app.delete("/api/upload/photo", tags=["Upload"])
async def delete_photo(
    photo_url: str,
    current_admin: Admin = Depends(get_current_admin)
):
    """Delete uploaded photo"""
    try:
        filename = photo_url.split("/")[-1]
        file_path = PHOTO_DIR / filename
        
        if file_path.exists():
            file_path.unlink()
            return {"message": "Photo deleted successfully"}
        else:
            raise HTTPException(status_code=404, detail="Photo not found")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to delete photo: {str(e)}")


@app.post("/api/upload/documents", response_model=DocumentsUploadResponse, tags=["Upload"])
async def upload_documents(
    files: List[UploadFile] = File(...),
    document_types: Optional[str] = None,
    current_admin: Admin = Depends(get_current_admin)
):
    """
    Upload multiple documents
    - Max files: 10
    - Max size per file: 10MB
    - Accepts: PDF, JPG, PNG, DOC, DOCX
    """
    if len(files) > MAX_DOCUMENTS_PER_UPLOAD:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_DOCUMENTS_PER_UPLOAD} files allowed"
        )
    
    types_list = []
    if document_types:
        types_list = [t.strip() for t in document_types.split(',')]
    
    allowed_types = [
        "application/pdf", "image/jpeg", "image/jpg", "image/png",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ]
    
    uploaded_documents = []
    
    for idx, file in enumerate(files):
        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid type for {file.filename}"
            )
        
        contents = await file.read()
        
        if len(contents) > MAX_DOCUMENT_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"{file.filename} exceeds 10MB"
            )
        
        file_ext = Path(file.filename).suffix
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        file_path = DOCUMENT_DIR / unique_filename
        
        with open(file_path, "wb") as f:
            f.write(contents)
        
        doc_type = types_list[idx] if idx < len(types_list) else "General Document"
        
        document = {
            "id": str(uuid.uuid4()),
            "name": file.filename,
            "type": doc_type,
            "url": f"/uploads/documents/{unique_filename}",
            "file_type": file.content_type,
            "size": len(contents),
            "uploaded_at": datetime.utcnow().isoformat()
        }
        
        uploaded_documents.append(document)
    
    return {"documents": uploaded_documents, "count": len(uploaded_documents)}


@app.delete("/api/upload/document/{document_id}", response_model=DeleteResponse, tags=["Upload"])
async def delete_document(
    document_id: str,
    document_url: str,
    current_admin: Admin = Depends(get_current_admin)
):
    """Delete uploaded document"""
    try:
        filename = document_url.split("/")[-1]
        file_path = DOCUMENT_DIR / filename
        
        if file_path.exists():
            file_path.unlink()
            return {"message": "Document deleted successfully", "document_id": document_id}
        else:
            raise HTTPException(status_code=404, detail="Document not found")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to delete: {str(e)}")


# ==================== PLAN ENDPOINTS ====================

@app.get("/api/plans", response_model=List[PlanResponse], tags=["Plans"])
async def get_plans(
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Get all broadband plans"""
    return db.query(BroadbandPlan).all()


@app.post("/api/plans", response_model=PlanResponse, status_code=201, tags=["Plans"])
async def create_plan(
    plan: PlanCreate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Create new broadband plan"""
    new_plan = BroadbandPlan(
        id=f"plan_{int(datetime.utcnow().timestamp() * 1000)}",
        **plan.dict()
    )
    db.add(new_plan)
    db.commit()
    db.refresh(new_plan)
    return new_plan


@app.put("/api/plans/{plan_id}", response_model=PlanResponse, tags=["Plans"])
async def update_plan(
    plan_id: str,
    plan: PlanUpdate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Update broadband plan"""
    db_plan = db.query(BroadbandPlan).filter(BroadbandPlan.id == plan_id).first()
    if not db_plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found")
    
    for key, value in plan.dict().items():
        setattr(db_plan, key, value)
    
    db.commit()
    db.refresh(db_plan)
    return db_plan


@app.delete("/api/plans/{plan_id}", tags=["Plans"])
async def delete_plan(
    plan_id: str,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Delete broadband plan"""
    db_plan = db.query(BroadbandPlan).filter(BroadbandPlan.id == plan_id).first()
    if not db_plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found")
    
    db.delete(db_plan)
    db.commit()
    return {"message": f"Plan '{db_plan.name}' deleted successfully"}


# ==================== USER ENDPOINTS ====================

@app.get("/api/users", response_model=List[UserResponse], tags=["Users"])
async def get_users(
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Get all users"""
    return db.query(User).all()


@app.post("/api/users", response_model=UserResponse, status_code=201, tags=["Users"])
async def create_user(
    user: UserCreate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Create new user"""
    existing = db.query(User).filter(User.cs_id == user.cs_id).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"CS ID '{user.cs_id}' exists")
    
    first_plan = db.query(BroadbandPlan).first()
    if not first_plan:
        raise HTTPException(status_code=400, detail="No plans available")
    
    today = date.today()
    due_date = today + timedelta(days=15)
    
    new_user = User(
        id=f"usr_{int(datetime.utcnow().timestamp() * 1000)}",
        broadband_plan_id=first_plan.id,
        payment_status="Pending",
        old_pending_amount=0,
        created_at=today.strftime("%Y-%m-%d"),
        payment_due_date=due_date.strftime("%Y-%m-%d"),
        **user.dict()
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@app.put("/api/users/{user_id}", response_model=UserResponse, tags=["Users"])
async def update_user(
    user_id: str,
    user: UserUpdate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Update user"""
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail=f"User '{user_id}' not found")
    
    if user.cs_id != db_user.cs_id:
        existing = db.query(User).filter(User.cs_id == user.cs_id).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"CS ID '{user.cs_id}' exists")
    
    for key, value in user.dict().items():
        setattr(db_user, key, value)
    
    db.commit()
    db.refresh(db_user)
    return db_user


@app.delete("/api/users/{user_id}", tags=["Users"])
async def delete_user(
    user_id: str,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Delete user"""
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail=f"User '{user_id}' not found")
    
    user_name = db_user.name
    db.delete(db_user)
    db.commit()
    return {"message": f"User '{user_name}' deleted successfully"}


@app.put("/api/users/{user_id}/billing", response_model=UserResponse, tags=["Users"])
async def update_user_billing(
    user_id: str,
    billing: BillingUpdate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Update user billing"""
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail=f"User '{user_id}' not found")
    
    plan = db.query(BroadbandPlan).filter(BroadbandPlan.id == billing.broadband_plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan '{billing.broadband_plan_id}' not found")
    
    db_user.broadband_plan_id = billing.broadband_plan_id
    db_user.payment_status = billing.payment_status
    db_user.old_pending_amount = billing.old_pending_amount
    db_user.payment_due_date = billing.payment_due_date
    
    db.commit()
    db.refresh(db_user)
    return db_user


@app.put("/api/users/{user_id}/old-pending", response_model=UserResponse, tags=["Users"])
async def update_old_pending(
    user_id: str,
    pending: OldPendingUpdate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Update old pending amount"""
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail=f"User '{user_id}' not found")
    
    db_user.old_pending_amount = pending.old_pending_amount
    db.commit()
    db.refresh(db_user)
    return db_user


@app.get("/api/users/{user_id}/documents", tags=["Users"])
async def get_user_documents(
    user_id: str,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Get all documents for specific user"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail=f"User '{user_id}' not found")
    
    return {
        "user_id": user_id,
        "user_name": user.name,
        "documents": user.documents or []
    }








# ==================== Backup Scheduler Setup ====================

scheduler = BackgroundScheduler()


def setup_backup_scheduler():
    """Setup automatic backup scheduler"""
    backup_hour = int(os.getenv("BACKUP_HOUR", "2"))  # Default: 2 AM
    backup_minute = int(os.getenv("BACKUP_MINUTE", "0"))
    
    # Schedule daily backup
    scheduler.add_job(
        perform_backup,
        trigger=CronTrigger(hour=backup_hour, minute=backup_minute),
        id='daily_backup',
        name='Daily Database Backup',
        replace_existing=True
    )
    
    scheduler.start()
    print(f"✅ Backup scheduler started - Daily backups at {backup_hour:02d}:{backup_minute:02d}")


# ==================== Startup Event ====================

@app.on_event("startup")
async def startup_event():
    """Initialize database, seed data, and start backup scheduler"""
    print("=" * 70)
    print("🚀 Starting 4You Broadband ISP Management System")
    print("=" * 70)
    
    # Initialize database
    init_db()
    
    # Setup backup scheduler
    setup_backup_scheduler()
    
    # Create initial backup
    try:
        backup_manager = get_backup_manager()
        backup_manager.create_backup()
        print("✅ Initial backup created")
    except Exception as e:
        print(f"⚠️  Initial backup failed: {e}")
    
    # Get database session
    db = next(get_db())
    
    try:
        # Create admin if not exists
        admin = db.query(Admin).filter(Admin.email == os.getenv("ADMIN_EMAIL")).first()
        if not admin:
            admin = Admin(
                email=os.getenv("ADMIN_EMAIL"),
                hashed_password=get_password_hash(os.getenv("ADMIN_PASSWORD"))
            )
            db.add(admin)
            db.commit()
            print(f"✅ Admin created: {admin.email}")
        else:
            print(f"ℹ️  Admin exists: {admin.email}")
        
        # Create default plans if not exist
        if db.query(BroadbandPlan).count() == 0:
            plans = [
                BroadbandPlan(
                    id="p1", name="Basic Blast", price=499,
                    speed="50 Mbps", data_limit="200 GB", commitment="1 Month"
                ),
                BroadbandPlan(
                    id="p2", name="Standard Surge", price=999,
                    speed="100 Mbps", data_limit="Unlimited", commitment="3 Months"
                ),
                BroadbandPlan(
                    id="p3", name="Premium Power", price=1499,
                    speed="300 Mbps", data_limit="Unlimited", commitment="6 Months"
                ),
            ]
            for plan in plans:
                db.add(plan)
            db.commit()
            print(f"✅ Created {len(plans)} default plans")
        else:
            print(f"ℹ️  Plans exist: {db.query(BroadbandPlan).count()}")
        
        # Create sample users if not exist
        if db.query(User).count() == 0:
            today = date.today()
            overdue = (today - timedelta(days=5)).strftime("%Y-%m-%d")
            future = (today + timedelta(days=18)).strftime("%Y-%m-%d")
            
            users = [
                User(
                    id="usr_001", cs_id="CS_P001", name="Priya Sharma",
                    phone="9876543210", email="priya@sharma.com", user_password="priaP",
                    address="12-B, Indiranagar, Bangalore",
                    photo="https://i.pravatar.cc/300?img=5",
                    broadband_plan_id="p2", payment_status="Verified", status="Active",
                    created_at="2024-10-25", documents=[],
                    old_pending_amount=0, payment_due_date="Paid"
                ),
                User(
                    id="usr_002", cs_id="CS_A002", name="Amit Singh",
                    phone="9900112233", email="amit@singh.in", user_password="amits",
                    address="Flat 502, DLF Towers, Gurgaon",
                    photo="https://i.pravatar.cc/300?img=12",
                    broadband_plan_id="p3", payment_status="Pending", status="Suspended",
                    created_at="2024-11-01", documents=[],
                    old_pending_amount=1500, payment_due_date=overdue
                ),
                User(
                    id="usr_003", cs_id="CS_S003", name="Sunita Rao",
                    phone="8787878787", email="sunita@rao.org", user_password="sunitaR",
                    address="Old Market Road, Pune",
                    photo="https://i.pravatar.cc/300?img=9",
                    broadband_plan_id="p1", payment_status="Verified", status="Active",
                    created_at="2024-11-10", documents=[],
                    old_pending_amount=500, payment_due_date="Paid"
                ),
            ]
            for user in users:
                db.add(user)
            db.commit()
            print(f"✅ Created {len(users)} sample users")
        else:
            print(f"ℹ️  Users exist: {db.query(User).count()}")
        
        print("=" * 70)
        print("✅ Startup complete! API ready at http://localhost:8000")
        print("📚 Docs: http://localhost:8000/docs")
        print("💾 Backups: ./backups directory")
        print("=" * 70)
        
    except Exception as e:
        print(f"❌ Startup error: {e}")
        db.rollback()
    finally:
        db.close()


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    scheduler.shutdown()
    print("🛑 Backup scheduler stopped")


# ==================== Root & Health Endpoints ====================

@app.get("/")
async def root():
    """Root endpoint with API information"""
    backup_stats = get_backup_manager().get_backup_stats()
    
    return {
        "name": "4You Broadband ISP Management API",
        "version": "1.0.1",
        "status": "operational",
        "docs": "/docs",
        "redoc": "/redoc",
        "features": [
            "User Management",
            "Plan Management",
            "Billing & Payments",
            "Photo Upload",
            "Document Management",
            "JWT Authentication",
            "Automatic Backups"
        ],
        "backup_info": {
            "enabled": True,
            "total_backups": backup_stats["total_backups"],
            "newest_backup": backup_stats["newest_backup"]
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    backup_stats = get_backup_manager().get_backup_stats()
    
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "database": "connected",
        "backups": {
            "enabled": True,
            "total": backup_stats["total_backups"],
            "latest": backup_stats["newest_backup"]
        }
    }


# ==================== BACKUP ENDPOINTS ====================

@app.post("/api/backup/create", tags=["Backup"])
async def create_manual_backup(current_admin: Admin = Depends(get_current_admin)):
    """
    Manually trigger a database backup.
    Requires admin authentication.
    """
    try:
        manager = get_backup_manager()
        backup_path = manager.create_backup()
        
        return {
            "message": "Backup created successfully",
            "backup_path": backup_path,
            "created_at": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Backup failed: {str(e)}")


@app.get("/api/backup/list", tags=["Backup"])
async def list_backups(current_admin: Admin = Depends(get_current_admin)):
    """
    Get list of all available backups.
    Requires admin authentication.
    """
    try:
        manager = get_backup_manager()
        backups = manager.get_backup_list()
        
        return {
            "backups": backups,
            "total": len(backups)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list backups: {str(e)}")


@app.get("/api/backup/stats", tags=["Backup"])
async def get_backup_stats(current_admin: Admin = Depends(get_current_admin)):
    """
    Get backup statistics and configuration.
    Requires admin authentication.
    """
    try:
        manager = get_backup_manager()
        stats = manager.get_backup_stats()
        
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get stats: {str(e)}")


@app.post("/api/backup/restore/{backup_filename}", tags=["Backup"])
async def restore_backup(
    backup_filename: str,
    current_admin: Admin = Depends(get_current_admin)
):
    """
    Restore database from a backup file.
    **WARNING**: This will replace the current database!
    Requires admin authentication.
    """
    try:
        manager = get_backup_manager()
        success = manager.restore_backup(backup_filename)
        
        if success:
            return {
                "message": "Database restored successfully",
                "backup_filename": backup_filename,
                "restored_at": datetime.now().isoformat(),
                "warning": "Server restart recommended"
            }
        else:
            raise HTTPException(status_code=400, detail="Restore failed")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Restore failed: {str(e)}")


@app.delete("/api/backup/cleanup", tags=["Backup"])
async def cleanup_old_backups(current_admin: Admin = Depends(get_current_admin)):
    """
    Manually trigger cleanup of old backups.
    Removes backups older than retention period.
    Requires admin authentication.
    """
    try:
        manager = get_backup_manager()
        manager.cleanup_old_backups()
        
        return {
            "message": "Cleanup completed successfully",
            "cleaned_at": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cleanup failed: {str(e)}")


# ... (Keep all existing endpoints: AUTH, UPLOAD, PLANS, USERS - no changes needed)
# ... (The rest of app.py remains exactly the same)


# ==================== Run Application ====================

# if __name__ == "__main__":
#     import uvicorn
    
#     print("\n" + "=" * 70)
#     print("🚀 4You Broadband ISP Management System with Auto-Backup")
#     print("=" * 70 + "\n")
    
#     uvicorn.run(
#         "backup_app:app",
#         host="0.0.0.0",
#         port=8001,
#         reload=True,
#         log_level="info"
#     )

# ==================== Run Application ====================

if __name__ == "__main__":
    import uvicorn
    
    print("\n" + "=" * 70)
    print("🚀 4You Broadband ISP Management System")
    print("=" * 70 + "\n")
    
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )