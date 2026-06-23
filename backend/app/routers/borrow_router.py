from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Book, User, BorrowTransaction, Reservation
from app.schemas import BorrowRequest, ReturnRequest, BorrowTransactionResponse
from app.dependencies import get_current_user

router = APIRouter()

BORROW_PERIOD_DAYS = 14


@router.post("/borrow", response_model=BorrowTransactionResponse, status_code=status.HTTP_201_CREATED)
def borrow_book(
    request: BorrowRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Borrow a book. Students borrow for themselves; librarians/admins can specify user_id."""
    # Determine which user is borrowing
    if request.user_id and current_user.role in ["admin", "librarian"]:
        borrower_id = request.user_id
        borrower = db.query(User).filter(User.id == borrower_id).first()
        if not borrower:
            raise HTTPException(status_code=404, detail="User not found")
    else:
        borrower_id = current_user.id

    # Check if book exists
    book = db.query(Book).filter(Book.isbn == request.isbn).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    # Check availability
    if book.available_copies <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No copies available. You can create a reservation instead.",
        )

    # Check if user already has this book borrowed
    active_borrow = (
        db.query(BorrowTransaction)
        .filter(
            BorrowTransaction.user_id == borrower_id,
            BorrowTransaction.isbn == request.isbn,
            BorrowTransaction.status == "borrowed",
        )
        .first()
    )
    if active_borrow:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already has this book borrowed",
        )

    # Create borrow transaction
    now = datetime.now(timezone.utc)
    transaction = BorrowTransaction(
        user_id=borrower_id,
        isbn=request.isbn,
        borrow_date=now,
        due_date=now + timedelta(days=BORROW_PERIOD_DAYS),
        status="borrowed",
    )

    # Decrement available copies
    book.available_copies -= 1

    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    # Fulfill any pending reservation for this user/book
    pending_reservation = (
        db.query(Reservation)
        .filter(
            Reservation.user_id == borrower_id,
            Reservation.isbn == request.isbn,
            Reservation.status == "pending",
        )
        .first()
    )
    if pending_reservation:
        pending_reservation.status = "fulfilled"
        db.commit()

    return BorrowTransactionResponse(
        transaction_id=transaction.transaction_id,
        user_id=transaction.user_id,
        isbn=transaction.isbn,
        borrow_date=transaction.borrow_date,
        due_date=transaction.due_date,
        return_date=transaction.return_date,
        status=transaction.status,
        book_title=book.title,
        username=current_user.username if borrower_id == current_user.id else None,
    )


@router.post("/return", response_model=BorrowTransactionResponse)
def return_book(
    request: ReturnRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return a borrowed book."""
    transaction = (
        db.query(BorrowTransaction)
        .filter(BorrowTransaction.transaction_id == request.transaction_id)
        .first()
    )
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    # Only the borrower, librarian, or admin can return
    if (
        transaction.user_id != current_user.id
        and current_user.role not in ["admin", "librarian"]
    ):
        raise HTTPException(status_code=403, detail="Not authorized to return this book")

    if transaction.status == "returned":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Book has already been returned",
        )

    # Update transaction
    transaction.return_date = datetime.now(timezone.utc)
    transaction.status = "returned"

    # Increment available copies
    book = db.query(Book).filter(Book.isbn == transaction.isbn).first()
    if book:
        book.available_copies = min(book.total_copies, book.available_copies + 1)

    db.commit()
    db.refresh(transaction)

    return BorrowTransactionResponse(
        transaction_id=transaction.transaction_id,
        user_id=transaction.user_id,
        isbn=transaction.isbn,
        borrow_date=transaction.borrow_date,
        due_date=transaction.due_date,
        return_date=transaction.return_date,
        status=transaction.status,
        book_title=book.title if book else None,
    )


@router.get("/transactions", response_model=list[BorrowTransactionResponse])
def list_transactions(
    user_id: Optional[int] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List borrow transactions. Students see their own; admins/librarians see all."""
    query = db.query(BorrowTransaction)

    # Students can only see their own transactions
    if current_user.role == "student":
        query = query.filter(BorrowTransaction.user_id == current_user.id)
    elif user_id:
        query = query.filter(BorrowTransaction.user_id == user_id)

    if status_filter:
        query = query.filter(BorrowTransaction.status == status_filter)

    transactions = (
        query.order_by(BorrowTransaction.borrow_date.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    result = []
    for t in transactions:
        book = db.query(Book).filter(Book.isbn == t.isbn).first()
        user = db.query(User).filter(User.id == t.user_id).first()
        result.append(
            BorrowTransactionResponse(
                transaction_id=t.transaction_id,
                user_id=t.user_id,
                isbn=t.isbn,
                borrow_date=t.borrow_date,
                due_date=t.due_date,
                return_date=t.return_date,
                status=t.status,
                book_title=book.title if book else None,
                username=user.username if user else None,
            )
        )

    return result


@router.get("/transactions/user/{user_id}", response_model=list[BorrowTransactionResponse])
def get_user_transactions(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific user's transaction history."""
    # Students can only view their own
    if current_user.role == "student" and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")

    transactions = (
        db.query(BorrowTransaction)
        .filter(BorrowTransaction.user_id == user_id)
        .order_by(BorrowTransaction.borrow_date.desc())
        .all()
    )

    result = []
    for t in transactions:
        book = db.query(Book).filter(Book.isbn == t.isbn).first()
        result.append(
            BorrowTransactionResponse(
                transaction_id=t.transaction_id,
                user_id=t.user_id,
                isbn=t.isbn,
                borrow_date=t.borrow_date,
                due_date=t.due_date,
                return_date=t.return_date,
                status=t.status,
                book_title=book.title if book else None,
            )
        )

    return result
