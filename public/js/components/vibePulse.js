const VibePulse = {
  async toggle() {
    const panel = document.getElementById('vibePulse');
    if (panel.classList.contains('open')) {
      this.close();
    } else {
      await this.open();
    }
  },

  async open() {
    const panel = document.getElementById('vibePulse');
    panel.innerHTML = '<div class="vibe-pulse-header"><h3>Vibe Pulse</h3><button class="mark-all-read" id="markAllRead">Mark all read</button><button class="vibe-pulse-close" id="vibePulseClose"><i class="fas fa-times"></i></button></div><div class="vibe-pulse-content"><div class="loading"><i class="fas fa-spinner fa-pulse"></i></div></div>';
    panel.classList.add('open');

    document.getElementById('vibePulseClose').addEventListener('click', () => this.close());
    document.getElementById('markAllRead')?.addEventListener('click', () => this.markAllRead());

    try {
      const data = await App.api('/api/notifications');
      this.render(data.notifications);
    } catch {
      document.querySelector('.vibe-pulse-content').innerHTML = '<div class="vibe-pulse-empty"><p>Failed to load</p></div>';
    }
  },

  close() {
    const panel = document.getElementById('vibePulse');
    panel.classList.remove('open');
  },

  render(notifications) {
    const content = document.querySelector('.vibe-pulse-content');

    if (!notifications || notifications.length === 0) {
      content.innerHTML = `
        <div class="vibe-pulse-empty">
          <i class="fas fa-bell"></i>
          <p>No notifications yet</p>
          <div style="font-size:0.8rem;color:var(--text-muted);margin-top:8px">When someone resonates with your post, it'll appear here</div>
        </div>
      `;
      return;
    }

    content.innerHTML = notifications.map(n => {
      const icon = n.type === 'resonance' ? App.getResonanceEmoji(n.resonance_type || 'fire') :
                   n.type === 'comment' ? '💬' : '👤';
      const link = n.type === 'follow' ? `#/profile/${n.username}` :
                   n.post_id ? `#/profile/${n.username}` : '#';

      let text = n.type === 'resonance' ? ` resonated with your post` :
                 n.type === 'comment' ? ` commented on your post` :
                 ` started following you`;

      return `
        <a class="vibe-pulse-item ${n.is_read ? '' : 'unread'}" href="${link}" onclick="VibePulse.close()">
          <span class="vibe-pulse-item-icon">${icon}</span>
          <div class="vibe-pulse-item-content">
            <strong>${App.escapeHtml(n.username)}</strong>${text}
            <div class="vibe-pulse-item-time">${App.formatTime(n.created_at)}</div>
          </div>
        </a>
      `;
    }).join('');
  },

  async markAllRead() {
    try {
      await App.api('/api/notifications/read', { method: 'POST' });
      document.querySelectorAll('.vibe-pulse-item.unread').forEach(el => el.classList.remove('unread'));
      const badge = document.getElementById('notifBadge');
      badge.classList.add('hidden');
      App.updateNotifBadge();
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  }
};
