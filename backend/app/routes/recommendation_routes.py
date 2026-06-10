# ============================================
# recommendation_routes.py - API endpoints cho Gợi ý
# Cung cấp 3 chức năng gợi ý cốt lõi (yêu cầu đăng nhập):
# - GET /api/recommend/{msv}/next-courses              : Gợi ý môn tiếp theo
# - GET /api/recommend/{msv}/learning-path?target=...   : Lộ trình đến môn mục tiêu
# - GET /api/recommend/{msv}/missing-prerequisites/...  : Tiên quyết còn thiếu
# ============================================

from fastapi import APIRouter, Depends, Query, HTTPException
from neo4j import Session

from app.database.neo4j_driver import get_db
from app.schemas.recommendation_schema import (
    NextCoursesResponse,
    LearningPathResponse,
    MissingPrerequisitesResponse,
)
from app.services.recommendation_service import RecommendationService
from app.utils.auth import require_auth

router = APIRouter()


def _check_access(current_user: dict, msv: str):
    """User chỉ xem gợi ý cho chính mình, admin xem tất cả"""
    if current_user["role"] != "admin" and current_user.get("msv") != msv:
        raise HTTPException(status_code=403, detail="Bạn chỉ có thể xem gợi ý cho chính mình")


@router.get("/recommend/{msv}/next-courses", response_model=NextCoursesResponse)
def get_next_courses(msv: str, db: Session = Depends(get_db), current_user: dict = Depends(require_auth)):
    """Gợi ý các môn học tiếp theo mà sinh viên đủ điều kiện đăng ký"""
    _check_access(current_user, msv)
    service = RecommendationService(db)
    return service.get_next_courses(msv)


@router.get("/recommend/{msv}/learning-path", response_model=LearningPathResponse)
def get_learning_path(
    msv: str,
    target: str = Query(..., description="Mã môn mục tiêu"),
    max_tin_chi: int = Query(18, ge=6, le=25, description="Số tín chỉ tối đa mỗi kỳ"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_auth),
):
    """Tìm lộ trình học tập từ trạng thái hiện tại đến môn mục tiêu, chia theo học kỳ"""
    _check_access(current_user, msv)
    service = RecommendationService(db)
    return service.get_learning_path(msv, target, max_tin_chi)


@router.get("/recommend/{msv}/missing-prerequisites/{ma_mon}", response_model=MissingPrerequisitesResponse)
def get_missing_prerequisites(msv: str, ma_mon: str, db: Session = Depends(get_db), current_user: dict = Depends(require_auth)):
    """Kiểm tra các môn tiên quyết còn thiếu cho 1 môn cụ thể"""
    _check_access(current_user, msv)
    service = RecommendationService(db)
    return service.get_missing_prerequisites(msv, ma_mon)
