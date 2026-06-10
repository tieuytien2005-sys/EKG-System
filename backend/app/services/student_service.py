# ============================================
# student_service.py - Business logic cho Sinh viên
# Thực hiện các thao tác CRUD trên Neo4j
# cho node Student và quan hệ DA_HOAN_THANH
# ============================================

from fastapi import HTTPException


class StudentService:
    """Service xử lý logic nghiệp vụ cho Sinh viên"""

    def __init__(self, db):
        """
        Args:
            db: Neo4j session từ dependency injection
        """
        self.db = db

    # ---- CRUD Sinh viên ----

    def get_all(self):
        """Lấy danh sách tất cả sinh viên"""
        query = "MATCH (s:Student) RETURN s ORDER BY s.msv"
        result = self.db.run(query)
        students = []
        for record in result:
            node = record["s"]
            students.append({
                "msv": node["msv"],
                "ho_ten": node["ho_ten"],
                "khoa": node.get("khoa"),
                "khoa_hoc": node.get("khoa_hoc"),
                "ma_nganh": node.get("ma_nganh"),
            })
        return students

    def get_by_msv(self, msv: str):
        """Lấy chi tiết sinh viên theo mã sinh viên"""
        query = "MATCH (s:Student {msv: $msv}) RETURN s"
        result = self.db.run(query, msv=msv)
        record = result.single()
        if not record:
            raise HTTPException(status_code=404, detail=f"Sinh viên '{msv}' không tồn tại")
        node = record["s"]
        return {
            "msv": node["msv"],
            "ho_ten": node["ho_ten"],
            "khoa": node.get("khoa"),
            "khoa_hoc": node.get("khoa_hoc"),
            "ma_nganh": node.get("ma_nganh"),
        }

    def create(self, student_data: dict):
        """Tạo sinh viên mới"""
        # Kiểm tra trùng mã sinh viên
        check_query = "MATCH (s:Student {msv: $msv}) RETURN s"
        if self.db.run(check_query, msv=student_data["msv"]).single():
            raise HTTPException(status_code=409, detail=f"Sinh viên '{student_data['msv']}' đã tồn tại")

        query = """
            CREATE (s:Student {
                msv: $msv,
                ho_ten: $ho_ten,
                khoa: $khoa,
                khoa_hoc: $khoa_hoc,
                ma_nganh: $ma_nganh
            })
            RETURN s
        """
        result = self.db.run(query, **student_data)
        node = result.single()["s"]
        return {
            "msv": node["msv"],
            "ho_ten": node["ho_ten"],
            "khoa": node.get("khoa"),
            "khoa_hoc": node.get("khoa_hoc"),
            "ma_nganh": node.get("ma_nganh"),
        }

    def update(self, msv: str, student_data: dict):
        """Cập nhật thông tin sinh viên"""
        # Lọc bỏ các field None (không cập nhật)
        update_fields = {k: v for k, v in student_data.items() if v is not None}
        if not update_fields:
            raise HTTPException(status_code=400, detail="Không có dữ liệu cần cập nhật")

        # Xây dựng câu SET động
        set_clauses = ", ".join([f"s.{key} = ${key}" for key in update_fields])
        query = f"""
            MATCH (s:Student {{msv: $msv}})
            SET {set_clauses}
            RETURN s
        """
        result = self.db.run(query, msv=msv, **update_fields)
        record = result.single()
        if not record:
            raise HTTPException(status_code=404, detail=f"Sinh viên '{msv}' không tồn tại")
        node = record["s"]
        return {
            "msv": node["msv"],
            "ho_ten": node["ho_ten"],
            "khoa": node.get("khoa"),
            "khoa_hoc": node.get("khoa_hoc"),
            "ma_nganh": node.get("ma_nganh"),
        }

    def delete(self, msv: str):
        """Xóa sinh viên và tất cả quan hệ liên quan"""
        # Kiểm tra tồn tại
        check_query = "MATCH (s:Student {msv: $msv}) RETURN s"
        if not self.db.run(check_query, msv=msv).single():
            raise HTTPException(status_code=404, detail=f"Sinh viên '{msv}' không tồn tại")

        query = "MATCH (s:Student {msv: $msv}) DETACH DELETE s"
        self.db.run(query, msv=msv)
        return {"message": f"Đã xóa sinh viên '{msv}'"}

    # ---- Quan hệ hoàn thành môn học ----

    def add_completed_course(self, msv: str, ma_mon: str, diem: float, hoc_ky: str = None):
        """Ghi nhận sinh viên đã hoàn thành 1 môn học"""
        # Kiểm tra sinh viên tồn tại
        check_sv = "MATCH (s:Student {msv: $msv}) RETURN s"
        if not self.db.run(check_sv, msv=msv).single():
            raise HTTPException(status_code=404, detail=f"Sinh viên '{msv}' không tồn tại")

        # Kiểm tra môn học tồn tại
        check_course = "MATCH (c:Course {ma_mon: $ma_mon}) RETURN c"
        if not self.db.run(check_course, ma_mon=ma_mon).single():
            raise HTTPException(status_code=404, detail=f"Môn học '{ma_mon}' không tồn tại")

        # Tạo quan hệ DA_HOAN_THANH
        query = """
            MATCH (s:Student {msv: $msv}), (c:Course {ma_mon: $ma_mon})
            MERGE (s)-[r:DA_HOAN_THANH]->(c)
            SET r.diem = $diem, r.hoc_ky = $hoc_ky
            RETURN c, r
        """
        result = self.db.run(query, msv=msv, ma_mon=ma_mon, diem=diem, hoc_ky=hoc_ky)
        record = result.single()
        course_node = record["c"]
        rel = record["r"]
        return {
            "ma_mon": course_node["ma_mon"],
            "ten_mon": course_node["ten_mon"],
            "diem": rel["diem"],
            "hoc_ky": rel.get("hoc_ky"),
        }

    def get_completed_courses(self, msv: str):
        """Lấy danh sách môn đã hoàn thành của sinh viên"""
        # Kiểm tra sinh viên tồn tại
        check_sv = "MATCH (s:Student {msv: $msv}) RETURN s"
        if not self.db.run(check_sv, msv=msv).single():
            raise HTTPException(status_code=404, detail=f"Sinh viên '{msv}' không tồn tại")

        query = """
            MATCH (s:Student {msv: $msv})-[r:DA_HOAN_THANH]->(c:Course)
            RETURN c, r
            ORDER BY c.ma_mon
        """
        result = self.db.run(query, msv=msv)
        completed = []
        for record in result:
            course_node = record["c"]
            rel = record["r"]
            completed.append({
                "ma_mon": course_node["ma_mon"],
                "ten_mon": course_node["ten_mon"],
                "diem": rel["diem"],
                "hoc_ky": rel.get("hoc_ky"),
            })
        return completed

    def delete_completed_course(self, msv: str, ma_mon: str):
        """Xóa quan hệ DA_HOAN_THANH giữa sinh viên và môn học"""
        # Kiểm tra sinh viên tồn tại
        check_sv = "MATCH (s:Student {msv: $msv}) RETURN s"
        if not self.db.run(check_sv, msv=msv).single():
            raise HTTPException(status_code=404, detail=f"Sinh viên '{msv}' không tồn tại")

        # Kiểm tra quan hệ tồn tại
        check_rel = """
            MATCH (s:Student {msv: $msv})-[r:DA_HOAN_THANH]->(c:Course {ma_mon: $ma_mon})
            RETURN r
        """
        if not self.db.run(check_rel, msv=msv, ma_mon=ma_mon).single():
            raise HTTPException(status_code=404, detail=f"Sinh viên '{msv}' chưa hoàn thành môn '{ma_mon}'")

        # Xóa quan hệ
        query = """
            MATCH (s:Student {msv: $msv})-[r:DA_HOAN_THANH]->(c:Course {ma_mon: $ma_mon})
            DELETE r
        """
        self.db.run(query, msv=msv, ma_mon=ma_mon)
        return {"message": f"Đã xóa môn '{ma_mon}' khỏi danh sách hoàn thành của sinh viên '{msv}'"}
