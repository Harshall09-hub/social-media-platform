const MoodSelector = {
  moods: [
    { id: 'happy', emoji: '😊', label: 'Happy' },
    { id: 'chill', emoji: '😌', label: 'Chill' },
    { id: 'intense', emoji: '🔥', label: 'Intense' },
    { id: 'dreamy', emoji: '🌙', label: 'Dreamy' },
    { id: 'melancholy', emoji: '💜', label: 'Melancholy' },
    { id: 'energetic', emoji: '⚡', label: 'Energetic' },
  ],

  create(selectedId = 'chill') {
    return `
      <div class="mood-selector">
        ${this.moods.map(m => `
          <button class="mood-option ${m.id} ${m.id === selectedId ? 'selected' : ''}" data-mood="${m.id}" type="button">
            ${m.emoji} ${m.label}
          </button>
        `).join('')}
      </div>
    `;
  },

  setup(container, onChange) {
    container.querySelectorAll('.mood-option').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.mood-option').forEach(b => {
          b.classList.remove('selected');
        });
        btn.classList.add('selected');
        if (onChange) onChange(btn.dataset.mood);
      });
    });
  },

  getSelected(container) {
    const selected = container.querySelector('.mood-option.selected');
    return selected ? selected.dataset.mood : 'chill';
  }
};
