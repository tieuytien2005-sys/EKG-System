# ============================================
# course_service.py - Business logic cho Môn học
# Thực hiện các thao tác CRUD trên Neo4j
# thông qua Cypher queries cho node Course
# và quan hệ TIEN_QUYET_CHO
# ============================================

from fastapi import HTTPException


class CourseService:
    """Service xử lý logic nghiệp vụ cho Môn học"""

    def __init__(self, db):
        """
        Args:
            db: Neo4j session từ dependency injection
        """
        self.db = db

    # ---- CRUD Môn học ----

    def get_all(self):
        """Lấy danh sách tất cả môn học (1 query duy nhất, không N+1)"""
        query = """
            MATCH (c:Course)
            OPTIONAL MATCH (c)-[:THUOC_NGANH]->(m:Major)
            WITH c, collect(m.ma_nganh) AS ds_nganh
            RETURN c, ds_nganh
            ORDER BY c.ma_mon
        """
        result = self.db.run(query)
        courses = []
        for record in result:
            courses.append(self._node_to_dict(record["c"], record["ds_nganh"]))
        return courses

    def get_by_code(self, ma_mon: str):
        """Lấy chi tiết 1 môn học theo mã môn"""
        query = """
            MATCH (c:Course {ma_mon: $ma_mon})
            OPTIONAL MATCH (c)-[:THUOC_NGANH]->(m:Major)
            WITH c, collect(m.ma_nganh) AS ds_nganh
            RETURN c, ds_nganh
        """
        result = self.db.run(query, ma_mon=ma_mon)
        record = result.single()
        if not record:
            raise HTTPException(status_code=404, detail=f"Môn học '{ma_mon}' không tồn tại")
        return self._node_to_dict(record["c"], record["ds_nganh"])

    def get_with_prerequisites(self, ma_mon: str):
        """Lấy chi tiết môn học kèm danh sách tiên quyết"""
        # Lấy thông tin môn học
        course = self.get_by_code(ma_mon)

        # Lấy danh sách tiên quyết
        prereq_query = """
            MATCH (pre:Course)-[:TIEN_QUYET_CHO]->(c:Course {ma_mon: $ma_mon})
            RETURN pre.ma_mon AS ma_mon
            ORDER BY pre.ma_mon
        """
        result = self.db.run(prereq_query, ma_mon=ma_mon)
        tien_quyet = [record["ma_mon"] for record in result]

        return {**course, "tien_quyet": tien_quyet}

    def create(self, course_data: dict):
        """Tạo môn học mới"""
        # Tách ma_nganh ra trước khi tạo Course node
        ma_nganh_list = course_data.pop("ma_nganh", []) or []

        # Kiểm tra trùng mã môn
        check_query = "MATCH (c:Course {ma_mon: $ma_mon}) RETURN c"
        if self.db.run(check_query, ma_mon=course_data["ma_mon"]).single():
            raise HTTPException(status_code=409, detail=f"Môn học '{course_data['ma_mon']}' đã tồn tại")

        query = """
            CREATE (c:Course {
                ma_mon: $ma_mon,
                ten_mon: $ten_mon,
                so_tin_chi: $so_tin_chi,
                hoc_ky_goi_y: $hoc_ky_goi_y,
                mo_ta: $mo_ta
            })
            RETURN c
        """
        result = self.db.run(query, **course_data)
        node = result.single()["c"]
        # Tạo Major node + THUOC_NGANH relationship nếu có ma_nganh
        if ma_nganh_list:
            self._ensure_major_relations(course_data["ma_mon"], ma_nganh_list)
        return self._node_to_dict(node, ma_nganh_list)

    def update(self, ma_mon: str, course_data: dict):
        """Cập nhật thông tin môn học"""
        # Tách ma_nganh riêng
        ma_nganh_list = course_data.pop("ma_nganh", None)

        # Lọc bỏ các field None
        update_fields = {k: v for k, v in course_data.items() if v is not None}
        if not update_fields and ma_nganh_list is None:
            raise HTTPException(status_code=400, detail="Không có dữ liệu cần cập nhật")

        record = None
        if update_fields:
            # Xây dựng câu SET động
            set_clauses = ", ".join([f"c.{key} = ${key}" for key in update_fields])
            query = f"""
                MATCH (c:Course {{ma_mon: $ma_mon}})
                SET {set_clauses}
                RETURN c
            """
            result = self.db.run(query, ma_mon=ma_mon, **update_fields)
            record = result.single()
            if not record:
                raise HTTPException(status_code=404, detail=f"Môn học '{ma_mon}' không tồn tại")
        else:
            # Chỉ cập nhật ngành, không cập nhật field nào khác
            result = self.db.run("MATCH (c:Course {ma_mon: $ma_mon}) RETURN c", ma_mon=ma_mon)
            record = result.single()
            if not record:
                raise HTTPException(status_code=404, detail=f"Môn học '{ma_mon}' không tồn tại")

        # Cập nhật THUOC_NGANH nếu ma_nganh được gửi lên
        if ma_nganh_list is not None:
            # Xóa tất cả quan hệ THUOC_NGANH cũ
            self.db.run("MATCH (c:Course {ma_mon: $ma_mon})-[r:THUOC_NGANH]->() DELETE r", ma_mon=ma_mon)
            # Tạo quan hệ mới
            if ma_nganh_list:
                self._ensure_major_relations(ma_mon, ma_nganh_list)
        return self._node_to_dict(record["c"])

    def delete(self, ma_mon: str):
        """Xóa môn học và tất cả quan hệ liên quan"""
        check_query = "MATCH (c:Course {ma_mon: $ma_mon}) RETURN c"
        if not self.db.run(check_query, ma_mon=ma_mon).single():
            raise HTTPException(status_code=404, detail=f"Môn học '{ma_mon}' không tồn tại")

        query = "MATCH (c:Course {ma_mon: $ma_mon}) DETACH DELETE c"
        self.db.run(query, ma_mon=ma_mon)
        return {"message": f"Đã xóa môn học '{ma_mon}'"}

    # ---- Quan hệ tiên quyết ----

    def add_prerequisite(self, ma_mon_tien_quyet: str, ma_mon_hau_quyet: str):
        """
        Tạo quan hệ tiên quyết: mon_A -[TIEN_QUYET_CHO]-> mon_B
        Nghĩa là: phải học mon_A trước mới được học mon_B
        """
        # Kiểm tra 2 môn tồn tại
        for code in [ma_mon_tien_quyet, ma_mon_hau_quyet]:
            check = "MATCH (c:Course {ma_mon: $ma_mon}) RETURN c"
            if not self.db.run(check, ma_mon=code).single():
                raise HTTPException(status_code=404, detail=f"Môn học '{code}' không tồn tại")

        # Không cho phép tự tiên quyết chính mình
        if ma_mon_tien_quyet == ma_mon_hau_quyet:
            raise HTTPException(status_code=400, detail="Môn học không thể là tiên quyết của chính nó")

        # Tạo quan hệ (dùng MERGE để tránh trùng)
        query = """
            MATCH (a:Course {ma_mon: $ma_tq}), (b:Course {ma_mon: $ma_hq})
            MERGE (a)-[:TIEN_QUYET_CHO]->(b)
            RETURN a, b
        """
        self.db.run(query, ma_tq=ma_mon_tien_quyet, ma_hq=ma_mon_hau_quyet)
        return {
            "message": f"Đã thêm tiên quyết: '{ma_mon_tien_quyet}' → '{ma_mon_hau_quyet}'"
        }

    def get_all_prerequisites(self):
        """Lấy danh sách tất cả quan hệ tiên quyết (kèm ma_nganh từ relationship)"""
        query = """
            MATCH (a:Course)-[:TIEN_QUYET_CHO]->(b:Course)
            OPTIONAL MATCH (a)-[:THUOC_NGANH]->(ma:Major)
            OPTIONAL MATCH (b)-[:THUOC_NGANH]->(mb:Major)
            WITH a, b, collect(DISTINCT ma.ma_nganh) AS ds_nganh_tq,
                          collect(DISTINCT mb.ma_nganh) AS ds_nganh_hq
            RETURN a.ma_mon AS ma_mon_tien_quyet, a.ten_mon AS ten_mon_tien_quyet,
                   ds_nganh_tq AS ma_nganh_tien_quyet,
                   b.ma_mon AS ma_mon_hau_quyet, b.ten_mon AS ten_mon_hau_quyet,
                   ds_nganh_hq AS ma_nganh_hau_quyet
            ORDER BY a.ma_mon, b.ma_mon
        """
        result = self.db.run(query)
        prerequisites = []
        for record in result:
            prerequisites.append({
                "ma_mon_tien_quyet": record["ma_mon_tien_quyet"],
                "ten_mon_tien_quyet": record["ten_mon_tien_quyet"],
                "ma_nganh_tien_quyet": record["ma_nganh_tien_quyet"],
                "ma_mon_hau_quyet": record["ma_mon_hau_quyet"],
                "ten_mon_hau_quyet": record["ten_mon_hau_quyet"],
                "ma_nganh_hau_quyet": record["ma_nganh_hau_quyet"],
            })
        return prerequisites

    def delete_prerequisite(self, ma_mon_tien_quyet: str, ma_mon_hau_quyet: str):
        """Xóa quan hệ tiên quyết giữa 2 môn học"""
        # Kiểm tra quan hệ tồn tại
        check_query = """
            MATCH (a:Course {ma_mon: $ma_tq})-[r:TIEN_QUYET_CHO]->(b:Course {ma_mon: $ma_hq})
            RETURN r
        """
        if not self.db.run(check_query, ma_tq=ma_mon_tien_quyet, ma_hq=ma_mon_hau_quyet).single():
            raise HTTPException(
                status_code=404,
                detail=f"Quan hệ tiên quyết '{ma_mon_tien_quyet}' → '{ma_mon_hau_quyet}' không tồn tại"
            )

        # Xóa quan hệ
        delete_query = """
            MATCH (a:Course {ma_mon: $ma_tq})-[r:TIEN_QUYET_CHO]->(b:Course {ma_mon: $ma_hq})
            DELETE r
        """
        self.db.run(delete_query, ma_tq=ma_mon_tien_quyet, ma_hq=ma_mon_hau_quyet)
        return {
            "message": f"Đã xóa tiên quyết: '{ma_mon_tien_quyet}' → '{ma_mon_hau_quyet}'"
        }

    # ---- Helper ----

    def _node_to_dict(self, node, ma_nganh_list=None):
        """Chuyển Neo4j node thành dict (không query thêm, nhận data từ caller)"""
        if ma_nganh_list is None:
            ma_nganh_list = []
        return {
            "ma_mon": node["ma_mon"],
            "ten_mon": node["ten_mon"],
            "so_tin_chi": node["so_tin_chi"],
            "hoc_ky_goi_y": node.get("hoc_ky_goi_y"),
            "mo_ta": node.get("mo_ta"),
            "ma_nganh": ma_nganh_list,
        }

    def _ensure_major_relations(self, ma_mon: str, ma_nganh_list: list):
        """Tạo Major nodes (nếu chưa có) và quan hệ THUOC_NGANH bằng UNWIND"""
        if not ma_nganh_list:
            return
        query = """
            UNWIND $ma_nganh_list AS nganh
            MERGE (m:Major {ma_nganh: nganh})
            WITH m
            MATCH (c:Course {ma_mon: $ma_mon})
            MERGE (c)-[:THUOC_NGANH]->(m)
        """
        self.db.run(query, ma_nganh_list=ma_nganh_list, ma_mon=ma_mon)
