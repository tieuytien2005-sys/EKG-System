# ============================================
# data.py - Dữ liệu mẫu cho EKG
# Chứa danh sách môn học CNTT, quan hệ tiên quyết,
# sinh viên mẫu và lịch sử học
# Dùng để seed vào Neo4j
# ============================================

# ---- Danh sách ngành học mẫu ----
MAJORS_DATA = [
    {"ma_nganh": "CNTT", "ten_nganh": "Công nghệ thông tin"},
]

# ---- Danh sách môn học mẫu (ngành CNTT) ----
COURSES_DATA = [
    {"ma_mon": "CS101", "ten_mon": "Nhập môn lập trình", "so_tin_chi": 3, "hoc_ky_goi_y": 1, "mo_ta": "Học cơ bản về lập trình bằng ngôn ngữ C", "ma_nganh": "CNTT"},
    {"ma_mon": "CS102", "ten_mon": "Kỹ thuật lập trình", "so_tin_chi": 3, "hoc_ky_goi_y": 2, "mo_ta": "Nâng cao kỹ năng lập trình, thuật toán cơ bản", "ma_nganh": "CNTT"},
    {"ma_mon": "MATH101", "ten_mon": "Toán cao cấp 1", "so_tin_chi": 3, "hoc_ky_goi_y": 1, "mo_ta": "Giải tích, đại số tuyến tính", "ma_nganh": "CNTT"},
    {"ma_mon": "MATH102", "ten_mon": "Toán cao cấp 2", "so_tin_chi": 3, "hoc_ky_goi_y": 2, "mo_ta": "Xác suất thống kê, toán rời rạc", "ma_nganh": "CNTT"},
    {"ma_mon": "MATH201", "ten_mon": "Toán rời rạc", "so_tin_chi": 3, "hoc_ky_goi_y": 3, "mo_ta": "Logic, tổ hợp, đồ thị, đại số Bool", "ma_nganh": "CNTT"},
    {"ma_mon": "CS201", "ten_mon": "Cấu trúc dữ liệu và giải thuật", "so_tin_chi": 4, "hoc_ky_goi_y": 3, "mo_ta": "Stack, Queue, Tree, Graph, Sort, Search", "ma_nganh": "CNTT"},
    {"ma_mon": "CS202", "ten_mon": "Lập trình hướng đối tượng", "so_tin_chi": 3, "hoc_ky_goi_y": 3, "mo_ta": "OOP với Java/C++: kế thừa, đa hình, đóng gói", "ma_nganh": "CNTT"},
    {"ma_mon": "CS203", "ten_mon": "Cơ sở dữ liệu", "so_tin_chi": 3, "hoc_ky_goi_y": 4, "mo_ta": "Mô hình quan hệ, SQL, thiết kế CSDL", "ma_nganh": "CNTT"},
    {"ma_mon": "CS204", "ten_mon": "Mạng máy tính", "so_tin_chi": 3, "hoc_ky_goi_y": 4, "mo_ta": "Mô hình OSI, TCP/IP, mạng LAN/WAN", "ma_nganh": "CNTT"},
    {"ma_mon": "CS301", "ten_mon": "Hệ điều hành", "so_tin_chi": 3, "hoc_ky_goi_y": 5, "mo_ta": "Quản lý tiến trình, bộ nhớ, file system", "ma_nganh": "CNTT"},
    {"ma_mon": "CS302", "ten_mon": "Công nghệ phần mềm", "so_tin_chi": 3, "hoc_ky_goi_y": 5, "mo_ta": "Quy trình phát triển phần mềm, UML, Agile", "ma_nganh": "CNTT"},
    {"ma_mon": "CS303", "ten_mon": "Phát triển ứng dụng web", "so_tin_chi": 3, "hoc_ky_goi_y": 5, "mo_ta": "HTML, CSS, JS, Framework, Backend", "ma_nganh": "CNTT"},
    {"ma_mon": "CS304", "ten_mon": "Thuật toán nâng cao", "so_tin_chi": 3, "hoc_ky_goi_y": 5, "mo_ta": "Quy hoạch động, tham lam, đồ thị nâng cao", "ma_nganh": "CNTT"},
    {"ma_mon": "CS401", "ten_mon": "Trí tuệ nhân tạo", "so_tin_chi": 3, "hoc_ky_goi_y": 6, "mo_ta": "Tìm kiếm, logic, machine learning cơ bản", "ma_nganh": "CNTT"},
    {"ma_mon": "CS402", "ten_mon": "Học máy", "so_tin_chi": 3, "hoc_ky_goi_y": 7, "mo_ta": "Supervised, Unsupervised, Neural Networks", "ma_nganh": "CNTT"},
    {"ma_mon": "CS403", "ten_mon": "Phân tích dữ liệu lớn", "so_tin_chi": 3, "hoc_ky_goi_y": 7, "mo_ta": "Big Data, Hadoop, Spark", "ma_nganh": "CNTT"},
    {"ma_mon": "CS404", "ten_mon": "An toàn thông tin", "so_tin_chi": 3, "hoc_ky_goi_y": 6, "mo_ta": "Mã hóa, xác thực, bảo mật mạng", "ma_nganh": "CNTT"},
    {"ma_mon": "CS405", "ten_mon": "Đồ án tốt nghiệp", "so_tin_chi": 6, "hoc_ky_goi_y": 8, "mo_ta": "Thực hiện đồ án cuối khóa", "ma_nganh": "CNTT"},
]

