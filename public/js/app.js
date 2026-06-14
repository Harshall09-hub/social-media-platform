const App = {
  currentUser: null,
  currentRoute: null,
  notifInterval: null,
  vibePulseOpen: false,

  init() {
    this.setupNavigation();
    this.checkAuth();
    window.addEventListener('hashchange', () => this.handleRoute());
  },

  async checkAuth() {
    try {
      const data = await this.api('/api/auth/me');
      if (data.user) {
        this.currentUser = data.user;
        this.showNav(true);
        this.handleRoute();
        this.startNotifPolling();
      } else {
        this.showNav(false);
        this.navigate('#/login');
      }
    } catch {
      this.showNav(false);
      this.navigate('#/login');
    }
  },

  showNav(loggedIn) {
    const nav = document.getElementById('navLinks');
    if (loggedIn) {
      nav.style.display = 'flex';
      const profileLink = document.getElementById('navProfile');
      if (profileLink) {
        profileLink.href = `#/profile/${this.currentUser.username}`;
      }
    } else {
      nav.style.display = 'none';
    }
  },

  setupNavigation() {
    document.getElementById('navLogout')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.logout();
    });
    document.getElementById('navNotifications')?.addEventListener('click', (e) => {
      e.preventDefault();
      VibePulse.toggle();
    });
  },

  startNotifPolling() {
    this.updateNotifBadge();
    this.notifInterval = setInterval(() => this.updateNotifBadge(), 30000);
  },

  async updateNotifBadge() {
    try {
      const data = await this.api('/api/notifications/unread-count');
      const badge = document.getElementById('notifBadge');
      if (data.count > 0) {
        badge.textContent = data.count > 99 ? '99+' : data.count;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    } catch {}
  },

  async logout() {
    await this.api('/api/auth/logout', { method: 'POST' });
    this.currentUser = null;
    this.showNav(false);
    if (this.notifInterval) clearInterval(this.notifInterval);
    this.navigate('#/login');
  },

  navigate(hash) {
    window.location.hash = hash;
  },

  handleRoute() {
    const hash = window.location.hash || '#/feed';
    this.currentRoute = hash;
    const main = document.getElementById('mainContent');

    if (!this.currentUser && !hash.startsWith('#/login') && !hash.startsWith('#/register')) {
      this.navigate('#/login');
      return;
    }

    if (hash === '#/login') {
      LoginPage.render(main);
    } else if (hash === '#/register') {
      RegisterPage.render(main);
    } else if (hash === '#/feed' || hash === '#/' || hash === '') {
      FeedPage.render(main);
    } else if (hash === '#/explore') {
      ExplorePage.render(main);
    } else if (hash === '#/notifications') {
      NotificationsPage.render(main);
    } else if (hash.startsWith('#/profile/')) {
      const username = hash.split('#/profile/')[1];
      ProfilePage.render(main, username);
    } else {
      FeedPage.render(main);
    }
  },

  async api(url, options = {}) {
    const config = {
      credentials: 'same-origin',
      headers: {},
      ...options,
    };

    if (!(options.body instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url, config);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  },

  formatTime(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  getMoodLabel(mood) {
    const labels = { happy: 'Happy', chill: 'Chill', intense: 'Intense', dreamy: 'Dreamy', melancholy: 'Melancholy', energetic: 'Energetic' };
    return labels[mood] || mood;
  },

  getMoodEmoji(mood) {
    const emojis = { happy: '😊', chill: '😌', intense: '🔥', dreamy: '🌙', melancholy: '💜', energetic: '⚡' };
    return emojis[mood] || '';
  },

  getResonanceEmoji(type) {
    const emojis = { fire: '🔥', love: '💜', calm: '🌊', energy: '⚡', dream: '🌙' };
    return emojis[type] || '';
  },

  getResonanceColor(type) {
    const colors = { fire: 'var(--resonance-fire)', love: 'var(--resonance-love)', calm: 'var(--resonance-calm)', energy: 'var(--resonance-energy)', dream: 'var(--resonance-dream)' };
    return colors[type] || 'var(--text-muted)';
  }
};
