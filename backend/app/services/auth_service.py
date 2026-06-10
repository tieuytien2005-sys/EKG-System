# ============================================
# auth_service.py - Business logic cho Authentication
# Xử lý đăng ký, đăng nhập, quản lý User trong Neo4j
# User node: {username, password_hash, role}
# Quan hệ: (User)-[:IS_STUDENT]->(Student)
# ============================================

from fastapi import HTTPException, status
from app.utils.auth import hash_password, verify_password, create_access_token


class AuthService:
    """Service xử lý logic nghiệp vụ cho Authentication"""

    def __init__(self, db):
        """
        Args:
            db: Neo4j session từ dependency injection
        """
        self.db = db

    def register(self, username: str, password: str, msv: str) -> dict:
        """
        Đăng ký tài khoản user mới.
        
        - Kiểm tra username chưa tồn tại
        - Kiểm tra msv Student đã tồn tại trong hệ thống
        - Kiểm tra msv chưa được liên kết với user khác
        - Tạo node User, tạo quan hệ IS_STUDENT
        
        Args:
            username: Tên đăng nhập
            password: Mật khẩu (sẽ được hash)
            msv: Mã sinh viên đã có sẵn
            
        Returns:
            dict với access_token, role, msv, username
        """
        # Kiểm tra username đã tồn tại
        check_user = "MATCH (u:User {username: $username}) RETURN u"
        if self.db.run(check_user, username=username).single():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Tên đăng nhập '{username}' đã tồn tại",
            )

        # Kiểm tra Student với msv tồn tại
        check_student = "MATCH (s:Student {msv: $msv}) RETURN s"
        student_record = self.db.run(check_student, msv=msv).single()
        if not student_record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Mã sinh viên '{msv}' không tồn tại trong hệ thống. Vui lòng liên hệ Admin.",
            )

        # Kiểm tra msv chưa được liên kết với user khác
        check_linked = "MATCH (u:User)-[:IS_STUDENT]->(:Student {msv: $msv}) RETURN u"
        if self.db.run(check_linked, msv=msv).single():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Mã sinh viên '{msv}' đã được liên kết với tài khoản khác",
            )

        # Tạo User node và liên kết IS_STUDENT
        password_hash = hash_password(password)
        query = """
            MATCH (s:Student {msv: $msv})
            CREATE (u:User {
                username: $username,
                password_hash: $password_hash,
                role: 'user'
            })
            CREATE (u)-[:IS_STUDENT]->(s)
            RETURN u, s
        """
        result = self.db.run(query, username=username, password_hash=password_hash, msv=msv)
        record = result.single()

        if not record:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Lỗi khi tạo tài khoản",
            )

        # Tạo JWT token
        token = create_access_token({
            "sub": username,
            "role": "user",
            "msv": msv,
        })

        return {
            "access_token": token,
            "token_type": "bearer",
            "role": "user",
            "msv": msv,
            "username": username,
        }

    def login(self, username: str, password: str) -> dict:
        """
        Đăng nhập và trả JWT token.
        
        Args:
            username: Tên đăng nhập
            password: Mật khẩu
            
        Returns:
            dict với access_token, role, msv, username
        """
        # Tìm user
        query = """
            MATCH (u:User {username: $username})
            OPTIONAL MATCH (u)-[:IS_STUDENT]->(s:Student)
            RETURN u, s
        """
        result = self.db.run(query, username=username)
        record = result.single()

        if not record:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Tên đăng nhập hoặc mật khẩu không đúng",
            )

        user_node = record["u"]
        student_node = record["s"]

        # Verify password
        if not verify_password(password, user_node["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Tên đăng nhập hoặc mật khẩu không đúng",
            )

        # Lấy msv nếu user có liên kết Student
        msv = student_node["msv"] if student_node else None

        # Tạo JWT token
        token = create_access_token({
            "sub": username,
            "role": user_node["role"],
            "msv": msv,
        })

        return {
            "access_token": token,
            "token_type": "bearer",
            "role": user_node["role"],
            "msv": msv,
            "username": username,
        }

    def get_me(self, username: str) -> dict:
        """
        Lấy thông tin user hiện tại.
        
        Args:
            username: Username từ JWT token
            
        Returns:
            dict thông tin user kèm tên sinh viên (nếu có)
        """
        query = """
            MATCH (u:User {username: $username})
            OPTIONAL MATCH (u)-[:IS_STUDENT]->(s:Student)
            RETURN u, s
        """
        result = self.db.run(query, username=username)
        record = result.single()

        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User không tồn tại",
            )

        user_node = record["u"]
        student_node = record["s"]

        return {
            "username": user_node["username"],
            "role": user_node["role"],
            "msv": student_node["msv"] if student_node else None,
            "ho_ten": student_node["ho_ten"] if student_node else None,
        }


def seed_admin(db):
    """
    Tạo tài khoản admin mặc định nếu chưa tồn tại.
    Được gọi khi khởi động app.
    
    Admin mặc định: admin / admin123
    """
    check_query = "MATCH (u:User {username: 'admin'}) RETURN u"
    if db.run(check_query).single():
        print("[INFO] Admin account da ton tai")
        return

    password_hash = hash_password("admin123")
    query = """
        CREATE (u:User {
            username: 'admin',
            password_hash: $password_hash,
            role: 'admin'
        })
        RETURN u
    """
    db.run(query, password_hash=password_hash)
    print("[OK] Da tao tai khoan admin mac dinh (admin / admin123)")
