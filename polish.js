(function () {
  let sfxCtx = null;

  function getAudioCtx() {
    if (!sfxCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      sfxCtx = new AudioCtx();
    }
    if (sfxCtx.state === 'suspended') sfxCtx.resume();
    return sfxCtx;
  }

  function isMuted() {
    return !!BloomApp.state?.sfxMuted;
  }

  /* =========================================================
     1. SUBTLE UI SOUND EFFECTS (Web Audio API)
  ========================================================= */
  function playCoinClink() {
    if (isMuted()) return;
    try {
      const ctx = getAudioCtx();
      const now = ctx.currentTime;
      [987.77, 1318.51].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.001, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.07 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.28);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.3);
      });
    } catch {}
  }

  function playSoftClick() {
    if (isMuted()) return;
    try {
      const ctx = getAudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.045);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch {}
  }

  /* =========================================================
     2. GOLD & ROSE CELEBRATION CONFETTI
  ========================================================= */
  function launchConfetti() {
    let canvas = document.getElementById('confettiCanvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'confettiCanvas';
      canvas.className = 'confetti-canvas';
      document.body.appendChild(canvas);
    }
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');

    const colors = ['#D98A92', '#E0B97F', '#FAF4F0', '#8C4A56', '#F3DCE1', '#C89B6E'];
    const pieces = Array.from({ length: 85 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.45,
      vx: (Math.random() - 0.5) * 11,
      vy: -6 - Math.random() * 9,
      size: 5 + Math.random() * 6,
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 12,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1
    }));

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28; // gentle gravity
        p.rot += p.vRot;
        p.alpha -= 0.0085;

        if (p.alpha > 0 && p.y < canvas.height + 20) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }

      if (alive) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    frame();
  }

  /* =========================================================
     3. HOOK INTO BLOOMAPP + SIDEBAR MUTE BUTTON
  ========================================================= */
  document.addEventListener('DOMContentLoaded', () => {
    // Inject Mute / Unmute button into sidebar footer
    const footer = document.querySelector('.sidebar-footer');
    if (footer && !document.getElementById('sfxToggleBtn')) {
      const btn = document.createElement('button');
      btn.id = 'sfxToggleBtn';
      btn.className = 'icon-btn';
      btn.title = 'Toggle UI Sound Effects';
      btn.textContent = isMuted() ? '🔇' : '🔊';
      btn.onclick = () => {
        BloomApp.state.sfxMuted = !BloomApp.state.sfxMuted;
        BloomApp.save();
        btn.textContent = isMuted() ? '🔇' : '🔊';
        if (!isMuted()) playSoftClick();
      };
      footer.appendChild(btn);
    }

    // Wrap BloomApp.addCoins to play coin clink & trigger confetti on big milestones
    const origAddCoins = BloomApp.addCoins.bind(BloomApp);
    BloomApp.addCoins = function (amount, message) {
      origAddCoins(amount, message);
      if (amount > 0) playCoinClink();
      if (amount >= 5) launchConfetti(); // Pomodoro, 5-Word Quiz, or Time Capsule
    };

    // Detect habit completion & 100% goal milestones
    document.addEventListener('click', (e) => {
      if (e.target.closest('.habit-row')) {
        playSoftClick();
        setTimeout(() => {
          const habits = BloomApp.state.habits || [];
          if (habits.length && habits.every(h => h.done)) {
            launchConfetti();
            BloomApp.toast('All daily habits complete! ✨');
          }
        }, 60);
      }

      const goalBtn = e.target.closest('.goal-step');
      if (goalBtn && Number(goalBtn.dataset.d) > 0) {
        setTimeout(() => {
          const g = (BloomApp.state.planner?.goals || []).find(x => x.id === goalBtn.dataset.id);
          if (g && g.cur >= g.target) {
            launchConfetti();
            BloomApp.toast(`Goal achieved: ${g.title}! 🎉`);
          }
        }, 60);
      }
    });
  });
})();