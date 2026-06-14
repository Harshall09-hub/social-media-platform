const ResonanceBar = {
  types: ['fire', 'love', 'calm', 'energy', 'dream'],

  create(post, compact = false) {
    const counts = {
      fire: post.fire_count || 0,
      love: post.love_count || 0,
      calm: post.calm_count || 0,
      energy: post.energy_count || 0,
      dream: post.dream_count || 0
    };

    return `
      <div class="resonance-bar" data-post-id="${post.id}">
        ${this.types.map(type => {
          const isActive = post.user_resonance_type === type;
          const emoji = App.getResonanceEmoji(type);
          const color = App.getResonanceColor(type);
          const count = counts[type];
          return `
            <button class="resonance-btn ${isActive ? 'active ' + type : ''}" data-type="${type}" data-post-id="${post.id}" title="${type.charAt(0).toUpperCase() + type.slice(1)}" style="${isActive ? 'color:' + color : ''}">
              ${emoji}
              <span class="resonance-count" data-type="${type}">${count || ''}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  },

  async handleResonate(btn) {
    const postId = btn.dataset.postId;
    const type = btn.dataset.type;
    const bar = btn.closest('.resonance-bar');

    btn.style.pointerEvents = 'none';

    try {
      if (btn.classList.contains('active')) {
        await App.api(`/api/posts/${postId}/resonate`, { method: 'DELETE' });
        btn.classList.remove('active', type);
        btn.style.color = '';
        this.updateCount(bar, type, -1);
      } else {
        await App.api(`/api/posts/${postId}/resonate`, {
          method: 'POST',
          body: JSON.stringify({ type })
        });

        bar.querySelectorAll('.resonance-btn').forEach(b => {
          b.classList.remove('active', b.dataset.type);
          b.style.color = '';
        });
        bar.querySelectorAll('.resonance-btn').forEach(b => {
          const oldType = b.dataset.type;
          const oldIsActive = b.dataset.wasActive;
        });

        const prevActive = bar.querySelector('.resonance-btn.active');
        if (prevActive) {
          const prevType = prevActive.dataset.type;
          this.updateCount(bar, prevType, -1);
        }

        btn.classList.add('active', type);
        btn.style.color = App.getResonanceColor(type);
        this.updateCount(bar, type, 1);

        this.burstEffect(btn);
      }

      App.updateNotifBadge();
    } catch (err) {
      console.error('Resonance error:', err);
    } finally {
      btn.style.pointerEvents = 'auto';
    }
  },

  updateCount(bar, type, delta) {
    const countEl = bar.querySelector(`.resonance-count[data-type="${type}"]`);
    if (countEl) {
      const current = parseInt(countEl.textContent) || 0;
      const newCount = Math.max(0, current + delta);
      countEl.textContent = newCount || '';
      countEl.classList.remove('updated');
      void countEl.offsetWidth;
      countEl.classList.add('updated');
    }
  },

  burstEffect(btn) {
    const emojis = ['🔥', '💜', '🌊', '⚡', '🌙', '✨', '💫'];
    for (let i = 0; i < 6; i++) {
      const el = document.createElement('span');
      el.className = 'resonance-burst';
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      const angle = (Math.PI * 2 * i) / 6;
      el.style.setProperty('--dx', `${Math.cos(angle) * 40}px`);
      el.style.setProperty('--dy', `${Math.sin(angle) * 40}px`);
      el.style.left = '50%';
      el.style.top = '50%';
      btn.appendChild(el);
      setTimeout(() => el.remove(), 600);
    }
  }
};
