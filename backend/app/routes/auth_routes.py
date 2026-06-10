# ============================================
# auth_routes.py - API endpoints cho Authentication
# Cung cấp các endpoint đăng ký, đăng nhập, thông tin user:
# - POST /api/auth/register  : Đăng ký tài khoản mới
# - POST /api/auth/login     : Đăng nhập
# - GET  /api/auth/me        : Lấy thông tin user hiện tại
# ============================================

from fastapi import APIRouter, Depends
from neo4j import Session

from app.database.neo4j_driver import get_db
from app.schemas.auth_schema import (
    UserRegister,
    UserLogin,
    TokenResponse,
    UserResponse,
)
from app.services.auth_service import AuthService
from app.utils.auth import get_current_user

router = APIRouter()


@router.post("/auth/register", response_model=TokenResponse, status_code=201)
def register(user: UserRegister, db: Session = Depends(get_db)):
    """Đăng ký tài khoản user mới (cần mã sinh viên đã tồn tại)"""
    service = AuthService(db)
    return service.register(
        username=user.username,
        password=user.password,
        msv=user.msv,
    )


@router.post("/auth/login", response_model=TokenResponse)
def login(user: UserLogin, db: Session = Depends(get_db)):
    """Đăng nhập và nhận JWT token"""
    service = AuthService(db)
    return service.login(
        username=user.username,
        password=user.password,
    )


@router.get("/auth/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Lấy thông tin user đang đăng nhập"""
    service = AuthService(db)
    return service.get_me(current_user["username"])
