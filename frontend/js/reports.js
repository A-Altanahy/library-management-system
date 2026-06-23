/**
 * Reports Module — Analytics and reporting dashboards
 */
const Reports = {
    /**
     * Render the reports page
     */
    async render() {
        const content = document.getElementById('content-body');
        content.innerHTML = `
            <div class="chart-grid">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">📚 Most Borrowed Books</h3>
                    </div>
                    <div id="report-most-borrowed">
                        <div class="loading-overlay"><div class="spinner"></div></div>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">👤 Most Active Users</h3>
                    </div>
                    <div id="report-active-users">
                        <div class="loading-overlay"><div class="spinner"></div></div>
                    </div>
                </div>
            </div>
            <div class="mt-xl">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">📅 Monthly Borrowing Statistics (${new Date().getFullYear()})</h3>
                    </div>
                    <div id="report-monthly-stats">
                        <div class="loading-overlay"><div class="spinner"></div></div>
                    </div>
                </div>
            </div>
            <div class="chart-grid mt-xl">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">📥 Currently Borrowed Books</h3>
                    </div>
                    <div id="report-borrowed">
                        <div class="loading-overlay"><div class="spinner"></div></div>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">⚠️ Overdue Books</h3>
                    </div>
                    <div id="report-overdue">
                        <div class="loading-overlay"><div class="spinner"></div></div>
                    </div>
                </div>
            </div>
        `;

        // Load all reports in parallel
        await Promise.all([
            this.loadMostBorrowed(),
            this.loadActiveUsers(),
            this.loadMonthlyStats(),
            this.loadBorrowedBooks(),
            this.loadOverdue(),
        ]);
    },

    async loadMostBorrowed() {
        const container = document.getElementById('report-most-borrowed');
        try {
            const data = await API.get('/reports/most-borrowed?limit=10');
            if (data.length === 0) {
                container.innerHTML = '<div class="empty-state"><p class="text-muted">No borrowing data yet</p></div>';
                return;
            }
            container.innerHTML = `
                <ul class="report-list">
                    ${data.map((item, i) => `
                        <li>
                            <div class="flex items-center gap-md" style="flex: 1; min-width: 0;">
                                <div class="report-rank">${i + 1}</div>
                                <div style="min-width: 0;">
                                    <div style="font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${Books.escapeHtml(item.title)}</div>
                                    <div style="font-size: 0.8rem; color: var(--text-muted);">${Books.escapeHtml(item.author)}</div>
                                </div>
                            </div>
                            <span class="badge badge-purple">${item.borrow_count} borrows</span>
                        </li>
                    `).join('')}
                </ul>
            `;
        } catch (err) {
            container.innerHTML = `<div class="empty-state"><p class="text-muted">${err.message}</p></div>`;
        }
    },

    async loadActiveUsers() {
        const container = document.getElementById('report-active-users');
        try {
            const data = await API.get('/reports/active-users?limit=10');
            if (data.length === 0) {
                container.innerHTML = '<div class="empty-state"><p class="text-muted">No user activity yet</p></div>';
                return;
            }
            container.innerHTML = `
                <ul class="report-list">
                    ${data.map((item, i) => `
                        <li>
                            <div class="flex items-center gap-md">
                                <div class="report-rank">${i + 1}</div>
                                <div>
                                    <div style="font-weight: 600;">${Books.escapeHtml(item.full_name)}</div>
                                    <div style="font-size: 0.8rem; color: var(--text-muted);">@${Books.escapeHtml(item.username)}</div>
                                </div>
                            </div>
                            <span class="badge badge-info">${item.borrow_count} borrows</span>
                        </li>
                    `).join('')}
                </ul>
            `;
        } catch (err) {
            container.innerHTML = `<div class="empty-state"><p class="text-muted">${err.message}</p></div>`;
        }
    },

    async loadMonthlyStats() {
        const container = document.getElementById('report-monthly-stats');
        try {
            const data = await API.get('/reports/monthly-stats');
            const maxBorrow = Math.max(...data.map(d => d.borrow_count), 1);

            container.innerHTML = `
                <div style="display: flex; align-items: flex-end; gap: 0.5rem; height: 200px; padding: 1rem 0;">
                    ${data.map(item => {
                        const borrowHeight = (item.borrow_count / maxBorrow) * 100;
                        const returnHeight = (item.return_count / maxBorrow) * 100;
                        const monthShort = item.month.substring(0, 3);
                        return `
                            <div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 0.25rem; height: 100%;">
                                <div style="flex: 1; display: flex; align-items: flex-end; gap: 2px; width: 100%;">
                                    <div style="flex: 1; height: ${Math.max(borrowHeight, 2)}%; background: var(--accent-primary); border-radius: 3px 3px 0 0; min-height: 2px;" title="Borrowed: ${item.borrow_count}"></div>
                                    <div style="flex: 1; height: ${Math.max(returnHeight, 2)}%; background: var(--success); border-radius: 3px 3px 0 0; min-height: 2px;" title="Returned: ${item.return_count}"></div>
                                </div>
                                <span style="font-size: 0.65rem; color: var(--text-muted);">${monthShort}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
                <div style="display: flex; gap: 1.5rem; justify-content: center; margin-top: 0.5rem;">
                    <div class="flex items-center gap-sm" style="font-size: 0.8rem; color: var(--text-muted);">
                        <div style="width: 12px; height: 12px; background: var(--accent-primary); border-radius: 2px;"></div>
                        Borrowed
                    </div>
                    <div class="flex items-center gap-sm" style="font-size: 0.8rem; color: var(--text-muted);">
                        <div style="width: 12px; height: 12px; background: var(--success); border-radius: 2px;"></div>
                        Returned
                    </div>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<div class="empty-state"><p class="text-muted">${err.message}</p></div>`;
        }
    },

    async loadBorrowedBooks() {
        const container = document.getElementById('report-borrowed');
        try {
            const data = await API.get('/reports/borrowed-books');
            if (data.length === 0) {
                container.innerHTML = '<div class="empty-state"><p class="text-muted">No books currently borrowed</p></div>';
                return;
            }
            container.innerHTML = `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Book</th>
                                <th>User</th>
                                <th>Due Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.slice(0, 10).map(t => `
                                <tr>
                                    <td style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${Books.escapeHtml(t.book_title || t.isbn)}</td>
                                    <td>${Books.escapeHtml(t.username || 'N/A')}</td>
                                    <td style="${new Date(t.due_date) < new Date() ? 'color: var(--danger); font-weight: 600;' : ''}">${new Date(t.due_date).toLocaleDateString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                ${data.length > 10 ? `<p class="text-muted text-center mt-lg" style="font-size: 0.8rem;">Showing 10 of ${data.length} records</p>` : ''}
            `;
        } catch (err) {
            container.innerHTML = `<div class="empty-state"><p class="text-muted">${err.message}</p></div>`;
        }
    },

    async loadOverdue() {
        const container = document.getElementById('report-overdue');
        try {
            const data = await API.get('/reports/overdue');
            if (data.length === 0) {
                container.innerHTML = '<div class="empty-state"><div class="empty-icon" style="font-size: 2rem;">🎉</div><p class="text-muted">No overdue books!</p></div>';
                return;
            }
            container.innerHTML = `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Book</th>
                                <th>User</th>
                                <th>Due Date</th>
                                <th>Days Late</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.map(t => {
                                const daysLate = Math.ceil((new Date() - new Date(t.due_date)) / (1000 * 60 * 60 * 24));
                                return `
                                    <tr>
                                        <td style="max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${Books.escapeHtml(t.book_title || t.isbn)}</td>
                                        <td>${Books.escapeHtml(t.username || 'N/A')}</td>
                                        <td style="color: var(--danger);">${new Date(t.due_date).toLocaleDateString()}</td>
                                        <td><span class="badge badge-danger">${daysLate} days</span></td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<div class="empty-state"><p class="text-muted">${err.message}</p></div>`;
        }
    },
};
