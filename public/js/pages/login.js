const LoginPage = {
  render(main) {
    main.innerHTML = `
      <div class="auth-page">
        <div class="auth-card">
          <h1>Vibe</h1>
          <div class="auth-tagline">Share your energy. Feel the resonance.</div>
          <div class="error-msg" id="loginError"></div>
          <form id="loginForm">
            <div class="form-group">
              <label for="username">Username</label>
              <input type="text" id="username" placeholder="Enter your username" required autocomplete="username">
            </div>
            <div class="form-group">
              <label for="password">Password</label>
              <input type="password" id="password" placeholder="Enter your password" required autocomplete="current-password">
            </div>
            <button type="submit" class="btn-primary">Log In</button>
          </form>
          <div class="auth-link">
            Don't have an account? <a href="#/register">Sign up</a>
          </div>
        </div>
      </div>
    `;

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('loginError');
      errorEl.style.display = 'none';

      const username = document.getElementById('username').value;
      const password = document.getElementById('password').value;

      try {
        const data = await App.api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username, password })
        });
        App.currentUser = data.user;
        App.showNav(true);
        App.startNotifPolling();
        App.navigate('#/feed');
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.style.display = 'block';
      }
    });
  }
};
