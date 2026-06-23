from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.routers import (
    auth_router,
    books_router,
    borrow_router,
    reservations_router,
    users_router,
    reports_router,
)

# Create all database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Library Management System",
    description="A complete library management system with book catalog, borrowing, reservations, and reporting.",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# CORS middleware - allow frontend to access API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all routers with /api prefix (for frontend)
app.include_router(auth_router.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(books_router.router, prefix="/api/books", tags=["Books"])
app.include_router(borrow_router.router, prefix="/api", tags=["Borrowing"])
app.include_router(reservations_router.router, prefix="/api/reservations", tags=["Reservations"])
app.include_router(users_router.router, prefix="/api/users", tags=["Users"])
app.include_router(reports_router.router, prefix="/api/reports", tags=["Reports"])

# Include all routers without /api prefix as aliases (to match exact REST API examples in requirements PDF)
app.include_router(auth_router.router, prefix="/auth", tags=["Authentication"])
app.include_router(books_router.router, prefix="/books", tags=["Books"])
app.include_router(borrow_router.router, prefix="", tags=["Borrowing"])
app.include_router(reservations_router.router, prefix="/reservations", tags=["Reservations"])
app.include_router(users_router.router, prefix="/users", tags=["Users"])
app.include_router(reports_router.router, prefix="/reports", tags=["Reports"])


@app.get("/api/health", tags=["Health"])
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "Library Management System API"}
