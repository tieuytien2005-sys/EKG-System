# ============================================
# neo4j_driver.py - Kết nối Neo4j Database
# Quản lý Neo4j driver (singleton pattern)
# Cung cấp get_db() dependency cho FastAPI
# ============================================

from neo4j import GraphDatabase
from app.config import settings


class Neo4jDriver:
    """Quản lý kết nối Neo4j Database"""

    def __init__(self):
        self._driver = None

    def connect(self):
        """Khởi tạo kết nối đến Neo4j"""
        self._driver = GraphDatabase.driver(
            settings.NEO4J_URI,
            auth=(settings.NEO4J_USER, settings.NEO4J_PASSWORD),
        )
        # Kiểm tra kết nối
        self._driver.verify_connectivity()
        print(f"[OK] Da ket noi Neo4j tai {settings.NEO4J_URI}")

    def close(self):
        """Đóng kết nối Neo4j"""
        if self._driver:
            self._driver.close()
            print("[CLOSE] Da ngat ket noi Neo4j")

    def get_session(self):
        """Tạo session mới để thực thi Cypher queries"""
        if not self._driver:
            raise Exception("Neo4j chưa được kết nối. Gọi connect() trước.")
        return self._driver.session()


# Singleton instance
neo4j_driver = Neo4jDriver()


def get_db():
    """
    FastAPI Dependency - cung cấp Neo4j session.
    Tự động đóng session sau khi request hoàn tất.
    
    Sử dụng:
        @router.get("/example")
        def example(db=Depends(get_db)):
            result = db.run("MATCH (n) RETURN n")
    """
    session = neo4j_driver.get_session()
    try:
        yield session
    finally:
        session.close()
