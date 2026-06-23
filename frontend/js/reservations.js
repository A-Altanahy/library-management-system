/**
 * Reservations Module — Create, view, and cancel reservations
 */
const Reservations = {
    /**
     * Render the reservations page
     */
    async render() {
        const content = document.getElementById('content-body');
        content.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Reservations</h3>
                    <div class="flex gap-sm">
                        <select id="res-status-filter" class="form-select" style="max-width: 160px;">
                            <option value="">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="fulfilled">Fulfilled</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                </div>
                <div id="reservations-table">
                    <div class="loading-overlay"><div class="spinner"></div><p>Loading reservations...</p></div>
                </div>
            </div>
        `;

        document.getElementById('res-status-filter').addEventListener('change', () => {
            this.loadReservations();
        });

        await this.loadReservations();
    },

    /**
     * Load reservations list
     */
    async loadReservations() {
        const container = document.getElementById('reservations-table');
        const status = document.getElementById('res-status-filter').value;
        let url = '/reservations?per_page=50';
        if (status) url += `&status=${status}`;

        try {
            const reservations = await API.get(url);

            if (reservations.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">🔖</div>
                        <h3>No reservations found</h3>
                        <p>Reserve a book when it's unavailable</p>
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
                                <th>Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${reservations.map(r => this.renderReservationRow(r)).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Error</h3><p>${err.message}</p></div>`;
        }
    },

    /**
     * Render a reservation row
     */
    renderReservationRow(r) {
        const statusBadge = {
            pending: 'badge-warning',
            fulfilled: 'badge-success',
            cancelled: 'badge-danger',
        };

        return `
            <tr>
                <td>#${r.reservation_id}</td>
                <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${Books.escapeHtml(r.book_title || r.isbn)}</td>
                ${Auth.isStaff() ? `<td>${Books.escapeHtml(r.username || 'N/A')}</td>` : ''}
                <td>${new Date(r.reservation_date).toLocaleDateString()}</td>
                <td><span class="badge ${statusBadge[r.status] || 'badge-info'}">${r.status}</span></td>
                <td>
                    ${r.status === 'pending'
                        ? `<button class="btn btn-sm btn-danger" onclick="Reservations.cancelReservation(${r.reservation_id})">Cancel</button>`
                        : ''}
                </td>
            </tr>
        `;
    },

    /**
     * Create a reservation for an unavailable book
     */
    async reserveBook(isbn) {
        try {
            await API.post('/reservations', { isbn });
            App.closeModal();
            App.showToast('Reservation created! You\'ll be notified when the book is available.', 'success');

            if (App.currentPage === 'reservations') {
                this.render();
            }
        } catch (err) {
            App.showToast(err.message, 'error');
        }
    },

    /**
     * Cancel a pending reservation
     */
    async cancelReservation(id) {
        if (!confirm('Cancel this reservation?')) return;

        try {
            await API.put(`/reservations/${id}/cancel`, {});
            App.showToast('Reservation cancelled.', 'info');
            this.loadReservations();
        } catch (err) {
            App.showToast(err.message, 'error');
        }
    },
};
