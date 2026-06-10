# ============================================
# helpers.py - Hàm tiện ích dùng chung
# Format dữ liệu từ Neo4j, xử lý lỗi,
# và các hàm phụ trợ khác
# ============================================

from fastapi import HTTPException


def format_node(record, key: str = "n") -> dict:
    """
    Chuyển đổi Neo4j Record node thành Python dict.
    
    Args:
        record: Neo4j Record từ query result
        key: Key của node trong query (mặc định "n")
    
    Returns:
        dict: Properties của node
    """
    # TODO: Implement
    pass


def not_found_exception(entity: str, identifier: str):
    """
    Tạo HTTPException 404 với message rõ ràng.
    
    Args:
        entity: Loại đối tượng (vd: "Môn học", "Sinh viên")
        identifier: Mã định danh
    
    Returns:
        HTTPException: 404 error
    """
    raise HTTPException(
        status_code=404,
        detail=f"{entity} với mã '{identifier}' không tồn tại"
    )


def already_exists_exception(entity: str, identifier: str):
    """
    Tạo HTTPException 409 khi đối tượng đã tồn tại.
    
    Args:
        entity: Loại đối tượng
        identifier: Mã định danh
    
    Returns:
        HTTPException: 409 error
    """
    raise HTTPException(
        status_code=409,
        detail=f"{entity} với mã '{identifier}' đã tồn tại"
    )
