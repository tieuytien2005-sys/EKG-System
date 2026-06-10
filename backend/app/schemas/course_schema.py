# ============================================
# course_schema.py - Pydantic schemas cho Môn học
# Định nghĩa cấu trúc dữ liệu request/response
# cho các API liên quan đến môn học (Course)
# ============================================

from pydantic import BaseModel, Field
from typing import Optional, List


class CourseCreate(BaseModel):
    """Schema tạo môn học mới"""
    ma_mon: str = Field(..., description="Mã môn học", example="CS101")
    ten_mon: str = Field(..., description="Tên môn học", example="Nhập môn lập trình")
    so_tin_chi: int = Field(..., description="Số tín chỉ", ge=1, le=15, example=3)
    hoc_ky_goi_y: Optional[int] = Field(None, description="Học kỳ gợi ý", ge=1, le=8, example=1)
    mo_ta: Optional[str] = Field(None, description="Mô tả môn học")
    ma_nganh: Optional[List[str]] = Field(default=[], description="Danh sách mã ngành", example=["CNTT", "ATTT"])


class CourseUpdate(BaseModel):
    """Schema cập nhật môn học"""
    ten_mon: Optional[str] = Field(None, description="Tên môn học")
    so_tin_chi: Optional[int] = Field(None, description="Số tín chỉ", ge=1, le=15)
    hoc_ky_goi_y: Optional[int] = Field(None, description="Học kỳ gợi ý", ge=1, le=8)
    mo_ta: Optional[str] = Field(None, description="Mô tả môn học")
    ma_nganh: Optional[List[str]] = Field(default=None, description="Danh sách mã ngành")


class CourseResponse(BaseModel):
    """Schema response trả về thông tin môn học"""
    ma_mon: str
    ten_mon: str
    so_tin_chi: int
    hoc_ky_goi_y: Optional[int] = None
    mo_ta: Optional[str] = None
    ma_nganh: Optional[List[str]] = []


class CourseWithPrerequisites(CourseResponse):
    """Schema response môn học kèm danh sách tiên quyết"""
    tien_quyet: List[str] = Field(default_factory=list, description="Danh sách mã môn tiên quyết")


class PrerequisiteCreate(BaseModel):
    """Schema tạo quan hệ tiên quyết"""
    ma_mon_tien_quyet: str = Field(..., description="Mã môn tiên quyết")
    ma_mon_hau_quyet: str = Field(..., description="Mã môn yêu cầu tiên quyết")
