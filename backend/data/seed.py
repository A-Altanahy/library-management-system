"""
Dataset seeding script for the Library Management System.
Generates a representative book catalog based on the BX-Books dataset schema,
and creates default user accounts.
"""

import csv
import os
import sys

# Add parent directory to path so we can import app modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, engine, Base
from app.models import Book, User
from app.auth import get_password_hash


def clean_and_seed_books(db):
    """Seed the database with book data from CSV or generated data."""
    csv_path = os.path.join(os.path.dirname(__file__), "BX-Books.csv")

    if os.path.exists(csv_path):
        print("📚 Found BX-Books.csv, importing dataset...")
        count = 0
        skipped = 0

        with open(csv_path, "r", encoding="latin-1") as f:
            reader = csv.DictReader(f, delimiter=";")
            for row in reader:
                try:
                    isbn = row.get("ISBN", "").strip().strip('"')
                    title = row.get("Book-Title", "").strip().strip('"')
                    author = row.get("Book-Author", "").strip().strip('"')
                    publisher = row.get("Publisher", "").strip().strip('"')
                    year_str = row.get("Year-Of-Publication", "0").strip().strip('"')
                    image_url = row.get("Image-URL-M", "").strip().strip('"')

                    # Clean year
                    try:
                        year = int(year_str)
                        if year < 1000 or year > 2030:
                            year = None
                    except (ValueError, TypeError):
                        year = None

                    # Skip entries with missing essential data
                    if not isbn or not title or len(isbn) > 13:
                        skipped += 1
                        continue

                    # Truncate long fields
                    title = title[:500]
                    author = author[:300] if author else "Unknown"
                    publisher = publisher[:300] if publisher else None

                    # Check for duplicate ISBN
                    existing = db.query(Book).filter(Book.isbn == isbn).first()
                    if existing:
                        skipped += 1
                        continue

                    book = Book(
                        isbn=isbn,
                        title=title,
                        author=author,
                        publisher=publisher,
                        year_of_publication=year,
                        image_url=image_url if image_url else None,
                        total_copies=3,
                        available_copies=3,
                    )
                    db.add(book)
                    count += 1

                    # Commit in batches of 500
                    if count % 500 == 0:
                        db.commit()
                        print(f"  Imported {count} books...")

                except Exception as e:
                    skipped += 1
                    continue

        db.commit()
        print(f"✅ Imported {count} books ({skipped} skipped)")

    else:
        print("📚 No CSV found. Generating sample book catalog...")
        sample_books = generate_sample_books()
        for book_data in sample_books:
            existing = db.query(Book).filter(Book.isbn == book_data["isbn"]).first()
            if not existing:
                book = Book(**book_data)
                db.add(book)
        db.commit()
        print(f"✅ Generated {len(sample_books)} sample books")


