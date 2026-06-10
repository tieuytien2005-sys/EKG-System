<<<<<<< HEAD
# Hệ Thống Khuyến Nghị Lộ Trình Học Tập Cá Nhân Hóa
## Educational Knowledge Graph (EKG)

### Mô tả
Đồ án xây dựng hệ thống khuyến nghị lộ trình học tập cho sinh viên dựa trên Knowledge Graph. Hệ thống gợi ý môn học tiếp theo, tìm lộ trình đến môn mục tiêu, và kiểm tra tiên quyết còn thiếu.

### Công nghệ
- **Backend:** Python + FastAPI
- **Database:** Neo4j (Graph Database)
- **Frontend:** ReactJS + Vite

### Cấu trúc
```
project_EKG2/
├── backend/    # FastAPI API server
└── frontend/   # React UI
```

### Hướng dẫn chạy

#### 1. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
→ API: http://localhost:8000/docs

#### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
→ UI: http://localhost:5173

#### 3. Neo4j
- Cài Neo4j Desktop hoặc dùng Docker
- Cấu hình trong `backend/.env`
=======


