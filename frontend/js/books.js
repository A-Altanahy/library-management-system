/**
 * Books Module — Book catalog, CRUD, search, and filtering
 */
const Books = {
    currentPage: 1,
    perPage: 12,
    searchQuery: '',
    totalPages: 1,

    /**
     * Render the books catalog page
     */
    async render() {
        const content = document.getElementById('content-body');
        content.innerHTML = `
            <div class="filter-bar">
                <div class="search-bar" style="flex: 1; max-width: 400px;">
                    <span class="search-icon">🔍</span>
                    <input type="text" id="book-search" class="form-input" placeholder="Search by title, author, ISBN..." value="${this.searchQuery}">
                </div>
                <select id="book-year-filter" class="form-select" style="max-width: 150px;">
                    <option value="">All Years</option>
                    <option value="2000">2000+</option>
                    <option value="1990">1990+</option>
                    <option value="1980">1980+</option>
                    <option value="1900">1900+</option>
                </select>
                <label style="display: flex; align-items: center; gap: 0.5rem; color: var(--text-secondary); font-size: 0.875rem; cursor: pointer;">
                    <input type="checkbox" id="book-available-filter">
                    Available Only
                </label>
                ${Auth.isStaff() ? '<button class="btn btn-primary" id="btn-add-book">➕ Add Book</button>' : ''}
            </div>
            <div id="books-grid" class="books-grid">
                <div class="loading-overlay"><div class="spinner"></div><p>Loading books...</p></div>
            </div>
            <div id="books-pagination" class="pagination"></div>
        `;

        // Search debounce
        let searchTimeout;
        document.getElementById('book-search').addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                this.searchQuery = e.target.value;
                this.currentPage = 1;
                this.loadBooks();
            }, 300);
        });

        // Year filter
        document.getElementById('book-year-filter').addEventListener('change', () => {
            this.currentPage = 1;
            this.loadBooks();
        });

        // Available only filter
        document.getElementById('book-available-filter').addEventListener('change', () => {
            this.currentPage = 1;
            this.loadBooks();
        });

        // Add book button
        if (Auth.isStaff()) {
            document.getElementById('btn-add-book').addEventListener('click', () => this.showAddBookModal());
        }

        await this.loadBooks();
    },

    /**
     * Load books from API with current filters
     */
    async loadBooks() {
        const grid = document.getElementById('books-grid');
        const yearFilter = document.getElementById('book-year-filter').value;
        const availableOnly = document.getElementById('book-available-filter').checked;

        let url = `/books?page=${this.currentPage}&per_page=${this.perPage}`;
        if (this.searchQuery) url += `&search=${encodeURIComponent(this.searchQuery)}`;
        if (yearFilter) url += `&year_from=${yearFilter}`;
        if (availableOnly) url += `&available_only=true`;

        try {
            const data = await API.get(url, false);
            this.totalPages = data.pages;

            if (data.books.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state" style="grid-column: 1 / -1;">
                        <div class="empty-icon">📚</div>
                        <h3>No books found</h3>
                        <p>Try adjusting your search or filters</p>
                    </div>
                `;
            } else {
                grid.innerHTML = data.books.map(book => this.renderBookCard(book)).join('');

                // Add click handlers
                grid.querySelectorAll('.book-card').forEach(card => {
                    card.addEventListener('click', () => {
                        this.showBookDetail(card.dataset.isbn);
                    });
                });
            }

            this.renderPagination();
        } catch (err) {
            grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><div class="empty-icon">⚠️</div><h3>Failed to load books</h3><p>${err.message}</p></div>`;
        }
    },

    /**
     * Render a single book card
     */
    renderBookCard(book) {
        const availClass = book.available_copies > 0 ? 'available' : 'unavailable';
        const availText = book.available_copies > 0
            ? `${book.available_copies}/${book.total_copies} available`
            : 'Unavailable';

        return `
            <div class="book-card" data-isbn="${book.isbn}">
                <div class="book-cover">
                    ${book.image_url
                        ? `<img src="${book.image_url}" alt="${book.title}" onerror="this.parentElement.innerHTML='📖'">`
                        : '📖'}
                </div>
                <div class="book-title">${this.escapeHtml(book.title)}</div>
                <div class="book-author">${this.escapeHtml(book.author)}</div>
                <div class="book-meta">
                    <span class="book-year">${book.year_of_publication || 'N/A'}</span>
                    <span class="book-availability ${availClass}">${availText}</span>
                </div>
            </div>
        `;
    },

    /**
     * Render pagination controls
     */
    renderPagination() {
        const container = document.getElementById('books-pagination');
        if (this.totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        let html = `<button ${this.currentPage <= 1 ? 'disabled' : ''} onclick="Books.goToPage(${this.currentPage - 1})">‹</button>`;

        for (let i = 1; i <= this.totalPages; i++) {
            if (i === 1 || i === this.totalPages || Math.abs(i - this.currentPage) <= 2) {
                html += `<button class="${i === this.currentPage ? 'active' : ''}" onclick="Books.goToPage(${i})">${i}</button>`;
            } else if (Math.abs(i - this.currentPage) === 3) {
                html += `<button disabled>…</button>`;
            }
        }

        html += `<button ${this.currentPage >= this.totalPages ? 'disabled' : ''} onclick="Books.goToPage(${this.currentPage + 1})">›</button>`;
        container.innerHTML = html;
    },

    goToPage(page) {
        this.currentPage = page;
        this.loadBooks();
        window.scrollTo(0, 0);
    },

    /**
     * Show book detail modal
     */
    async showBookDetail(isbn) {
        try {
            const book = await API.get(`/books/${isbn}`, false);
            const availClass = book.available_copies > 0 ? 'available' : 'unavailable';

            let actions = '';
            if (Auth.isLoggedIn()) {
                if (book.available_copies > 0) {
                    actions += `<button class="btn btn-primary" onclick="Borrow.borrowBook('${book.isbn}')">📥 Borrow</button>`;
                } else {
                    actions += `<button class="btn btn-secondary" onclick="Reservations.reserveBook('${book.isbn}')">🔖 Reserve</button>`;
                }
                if (Auth.isStaff()) {
                    actions += `<button class="btn btn-secondary" onclick="Books.showEditBookModal('${book.isbn}')">✏️ Edit</button>`;
                }
                if (Auth.isAdmin()) {
                    actions += `<button class="btn btn-danger" onclick="Books.deleteBook('${book.isbn}')">🗑️ Delete</button>`;
                }
            }

            App.showModal('Book Details', `
                <div style="text-align: center; margin-bottom: 1.5rem;">
                    <div style="width: 120px; height: 160px; background: linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2)); border-radius: 0.75rem; display: inline-flex; align-items: center; justify-content: center; font-size: 3rem;">
                        ${book.image_url ? `<img src="${book.image_url}" style="width:100%;height:100%;object-fit:cover;border-radius:0.75rem;" onerror="this.parentElement.innerHTML='📖'">` : '📖'}
                    </div>
                </div>
                <h3 style="text-align:center; margin-bottom: 0.25rem;">${this.escapeHtml(book.title)}</h3>
                <p style="text-align:center; color: var(--text-muted); margin-bottom: 1.5rem;">${this.escapeHtml(book.author)}</p>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
                    <div><span style="font-size:0.75rem; color:var(--text-muted); display:block;">ISBN</span><span style="font-weight:600;">${book.isbn}</span></div>
                    <div><span style="font-size:0.75rem; color:var(--text-muted); display:block;">Year</span><span style="font-weight:600;">${book.year_of_publication || 'N/A'}</span></div>
                    <div><span style="font-size:0.75rem; color:var(--text-muted); display:block;">Publisher</span><span style="font-weight:600;">${this.escapeHtml(book.publisher || 'N/A')}</span></div>
                    <div><span style="font-size:0.75rem; color:var(--text-muted); display:block;">Availability</span><span class="book-availability ${availClass}" style="font-weight:600;">${book.available_copies}/${book.total_copies} copies</span></div>
                </div>
                <div class="modal-actions">${actions}</div>
            `);
        } catch (err) {
            App.showToast(err.message, 'error');
        }
    },

    /**
     * Show add book modal
     */
    showAddBookModal() {
        App.showModal('Add New Book', `
            <form id="add-book-form">
                <div class="form-group">
                    <label class="form-label">ISBN</label>
                    <input type="text" class="form-input" id="new-book-isbn" placeholder="e.g. 0123456789" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Title</label>
                    <input type="text" class="form-input" id="new-book-title" placeholder="Book title" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Author</label>
                    <input type="text" class="form-input" id="new-book-author" placeholder="Author name" required>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Publisher</label>
                        <input type="text" class="form-input" id="new-book-publisher" placeholder="Publisher">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Year</label>
                        <input type="number" class="form-input" id="new-book-year" placeholder="Year">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Total Copies</label>
                    <input type="number" class="form-input" id="new-book-copies" value="3" min="1">
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Add Book</button>
                </div>
            </form>
        `);

        document.getElementById('add-book-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await API.post('/books', {
                    isbn: document.getElementById('new-book-isbn').value,
                    title: document.getElementById('new-book-title').value,
                    author: document.getElementById('new-book-author').value,
                    publisher: document.getElementById('new-book-publisher').value || null,
                    year_of_publication: parseInt(document.getElementById('new-book-year').value) || null,
                    total_copies: parseInt(document.getElementById('new-book-copies').value) || 3,
                });
                App.closeModal();
                App.showToast('Book added successfully!', 'success');
                this.loadBooks();
            } catch (err) {
                App.showToast(err.message, 'error');
            }
        });
    },

    /**
     * Show edit book modal
     */
    async showEditBookModal(isbn) {
        try {
            const book = await API.get(`/books/${isbn}`, false);
            App.closeModal();

            setTimeout(() => {
                App.showModal('Edit Book', `
                    <form id="edit-book-form">
                        <div class="form-group">
                            <label class="form-label">ISBN</label>
                            <input type="text" class="form-input" value="${book.isbn}" disabled>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Title</label>
                            <input type="text" class="form-input" id="edit-book-title" value="${this.escapeHtml(book.title)}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Author</label>
                            <input type="text" class="form-input" id="edit-book-author" value="${this.escapeHtml(book.author)}" required>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Publisher</label>
                                <input type="text" class="form-input" id="edit-book-publisher" value="${this.escapeHtml(book.publisher || '')}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Year</label>
                                <input type="number" class="form-input" id="edit-book-year" value="${book.year_of_publication || ''}">
                            </div>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Total Copies</label>
                            <input type="number" class="form-input" id="edit-book-copies" value="${book.total_copies}" min="1">
                        </div>
                        <div class="modal-actions">
                            <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
                            <button type="submit" class="btn btn-primary">Save Changes</button>
                        </div>
                    </form>
                `);

                document.getElementById('edit-book-form').addEventListener('submit', async (e) => {
                    e.preventDefault();
                    try {
                        await API.put(`/books/${isbn}`, {
                            title: document.getElementById('edit-book-title').value,
                            author: document.getElementById('edit-book-author').value,
                            publisher: document.getElementById('edit-book-publisher').value || null,
                            year_of_publication: parseInt(document.getElementById('edit-book-year').value) || null,
                            total_copies: parseInt(document.getElementById('edit-book-copies').value) || 3,
                        });
                        App.closeModal();
                        App.showToast('Book updated successfully!', 'success');
                        this.loadBooks();
                    } catch (err) {
                        App.showToast(err.message, 'error');
                    }
                });
            }, 300);
        } catch (err) {
            App.showToast(err.message, 'error');
        }
    },

    /**
     * Delete a book
     */
    async deleteBook(isbn) {
        if (!confirm('Are you sure you want to delete this book?')) return;

        try {
            await API.delete(`/books/${isbn}`);
            App.closeModal();
            App.showToast('Book deleted successfully!', 'success');
            this.loadBooks();
        } catch (err) {
            App.showToast(err.message, 'error');
        }
    },

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
