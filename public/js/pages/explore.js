const ExplorePage = {
  async render(main) {
    main.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-pulse"></i> Loading constellation...</div>';

    try {
      const data = await App.api('/api/posts/explore');
      this.renderExplore(main, data.posts);
    } catch {
      main.innerHTML = '<div class="empty-state"><p>Failed to load explore page</p></div>';
    }
  },

  renderExplore(main, posts) {
    main.innerHTML = `
      <div class="search-bar">
        <i class="fas fa-search"></i>
        <input type="text" id="searchInput" placeholder="Search users...">
        <div class="search-results" id="searchResults"></div>
      </div>
      <div id="exploreContent"></div>
    `;

    this.setupSearch();

    const exploreEl = document.getElementById('exploreContent');

    if (posts.length === 0) {
      exploreEl.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-compass"></i>
          <h3>No posts yet</h3>
          <p>Be the first to share something!</p>
        </div>
      `;
      return;
    }

    const moodOrder = ['happy', 'chill', 'intense', 'dreamy', 'melancholy', 'energetic'];
    const moodNames = { happy: 'Happy', chill: 'Chill', intense: 'Intense', dreamy: 'Dreamy', melancholy: 'Melancholy', energetic: 'Energetic' };
    const moodEmojis = { happy: '😊', chill: '😌', intense: '🔥', dreamy: '🌙', melancholy: '💜', energetic: '⚡' };

    const grouped = {};
    for (const mood of moodOrder) {
      const moodPosts = posts.filter(p => p.mood === mood);
      if (moodPosts.length > 0) {
        grouped[mood] = moodPosts;
      }
    }

    if (Object.keys(grouped).length === 0) {
      exploreEl.innerHTML = `
        <div class="explore-grid">
          ${posts.map(post => `
            <div class="explore-item" data-post-id="${post.id}">
              <img src="${post.image}" alt="Post">
              <div class="explore-overlay">
                <span><i class="fas fa-fire"></i> ${post.total_resonance || 0}</span>
                <span><i class="fas fa-comment"></i> ${post.comment_count}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      exploreEl.innerHTML = Object.entries(grouped).map(([mood, moodPosts]) => `
        <div class="mood-constellation">
          <div class="mood-section">
            <div class="mood-section-header" style="background:var(--mood-${mood}-grad)">
              <span class="mood-emoji">${moodEmojis[mood]}</span>
              ${moodNames[mood]}
              <span class="mood-count">${moodPosts.length} ${moodPosts.length === 1 ? 'post' : 'posts'}</span>
            </div>
            <div class="mood-section-content">
              ${moodPosts.map(post => `
                <div class="explore-item" data-post-id="${post.id}">
                  <img src="${post.image}" alt="Post">
                  <div class="explore-overlay">
                    <span><i class="fas fa-fire"></i> ${post.total_resonance || 0}</span>
                    <span><i class="fas fa-comment"></i> ${post.comment_count}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `).join('');
    }

    exploreEl.querySelectorAll('.explore-item').forEach(item => {
      item.addEventListener('click', () => {
        PostModal.open(item.dataset.postId);
      });
    });
  },

  setupSearch() {
    let timeout;
    const input = document.getElementById('searchInput');
    const results = document.getElementById('searchResults');

    input.addEventListener('input', () => {
      clearTimeout(timeout);
      const q = input.value.trim();

      if (q.length === 0) {
        results.style.display = 'none';
        return;
      }

      timeout = setTimeout(async () => {
        try {
          const data = await App.api(`/api/users/search?q=${encodeURIComponent(q)}`);
          if (data.users.length === 0) {
            results.innerHTML = '<div class="search-result-item" style="color:var(--text-muted)">No users found</div>';
          } else {
            results.innerHTML = data.users.map(user => `
              <a class="search-result-item" href="#/profile/${user.username}">
                <img src="${user.avatar || ''}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23333%22 width=%22100%22 height=%22100%22/><text fill=%22%23fff%22 font-size=%2250%22 x=%2250%22 y=%2265%22 text-anchor=%22middle%22>${user.username[0].toUpperCase()}</text></svg>'">
                <div>
                  <strong>${App.escapeHtml(user.username)}</strong>
                  <div style="font-size:0.8rem;color:var(--text-muted)">${App.escapeHtml(user.display_name)}</div>
                </div>
              </a>
            `).join('');
          }
          results.style.display = 'block';
        } catch {
          results.style.display = 'none';
        }
      }, 300);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-bar')) {
        results.style.display = 'none';
      }
    });
  }
};
