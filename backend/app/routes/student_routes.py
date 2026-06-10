# ============================================
# student_routes.py - API endpoints cho Sinh viên
# Cung cấp các endpoint CRUD + quan hệ hoàn thành:
# - GET    /api/students                        : Danh sách sinh viên (admin)
# - GET    /api/students/{msv}                  : Chi tiết sinh viên (admin hoặc chính mình)
# - POST   /api/students                        : Tạo sinh viên mới (admin)
# - PUT    /api/students/{msv}                  : Cập nhật sinh viên (admin)
# - DELETE /api/students/{msv}                  : Xóa sinh viên (admin)
# - POST   /api/students/{msv}/completed        : Ghi nhận môn đã hoàn thành (admin hoặc chính mình)
# - GET    /api/students/{msv}/completed        : Xem môn đã hoàn thành (admin hoặc chính mình)
# - DELETE /api/students/{msv}/completed/{ma_mon} : Xóa môn đã hoàn thành (admin hoặc chính mình)
# ============================================

from fastapi import APIRouter, Depends, HTTPException
from neo4j import Session

from app.database.neo4j_driver import get_db
from app.schemas.student_schema import (
    StudentCreate,
    StudentUpdate,
    StudentResponse,
    StudentWithCourses,
    CompletedCourseCreate,
    CompletedCourseResponse,
)
from app.services.student_service import StudentService
from app.utils.auth import require_admin, require_auth

router = APIRouter()


@router.get("/students", response_model=list[StudentResponse])
def get_all_students(db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Lấy danh sách tất cả sinh viên (Admin only)"""
    service = StudentService(db)
    return service.get_all()


@router.get("/students/{msv}", response_model=StudentWithCourses)
def get_student(msv: str, db: Session = Depends(get_db), current_user: dict = Depends(require_auth)):
    """Lấy chi tiết sinh viên kèm danh sách môn đã hoàn thành (Admin hoặc chính mình)"""
    # User chỉ được xem thông tin của chính mình
    if current_user["role"] != "admin" and current_user.get("msv") != msv:
        raise HTTPException(status_code=403, detail="Bạn chỉ có thể xem thông tin của chính mình")
    service = StudentService(db)
    student = service.get_by_msv(msv)
    completed = service.get_completed_courses(msv)
    return {**student, "mon_da_hoan_thanh": completed}


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(student: StudentCreate, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Tạo sinh viên mới (Admin only)"""
    service = StudentService(db)
    return service.create(student.model_dump())


@router.put("/students/{msv}", response_model=StudentResponse)
def update_student(msv: str, student: StudentUpdate, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Cập nhật thông tin sinh viên (Admin only)"""
    service = StudentService(db)
    return service.update(msv, student.model_dump())


@router.delete("/students/{msv}")
def delete_student(msv: str, db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Xóa sinh viên (Admin only)"""
    service = StudentService(db)
    return service.delete(msv)


@router.post("/students/{msv}/completed", response_model=CompletedCourseResponse)
def add_completed_course(msv: str, course: CompletedCourseCreate, db: Session = Depends(get_db), current_user: dict = Depends(require_auth)):
    """Ghi nhận sinh viên đã hoàn thành 1 môn học (Admin hoặc chính mình)"""
    # User chỉ được thêm môn cho chính mình
    if current_user["role"] != "admin" and current_user.get("msv") != msv:
        raise HTTPException(status_code=403, detail="Bạn chỉ có thể cập nhật thông tin của chính mình")
    service = StudentService(db)
    return service.add_completed_course(
        msv=msv,
        ma_mon=course.ma_mon,
        diem=course.diem,
        hoc_ky=course.hoc_ky,
    )


@router.get("/students/{msv}/completed", response_model=list[CompletedCourseResponse])
def get_completed_courses(msv: str, db: Session = Depends(get_db), current_user: dict = Depends(require_auth)):
    """Lấy danh sách môn đã hoàn thành (Admin hoặc chính mình)"""
    if current_user["role"] != "admin" and current_user.get("msv") != msv:
        raise HTTPException(status_code=403, detail="Bạn chỉ có thể xem thông tin của chính mình")
    service = StudentService(db)
    return service.get_completed_courses(msv)


@router.delete("/students/{msv}/completed/{ma_mon}")
def delete_completed_course(msv: str, ma_mon: str, db: Session = Depends(get_db), current_user: dict = Depends(require_auth)):
    """Xóa môn đã hoàn thành (Admin hoặc chính mình)"""
    if current_user["role"] != "admin" and current_user.get("msv") != msv:
        raise HTTPException(status_code=403, detail="Bạn chỉ có thể cập nhật thông tin của chính mình")
    service = StudentService(db)
    return service.delete_completed_course(msv=msv, ma_mon=ma_mon)
