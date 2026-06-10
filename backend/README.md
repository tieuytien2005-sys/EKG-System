# EKG Backend - Hệ thống khuyến nghị lộ trình học tập

## Mô tả
Backend API cho hệ thống khuyến nghị lộ trình học tập cá nhân hóa dựa trên Educational Knowledge Graph (EKG).

## Công nghệ
- **Framework:** FastAPI
- **Database:** Neo4j
- **Language:** Python 3.10+

## Cài đặt

### 1. Tạo virtual environment
```bash
python -m venv venv
venv\Scripts\activate  # Windows
```

### 2. Cài dependencies
```bash
pip install -r requirements.txt
```

### 3. Cấu hình
- Copy `.env.example` thành `.env`
- Cập nhật thông tin Neo4j trong `.env`

### 4. Chạy server
```bash
uvicorn app.main:app --reload
```

### 5. Truy cập
- API Docs: http://localhost:8000/docs
- Health Check: http://localhost:8000/