# ---- Quan hệ tiên quyết (môn A phải học trước môn B) ----
PREREQUISITES_DATA = [
    # CS101 → CS102 (Nhập môn LP → Kỹ thuật LP)
    {"ma_mon_tien_quyet": "CS101", "ma_mon_hau_quyet": "CS102"},
    # CS102 → CS201 (Kỹ thuật LP → CTDL&GT)
    {"ma_mon_tien_quyet": "CS102", "ma_mon_hau_quyet": "CS201"},
    # CS102 → CS202 (Kỹ thuật LP → OOP)
    {"ma_mon_tien_quyet": "CS102", "ma_mon_hau_quyet": "CS202"},
    # MATH101 → MATH102
    {"ma_mon_tien_quyet": "MATH101", "ma_mon_hau_quyet": "MATH102"},
    # MATH102 → MATH201
    {"ma_mon_tien_quyet": "MATH102", "ma_mon_hau_quyet": "MATH201"},
    # MATH201 → CS201 (Toán rời rạc → CTDL&GT)
    {"ma_mon_tien_quyet": "MATH201", "ma_mon_hau_quyet": "CS201"},
    # CS202 → CS203 (OOP → CSDL)
    {"ma_mon_tien_quyet": "CS202", "ma_mon_hau_quyet": "CS203"},
    # CS201 → CS204 (CTDL → Mạng)
    {"ma_mon_tien_quyet": "CS201", "ma_mon_hau_quyet": "CS204"},
    # CS201 → CS301 (CTDL → Hệ điều hành)
    {"ma_mon_tien_quyet": "CS201", "ma_mon_hau_quyet": "CS301"},
    # CS202 → CS302 (OOP → CNPM)
    {"ma_mon_tien_quyet": "CS202", "ma_mon_hau_quyet": "CS302"},
    # CS203 → CS302 (CSDL → CNPM)
    {"ma_mon_tien_quyet": "CS203", "ma_mon_hau_quyet": "CS302"},
    # CS202 → CS303 (OOP → Web)
    {"ma_mon_tien_quyet": "CS202", "ma_mon_hau_quyet": "CS303"},
    # CS203 → CS303 (CSDL → Web)
    {"ma_mon_tien_quyet": "CS203", "ma_mon_hau_quyet": "CS303"},
    # CS201 → CS304 (CTDL → Thuật toán nâng cao)
    {"ma_mon_tien_quyet": "CS201", "ma_mon_hau_quyet": "CS304"},
    # MATH201 → CS304 (Toán rời rạc → Thuật toán nâng cao)
    {"ma_mon_tien_quyet": "MATH201", "ma_mon_hau_quyet": "CS304"},
    # CS304 → CS401 (Thuật toán NC → AI)
    {"ma_mon_tien_quyet": "CS304", "ma_mon_hau_quyet": "CS401"},
    # MATH102 → CS401 (Toán cao cấp 2 → AI)
    {"ma_mon_tien_quyet": "MATH102", "ma_mon_hau_quyet": "CS401"},
    # CS401 → CS402 (AI → Machine Learning)
    {"ma_mon_tien_quyet": "CS401", "ma_mon_hau_quyet": "CS402"},
    # CS203 → CS403 (CSDL → Big Data)
    {"ma_mon_tien_quyet": "CS203", "ma_mon_hau_quyet": "CS403"},
    # CS401 → CS403 (AI → Big Data)
    {"ma_mon_tien_quyet": "CS401", "ma_mon_hau_quyet": "CS403"},
    # CS204 → CS404 (Mạng → An toàn TT)
    {"ma_mon_tien_quyet": "CS204", "ma_mon_hau_quyet": "CS404"},
    # CS302 → CS405 (CNPM → Đồ án TN)
    {"ma_mon_tien_quyet": "CS302", "ma_mon_hau_quyet": "CS405"},
]

