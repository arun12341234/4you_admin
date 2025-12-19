"""
SQLAlchemy Database Models
Complete schema for 4You Broadband ISP Management System
"""

from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Enum as SQLEnum, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import enum

Base = declarative_base()


class UserStatus(str, enum.Enum):
    """Enum for user account status"""
    ACTIVE = "Active"
    SUSPENDED = "Suspended"
    CHURNED = "Churned"


class PaymentStatus(str, enum.Enum):
    """Enum for payment verification status"""
    PENDING = "Pending"
    VERIFIED = "Verified"


class Admin(Base):
    """Admin user table for authentication"""
    __tablename__ = "admins"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f"<Admin(id={self.id}, email='{self.email}')>"


class BroadbandPlan(Base):
    """Broadband service plans with pricing and specifications"""
    __tablename__ = "broadband_plans"
    
    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    price = Column(Integer, nullable=False)  # Monthly price in INR
    speed = Column(String, nullable=False)   # e.g., "100 Mbps"
    data_limit = Column(String, nullable=False)  # e.g., "Unlimited"
    commitment = Column(String, nullable=False)  # e.g., "3 Months"
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    users = relationship("User", back_populates="plan")

    def __repr__(self):
        return f"<BroadbandPlan(id='{self.id}', name='{self.name}', price={self.price})>"


class User(Base):
    """Broadband customers/users table"""
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, index=True)
    cs_id = Column(String, unique=True, index=True, nullable=False)  # Customer Service ID
    name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    email = Column(String, nullable=False)
    user_password = Column(String, nullable=False)  # User portal password
    address = Column(String, nullable=False)
    photo = Column(Text, nullable=True)  # User photo URL
    document_url = Column(String, nullable=True)  # Deprecated - kept for backward compatibility
    documents = Column(JSON, nullable=True)  # Array of document objects (JSON)
    status = Column(SQLEnum(UserStatus), default=UserStatus.ACTIVE)
    broadband_plan_id = Column(String, ForeignKey("broadband_plans.id"))
    payment_status = Column(SQLEnum(PaymentStatus), default=PaymentStatus.PENDING)
    old_pending_amount = Column(Integer, default=0)  # Carry-forward debt
    payment_due_date = Column(String, nullable=True)  # Due date or "Paid"
    created_at = Column(String, nullable=False)  # Account creation date
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    plan = relationship("BroadbandPlan", back_populates="users")

    def __repr__(self):
        return f"<User(id='{self.id}', name='{self.name}', cs_id='{self.cs_id}')>"