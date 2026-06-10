# ============================================
# seed_routes.py - API endpoints cho Seed dữ liệu
# Cung cấp endpoint nạp và xóa dữ liệu mẫu (Admin only):
# - POST   /api/seed  : Nạp dữ liệu mẫu vào Neo4j
# - DELETE /api/seed  : Xóa toàn bộ dữ liệu
# ============================================

from fastapi import APIRouter, Depends
from neo4j import Session

from app.database.neo4j_driver import get_db
from app.services.seed_service import SeedService
from app.utils.auth import require_admin

router = APIRouter()


@router.post("/seed")
def seed_data(db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Nạp dữ liệu mẫu (môn học, tiên quyết, sinh viên) vào Neo4j (Admin only)"""
    service = SeedService(db)
    return service.seed_all()


@router.delete("/seed")
def clear_data(db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    """Xóa toàn bộ dữ liệu trong Neo4j (Admin only)"""
    service = SeedService(db)
    return service.clear_all()
