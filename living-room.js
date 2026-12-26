(function () {
  const JOJO_CHAT = [
    'Purrr... you’re doing great today 🤍',
    'Slow blink of approval. Keep going.',
    'Is it raw chicken o’clock yet?',
    'Don’t forget to drink water, human.'
  ];
  let chatIdx = 0;
  let rainAnimId = null;
  let drops = [];

  function initRainDrops(w, h) {
    drops = Array.from({ length: 75 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 10 + Math.random() * 14,
      speed: 4 + Math.random() * 4.5,
      opacity: 0.18 + Math.random() * 0.32
    }));
  }

  function startRainLoop(canvas) {
    if (rainAnimId) return;
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = canvas.clientWidth || 640;
      canvas.height = canvas.clientHeight || 360;
      if (!drops.length) initRainDrops(canvas.width, canvas.height);
    };
    resize();

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';

      for (const d of drops) {
        ctx.strokeStyle = `rgba(225, 238, 255, ${d.opacity})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 1.5, d.y + d.len);
        ctx.stroke();

        d.y += d.speed;
        d.x -= 0.4;
        if (d.y > canvas.height) {
          d.y = -d.len;
          d.x = Math.random() * canvas.width;
        }
      }
      rainAnimId = requestAnimationFrame(draw);
    };
    draw();
  }

  function stopRainLoop() {
    if (rainAnimId) {
      cancelAnimationFrame(rainAnimId);
      rainAnimId = null;
    }
  }

  function ensureRoomFX() {
    const stage = document.getElementById('roomStage');
    if (!stage) return;
    if (!stage.querySelector('.room-fx-layer')) {
      const fx = document.createElement('div');
      fx.className = 'room-fx-layer';

      const canvas = document.createElement('canvas');
      canvas.className = 'rain-canvas';
      fx.appendChild(canvas);

      for (let i = 0; i < 10; i++) {
        const m = document.createElement('span');
        m.className = 'mote';
        m.style.left = `${12 + ((i * 9) % 78)}%`;
        m.style.top = `${18 + ((i * 13) % 62)}%`;
        m.style.animationDelay = `${(i * 0.7).toFixed(1)}s`;
        fx.appendChild(m);
      }
      stage.appendChild(fx);
    }
    syncFXState();
  }

  function syncFXState() {
    const fx = document.querySelector('.room-fx-layer');
    if (!fx) return;
    const rainOn = document.getElementById('rainBtn')?.classList.contains('active');
    const fireOn = document.getElementById('fireBtn')?.classList.contains('active');
    fx.classList.toggle('fx-rain', !!rainOn);
    fx.classList.toggle('fx-fire', !!fireOn);

    const canvas = fx.querySelector('.rain-canvas');
    if (rainOn && canvas) startRainLoop(canvas);
    else stopRainLoop();
  }

  function spawnJojoInteraction() {
    const stage = document.getElementById('roomStage');
    if (!stage) return;

    const icons = ['🤍', '🩷', '🤍', '✨', '🩷'];
    for (let i = 0; i < 14; i++) {
      setTimeout(() => {
        const h = document.createElement('span');
        h.className = 'jojo-heart';
        h.textContent = icons[i % icons.length];
        h.style.left = `${24 + Math.random() * 20}%`;
        h.style.top = `${47 + Math.random() * 10}%`;
        h.style.fontSize = `${0.85 + Math.random() * 0.6}rem`;
        h.style.setProperty('--drift', `${(Math.random() - 0.5) * 44}px`);
        stage.appendChild(h);
        setTimeout(() => h.remove(), 1850);
      }, i * 65);
    }

    stage.querySelector('.jojo-bubble')?.remove();

    const today = BloomApp.getTodayKey();
    const fedToday = BloomApp.state.jojoFedDate === today;

    const bubble = document.createElement('div');
    bubble.className = 'jojo-bubble';
    bubble.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong>Jojo 🐱</strong>
        <button class="pill-btn" id="closeJojoBubble" style="padding:1px 7px;font-size:0.7rem;">×</button>
      </div>
      <p>${JOJO_CHAT[chatIdx++ % JOJO_CHAT.length]}</p>
      <button class="${fedToday ? 'pill-btn' : 'primary-btn'}" id="feedJojoBtn" style="padding:5px 10px;font-size:0.75rem;" ${fedToday ? 'disabled' : ''}>
        ${fedToday ? 'Fed today ✓' : '🍗 Feed Jojo (+2 🪙)'}
      </button>
    `;
    stage.appendChild(bubble);

    bubble.querySelector('#closeJojoBubble').onclick = (e) => {
      e.stopPropagation();
      bubble.remove();
    };
    bubble.querySelector('#feedJojoBtn').onclick = (e) => {
      e.stopPropagation();
      if (BloomApp.state.jojoFedDate === today) return;
      BloomApp.state.jojoFedDate = today;
      BloomApp.addCoins(2, 'Jojo loved the treat! +2 🪙');
      bubble.remove();
    };
  }
function createVinylWidget() {
    if (document.getElementById('vinylWidget')) return;

    const savedUrl = BloomApp.state.vinylEmbedUrl || 'https://open.spotify.com/embed/playlist/37i9dQZF1DX4WYpdgoIcn6';

    const el = document.createElement('div');
    el.id = 'vinylWidget';
    el.className = 'vinyl-widget hidden';
    el.innerHTML = `
      <div class="vinyl-top">
        <div class="vinyl-disc" id="vinylDisc"></div>
        <div style="flex:1;min-width:0;">
          <div class="serif" style="font-size:1.15rem;font-weight:700;">Vinyl Corner</div>
          <small class="muted">Plays across all tabs 🎶</small>
        </div>
        <button class="pill-btn" id="closeVinylBtn" style="padding:4px 10px;">×</button>
      </div>
      <iframe id="vinylFrame" class="vinyl-embed" src="${savedUrl}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
      <audio id="localAudio" controls class="hidden" style="width:100%;height:36px;"></audio>
      <div style="display:flex;gap:6px;">
        <input type="text" id="vinylUrlInput" class="text-input" placeholder="Paste Spotify or YouTube link..." style="font-size:0.76rem;padding:6px 8px;" />
        <button class="primary-btn" id="loadVinylBtn" style="padding:6px 10px;font-size:0.76rem;">Load</button>
      </div>
      <label class="pill-btn" style="text-align:center;cursor:pointer;font-size:0.76rem;padding:6px;">
        📁 Or play a song from MacBook (.mp3 / .m4a)
        <input type="file" id="localAudioInput" accept="audio/*" hidden />
      </label>
    `;
    document.body.appendChild(el);

    const frame = document.getElementById('vinylFrame');
    const audio = document.getElementById('localAudio');
    const disc = document.getElementById('vinylDisc');

    document.getElementById('closeVinylBtn').onclick = () => el.classList.add('hidden');

    document.getElementById('loadVinylBtn').onclick = () => {
      const raw = document.getElementById('vinylUrlInput').value.trim();
      if (!raw) return;
      let embed = raw.split('?')[0]; // strip ?si= tracking params

      if (embed.includes('open.spotify.com/') && !embed.includes('/embed/')) {
        embed = embed.replace('open.spotify.com/', 'open.spotify.com/embed/');
      } else if (raw.includes('youtube.com/watch?v=')) {
        const id = new URL(raw).searchParams.get('v');
        embed = `https://www.youtube.com/embed/${id}`;
      } else if (raw.includes('youtu.be/')) {
        const id = raw.split('youtu.be/')[1].split('?')[0];
        embed = `https://www.youtube.com/embed/${id}`;
      }

      audio.pause();
      audio.classList.add('hidden');
      frame.classList.remove('hidden');
      frame.src = embed;
      BloomApp.state.vinylEmbedUrl = embed;
      BloomApp.save();
      BloomApp.toast('Loaded your playlist!');
    };

    document.getElementById('localAudioInput').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      frame.classList.add('hidden');
      audio.classList.remove('hidden');
      audio.src = URL.createObjectURL(file);
      audio.play();
      disc.classList.remove('paused');
      BloomApp.toast(`Now playing: ${file.name}`);
    };
  }

  function openVinylWidget() {
    createVinylWidget();
    document.getElementById('vinylWidget')?.classList.remove('hidden');
  }

  document.addEventListener('DOMContentLoaded', () => {
    ensureRoomFX();
    createVinylWidget();

    document.getElementById('rainBtn')?.addEventListener('click', () => setTimeout(syncFXState, 20));
    document.getElementById('fireBtn')?.addEventListener('click', () => setTimeout(syncFXState, 20));

    const homeView = document.getElementById('view-home');
    if (homeView) {
      new MutationObserver(() => ensureRoomFX()).observe(homeView, { childList: true });
    }

    document.addEventListener('click', (e) => {
      const spot = e.target.closest('.hotspot')?.dataset.spot;
      if (spot === 'jojo') spawnJojoInteraction();
      if (spot === 'vinyl') openVinylWidget();
    });
  });
})();