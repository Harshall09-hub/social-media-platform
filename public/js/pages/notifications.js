const NotificationsPage = {
  async render(main) {
    main.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-pulse"></i> Loading notifications...</div>';

    try {
      const data = await App.api('/api/notifications');
      this.renderPage(main, data.notifications);
    } catch {
      main.innerHTML = '<div class="empty-state"><p>Failed to load notifications</p></div>';
    }
  },

  renderPage(main, notifications) {
    if (!notifications || notifications.length === 0) {
      main.innerHTML = `
        <div class="notifications-page">
          <h2>Notifications</h2>
          <div class="empty-state">
            <i class="fas fa-bell"></i>
            <h3>All quiet here</h3>
            <p>You'll see notifications when people interact with your content</p>
          </div>
        </div>
      `;
      return;
    }

    main.innerHTML = `
      <div class="notifications-page">
        <h2>Notifications</h2>
        <div id="notifList">
          ${notifications.map(n => {
            const icon = n.type === 'resonance' ? App.getResonanceEmoji(n.resonance_type || 'fire') :
                         n.type === 'comment' ? '💬' : '👤';
            const link = n.type === 'follow' ? `#/profile/${n.username}` :
                         n.post_id ? `#/profile/${n.username}` : '#';

            let text = n.type === 'resonance' ? ` resonated with your post` :
                       n.type === 'comment' ? ` commented on your post` :
                       ` started following you`;

            return `
              <a class="notification-item ${n.is_read ? '' : 'unread'}" href="${link}">
                <span class="notification-icon">${icon}</span>
                <div class="notification-content">
                  <strong>${App.escapeHtml(n.username)}</strong>${text}
                  <div class="notification-time">${App.formatTime(n.created_at)}</div>
                </div>
              </a>
            `;
          }).join('')}
        </div>
      </div>
    `;

    App.api('/api/notifications/read', { method: 'POST' }).catch(() => {});
    App.updateNotifBadge();
  }
};
