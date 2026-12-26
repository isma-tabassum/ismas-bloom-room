(function () {
  const SPINE_COLORS = ['#6E2E36', '#4A5D4E', '#7A543E', '#3D405B', '#8C4A56', '#5A3A4A', '#6B4E3D'];

  const ESSAY_PROMPTS = [
    'What is a quiet belief you held at 18 that you have gracefully outgrown—and what replaced it?',
    'Is true articulation about choosing rarer words, or about seeing the world with sharper precision?',
    'Write about a place (real or imagined) where you feel most like the person you are becoming.',
    'Where does ambition end and restlessness begin? Explore the line between the two in your own life.',
    'If a stranger read only your bookshelf and your playlists, what would they get right—and wrong—about you?',
    'What does it mean to build a life that feels both intellectually rigorous and deeply soft?'
  ];

  const DEFAULT_STUDIO = {
    books: [
      { id: 'b1', title: 'The Bell Jar', author: 'Sylvia Plath', rating: '★★★★★', color: '#6E2E36', height: 175, note: 'Unforgettable voice and raw honesty.' },
      { id: 'b2', title: 'Strange Pictures', author: 'Uketsu', rating: '★★★★★', color: '#3D405B', height: 160, note: 'Clever, eerie puzzle mystery.' },
      { id: 'b3', title: 'Crime & Punishment', author: 'F. Dostoevsky', rating: '★★★★★', color: '#4A5D4E', height: 185, note: 'Psychological depth like nothing else.' },
      { id: 'b4', title: 'The Metamorphosis', author: 'Franz Kafka', rating: '★★★★☆', color: '#7A543E', height: 150, note: 'Alienation distilled into one morning.' }
    ],
    promptIndex: 0,
    drafts: [], // { id, title, tag, body, date }
    capsule: { sealed: false, text: '', sealedAt: '' }
  };

  let editingDraftId = null;

  function ensureStudio() {
    if (!BloomApp.state.studio) {
      BloomApp.state.studio = structuredClone(DEFAULT_STUDIO);
      BloomApp.save();
    }
    return BloomApp.state.studio;
  }

  function daysToUnlock() {
    const unlockDate = new Date('2027-12-31T00:00:00');
    const diff = Math.ceil((unlockDate - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  }

  function renderStudio() {
    const root = document.getElementById('view-studio');
    if (!root) return;
    const st = ensureStudio();
    const promptText = ESSAY_PROMPTS[st.promptIndex % ESSAY_PROMPTS.length];
    const currentDraft = editingDraftId ? st.drafts.find(d => d.id === editingDraftId) : null;
    const remaining = daysToUnlock();
    const canOpenCapsule = remaining <= 0;

    root.innerHTML = `
      <!-- 1. Visual Bookshelf -->
      <div class="card studio-section">
        <div class="section-head">
          <div>
            <h2>Visual Bookshelf</h2>
            <p class="muted">${st.books.length} books on your shelf • Click any spine to read your note or remove.</p>
          </div>
          <button class="primary-btn" id="addBookBtn">+ Add Book</button>
        </div>

        <div class="bookshelf-wood">
          ${st.books.map(b => `
            <div class="book-spine" data-bid="${b.id}" style="background:${b.color};height:${b.height}px;" title="${b.title} — ${b.author}">
              <div class="spine-band"></div>
              <div class="spine-title">${b.title}</div>
              <div class="spine-band"></div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 2. Weekly Essay Prompts + Poetry & Essays Studio -->
      <div class="studio-grid">
        <div class="card">
          <div class="section-head">
            <div>
              <h2>Writing Studio</h2>
              <p class="muted">Weekly essay prompts, poetry & late-night reflections.</p>
            </div>
            <button class="pill-btn" id="newDraftBtn">+ New Blank</button>
          </div>

          <div class="prompt-banner">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
              <span class="lex-tag">🪶 Weekly Essay Prompt #${(st.promptIndex % ESSAY_PROMPTS.length) + 1}</span>
              <div style="display:flex;gap:6px;">
                <button class="pill-btn" id="usePromptBtn" style="padding:4px 10px;">Use Prompt</button>
                <button class="pill-btn" id="nextPromptBtn" style="padding:4px 10px;">Next →</button>
              </div>
            </div>
            <p class="serif" style="font-size:1.15rem;font-style:italic;">“${promptText}”</p>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" id="draftTitle" class="text-input" placeholder="Title of your essay or poem..." value="${currentDraft ? currentDraft.title : ''}" />
            <select id="draftTag" class="text-input" style="max-width:160px;">
              <option value="Essay" ${currentDraft?.tag === 'Essay' ? 'selected' : ''}>Essay</option>
              <option value="Poetry" ${currentDraft?.tag === 'Poetry' ? 'selected' : ''}>Poetry</option>
              <option value="Urdu / Hinglish" ${currentDraft?.tag === 'Urdu / Hinglish' ? 'selected' : ''}>Urdu / Hinglish</option>
            </select>
          </div>

          <textarea id="draftBody" class="editor-area" placeholder="Write freely—let the sentences breathe...">${currentDraft ? currentDraft.body : ''}</textarea>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span class="muted" id="wordCount">0 words</span>
            <div style="display:flex;gap:8px;">
              ${currentDraft ? `<button class="pill-btn" id="delDraftBtn">Delete</button>` : ''}
              <button class="primary-btn" id="saveDraftBtn">${currentDraft ? 'Update Piece' : 'Save Piece (+3 🪙)'}</button>
            </div>
          </div>
        </div>

        <!-- Saved Pieces Archive -->
        <div class="card">
          <h3 style="margin-bottom:4px;">Your Archive</h3>
          <p class="muted" style="margin-bottom:12px;">${st.drafts.length} saved pieces</p>
          <div class="drafts-list">
            ${st.drafts.length
              ? st.drafts.map(d => `
                  <div class="draft-card" data-did="${d.id}">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span class="lex-tag">${d.tag}</span>
                      <small class="muted">${d.date}</small>
                    </div>
                    <div class="serif" style="font-size:1.2rem;margin:3px 0;">${d.title}</div>
                    <p class="muted" style="font-size:0.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.body}</p>
                  </div>
                `).join('')
              : `<p class="muted">No saved essays or poems yet. Pick a prompt or start a blank piece!</p>`
            }
          </div>
        </div>
      </div>

      <!-- 3. Wax-Sealed Dec 31, 2027 Time Capsule -->
      <div class="card capsule-card">
        <span class="lex-tag">🕯️ Time Capsule • Unlocks December 31, 2027</span>
        <h2 style="font-size:2rem;margin-top:4px;">Letter to Dec 31, 2027 Isma</h2>

        ${st.capsule.sealed && !canOpenCapsule ? `
          <div class="wax-seal">I</div>
          <p class="serif" style="font-size:1.4rem;">Sealed with wax on ${st.capsule.sealedAt}</p>
          <p class="muted" style="margin:6px 0 14px;"><strong>${remaining} days</strong> until this envelope opens.</p>
          <button class="pill-btn" id="peekCapsuleBtn">Break Seal Early</button>
        ` : `
          <p class="muted" style="max-width:560px;margin:6px auto 12px;">
            ${st.capsule.sealed && canOpenCapsule
              ? 'Happy New Year’s Eve 2027! Your time capsule is unlocked.'
              : 'Write down your hopes, promises, and where you imagine yourself by the end of 2027. Once sealed, it stays tucked away until Dec 31, 2027.'}
          </p>
          <textarea id="capsuleInput" class="editor-area" style="max-width:720px;margin:10px auto;display:block;min-height:140px;" placeholder="Dear Isma of December 31, 2027...">${st.capsule.text || ''}</textarea>
          <button class="primary-btn" id="sealCapsuleBtn">🕯️ Seal with Coke-Red Wax (+5 🪙)</button>
        `}
      </div>
    `;

    bindStudioEvents(st, promptText);
  }

  function bindStudioEvents(st, promptText) {
    // Bookshelf
    document.getElementById('addBookBtn').onclick = () => {
      const title = prompt('Book title:');
      if (!title) return;
      const author = prompt('Author:') || 'Unknown';
      const rating = prompt('Rating (e.g. ★★★★★ or 4/5):', '★★★★★') || '★★★★★';
      const note = prompt('One-line takeaway or favorite feeling:') || '';
      const color = SPINE_COLORS[st.books.length % SPINE_COLORS.length];
      const height = 148 + ((st.books.length * 17) % 42);
      st.books.push({ id: 'b' + Date.now(), title: title.trim(), author: author.trim(), rating, color, height, note });
      BloomApp.addCoins(3, `Added "${title.trim()}" to your shelf! +3 🪙`);
      renderStudio();
    };

    document.querySelectorAll('.book-spine').forEach(el => {
      el.onclick = () => {
        const b = st.books.find(x => x.id === el.dataset.bid);
        if (!b) return;
        const remove = confirm(`${b.title} by ${b.author}\nRating: ${b.rating}\n\nNote: ${b.note || 'No note yet.'}\n\nClick OK to remove this book from the shelf, or Cancel to keep it.`);
        if (remove) {
          st.books = st.books.filter(x => x.id !== b.id);
          BloomApp.save();
          renderStudio();
        }
      };
    });

    // Prompts & Writing Studio
    const bodyEl = document.getElementById('draftBody');
    const wcEl = document.getElementById('wordCount');
    const updateWC = () => {
      const words = bodyEl.value.trim() ? bodyEl.value.trim().split(/\s+/).length : 0;
      wcEl.textContent = `${words} word${words === 1 ? '' : 's'}`;
    };
    bodyEl.oninput = updateWC;
    updateWC();

    document.getElementById('nextPromptBtn').onclick = () => {
      st.promptIndex++;
      BloomApp.save();
      renderStudio();
    };

    document.getElementById('usePromptBtn').onclick = () => {
      editingDraftId = null;
      document.getElementById('draftTitle').value = promptText.slice(0, 52) + '...';
      document.getElementById('draftTag').value = 'Essay';
      bodyEl.focus();
    };

    document.getElementById('newDraftBtn').onclick = () => {
      editingDraftId = null;
      renderStudio();
    };

    document.getElementById('saveDraftBtn').onclick = () => {
      const title = document.getElementById('draftTitle').value.trim() || 'Untitled Piece';
      const tag = document.getElementById('draftTag').value;
      const body = bodyEl.value.trim();
      if (!body) return BloomApp.toast('Write a few lines before saving.');

      if (editingDraftId) {
        const d = st.drafts.find(x => x.id === editingDraftId);
        if (d) { d.title = title; d.tag = tag; d.body = body; d.date = BloomApp.getTodayKey(); }
        BloomApp.save();
        BloomApp.toast('Piece updated!');
      } else {
        st.drafts.unshift({ id: 'd' + Date.now(), title, tag, body, date: BloomApp.getTodayKey() });
        BloomApp.addCoins(3, 'Piece saved to your archive! +3 🪙');
      }
      editingDraftId = null;
      renderStudio();
    };

    const delBtn = document.getElementById('delDraftBtn');
    if (delBtn) {
      delBtn.onclick = () => {
        st.drafts = st.drafts.filter(x => x.id !== editingDraftId);
        editingDraftId = null;
        BloomApp.save();
        renderStudio();
      };
    }

    document.querySelectorAll('.draft-card').forEach(card => {
      card.onclick = () => {
        editingDraftId = card.dataset.did;
        renderStudio();
      };
    });

    // Time Capsule
    const sealBtn = document.getElementById('sealCapsuleBtn');
    if (sealBtn) {
      sealBtn.onclick = () => {
        const text = document.getElementById('capsuleInput').value.trim();
        if (!text) return BloomApp.toast('Write your letter first!');
        st.capsule = { sealed: true, text, sealedAt: BloomApp.getTodayKey() };
        BloomApp.addCoins(5, 'Time Capsule sealed until Dec 31, 2027! +5 🪙');
        renderStudio();
      };
    }

    const peekBtn = document.getElementById('peekCapsuleBtn');
    if (peekBtn) {
      peekBtn.onclick = () => {
        if (confirm('Break the wax seal early to read or edit your letter?')) {
          st.capsule.sealed = false;
          BloomApp.save();
          renderStudio();
        }
      };
    }
  }

  document.addEventListener('DOMContentLoaded', renderStudio);
})();