(function () {
  /* =========================================================
     1. FLOATING POMODORO FOCUS MODE (Desk Hotspot)
  ========================================================= */
  let pomoTotal = 25 * 60;
  let pomoLeft = 25 * 60;
  let pomoTimer = null;
  const CIRCUMFERENCE = 2 * Math.PI * 72;

  function playGentleChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + i * 0.18 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 1.1);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.18);
        osc.stop(ctx.currentTime + i * 0.18 + 1.15);
      });
    } catch {}
  }

  function updatePomoUI() {
    const timeEl = document.getElementById('pomoTime');
    const progEl = document.getElementById('pomoProgress');
    const btnEl = document.getElementById('pomoStartBtn');
    if (!timeEl || !progEl) return;

    const m = String(Math.floor(pomoLeft / 60)).padStart(2, '0');
    const s = String(pomoLeft % 60).padStart(2, '0');
    timeEl.textContent = `${m}:${s}`;
    const offset = CIRCUMFERENCE * (1 - pomoLeft / Math.max(1, pomoTotal));
    progEl.style.strokeDashoffset = offset;
    if (btnEl) btnEl.textContent = pomoTimer ? 'Pause' : 'Start Focus';
  }

  function ensurePomoModal() {
    if (document.getElementById('pomoModal')) return;
    const el = document.createElement('div');
    el.id = 'pomoModal';
    el.className = 'modal-backdrop hidden';
    el.innerHTML = `
      <div class="modal-card pomo-card">
        <div style="width:100%;display:flex;justify-content:space-between;align-items:center;">
          <span class="lex-tag">💻 Deep Work Studio</span>
          <button class="pill-btn" id="closePomoBtn" style="padding:3px 10px;">×</button>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="pill-btn pomo-preset active" data-min="25">25m</button>
          <button class="pill-btn pomo-preset" data-min="50">50m</button>
          <button class="pill-btn pomo-preset" data-min="5">5m Break</button>
        </div>
        <div class="pomo-ring-wrap">
          <svg class="pomo-svg" viewBox="0 0 170 170">
            <circle class="pomo-track" cx="85" cy="85" r="72"></circle>
            <circle class="pomo-progress" id="pomoProgress" cx="85" cy="85" r="72"
              stroke-dasharray="${CIRCUMFERENCE}" stroke-dashoffset="0"></circle>
          </svg>
          <div class="pomo-time" id="pomoTime">25:00</div>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="primary-btn" id="pomoStartBtn">Start Focus</button>
          <button class="pill-btn" id="pomoResetBtn">Reset</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    document.getElementById('closePomoBtn').onclick = () => el.classList.add('hidden');
    el.onclick = (e) => { if (e.target === el) el.classList.add('hidden'); };

    el.querySelectorAll('.pomo-preset').forEach(btn => {
      btn.onclick = () => {
        clearInterval(pomoTimer); pomoTimer = null;
        el.querySelectorAll('.pomo-preset').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        pomoTotal = Number(btn.dataset.min) * 60;
        pomoLeft = pomoTotal;
        updatePomoUI();
      };
    });

    document.getElementById('pomoStartBtn').onclick = () => {
      if (pomoTimer) {
        clearInterval(pomoTimer); pomoTimer = null;
        return updatePomoUI();
      }
      pomoTimer = setInterval(() => {
        pomoLeft--;
        updatePomoUI();
        if (pomoLeft <= 0) {
          clearInterval(pomoTimer); pomoTimer = null;
          playGentleChime();
          BloomApp.addCoins(5, 'Focus session complete! +5 🪙');
          pomoLeft = pomoTotal;
          updatePomoUI();
        }
      }, 1000);
      updatePomoUI();
    };

    document.getElementById('pomoResetBtn').onclick = () => {
      clearInterval(pomoTimer); pomoTimer = null;
      pomoLeft = pomoTotal;
      updatePomoUI();
    };
  }

  /* =========================================================
     2. DRAG-AND-DROP WEEKLY PLANNER (2027 Tab)
  ========================================================= */
  let draggedTaskId = null;

  function enableWeeklyDragDrop() {
    const plannerView = document.getElementById('view-planner');
    if (!plannerView) return;

    plannerView.querySelectorAll('.week-item').forEach(item => {
      if (item.dataset.dndReady) return;
      item.dataset.dndReady = '1';
      item.setAttribute('draggable', 'true');

      item.addEventListener('dragstart', (e) => {
        draggedTaskId = item.dataset.wid;
        item.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
        plannerView.querySelectorAll('.day-col').forEach(c => c.classList.remove('drag-over'));
      });
    });

    plannerView.querySelectorAll('.day-col').forEach(col => {
      if (col.dataset.dndReady) return;
      col.dataset.dndReady = '1';

      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (!draggedTaskId) return;

        const targetDay = col.querySelector('.day-col-head')?.textContent.trim();
        const tasks = BloomApp.state.planner?.weekTasks || [];
        const task = tasks.find(t => t.id === draggedTaskId);
        if (task && targetDay && task.day !== targetDay) {
          task.day = targetDay;
          BloomApp.save();
          const el = plannerView.querySelector(`.week-item[data-wid="${draggedTaskId}"]`);
          if (el) col.appendChild(el);
          BloomApp.toast(`Moved to ${targetDay}`);
        }
        draggedTaskId = null;
      });
    });
  }

  /* =========================================================
     3. 3D FLASHCARDS & 5-WORD QUIZ (Mind Tab)
  ========================================================= */
  const STUDY_POOL = [
    { lang: 'fr', word: 'Bonjour', phonetic: 'bohn-zhoor', meaning: 'Hello / Good morning', example: 'Bonjour, comment allez-vous ?' },
    { lang: 'fr', word: 'Merci beaucoup', phonetic: 'mehr-see boh-koo', meaning: 'Thank you very much', example: 'Merci beaucoup pour votre aide.' },
    { lang: 'fr', word: "S'il vous plaît", phonetic: 'seel voo pleh', meaning: 'Please (formal)', example: "Un café noir, s'il vous plaît." },
    { lang: 'fr', word: 'Enchanté(e)', phonetic: 'ahn-shahn-tay', meaning: 'Nice to meet you', example: 'Je suis Isma, enchantée !' },
    { lang: 'fr', word: 'Je voudrais', phonetic: 'zhuh voo-dreh', meaning: 'I would like', example: 'Je voudrais lire ce livre.' },
    { lang: 'fr', word: 'À bientôt', phonetic: 'ah byehn-toh', meaning: 'See you soon', example: 'Au revoir et à bientôt !' },
    { lang: 'en', word: 'Pellucid', phonetic: 'puh-LOO-sid', meaning: 'Translucently clear in style or meaning.', example: 'Her pellucid prose made it effortless.' },
    { lang: 'en', word: 'Cogent', phonetic: 'KOH-junt', meaning: 'Clear, logical, and convincing.', example: 'She offered a cogent critique.' },
    { lang: 'en', word: 'Perspicacious', phonetic: 'pur-spi-KAY-shus', meaning: 'Having ready insight and understanding.', example: 'A perspicacious observer notices details.' },
    { lang: 'en', word: 'Laconic', phonetic: 'luh-KON-ik', meaning: 'Using very few words; concise.', example: 'His laconic reply carried weight.' },
    { lang: 'en', word: 'Equanimity', phonetic: 'ee-kwuh-NIM-ih-tee', meaning: 'Mental calmness under pressure.', example: 'She met the viva with equanimity.' },
    { lang: 'en', word: 'Erudite', phonetic: 'ER-yoo-dyte', meaning: 'Having or showing great scholarly knowledge.', example: 'An erudite overview of biosignals.' }
  ];

  let studyMode = 'flip'; // 'flip' | 'quiz'
  let flipIdx = 0;
  let quizQuestions = [];
  let quizStep = 0;
  let quizScore = 0;

  function getDeck() {
    const custom = BloomApp.state.mind?.customWords || [];
    return [...STUDY_POOL, ...custom];
  }

  function injectStudyLauncher() {
    const mindView = document.getElementById('view-mind');
    if (!mindView || mindView.querySelector('#studyLaunchBar')) return;

    const bar = document.createElement('div');
    bar.id = 'studyLaunchBar';
    bar.className = 'card study-bar';
    bar.innerHTML = `
      <div>
        <span class="lex-tag">🎴 Active Recall Studio</span>
        <p class="muted" style="margin-top:2px;">Flip 3D flashcards or take a 5-word quiz to earn +5 🪙.</p>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="pill-btn" id="openFlipBtn">🎴 3D Flashcards</button>
        <button class="primary-btn" id="openQuizBtn">⚡ 5-Word Quiz (+5 🪙)</button>
      </div>
    `;
    mindView.prepend(bar);

    bar.querySelector('#openFlipBtn').onclick = () => { studyMode = 'flip'; openStudyModal(); };
    bar.querySelector('#openQuizBtn').onclick = () => { studyMode = 'quiz'; startQuiz(); openStudyModal(); };
  }

  function startQuiz() {
    const deck = getDeck().sort(() => Math.random() - 0.5);
    quizQuestions = deck.slice(0, 5).map(correct => {
      const distractors = deck.filter(w => w.word !== correct.word).sort(() => Math.random() - 0.5).slice(0, 3);
      const options = [correct, ...distractors].sort(() => Math.random() - 0.5);
      return { correct, options };
    });
    quizStep = 0;
    quizScore = 0;
  }

  function openStudyModal() {
    let modal = document.getElementById('studyModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'studyModal';
      modal.className = 'modal-backdrop';
      modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };
      document.body.appendChild(modal);
    }
    modal.classList.remove('hidden');
    renderStudyModal(modal);
  }

  function renderStudyModal(modal) {
    const deck = getDeck();
    const card = deck[flipIdx % deck.length];

    if (studyMode === 'flip') {
      modal.innerHTML = `
        <div class="modal-card" style="width:min(460px,92vw);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="lex-tag">🎴 3D Flashcard • ${(flipIdx % deck.length) + 1}/${deck.length}</span>
            <button class="pill-btn" id="closeStudyBtn" style="padding:3px 10px;">×</button>
          </div>
          <div class="flip-scene" id="flipScene">
            <div class="flip-card" id="flipCard">
              <div class="flip-face">
                <span class="lex-tag">${card.lang === 'fr' ? '🇫🇷 French' : '🖋️ English'}</span>
                <div class="serif" style="font-size:2.2rem;font-weight:700;">${card.word}</div>
                <div class="word-phonetic">/${card.phonetic || ''}/</div>
                <small class="muted">Tap card to flip ↻</small>
              </div>
              <div class="flip-face flip-back">
                <span class="lex-tag">Meaning</span>
                <p style="font-size:1.05rem;font-weight:500;">${card.meaning}</p>
                ${card.example ? `<p class="muted" style="font-style:italic;font-size:0.84rem;">“${card.example}”</p>` : ''}
              </div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <button class="pill-btn" id="flipPrev">← Prev</button>
            <button class="pill-btn" id="flipShuffle">🔀 Shuffle</button>
            <button class="primary-btn" id="flipNext">Next →</button>
          </div>
        </div>
      `;
      modal.querySelector('#closeStudyBtn').onclick = () => modal.classList.add('hidden');
      modal.querySelector('#flipScene').onclick = () => modal.querySelector('#flipCard').classList.toggle('flipped');
      modal.querySelector('#flipPrev').onclick = () => { flipIdx = (flipIdx - 1 + deck.length) % deck.length; renderStudyModal(modal); };
      modal.querySelector('#flipNext').onclick = () => { flipIdx = (flipIdx + 1) % deck.length; renderStudyModal(modal); };
      modal.querySelector('#flipShuffle').onclick = () => { flipIdx = Math.floor(Math.random() * deck.length); renderStudyModal(modal); };
    } else {
      const done = quizStep >= quizQuestions.length;
      if (done) {
        modal.innerHTML = `
          <div class="modal-card" style="text-align:center;">
            <span class="lex-tag">⚡ Quiz Complete</span>
            <h2 style="font-size:2rem;">${quizScore} / ${quizQuestions.length} Correct!</h2>
            <p class="muted">${quizScore >= 4 ? 'Sharp mind, Isma ✨' : 'Great warm-up—try another round!'}</p>
            <div style="display:flex;justify-content:center;gap:8px;margin-top:8px;">
              <button class="primary-btn" id="retryQuizBtn">Play Again</button>
              <button class="pill-btn" id="closeStudyBtn">Close</button>
            </div>
          </div>
        `;
        modal.querySelector('#closeStudyBtn').onclick = () => modal.classList.add('hidden');
        modal.querySelector('#retryQuizBtn').onclick = () => { startQuiz(); renderStudyModal(modal); };
        return;
      }

      const q = quizQuestions[quizStep];
      modal.innerHTML = `
        <div class="modal-card" style="width:min(460px,92vw);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="lex-tag">⚡ Question ${quizStep + 1} / ${quizQuestions.length}</span>
            <button class="pill-btn" id="closeStudyBtn" style="padding:3px 10px;">×</button>
          </div>
          <div class="serif" style="font-size:2rem;font-weight:700;text-align:center;margin:6px 0;">${q.correct.word}</div>
          <div class="quiz-options">
            ${q.options.map((opt, idx) => `
              <button class="quiz-opt" data-idx="${idx}">${opt.meaning}</button>
            `).join('')}
          </div>
        </div>
      `;
      modal.querySelector('#closeStudyBtn').onclick = () => modal.classList.add('hidden');
      modal.querySelectorAll('.quiz-opt').forEach(btn => {
        btn.onclick = () => {
          const picked = q.options[Number(btn.dataset.idx)];
          const isRight = picked.word === q.correct.word;
          if (isRight) { quizScore++; btn.classList.add('correct'); }
          else btn.classList.add('wrong');

          setTimeout(() => {
            quizStep++;
            if (quizStep >= quizQuestions.length) {
              BloomApp.addCoins(5, `5-Word Quiz complete! +5 🪙`);
            }
            renderStudyModal(modal);
          }, 550);
        };
      });
    }
  }

  /* =========================================================
     INIT & OBSERVERS
  ========================================================= */
  document.addEventListener('DOMContentLoaded', () => {
    ensurePomoModal();
    enableWeeklyDragDrop();
    injectStudyLauncher();

    const plannerView = document.getElementById('view-planner');
    if (plannerView) {
      new MutationObserver(() => enableWeeklyDragDrop()).observe(plannerView, { childList: true });
    }

    const mindView = document.getElementById('view-mind');
    if (mindView) {
      new MutationObserver(() => injectStudyLauncher()).observe(mindView, { childList: true });
    }

    document.addEventListener('click', (e) => {
      if (e.target.closest('.hotspot')?.dataset.spot === 'desk') {
        ensurePomoModal();
        document.getElementById('pomoModal')?.classList.remove('hidden');
        updatePomoUI();
      }
    });
  });
})();