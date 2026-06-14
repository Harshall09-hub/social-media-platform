const PostCard = {
  create(post) {
    const moodColors = { happy: '#FFD93D', chill: '#6BCB77', intense: '#FF6B6B', dreamy: '#A66CFF', melancholy: '#9B59B6', energetic: '#00D2FF' };
    const moodNames = { happy: 'Happy', chill: 'Chill', intense: 'Intense', dreamy: 'Dreamy', melancholy: 'Melancholy', energetic: 'Energetic' };

    return `
      <div class="post-card" data-post-id="${post.id}" style="animation-delay:${Math.random() * 0.2}s">
        <div class="post-header">
          <img class="post-avatar" src="${post.avatar || ''}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23333%22 width=%22100%22 height=%22100%22/><text fill=%22%23fff%22 font-size=%2250%22 x=%2250%22 y=%2265%22 text-anchor=%22middle%22>${post.username[0].toUpperCase()}</text></svg>'">
          <a class="post-username" href="#/profile/${post.username}">${App.escapeHtml(post.username)}</a>
          ${post.mood ? `<span class="post-mood-badge ${post.mood}">${App.getMoodEmoji(post.mood)} ${moodNames[post.mood] || post.mood}</span>` : ''}
          <span class="post-time">${App.formatTime(post.created_at)}</span>
        </div>
        <img class="post-image view-modal-btn" data-post-id="${post.id}" src="${post.image}" alt="Post image" style="border-top:2px solid ${moodColors[post.mood] || 'transparent'}">
        ${ResonanceBar.create(post)}
        <div class="post-caption">
          <strong><a href="#/profile/${post.username}" style="color:inherit;text-decoration:none">${App.escapeHtml(post.username)}</a></strong>
          ${App.escapeHtml(post.caption || '')}
        </div>
        <div class="post-comments-link">View all ${post.comment_count} comments</div>
        <div class="post-comments-section" style="display:none" id="comments-${post.id}"></div>
        <form class="comment-form">
          <input type="text" placeholder="Add a comment..." autocomplete="off">
          <button type="submit">Post</button>
        </form>
      </div>
    `;
  },

  async handleComment(e, form) {
    e.preventDefault();
    const input = form.querySelector('input');
    const content = input.value.trim();
    if (!content) return;

    const postCard = form.closest('.post-card');
    const postId = postCard.dataset.postId;

    try {
      const data = await App.api(`/api/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content })
      });

      input.value = '';

      const commentsSection = postCard.querySelector('.post-comments-section');
      const commentHtml = `
        <div class="comment">
          <strong><a href="#/profile/${data.comment.username}" style="color:inherit;text-decoration:none">${App.escapeHtml(data.comment.username)}</a></strong>
          ${App.escapeHtml(data.comment.content)}
          <span class="comment-time">${App.formatTime(data.comment.created_at)}</span>
        </div>
      `;
      commentsSection.insertAdjacentHTML('beforeend', commentHtml);
      commentsSection.style.display = 'block';

      const link = postCard.querySelector('.post-comments-link');
      const match = link.textContent.match(/(\d+)/);
      if (match) {
        const count = parseInt(match[1]) + 1;
        link.textContent = `View all ${count} comments`;
      }

      App.updateNotifBadge();
    } catch (err) {
      console.error('Comment error:', err);
    }
  }
};
