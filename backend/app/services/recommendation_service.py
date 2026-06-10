# ============================================
# recommendation_service.py - Logic gợi ý lộ trình
# Chứa 3 chức năng gợi ý cốt lõi:
# 1. Gợi ý môn tiếp theo (đủ tiên quyết)
# 2. Tìm learning path đến môn mục tiêu
# 3. Kiểm tra tiên quyết còn thiếu
# ============================================

from fastapi import HTTPException


class RecommendationService:
    """Service xử lý logic gợi ý lộ trình học tập"""

    def __init__(self, db):
        self.db = db

    def _get_student_info(self, msv: str):
        """Lấy thông tin sinh viên, raise 404 nếu không tồn tại"""
        query = "MATCH (s:Student {msv: $msv}) RETURN s"
        record = self.db.run(query, msv=msv).single()
        if not record:
            raise HTTPException(status_code=404, detail=f"Sinh viên '{msv}' không tồn tại")
        node = record["s"]
        return {"msv": node["msv"], "ho_ten": node["ho_ten"]}

    def _get_course_info(self, ma_mon: str):
        """Lấy thông tin môn học, raise 404 nếu không tồn tại"""
        query = "MATCH (c:Course {ma_mon: $ma_mon}) RETURN c"
        record = self.db.run(query, ma_mon=ma_mon).single()
        if not record:
            raise HTTPException(status_code=404, detail=f"Môn học '{ma_mon}' không tồn tại")
        node = record["c"]
        return {
            "ma_mon": node["ma_mon"],
            "ten_mon": node["ten_mon"],
            "so_tin_chi": node["so_tin_chi"],
            "hoc_ky_goi_y": node.get("hoc_ky_goi_y"),
        }

    # ============================================
    # 1. GỢI Ý MÔN TIẾP THEO
    # ============================================
    def get_next_courses(self, msv: str):
        """
        Gợi ý các môn tiếp theo mà sinh viên đủ điều kiện.

        Thuật toán:
        - Tìm tất cả môn mà SV chưa học (lọc theo ngành nếu có)
        - Với mỗi môn, kiểm tra tất cả tiên quyết đã được hoàn thành
        - Trả về danh sách môn đủ điều kiện
        """
        student = self._get_student_info(msv)

        # Lấy ma_nganh của sinh viên
        nganh_query = "MATCH (s:Student {msv: $msv}) RETURN s.ma_nganh AS ma_nganh"
        nganh_record = self.db.run(nganh_query, msv=msv).single()
        student_ma_nganh = nganh_record["ma_nganh"] if nganh_record else None

        if student_ma_nganh:
            # Lọc theo ngành: chỉ gợi ý môn thuộc ngành của sinh viên
            query = """
                MATCH (s:Student {msv: $msv})
                OPTIONAL MATCH (s)-[:DA_HOAN_THANH]->(completed:Course)
                WITH s, collect(completed.ma_mon) AS completed_codes
                MATCH (candidate:Course)-[:THUOC_NGANH]->(:Major {ma_nganh: $ma_nganh})
                WHERE NOT candidate.ma_mon IN completed_codes
                AND ALL(
                    prereq_code IN [(p:Course)-[:TIEN_QUYET_CHO]->(candidate) | p.ma_mon]
                    WHERE prereq_code IN completed_codes
                )
                RETURN candidate
                ORDER BY candidate.hoc_ky_goi_y, candidate.ma_mon
            """
            result = self.db.run(query, msv=msv, ma_nganh=student_ma_nganh)
        else:
            # Fallback: sinh viên chưa có ngành → gợi ý toàn bộ
            query = """
                MATCH (s:Student {msv: $msv})
                OPTIONAL MATCH (s)-[:DA_HOAN_THANH]->(completed:Course)
                WITH s, collect(completed.ma_mon) AS completed_codes
                MATCH (candidate:Course)
                WHERE NOT candidate.ma_mon IN completed_codes
                AND ALL(
                    prereq_code IN [(p:Course)-[:TIEN_QUYET_CHO]->(candidate) | p.ma_mon]
                    WHERE prereq_code IN completed_codes
                )
                RETURN candidate
                ORDER BY candidate.hoc_ky_goi_y, candidate.ma_mon
            """
            result = self.db.run(query, msv=msv)

        mon_goi_y = []
        for record in result:
            node = record["candidate"]
            mon_goi_y.append({
                "ma_mon": node["ma_mon"],
                "ten_mon": node["ten_mon"],
                "so_tin_chi": node["so_tin_chi"],
                "hoc_ky_goi_y": node.get("hoc_ky_goi_y"),
                "ly_do": "Đã đủ tất cả môn tiên quyết",
            })

        return {
            "msv": student["msv"],
            "ho_ten": student["ho_ten"],
            "so_mon_goi_y": len(mon_goi_y),
            "mon_goi_y": mon_goi_y,
        }

    # ============================================
    # 2. LỘ TRÌNH ĐẾN MÔN MỤC TIÊU (CHIA THEO HỌC KỲ)
    # ============================================
    def get_learning_path(self, msv: str, target_code: str, max_tin_chi: int = 18):
        """
        Tìm lộ trình học tập từ trạng thái hiện tại đến môn mục tiêu,
        chia theo từng học kỳ với giới hạn tín chỉ.

        Thuật toán nâng cấp:
        1. Lấy tất cả tiên quyết (trực tiếp + gián tiếp) của môn mục tiêu
        2. Lọc bỏ các môn đã hoàn thành
        3. BFS Level Assignment: gán level cho mỗi môn dựa trên dependencies
        4. Greedy Bin-packing: nhóm môn vào học kỳ, đảm bảo:
           - Tất cả tiên quyết đã nằm ở kỳ trước
           - Tổng tín chỉ ≤ max_tin_chi
        """
        student = self._get_student_info(msv)
        target = self._get_course_info(target_code)

        # Lấy danh sách môn đã hoàn thành
        completed_query = """
            MATCH (s:Student {msv: $msv})-[:DA_HOAN_THANH]->(c:Course)
            RETURN collect(c.ma_mon) AS completed_codes
        """
        completed_result = self.db.run(completed_query, msv=msv).single()
        completed_codes = completed_result["completed_codes"] if completed_result else []

        # Kiểm tra đã hoàn thành môn mục tiêu chưa
        if target_code in completed_codes:
            return {
                "msv": student["msv"],
                "ho_ten": student["ho_ten"],
                "mon_muc_tieu": target_code,
                "ten_mon_muc_tieu": target["ten_mon"],
                "lo_trinh": [],
                "lo_trinh_theo_ky": [],
                "tong_tin_chi_con_lai": 0,
                "so_hoc_ky_con_lai": 0,
                "max_tin_chi_moi_ky": max_tin_chi,
            }

        # Lấy tất cả tiên quyết đệ quy bằng Cypher
        prereq_query = """
            MATCH path = (pre:Course)-[:TIEN_QUYET_CHO*]->(target:Course {ma_mon: $target})
            UNWIND nodes(path) AS course
            RETURN DISTINCT course
        """
        result = self.db.run(prereq_query, target=target_code)
        all_courses = {}
        for record in result:
            node = record["course"]
            all_courses[node["ma_mon"]] = {
                "ma_mon": node["ma_mon"],
                "ten_mon": node["ten_mon"],
                "so_tin_chi": node["so_tin_chi"],
                "hoc_ky_goi_y": node.get("hoc_ky_goi_y"),
            }

        # Thêm môn mục tiêu
        all_courses[target_code] = {
            "ma_mon": target_code,
            "ten_mon": target["ten_mon"],
            "so_tin_chi": target["so_tin_chi"],
            "hoc_ky_goi_y": target.get("hoc_ky_goi_y"),
        }

        # Lọc bỏ các môn đã hoàn thành
        remaining = {code: info for code, info in all_courses.items() if code not in completed_codes}

        # Chia theo học kỳ
        if remaining:
            semesters = self._assign_semesters(remaining, completed_codes, max_tin_chi)
        else:
            semesters = []

        # Tạo lộ trình phẳng (backward compatible) và lộ trình theo kỳ
        lo_trinh = []
        lo_trinh_theo_ky = []
        tong_tin_chi = 0
        buoc = 1

        for sem_index, semester_courses in enumerate(semesters):
            mon_trong_ky = []
            tin_chi_ky = 0

            for code in semester_courses:
                course_info = remaining.get(code, {})
                tin_chi = course_info.get("so_tin_chi", 0)
                tong_tin_chi += tin_chi
                tin_chi_ky += tin_chi

                step = {
                    "buoc": buoc,
                    "ma_mon": code,
                    "ten_mon": course_info.get("ten_mon", ""),
                    "so_tin_chi": tin_chi,
                    "trang_thai": "chua_hoc",
                    "hoc_ky_goi_y": course_info.get("hoc_ky_goi_y"),
                }
                lo_trinh.append(step)
                mon_trong_ky.append(step)
                buoc += 1

            lo_trinh_theo_ky.append({
                "hoc_ky": sem_index + 1,
                "so_tin_chi": tin_chi_ky,
                "so_mon": len(mon_trong_ky),
                "mon_hoc": mon_trong_ky,
            })

        return {
            "msv": student["msv"],
            "ho_ten": student["ho_ten"],
            "mon_muc_tieu": target_code,
            "ten_mon_muc_tieu": target["ten_mon"],
            "lo_trinh": lo_trinh,
            "lo_trinh_theo_ky": lo_trinh_theo_ky,
            "tong_tin_chi_con_lai": tong_tin_chi,
            "so_hoc_ky_con_lai": len(semesters),
            "max_tin_chi_moi_ky": max_tin_chi,
        }

    def _assign_semesters(self, remaining: dict, completed_codes: list, max_tin_chi: int = 18):
        """
        Chia các môn cần học vào từng học kỳ.

        Thuật toán:
        1. Lấy quan hệ tiên quyết giữa các môn còn lại
        2. BFS Level Assignment: gán level dựa trên dependencies
           - Môn không có tiên quyết (trong remaining) → level 0
           - Môn có tiên quyết → level = max(level tiên quyết) + 1
        3. Greedy Bin-packing theo level order:
           - Duyệt môn theo level tăng dần
           - Nhóm vào kỳ hiện tại nếu còn đủ tín chỉ VÀ tất cả tiên quyết đã ở kỳ trước
           - Nếu không đủ chỗ hoặc phải sang level mới → mở kỳ mới
        """
        codes = list(remaining.keys())

        # Lấy quan hệ tiên quyết giữa các môn trong remaining
        prereq_query = """
            MATCH (a:Course)-[:TIEN_QUYET_CHO]->(b:Course)
            WHERE a.ma_mon IN $codes AND b.ma_mon IN $codes
            RETURN a.ma_mon AS from_code, b.ma_mon AS to_code
        """
        result = self.db.run(prereq_query, codes=codes)

        # Xây dựng đồ thị
        in_degree = {code: 0 for code in codes}
        adjacency = {code: [] for code in codes}
        predecessors = {code: set() for code in codes}  # tiên quyết trực tiếp trong remaining

        for record in result:
            from_code = record["from_code"]
            to_code = record["to_code"]
            adjacency[from_code].append(to_code)
            in_degree[to_code] += 1
            predecessors[to_code].add(from_code)

        # --- BFS Level Assignment (Kahn's algorithm mở rộng) ---
        level = {code: 0 for code in codes}
        queue = [code for code in codes if in_degree[code] == 0]
        processed = []

        while queue:
            queue.sort(key=lambda c: (
                level[c],
                remaining[c].get("hoc_ky_goi_y") or 999,
                c
            ))
            current = queue.pop(0)
            processed.append(current)
            for neighbor in adjacency.get(current, []):
                # Level của neighbor = max level tiên quyết + 1
                new_level = level[current] + 1
                if new_level > level[neighbor]:
                    level[neighbor] = new_level
                in_degree[neighbor] -= 1
                if in_degree[neighbor] == 0:
                    queue.append(neighbor)

        # Sắp xếp theo: level → hoc_ky_goi_y → ma_mon
        sorted_courses = sorted(processed, key=lambda c: (
            level[c],
            remaining[c].get("hoc_ky_goi_y") or 999,
            c
        ))

        # --- Greedy Bin-packing: chia vào học kỳ ---
        semesters = []  # List[List[str]]
        assigned_semester = {}  # code → semester_index

        current_semester = []
        current_credits = 0

        for code in sorted_courses:
            tin_chi = remaining[code].get("so_tin_chi", 0)

            # Kiểm tra tất cả tiên quyết đã được xếp ở kỳ trước
            prereq_ok = True
            for prereq in predecessors[code]:
                if prereq not in assigned_semester:
                    prereq_ok = False
                    break
                # Tiên quyết phải ở kỳ trước (index nhỏ hơn)
                if assigned_semester[prereq] >= len(semesters):
                    prereq_ok = False
                    break

            # Nếu tiên quyết chưa xong → phải mở kỳ mới
            if not prereq_ok:
                if current_semester:
                    semesters.append(current_semester)
                current_semester = [code]
                current_credits = tin_chi
                assigned_semester[code] = len(semesters)
                continue

            # Nếu thêm vào kỳ hiện tại sẽ vượt giới hạn tín chỉ → mở kỳ mới
            if current_credits + tin_chi > max_tin_chi and current_semester:
                semesters.append(current_semester)
                current_semester = [code]
                current_credits = tin_chi
                assigned_semester[code] = len(semesters)
                continue

            # Thêm vào kỳ hiện tại
            current_semester.append(code)
            current_credits += tin_chi
            assigned_semester[code] = len(semesters)

        # Đừng quên kỳ cuối cùng
        if current_semester:
            semesters.append(current_semester)

        return semesters

    # ============================================
    # 3. KIỂM TRA TIÊN QUYẾT THIẾU
    # ============================================
    def get_missing_prerequisites(self, msv: str, ma_mon: str):
        """
        Kiểm tra các môn tiên quyết còn thiếu cho 1 môn cụ thể.

        Thuật toán:
        1. Lấy tiên quyết trực tiếp + gián tiếp
        2. So sánh với danh sách đã hoàn thành
        3. Phân loại: truc_tiep / gian_tiep
        """
        student = self._get_student_info(msv)
        course = self._get_course_info(ma_mon)

        # Lấy môn đã hoàn thành
        completed_query = """
            MATCH (s:Student {msv: $msv})-[:DA_HOAN_THANH]->(c:Course)
            RETURN collect(c.ma_mon) AS completed_codes
        """
        completed_result = self.db.run(completed_query, msv=msv).single()
        completed_codes = completed_result["completed_codes"] if completed_result else []

        # Lấy tiên quyết trực tiếp
        direct_query = """
            MATCH (pre:Course)-[:TIEN_QUYET_CHO]->(c:Course {ma_mon: $ma_mon})
            RETURN pre
        """
        direct_prereqs = {}
        for record in self.db.run(direct_query, ma_mon=ma_mon):
            node = record["pre"]
            direct_prereqs[node["ma_mon"]] = {
                "ma_mon": node["ma_mon"],
                "ten_mon": node["ten_mon"],
                "so_tin_chi": node["so_tin_chi"],
            }

        # Lấy tất cả tiên quyết (gián tiếp) bằng đệ quy Cypher
        all_prereq_query = """
            MATCH path = (pre:Course)-[:TIEN_QUYET_CHO*]->(c:Course {ma_mon: $ma_mon})
            UNWIND nodes(path) AS course
            WITH DISTINCT course
            WHERE course.ma_mon <> $ma_mon
            RETURN course
        """
        all_prereqs = {}
        for record in self.db.run(all_prereq_query, ma_mon=ma_mon):
            node = record["course"]
            all_prereqs[node["ma_mon"]] = {
                "ma_mon": node["ma_mon"],
                "ten_mon": node["ten_mon"],
                "so_tin_chi": node["so_tin_chi"],
            }

        # Tìm các môn thiếu
        missing = []
        for code, info in all_prereqs.items():
            if code not in completed_codes:
                loai = "truc_tiep" if code in direct_prereqs else "gian_tiep"
                missing.append({
                    "ma_mon": info["ma_mon"],
                    "ten_mon": info["ten_mon"],
                    "so_tin_chi": info["so_tin_chi"],
                    "loai": loai,
                })

        # Sắp xếp: trực tiếp trước, gián tiếp sau
        missing.sort(key=lambda x: (0 if x["loai"] == "truc_tiep" else 1, x["ma_mon"]))

        return {
            "msv": student["msv"],
            "ho_ten": student["ho_ten"],
            "mon_kiem_tra": ma_mon,
            "ten_mon_kiem_tra": course["ten_mon"],
            "du_dieu_kien": len(missing) == 0,
            "mon_tien_quyet_thieu": missing,
        }