# ---- Sinh viên mẫu với lịch sử học ----
STUDENTS_DATA = [
    {
        "msv": "SV001",
        "ho_ten": "Nguyễn Văn An",
        "khoa": "Công nghệ thông tin",
        "khoa_hoc": "K65",
        "ma_nganh": "CNTT",
        "mon_da_hoan_thanh": [
            {"ma_mon": "CS101", "diem": 8.5, "hoc_ky": "HK1-2023"},
            {"ma_mon": "MATH101", "diem": 7.0, "hoc_ky": "HK1-2023"},
            {"ma_mon": "CS102", "diem": 8.0, "hoc_ky": "HK2-2023"},
            {"ma_mon": "MATH102", "diem": 7.5, "hoc_ky": "HK2-2023"},
            {"ma_mon": "MATH201", "diem": 6.5, "hoc_ky": "HK1-2024"},
            {"ma_mon": "CS201", "diem": 9.0, "hoc_ky": "HK1-2024"},
            {"ma_mon": "CS202", "diem": 8.5, "hoc_ky": "HK1-2024"},
        ],
    },
    {
        "msv": "SV002",
        "ho_ten": "Trần Thị Bình",
        "khoa": "Công nghệ thông tin",
        "khoa_hoc": "K65",
        "ma_nganh": "CNTT",
        "mon_da_hoan_thanh": [
            {"ma_mon": "CS101", "diem": 9.0, "hoc_ky": "HK1-2023"},
            {"ma_mon": "MATH101", "diem": 8.5, "hoc_ky": "HK1-2023"},
            {"ma_mon": "CS102", "diem": 9.0, "hoc_ky": "HK2-2023"},
            {"ma_mon": "MATH102", "diem": 8.0, "hoc_ky": "HK2-2023"},
        ],
    },
    {
        "msv": "SV003",
        "ho_ten": "Lê Hoàng Cường",
        "khoa": "Công nghệ thông tin",
        "khoa_hoc": "K66",
        "ma_nganh": "CNTT",
        "mon_da_hoan_thanh": [
            {"ma_mon": "CS101", "diem": 7.5, "hoc_ky": "HK1-2024"},
            {"ma_mon": "MATH101", "diem": 6.0, "hoc_ky": "HK1-2024"},
        ],
    },
    {
        "msv": "SV004",
        "ho_ten": "Phạm Minh Đức",
        "khoa": "Công nghệ thông tin",
        "khoa_hoc": "K64",
        "ma_nganh": "CNTT",
        "mon_da_hoan_thanh": [
            {"ma_mon": "CS101", "diem": 8.0, "hoc_ky": "HK1-2022"},
            {"ma_mon": "MATH101", "diem": 7.5, "hoc_ky": "HK1-2022"},
            {"ma_mon": "CS102", "diem": 7.0, "hoc_ky": "HK2-2022"},
            {"ma_mon": "MATH102", "diem": 7.0, "hoc_ky": "HK2-2022"},
            {"ma_mon": "MATH201", "diem": 6.0, "hoc_ky": "HK1-2023"},
            {"ma_mon": "CS201", "diem": 8.5, "hoc_ky": "HK1-2023"},
            {"ma_mon": "CS202", "diem": 8.0, "hoc_ky": "HK1-2023"},
            {"ma_mon": "CS203", "diem": 7.5, "hoc_ky": "HK2-2023"},
            {"ma_mon": "CS204", "diem": 7.0, "hoc_ky": "HK2-2023"},
            {"ma_mon": "CS301", "diem": 8.0, "hoc_ky": "HK1-2024"},
            {"ma_mon": "CS302", "diem": 8.5, "hoc_ky": "HK1-2024"},
            {"ma_mon": "CS304", "diem": 7.5, "hoc_ky": "HK1-2024"},
        ],
    },
    {
        "msv": "SV005",
        "ho_ten": "Hoàng Thị Em",
        "khoa": "Công nghệ thông tin",
        "khoa_hoc": "K66",
        "ma_nganh": "CNTT",
        "mon_da_hoan_thanh": [],
    },
]
