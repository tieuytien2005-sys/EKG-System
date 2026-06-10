# ============================================
# import_service.py - Logic import dữ liệu từ file Excel
# Đọc file .xlsx bằng pandas, tạo Course nodes
# và quan hệ TIEN_QUYET_CHO trong Neo4j
# Bỏ qua môn đã tồn tại, chỉ tạo mới
# ============================================

import pandas as pd
from io import BytesIO
from fastapi import HTTPException


class ImportService:
    """Service import dữ liệu từ file Excel đào tạo"""

    def __init__(self, db):
        self.db = db

    def import_from_excel(self, file_content: bytes):
        """
        Import dữ liệu từ file Excel (.xlsx).
        File cần có 5 cột: ma_mon, ten_mon, so_tin_chi, ma_nganh, tien_quyet
        - ma_nganh: có thể chứa nhiều ngành phân cách bằng dấu phẩy (VD: "CNTT,ATTT")
        - tien_quyet: mã môn tiên quyết (có thể trống)
        """
        try:
            df = pd.read_excel(BytesIO(file_content), engine="openpyxl")
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Không thể đọc file Excel: {str(e)}"
            )

        # Kiểm tra cột bắt buộc
        required_cols = {"ma_mon", "ten_mon", "so_tin_chi", "ma_nganh"}
        actual_cols = set(df.columns.str.strip().str.lower())
        missing = required_cols - actual_cols
        if missing:
            raise HTTPException(
                status_code=400,
                detail=f"File thiếu các cột bắt buộc: {', '.join(missing)}. "
                       f"Các cột trong file: {', '.join(df.columns.tolist())}"
            )

        # Chuẩn hóa tên cột (lowercase, strip)
        df.columns = df.columns.str.strip().str.lower()

        # Xử lý NaN
        df = df.fillna("")

        # Thống kê
        courses_created = 0
        courses_skipped = 0
        prerequisites_created = 0
        errors = []

        for idx, row in df.iterrows():
            ma_mon = str(row.get("ma_mon", "")).strip()
            ten_mon = str(row.get("ten_mon", "")).strip()
            so_tin_chi = row.get("so_tin_chi", 3)
            ma_nganh = str(row.get("ma_nganh", "")).strip()
            tien_quyet = str(row.get("tien_quyet", "")).strip()
            hoc_ky_goi_y_raw = row.get("hoc_ky_goi_y", "")
            try:
                hoc_ky_goi_y = int(float(hoc_ky_goi_y_raw)) if str(hoc_ky_goi_y_raw).strip() else None
            except (ValueError, TypeError):
                hoc_ky_goi_y = None

            # Bỏ qua dòng trống
            if not ma_mon or not ten_mon:
                continue

            # Chuyển số tín chỉ sang int
            try:
                so_tin_chi = int(float(so_tin_chi))
            except (ValueError, TypeError):
                so_tin_chi = 3

            # Tạo Course node (MERGE - bỏ qua nếu đã tồn tại)
            created = self._merge_course(ma_mon, ten_mon, so_tin_chi, ma_nganh, hoc_ky_goi_y)
            if created:
                courses_created += 1
            else:
                courses_skipped += 1

            # Tạo quan hệ tiên quyết nếu có
            if tien_quyet:
                try:
                    self._create_prerequisite(tien_quyet, ma_mon)
                    prerequisites_created += 1
                except Exception as e:
                    errors.append(f"Dòng {idx + 2}: Lỗi tạo tiên quyết {tien_quyet} → {ma_mon}: {str(e)}")

        return {
            "message": "Import hoàn tất!",
            "chi_tiet": {
                "so_mon_tao_moi": courses_created,
                "so_mon_bo_qua": courses_skipped,
                "so_tien_quyet_tao": prerequisites_created,
                "so_loi": len(errors),
            },
            "errors": errors[:20] if errors else [],  # Giới hạn 20 lỗi đầu
        }

    def _merge_course(self, ma_mon: str, ten_mon: str, so_tin_chi: int, ma_nganh: str, hoc_ky_goi_y: int = None) -> bool:
        """
        Tạo Course node nếu chưa tồn tại.
        Đồng thời tạo Major node và quan hệ THUOC_NGANH.
        Trả về True nếu tạo mới, False nếu đã tồn tại.
        """
        # Kiểm tra đã tồn tại chưa
        check_query = "MATCH (c:Course {ma_mon: $ma_mon}) RETURN c"
        existing = self.db.run(check_query, ma_mon=ma_mon).single()

        if existing:
            # Nếu đã tồn tại, cập nhật ma_nganh nếu môn dùng chung nhiều ngành
            node = existing["c"]
            current_nganh = node.get("ma_nganh") or ""
            if ma_nganh and ma_nganh not in current_nganh:
                # Ghép thêm ngành mới, phân cách bằng dấu phẩy
                new_nganh = f"{current_nganh},{ma_nganh}" if current_nganh else ma_nganh
                update_query = """
                    MATCH (c:Course {ma_mon: $ma_mon})
                    SET c.ma_nganh = $ma_nganh
                """
                self.db.run(update_query, ma_mon=ma_mon, ma_nganh=new_nganh)
            # Tạo Major node + THUOC_NGANH relationship cho ngành mới
            if ma_nganh:
                self._ensure_major_relations(ma_mon, ma_nganh)
            return False

        # Tạo mới
        create_query = """
            CREATE (c:Course {
                ma_mon: $ma_mon,
                ten_mon: $ten_mon,
                so_tin_chi: $so_tin_chi,
                ma_nganh: $ma_nganh,
                hoc_ky_goi_y: $hoc_ky_goi_y
            })
        """
        self.db.run(
            create_query,
            ma_mon=ma_mon,
            ten_mon=ten_mon,
            so_tin_chi=so_tin_chi,
            ma_nganh=ma_nganh,
            hoc_ky_goi_y=hoc_ky_goi_y,
        )
        # Tạo Major node + THUOC_NGANH relationship
        if ma_nganh:
            self._ensure_major_relations(ma_mon, ma_nganh)
        return True

    def _ensure_major_relations(self, ma_mon: str, ma_nganh: str):
        """Tạo Major node (nếu chưa có) và quan hệ THUOC_NGANH cho Course"""
        # Hỗ trợ multi-major (VD: "CNTT,ATTT")
        for nganh in ma_nganh.split(","):
            nganh = nganh.strip()
            if nganh:
                query = """
                    MERGE (m:Major {ma_nganh: $ma_nganh})
                    WITH m
                    MATCH (c:Course {ma_mon: $ma_mon})
                    MERGE (c)-[:THUOC_NGANH]->(m)
                """
                self.db.run(query, ma_nganh=nganh, ma_mon=ma_mon)

    def _create_prerequisite(self, ma_tien_quyet: str, ma_hau_quyet: str):
        """Tạo quan hệ tiên quyết (MERGE để tránh trùng)"""
        query = """
            MATCH (a:Course {ma_mon: $ma_tq}), (b:Course {ma_mon: $ma_hq})
            MERGE (a)-[:TIEN_QUYET_CHO]->(b)
        """
        self.db.run(query, ma_tq=ma_tien_quyet, ma_hq=ma_hau_quyet)
