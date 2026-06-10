# ============================================
# graph_service.py - Logic lấy dữ liệu Knowledge Graph
# Truy vấn Neo4j để lấy toàn bộ nodes và edges
# phục vụ visualize graph trên frontend
# ============================================


class GraphService:
    """Service lấy dữ liệu tổng quan Knowledge Graph"""

    def __init__(self, db):
        self.db = db

    def get_overview(self):
        """
        Lấy toàn bộ nodes và edges của graph.
        Trả về format phù hợp cho frontend visualize.
        """
        nodes = []
        edges = []

        # 1. Lấy tất cả node Course
        course_query = "MATCH (c:Course) RETURN c ORDER BY c.ma_mon"
        for record in self.db.run(course_query):
            node = record["c"]
            nodes.append({
                "id": node["ma_mon"],
                "label": node["ten_mon"],
                "type": "course",
                "so_tin_chi": node["so_tin_chi"],
                "hoc_ky_goi_y": node.get("hoc_ky_goi_y"),
                "ma_nganh": node.get("ma_nganh"),
            })

        # 2. Lấy tất cả node Student
        student_query = "MATCH (s:Student) RETURN s ORDER BY s.msv"
        for record in self.db.run(student_query):
            node = record["s"]
            nodes.append({
                "id": node["msv"],
                "label": node["ho_ten"],
                "type": "student",
                "khoa": node.get("khoa"),
            })

        # 3. Lấy quan hệ TIEN_QUYET_CHO
        prereq_query = """
            MATCH (a:Course)-[:TIEN_QUYET_CHO]->(b:Course)
            RETURN a.ma_mon AS source, b.ma_mon AS target
        """
        for record in self.db.run(prereq_query):
            edges.append({
                "source": record["source"],
                "target": record["target"],
                "type": "TIEN_QUYET_CHO",
                "label": "Tiên quyết",
            })

        # 4. Lấy quan hệ DA_HOAN_THANH
        completed_query = """
            MATCH (s:Student)-[r:DA_HOAN_THANH]->(c:Course)
            RETURN s.msv AS source, c.ma_mon AS target, r.diem AS diem
        """
        for record in self.db.run(completed_query):
            edges.append({
                "source": record["source"],
                "target": record["target"],
                "type": "DA_HOAN_THANH",
                "label": f"Điểm: {record['diem']}",
            })

        return {"nodes": nodes, "edges": edges}

    def get_student_overview(self, msv: str):
        """
        Lấy graph riêng cho 1 sinh viên theo MSV.
        Bao gồm: node sinh viên đó, các courses thuộc ngành của sinh viên,
        quan hệ tiên quyết giữa các courses thuộc ngành, và quan hệ DA_HOAN_THANH của sinh viên đó.
        Nếu sinh viên chưa có ma_nganh → trả toàn bộ courses (fallback).
        """
        nodes = []
        edges = []

        # 1. Lấy node Student theo MSV
        student_query = "MATCH (s:Student {msv: $msv}) RETURN s"
        result = self.db.run(student_query, msv=msv)
        student_found = False
        student_ma_nganh = None
        for record in result:
            node = record["s"]
            nodes.append({
                "id": node["msv"],
                "label": node["ho_ten"],
                "type": "student",
                "khoa": node.get("khoa"),
            })
            student_ma_nganh = node.get("ma_nganh")
            student_found = True

        if not student_found:
            return {"nodes": [], "edges": [], "error": "Không tìm thấy sinh viên"}

        # 2. Lấy node Course — lọc theo ngành nếu có ma_nganh
        if student_ma_nganh:
            # Lọc Course qua quan hệ THUOC_NGANH đến Major node
            course_query = """
                MATCH (c:Course)-[:THUOC_NGANH]->(m:Major {ma_nganh: $ma_nganh})
                RETURN c ORDER BY c.ma_mon
            """
            course_result = self.db.run(course_query, ma_nganh=student_ma_nganh)
        else:
            # Fallback: sinh viên chưa có ngành → lấy toàn bộ
            course_query = "MATCH (c:Course) RETURN c ORDER BY c.ma_mon"
            course_result = self.db.run(course_query)

        course_ids = set()
        for record in course_result:
            node = record["c"]
            course_id = node["ma_mon"]
            course_ids.add(course_id)
            nodes.append({
                "id": course_id,
                "label": node["ten_mon"],
                "type": "course",
                "so_tin_chi": node["so_tin_chi"],
                "hoc_ky_goi_y": node.get("hoc_ky_goi_y"),
                "ma_nganh": node.get("ma_nganh"),
            })

        # 3. Lấy quan hệ TIEN_QUYET_CHO — lọc theo ngành nếu có
        if student_ma_nganh:
            prereq_query = """
                MATCH (a:Course)-[:TIEN_QUYET_CHO]->(b:Course)
                WHERE (a)-[:THUOC_NGANH]->(:Major {ma_nganh: $ma_nganh})
                  AND (b)-[:THUOC_NGANH]->(:Major {ma_nganh: $ma_nganh})
                RETURN a.ma_mon AS source, b.ma_mon AS target
            """
            prereq_result = self.db.run(prereq_query, ma_nganh=student_ma_nganh)
        else:
            prereq_query = """
                MATCH (a:Course)-[:TIEN_QUYET_CHO]->(b:Course)
                RETURN a.ma_mon AS source, b.ma_mon AS target
            """
            prereq_result = self.db.run(prereq_query)

        for record in prereq_result:
            edges.append({
                "source": record["source"],
                "target": record["target"],
                "type": "TIEN_QUYET_CHO",
                "label": "Tiên quyết",
            })

        # 4. Chỉ lấy quan hệ DA_HOAN_THANH của sinh viên này
        completed_query = """
            MATCH (s:Student {msv: $msv})-[r:DA_HOAN_THANH]->(c:Course)
            RETURN s.msv AS source, c.ma_mon AS target, r.diem AS diem
        """
        for record in self.db.run(completed_query, msv=msv):
            edges.append({
                "source": record["source"],
                "target": record["target"],
                "type": "DA_HOAN_THANH",
                "label": f"Điểm: {record['diem']}",
            })

        return {"nodes": nodes, "edges": edges}

    def get_student_stats(self, msv: str):
        """Lấy thống kê graph riêng cho 1 sinh viên (lọc theo ngành nếu có)"""
        stats = {}

        # Lấy ma_nganh của sinh viên
        student_query = "MATCH (s:Student {msv: $msv}) RETURN s.ma_nganh AS ma_nganh"
        student_record = self.db.run(student_query, msv=msv).single()
        student_ma_nganh = student_record["ma_nganh"] if student_record else None

        # Đếm tổng môn học (theo ngành nếu có)
        if student_ma_nganh:
            r = self.db.run(
                "MATCH (c:Course)-[:THUOC_NGANH]->(:Major {ma_nganh: $ma_nganh}) RETURN count(c) AS cnt",
                ma_nganh=student_ma_nganh
            ).single()
        else:
            r = self.db.run("MATCH (c:Course) RETURN count(c) AS cnt").single()
        stats["so_mon_hoc"] = r["cnt"]

        # Sinh viên = 1
        stats["so_sinh_vien"] = 1

        # Đếm quan hệ tiên quyết (theo ngành nếu có)
        if student_ma_nganh:
            r = self.db.run(
                """
                MATCH (a:Course)-[r:TIEN_QUYET_CHO]->(b:Course)
                WHERE (a)-[:THUOC_NGANH]->(:Major {ma_nganh: $ma_nganh})
                  AND (b)-[:THUOC_NGANH]->(:Major {ma_nganh: $ma_nganh})
                RETURN count(r) AS cnt
                """,
                ma_nganh=student_ma_nganh
            ).single()
        else:
            r = self.db.run("MATCH ()-[r:TIEN_QUYET_CHO]->() RETURN count(r) AS cnt").single()
        stats["so_quan_he_tien_quyet"] = r["cnt"]

        # Đếm quan hệ hoàn thành của sinh viên này
        r = self.db.run(
            "MATCH (s:Student {msv: $msv})-[r:DA_HOAN_THANH]->() RETURN count(r) AS cnt",
            msv=msv
        ).single()
        stats["so_quan_he_hoan_thanh"] = r["cnt"]

        return stats

    def get_stats(self):
        """Lấy thống kê tổng quan graph"""
        stats = {}

        # Đếm môn học
        r = self.db.run("MATCH (c:Course) RETURN count(c) AS cnt").single()
        stats["so_mon_hoc"] = r["cnt"]

        # Đếm sinh viên
        r = self.db.run("MATCH (s:Student) RETURN count(s) AS cnt").single()
        stats["so_sinh_vien"] = r["cnt"]

        # Đếm quan hệ tiên quyết
        r = self.db.run("MATCH ()-[r:TIEN_QUYET_CHO]->() RETURN count(r) AS cnt").single()
        stats["so_quan_he_tien_quyet"] = r["cnt"]

        # Đếm quan hệ hoàn thành
        r = self.db.run("MATCH ()-[r:DA_HOAN_THANH]->() RETURN count(r) AS cnt").single()
        stats["so_quan_he_hoan_thanh"] = r["cnt"]

        return stats

    def get_course_relations(self, ma_mon: str, msv: str = None):
        """
        Lấy quan hệ tiên quyết trước/sau của 1 môn học.
        Nếu có msv: kiểm tra trạng thái hoàn thành cho sinh viên đó.
        Nếu không có msv (admin global): trả danh sách sinh viên đã hoàn thành.
        """
        result = {}

        # 1. Thông tin môn học
        course_query = "MATCH (c:Course {ma_mon: $ma_mon}) RETURN c"
        record = self.db.run(course_query, ma_mon=ma_mon).single()
        if not record:
            return {"error": "Không tìm thấy môn học"}

        node = record["c"]
        result["course"] = {
            "ma_mon": node["ma_mon"],
            "ten_mon": node["ten_mon"],
            "so_tin_chi": node["so_tin_chi"],
            "hoc_ky_goi_y": node.get("hoc_ky_goi_y"),
        }

        # 2. Môn tiên quyết (prerequisites) — các môn phải học trước
        prereq_query = """
            MATCH (prereq:Course)-[:TIEN_QUYET_CHO]->(c:Course {ma_mon: $ma_mon})
            RETURN prereq ORDER BY prereq.ma_mon
        """
        prerequisites = []
        for rec in self.db.run(prereq_query, ma_mon=ma_mon):
            p = rec["prereq"]
            item = {
                "ma_mon": p["ma_mon"],
                "ten_mon": p["ten_mon"],
                "so_tin_chi": p["so_tin_chi"],
            }
            # Kiểm tra hoàn thành nếu có msv
            if msv:
                comp_query = """
                    MATCH (s:Student {msv: $msv})-[r:DA_HOAN_THANH]->(c:Course {ma_mon: $course_id})
                    RETURN r.diem AS diem
                """
                comp = self.db.run(comp_query, msv=msv, course_id=p["ma_mon"]).single()
                item["completed"] = comp is not None
                item["diem"] = comp["diem"] if comp else None
            prerequisites.append(item)
        result["prerequisites"] = prerequisites

        # 3. Môn phụ thuộc (dependents) — các môn học tiếp theo
        dep_query = """
            MATCH (c:Course {ma_mon: $ma_mon})-[:TIEN_QUYET_CHO]->(dep:Course)
            RETURN dep ORDER BY dep.ma_mon
        """
        dependents = []
        for rec in self.db.run(dep_query, ma_mon=ma_mon):
            d = rec["dep"]
            item = {
                "ma_mon": d["ma_mon"],
                "ten_mon": d["ten_mon"],
                "so_tin_chi": d["so_tin_chi"],
            }
            if msv:
                comp_query = """
                    MATCH (s:Student {msv: $msv})-[r:DA_HOAN_THANH]->(c:Course {ma_mon: $course_id})
                    RETURN r.diem AS diem
                """
                comp = self.db.run(comp_query, msv=msv, course_id=d["ma_mon"]).single()
                item["completed"] = comp is not None
                item["diem"] = comp["diem"] if comp else None
            dependents.append(item)
        result["dependents"] = dependents

        # 4. Trạng thái hoàn thành của chính môn này
        if msv:
            comp_query = """
                MATCH (s:Student {msv: $msv})-[r:DA_HOAN_THANH]->(c:Course {ma_mon: $ma_mon})
                RETURN r.diem AS diem
            """
            comp = self.db.run(comp_query, msv=msv, ma_mon=ma_mon).single()
            result["self_completed"] = comp is not None
            result["self_diem"] = comp["diem"] if comp else None
        else:
            # Admin global view: danh sách sinh viên đã hoàn thành
            completed_by_query = """
                MATCH (s:Student)-[r:DA_HOAN_THANH]->(c:Course {ma_mon: $ma_mon})
                RETURN s.msv AS msv, s.ho_ten AS ho_ten, r.diem AS diem
                ORDER BY s.msv
            """
            completed_by = []
            for rec in self.db.run(completed_by_query, ma_mon=ma_mon):
                completed_by.append({
                    "msv": rec["msv"],
                    "ho_ten": rec["ho_ten"],
                    "diem": rec["diem"],
                })
            result["completed_by"] = completed_by

        return result
