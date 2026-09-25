(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const arena = document.getElementById('arena');
  const overlay = document.getElementById('overlay');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const livesEl = document.getElementById('lives');
  const startButton = document.getElementById('startButton');
  const pauseButton = document.getElementById('pauseButton');
  const soundButton = document.getElementById('soundButton');
  const keys = new Set();
  let width = 0, height = 0, lastTime = 0, spawnTimer = 0, score = 0, lives = 3;
  let best = Number(localStorage.getItem('starfall-best') || 0);
  let mode = 'ready', muted = false, audioContext = null;
  let player = { x: 0, y: 0, radius: 21, targetX: null, invulnerable: 0 };
  let objects = [], particles = [], backgroundStars = [];

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const formatted = value => String(value).padStart(4, '0');
  const random = (min, max) => min + Math.random() * (max - min);

  function sizeCanvas() {
    const bounds = arena.getBoundingClientRect();
    const previousWidth = width;
    width = bounds.width;
    height = bounds.height;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    player.x = previousWidth ? clamp(player.x * width / previousWidth, 23, width - 23) : width / 2;
    player.y = height - 47;
    backgroundStars = Array.from({ length: Math.max(35, Math.floor(width / 11)) }, () => ({ x: Math.random() * width, y: Math.random() * height, r: random(.4, 1.5), phase: random(0, 7) }));
  }

  function tone(frequency, duration, type = 'sine', volume = .045) {
    if (muted) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);
    } catch { /* Audio is optional. */ }
  }

  function updateScoreboard() {
    scoreEl.textContent = formatted(score);
    bestEl.textContent = formatted(best);
    livesEl.textContent = Array.from({ length: 3 }, (_, index) => index < lives ? '♥' : '♡').join(' ');
    livesEl.setAttribute('aria-label', `${lives} ${lives === 1 ? 'life' : 'lives'}`);
  }

  function showOverlay(kicker, title, description, button) {
    document.getElementById('overlayKicker').textContent = kicker;
    document.getElementById('overlayTitle').textContent = title;
    document.getElementById('overlayDescription').textContent = description;
    startButton.firstChild.textContent = `${button} `;
    overlay.hidden = false;
  }

  function start() {
    score = 0; lives = 3; spawnTimer = .65; objects = []; particles = [];
    player.x = width / 2; player.targetX = null; player.invulnerable = 0;
    mode = 'playing'; overlay.hidden = true; pauseButton.hidden = false;
    updateScoreboard(); tone(520, .13); lastTime = performance.now();
  }

  function pause() {
    if (mode === 'playing') {
      mode = 'paused'; pauseButton.hidden = true;
      showOverlay('TAKE A BREATH', 'Paused in orbit.', 'Your run is waiting right where you left it.', 'Resume game');
    } else if (mode === 'paused') {
      mode = 'playing'; overlay.hidden = true; pauseButton.hidden = false; lastTime = performance.now();
    }
  }

  function finish() {
    mode = 'over'; pauseButton.hidden = true;
    showOverlay('FLIGHT COMPLETE', 'One more run?', `You gathered ${score} points. The sky is still full of stars.`, 'Play again');
    tone(180, .4, 'triangle', .05);
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = random(0, Math.PI * 2), speed = random(45, 170);
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: random(.25, .55), maxLife: .55, color });
    }
  }

  function spawn() {
    const meteorChance = Math.min(.36, .17 + score / 500);
    const meteor = Math.random() < meteorChance;
    objects.push({ type: meteor ? 'meteor' : 'star', x: random(28, width - 28), y: -25, radius: meteor ? 18 : 15, speed: random(135, 205) + Math.min(score * 1.4, 170), angle: random(0, 6.28), spin: random(-2.5, 2.5) });
  }

  function update(dt) {
    if (mode !== 'playing') return;
    const direction = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
    if (direction) { player.x += direction * 390 * dt; player.targetX = null; }
    else if (player.targetX !== null) player.x += (player.targetX - player.x) * Math.min(1, 13 * dt);
    player.x = clamp(player.x, player.radius + 8, width - player.radius - 8);
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    spawnTimer -= dt;
    if (spawnTimer <= 0) { spawn(); spawnTimer = Math.max(.34, .76 - score / 750) * random(.75, 1.3); }
    for (let i = objects.length - 1; i >= 0; i--) {
      const obj = objects[i]; obj.y += obj.speed * dt; obj.angle += obj.spin * dt;
      if (Math.hypot(obj.x - player.x, obj.y - player.y) < obj.radius + player.radius - 5) {
        objects.splice(i, 1);
        if (obj.type === 'star') {
          score += 10; burst(obj.x, obj.y, '#ffd37d', 11); tone(660 + Math.min(score, 400), .12);
          if (score > best) { best = score; localStorage.setItem('starfall-best', String(best)); }
          updateScoreboard();
        } else if (player.invulnerable <= 0) {
          lives--; player.invulnerable = 1.2; burst(obj.x, obj.y, '#ff6688', 17); tone(130, .22, 'sawtooth', .025); updateScoreboard();
          if (lives <= 0) finish();
        }
      } else if (obj.y > height + 30) objects.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawStar(x, y, points, outer, inner, angle) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 ? inner : outer;
      const a = angle + i * Math.PI / points - Math.PI / 2;
      const px = x + Math.cos(a) * radius, py = y + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    for (const s of backgroundStars) {
      ctx.globalAlpha = .32 + .3 * Math.sin(time / 750 + s.phase);
      ctx.fillStyle = '#dce7ff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const ground = ctx.createLinearGradient(0, height - 55, 0, height);
    ground.addColorStop(0, '#253e7800'); ground.addColorStop(1, '#4160ae44');
    ctx.fillStyle = ground; ctx.fillRect(0, height - 55, width, 55);
    for (const obj of objects) {
      ctx.save(); ctx.shadowBlur = 18;
      if (obj.type === 'star') {
        ctx.shadowColor = '#ffc45c'; ctx.fillStyle = '#ffd47d'; drawStar(obj.x, obj.y, 5, 16, 7, obj.angle); ctx.fill();
      } else {
        ctx.shadowColor = '#ff456d'; ctx.fillStyle = '#fb6685'; ctx.beginPath(); ctx.arc(obj.x, obj.y, 17, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffc0bd'; ctx.beginPath(); ctx.arc(obj.x - 5, obj.y - 5, 4, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!(player.invulnerable > 0 && Math.floor(time / 95) % 2)) {
      ctx.save(); ctx.translate(player.x, player.y); ctx.shadowColor = '#91d7ff'; ctx.shadowBlur = 23;
      ctx.fillStyle = '#8edaff'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(22, 16); ctx.quadraticCurveTo(0, 9, -22, 16); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#18284e'; ctx.beginPath(); ctx.arc(0, 1, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffca7b'; ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(0, 27 + Math.sin(time / 90) * 3); ctx.lineTo(6, 18); ctx.fill(); ctx.restore();
    }
  }

  function frame(now) {
    const dt = Math.min((now - lastTime) / 1000 || 0, .05); lastTime = now;
    update(dt); draw(now); requestAnimationFrame(frame);
  }

  startButton.addEventListener('click', () => mode === 'paused' ? pause() : start());
  pauseButton.addEventListener('click', pause);
  soundButton.addEventListener('click', () => { muted = !muted; soundButton.setAttribute('aria-pressed', String(muted)); soundButton.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound'); soundButton.textContent = muted ? '♩' : '♪'; });
  window.addEventListener('keydown', event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowLeft', 'ArrowRight', ' '].includes(key)) event.preventDefault();
    if (key === ' ' && !event.repeat) pause(); else keys.add(key);
  });
  window.addEventListener('keyup', event => keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
  window.addEventListener('blur', () => { keys.clear(); if (mode === 'playing') pause(); });
  arena.addEventListener('pointerdown', event => { if (mode !== 'playing') return; arena.setPointerCapture(event.pointerId); player.targetX = event.clientX - arena.getBoundingClientRect().left; });
  arena.addEventListener('pointermove', event => { if (mode === 'playing' && event.buttons) player.targetX = event.clientX - arena.getBoundingClientRect().left; });
  window.addEventListener('resize', sizeCanvas);
  sizeCanvas(); updateScoreboard(); requestAnimationFrame(frame);
})();
