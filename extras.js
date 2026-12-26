(function () {
  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const DOT_COLORS = ['#4F8A6B', '#B85D6E', '#C48A3B', '#6A5D9E', '#3E7C87', '#9E5A4F'];

  let calYear = 2027, calMonth = 0;
  let dotYear = 2027, dotMonth = 0;
  let orchardAngle = 0.35;
  let selectedTreeId = null;
  let hitTargets = [];

  // Deterministic meadow details (grass tufts & tiny wildflowers)
  const MEADOW_DETAILS = Array.from({ length: 65 }, (_, i) => {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = 0.14 + Math.sqrt((i + 1) / 68) * 0.8;
    return { a, r, flower: i % 5 === 0, color: i % 10 === 0 ? '#F2B8C6' : '#FAF4F0' };
  });

  function ensureExtras() {
    if (!BloomApp.state.calEvents) {
      BloomApp.state.calEvents = {
        '2027-01-15': ['Erasmus EMAI Deadline'],
        '2027-01-31': ['Revolut Dubai Deadline']
      };
    }
    if (!BloomApp.state.habitDots) BloomApp.state.habitDots = {};
    return BloomApp.state;
  }

  /* =========================================================
     1. TRUE SEPARATE PAGE + MATCHING SIDEBAR BUTTON
  ========================================================= */
  function getAllViews() {
    return Array.from(document.querySelectorAll('[id^="view-"]'));
  }

  function ensureOrchardTab() {
    const nav = document.querySelector('.sidebar-nav') || document.querySelector('.sidebar nav');
    const main = document.querySelector('.main-area');
    if (!nav || !main) return;

    if (!document.getElementById('view-orchard')) {
      const sec = document.createElement('section');
      sec.id = 'view-orchard';
      sec.className = 'view hidden';
      sec.style.display = 'none';
      main.appendChild(sec);
    }

    if (!document.getElementById('navOrchardBtn')) {
      // Clone an existing nav button so font, icon, and padding match 100%
      const template = nav.querySelector('.nav-btn');
      const btn = template ? template.cloneNode(true) : document.createElement('button');
      btn.id = 'navOrchardBtn';
      btn.className = 'nav-btn';
      btn.dataset.tab = 'orchard';

      const spans = btn.querySelectorAll('span, small');
      if (spans.length >= 2) {
        spans[0].textContent = '🌳';
        spans[1].textContent = 'Orchard';
      } else {
        btn.innerHTML = '<span>🌳</span><span>Orchard</span>';
      }
      nav.appendChild(btn);

      // Clicking Orchard hides every other view cleanly
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        getAllViews().forEach(v => {
          const isOrchard = v.id === 'view-orchard';
          v.classList.toggle('hidden', !isOrchard);
          v.style.display = isOrchard ? 'block' : 'none';
        });
        window.scrollTo({ top: 0, behavior: 'instant' });
        renderOrchardView();
      });

      // Clicking any other sidebar tab hides Orchard and restores native display
      document.querySelectorAll('.nav-btn').forEach(other => {
        if (other.id !== 'navOrchardBtn') {
          other.addEventListener('click', () => {
            const ov = document.getElementById('view-orchard');
            if (ov) { ov.classList.add('hidden'); ov.style.display = 'none'; }
            getAllViews().forEach(v => {
              if (v.id !== 'view-orchard') v.style.display = '';
            });
          });
        }
      });
    }
  }

  /* =========================================================
     2. FULL MONTHLY CALENDAR (2027 Tab)
  ========================================================= */
  function renderMonthlyCalendar() {
    const planner = document.getElementById('view-planner');
    if (!planner) return;
    ensureExtras();

    let card = document.getElementById('monthlyCalCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'monthlyCalCard';
      card.className = 'card planner-section';
      planner.prepend(card);
    }

    const firstDay = new Date(calYear, calMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prevMonthDays = new Date(calYear, calMonth, 0).getDate();
    const todayKey = BloomApp.getTodayKey();

    let cellsHTML = '';
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
      let y = calYear, m = calMonth, d, other = false;
      if (i < startOffset) {
        d = prevMonthDays - startOffset + i + 1; m = calMonth - 1;
        if (m < 0) { m = 11; y--; } other = true;
      } else if (i >= startOffset + daysInMonth) {
        d = i - (startOffset + daysInMonth) + 1; m = calMonth + 1;
        if (m > 11) { m = 0; y++; } other = true;
      } else {
        d = i - startOffset + 1;
      }

      const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const evs = BloomApp.state.calEvents[key] || [];
      cellsHTML += `
        <div class="cal-cell ${other ? 'other-month' : ''} ${key === todayKey ? 'is-today' : ''}" data-date="${key}">
          <span class="cal-num">${d}</span>
          ${evs.map((ev, idx) => `<div class="cal-pill" data-evdate="${key}" data-evidx="${idx}" title="Click to remove">${ev}</div>`).join('')}
        </div>
      `;
    }

    card.innerHTML = `
      <div class="cal-header">
        <div>
          <h2 style="font-size:1.8rem;">${MONTHS[calMonth]} ${calYear}</h2>
          <p class="muted">Click any date to add an event • Click an event pill to remove it.</p>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <button class="pill-btn" id="calPrevBtn">‹</button>
          <button class="pill-btn" id="calTodayBtn">Today</button>
          <button class="pill-btn" id="calNextBtn">›</button>
          <button class="primary-btn" id="calAddBtn">+ Add Event</button>
        </div>
      </div>
      <div class="cal-weekdays">
        <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
      </div>
      <div class="cal-grid">${cellsHTML}</div>
    `;

    card.querySelector('#calPrevBtn').onclick = () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderMonthlyCalendar(); };
    card.querySelector('#calNextBtn').onclick = () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderMonthlyCalendar(); };
    card.querySelector('#calTodayBtn').onclick = () => { const n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); renderMonthlyCalendar(); };
    card.querySelector('#calAddBtn').onclick = () => {
      const date = prompt('Date (YYYY-MM-DD):', `${calYear}-${String(calMonth + 1).padStart(2, '0')}-01`);
      if (!date) return;
      const title = prompt('Event name:');
      if (!title) return;
      BloomApp.state.calEvents[date] = BloomApp.state.calEvents[date] || [];
      BloomApp.state.calEvents[date].push(title.trim());
      BloomApp.save(); renderMonthlyCalendar();
    };
    card.querySelectorAll('.cal-cell').forEach(cell => {
      cell.onclick = (e) => {
        const pill = e.target.closest('.cal-pill');
        if (pill) {
          BloomApp.state.calEvents[pill.dataset.evdate].splice(Number(pill.dataset.evidx), 1);
          BloomApp.save(); return renderMonthlyCalendar();
        }
        const date = cell.dataset.date;
        const title = prompt(`Add event for ${date}:`);
        if (!title) return;
        BloomApp.state.calEvents[date] = BloomApp.state.calEvents[date] || [];
        BloomApp.state.calEvents[date].push(title.trim());
        BloomApp.save(); renderMonthlyCalendar();
      };
    });
  }

  /* =========================================================
     3. 31-DAY HABIT DOT GRID (2027 Tab)
  ========================================================= */
  function renderHabitDotGrid() {
    const planner = document.getElementById('view-planner');
    if (!planner) return;
    ensureExtras();

    let card = document.getElementById('habitDotCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'habitDotCard';
      card.className = 'card planner-section';
      const cal = document.getElementById('monthlyCalCard');
      if (cal) cal.after(card); else planner.prepend(card);
    }

    const daysInMonth = new Date(dotYear, dotMonth + 1, 0).getDate();
    const ymKey = `${dotYear}-${String(dotMonth + 1).padStart(2, '0')}`;
    const monthData = BloomApp.state.habitDots[ymKey] || {};
    const habits = BloomApp.state.habits || [];

    const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => `<th>${i + 1}</th>`).join('');
    const rowsHTML = habits.map((h, hIdx) => {
      const color = DOT_COLORS[hIdx % DOT_COLORS.length];
      const filledDays = monthData[h.id] || [];
      const dots = Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        return `<td class="dot-cell"><span class="habit-dot ${filledDays.includes(day) ? 'filled' : ''}" style="--dot-color:${color}" data-hid="${h.id}" data-day="${day}"></span></td>`;
      }).join('');
      return `<tr><td class="dot-habit-name">${h.name}</td>${dots}</tr>`;
    }).join('');

    card.innerHTML = `
      <div class="cal-header">
        <div>
          <h2>Habit Tracker — ${MONTHS[dotMonth]} ${dotYear}</h2>
          <p class="muted">Tap any circle to fill it in • Every dot grows your Orchard trees.</p>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="pill-btn" id="dotPrevBtn">‹ Prev</button>
          <button class="pill-btn" id="dotNextBtn">Next ›</button>
        </div>
      </div>
      <div class="dot-grid-wrap">
        <table class="dot-table">
          <thead><tr><th>Habit</th>${dayHeaders}</tr></thead>
          <tbody>${rowsHTML}</tbody>
        </table>
      </div>
    `;

    card.querySelector('#dotPrevBtn').onclick = () => { dotMonth--; if (dotMonth < 0) { dotMonth = 11; dotYear--; } renderHabitDotGrid(); };
    card.querySelector('#dotNextBtn').onclick = () => { dotMonth++; if (dotMonth > 11) { dotMonth = 0; dotYear++; } renderHabitDotGrid(); };
    card.querySelectorAll('.habit-dot').forEach(dot => {
      dot.onclick = () => {
        const hid = dot.dataset.hid, day = Number(dot.dataset.day);
        BloomApp.state.habitDots[ymKey] = BloomApp.state.habitDots[ymKey] || {};
        const arr = BloomApp.state.habitDots[ymKey][hid] || [];
        const idx = arr.indexOf(day);
        if (idx >= 0) arr.splice(idx, 1);
        else { arr.push(day); BloomApp.addCoins(1, 'Habit dot logged! +1 🪙'); }
        BloomApp.state.habitDots[ymKey][hid] = arr;
        BloomApp.save(); renderHabitDotGrid();
      };
    });
  }

  /* =========================================================
     4. 3D-PROJECTED CANVAS ORCHARD
  ========================================================= */
  function getHabitTotalDays(hid) {
    const dots = BloomApp.state.habitDots || {};
    let total = 0;
    Object.values(dots).forEach(m => { if (Array.isArray(m[hid])) total += m[hid].length; });
    const h = (BloomApp.state.habits || []).find(x => x.id === hid);
    if (h && h.done) total += 1;
    return total;
  }

  function getTreeStage(days) {
    if (days >= 20) return 'Ancient Grove';
    if (days >= 12) return 'Blooming Canopy';
    if (days >= 5) return 'Young Blossom';
    if (days >= 1) return 'Sprouting Sapling';
    return 'Seedling';
  }

  function drawOrchardCanvas() {
    const canvas = document.getElementById('orchardCanvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;
    const cx = W / 2;
    const cy = H * 0.62;
    const R = Math.min(W * 0.34, 215);
    const tilt = 0.44;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    ctx.clearRect(0, 0, W, H);

    // 1. Soft Island Drop Shadow
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 26, R * 1.03, R * tilt * 1.04, 0, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(110, 58, 68, 0.14)';
    ctx.fill();
    ctx.restore();

    // 2. 3D Earth Rim
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, R, R * tilt, 0, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#4E362B' : '#9B7B65';
    ctx.fill();
    ctx.restore();

    // 3. Meadow Top Surface (Warm Sage that pairs with Blush Pink)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, R, R * tilt, 0, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.15, R * 0.1, cx, cy, R);
    if (isDark) {
      grad.addColorStop(0, '#536E52');
      grad.addColorStop(1, '#304532');
    } else {
      grad.addColorStop(0, '#C5D8A8');
      grad.addColorStop(0.65, '#A2BC84');
      grad.addColorStop(1, '#87A36C');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(250,244,240,0.65)';
    ctx.stroke();
    ctx.restore();

    // Helper to project polar (r, angle) on island to 2D screen (x, y)
    const proj = (rNorm, angleOffset) => {
      const a = angleOffset + orchardAngle;
      return {
        x: cx + Math.cos(a) * R * rNorm,
        y: cy + Math.sin(a) * R * tilt * rNorm,
        depth: Math.sin(a) * rNorm
      };
    };

    // 4. Rotating Pond
    const pondPos = proj(0.32, 0.8);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(pondPos.x, pondPos.y, R * 0.19, R * 0.19 * tilt, 0, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#3F6B78' : '#A9CDD4';
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(250,244,240,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // 5. Rotating Grass Tufts & Wildflowers
    MEADOW_DETAILS.forEach(d => {
      const p = proj(d.r, d.a);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 1.5, p.y - 4);
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 1.5, p.y - 3.5);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(72,98,55,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (d.flower) {
        ctx.beginPath();
        ctx.arc(p.x, p.y - 4.5, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.fill();
      }
    });

    // 6. Place & Depth-Sort Habit Trees
    const habits = (BloomApp.state.habits || []).slice(0, 7);
    const treeObjs = habits.map((h, i) => {
      const angle = (i / Math.max(1, habits.length)) * Math.PI * 2;
      const rNorm = i % 2 === 0 ? 0.68 : 0.54;
      const p = proj(rNorm, angle);
      return { habit: h, days: getHabitTotalDays(h.id), x: p.x, y: p.y, depth: p.depth };
    });
    treeObjs.sort((a, b) => a.depth - b.depth);

    hitTargets = [];

    // 7. Draw Trees + Clean Pill Labels
    treeObjs.forEach(t => {
      const scale = Math.min(1.38, 0.78 + t.days * 0.032);
      const isSelected = selectedTreeId === t.habit.id;

      // Ground shadow
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 2, 18 * scale, 8 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? 'rgba(0,0,0,0.38)' : 'rgba(55, 78, 42, 0.24)';
      ctx.fill();

      // Trunk
      const trunkH = 26 * scale;
      ctx.fillStyle = '#7A543E';
      ctx.beginPath();
      ctx.moveTo(t.x - 3.5 * scale, t.y + 1);
      ctx.lineTo(t.x + 3.5 * scale, t.y + 1);
      ctx.lineTo(t.x + 2 * scale, t.y - trunkH);
      ctx.lineTo(t.x - 2 * scale, t.y - trunkH);
      ctx.closePath();
      ctx.fill();

      // Layered Painterly Canopy
      const topY = t.y - trunkH - 12 * scale;
      const puffs = [
        { dx: -11, dy: 4, r: 12, c: isDark ? '#3F6641' : '#6A945E' },
        { dx: 11, dy: 4, r: 12, c: isDark ? '#2E4F32' : '#537C4B' },
        { dx: 0, dy: -5, r: 15, c: isDark ? '#4E7A4E' : '#7AA86B' },
        { dx: -4, dy: -9, r: 9, c: isDark ? '#5E8C5B' : '#94BD82' }
      ];
      puffs.forEach(pf => {
        ctx.beginPath();
        ctx.arc(t.x + pf.dx * scale, topY + pf.dy * scale, pf.r * scale, 0, Math.PI * 2);
        ctx.fillStyle = pf.c;
        ctx.fill();
      });

      // Pink Blossoms as tree grows (or subtle bud at 1+ days)
      if (t.days >= 1) {
        const blossoms = t.days >= 10
          ? [[-8, -6], [7, -4], [0, -13], [-12, 3], [11, 2], [2, 3]]
          : [[-6, -6], [6, -3], [0, -11]];
        blossoms.forEach(([bx, by], idx) => {
          ctx.beginPath();
          ctx.arc(t.x + bx * scale, topY + by * scale, 2.5 * scale, 0, Math.PI * 2);
          ctx.fillStyle = idx % 2 === 0 ? '#F4B6C2' : '#FAF4F0';
          ctx.fill();
        });
      }

      // Selection ring
      if (isSelected) {
        ctx.beginPath();
        ctx.ellipse(t.x, t.y + 2, 22 * scale, 10 * scale, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#B85D6E';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Floating Label Pill
      const label = `${t.habit.name.slice(0, 15)} • ${t.days}`;
      ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const tw = ctx.measureText(label).width;
      const pw = tw + 16;
      const ph = 20;
      const px = t.x - pw / 2;
      const py = topY - 22 * scale - ph;

      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(38, 26, 29, 0.92)' : 'rgba(250, 244, 240, 0.94)';
      ctx.strokeStyle = isSelected ? '#B85D6E' : (isDark ? 'rgba(217,138,146,0.35)' : 'rgba(140,74,86,0.22)');
      ctx.lineWidth = isSelected ? 1.6 : 1;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isDark ? '#FAF4F0' : '#3A2326';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, t.x, py + ph / 2 + 0.5);
      ctx.restore();

      hitTargets.push({
        id: t.habit.id,
        x1: t.x - Math.max(pw / 2, 22 * scale),
        x2: t.x + Math.max(pw / 2, 22 * scale),
        y1: py,
        y2: t.y + 10
      });
    });
  }

  function renderOrchardView() {
    const view = document.getElementById('view-orchard');
    if (!view) return;
    ensureExtras();

    const habits = BloomApp.state.habits || [];
    let totalDotDays = 0;
    habits.forEach(h => { totalDotDays += getHabitTotalDays(h.id); });

    const histTotal = Object.values(BloomApp.state.habitHistory || {}).reduce((a, b) => a + b, 0);
    const xp = (BloomApp.state.coins || 0) * 10 + (totalDotDays + histTotal) * 25;
    const level = Math.floor(xp / 350) + 1;
    const ranks = ['Seedling', 'Sprout', 'Sapling', 'Garden', 'Meadow', 'Orchard', 'Grove', 'Sanctuary'];
    const rank = ranks[Math.min(ranks.length - 1, level - 1)];
    const xpIntoLevel = xp % 350;
    const pct = Math.round((xpIntoLevel / 350) * 100);

    const conSquares = Array.from({ length: 64 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (63 - i));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const count = (BloomApp.state.habitHistory || {})[key] || 0;
      const lvl = count >= 5 ? 'l4' : count >= 3 ? 'l3' : count >= 2 ? 'l2' : count >= 1 ? 'l1' : '';
      return `<div class="con-sq ${lvl}" title="${key}: ${count} habits"></div>`;
    }).join('');

    let popHTML = '';
    if (selectedTreeId) {
      const th = habits.find(x => x.id === selectedTreeId);
      if (th) {
        const d = getHabitTotalDays(th.id);
        popHTML = `
          <div class="tree-popover">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>${th.name}</strong>
              <button class="pill-btn" id="closeTreePop" style="padding:1px 7px;font-size:0.7rem;">×</button>
            </div>
            <div class="muted" style="font-size:0.78rem;">Stage: <strong>${getTreeStage(d)}</strong> • ${d} days kept</div>
            <button class="primary-btn" id="waterTreeBtn" style="padding:6px 10px;font-size:0.78rem;">
              💧 Water Tree Today (+1 🪙)
            </button>
          </div>
        `;
      }
    }

    view.innerHTML = `
      <div class="orchard-hero" id="orchardHero">
        <div class="orchard-overlay-top">
          <div>
            <h2 style="font-size:2.1rem;line-height:1;">Orchard</h2>
            <p class="muted" style="max-width:340px;margin-top:4px;font-size:0.82rem;">
              Every habit is a tree. Drag to spin your meadow; tap any tree to water it.
            </p>
          </div>
          <span class="pill-btn" style="pointer-events:auto;">Level ${level}, ${rank} • ${xp.toLocaleString()} XP</span>
        </div>

        <canvas id="orchardCanvas"></canvas>
        ${popHTML}

        <div class="orchard-controls">
          <button class="pill-btn" id="rotLeftBtn" title="Rotate Left">↺</button>
          <button class="pill-btn" id="rotResetBtn" title="Reset View">Reset</button>
          <button class="pill-btn" id="rotRightBtn" title="Rotate Right">↻</button>
        </div>
      </div>

      <div class="orchard-bottom">
        <div class="card">
          <div class="muted" style="font-size:0.8rem;">Level ${level}, ${rank}</div>
          <div class="xp-big">${xp.toLocaleString()} XP</div>
          <div class="muted" style="font-size:0.78rem;margin-bottom:10px;">${350 - xpIntoLevel} XP to next level</div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <p class="muted" style="font-size:0.76rem;margin-top:10px;">
            Trees sprout pink blossoms from <strong>Day 1</strong> and bloom into a full canopy at <strong>10+ days</strong>.
          </p>
        </div>
        <div class="card">
          <h3 style="font-size:1.3rem;">Consistency</h3>
          <p class="muted" style="font-size:0.78rem;">Share of habits kept over the last 64 days</p>
          <div class="consistency-grid">${conSquares}</div>
        </div>
      </div>
    `;

    drawOrchardCanvas();

    // Drag to spin + Click to select tree
    const canvas = view.querySelector('#orchardCanvas');
    let dragging = false, moved = false, startX = 0, startAngle = orchardAngle;

    canvas.onpointerdown = (e) => {
      dragging = true; moved = false; startX = e.clientX; startAngle = orchardAngle;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      orchardAngle = startAngle + dx * 0.008;
      drawOrchardCanvas();
    };
    canvas.onpointerup = (e) => {
      dragging = false;
      if (!moved) {
        const r = canvas.getBoundingClientRect();
        const mx = e.clientX - r.left;
        const my = e.clientY - r.top;
        // Check front-most tree first
        const hit = [...hitTargets].reverse().find(t => mx >= t.x1 && mx <= t.x2 && my >= t.y1 && my <= t.y2);
        selectedTreeId = hit ? hit.id : null;
        renderOrchardView();
      }
    };

    view.querySelector('#rotLeftBtn').onclick = () => { orchardAngle -= 0.45; drawOrchardCanvas(); };
    view.querySelector('#rotRightBtn').onclick = () => { orchardAngle += 0.45; drawOrchardCanvas(); };
    view.querySelector('#rotResetBtn').onclick = () => { orchardAngle = 0.35; drawOrchardCanvas(); };

    view.querySelector('#closeTreePop')?.addEventListener('click', () => {
      selectedTreeId = null; renderOrchardView();
    });

    view.querySelector('#waterTreeBtn')?.addEventListener('click', () => {
      const now = new Date();
      const ymKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const day = now.getDate();
      BloomApp.state.habitDots[ymKey] = BloomApp.state.habitDots[ymKey] || {};
      const arr = BloomApp.state.habitDots[ymKey][selectedTreeId] || [];
      if (!arr.includes(day)) {
        arr.push(day);
        BloomApp.state.habitDots[ymKey][selectedTreeId] = arr;
        BloomApp.addCoins(1, 'Watered your tree! +1 🪙');
        BloomApp.save();
        renderOrchardView();
      } else {
        BloomApp.toast('Already watered today! 🌱');
      }
    });
  }

  /* =========================================================
     INIT
  ========================================================= */
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      ensureOrchardTab();
      renderMonthlyCalendar();
      renderHabitDotGrid();
    }, 60);

    window.addEventListener('resize', () => {
      if (document.getElementById('view-orchard')?.style.display === 'block') {
        drawOrchardCanvas();
      }
    });

    const planner = document.getElementById('view-planner');
    if (planner) {
      new MutationObserver(() => {
        if (!document.getElementById('monthlyCalCard')) renderMonthlyCalendar();
        if (!document.getElementById('habitDotCard')) renderHabitDotGrid();
      }).observe(planner, { childList: true });
    }
  });
})();