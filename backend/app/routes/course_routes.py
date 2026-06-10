# ============================================
# course_routes.py - API endpoints cho Môn học
# Cung cấp các endpoint CRUD:
# - GET    /api/courses              : Lấy danh sách môn học (auth)
# - GET    /api/courses/{ma_mon}     : Lấy chi tiết 1 môn (auth)
# - POST   /api/courses              : Tạo môn học mới (admin)
# - PUT    /api/courses/{ma_mon}     : Cập nhật môn học (admin)
# - DELETE /api/courses/{ma_mon}     : Xóa môn học (admin)
# - POST   /api/courses/prerequisite : Thêm quan hệ tiên quyết (admin)
# ============================================

from fastapi import APIRouter, Depends
from neo4j import Session

from app.database.neo4j_driver import get_db
from app.schemas.course_schema import (
    CourseCreate,
    CourseUpdate,
    CourseResponse,
    CourseWithPrerequisites,
    PrerequisiteCreate,
)
from app.services.course_service import CourseService
from app.utils.auth import require_admin, require_auth

router = APIRouter()


@router.get("/courses", response_model=list[CourseResponse])
def get_all_courses(db: Session = Depends(get_db), _user: dict = Depends(require_auth)):
    """Lấy danh sách tất cả môn học"""
    service = CourseService(db)
    return service.get_all()


@router.get("/courses/prerequisites")
def get_all_prerequisites(db: Session = Depends(get_db), _user: dict = Depends(require_auth)):
    """Lấy danh sách tất cả quan hệ tiên quyết"""
    service = CourseService(db)
    return service.get_all_prerequisites()


@router.delete("/courses/prerequisite")
def delete_prerequisite(prereq: PrerequisiteCreate, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Xóa quan hệ tiên quyết giữa 2 môn học (Admin only)"""
    service = CourseService(db)
    return service.delete_prerequisite(
        ma_mon_tien_quyet=prereq.ma_mon_tien_quyet,
        ma_mon_hau_quyet=prereq.ma_mon_hau_quyet,
    )


@router.get("/courses/{ma_mon}", response_model=CourseWithPrerequisites)
def get_course(ma_mon: str, db: Session = Depends(get_db), _user: dict = Depends(require_auth)):
    """Lấy chi tiết 1 môn học kèm danh sách tiên quyết"""
    service = CourseService(db)
    return service.get_with_prerequisites(ma_mon)


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(course: CourseCreate, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Tạo môn học mới (Admin only)"""
    service = CourseService(db)
    return service.create(course.model_dump())


@router.put("/courses/{ma_mon}", response_model=CourseResponse)
def update_course(ma_mon: str, course: CourseUpdate, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Cập nhật thông tin môn học (Admin only)"""
    service = CourseService(db)
    return service.update(ma_mon, course.model_dump())


@router.delete("/courses/{ma_mon}")
def delete_course(ma_mon: str, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Xóa môn học (Admin only)"""
    service = CourseService(db)
    return service.delete(ma_mon)


@router.post("/courses/prerequisite")
def add_prerequisite(prereq: PrerequisiteCreate, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Thêm quan hệ tiên quyết giữa 2 môn học (Admin only)"""
    service = CourseService(db)
    return service.add_prerequisite(
        ma_mon_tien_quyet=prereq.ma_mon_tien_quyet,
        ma_mon_hau_quyet=prereq.ma_mon_hau_quyet,
    )
