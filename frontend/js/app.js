/**
 * App — Main application controller, SPA router, and utilities
 */
const App = {
    currentPage: 'dashboard',

    /**
     * Initialize the application
     */
    init() {
        Auth.init();

        // Check if user is logged in
        if (Auth.isLoggedIn()) {
            this.showApp();
        } else {
            this.showPage('login');
        }

        // Mobile sidebar toggle
        document.getElementById('mobile-toggle').addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('open');
        });

        // Close modal on overlay click
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target === document.getElementById('modal-overlay')) {
                this.closeModal();
            }
        });

        // Modal close button
        document.getElementById('modal-close').addEventListener('click', () => {
            this.closeModal();
        });

        // Navigation items
        document.querySelectorAll('.nav-item[data-page]').forEach(item => {
            item.addEventListener('click', () => {
                const page = item.dataset.page;
                this.navigateTo(page);

                // Close mobile sidebar
                document.getElementById('sidebar').classList.remove('open');
            });
        });
    },

    /**
     * Show the main application layout
     */
    showApp() {
        document.getElementById('page-login').classList.add('hidden');
        document.getElementById('page-register').classList.add('hidden');
        document.getElementById('app-layout').classList.remove('hidden');

        // Update user info in sidebar
        const user = API.getUser();
        if (user) {
            document.getElementById('user-display-name').textContent = user.full_name;
            document.getElementById('user-display-role').textContent = user.role;
            document.getElementById('user-avatar').textContent = user.full_name.charAt(0).toUpperCase();
        }

        // Show/hide admin nav based on role
        const adminSection = document.getElementById('admin-nav-section');
        if (Auth.isStaff()) {
            adminSection.style.display = 'block';
        } else {
            adminSection.style.display = 'none';
        }

        this.navigateTo('dashboard');
    },

    /**
     * Show a specific page (login, register, or app pages)
     */
    showPage(page) {
        document.getElementById('page-login').classList.add('hidden');
        document.getElementById('page-register').classList.add('hidden');
        document.getElementById('app-layout').classList.add('hidden');

        if (page === 'login') {
            document.getElementById('page-login').classList.remove('hidden');
        } else if (page === 'register') {
            document.getElementById('page-register').classList.remove('hidden');
        }
    },

    /**
     * Navigate to a page within the app
     */
    async navigateTo(page) {
        this.currentPage = page;

        // Update active nav item
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });

        // Update page title
        const titles = {
            dashboard: 'Dashboard',
            books: 'Book Catalog',
            borrow: 'Borrow & Return',
            reservations: 'Reservations',
            users: 'User Management',
            reports: 'Reports & Analytics',
        };
        document.getElementById('page-title').textContent = titles[page] || page;

        // Render page content
        const content = document.getElementById('content-body');
        content.innerHTML = '<div class="loading-overlay"><div class="spinner"></div><p>Loading...</p></div>';

        try {
            switch (page) {
                case 'dashboard':
                    await this.renderDashboard();
                    break;
                case 'books':
                    await Books.render();
                    break;
                case 'borrow':
                    await Borrow.render();
                    break;
                case 'reservations':
                    await Reservations.render();
                    break;
                case 'users':
                    await this.renderUsers();
                    break;
                case 'reports':
                    await Reports.render();
                    break;
                default:
                    content.innerHTML = '<div class="empty-state"><h3>Page not found</h3></div>';
            }
        } catch (err) {
            content.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Error loading page</h3><p>${err.message}</p></div>`;
        }
    },

    /**
     * Render dashboard page
     */
    async renderDashboard() {
        const content = document.getElementById('content-body');
        const user = API.getUser();

        // Load statistics
        let bookCount = 0, userCount = 0, borrowedCount = 0, overdueCount = 0;

        try {
            const booksData = await API.get('/books?per_page=1', false);
            bookCount = booksData.total;
        } catch (e) {}

        try {
            const transactions = await API.get('/transactions');
            borrowedCount = transactions.filter(t => t.status === 'borrowed').length;
            overdueCount = transactions.filter(t => t.status === 'overdue').length;
        } catch (e) {}

        if (Auth.isStaff()) {
            try {
                const users = await API.get('/users');
                userCount = users.length;
            } catch (e) {}
        }

        content.innerHTML = `
            <div style="margin-bottom: var(--spacing-2xl);">
                <h2 style="font-size: 1.75rem; margin-bottom: 0.5rem;">Welcome back, ${Books.escapeHtml(user?.full_name || 'User')} 👋</h2>
                <p class="text-muted">Here's what's happening in your library today.</p>
            </div>

            <div class="stats-grid">
                <div class="stat-card" onclick="App.navigateTo('books')" style="cursor: pointer;">
                    <div class="stat-icon purple">📚</div>
                    <div class="stat-info">
                        <h3>${bookCount.toLocaleString()}</h3>
                        <p>Total Books</p>
                    </div>
                </div>
                ${Auth.isStaff() ? `
                <div class="stat-card" onclick="App.navigateTo('users')" style="cursor: pointer;">
                    <div class="stat-icon blue">👥</div>
                    <div class="stat-info">
                        <h3>${userCount}</h3>
                        <p>Registered Users</p>
                    </div>
                </div>
                ` : ''}
                <div class="stat-card" onclick="App.navigateTo('borrow')" style="cursor: pointer;">
                    <div class="stat-icon green">📥</div>
                    <div class="stat-info">
                        <h3>${borrowedCount}</h3>
                        <p>Books Borrowed</p>
                    </div>
                </div>
                <div class="stat-card" onclick="App.navigateTo('borrow')" style="cursor: pointer;">
                    <div class="stat-icon red">⚠️</div>
                    <div class="stat-info">
                        <h3>${overdueCount}</h3>
                        <p>Overdue Books</p>
                    </div>
                </div>
            </div>

            <div class="chart-grid">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">Recent Transactions</h3>
                        <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('borrow')">View All</button>
                    </div>
                    <div id="dashboard-recent-transactions">
                        <div class="loading-overlay"><div class="spinner"></div></div>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">Quick Actions</h3>
                    </div>
                    <div style="display: grid; gap: var(--spacing-md);">
                        <button class="btn btn-primary w-full" onclick="App.navigateTo('books')">
                            📖 Browse Book Catalog
                        </button>
                        <button class="btn btn-secondary w-full" onclick="App.navigateTo('borrow')">
                            🔄 View My Transactions
                        </button>
                        <button class="btn btn-secondary w-full" onclick="App.navigateTo('reservations')">
                            🔖 My Reservations
                        </button>
                        ${Auth.isStaff() ? `
                        <button class="btn btn-secondary w-full" onclick="App.navigateTo('reports')">
                            📈 View Reports
                        </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;

        // Load recent transactions
        try {
            const transactions = await API.get('/transactions?per_page=5');
            const container = document.getElementById('dashboard-recent-transactions');

            if (transactions.length === 0) {
                container.innerHTML = '<div class="empty-state"><p class="text-muted">No transactions yet</p></div>';
            } else {
                container.innerHTML = `
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Book</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${transactions.map(t => {
                                    const statusBadge = {
                                        borrowed: 'badge-info',
                                        returned: 'badge-success',
                                        overdue: 'badge-danger',
                                    };
                                    return `
                                        <tr>
                                            <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${Books.escapeHtml(t.book_title || t.isbn)}</td>
                                            <td>${new Date(t.borrow_date).toLocaleDateString()}</td>
                                            <td><span class="badge ${statusBadge[t.status]}">${t.status}</span></td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
            }
        } catch (e) {
            document.getElementById('dashboard-recent-transactions').innerHTML =
                '<div class="empty-state"><p class="text-muted">Unable to load transactions</p></div>';
        }
    },

    /**
     * Render users management page
     */
    async renderUsers() {
        const content = document.getElementById('content-body');

        if (!Auth.isStaff()) {
            content.innerHTML = '<div class="empty-state"><h3>Access Denied</h3><p>You need admin or librarian privileges.</p></div>';
            return;
        }

        content.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">All Users</h3>
                    <div class="flex gap-sm">
                        <select id="user-role-filter" class="form-select" style="max-width: 150px;">
                            <option value="">All Roles</option>
                            <option value="admin">Admin</option>
                            <option value="librarian">Librarian</option>
                            <option value="student">Student</option>
                        </select>
                    </div>
                </div>
                <div id="users-table">
                    <div class="loading-overlay"><div class="spinner"></div><p>Loading users...</p></div>
                </div>
            </div>
        `;

        document.getElementById('user-role-filter').addEventListener('change', () => {
            this.loadUsers();
        });

        await this.loadUsers();
    },

    async loadUsers() {
        const container = document.getElementById('users-table');
        const roleFilter = document.getElementById('user-role-filter').value;
        let url = '/users?per_page=50';
        if (roleFilter) url += `&role=${roleFilter}`;

        try {
            const users = await API.get(url);

            container.innerHTML = `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Username</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Joined</th>
                                ${Auth.isAdmin() ? '<th>Actions</th>' : ''}
                            </tr>
                        </thead>
                        <tbody>
                            ${users.map(u => {
                                const roleBadge = {
                                    admin: 'badge-danger',
                                    librarian: 'badge-warning',
                                    student: 'badge-info',
                                };
                                return `
                                    <tr>
                                        <td>#${u.id}</td>
                                        <td style="font-weight: 600;">${Books.escapeHtml(u.full_name)}</td>
                                        <td>@${Books.escapeHtml(u.username)}</td>
                                        <td>${Books.escapeHtml(u.email)}</td>
                                        <td><span class="badge ${roleBadge[u.role]}">${u.role}</span></td>
                                        <td><span class="badge ${u.is_active ? 'badge-success' : 'badge-danger'}">${u.is_active ? 'Active' : 'Inactive'}</span></td>
                                        <td>${new Date(u.created_at).toLocaleDateString()}</td>
                                        ${Auth.isAdmin() ? `
                                        <td>
                                            ${u.is_active
                                                ? `<button class="btn btn-sm btn-danger" onclick="App.deactivateUser(${u.id})">Deactivate</button>`
                                                : '<span class="text-muted">—</span>'}
                                        </td>` : ''}
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Error</h3><p>${err.message}</p></div>`;
        }
    },

    async deactivateUser(userId) {
        if (!confirm('Are you sure you want to deactivate this user?')) return;
        try {
            await API.delete(`/users/${userId}`);
            this.showToast('User deactivated.', 'success');
            this.loadUsers();
        } catch (err) {
            this.showToast(err.message, 'error');
        }
    },

    /**
     * Show modal dialog
     */
    showModal(title, bodyHtml) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = bodyHtml;
        document.getElementById('modal-overlay').classList.add('active');
    },

    /**
     * Close modal dialog
     */
    closeModal() {
        document.getElementById('modal-overlay').classList.remove('active');
    },

    /**
     * Show a toast notification
     */
    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️',
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span>${message}</span>
        `;

        container.appendChild(toast);

        // Auto-remove after 4 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s forwards';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    },
};

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());
