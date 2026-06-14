const ProfilePage = {
  async render(main, username) {
    main.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-pulse"></i> Loading profile...</div>';

    try {
      const data = await App.api(`/api/users/${username}`);

      const postsData = await App.api('/api/posts/explore');
      const userPosts = postsData.posts.filter(p => p.user_id === data.user.id);

      this.renderProfile(main, data, userPosts);
    } catch {
      main.innerHTML = '<div class="empty-state"><p>User not found</p></div>';
    }
  },

  renderProfile(main, data, posts) {
    const { user, stats, isFollowing } = data;
    const isOwnProfile = App.currentUser && App.currentUser.username === user.username;
    const moodAura = user.mood_aura || 'chill';

    const moodNames = { happy: 'Happy', chill: 'Chill', intense: 'Intense', dreamy: 'Dreamy', melancholy: 'Melancholy', energetic: 'Energetic' };
    const moodEmojis = { happy: '😊', chill: '😌', intense: '🔥', dreamy: '🌙', melancholy: '💜', energetic: '⚡' };

    const breakdownMap = {};
    if (stats.resonanceBreakdown) {
      stats.resonanceBreakdown.forEach(r => { breakdownMap[r.type] = r.count; });
    }
    const totalRes = stats.totalResonances || 0;

    const moodDist = stats.moodDistribution || [];
    const totalPosts = stats.postCount || 1;
    const moodColors = { happy: '#FFD93D', chill: '#6BCB77', intense: '#FF6B6B', dreamy: '#A66CFF', melancholy: '#9B59B6', energetic: '#00D2FF' };

    main.innerHTML = `
      <div class="profile-aurora ${moodAura}">
        <div class="profile-header-content">
          <img class="profile-avatar" src="${user.avatar || ''}" alt="${user.username}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23333%22 width=%22100%22 height=%22100%22/><text fill=%22%23fff%22 font-size=%2250%22 x=%2250%22 y=%2265%22 text-anchor=%22middle%22>${user.username[0].toUpperCase()}</text></svg>'">
          <div class="profile-info" style="color:white">
            <h2>${App.escapeHtml(user.username)}</h2>
            <div class="display-name" style="color:rgba(255,255,255,0.8)">${App.escapeHtml(user.display_name || '')}</div>
            <div class="bio" style="color:rgba(255,255,255,0.7)">${App.escapeHtml(user.bio || '')}</div>
          </div>
        </div>
      </div>

      <div class="card" style="padding:20px;margin-top:0">
        <div class="profile-stats">
          <span><strong>${stats.postCount}</strong> posts</span>
          <span><strong>${stats.followerCount}</strong> followers</span>
          <span><strong>${stats.followingCount}</strong> following</span>
          <span><strong>${totalRes}</strong> resonances</span>
        </div>

        ${moodDist.length > 0 ? `
          <div style="margin-top:12px">
            <div style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:6px">Mood Distribution</div>
            <div class="mood-distribution-bar">
              ${moodDist.map(m => `
                <div class="mood-segment ${m.mood}" style="width:${(m.count / totalPosts) * 100}%"></div>
              `).join('')}
            </div>
            <div class="mood-distribution-labels">
              ${moodDist.map(m => `
                <span class="mood-label">${moodEmojis[m.mood] || ''} ${moodNames[m.mood] || m.mood} (${m.count})</span>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="profile-actions" id="profileActions">
          ${isOwnProfile ? '<button class="btn-edit" id="editProfileBtn">Edit Profile</button>' : ''}
          ${!isOwnProfile ? `<button class="btn-follow ${isFollowing ? 'following' : ''}" id="followBtn">${isFollowing ? 'Following' : 'Follow'}</button>` : ''}
        </div>

        ${isOwnProfile ? `
          <div id="editProfileForm" style="display:none;margin-top:16px">
            <div class="form-group">
              <input type="text" id="editDisplayName" placeholder="Display Name" value="${App.escapeHtml(user.display_name)}">
            </div>
            <div class="form-group">
              <textarea id="editBio" placeholder="Bio">${App.escapeHtml(user.bio || '')}</textarea>
            </div>
            <button class="btn-primary" id="saveProfileBtn" style="width:auto;padding:8px 24px">Save</button>
            <button class="btn-edit" id="cancelEditBtn" style="margin-left:8px">Cancel</button>
          </div>
        ` : ''}
      </div>

      <div class="profile-posts" style="margin-top:4px">
        ${posts.length === 0 ? '<div class="empty-state" style="grid-column:1/-1"><p>No posts yet</p></div>' : ''}
        ${posts.map(post => `
          <div class="profile-post" data-post-id="${post.id}">
            <img src="${post.image}" alt="Post">
            <div class="mood-border" style="border:2px solid ${moodColors[post.mood] || 'transparent'};opacity:0.5"></div>
          </div>
        `).join('')}
      </div>
    `;

    this.setupEvents(isOwnProfile, user, isFollowing);
  },

  setupEvents(isOwnProfile, user, isFollowing) {
    if (isOwnProfile) {
      const editBtn = document.getElementById('editProfileBtn');
      const editForm = document.getElementById('editProfileForm');
      const saveBtn = document.getElementById('saveProfileBtn');
      const cancelBtn = document.getElementById('cancelEditBtn');

      editBtn?.addEventListener('click', () => {
        editForm.style.display = 'block';
      });

      cancelBtn?.addEventListener('click', () => {
        editForm.style.display = 'none';
      });

      saveBtn?.addEventListener('click', async () => {
        const display_name = document.getElementById('editDisplayName').value;
        const bio = document.getElementById('editBio').value;

        try {
          const data = await App.api('/api/users/profile', {
            method: 'PUT',
            body: JSON.stringify({ display_name, bio })
          });
          App.currentUser = data.user;
          App.navigate('#/profile/me');
        } catch (err) {
          alert('Failed to update profile: ' + err.message);
        }
      });
    } else {
      const followBtn = document.getElementById('followBtn');
      if (!followBtn) return;

      followBtn.addEventListener('click', async () => {
        const isCurrentlyFollowing = followBtn.classList.contains('following');

        try {
          if (isCurrentlyFollowing) {
            await App.api(`/api/users/${user.id}/follow`, { method: 'DELETE' });
            followBtn.textContent = 'Follow';
            followBtn.classList.remove('following');
          } else {
            await App.api(`/api/users/${user.id}/follow`, { method: 'POST' });
            followBtn.textContent = 'Following';
            followBtn.classList.add('following');
          }
        } catch (err) {
          alert('Failed: ' + err.message);
        }
      });
    }

    document.querySelectorAll('.profile-post').forEach(el => {
      el.addEventListener('click', () => {
        PostModal.open(el.dataset.postId);
      });
    });
  }
};
