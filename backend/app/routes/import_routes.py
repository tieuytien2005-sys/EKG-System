# ============================================
# import_routes.py - API endpoints cho Import dữ liệu
# Cung cấp endpoint upload file Excel để import
# môn học và quan hệ tiên quyết (Admin only):
# - POST /api/import/excel : Upload file .xlsx
# ============================================

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from neo4j import Session

from app.database.neo4j_driver import get_db
from app.services.import_service import ImportService
from app.utils.auth import require_admin

router = APIRouter()


@router.post("/import/excel")
async def import_excel(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
):
    """
    Import dữ liệu từ file Excel (.xlsx) (Admin only).
    File cần có các cột: ma_mon, ten_mon, so_tin_chi, ma_nganh, tien_quyet
    """
    # Kiểm tra file type
    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(
            status_code=400,
            detail="Chỉ chấp nhận file Excel (.xlsx, .xls)"
        )

    # Đọc nội dung file
    content = await file.read()

    if len(content) == 0:
        raise HTTPException(status_code=400, detail="File rỗng")

    # Import
    service = ImportService(db)
    result = service.import_from_excel(content)

    return result
