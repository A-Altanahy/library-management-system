from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models import Book, User
from app.schemas import BookCreate, BookUpdate, BookResponse, BookListResponse
from app.dependencies import get_current_user, require_roles

router = APIRouter()


@router.get("", response_model=BookListResponse)
def list_books(
    search: Optional[str] = Query(None, description="Search by title, author, ISBN, or publisher"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    year_from: Optional[int] = Query(None),
    year_to: Optional[int] = Query(None),
    available_only: bool = Query(False),
    db: Session = Depends(get_db),
):
    """List books with search, filtering, and pagination."""
    query = db.query(Book)

    # Search filter
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                Book.title.ilike(search_term),
                Book.author.ilike(search_term),
                Book.isbn.ilike(search_term),
                Book.publisher.ilike(search_term),
            )
        )

    # Year range filter
    if year_from:
        query = query.filter(Book.year_of_publication >= year_from)
    if year_to:
        query = query.filter(Book.year_of_publication <= year_to)

    # Availability filter
    if available_only:
        query = query.filter(Book.available_copies > 0)

    # Get total count for pagination
    total = query.count()
    pages = (total + per_page - 1) // per_page

    # Apply pagination
    books = query.order_by(Book.title).offset((page - 1) * per_page).limit(per_page).all()

    return BookListResponse(
        books=[BookResponse.model_validate(b) for b in books],
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )


@router.get("/{isbn}", response_model=BookResponse)
def get_book(isbn: str, db: Session = Depends(get_db)):
    """Get a single book by ISBN."""
    book = db.query(Book).filter(Book.isbn == isbn).first()
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Book not found"
        )
    return book


@router.post("", response_model=BookResponse, status_code=status.HTTP_201_CREATED)
def create_book(
    book_data: BookCreate,
    current_user: User = Depends(require_roles(["admin", "librarian"])),
    db: Session = Depends(get_db),
):
    """Add a new book to the catalog. Requires admin or librarian role."""
    existing = db.query(Book).filter(Book.isbn == book_data.isbn).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A book with this ISBN already exists",
        )

    new_book = Book(
        isbn=book_data.isbn,
        title=book_data.title,
        author=book_data.author,
        publisher=book_data.publisher,
        year_of_publication=book_data.year_of_publication,
        image_url=book_data.image_url,
        total_copies=book_data.total_copies,
        available_copies=book_data.total_copies,
    )
    db.add(new_book)
    db.commit()
    db.refresh(new_book)
    return new_book


@router.put("/{isbn}", response_model=BookResponse)
def update_book(
    isbn: str,
    book_data: BookUpdate,
    current_user: User = Depends(require_roles(["admin", "librarian"])),
    db: Session = Depends(get_db),
):
    """Update book information. Requires admin or librarian role."""
    book = db.query(Book).filter(Book.isbn == isbn).first()
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Book not found"
        )

    update_data = book_data.model_dump(exclude_unset=True)

    # If total_copies changed, adjust available_copies proportionally
    if "total_copies" in update_data:
        diff = update_data["total_copies"] - book.total_copies
        book.available_copies = max(0, book.available_copies + diff)

    for key, value in update_data.items():
        setattr(book, key, value)

    db.commit()
    db.refresh(book)
    return book


@router.delete("/{isbn}")
def delete_book(
    isbn: str,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    """Delete a book from the catalog. Requires admin role."""
    book = db.query(Book).filter(Book.isbn == isbn).first()
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Book not found"
        )

    db.delete(book)
    db.commit()
    return {"message": f"Book '{book.title}' deleted successfully"}
