(function () {
  const CATEGORIES = ['All', 'Career & MSc', 'Lifestyle', 'Health & Glow', 'Travel & Joy'];

  const STARTER_ITEMS = [
    {
      id: 'v1',
      type: 'quote',
      category: 'Lifestyle',
      tone: 'accent-tone',
      text: 'Become deeply articulate, build with purpose, and bloom softly.'
    },
    {
      id: 'v2',
      type: 'quote',
      category: 'Career & MSc',
      tone: 'light',
      text: 'Fully funded European Master’s, meaningful engineering, and work I am proud of.'
    },
    {
      id: 'v3',
      type: 'quote',
      category: 'Health & Glow',
      tone: 'light',
      text: 'Stronger every week—consistent movement, nourishing meals, and calm mornings.'
    },
    {
      id: 'v4',
      type: 'quote',
      category: 'Travel & Joy',
      tone: 'accent-tone',
      text: 'Slow coffees, new cities, good books, and a life that feels like mine.'
    }
  ];

  let activeFilter = 'All';
  let isSyncingTabs = false;

  function ensureVisionState() {
    if (!window.BloomApp || !BloomApp.state) return STARTER_ITEMS;
    if (!Array.isArray(BloomApp.state.visionBoard)) {
      BloomApp.state.visionBoard = STARTER_ITEMS.map(item => ({ ...item }));
      if (typeof BloomApp.save === 'function') BloomApp.save();
    }
    return BloomApp.state.visionBoard;
  }

  function getAllViews() {
    return Array.from(document.querySelectorAll('[id^="view-"]'));
  }

  function removeOldVisionFromPlanner() {
    const planner = document.getElementById('view-planner');
    if (!planner) return;
    planner.querySelectorAll('.card, .planner-section').forEach(card => {
      const heading = card.querySelector('h1, h2, h3, h4');
      if (heading && heading.textContent.toLowerCase().includes('vision board')) {
        card.remove();
      }
    });
  }

  function syncTabVisibility(tabName) {
    if (!tabName || isSyncingTabs) return;
    isSyncingTabs = true;

    try {
      const targetId = `view-${tabName}`;
      const buttons = document.querySelectorAll('.nav-btn[data-tab]');
      buttons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
      });

      getAllViews().forEach(view => {
        const isTarget = view.id === targetId;
        view.classList.toggle('hidden', !isTarget);
        view.classList.toggle('active', isTarget);

        if (isTarget) {
          view.style.removeProperty('display');
          if (getComputedStyle(view).display === 'none') {
            view.style.setProperty('display', 'block', 'important');
          }
        } else {
          view.style.setProperty('display', 'none', 'important');
        }
      });

      if (tabName === 'planner') {
        removeOldVisionFromPlanner();
      }
      if (tabName === 'vision') {
        renderVisionBoard();
      }
    } finally {
      isSyncingTabs = false;
    }
  }

  function ensureVisionTab() {
    const nav =
      document.querySelector('.sidebar-nav') ||
      document.querySelector('.sidebar nav') ||
      document.querySelector('aside nav');
    const main = document.querySelector('.main-area') || document.querySelector('main');
    if (!nav || !main) return;

    if (!document.getElementById('view-vision')) {
      const sec = document.createElement('section');
      sec.id = 'view-vision';
      sec.className = 'view hidden';
      sec.style.setProperty('display', 'none', 'important');
      main.appendChild(sec);
    }

    if (!document.getElementById('navVisionBtn')) {
      const template = nav.querySelector('.nav-btn[data-tab]') || nav.querySelector('.nav-btn');
      const btn = template ? template.cloneNode(true) : document.createElement('button');
      btn.id = 'navVisionBtn';
      btn.className = 'nav-btn';
      btn.dataset.tab = 'vision';
      btn.removeAttribute('aria-current');

      const spans = btn.querySelectorAll('span, small');
      if (spans.length >= 2) {
        spans[0].textContent = '🖼️';
        spans[1].textContent = 'Vision';
      } else {
        btn.innerHTML = '<span>🖼️</span><span>Vision</span>';
      }

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        syncTabVisibility('vision');
        window.scrollTo({ top: 0, behavior: 'instant' });
      });

      nav.appendChild(btn);
    }
  }

  function compressImage(file, callback) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 540;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderVisionBoard() {
    const view = document.getElementById('view-vision');
    if (!view) return;

    const items = ensureVisionState();
    const filtered = activeFilter === 'All'
      ? items
      : items.filter(it => it.category === activeFilter);

    view.innerHTML = `
      <div class="vision-header">
        <div>
          <h2 style="font-size:2.2rem;line-height:1;">2027 Vision Board</h2>
          <p class="muted" style="margin-top:4px;">Pin your Pinterest inspo, aesthetic goals, and affirmations for the year ahead.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <label class="primary-btn" style="cursor:pointer;">
            📷 + Add Photo
            <input type="file" id="visionPhotoInput" accept="image/*" hidden />
          </label>
          <button class="pill-btn" id="visionAddQuoteBtn">✍️ + Add Quote Card</button>
        </div>
      </div>

      <div class="vision-filters">
        ${CATEGORIES.map(cat => `
          <button class="vision-filter-btn ${activeFilter === cat ? 'active' : ''}" data-cat="${escapeHTML(cat)}">${escapeHTML(cat)}</button>
        `).join('')}
      </div>

      <div class="vision-masonry">
        ${filtered.map(it => {
          if (it.type === 'quote') {
            return `
              <div class="vision-card quote-card ${escapeHTML(it.tone || '')}">
                <button class="vision-del-btn" data-del="${escapeHTML(it.id)}" title="Remove">×</button>
                <span class="vision-cat-tag">${escapeHTML(it.category)}</span>
                <div class="vision-quote-text">“${escapeHTML(it.text)}”</div>
              </div>
            `;
          }
          return `
            <div class="vision-card">
              <button class="vision-del-btn" data-del="${escapeHTML(it.id)}" title="Remove">×</button>
              <img src="${it.src}" alt="${escapeHTML(it.caption || 'Vision')}" />
              <div class="vision-card-body">
                <span class="vision-cat-tag">${escapeHTML(it.category)}</span>
                ${it.caption ? `<div class="vision-caption">${escapeHTML(it.caption)}</div>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    view.querySelectorAll('.vision-filter-btn').forEach(btn => {
      btn.onclick = () => {
        activeFilter = btn.dataset.cat;
        renderVisionBoard();
      };
    });

    const photoInput = view.querySelector('#visionPhotoInput');
    if (photoInput) {
      photoInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const cat = activeFilter === 'All'
          ? (prompt('Category (Career & MSc, Lifestyle, Health & Glow, Travel & Joy):', 'Lifestyle') || 'Lifestyle')
          : activeFilter;
        const caption = prompt('Optional caption for this photo:', '') || '';

        compressImage(file, (dataUrl) => {
          const list = ensureVisionState();
          list.unshift({
            id: 'vp' + Date.now(),
            type: 'photo',
            category: cat.trim(),
            caption: caption.trim(),
            src: dataUrl
          });
          if (window.BloomApp && typeof BloomApp.save === 'function') BloomApp.save();
          renderVisionBoard();
          if (window.BloomApp && typeof BloomApp.toast === 'function') {
            BloomApp.toast('Pinned to your Vision Board ✨');
          }
        });
      };
    }

    const quoteBtn = view.querySelector('#visionAddQuoteBtn');
    if (quoteBtn) {
      quoteBtn.onclick = () => {
        const text = prompt('Write your 2027 quote or affirmation:');
        if (!text || !text.trim()) return;
        const cat = activeFilter === 'All'
          ? (prompt('Category (Career & MSc, Lifestyle, Health & Glow, Travel & Joy):', 'Lifestyle') || 'Lifestyle')
          : activeFilter;
        const isAccent = confirm('Make this a blush-burgundy accent card? (Cancel for cream)');

        const list = ensureVisionState();
        list.unshift({
          id: 'vq' + Date.now(),
          type: 'quote',
          category: cat.trim(),
          tone: isAccent ? 'accent-tone' : 'light',
          text: text.trim()
        });
        if (window.BloomApp && typeof BloomApp.save === 'function') BloomApp.save();
        renderVisionBoard();
        if (window.BloomApp && typeof BloomApp.toast === 'function') {
          BloomApp.toast('Quote pinned to your Vision Board ✨');
        }
      };
    }

    view.querySelectorAll('.vision-del-btn').forEach(btn => {
      btn.onclick = () => {
        if (!window.BloomApp || !BloomApp.state) return;
        BloomApp.state.visionBoard = (BloomApp.state.visionBoard || []).filter(x => x.id !== btn.dataset.del);
        if (typeof BloomApp.save === 'function') BloomApp.save();
        renderVisionBoard();
      };
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    ensureVisionTab();
    removeOldVisionFromPlanner();
    setTimeout(() => {
      ensureVisionTab();
      removeOldVisionFromPlanner();
    }, 80);

    // Keep #navVisionBtn alive if sidebar re-renders
    const sidebar =
      document.querySelector('.sidebar') ||
      document.querySelector('aside') ||
      document.querySelector('.sidebar-nav')?.parentElement;
    if (sidebar) {
      new MutationObserver(() => {
        if (!document.getElementById('navVisionBtn')) {
          ensureVisionTab();
        }
      }).observe(sidebar, { childList: true, subtree: true });
    }

    // Keep old Vision Board card removed when planner re-renders
    const planner = document.getElementById('view-planner');
    if (planner) {
      new MutationObserver(() => removeOldVisionFromPlanner())
        .observe(planner, { childList: true, subtree: true });
    }

    // Universal tab-switcher with short re-sync guard for async renders
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.nav-btn[data-tab]');
      if (!btn) return;
      const tab = btn.dataset.tab;
      if (!tab) return;

      syncTabVisibility(tab);
      requestAnimationFrame(() => syncTabVisibility(tab));
      setTimeout(() => syncTabVisibility(tab), 120);
    }, true);
  });
})();