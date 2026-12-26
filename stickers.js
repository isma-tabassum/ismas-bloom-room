(function () {
  const STICKER_PACK = [
    { kind: 'emoji', val: '🎀' },
    { kind: 'emoji', val: '🌸' },
    { kind: 'emoji', val: '🐾' },
    { kind: 'emoji', val: '☕' },
    { kind: 'emoji', val: '🕯️' },
    { kind: 'emoji', val: '🪶' },
    { kind: 'emoji', val: '📖' },
    { kind: 'emoji', val: '🥀' },
    { kind: 'emoji', val: '✨' },
    { kind: 'emoji', val: '💌' },
    { kind: 'emoji', val: '🎻' },
    { kind: 'emoji', val: '🌙' },
    { kind: 'stamp', val: '2027' },
    { kind: 'stamp', val: 'BLOOM' },
    { kind: 'tape', val: 'soft & sharp' },
    { kind: 'tape', val: 'jojo approved' }
  ];

  function getActiveTab() {
    return document.querySelector('.nav-btn.active')?.dataset.tab || 'home';
  }

  function ensureStickers() {
    if (!Array.isArray(BloomApp.state.stickers)) {
      BloomApp.state.stickers = [];
      BloomApp.save();
    }
    return BloomApp.state.stickers;
  }

  function ensureLayer() {
    const main = document.querySelector('.main-area');
    if (!main) return null;
    let layer = document.getElementById('stickerLayer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'stickerLayer';
      layer.className = 'sticker-layer';
      main.appendChild(layer);
    }
    return layer;
  }

  function renderStickers() {
    const layer = ensureLayer();
    if (!layer) return;
    const tab = getActiveTab();
    const list = ensureStickers().filter(s => s.tab === tab);

    layer.innerHTML = '';
    list.forEach(s => {
      const el = document.createElement('div');
      el.className = 'placed-sticker';
      el.style.left = `${s.x}px`;
      el.style.top = `${s.y}px`;
      el.style.transform = `rotate(${s.rot || 0}deg)`;

      let inner = '';
      if (s.kind === 'img') {
        inner = `<img src="${s.val}" alt="sticker" />`;
      } else if (s.kind === 'stamp') {
        inner = `<div class="sticker-diecut stamp">${s.val}</div>`;
      } else if (s.kind === 'tape') {
        inner = `<div class="sticker-diecut tape">${s.val}</div>`;
      } else {
        inner = `<div class="sticker-diecut">${s.val}</div>`;
      }

      el.innerHTML = `
        ${inner}
        <div class="sticker-tools">
          <button class="sticker-mini-btn" data-act="rot" title="Tilt">↻</button>
          <button class="sticker-mini-btn" data-act="del" title="Peel off">×</button>
        </div>
      `;

      // Rotate & Peel-off buttons
      el.querySelector('[data-act="rot"]').onclick = (e) => {
        e.stopPropagation();
        s.rot = ((s.rot || 0) + 12) % 36 - 18;
        el.style.transform = `rotate(${s.rot}deg)`;
        BloomApp.save();
      };
      el.querySelector('[data-act="del"]').onclick = (e) => {
        e.stopPropagation();
        BloomApp.state.stickers = BloomApp.state.stickers.filter(x => x.id !== s.id);
        BloomApp.save();
        renderStickers();
      };

      // Smooth pointer dragging
      el.onpointerdown = (e) => {
        if (e.target.closest('.sticker-mini-btn')) return;
        el.setPointerCapture(e.pointerId);
        const startX = e.clientX - s.x;
        const startY = e.clientY - s.y;

        el.onpointermove = (ev) => {
          s.x = Math.max(8, ev.clientX - startX);
          s.y = Math.max(8, ev.clientY - startY);
          el.style.left = `${s.x}px`;
          el.style.top = `${s.y}px`;
        };
        el.onpointerup = () => {
          el.onpointermove = null;
          el.onpointerup = null;
          BloomApp.save();
        };
      };

      layer.appendChild(el);
    });
  }

  function placeSticker(kind, val) {
    const list = ensureStickers();
    const tab = getActiveTab();
    const scrollY = window.scrollY || 0;
    list.push({
      id: 'st' + Date.now() + Math.random().toString(16).slice(2, 5),
      tab,
      kind,
      val,
      x: 160 + Math.round(Math.random() * 260),
      y: Math.max(90, scrollY + 120 + Math.round(Math.random() * 140)),
      rot: Math.round((Math.random() - 0.5) * 18)
    });
    BloomApp.save();
    renderStickers();
  }

  function createTray() {
    if (document.getElementById('stickerTray')) return;
    const tray = document.createElement('div');
    tray.id = 'stickerTray';
    tray.className = 'sticker-tray hidden';
    tray.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <strong class="serif" style="font-size:1.15rem;">Sticker Tray</strong>
          <div class="muted" style="font-size:0.74rem;">Tap to stick • Drag anywhere</div>
        </div>
        <button class="pill-btn" id="closeTrayBtn" style="padding:3px 9px;">×</button>
      </div>
      <div class="sticker-grid">
        ${STICKER_PACK.map((st, idx) => `
          <button class="sticker-pick" data-idx="${idx}" title="Stick to page">
            ${st.kind === 'emoji' ? st.val : `<span style="font-size:0.65rem;font-weight:600;">${st.val}</span>`}
          </button>
        `).join('')}
      </div>
      <label class="pill-btn" style="text-align:center;cursor:pointer;font-size:0.76rem;padding:6px;">
        🖼️ + Upload Custom PNG Sticker
        <input type="file" id="customStickerInput" accept="image/*" hidden />
      </label>
    `;
    document.body.appendChild(tray);

    tray.querySelector('#closeTrayBtn').onclick = () => tray.classList.add('hidden');
    tray.querySelectorAll('.sticker-pick').forEach(btn => {
      btn.onclick = () => {
        const st = STICKER_PACK[Number(btn.dataset.idx)];
        placeSticker(st.kind, st.val);
      };
    });

    tray.querySelector('#customStickerInput').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxW = 180;
          const scale = Math.min(1, maxW / img.width);
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          placeSticker('img', canvas.toDataURL('image/png'));
          BloomApp.toast('Custom sticker placed!');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    createTray();
    renderStickers();

    // Add 🎀 button to sidebar footer
    const footer = document.querySelector('.sidebar-footer');
    if (footer && !document.getElementById('stickerTrayBtn')) {
      const btn = document.createElement('button');
      btn.id = 'stickerTrayBtn';
      btn.className = 'icon-btn';
      btn.title = 'Open Sticker Tray';
      btn.textContent = '🎀';
      btn.onclick = () => document.getElementById('stickerTray')?.classList.toggle('hidden');
      footer.prepend(btn);
    }

    // Re-render tab-specific stickers when switching tabs
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => setTimeout(renderStickers, 10));
    });
  });
})();