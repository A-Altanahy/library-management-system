from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Book, User, Reservation
from app.schemas import ReservationCreate, ReservationResponse
from app.dependencies import get_current_user, require_roles

router = APIRouter()


@router.post("", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
def create_reservation(
    request: ReservationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a reservation for an unavailable book."""
    # Check if book exists
    book = db.query(Book).filter(Book.isbn == request.isbn).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    # Check if book is actually unavailable (reservation makes sense)
    if book.available_copies > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Book is currently available. You can borrow it directly.",
        )

    # Prevent duplicate pending reservations
    existing = (
        db.query(Reservation)
        .filter(
            Reservation.user_id == current_user.id,
            Reservation.isbn == request.isbn,
            Reservation.status == "pending",
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have a pending reservation for this book",
        )

    reservation = Reservation(
        user_id=current_user.id,
        isbn=request.isbn,
        status="pending",
    )
    db.add(reservation)
    db.commit()
    db.refresh(reservation)

    return ReservationResponse(
        reservation_id=reservation.reservation_id,
        user_id=reservation.user_id,
        isbn=reservation.isbn,
        reservation_date=reservation.reservation_date,
        status=reservation.status,
        book_title=book.title,
        username=current_user.username,
    )


@router.get("", response_model=list[ReservationResponse])
def list_reservations(
    status_filter: Optional[str] = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List reservations. Students see their own; admins/librarians see all."""
    query = db.query(Reservation)

    if current_user.role == "student":
        query = query.filter(Reservation.user_id == current_user.id)

    if status_filter:
        query = query.filter(Reservation.status == status_filter)

    reservations = (
        query.order_by(Reservation.reservation_date.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    result = []
    for r in reservations:
        book = db.query(Book).filter(Book.isbn == r.isbn).first()
        user = db.query(User).filter(User.id == r.user_id).first()
        result.append(
            ReservationResponse(
                reservation_id=r.reservation_id,
                user_id=r.user_id,
                isbn=r.isbn,
                reservation_date=r.reservation_date,
                status=r.status,
                book_title=book.title if book else None,
                username=user.username if user else None,
            )
        )

    return result


@router.get("/user/{user_id}", response_model=list[ReservationResponse])
def get_user_reservations(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific user's reservations."""
    if current_user.role == "student" and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")

    reservations = (
        db.query(Reservation)
        .filter(Reservation.user_id == user_id)
        .order_by(Reservation.reservation_date.desc())
        .all()
    )

    result = []
    for r in reservations:
        book = db.query(Book).filter(Book.isbn == r.isbn).first()
        result.append(
            ReservationResponse(
                reservation_id=r.reservation_id,
                user_id=r.user_id,
                isbn=r.isbn,
                reservation_date=r.reservation_date,
                status=r.status,
                book_title=book.title if book else None,
            )
        )

    return result


@router.put("/{reservation_id}/cancel", response_model=ReservationResponse)
def cancel_reservation(
    reservation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cancel a pending reservation."""
    reservation = (
        db.query(Reservation)
        .filter(Reservation.reservation_id == reservation_id)
        .first()
    )
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    # Only the owner, librarian, or admin can cancel
    if (
        reservation.user_id != current_user.id
        and current_user.role not in ["admin", "librarian"]
    ):
        raise HTTPException(status_code=403, detail="Not authorized to cancel this reservation")

    if reservation.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel a reservation with status '{reservation.status}'",
        )

    reservation.status = "cancelled"
    db.commit()
    db.refresh(reservation)

    book = db.query(Book).filter(Book.isbn == reservation.isbn).first()

    return ReservationResponse(
        reservation_id=reservation.reservation_id,
        user_id=reservation.user_id,
        isbn=reservation.isbn,
        reservation_date=reservation.reservation_date,
        status=reservation.status,
        book_title=book.title if book else None,
    )
