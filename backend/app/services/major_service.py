# ============================================
# major_service.py - Business logic cho Ngành học
# Thực hiện các thao tác CRUD trên Neo4j
# cho node Major
# ============================================

from fastapi import HTTPException


class MajorService:
    """Service xử lý logic nghiệp vụ cho Ngành học"""

    def __init__(self, db):
        """
        Args:
            db: Neo4j session từ dependency injection
        """
        self.db = db

    # ---- CRUD Ngành học ----

    def get_all(self):
        """Lấy danh sách tất cả ngành học"""
        query = """
            MATCH (m:Major)
            OPTIONAL MATCH (c:Course)-[:THUOC_NGANH]->(m)
            RETURN m, count(c) AS so_mon_hoc
            ORDER BY m.ma_nganh
        """
        result = self.db.run(query)
        majors = []
        for record in result:
            node = record["m"]
            majors.append({
                "ma_nganh": node["ma_nganh"],
                "ten_nganh": node.get("ten_nganh", ""),
                "so_mon_hoc": record["so_mon_hoc"],
            })
        return majors

    def get_by_code(self, ma_nganh: str):
        """Lấy chi tiết ngành học theo mã ngành"""
        query = """
            MATCH (m:Major {ma_nganh: $ma_nganh})
            OPTIONAL MATCH (c:Course)-[:THUOC_NGANH]->(m)
            RETURN m, count(c) AS so_mon_hoc
        """
        result = self.db.run(query, ma_nganh=ma_nganh)
        record = result.single()
        if not record:
            raise HTTPException(status_code=404, detail=f"Ngành '{ma_nganh}' không tồn tại")
        node = record["m"]
        return {
            "ma_nganh": node["ma_nganh"],
            "ten_nganh": node.get("ten_nganh", ""),
            "so_mon_hoc": record["so_mon_hoc"],
        }

    def create(self, major_data: dict):
        """Tạo ngành học mới"""
        # Kiểm tra trùng mã ngành
        check_query = "MATCH (m:Major {ma_nganh: $ma_nganh}) RETURN m"
        if self.db.run(check_query, ma_nganh=major_data["ma_nganh"]).single():
            raise HTTPException(status_code=409, detail=f"Ngành '{major_data['ma_nganh']}' đã tồn tại")

        query = """
            CREATE (m:Major {
                ma_nganh: $ma_nganh,
                ten_nganh: $ten_nganh
            })
            RETURN m
        """
        result = self.db.run(query, **major_data)
        node = result.single()["m"]
        return {
            "ma_nganh": node["ma_nganh"],
            "ten_nganh": node.get("ten_nganh", ""),
        }

    def update(self, ma_nganh: str, major_data: dict):
        """Cập nhật thông tin ngành học"""
        update_fields = {k: v for k, v in major_data.items() if v is not None}
        if not update_fields:
            raise HTTPException(status_code=400, detail="Không có dữ liệu cần cập nhật")

        set_clauses = ", ".join([f"m.{key} = ${key}" for key in update_fields])
        query = f"""
            MATCH (m:Major {{ma_nganh: $ma_nganh}})
            SET {set_clauses}
            RETURN m
        """
        result = self.db.run(query, ma_nganh=ma_nganh, **update_fields)
        record = result.single()
        if not record:
            raise HTTPException(status_code=404, detail=f"Ngành '{ma_nganh}' không tồn tại")
        node = record["m"]
        return {
            "ma_nganh": node["ma_nganh"],
            "ten_nganh": node.get("ten_nganh", ""),
        }

    def delete(self, ma_nganh: str):
        """Xóa ngành học và tất cả quan hệ THUOC_NGANH liên quan"""
        check_query = "MATCH (m:Major {ma_nganh: $ma_nganh}) RETURN m"
        if not self.db.run(check_query, ma_nganh=ma_nganh).single():
            raise HTTPException(status_code=404, detail=f"Ngành '{ma_nganh}' không tồn tại")

        query = "MATCH (m:Major {ma_nganh: $ma_nganh}) DETACH DELETE m"
        self.db.run(query, ma_nganh=ma_nganh)
        return {"message": f"Đã xóa ngành '{ma_nganh}'"}

    def get_courses_by_major(self, ma_nganh: str):
        """Lấy danh sách môn học thuộc ngành"""
        # Kiểm tra ngành tồn tại
        check_query = "MATCH (m:Major {ma_nganh: $ma_nganh}) RETURN m"
        if not self.db.run(check_query, ma_nganh=ma_nganh).single():
            raise HTTPException(status_code=404, detail=f"Ngành '{ma_nganh}' không tồn tại")

        query = """
            MATCH (c:Course)-[:THUOC_NGANH]->(m:Major {ma_nganh: $ma_nganh})
            RETURN c ORDER BY c.ma_mon
        """
        result = self.db.run(query, ma_nganh=ma_nganh)
        courses = []
        for record in result:
            node = record["c"]
            courses.append({
                "ma_mon": node["ma_mon"],
                "ten_mon": node["ten_mon"],
                "so_tin_chi": node["so_tin_chi"],
                "hoc_ky_goi_y": node.get("hoc_ky_goi_y"),
            })
        return courses
