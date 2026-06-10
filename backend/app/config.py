# ============================================
# config.py - Cấu hình ứng dụng
# Đọc biến môi trường từ file .env
# Cung cấp các thông số kết nối Neo4j và server
# ============================================

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Cấu hình ứng dụng, đọc từ file .env"""

    # Neo4j
    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: str = "12345678"

    # Server
    APP_HOST: str = "0.0.0.0"
    APP_PORT: int = 8000

    # JWT Authentication
    JWT_SECRET_KEY: str = "ekg-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 480  # 8 giờ

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


# Singleton instance
settings = Settings()
