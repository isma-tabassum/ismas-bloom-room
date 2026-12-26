const STORAGE_KEY = 'ismas_bloom_room_2027_v1';

const DEFAULT_STATE = {
  theme: 'light',
  coins: 30,
  drinkRitual: 'Chai or iced coffee today?',
  motivationNote: '2027: Become deeply articulate, build with purpose, and bloom softly.',
  upgrades: { coffee: false, books: false, journal: false, roses: false, vinyl: false },
  vitals: { energy: 76, nutrition: 64, hydration: 52, movement: 40, skincare: 80, deepwork: 55 },
  habits: [
    { id: 'h1', name: 'Gym / 8k Steps', done: false },
    { id: 'h2', name: 'High-Protein PG Meal', done: false },
    { id: 'h3', name: '8 Glasses Water', done: false },
    { id: 'h4', name: 'AM/PM Skincare', done: false },
    { id: 'h5', name: '2h Deep Work (AI/ML)', done: false },
    { id: 'h6', name: 'Read 15 Pages', done: false }
  ],
  habitHistory: {}, // { 'YYYY-MM-DD': completedCount }
  lastHabitDate: '',
  mind: {
    frIndex: 0,
    enIndex: 0,
    frLearned: [],
    enMastered: [],
    customWords: [], // { lang, word, meaning, example }
    lexicon: [],     // saved favorites
    quoteMode: 'literary', // 'literary' | 'shayari'
    quoteIndex: 0,
    reflections: {}  // { 'YYYY-MM-DD': { gratitude: '', highlight: '' } }
  }
};

window.BloomApp = {
  state: null,
  audioCtx: null,
  activeSound: null,
  soundNode: null,

  getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      this.state = {
        ...DEFAULT_STATE,
        ...parsed,
        upgrades: { ...DEFAULT_STATE.upgrades, ...(parsed.upgrades || {}) },
        vitals: { ...DEFAULT_STATE.vitals, ...(parsed.vitals || {}) },
        mind: { ...DEFAULT_STATE.mind, ...(parsed.mind || {}) }
      };
    } catch {
      this.state = structuredClone(DEFAULT_STATE);
    }

    // Reset daily habit checkboxes automatically on a new day
    const today = this.getTodayKey();
    if (this.state.lastHabitDate !== today) {
      this.state.habits.forEach(h => (h.done = false));
      this.state.lastHabitDate = today;
      this.save();
    }
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    const coinEl = document.getElementById('coinCount');
    if (coinEl) coinEl.textContent = this.state.coins;
  },

  addCoins(amount, message) {
    this.state.coins = Math.max(0, this.state.coins + amount);
    this.save();
    if (message) this.toast(message);
  },

  toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  },

  applyTheme() {
    document.documentElement.setAttribute('data-theme', this.state.theme);
    const btn = document.getElementById('themeToggle');
    if (btn) {
      btn.textContent = this.state.theme === 'dark' ? '☀️ Day Mode' : '🌙 Night Mode';
    }
  },

  toggleTheme() {
    this.state.theme = this.state.theme === 'light' ? 'dark' : 'light';
    this.save();
    this.applyTheme();
    window.dispatchEvent(new CustomEvent('bloom:themechange'));
  },

  toggleAmbient(type) {
    const rainBtn = document.getElementById('rainBtn');
    const fireBtn = document.getElementById('fireBtn');

    if (this.soundNode) {
      try { this.soundNode.stop(); } catch {}
      this.soundNode = null;
    }

    if (this.activeSound === type) {
      this.activeSound = null;
      rainBtn.classList.remove('active');
      fireBtn.classList.remove('active');
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!this.audioCtx) this.audioCtx = new AudioCtx();
    const ctx = this.audioCtx;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= type === 'fire' ? 1.8 : 0.9;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = type === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.value = type === 'rain' ? 900 : 280;

    const gain = ctx.createGain();
    gain.gain.value = 0.08;

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start();

    this.soundNode = noise;
    this.activeSound = type;
    rainBtn.classList.toggle('active', type === 'rain');
    fireBtn.classList.toggle('active', type === 'fire');
  },

  initShell() {
    this.load();
    this.applyTheme();
    document.getElementById('coinCount').textContent = this.state.coins;

    // Live greeting & date
    const now = new Date();
    const hr = now.getHours();
    const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    document.getElementById('greetingText').textContent = `${greet}, Isma`;
    document.getElementById('dateEyebrow').textContent =
      `ISMA'S BLOOM ROOM • ${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}`;

    // Drink ritual cycle
    const rituals = ['☕ Chai or iced coffee today?', '🍵 Spiced milk chai', '🧊 Vietnamese iced coffee', '🥛 Sattu boost', '🌙 Night skincare & wind-down'];
    const drinkBtn = document.getElementById('drinkRitualBtn');
    drinkBtn.textContent = this.state.drinkRitual;
    drinkBtn.onclick = () => {
      const idx = (rituals.indexOf(this.state.drinkRitual) + 1) % rituals.length;
      this.state.drinkRitual = rituals[idx];
      drinkBtn.textContent = this.state.drinkRitual;
      this.save();
    };

    // Theme & Audio
    document.getElementById('themeToggle').onclick = () => this.toggleTheme();
    document.getElementById('rainBtn').onclick = () => this.toggleAmbient('rain');
    document.getElementById('fireBtn').onclick = () => this.toggleAmbient('fire');

    // Tab Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`view-${btn.dataset.tab}`).classList.add('active');
      };
    });

    // Backup Export / Import
    const modal = document.getElementById('backupModal');
    document.getElementById('backupBtn').onclick = () => modal.classList.remove('hidden');
    document.getElementById('closeBackupBtn').onclick = () => modal.classList.add('hidden');
    document.getElementById('exportDataBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ismas-bloom-room-backup-${this.getTodayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.toast('Backup downloaded!');
    };
    document.getElementById('importDataInput').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          localStorage.setItem(STORAGE_KEY, reader.result);
          location.reload();
        } catch {
          this.toast('Invalid backup file.');
        }
      };
      reader.readAsText(file);
    };
  }
};

document.addEventListener('DOMContentLoaded', () => BloomApp.initShell());