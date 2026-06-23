# 📚 Library Management System

A complete web-based Library Management System that allows librarians and students to manage books, borrowing transactions, reservations, and user accounts.

## 🛠️ Technology Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Python 3.11, FastAPI, SQLAlchemy |
| **Database** | PostgreSQL 15 |
| **Authentication** | JWT + bcrypt password hashing |
| **Frontend** | Vanilla HTML/CSS/JavaScript |
| **Containerization** | Docker + docker-compose |
| **Dataset** | Kaggle BX-Books Dataset |

## 🏗️ Architecture

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Frontend       │     │   Backend        │     │   Database       │
│   (Nginx:80)     │────▶│   (FastAPI:8000) │────▶│   (PostgreSQL)   │
│                  │     │                  │     │                  │
│ - HTML/CSS/JS    │     │ - REST API       │     │ - Books          │
│ - SPA            │     │ - JWT Auth       │     │ - Users          │
│ - Responsive     │     │ - RBAC           │     │ - Transactions   │
│                  │     │                  │     │ - Reservations   │
└──────────────────┘     └──────────────────┘     └──────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)

### Run the Application

```bash
# Clone the repository
git clone <repository-url>
cd library-management-system

# Start all services
docker-compose up --build -d

# Seed the database with sample data
docker-compose exec backend python data/seed.py

# Open in browser
open http://localhost
```

### Default Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Librarian | `librarian` | `librarian123` |
| Student | `student1` | `student123` |

## 📋 Features

### User Management
- ✅ User registration with role selection
- ✅ Secure login/logout with JWT authentication
- ✅ Password hashing with bcrypt
- ✅ Role-based access control (Admin, Librarian, Student)

### Book Catalog
- ✅ Browse books with search and filtering
- ✅ Search by title, author, ISBN, or publisher
- ✅ Filter by year range and availability
- ✅ Add, edit, and delete books (admin/librarian)
- ✅ Paginated book grid with cover display

### Borrowing & Returns
- ✅ Borrow available books
- ✅ Return borrowed books
- ✅ 14-day borrowing period with due date tracking
- ✅ View complete transaction history
- ✅ Overdue detection

### Reservations
- ✅ Reserve unavailable books
- ✅ Duplicate reservation prevention
- ✅ Cancel pending reservations
- ✅ Automatic fulfillment on borrow

### Reports & Analytics
- ✅ Most borrowed books (ranked)
- ✅ Most active users
- ✅ Currently borrowed books
- ✅ Overdue books tracking
- ✅ Monthly borrowing statistics with bar chart

## 🔌 REST API

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login (returns JWT) |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user info |

### Books
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/books` | List/search books |
| GET | `/api/books/{isbn}` | Get book details |
| POST | `/api/books` | Add book (staff) |
| PUT | `/api/books/{isbn}` | Update book (staff) |
| DELETE | `/api/books/{isbn}` | Delete book (admin) |

### Transactions
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/borrow` | Borrow a book |
| POST | `/api/return` | Return a book |
| GET | `/api/transactions` | Transaction history |

### Reservations
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/reservations` | Create reservation |
| GET | `/api/reservations` | List reservations |
| PUT | `/api/reservations/{id}/cancel` | Cancel reservation |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/most-borrowed` | Most borrowed books |
| GET | `/api/reports/active-users` | Active users |
| GET | `/api/reports/borrowed-books` | Currently borrowed |
| GET | `/api/reports/overdue` | Overdue books |
| GET | `/api/reports/monthly-stats` | Monthly statistics |

### API Documentation
Swagger UI: http://localhost:8000/api/docs  
ReDoc: http://localhost:8000/api/redoc

## 🐳 Docker

### Services
- **frontend**: Nginx (port 80) — Serves static files, proxies API
- **backend**: FastAPI + Uvicorn (port 8000)
- **db**: PostgreSQL 15 (port 5432)

### Commands
```bash
# Start
docker-compose up --build -d

# Stop
docker-compose down

# View logs
docker-compose logs -f

# Seed database
docker-compose exec backend python data/seed.py

# Access database
docker-compose exec db psql -U library_user -d library_db
```

## 📂 Project Structure

```
├── docker-compose.yml
├── .env
├── .gitignore
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py            # FastAPI entry point
│   │   ├── config.py          # Settings
│   │   ├── database.py        # SQLAlchemy setup
│   │   ├── models.py          # ORM models
│   │   ├── schemas.py         # Pydantic schemas
│   │   ├── auth.py            # JWT + bcrypt
│   │   ├── dependencies.py    # Auth dependencies
│   │   └── routers/
│   │       ├── auth_router.py
│   │       ├── books_router.py
│   │       ├── borrow_router.py
│   │       ├── reservations_router.py
│   │       ├── users_router.py
│   │       └── reports_router.py
│   └── data/
│       └── seed.py            # Database seeder
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── api.js
│       ├── app.js
│       ├── auth.js
│       ├── books.js
│       ├── borrow.js
│       ├── reservations.js
│       └── reports.js
└── db/
    └── init.sql
```

## 📊 Database Schema

### Tables
- **users** — User accounts with roles
- **books** — Book catalog (ISBN, title, author, publisher, year)
- **borrow_transactions** — Borrowing/return records
- **reservations** — Book reservation records

## 📝 License

This project was developed for WEX 328 – Work Experience course.
