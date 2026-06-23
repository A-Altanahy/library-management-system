-- Library Management System - Initial Database Schema
-- This file is used as a fallback for direct PostgreSQL initialization

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'student',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS books (
    isbn VARCHAR(13) PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    author VARCHAR(300) NOT NULL,
    publisher VARCHAR(300),
    year_of_publication INTEGER,
    image_url TEXT,
    total_copies INTEGER NOT NULL DEFAULT 3,
    available_copies INTEGER NOT NULL DEFAULT 3
);

CREATE TABLE IF NOT EXISTS borrow_transactions (
    transaction_id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    isbn VARCHAR(13) NOT NULL REFERENCES books(isbn),
    borrow_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    due_date TIMESTAMP WITH TIME ZONE NOT NULL,
    return_date TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) NOT NULL DEFAULT 'borrowed'
);

CREATE TABLE IF NOT EXISTS reservations (
    reservation_id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    isbn VARCHAR(13) NOT NULL REFERENCES books(isbn),
    reservation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_books_author ON books(author);
CREATE INDEX IF NOT EXISTS idx_borrow_user_id ON borrow_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_borrow_isbn ON borrow_transactions(isbn);
CREATE INDEX IF NOT EXISTS idx_borrow_status ON borrow_transactions(status);
CREATE INDEX IF NOT EXISTS idx_reservations_user_id ON reservations(user_id);
CREATE INDEX IF NOT EXISTS idx_reservations_isbn ON reservations(isbn);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);
