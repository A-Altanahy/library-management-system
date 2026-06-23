from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field


# ──────────────────────────── Auth Schemas ────────────────────────────

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=100)
    password: str = Field(..., min_length=6)
    role: str = Field(default="student", pattern="^(admin|librarian|student)$")


class UserLogin(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None


# ──────────────────────────── User Schemas ────────────────────────────

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    created_at: datetime
    is_active: bool

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    is_active: Optional[bool] = None
    role: Optional[str] = Field(default=None, pattern="^(admin|librarian|student)$")


# ──────────────────────────── Book Schemas ────────────────────────────

class BookCreate(BaseModel):
    isbn: str = Field(..., min_length=1, max_length=13)
    title: str = Field(..., min_length=1, max_length=500)
    author: str = Field(..., min_length=1, max_length=300)
    publisher: Optional[str] = None
    year_of_publication: Optional[int] = None
    image_url: Optional[str] = None
    total_copies: int = Field(default=3, ge=1)


class BookUpdate(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    publisher: Optional[str] = None
    year_of_publication: Optional[int] = None
    image_url: Optional[str] = None
    total_copies: Optional[int] = Field(default=None, ge=1)


class BookResponse(BaseModel):
    isbn: str
    title: str
    author: str
    publisher: Optional[str] = None
    year_of_publication: Optional[int] = None
    image_url: Optional[str] = None
    total_copies: int
    available_copies: int

    class Config:
        from_attributes = True


class BookListResponse(BaseModel):
    books: List[BookResponse]
    total: int
    page: int
    per_page: int
    pages: int


# ──────────────────────── BorrowTransaction Schemas ───────────────────

class BorrowRequest(BaseModel):
    isbn: str
    user_id: Optional[int] = None  # Admin/librarian can specify; students auto-use their own


class ReturnRequest(BaseModel):
    transaction_id: int


class BorrowTransactionResponse(BaseModel):
    transaction_id: int
    user_id: int
    isbn: str
    borrow_date: datetime
    due_date: datetime
    return_date: Optional[datetime] = None
    status: str
    book_title: Optional[str] = None
    username: Optional[str] = None

    class Config:
        from_attributes = True


# ──────────────────────── Reservation Schemas ─────────────────────────

class ReservationCreate(BaseModel):
    isbn: str


class ReservationResponse(BaseModel):
    reservation_id: int
    user_id: int
    isbn: str
    reservation_date: datetime
    status: str
    book_title: Optional[str] = None
    username: Optional[str] = None

    class Config:
        from_attributes = True


# ──────────────────────── Report Schemas ──────────────────────────────

class MostBorrowedBook(BaseModel):
    isbn: str
    title: str
    author: str
    borrow_count: int


class ActiveUser(BaseModel):
    user_id: int
    username: str
    full_name: str
    borrow_count: int


class MonthlyStats(BaseModel):
    month: str
    borrow_count: int
    return_count: int


class MessageResponse(BaseModel):
    message: str