def generate_sample_books():
    """Generate a diverse sample book catalog."""
    books = [
        {"isbn": "0195153448", "title": "Classical Mythology", "author": "Mark P. O. Morford", "publisher": "Oxford University Press", "year_of_publication": 2002, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0002005018", "title": "Clara Callan", "author": "Richard Bruce Wright", "publisher": "HarperFlamingo Canada", "year_of_publication": 2001, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0060973129", "title": "Decision in Normandy", "author": "Carlo D'Este", "publisher": "HarperPerennial", "year_of_publication": 1991, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0374157065", "title": "Flu: The Story of the Great Influenza Pandemic", "author": "Gina Bari Kolata", "publisher": "Farrar Straus Giroux", "year_of_publication": 1999, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0393045218", "title": "The Mummies of Urumchi", "author": "E. J. W. Barber", "publisher": "W. W. Norton & Company", "year_of_publication": 1999, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0399135782", "title": "The Kitchen God's Wife", "author": "Amy Tan", "publisher": "Putnam Pub Group", "year_of_publication": 1991, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0425176428", "title": "What If?: The World's Foremost Military Historians Imagine What Might Have Been", "author": "Robert Cowley", "publisher": "Berkley Publishing Group", "year_of_publication": 2000, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0671870432", "title": "PLEADING GUILTY", "author": "Scott Turow", "publisher": "Audioworks", "year_of_publication": 1993, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0679425608", "title": "Under the Black Flag: The Romance and the Reality of Life Among the Pirates", "author": "David Cordingly", "publisher": "Random House", "year_of_publication": 1996, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "074aborr32", "title": "Where You'll Find Me: And Other Stories", "author": "Ann Beattie", "publisher": "Scribner", "year_of_publication": 2002, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0140286527", "title": "Cold Mountain", "author": "Charles Frazier", "publisher": "Penguin Books", "year_of_publication": 1998, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0151002177", "title": "Crow Lake", "author": "Mary Lawson", "publisher": "Dial Press", "year_of_publication": 2002, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0060928336", "title": "To Kill a Mockingbird", "author": "Harper Lee", "publisher": "HarperCollins", "year_of_publication": 1960, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0451524935", "title": "1984", "author": "George Orwell", "publisher": "Signet Classic", "year_of_publication": 1949, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0743273567", "title": "The Great Gatsby", "author": "F. Scott Fitzgerald", "publisher": "Scribner", "year_of_publication": 1925, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0061120081", "title": "To Kill a Mockingbird (Reprint)", "author": "Harper Lee", "publisher": "Harper Perennial Modern Classics", "year_of_publication": 2006, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0316769487", "title": "The Catcher in the Rye", "author": "J.D. Salinger", "publisher": "Little, Brown and Company", "year_of_publication": 1951, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0446310786", "title": "To Kill a Mockingbird (Mass Market)", "author": "Harper Lee", "publisher": "Grand Central Publishing", "year_of_publication": 1988, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0140283331", "title": "Lord of the Flies", "author": "William Golding", "publisher": "Penguin Books", "year_of_publication": 1954, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0679783261", "title": "Pride and Prejudice", "author": "Jane Austen", "publisher": "Modern Library", "year_of_publication": 1813, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0064471047", "title": "Charlotte's Web", "author": "E.B. White", "publisher": "HarperCollins", "year_of_publication": 1952, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0142437239", "title": "Moby-Dick", "author": "Herman Melville", "publisher": "Penguin Classics", "year_of_publication": 1851, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0439554934", "title": "Harry Potter and the Philosopher's Stone", "author": "J.K. Rowling", "publisher": "Scholastic", "year_of_publication": 1997, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0439064864", "title": "Harry Potter and the Chamber of Secrets", "author": "J.K. Rowling", "publisher": "Scholastic", "year_of_publication": 1998, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0439136369", "title": "Harry Potter and the Prisoner of Azkaban", "author": "J.K. Rowling", "publisher": "Scholastic", "year_of_publication": 1999, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0553296981", "title": "Brave New World", "author": "Aldous Huxley", "publisher": "Harper Perennial", "year_of_publication": 1932, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0141439518", "title": "Great Expectations", "author": "Charles Dickens", "publisher": "Penguin Classics", "year_of_publication": 1861, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0547928227", "title": "The Hobbit", "author": "J.R.R. Tolkien", "publisher": "Mariner Books", "year_of_publication": 1937, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0544003411", "title": "The Lord of the Rings", "author": "J.R.R. Tolkien", "publisher": "Mariner Books", "year_of_publication": 1954, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0062315005", "title": "The Alchemist", "author": "Paulo Coelho", "publisher": "HarperOne", "year_of_publication": 1988, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0156012197", "title": "The Little Prince", "author": "Antoine de Saint-Exupery", "publisher": "Mariner Books", "year_of_publication": 1943, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0060850524", "title": "Brave New World (Reprint)", "author": "Aldous Huxley", "publisher": "Harper Perennial", "year_of_publication": 2006, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0486284735", "title": "Adventures of Huckleberry Finn", "author": "Mark Twain", "publisher": "Dover Publications", "year_of_publication": 1884, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0140449264", "title": "Crime and Punishment", "author": "Fyodor Dostoevsky", "publisher": "Penguin Classics", "year_of_publication": 1866, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0061122416", "title": "The Kite Runner", "author": "Khaled Hosseini", "publisher": "Riverhead Books", "year_of_publication": 2003, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0307277674", "title": "The Da Vinci Code", "author": "Dan Brown", "publisher": "Anchor", "year_of_publication": 2003, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0345391802", "title": "The Hitchhiker's Guide to the Galaxy", "author": "Douglas Adams", "publisher": "Del Rey", "year_of_publication": 1979, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0060935464", "title": "Don Quixote", "author": "Miguel de Cervantes", "publisher": "Ecco", "year_of_publication": 1605, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0316015849", "title": "Twilight", "author": "Stephenie Meyer", "publisher": "Little, Brown Books for Young Readers", "year_of_publication": 2005, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0439023483", "title": "The Hunger Games", "author": "Suzanne Collins", "publisher": "Scholastic Press", "year_of_publication": 2008, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0439023491", "title": "Catching Fire", "author": "Suzanne Collins", "publisher": "Scholastic Press", "year_of_publication": 2009, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0385333481", "title": "The Stranger", "author": "Albert Camus", "publisher": "Vintage", "year_of_publication": 1942, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0060764899", "title": "The Secret Life of Bees", "author": "Sue Monk Kidd", "publisher": "Penguin Books", "year_of_publication": 2003, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0812550706", "title": "Ender's Game", "author": "Orson Scott Card", "publisher": "Tor Science Fiction", "year_of_publication": 1985, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0618346252", "title": "The Two Towers", "author": "J.R.R. Tolkien", "publisher": "Mariner Books", "year_of_publication": 1954, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0618574948", "title": "The Return of the King", "author": "J.R.R. Tolkien", "publisher": "Mariner Books", "year_of_publication": 1955, "image_url": None, "total_copies": 3, "available_copies": 3},
        {"isbn": "0060256656", "title": "Where the Wild Things Are", "author": "Maurice Sendak", "publisher": "HarperCollins", "year_of_publication": 1963, "image_url": None, "total_copies": 4, "available_copies": 4},
        {"isbn": "0439139600", "title": "Harry Potter and the Goblet of Fire", "author": "J.K. Rowling", "publisher": "Scholastic", "year_of_publication": 2000, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0439358078", "title": "Harry Potter and the Order of the Phoenix", "author": "J.K. Rowling", "publisher": "Scholastic", "year_of_publication": 2003, "image_url": None, "total_copies": 5, "available_copies": 5},
        {"isbn": "0439785960", "title": "Harry Potter and the Half-Blood Prince", "author": "J.K. Rowling", "publisher": "Scholastic", "year_of_publication": 2005, "image_url": None, "total_copies": 5, "available_copies": 5},
    ]
    return books


def seed_users(db):
    """Create default user accounts."""
    default_users = [
        {
            "username": "admin",
            "email": "admin@library.com",
            "full_name": "System Administrator",
            "password": "admin123",
            "role": "admin",
        },
        {
            "username": "librarian",
            "email": "librarian@library.com",
            "full_name": "Head Librarian",
            "password": "librarian123",
            "role": "librarian",
        },
        {
            "username": "student1",
            "email": "student1@university.edu",
            "full_name": "Alice Johnson",
            "password": "student123",
            "role": "student",
        },
        {
            "username": "student2",
            "email": "student2@university.edu",
            "full_name": "Bob Smith",
            "password": "student123",
            "role": "student",
        },
        {
            "username": "student3",
            "email": "student3@university.edu",
            "full_name": "Charlie Brown",
            "password": "student123",
            "role": "student",
        },
    ]

    for user_data in default_users:
        existing = db.query(User).filter(User.username == user_data["username"]).first()
        if not existing:
            user = User(
                username=user_data["username"],
                email=user_data["email"],
                full_name=user_data["full_name"],
                password_hash=get_password_hash(user_data["password"]),
                role=user_data["role"],
            )
            db.add(user)
            print(f"  Created user: {user_data['username']} ({user_data['role']})")

    db.commit()


def main():
    """Main seeding function."""
    print("=" * 60)
    print("🏛️  Library Management System - Database Seeder")
    print("=" * 60)

    # Create all tables
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created")

    db = SessionLocal()
    try:
        # Seed users
        print("\n👤 Seeding users...")
        seed_users(db)

        # Seed books
        print("\n📚 Seeding books...")
        clean_and_seed_books(db)

        # Print summary
        user_count = db.query(User).count()
        book_count = db.query(Book).count()
        print(f"\n{'=' * 60}")
        print(f"📊 Database Summary:")
        print(f"   Users: {user_count}")
        print(f"   Books: {book_count}")
        print(f"{'=' * 60}")
        print("✅ Seeding complete!")

        print("\n📋 Default Credentials:")
        print("   Admin:     admin / admin123")
        print("   Librarian: librarian / librarian123")
        print("   Student:   student1 / student123")

    finally:
        db.close()


if __name__ == "__main__":
    main()
