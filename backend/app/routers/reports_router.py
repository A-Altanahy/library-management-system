from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract, case

from app.database import get_db
from app.models import Book, User, BorrowTransaction, Reservation
from app.schemas import MostBorrowedBook, ActiveUser, MonthlyStats, BorrowTransactionResponse
from app.dependencies import require_roles

router = APIRouter()


@router.get("", response_model=dict)
def get_reports_summary(
    current_user: User = Depends(require_roles(["admin", "librarian"])),
    db: Session = Depends(get_db),
):
    """Get a summary of all reports/system statistics."""
    total_books = db.query(Book).count()
    total_users = db.query(User).count()
    borrowed_books = db.query(BorrowTransaction).filter(BorrowTransaction.status == "borrowed").count()
    overdue_books = db.query(BorrowTransaction).filter(BorrowTransaction.status == "overdue").count()
    pending_reservations = db.query(Reservation).filter(Reservation.status == "pending").count()

    return {
        "total_books": total_books,
        "total_users": total_users,
        "borrowed_books": borrowed_books,
        "overdue_books": overdue_books,
        "pending_reservations": pending_reservations
    }


@router.get("/most-borrowed", response_model=list[MostBorrowedBook])
def most_borrowed_books(
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(require_roles(["admin", "librarian"])),
    db: Session = Depends(get_db),
):
    """Get the most frequently borrowed books."""
    results = (
        db.query(
            BorrowTransaction.isbn,
            Book.title,
            Book.author,
            func.count(BorrowTransaction.transaction_id).label("borrow_count"),
        )
        .join(Book, BorrowTransaction.isbn == Book.isbn)
        .group_by(BorrowTransaction.isbn, Book.title, Book.author)
        .order_by(func.count(BorrowTransaction.transaction_id).desc())
        .limit(limit)
        .all()
    )

    return [
        MostBorrowedBook(
            isbn=r.isbn,
            title=r.title,
            author=r.author,
            borrow_count=r.borrow_count,
        )
        for r in results
    ]


@router.get("/active-users", response_model=list[ActiveUser])
def active_users(
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(require_roles(["admin", "librarian"])),
    db: Session = Depends(get_db),
):
    """Get the most active users by borrow count."""
    results = (
        db.query(
            BorrowTransaction.user_id,
            User.username,
            User.full_name,
            func.count(BorrowTransaction.transaction_id).label("borrow_count"),
        )
        .join(User, BorrowTransaction.user_id == User.id)
        .group_by(BorrowTransaction.user_id, User.username, User.full_name)
        .order_by(func.count(BorrowTransaction.transaction_id).desc())
        .limit(limit)
        .all()
    )

    return [
        ActiveUser(
            user_id=r.user_id,
            username=r.username,
            full_name=r.full_name,
            borrow_count=r.borrow_count,
        )
        for r in results
    ]


@router.get("/borrowed-books", response_model=list[BorrowTransactionResponse])
def currently_borrowed(
    current_user: User = Depends(require_roles(["admin", "librarian"])),
    db: Session = Depends(get_db),
):
    """Get all currently borrowed books."""
    transactions = (
        db.query(BorrowTransaction)
        .filter(BorrowTransaction.status == "borrowed")
        .order_by(BorrowTransaction.due_date.asc())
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


@router.get("/overdue", response_model=list[BorrowTransactionResponse])
def overdue_books(
    current_user: User = Depends(require_roles(["admin", "librarian"])),
    db: Session = Depends(get_db),
):
    """Get all overdue books (borrowed and past due date)."""
    now = datetime.now(timezone.utc)

    transactions = (
        db.query(BorrowTransaction)
        .filter(
            BorrowTransaction.status == "borrowed",
            BorrowTransaction.due_date < now,
        )
        .order_by(BorrowTransaction.due_date.asc())
        .all()
    )

    # Update status to overdue
    for t in transactions:
        t.status = "overdue"
    db.commit()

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


@router.get("/monthly-stats", response_model=list[MonthlyStats])
def monthly_statistics(
    year: int = Query(default=None),
    current_user: User = Depends(require_roles(["admin", "librarian"])),
    db: Session = Depends(get_db),
):
    """Get monthly borrowing and return statistics."""
    if year is None:
        year = datetime.now().year

    # Borrow counts by month
    borrow_stats = (
        db.query(
            extract("month", BorrowTransaction.borrow_date).label("month"),
            func.count(BorrowTransaction.transaction_id).label("count"),
        )
        .filter(extract("year", BorrowTransaction.borrow_date) == year)
        .group_by(extract("month", BorrowTransaction.borrow_date))
        .all()
    )

    # Return counts by month
    return_stats = (
        db.query(
            extract("month", BorrowTransaction.return_date).label("month"),
            func.count(BorrowTransaction.transaction_id).label("count"),
        )
        .filter(
            BorrowTransaction.return_date.isnot(None),
            extract("year", BorrowTransaction.return_date) == year,
        )
        .group_by(extract("month", BorrowTransaction.return_date))
        .all()
    )

    borrow_map = {int(b.month): b.count for b in borrow_stats}
    return_map = {int(r.month): r.count for r in return_stats}

    months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
    ]

    result = []
    for i in range(12):
        month_num = i + 1
        result.append(
            MonthlyStats(
                month=months[i],
                borrow_count=borrow_map.get(month_num, 0),
                return_count=return_map.get(month_num, 0),
            )
        )

    return result
