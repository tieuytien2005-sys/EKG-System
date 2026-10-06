# ============================================
# main.py - Entry point của ứng dụng FastAPI
# Khởi tạo app, đăng ký routers, cấu hình CORS
# Quản lý lifecycle kết nối Neo4j
# Seed tài khoản admin mặc định
# ============================================

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.neo4j_driver import neo4j_driver
from app.routes import (
    auth_routes,
    course_routes,
    student_routes,
    seed_routes,
    graph_routes,
    recommendation_routes,
    import_routes,
    major_routes,
)
from app.services.auth_service import seed_admin


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Quản lý lifecycle: kết nối Neo4j, seed admin, và đóng kết nối"""
    # Startup
    neo4j_driver.connect()
    # Tạo tài khoản admin mặc định
    session = neo4j_driver.get_session()
    try:
        seed_admin(session)
    finally:
        session.close()
    yield
    # Shutdown
    neo4j_driver.close()


app = FastAPI(
    title="EKG - Hệ thống khuyến nghị lộ trình học tập",
    description="Educational Knowledge Graph - Gợi ý môn học và lộ trình cá nhân hóa",
    version="1.0.0",
    lifespan=lifespan,
)

# Cấu hình CORS cho phép frontend React kết nối
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Đăng ký các routers
app.include_router(auth_routes.router, prefix="/api", tags=["Authentication"])
app.include_router(course_routes.router, prefix="/api", tags=["Môn học"])
app.include_router(student_routes.router, prefix="/api", tags=["Sinh viên"])
app.include_router(seed_routes.router, prefix="/api", tags=["Seed dữ liệu"])
app.include_router(graph_routes.router, prefix="/api", tags=["Knowledge Graph"])
app.include_router(recommendation_routes.router, prefix="/api", tags=["Gợi ý"])
app.include_router(import_routes.router, prefix="/api", tags=["Import dữ liệu"])
app.include_router(major_routes.router, prefix="/api", tags=["Ngành học"])


@app.get("/", tags=["Health Check"])
def health_check():
    """Kiểm tra server hoạt động"""
    return {
        "status": "ok",
        "message": "EKG Backend đang chạy",
        "docs": "/docs",
    }
