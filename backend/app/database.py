import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

from app.config import settings

# Support SQLite check_same_thread configuration and absolute path resolution
if settings.DATABASE_URL.startswith("sqlite"):
    # Resolve relative sqlite database file to project root
    db_file = settings.DATABASE_URL.split("///")[-1]
    if not os.path.isabs(db_file) and not db_file.startswith(":memory:"):
        # app/database.py is inside backend/app/, so parent of parent of parent is project root
        project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        db_path = os.path.join(project_root, db_file)
        sqlite_url = f"sqlite:///{db_path}"
    else:
        sqlite_url = settings.DATABASE_URL
    engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
else:
    engine = create_engine(settings.DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Dependency that provides a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
