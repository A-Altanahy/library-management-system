/**
 * Auth Module — Login, register, and session management
 */
const Auth = {
    init() {
        // Login form
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('login-btn');
            btn.textContent = 'Signing in...';
            btn.disabled = true;

            try {
                const data = await API.post('/auth/login', {
                    username: document.getElementById('login-username').value,
                    password: document.getElementById('login-password').value,
                }, false);

                API.setToken(data.access_token);

                // Fetch user info
                const user = await API.get('/auth/me');
                API.setUser(user);

                App.showApp();
                App.showToast('Welcome back, ' + user.full_name + '!', 'success');
            } catch (err) {
                App.showToast(err.message, 'error');
            } finally {
                btn.textContent = 'Sign In';
                btn.disabled = false;
            }
        });

        // Register form
        document.getElementById('register-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('register-btn');
            btn.textContent = 'Creating account...';
            btn.disabled = true;

            try {
                await API.post('/auth/register', {
                    full_name: document.getElementById('reg-fullname').value,
                    username: document.getElementById('reg-username').value,
                    email: document.getElementById('reg-email').value,
                    password: document.getElementById('reg-password').value,
                    role: document.getElementById('reg-role').value,
                }, false);

                App.showToast('Account created! Please sign in.', 'success');
                App.showPage('login');
            } catch (err) {
                App.showToast(err.message, 'error');
            } finally {
                btn.textContent = 'Create Account';
                btn.disabled = false;
            }
        });

        // Toggle between login and register
        document.getElementById('show-register').addEventListener('click', (e) => {
            e.preventDefault();
            App.showPage('register');
        });

        document.getElementById('show-login').addEventListener('click', (e) => {
            e.preventDefault();
            App.showPage('login');
        });

        // Logout
        document.getElementById('btn-logout').addEventListener('click', () => {
            API.removeToken();
            API.removeUser();
            App.showPage('login');
            App.showToast('Signed out successfully', 'info');
        });
    },

    isLoggedIn() {
        return !!API.getToken();
    },

    getRole() {
        const user = API.getUser();
        return user ? user.role : null;
    },

    isAdmin() {
        return this.getRole() === 'admin';
    },

    isLibrarian() {
        return this.getRole() === 'librarian';
    },

    isStaff() {
        const role = this.getRole();
        return role === 'admin' || role === 'librarian';
    }
};
