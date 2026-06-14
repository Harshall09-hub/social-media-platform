const PostModal = {
  async open(postId) {
    const modal = document.getElementById('postModal');
    modal.innerHTML = '<div class="loading" style="color:white"><i class="fas fa-spinner fa-pulse"></i> Loading...</div>';
    modal.classList.remove('hidden');

    try {
      const data = await App.api(`/api/posts/${postId}`,
        App.currentUser ? {} : { credentials: 'omit' }
      );
      this.render(modal, data);
    } catch {
      modal.innerHTML = `
        <button class="modal-close" id="modalClose"><i class="fas fa-times"></i></button>
        <div style="color:white;text-align:center">Failed to load post</div>
      `;
      document.getElementById('modalClose').addEventListener('click', () => this.close());
    }
  },

  render(modal, data) {
    const { post, comments } = data;
    const moodColors = { happy: '#FFD93D', chill: '#6BCB77', intense: '#FF6B6B', dreamy: '#A66CFF', melancholy: '#9B59B6', energetic: '#00D2FF' };
    const moodNames = { happy: 'Happy', chill: 'Chill', intense: 'Intense', dreamy: 'Dreamy', melancholy: 'Melancholy', energetic: 'Energetic' };

    modal.innerHTML = `
      <button class="modal-close" id="modalClose"><i class="fas fa-times"></i></button>
      <div class="modal-content">
        <div class="modal-image">
          <img src="${post.image}" alt="Post" style="border-top:3px solid ${moodColors[post.mood] || 'transparent'}">
        </div>
        <div class="modal-sidebar">
          <div class="modal-sidebar-header">
            <img src="${post.avatar || ''}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23333%22 width=%22100%22 height=%22100%22/><text fill=%22%23fff%22 font-size=%2250%22 x=%2250%22 y=%2265%22 text-anchor=%22middle%22>${post.username[0].toUpperCase()}</text></svg>'">
            <a class="post-username" href="#/profile/${post.username}" onclick="PostModal.close()">${App.escapeHtml(post.username)}</a>
            ${post.mood ? `<span class="modal-mood-badge ${post.mood}">${App.getMoodEmoji(post.mood)} ${moodNames[post.mood] || post.mood}</span>` : ''}
          </div>
          <div class="modal-comments">
            <div class="comment">
              <strong><a href="#/profile/${post.username}" style="color:inherit;text-decoration:none" onclick="PostModal.close()">${App.escapeHtml(post.username)}</a></strong>
              ${App.escapeHtml(post.caption || '')}
              <span class="comment-time">${App.formatTime(post.created_at)}</span>
            </div>
            ${comments.map(c => `
              <div class="comment">
                <strong><a href="#/profile/${c.username}" style="color:inherit;text-decoration:none" onclick="PostModal.close()">${App.escapeHtml(c.username)}</a></strong>
                ${App.escapeHtml(c.content)}
                <span class="comment-time">${App.formatTime(c.created_at)}</span>
              </div>
            `).join('')}
          </div>
          <div class="modal-sidebar-actions">
            <div class="modal-resonance-bar">
              ${ResonanceBar.create(post)}
            </div>
            <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px">${post.total_resonance || 0} ${post.total_resonance === 1 ? 'resonance' : 'resonances'}</div>
            <form class="comment-form" style="border-top:none;padding:8px 0 0">
              <input type="text" placeholder="Add a comment..." autocomplete="off">
              <button type="submit">Post</button>
            </form>
          </div>
        </div>
      </div>
    `;

    document.getElementById('modalClose').addEventListener('click', () => this.close());

    modal.querySelectorAll('.resonance-btn').forEach(btn => {
      btn.addEventListener('click', () => ResonanceBar.handleResonate(btn));
    });

    modal.querySelector('.comment-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const input = form.querySelector('input');
      const content = input.value.trim();
      if (!content) return;

      try {
        const res = await App.api(`/api/posts/${post.id}/comments`, {
          method: 'POST',
          body: JSON.stringify({ content })
        });
        input.value = '';
        const commentsEl = modal.querySelector('.modal-comments');
        commentsEl.insertAdjacentHTML('beforeend', `
          <div class="comment">
            <strong><a href="#/profile/${res.comment.username}" style="color:inherit;text-decoration:none" onclick="PostModal.close()">${App.escapeHtml(res.comment.username)}</a></strong>
            ${App.escapeHtml(res.comment.content)}
            <span class="comment-time">${App.formatTime(res.comment.created_at)}</span>
          </div>
        `);
        App.updateNotifBadge();
      } catch (err) {
        console.error(err);
      }
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) this.close();
    });
  },

  close() {
    const modal = document.getElementById('postModal');
    modal.classList.add('hidden');
    modal.innerHTML = '';
  }
};
