const RegisterPage = {
  render(main) {
    main.innerHTML = `
      <div class="auth-page">
        <div class="auth-card">
          <h1>Vibe</h1>
          <div class="auth-tagline">Share your energy. Feel the resonance.</div>
          <div class="error-msg" id="registerError"></div>
          <form id="registerForm">
            <div class="form-group">
              <label for="regUsername">Username</label>
              <input type="text" id="regUsername" placeholder="Choose a username" required autocomplete="username">
            </div>
            <div class="form-group">
              <label for="regEmail">Email</label>
              <input type="email" id="regEmail" placeholder="Enter your email" required autocomplete="email">
            </div>
            <div class="form-group">
              <label for="regDisplayName">Display Name</label>
              <input type="text" id="regDisplayName" placeholder="Your display name" autocomplete="name">
            </div>
            <div class="form-group">
              <label for="regPassword">Password</label>
              <input type="password" id="regPassword" placeholder="At least 6 characters" required minlength="6" autocomplete="new-password">
            </div>
            <div class="form-group">
              <label>What's your vibe?</label>
              <div id="regMoodSelector">${MoodSelector.create('chill')}</div>
            </div>
            <button type="submit" class="btn-primary">Sign Up</button>
          </form>
          <div class="auth-link">
            Already have an account? <a href="#/login">Log in</a>
          </div>
        </div>
      </div>
    `;

    MoodSelector.setup(document.getElementById('regMoodSelector'));

    document.getElementById('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('registerError');
      errorEl.style.display = 'none';

      const username = document.getElementById('regUsername').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const display_name = document.getElementById('regDisplayName').value.trim() || username;
      const password = document.getElementById('regPassword').value;

      if (password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters';
        errorEl.style.display = 'block';
        return;
      }

      try {
        const data = await App.api('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, email, password, display_name })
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
