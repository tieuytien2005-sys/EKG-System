# ============================================
# auth.py - JWT Authentication Utilities
# Tạo và verify JWT token
# FastAPI Dependencies cho xác thực & phân quyền
# ============================================

from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import settings

# ---- Password Hashing ----
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ---- JWT Bearer scheme ----
security = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Hash password bằng bcrypt"""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """So sánh password với hash"""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Tạo JWT access token.
    
    Args:
        data: Payload chứa username, role, msv
        expires_delta: Thời gian hết hạn (mặc định từ config)
    
    Returns:
        JWT token string
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.JWT_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict:
    """
    Decode và validate JWT token.
    
    Returns:
        Payload dict với username, role, msv
    
    Raises:
        HTTPException 401 nếu token không hợp lệ
    """
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token không hợp lệ",
            )
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token không hợp lệ hoặc đã hết hạn",
        )


# ---- FastAPI Dependencies ----

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    """
    Dependency: Lấy thông tin user từ JWT token.
    Trả về dict: {username, role, msv}
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Chưa đăng nhập. Vui lòng cung cấp token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_token(credentials.credentials)
    return {
        "username": payload.get("sub"),
        "role": payload.get("role"),
        "msv": payload.get("msv"),
    }


async def require_admin(
    current_user: dict = Depends(get_current_user),
) -> dict:
    """
    Dependency: Yêu cầu role admin.
    Raises 403 nếu không phải admin.
    """
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bạn không có quyền truy cập. Yêu cầu quyền Admin.",
        )
    return current_user


async def require_auth(
    current_user: dict = Depends(get_current_user),
) -> dict:
    """
    Dependency: Yêu cầu đã đăng nhập (bất kỳ role nào).
    """
    return current_user
