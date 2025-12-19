"""
Pydantic Schemas for Request/Response Validation
Complete schemas for 4You Broadband ISP Management System
"""

from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List
from datetime import datetime


# ==================== Admin Schemas ====================

class AdminLogin(BaseModel):
    """Admin login credentials"""
    email: EmailStr
    password: str


class AdminChangePassword(BaseModel):
    """Admin password change request"""
    old_password: str
    new_password: str = Field(..., min_length=6, description="New password (minimum 6 characters)")


class Token(BaseModel):
    """JWT token response"""
    access_token: str
    token_type: str


class AdminInfo(BaseModel):
    """Admin user information"""
    email: str


# ==================== Plan Schemas ====================

class PlanBase(BaseModel):
    """Base broadband plan fields"""
    name: str = Field(..., min_length=1, max_length=100)
    price: int = Field(..., ge=0, description="Monthly price in INR")
    speed: str = Field(..., min_length=1, max_length=50)
    data_limit: str = Field(..., min_length=1, max_length=50)
    commitment: str = Field(..., min_length=1, max_length=50)


class PlanCreate(PlanBase):
    """Schema for creating a new plan"""
    pass


class PlanUpdate(PlanBase):
    """Schema for updating an existing plan"""
    pass


class PlanResponse(PlanBase):
    """Plan response with metadata"""
    id: str
    created_at: datetime
    
    class Config:
        from_attributes = True


# ==================== Document Schema ====================

class Document(BaseModel):
    """Document metadata"""
    id: str
    name: str
    type: str  # Document type (e.g., 'Aadhaar', 'Contract', 'ID Proof')
    url: str
    file_type: str  # MIME type
    size: int  # File size in bytes
    uploaded_at: str


# ==================== User Schemas ====================

class UserBase(BaseModel):
    """Base user fields"""
    name: str = Field(..., min_length=1, max_length=200)
    phone: str = Field(..., pattern=r'^\d{10}$', description="10-digit phone number")
    email: EmailStr
    user_password: str = Field(..., min_length=1, max_length=100)
    address: str = Field(..., min_length=1, max_length=500)
    photo: Optional[str] = Field(None, description="User photo URL or base64 data")
    document_url: Optional[str] = Field(None, max_length=500)  # Deprecated
    documents: Optional[List[Document]] = Field(None, description="List of uploaded documents")
    cs_id: str = Field(..., min_length=1, max_length=50, description="Customer Service ID")
    status: str = Field(default="Active", pattern="^(Active|Suspended|Churned)$")
    
    @validator('photo')
    def validate_photo(cls, v):
        """Validate photo field - can be URL or base64 data"""
        if v is None or v.strip() == "":
            return None
        
        if v.startswith(('http://', 'https://', 'data:image/', '/')):
            return v
        
        raise ValueError('Photo must be a valid URL or base64 data URI')


class UserCreate(UserBase):
    """Schema for creating a new user"""
    pass


class UserUpdate(UserBase):
    """Schema for updating an existing user"""
    pass


class UserResponse(UserBase):
    """User response with full details"""
    id: str
    broadband_plan_id: str
    payment_status: str
    old_pending_amount: int
    payment_due_date: Optional[str]
    created_at: str
    
    class Config:
        from_attributes = True


class BillingUpdate(BaseModel):
    """Schema for updating user billing information"""
    broadband_plan_id: str
    payment_status: str = Field(..., pattern="^(Pending|Verified)$")
    old_pending_amount: int = Field(..., ge=0)
    payment_due_date: str


class OldPendingUpdate(BaseModel):
    """Schema for updating old pending amount only"""
    old_pending_amount: int = Field(..., ge=0)


# ==================== Upload Response Schemas ====================

class PhotoUploadResponse(BaseModel):
    """Photo upload response"""
    photo_url: str
    filename: str
    size: int
    content_type: str


class DocumentsUploadResponse(BaseModel):
    """Documents upload response"""
    documents: List[Document]
    count: int


class DeleteResponse(BaseModel):
    """Generic delete response"""
    message: str
    document_id: Optional[str] = None