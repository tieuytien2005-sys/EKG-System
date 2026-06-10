# ============================================
# seed_service.py - Logic seed dữ liệu mẫu
# Nạp dữ liệu môn học, quan hệ tiên quyết,
# ngành học, sinh viên và lịch sử học vào Neo4j
# ============================================

from app.seed.data import COURSES_DATA, PREREQUISITES_DATA, STUDENTS_DATA, MAJORS_DATA


class SeedService:
    """Service nạp và xóa dữ liệu mẫu"""

    def __init__(self, db):
        self.db = db

    def seed_all(self):
        """Nạp toàn bộ dữ liệu mẫu vào Neo4j theo thứ tự"""
        # Xóa dữ liệu cũ trước
        self.clear_all()

        # Nạp theo thứ tự: Majors → Courses → Prerequisites → THUOC_NGANH → Students → Completed
        majors_count = self._seed_majors()
        courses_count = self._seed_courses()
        prereq_count = self._seed_prerequisites()
        thuoc_nganh_count = self._seed_course_major_relations()
        students_count, completed_count = self._seed_students()

        return {
            "message": "Seed dữ liệu thành công!",
            "chi_tiet": {
                "so_nganh_hoc": majors_count,
                "so_mon_hoc": courses_count,
                "so_quan_he_tien_quyet": prereq_count,
                "so_quan_he_thuoc_nganh": thuoc_nganh_count,
                "so_sinh_vien": students_count,
                "so_mon_da_hoan_thanh": completed_count,
            }
        }

    def clear_all(self):
        """Xóa toàn bộ dữ liệu trong Neo4j"""
        self.db.run("MATCH (n) DETACH DELETE n")
        return {"message": "Đã xóa toàn bộ dữ liệu"}

    def _seed_majors(self):
        """Nạp dữ liệu ngành học"""
        query = """
            CREATE (m:Major {
                ma_nganh: $ma_nganh,
                ten_nganh: $ten_nganh
            })
        """
        for major in MAJORS_DATA:
            self.db.run(query, **major)
        return len(MAJORS_DATA)

    def _seed_courses(self):
        """Nạp dữ liệu môn học"""
        query = """
            CREATE (c:Course {
                ma_mon: $ma_mon,
                ten_mon: $ten_mon,
                so_tin_chi: $so_tin_chi,
                hoc_ky_goi_y: $hoc_ky_goi_y,
                mo_ta: $mo_ta,
                ma_nganh: $ma_nganh
            })
        """
        for course in COURSES_DATA:
            self.db.run(query, **course)
        return len(COURSES_DATA)

    def _seed_prerequisites(self):
        """Nạp quan hệ tiên quyết"""
        query = """
            MATCH (a:Course {ma_mon: $ma_tq}), (b:Course {ma_mon: $ma_hq})
            CREATE (a)-[:TIEN_QUYET_CHO]->(b)
        """
        for prereq in PREREQUISITES_DATA:
            self.db.run(
                query,
                ma_tq=prereq["ma_mon_tien_quyet"],
                ma_hq=prereq["ma_mon_hau_quyet"],
            )
        return len(PREREQUISITES_DATA)

    def _seed_course_major_relations(self):
        """Tạo quan hệ THUOC_NGANH giữa Course và Major dựa trên ma_nganh property"""
        query = """
            MATCH (c:Course {ma_mon: $ma_mon}), (m:Major {ma_nganh: $ma_nganh})
            CREATE (c)-[:THUOC_NGANH]->(m)
        """
        count = 0
        for course in COURSES_DATA:
            ma_nganh = course.get("ma_nganh", "")
            if ma_nganh:
                # Hỗ trợ multi-major (VD: "CNTT,ATTT")
                for nganh in ma_nganh.split(","):
                    nganh = nganh.strip()
                    if nganh:
                        self.db.run(query, ma_mon=course["ma_mon"], ma_nganh=nganh)
                        count += 1
        return count

    def _seed_students(self):
        """Nạp dữ liệu sinh viên và môn đã hoàn thành"""
        create_student_query = """
            CREATE (s:Student {
                msv: $msv,
                ho_ten: $ho_ten,
                khoa: $khoa,
                khoa_hoc: $khoa_hoc,
                ma_nganh: $ma_nganh
            })
        """
        add_completed_query = """
            MATCH (s:Student {msv: $msv}), (c:Course {ma_mon: $ma_mon})
            CREATE (s)-[:DA_HOAN_THANH {diem: $diem, hoc_ky: $hoc_ky}]->(c)
        """

        total_completed = 0
        for student in STUDENTS_DATA:
            # Tạo node Student
            self.db.run(
                create_student_query,
                msv=student["msv"],
                ho_ten=student["ho_ten"],
                khoa=student["khoa"],
                khoa_hoc=student["khoa_hoc"],
                ma_nganh=student.get("ma_nganh", ""),
            )
            # Tạo quan hệ DA_HOAN_THANH cho mỗi môn
            for course in student.get("mon_da_hoan_thanh", []):
                self.db.run(
                    add_completed_query,
                    msv=student["msv"],
                    ma_mon=course["ma_mon"],
                    diem=course["diem"],
                    hoc_ky=course.get("hoc_ky"),
                )
                total_completed += 1

        return len(STUDENTS_DATA), total_completed
