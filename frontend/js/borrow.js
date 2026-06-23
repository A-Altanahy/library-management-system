/**
 * Borrow Module — Borrowing, returns, and transaction history
 */
const Borrow = {
    /**
     * Render the borrow/return page
     */
    async render() {
        const content = document.getElementById('content-body');
        content.innerHTML = `
            <div class="stats-grid" id="borrow-stats"></div>
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Transaction History</h3>
                    <div class="flex gap-sm">
                        <select id="borrow-status-filter" class="form-select" style="max-width: 160px;">
                            <option value="">All Status</option>
                            <option value="borrowed">Borrowed</option>
                            <option value="returned">Returned</option>
                            <option value="overdue">Overdue</option>
                        </select>
                    </div>
                </div>
                <div id="transactions-table">
                    <div class="loading-overlay"><div class="spinner"></div><p>Loading transactions...</p></div>
                </div>
            </div>
        `;

        document.getElementById('borrow-status-filter').addEventListener('change', () => {
            this.loadTransactions();
        });

        await this.loadStats();
        await this.loadTransactions();
    },

    /**
     * Load borrowing statistics
     */
    async loadStats() {
        const container = document.getElementById('borrow-stats');
        try {
            const transactions = await API.get('/transactions');
            const borrowed = transactions.filter(t => t.status === 'borrowed').length;
            const returned = transactions.filter(t => t.status === 'returned').length;
            const overdue = transactions.filter(t => t.status === 'overdue').length;

            container.innerHTML = `
                <div class="stat-card">
                    <div class="stat-icon blue">📥</div>
                    <div class="stat-info">
                        <h3>${borrowed}</h3>
                        <p>Currently Borrowed</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon green">✅</div>
                    <div class="stat-info">
                        <h3>${returned}</h3>
                        <p>Returned</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon red">⚠️</div>
                    <div class="stat-info">
                        <h3>${overdue}</h3>
                        <p>Overdue</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon purple">📊</div>
                    <div class="stat-info">
                        <h3>${transactions.length}</h3>
                        <p>Total Transactions</p>
                    </div>
                </div>
            `;
        } catch (err) {
            container.innerHTML = '';
        }
    },

    /**
     * Load transaction history
     */
    async loadTransactions() {
        const container = document.getElementById('transactions-table');
        const status = document.getElementById('borrow-status-filter').value;
        let url = '/transactions?per_page=50';
        if (status) url += `&status=${status}`;

        try {
            const transactions = await API.get(url);

            if (transactions.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">🔄</div>
                        <h3>No transactions found</h3>
                        <p>Borrow a book from the catalog to get started</p>
                    </div>
                `;
                return;
            }

            container.innerHTML = `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Book</th>
                                ${Auth.isStaff() ? '<th>User</th>' : ''}
                                <th>Borrow Date</th>
                                <th>Due Date</th>
                                <th>Return Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${transactions.map(t => this.renderTransactionRow(t)).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Error loading transactions</h3><p>${err.message}</p></div>`;
        }
    },

    /**
     * Render a transaction table row
     */
    renderTransactionRow(t) {
        const statusBadge = {
            borrowed: 'badge-info',
            returned: 'badge-success',
            overdue: 'badge-danger',
        };

        const formatDate = (d) => d ? new Date(d).toLocaleDateString() : '—';
        const isOverdue = t.status === 'borrowed' && new Date(t.due_date) < new Date();

        return `
            <tr>
                <td>#${t.transaction_id}</td>
                <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${Books.escapeHtml(t.book_title || t.isbn)}</td>
                ${Auth.isStaff() ? `<td>${Books.escapeHtml(t.username || 'N/A')}</td>` : ''}
                <td>${formatDate(t.borrow_date)}</td>
                <td style="${isOverdue ? 'color: var(--danger); font-weight: 600;' : ''}">${formatDate(t.due_date)}</td>
                <td>${formatDate(t.return_date)}</td>
                <td><span class="badge ${statusBadge[t.status] || 'badge-info'}">${t.status}</span></td>
                <td>
                    ${t.status === 'borrowed' || t.status === 'overdue'
                        ? `<button class="btn btn-sm btn-success" onclick="Borrow.returnBook(${t.transaction_id})">Return</button>`
                        : ''}
                </td>
            </tr>
        `;
    },

    /**
     * Borrow a book
     */
    async borrowBook(isbn) {
        try {
            const result = await API.post('/borrow', { isbn });
            App.closeModal();
            App.showToast(`Book borrowed! Due: ${new Date(result.due_date).toLocaleDateString()}`, 'success');

            // Refresh current page if on borrow page
            if (App.currentPage === 'borrow') {
                this.render();
            }
        } catch (err) {
            App.showToast(err.message, 'error');
        }
    },

    /**
     * Return a book
     */
    async returnBook(transactionId) {
        try {
            await API.post('/return', { transaction_id: transactionId });
            App.showToast('Book returned successfully!', 'success');
            this.render();
        } catch (err) {
            App.showToast(err.message, 'error');
        }
    },
};
