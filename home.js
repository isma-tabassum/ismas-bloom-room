(function () {
  const UPGRADES = [
    { id: 'coffee', name: 'Black Coffee (Beer Mug)', cost: 8, desc: 'Desk hotspot • +5 focus boost', x: 80, y: 58 },
    { id: 'books', name: 'Classic Hardcovers', cost: 10, desc: 'Desk hotspot • literary quote', x: 64, y: 54 },
    { id: 'journal', name: 'Green Journaling Kit', cost: 10, desc: 'Desk hotspot • quick thought', x: 68, y: 59 },
    { id: 'roses', name: 'Pink, Red & White Roses', cost: 12, desc: 'Sill hotspot • fresh bloom', x: 40, y: 50 },
    { id: 'vinyl', name: 'Taylor Swift Record Player', cost: 15, desc: 'Chair hotspot • spin 6 albums', x: 55, y: 72 }
  ];

  const JOJO_LINES = [
    'Jojo purrs softly on the sunlit sill 🤍',
    'Jojo blinks slowly. He approves of your posture.',
    'Jojo is waiting for raw chicken o’clock.',
    'Jojo judges your procrastination silently.'
  ];

  const TS_ALBUMS = ['Midnights', '1989', 'folklore', 'evermore', 'Red (TV)', 'Lover'];

  let jojoIdx = 0;
  let albumIdx = 0;
  let showHotspots = true;
  let lastVitalAction = null;
  let focusTimer = null;
  let focusSeconds = 25 * 60;
  let breatheTimer = null;

  function renderHome() {
    const root = document.getElementById('view-home');
    if (!root) return;
    const s = BloomApp.state;
    const today = BloomApp.getTodayKey();
    const unlockedCount = Object.values(s.upgrades).filter(Boolean).length;

    root.innerHTML = `
      <div class="home-top-grid">
        <!-- Room Viewport -->
        <div class="card room-card">
          <div class="room-stage" id="roomStage">
            <img src="assets/day-room.webp" alt="Isma's Day Room" class="room-img day" />
            <img src="assets/night-room.webp" alt="Isma's Night Room" class="room-img night" />
            <div class="room-badge" id="roomStatus">Doing well • Tap glowing dots</div>

            <!-- Core Hotspots -->
            <button class="hotspot ${showHotspots ? '' : 'hidden-dots'}" style="left:34%;top:53%;" data-spot="jojo" title="Pet Jojo"></button>
            <button class="hotspot ${showHotspots ? '' : 'hidden-dots'}" style="left:28%;top:28%;" data-spot="window" title="Toggle Day / Night"></button>
            <button class="hotspot ${showHotspots ? '' : 'hidden-dots'}" style="left:75%;top:30%;" data-spot="wall" title="2027 Motivation Wall"></button>
            <button class="hotspot ${showHotspots ? '' : 'hidden-dots'}" style="left:74%;top:57%;" data-spot="desk" title="Deep Work Timer"></button>

            <!-- Unlocked Upgrade Hotspots -->
            ${UPGRADES.filter(u => s.upgrades[u.id]).map(u => `
              <button class="hotspot ${showHotspots ? '' : 'hidden-dots'}" style="left:${u.x}%;top:${u.y}%;" data-spot="${u.id}" title="${u.name}"></button>
            `).join('')}
          </div>
          <div class="room-footer">
            <span id="roomCaption">✨ ${s.motivationNote}</span>
            <button class="pill-btn" id="toggleDotsBtn">${showHotspots ? 'Hide Dots' : 'Show Dots'}</button>
          </div>
        </div>

        <!-- Room Upgrades -->
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h3>Room Upgrades</h3>
            <span class="muted">${unlockedCount}/5</span>
          </div>
          <p class="muted" style="margin-top:4px;">Spend habit coins to activate cozy hotspots.</p>
          <div class="upgrade-list">
            ${UPGRADES.map(u => `
              <div class="upgrade-item">
                <div>
                  <strong>${u.name}</strong>
                  <small>${u.desc}</small>
                </div>
                ${s.upgrades[u.id]
                  ? `<span class="muted">Active ✓</span>`
                  : `<button class="pill-btn buy-upgrade" data-id="${u.id}">🪙 ${u.cost}</button>`
                }
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Daily Vitals -->
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center;">
          <h3>Daily Vitals</h3>
          <span class="muted">One-tap check-ins award +2 coins</span>
        </div>
        <div class="vitals-grid">
          ${Object.entries(s.vitals).map(([key, val]) => `
            <div class="vital-box">
              <div class="vital-head">
                <span style="text-transform:capitalize;">${key}</span>
                <strong>${val}%</strong>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${val}%"></div></div>
            </div>
          `).join('')}
        </div>
        <div class="quick-log-row">
          <button class="pill-btn quick-vital" data-key="hydration" data-amt="10">💧 +Glass Water</button>
          <button class="pill-btn quick-vital" data-key="nutrition" data-amt="12">🥗 +Protein Meal</button>
          <button class="pill-btn quick-vital" data-key="movement" data-amt="15">🏋️‍♀️ +Workout / Walk</button>
          <button class="pill-btn quick-vital" data-key="skincare" data-amt="15">✨ +Skincare</button>
          <button class="pill-btn quick-vital" data-key="deepwork" data-amt="15">💻 +Deep Work</button>
          <button class="pill-btn quick-vital" data-key="energy" data-amt="10">😴 +Rested</button>
          ${lastVitalAction ? `<button class="pill-btn" id="undoVitalBtn">↩ Undo</button>` : ''}
        </div>
      </div>

      <!-- Bottom Grid: Habits + Breathe & Heatmap -->
      <div class="home-bottom-grid">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h3>Daily Habits</h3>
            <span class="muted">${s.habits.filter(h => h.done).length}/${s.habits.length} done</span>
          </div>
          <div class="habit-list">
            ${s.habits.map(h => `
              <div class="habit-row ${h.done ? 'done' : ''}" data-hid="${h.id}">
                <span>${h.done ? '✅' : '⬜'} ${h.name}</span>
                <small class="muted">${h.done ? '+2 🪙' : 'Tap'}</small>
              </div>
            `).join('')}
          </div>
          <div class="habit-add-row">
            <input type="text" id="newHabitInput" class="text-input" placeholder="Add a new daily habit..." />
            <button class="primary-btn" id="addHabitBtn">+ Add</button>
          </div>
        </div>

        <div class="right-stack">
          <!-- Breathe Widget -->
          <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:16px;">
            <div>
              <h3>Breathe</h3>
              <p class="muted" id="breatheText">4s inhale • 4s exhale to reset.</p>
              <div style="margin-top:10px;display:flex;gap:8px;">
                <button class="pill-btn" id="startBreatheBtn">Start 1 min</button>
                <button class="pill-btn" id="stopBreatheBtn">Stop</button>
              </div>
            </div>
            <div class="breathe-circle" id="breatheCircle">Calm</div>
          </div>

          <!-- 12-Week Calendar Consistency Heatmap -->
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
              <h3>Consistency</h3>
              <span class="muted" id="hmReadout">Glowing gold square = Today (${today})</span>
            </div>
            ${buildHeatmapHTML(s.habitHistory, today)}
          </div>
        </div>
      </div>
    `;

    bindHomeEvents();
  }

  function buildHeatmapHTML(history, todayKey) {
    const today = new Date();
    const totalWeeks = 12;
    const endDow = (today.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
    const start = new Date(today);
    start.setDate(today.getDate() - ((totalWeeks - 1) * 7 + endDow));

    let colsHTML = '';
    let lastMonth = '';

    for (let w = 0; w < totalWeeks; w++) {
      const colStart = new Date(start);
      colStart.setDate(start.getDate() + w * 7);
      const mName = colStart.toLocaleDateString('en-US', { month: 'short' });
      const monthLabel = mName !== lastMonth ? mName : '';
      lastMonth = mName;

      let cells = '';
      for (let d = 0; d < 7; d++) {
        const cur = new Date(colStart);
        cur.setDate(colStart.getDate() + d);
        const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
        const count = history[key] || 0;
        const lvl = count === 0 ? '' : count <= 2 ? 'l1' : count <= 4 ? 'l2' : 'l3';
        const isToday = key === todayKey ? 'today' : '';
        const pretty = cur.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        cells += `<div class="hm-cell ${lvl} ${isToday}" data-info="${pretty} • ${count} habits"></div>`;
      }
      colsHTML += `<div class="hm-col"><div class="hm-month">${monthLabel}</div>${cells}</div>`;
    }

    return `
      <div class="heatmap-wrap">
        <div class="heatmap-days">
          <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span></span>
        </div>
        <div class="heatmap-cols">${colsHTML}</div>
      </div>
    `;
  }

  function bindHomeEvents() {
    const s = BloomApp.state;

    // Hotspots
    document.querySelectorAll('.hotspot').forEach(btn => {
      btn.onclick = () => {
        const spot = btn.dataset.spot;
        const badge = document.getElementById('roomStatus');
        if (spot === 'jojo') {
          badge.textContent = JOJO_LINES[jojoIdx++ % JOJO_LINES.length];
        } else if (spot === 'window') {
          BloomApp.toggleTheme();
        } else if (spot === 'wall') {
          const note = prompt('Pin a 2027 note to your Motivation Wall:', s.motivationNote);
          if (note && note.trim()) {
            s.motivationNote = note.trim();
            BloomApp.save();
            renderHome();
          }
        } else if (spot === 'desk') {
          if (focusTimer) {
            clearInterval(focusTimer); focusTimer = null; focusSeconds = 25 * 60;
            badge.textContent = 'Deep Work timer paused.';
          } else {
            badge.textContent = 'Deep Work: 25:00 started 💻';
            focusTimer = setInterval(() => {
              focusSeconds--;
              const m = String(Math.floor(focusSeconds / 60)).padStart(2, '0');
              const sec = String(focusSeconds % 60).padStart(2, '0');
              const b = document.getElementById('roomStatus');
              if (b) b.textContent = `Deep Work: ${m}:${sec} 💻`;
              if (focusSeconds <= 0) {
                clearInterval(focusTimer); focusTimer = null; focusSeconds = 25 * 60;
                BloomApp.addCoins(5, '25m Deep Work complete! +5 🪙');
              }
            }, 1000);
          }
        } else if (spot === 'vinyl') {
          const album = TS_ALBUMS[albumIdx++ % TS_ALBUMS.length];
          badge.textContent = `Now spinning: Taylor Swift — ${album} 🎶`;
        } else if (spot === 'coffee') {
          badge.textContent = 'Sipping black coffee from the beer mug ☕';
        } else if (spot === 'books') {
          badge.textContent = '“I am not afraid of storms, for I am learning how to sail my ship.”';
        } else if (spot === 'journal') {
          badge.textContent = 'Green journal open — ready for late-night verses 🪶';
        } else if (spot === 'roses') {
          badge.textContent = 'Fresh pink, red & white roses blooming on the sill 🌹';
        }
      };
    });

    document.getElementById('toggleDotsBtn').onclick = () => {
      showHotspots = !showHotspots;
      renderHome();
    };

    // Buy Upgrades
    document.querySelectorAll('.buy-upgrade').forEach(btn => {
      btn.onclick = () => {
        const up = UPGRADES.find(u => u.id === btn.dataset.id);
        if (!up) return;
        if (s.coins < up.cost) return BloomApp.toast(`Need ${up.cost} coins!`);
        s.upgrades[up.id] = true;
        BloomApp.addCoins(-up.cost, `Unlocked ${up.name}!`);
        renderHome();
      };
    });

    // Quick Vitals
    document.querySelectorAll('.quick-vital').forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.key;
        const amt = Number(btn.dataset.amt);
        const prev = s.vitals[key];
        s.vitals[key] = Math.min(100, prev + amt);
        lastVitalAction = { key, prev };
        BloomApp.addCoins(2, `+${amt}% ${key} (+2 🪙)`);
        renderHome();
      };
    });

    const undoBtn = document.getElementById('undoVitalBtn');
    if (undoBtn) {
      undoBtn.onclick = () => {
        if (!lastVitalAction) return;
        s.vitals[lastVitalAction.key] = lastVitalAction.prev;
        lastVitalAction = null;
        BloomApp.addCoins(-2, 'Undid last vital log');
        renderHome();
      };
    }

    // Habits
    document.querySelectorAll('.habit-row').forEach(row => {
      row.onclick = () => {
        const h = s.habits.find(x => x.id === row.dataset.hid);
        if (!h) return;
        h.done = !h.done;
        const today = BloomApp.getTodayKey();
        s.habitHistory[today] = s.habits.filter(x => x.done).length;
        BloomApp.addCoins(h.done ? 2 : -2, h.done ? 'Habit done! +2 🪙' : 'Habit unchecked');
        renderHome();
      };
    });

    document.getElementById('addHabitBtn').onclick = () => {
      const inp = document.getElementById('newHabitInput');
      const val = inp.value.trim();
      if (!val) return;
      s.habits.push({ id: 'h' + Date.now(), name: val, done: false });
      BloomApp.save();
      renderHome();
    };

    // Breathe
    document.getElementById('startBreatheBtn').onclick = () => {
      clearInterval(breatheTimer);
      const circle = document.getElementById('breatheCircle');
      const txt = document.getElementById('breatheText');
      let inhale = true;
      const step = () => {
        circle.classList.toggle('inhale', inhale);
        circle.textContent = inhale ? 'Inhale' : 'Exhale';
        txt.textContent = inhale ? 'Breathe in slowly...' : 'Let your shoulders drop...';
        inhale = !inhale;
      };
      step();
      breatheTimer = setInterval(step, 4000);
    };
    document.getElementById('stopBreatheBtn').onclick = () => {
      clearInterval(breatheTimer);
      const circle = document.getElementById('breatheCircle');
      if (circle) { circle.classList.remove('inhale'); circle.textContent = 'Calm'; }
    };

    // Heatmap hover/tap readout
    document.querySelectorAll('.hm-cell').forEach(cell => {
      const show = () => {
        const el = document.getElementById('hmReadout');
        if (el) el.textContent = cell.dataset.info;
      };
      cell.onmouseenter = show;
      cell.onclick = show;
    });
  }

  document.addEventListener('DOMContentLoaded', renderHome);
})();