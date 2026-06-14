const FeedPage = {
  currentMood: 'all',

  async render(main) {
    main.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-pulse"></i> Loading feed...</div>';

    try {
      const data = await App.api('/api/posts/feed');
      this.renderFeed(main, data.posts);
    } catch {
      main.innerHTML = '<div class="empty-state"><p>Failed to load feed</p></div>';
    }
  },

  renderFeed(main, posts) {
    main.innerHTML = `
      <div class="create-post card">
        <textarea id="postCaption" placeholder="What's your vibe?" rows="2"></textarea>
        <div class="create-post-controls">
          <label for="postImage">
            <i class="fas fa-image"></i> Photo
          </label>
          <input type="file" id="postImage" accept="image/*">
          <div id="moodSelectorCreate">${MoodSelector.create('happy')}</div>
          <img id="imagePreview" class="image-preview">
          <button id="submitPost" class="btn" disabled>Post</button>
        </div>
      </div>
      <div class="mood-filter-bar" id="moodFilterBar">
        <button class="mood-filter-pill active all" data-mood="all">All Vibes</button>
        <button class="mood-filter-pill" data-mood="happy">😊 Happy</button>
        <button class="mood-filter-pill" data-mood="chill">😌 Chill</button>
        <button class="mood-filter-pill" data-mood="intense">🔥 Intense</button>
        <button class="mood-filter-pill" data-mood="dreamy">🌙 Dreamy</button>
        <button class="mood-filter-pill" data-mood="melancholy">💜 Melancholy</button>
        <button class="mood-filter-pill" data-mood="energetic">⚡ Energetic</button>
      </div>
      <div id="feedPosts"></div>
    `;

    MoodSelector.setup(document.getElementById('moodSelectorCreate'));
    this.setupCreatePost();
    this.setupMoodFilter(posts);

    const feedEl = document.getElementById('feedPosts');
    this.renderPosts(feedEl, posts);
  },

  renderPosts(container, posts) {
    const filtered = this.currentMood === 'all'
      ? posts
      : posts.filter(p => p.mood === this.currentMood);

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-camera"></i>
          <h3>No posts in this vibe</h3>
          <p>Try a different mood filter or check back later.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(post => PostCard.create(post)).join('');

    container.querySelectorAll('.resonance-btn').forEach(btn => {
      btn.addEventListener('click', () => ResonanceBar.handleResonate(btn));
    });

    container.querySelectorAll('.comment-form').forEach(form => {
      form.addEventListener('submit', (e) => PostCard.handleComment(e, form));
    });

    container.querySelectorAll('.post-comments-link').forEach(link => {
      link.addEventListener('click', () => {
        const section = link.nextElementSibling;
        if (section) {
          section.style.display = section.style.display === 'none' ? 'block' : 'none';
        }
      });
    });

    container.querySelectorAll('.post-image, .view-modal-btn').forEach(el => {
      el.addEventListener('click', () => {
        const postId = el.dataset.postId || el.closest('.post-card')?.dataset?.postId;
        if (postId) PostModal.open(postId);
      });
    });
  },

  setupMoodFilter(allPosts) {
    const pills = document.querySelectorAll('.mood-filter-pill');
    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.currentMood = pill.dataset.mood;
        const feedEl = document.getElementById('feedPosts');
        this.renderPosts(feedEl, allPosts);
      });
    });
  },

  async setupCreatePost() {
    const caption = document.getElementById('postCaption');
    const imageInput = document.getElementById('postImage');
    const preview = document.getElementById('imagePreview');
    const submitBtn = document.getElementById('submitPost');

    imageInput.addEventListener('change', () => {
      const file = imageInput.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          preview.src = e.target.result;
          preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
        submitBtn.disabled = false;
      } else {
        preview.style.display = 'none';
        submitBtn.disabled = true;
      }
    });

    caption.addEventListener('input', () => {
      const hasFile = imageInput.files.length > 0;
      submitBtn.disabled = !hasFile;
    });

    submitBtn.addEventListener('click', async () => {
      const file = imageInput.files[0];
      if (!file) return;

      const mood = MoodSelector.getSelected(document.getElementById('moodSelectorCreate'));

      const formData = new FormData();
      formData.append('image', file);
      formData.append('caption', caption.value);
      formData.append('mood', mood);

      submitBtn.disabled = true;
      submitBtn.textContent = 'Posting...';

      try {
        await App.api('/api/posts', {
          method: 'POST',
          body: formData
        });
        caption.value = '';
        imageInput.value = '';
        preview.style.display = 'none';
        App.navigate('#/feed');
      } catch (err) {
        alert('Failed to post: ' + err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Post';
      }
    });
  }
};
