# EKG Frontend - Giao diện hệ thống khuyến nghị lộ trình

## Mô tả
Frontend ReactJS cho hệ thống EKG, kết nối API backend FastAPI.

## Công nghệ
- **Framework:** React 18 + Vite
- **Routing:** React Router DOM
- **HTTP Client:** Axios
- **Notifications:** React Toastify

## Cài đặt

### 1. Cài dependencies
```bash
cd frontend
npm install
```

### 2. Cấu hình
- Sửa file `.env` nếu backend chạy ở port khác 8000

### 3. Chạy dev server
```bash
npm run dev
```

### 4. Truy cập
- URL: http://localhost:5173

## Các trang
| Trang | Route | Chức năng |
|---|---|---|
| Trang chủ | `/` | Dashboard, seed dữ liệu |
| Sinh viên | `/students` | CRUD sinh viên |
| Môn học | `/courses` | CRUD môn học |
| Graph | `/graph` | Visualize Knowledge Graph |
| Gợi ý | `/recommendation` | Gợi ý môn + kiểm tra tiên quyết |
| Lộ trình | `/learning-path` | Lộ trình đến môn mục tiêu |
