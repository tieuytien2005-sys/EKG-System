# ============================================
# recommendation_schema.py - Pydantic schemas cho Gợi ý
# Định nghĩa cấu trúc response cho các chức năng:
# - Gợi ý môn tiếp theo
# - Lộ trình học tập (learning path)
# - Kiểm tra tiên quyết thiếu
# ============================================

from pydantic import BaseModel, Field
from typing import List, Optional


class RecommendedCourse(BaseModel):
    """Một môn học được gợi ý"""
    ma_mon: str
    ten_mon: str
    so_tin_chi: int
    hoc_ky_goi_y: Optional[int] = None
    ly_do: Optional[str] = Field(None, description="Lý do gợi ý")


class NextCoursesResponse(BaseModel):
    """Response gợi ý môn tiếp theo"""
    msv: str
    ho_ten: str
    so_mon_goi_y: int
    mon_goi_y: List[RecommendedCourse]


class LearningPathStep(BaseModel):
    """Một bước trong lộ trình học tập"""
    buoc: int = Field(..., description="Thứ tự bước")
    ma_mon: str
    ten_mon: str
    so_tin_chi: int
    trang_thai: str = Field(..., description="da_hoc / chua_hoc / dang_hoc")
    hoc_ky_goi_y: Optional[int] = Field(None, description="Học kỳ gợi ý theo chương trình đào tạo")


class SemesterGroup(BaseModel):
    """Một nhóm môn học trong 1 học kỳ"""
    hoc_ky: int = Field(..., description="Số thứ tự học kỳ (1, 2, 3...)")
    so_tin_chi: int = Field(..., description="Tổng tín chỉ trong kỳ")
    so_mon: int = Field(..., description="Số môn trong kỳ")
    mon_hoc: List[LearningPathStep] = Field(default_factory=list, description="Danh sách môn trong kỳ")


class LearningPathResponse(BaseModel):
    """Response lộ trình học tập đến môn mục tiêu"""
    msv: str
    ho_ten: str
    mon_muc_tieu: str
    ten_mon_muc_tieu: str
    lo_trinh: List[LearningPathStep]
    lo_trinh_theo_ky: List[SemesterGroup] = Field(default_factory=list, description="Lộ trình nhóm theo học kỳ")
    tong_tin_chi_con_lai: int
    so_hoc_ky_con_lai: int = Field(0, description="Tổng số kỳ cần học")
    max_tin_chi_moi_ky: int = Field(18, description="Giới hạn tín chỉ tối đa mỗi kỳ")


class MissingPrerequisite(BaseModel):
    """Một môn tiên quyết bị thiếu"""
    ma_mon: str
    ten_mon: str
    so_tin_chi: int
    loai: str = Field(..., description="truc_tiep / gian_tiep")


class MissingPrerequisitesResponse(BaseModel):
    """Response kiểm tra tiên quyết thiếu"""
    msv: str
    ho_ten: str
    mon_kiem_tra: str
    ten_mon_kiem_tra: str
    du_dieu_kien: bool
    mon_tien_quyet_thieu: List[MissingPrerequisite]
