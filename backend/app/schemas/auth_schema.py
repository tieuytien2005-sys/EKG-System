# ============================================
# auth_schema.py - Pydantic schemas cho Authentication
# Định nghĩa cấu trúc dữ liệu request/response
# cho các API đăng ký, đăng nhập, token
# ============================================

from pydantic import BaseModel, Field
from typing import Optional


class UserRegister(BaseModel):
    """Schema đăng ký tài khoản mới"""
    username: str = Field(..., min_length=3, max_length=50, description="Tên đăng nhập", example="sv001")
    password: str = Field(..., min_length=6, max_length=100, description="Mật khẩu", example="123456")
    msv: str = Field(..., description="Mã sinh viên (phải đã tồn tại trong hệ thống)", example="SV001")


class UserLogin(BaseModel):
    """Schema đăng nhập"""
    username: str = Field(..., description="Tên đăng nhập", example="admin")
    password: str = Field(..., description="Mật khẩu", example="admin123")


class TokenResponse(BaseModel):
    """Schema response trả JWT token"""
    access_token: str
    token_type: str = "bearer"
    role: str
    msv: Optional[str] = None
    username: str


class UserResponse(BaseModel):
    """Schema response thông tin user"""
    username: str
    role: str
    msv: Optional[str] = None
    ho_ten: Optional[str] = None
