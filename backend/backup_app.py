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

if __name__ == "__main__":
    import uvicorn
    
    print("\n" + "=" * 70)
    print("🚀 4You Broadband ISP Management System with Auto-Backup")
    print("=" * 70 + "\n")
    
    uvicorn.run(
        "backup_app:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info"
    )
