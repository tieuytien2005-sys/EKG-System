# ============================================
# major_routes.py - API endpoints cho Ngành học
# Cung cấp các endpoint CRUD:
# - GET    /api/majors                : Danh sách ngành (admin)
# - GET    /api/majors/{ma_nganh}     : Chi tiết ngành (admin)
# - POST   /api/majors                : Tạo ngành mới (admin)
# - PUT    /api/majors/{ma_nganh}     : Cập nhật ngành (admin)
# - DELETE /api/majors/{ma_nganh}     : Xóa ngành (admin)
# - GET    /api/majors/{ma_nganh}/courses : Danh sách môn thuộc ngành
# ============================================

from fastapi import APIRouter, Depends
from neo4j import Session

from app.database.neo4j_driver import get_db
from app.services.major_service import MajorService
from app.utils.auth import require_admin, require_auth

router = APIRouter()


@router.get("/majors")
def get_all_majors(db: Session = Depends(get_db), _user: dict = Depends(require_auth)):
    """Lấy danh sách tất cả ngành học"""
    service = MajorService(db)
    return service.get_all()


@router.get("/majors/{ma_nganh}")
def get_major(ma_nganh: str, db: Session = Depends(get_db), _user: dict = Depends(require_auth)):
    """Lấy chi tiết ngành học theo mã ngành"""
    service = MajorService(db)
    return service.get_by_code(ma_nganh)


@router.post("/majors", status_code=201)
def create_major(data: dict, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Tạo ngành học mới (Admin only)"""
    service = MajorService(db)
    return service.create(data)


@router.put("/majors/{ma_nganh}")
def update_major(ma_nganh: str, data: dict, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Cập nhật thông tin ngành học (Admin only)"""
    service = MajorService(db)
    return service.update(ma_nganh, data)


@router.delete("/majors/{ma_nganh}")
def delete_major(ma_nganh: str, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Xóa ngành học (Admin only)"""
    service = MajorService(db)
    return service.delete(ma_nganh)


@router.get("/majors/{ma_nganh}/courses")
def get_courses_by_major(ma_nganh: str, db: Session = Depends(get_db), _user: dict = Depends(require_auth)):
    """Lấy danh sách môn học thuộc ngành"""
    service = MajorService(db)
    return service.get_courses_by_major(ma_nganh)
