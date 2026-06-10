# ============================================
# graph_routes.py - API endpoints cho Knowledge Graph
# Phân quyền:
# - GET /api/graph/overview                : Admin xem toàn bộ graph
# - GET /api/graph/stats                   : Admin xem thống kê toàn bộ
# - GET /api/graph/student/{msv}/overview  : Admin xem graph cá nhân sinh viên
# - GET /api/graph/student/{msv}/stats     : Admin xem thống kê cá nhân sinh viên
# - GET /api/graph/my-overview             : Sinh viên xem graph riêng của mình
# - GET /api/graph/my-stats               : Sinh viên xem thống kê riêng
# ============================================

from fastapi import APIRouter, Depends, HTTPException, status
from typing import Optional
from neo4j import Session

from app.database.neo4j_driver import get_db
from app.services.graph_service import GraphService
from app.utils.auth import require_auth, require_admin

router = APIRouter()


@router.get("/graph/overview")
def get_graph_overview(db: Session = Depends(get_db), _user: dict = Depends(require_admin)):
    """Admin: Lấy toàn bộ nodes và edges của Knowledge Graph"""
    service = GraphService(db)
    return service.get_overview()


@router.get("/graph/stats")
def get_graph_stats(db: Session = Depends(get_db), _user: dict = Depends(require_admin)):
    """Admin: Lấy thống kê tổng quan toàn bộ graph"""
    service = GraphService(db)
    return service.get_stats()


@router.get("/graph/student/{msv}/overview")
def get_student_graph_overview(msv: str, db: Session = Depends(get_db), _user: dict = Depends(require_admin)):
    """Admin: Lấy graph cá nhân hóa cho 1 sinh viên theo MSV"""
    service = GraphService(db)
    return service.get_student_overview(msv)


@router.get("/graph/student/{msv}/stats")
def get_student_graph_stats(msv: str, db: Session = Depends(get_db), _user: dict = Depends(require_admin)):
    """Admin: Lấy thống kê graph cho 1 sinh viên theo MSV"""
    service = GraphService(db)
    return service.get_student_stats(msv)


@router.get("/graph/my-overview")
def get_my_graph_overview(db: Session = Depends(get_db), user: dict = Depends(require_auth)):
    """Sinh viên: Lấy graph riêng dựa trên MSV từ token"""
    msv = user.get("msv")
    if not msv:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tài khoản không có mã sinh viên (MSV).",
        )
    service = GraphService(db)
    return service.get_student_overview(msv)


@router.get("/graph/my-stats")
def get_my_graph_stats(db: Session = Depends(get_db), user: dict = Depends(require_auth)):
    """Sinh viên: Lấy thống kê graph riêng"""
    msv = user.get("msv")
    if not msv:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tài khoản không có mã sinh viên (MSV).",
        )
    service = GraphService(db)
    return service.get_student_stats(msv)


@router.get("/graph/course/{ma_mon}/relations")
def get_course_relations(
    ma_mon: str,
    msv: Optional[str] = None,
    db: Session = Depends(get_db),
    user: dict = Depends(require_auth),
):
    """
    Lấy quan hệ tiên quyết trước/sau của 1 môn học.
    - Admin: truyền msv để xem theo sinh viên, hoặc không truyền để xem tổng quan.
    - Student: tự động dùng MSV từ token.
    """
    service = GraphService(db)

    # Nếu là student → dùng msv từ token
    if user.get("role") != "admin":
        msv = user.get("msv")

    return service.get_course_relations(ma_mon, msv=msv)
