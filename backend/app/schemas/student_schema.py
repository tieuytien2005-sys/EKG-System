# ============================================
# student_schema.py - Pydantic schemas cho Sinh viên
# Định nghĩa cấu trúc dữ liệu request/response
# cho các API liên quan đến sinh viên (Student)
# ============================================

from pydantic import BaseModel, Field
from typing import Optional, List


class StudentCreate(BaseModel):
    """Schema tạo sinh viên mới"""
    msv: str = Field(..., description="Mã sinh viên", example="SV001")
    ho_ten: str = Field(..., description="Họ và tên", example="Nguyễn Văn A")
    khoa: Optional[str] = Field(None, description="Khoa", example="Công nghệ thông tin")
    khoa_hoc: Optional[str] = Field(None, description="Khóa học", example="K65")
    ma_nganh: Optional[str] = Field(None, description="Mã ngành", example="CNTT")


class StudentUpdate(BaseModel):
    """Schema cập nhật sinh viên"""
    ho_ten: Optional[str] = Field(None, description="Họ và tên")
    khoa: Optional[str] = Field(None, description="Khoa")
    khoa_hoc: Optional[str] = Field(None, description="Khóa học")
    ma_nganh: Optional[str] = Field(None, description="Mã ngành")


class StudentResponse(BaseModel):
    """Schema response trả về thông tin sinh viên"""
    msv: str
    ho_ten: str
    khoa: Optional[str] = None
    khoa_hoc: Optional[str] = None
    ma_nganh: Optional[str] = None


class CompletedCourseCreate(BaseModel):
    """Schema ghi nhận môn học đã hoàn thành"""
    ma_mon: str = Field(..., description="Mã môn học đã hoàn thành")
    diem: float = Field(..., description="Điểm số", ge=0, le=10, example=8.5)
    hoc_ky: Optional[str] = Field(None, description="Học kỳ hoàn thành", example="HK1-2024")


class CompletedCourseResponse(BaseModel):
    """Schema response môn học đã hoàn thành"""
    ma_mon: str
    ten_mon: str
    diem: float
    hoc_ky: Optional[str] = None


class StudentWithCourses(StudentResponse):
    """Schema response sinh viên kèm danh sách môn đã hoàn thành"""
    mon_da_hoan_thanh: List[CompletedCourseResponse] = Field(default_factory=list)
