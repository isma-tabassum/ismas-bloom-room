(function () {
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const DEFAULT_PLANNER = {
    goals: [
      { id: 'g1', cat: 'Academics & AI/ML', title: 'Keep 9+ SPI & Bioimpedance Seminar', cur: 2, target: 6, unit: 'milestones' },
      { id: 'g2', cat: 'Career & Abroad', title: 'Summer 2027 Internship & MSc Prep', cur: 1, target: 5, unit: 'apps' },
      { id: 'g3', cat: 'Reading & Writing', title: 'Read 24 Books in 2027', cur: 0, target: 24, unit: 'books' },
      { id: 'g4', cat: 'Fitness & Cooking', title: '150 Gym / Active Days', cur: 12, target: 150, unit: 'days' }
    ],
    vision: [
      { id: 'v1', type: 'quote', text: 'Soft mornings, sharp mind, and a passport full of stamps.' },
      { id: 'v2', type: 'quote', text: '2027: Articulate, grounded, and unapologetically ambitious.' }
    ],
    weekTasks: [
      { id: 'w1', day: 'Mon', time: '09:00', text: 'Deep Work: Bioimpedance', done: false },
      { id: 'w2', day: 'Wed', time: '18:00', text: 'Gym + Leg Day', done: false },
      { id: 'w3', day: 'Fri', time: '20:00', text: 'Poetry & French review', done: false }
    ],
    trips: [
      { id: 't1', name: 'Summer 2027 Research Abroad', date: '2027-05-15', packed: 2, total: 8, note: 'Passport, SOP, laptop, cozy cardigan' },
      { id: 't2', name: 'Varanasi Break with Jojo', date: '2027-01-10', packed: 4, total: 6, note: 'Books, skincare, gifts for home' }
    ]
  };

  function ensureState() {
    if (!BloomApp.state.planner) {
      BloomApp.state.planner = structuredClone(DEFAULT_PLANNER);
      BloomApp.save();
    }
    return BloomApp.state.planner;
  }

  function daysUntil(dateStr) {
    const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
    return diff >= 0 ? `${diff} days to go` : 'Completed ✨';
  }

  function compressImage(file, cb) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 500;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function parseQuickTask(input) {
    const dayMap = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
    let day = 'Mon';
    let time = '';
    let text = input.trim();

    const dayMatch = text.match(/\b(mon|tue|wed|thu|fri|sat|sun)(day|sday|nesday|rsday|urday)?\b/i);
    if (dayMatch) {
      day = dayMap[dayMatch[1].toLowerCase()];
      text = text.replace(dayMatch[0], '').trim();
    }
    const timeMatch = text.match(/\b(\d{1,2}(:\d{2})?\s?(am|pm)?)\b/i);
    if (timeMatch) {
      time = timeMatch[0];
      text = text.replace(timeMatch[0], '').trim();
    }
    return { id: 'w' + Date.now(), day, time, text: text || input.trim(), done: false };
  }

  function renderPlanner() {
    const root = document.getElementById('view-planner');
    if (!root) return;
    const p = ensureState();

    root.innerHTML = `
      <!-- 1. 2027 Year Board -->
      <div class="card planner-section">
        <div class="section-head">
          <div>
            <h2>The 2027 Year Board</h2>
            <p class="muted">One small step at a time.</p>
          </div>
          <button class="primary-btn" id="addGoalBtn">+ Add Goal</button>
        </div>
        <div class="goals-grid">
          ${p.goals.map(g => {
            const pct = Math.min(100, Math.round((g.cur / Math.max(1, g.target)) * 100));
            return `
              <div class="goal-card">
                <div class="goal-ring" style="--pct:${pct}%" data-label="${pct}%"></div>
                <div style="flex:1;min-width:0;">
                  <span class="lex-tag">${g.cat}</span>
                  <div style="font-weight:600;font-size:0.9rem;margin:2px 0;">${g.title}</div>
                  <div class="muted" style="font-size:0.78rem;">${g.cur} / ${g.target} ${g.unit}</div>
                  <div style="margin-top:6px;display:flex;gap:6px;">
                    <button class="pill-btn goal-step" data-id="${g.id}" data-d="1" style="padding:3px 9px;">+1</button>
                    <button class="pill-btn goal-step" data-id="${g.id}" data-d="-1" style="padding:3px 9px;">−1</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- 2. Weekly Planner -->
      <div class="card planner-section">
        <div class="section-head">
          <div>
            <h2>Your Week</h2>
            <p class="muted">Type naturally like <em>"lab thu 2pm"</em> or <em>"gym mon 7am"</em>.</p>
          </div>
        </div>
        <div class="habit-add-row" style="margin-top:0;">
          <input type="text" id="quickWeekInput" class="text-input" placeholder='e.g. "Bioimpedance reading tue 5pm"' />
          <button class="primary-btn" id="quickWeekBtn">Add</button>
        </div>
        <div class="week-grid">
          ${DAYS.map(d => {
            const items = p.weekTasks.filter(t => t.day === d);
            return `
              <div class="day-col">
                <div class="day-col-head">${d}</div>
                ${items.map(t => `
                  <div class="week-item ${t.done ? 'done' : ''}" data-wid="${t.id}">
                    <span>${t.time ? `<strong>${t.time}</strong> ` : ''}${t.text}</span>
                    <span class="del-week" data-del="${t.id}" title="Remove">×</span>
                  </div>
                `).join('')}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- 3. Custom 2027 Vision Board -->
      <div class="card planner-section">
        <div class="section-head">
          <div>
            <h2>2027 Vision Board</h2>
            <p class="muted">Upload your own aesthetic photos or pin mantras.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <label class="primary-btn" style="cursor:pointer;">
              🖼️ + Photo
              <input type="file" id="visionUpload" accept="image/*" hidden />
            </label>
            <button class="pill-btn" id="addVisionQuoteBtn">✨ + Quote Tile</button>
          </div>
        </div>
        <div class="vision-grid">
          ${p.vision.map(v => `
            <div class="vision-tile">
              ${v.type === 'img'
                ? `<img src="${v.src}" alt="Vision tile" />`
                : `<div class="vision-quote">${v.text}</div>`
              }
              <button class="tile-del" data-vid="${v.id}" title="Remove">×</button>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 4. Trip & Dream Board -->
      <div class="card">
        <div class="section-head">
          <div>
            <h2>Trips & Getaways</h2>
            <p class="muted">Countdowns, packing progress, and dream destinations.</p>
          </div>
          <button class="primary-btn" id="addTripBtn">+ Add Trip</button>
        </div>
        <div class="trips-grid">
          ${p.trips.map(t => `
            <div class="trip-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div>
                  <div class="serif" style="font-size:1.35rem;">${t.name}</div>
                  <div class="muted">${t.date}</div>
                </div>
                <span class="trip-days">${daysUntil(t.date)}</span>
              </div>
              <p class="muted">${t.note}</p>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="muted">Packed: <strong>${t.packed}/${t.total}</strong></span>
                <button class="pill-btn pack-step" data-tid="${t.id}" style="padding:4px 10px;">+1 Packed</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    bindPlannerEvents(p);
  }

  function bindPlannerEvents(p) {
    document.querySelectorAll('.goal-step').forEach(btn => {
      btn.onclick = () => {
        const g = p.goals.find(x => x.id === btn.dataset.id);
        if (!g) return;
        const d = Number(btn.dataset.d);
        g.cur = Math.max(0, Math.min(g.target, g.cur + d));
        BloomApp.addCoins(d > 0 ? 3 : 0, d > 0 ? 'Goal progress logged! +3 🪙' : 'Updated goal');
        renderPlanner();
      };
    });

    document.getElementById('addGoalBtn').onclick = () => {
      const title = prompt('Goal title:');
      if (!title) return;
      const cat = prompt('Category (e.g. Academics, Career, Fitness, Reading):', 'Growth') || 'Growth';
      const target = Number(prompt('Target number (e.g. 12):', '10')) || 10;
      const unit = prompt('Unit (e.g. books, milestones, sessions):', 'steps') || 'steps';
      p.goals.push({ id: 'g' + Date.now(), cat, title: title.trim(), cur: 0, target, unit });
      BloomApp.save();
      renderPlanner();
    };

    const addWeek = () => {
      const inp = document.getElementById('quickWeekInput');
      if (!inp.value.trim()) return;
      p.weekTasks.push(parseQuickTask(inp.value));
      BloomApp.save();
      renderPlanner();
    };
    document.getElementById('quickWeekBtn').onclick = addWeek;
    document.getElementById('quickWeekInput').onkeydown = (e) => { if (e.key === 'Enter') addWeek(); };

    document.querySelectorAll('.week-item').forEach(el => {
      el.onclick = (e) => {
        if (e.target.dataset.del) {
          p.weekTasks = p.weekTasks.filter(t => t.id !== e.target.dataset.del);
          BloomApp.save();
          return renderPlanner();
        }
        const t = p.weekTasks.find(x => x.id === el.dataset.wid);
        if (!t) return;
        t.done = !t.done;
        BloomApp.addCoins(t.done ? 2 : -2, t.done ? 'Task done! +2 🪙' : 'Task unchecked');
        renderPlanner();
      };
    });

    document.getElementById('visionUpload').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      compressImage(file, (src) => {
        p.vision.unshift({ id: 'v' + Date.now(), type: 'img', src });
        BloomApp.save();
        BloomApp.toast('Added photo to your 2027 Vision Board!');
        renderPlanner();
      });
    };

    document.getElementById('addVisionQuoteBtn').onclick = () => {
      const text = prompt('Write a 2027 mantra or quote:');
      if (!text) return;
      p.vision.unshift({ id: 'v' + Date.now(), type: 'quote', text: text.trim() });
      BloomApp.save();
      renderPlanner();
    };

    document.querySelectorAll('.tile-del').forEach(btn => {
      btn.onclick = () => {
        p.vision = p.vision.filter(v => v.id !== btn.dataset.vid);
        BloomApp.save();
        renderPlanner();
      };
    });

    document.getElementById('addTripBtn').onclick = () => {
      const name = prompt('Destination / Trip name:');
      if (!name) return;
      const date = prompt('Date (YYYY-MM-DD):', '2027-06-01') || '2027-06-01';
      const note = prompt('Quick packing or itinerary note:') || '';
      p.trips.push({ id: 't' + Date.now(), name: name.trim(), date, packed: 0, total: 6, note });
      BloomApp.save();
      renderPlanner();
    };

    document.querySelectorAll('.pack-step').forEach(btn => {
      btn.onclick = () => {
        const t = p.trips.find(x => x.id === btn.dataset.tid);
        if (!t) return;
        t.packed = Math.min(t.total, t.packed + 1);
        BloomApp.save();
        renderPlanner();
      };
    });
  }

  document.addEventListener('DOMContentLoaded', renderPlanner);
})();