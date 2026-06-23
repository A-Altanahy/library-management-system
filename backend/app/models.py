from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Boolean,
    ForeignKey,
    Text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class User(Base):
    """User account model with role-based access."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False, index=True)
    full_name = Column(String(100), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="student")  # admin, librarian, student
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    is_active = Column(Boolean, default=True)

    # Relationships
    borrow_transactions = relationship("BorrowTransaction", back_populates="user")
    reservations = relationship("Reservation", back_populates="user")


class Book(Base):
    """Book catalog model based on the BX-Books dataset."""

    __tablename__ = "books"

    isbn = Column(String(13), primary_key=True, index=True)
    title = Column(String(500), nullable=False, index=True)
    author = Column(String(300), nullable=False, index=True)
    publisher = Column(String(300), nullable=True)
    year_of_publication = Column(Integer, nullable=True)
    image_url = Column(Text, nullable=True)
    total_copies = Column(Integer, nullable=False, default=3)
    available_copies = Column(Integer, nullable=False, default=3)

    # Relationships
    borrow_transactions = relationship("BorrowTransaction", back_populates="book")
    reservations = relationship("Reservation", back_populates="book")


class BorrowTransaction(Base):
    """Tracks book borrowing and return transactions."""

    __tablename__ = "borrow_transactions"

    transaction_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    isbn = Column(String(13), ForeignKey("books.isbn"), nullable=False)
    borrow_date = Column(DateTime(timezone=True), server_default=func.now())
    due_date = Column(DateTime(timezone=True), nullable=False)
    return_date = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(20), nullable=False, default="borrowed")  # borrowed, returned, overdue

    # Relationships
    user = relationship("User", back_populates="borrow_transactions")
    book = relationship("Book", back_populates="borrow_transactions")


class Reservation(Base):
    """Tracks book reservations when copies are unavailable."""

    __tablename__ = "reservations"

    reservation_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    isbn = Column(String(13), ForeignKey("books.isbn"), nullable=False)
    reservation_date = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String(20), nullable=False, default="pending")  # pending, fulfilled, cancelled

    # Relationships
    user = relationship("User", back_populates="reservations")
    book = relationship("Book", back_populates="reservations")
