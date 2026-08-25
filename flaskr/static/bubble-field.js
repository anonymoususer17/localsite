(() => {
  const canvas = document.getElementById('bubble-field');
  if (!canvas) return;

  const context = canvas.getContext('2d', { alpha: true });
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = reducedMotion ? 260 : (window.innerWidth < 700 ? 360 : 620);
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const vx = new Float32Array(count);
  const vy = new Float32Array(count);
  const radius = new Float32Array(count);
  const spriteIndex = new Uint8Array(count);
  const phase = new Float32Array(count);
  const sprites = [];
  const pointer = { x: -10000, y: -10000, active: false };
  let audioContext = null;
  let noiseBuffer = null;
  let lastPopSound = -1;
  let width = 1;
  let height = 1;
  let lastTime = performance.now();

  function makeBubbleSprite(size) {
    const scale = 2;
    const dimension = Math.ceil(size * 2.8 * scale);
    const sprite = document.createElement('canvas');
    sprite.width = dimension;
    sprite.height = dimension;
    const ctx = sprite.getContext('2d');
    ctx.scale(scale, scale);
    const center = dimension / (2 * scale);
    const outerRadius = size * 1.16;

    const body = ctx.createRadialGradient(
      center - size * 0.32, center - size * 0.38, size * 0.05,
      center, center, outerRadius
    );
    body.addColorStop(0, 'rgba(255,255,255,0.30)');
    body.addColorStop(0.22, 'rgba(170,225,255,0.08)');
    body.addColorStop(0.70, 'rgba(120,190,240,0.035)');
    body.addColorStop(0.88, 'rgba(195,130,255,0.10)');
    body.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(center, center, size, 0, Math.PI * 2);
    ctx.fill();

    const rim = ctx.createLinearGradient(center - size, center - size, center + size, center + size);
    rim.addColorStop(0, 'rgba(255,255,255,0.88)');
    rim.addColorStop(0.25, 'rgba(85,195,255,0.52)');
    rim.addColorStop(0.52, 'rgba(255,132,222,0.38)');
    rim.addColorStop(0.76, 'rgba(255,225,105,0.42)');
    rim.addColorStop(1, 'rgba(255,255,255,0.72)');
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(0.75, size * 0.055);
    ctx.beginPath();
    ctx.arc(center, center, size - ctx.lineWidth, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = Math.max(0.7, size * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(center, center, size * 0.73, Math.PI * 1.08, Math.PI * 1.48);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(center - size * 0.40, center - size * 0.43, size * 0.08, size * 0.045, -0.7, 0, Math.PI * 2);
    ctx.fill();
    return sprite;
  }

  const spriteSizes = [7, 9, 11, 13, 16, 19, 22, 26];
  spriteSizes.forEach(size => sprites.push(makeBubbleSprite(size)));

  function randomVelocity() {
    return (Math.random() - 0.5) * 8;
  }

  function enablePopAudio() {
    if (!audioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audioContext = new AudioContext();
      noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (audioContext.state === 'suspended') audioContext.resume();
  }

  function playSoftPop(bubbleRadius) {
    if (!audioContext || audioContext.state !== 'running' || !noiseBuffer) return;
    const now = audioContext.currentTime;
    if (now - lastPopSound < 0.03) return;
    lastPopSound = now;

    const noise = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const noiseGain = audioContext.createGain();
    noise.buffer = noiseBuffer;
    filter.type = 'bandpass';
    filter.frequency.value = 1550 + Math.random() * 550;
    filter.Q.value = 1.35;
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.375, now + 0.002);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
    noise.connect(filter).connect(noiseGain).connect(audioContext.destination);
    noise.start(now, Math.random() * 0.9, 0.052);
    noise.stop(now + 0.055);

    const tone = audioContext.createOscillator();
    const toneGain = audioContext.createGain();
    const pitch = 650 - bubbleRadius * 8 + Math.random() * 45;
    tone.type = 'sine';
    tone.frequency.setValueAtTime(pitch, now);
    tone.frequency.exponentialRampToValueAtTime(Math.max(125, pitch * 0.30), now + 0.065);
    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.exponentialRampToValueAtTime(0.26, now + 0.003);
    toneGain.gain.exponentialRampToValueAtTime(0.09, now + 0.025);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    tone.connect(toneGain).connect(audioContext.destination);
    tone.start(now);
    tone.stop(now + 0.09);
  }

  function resetBubble(index, initial = false, oppositeX = width / 2, oppositeY = height / 2) {
    const selected = Math.floor(Math.random() * spriteSizes.length);
    radius[index] = spriteSizes[selected];
    spriteIndex[index] = selected;
    phase[index] = Math.random() * Math.PI * 2;
    vx[index] = randomVelocity();
    vy[index] = randomVelocity() - 2.5;

    if (initial) {
      x[index] = Math.random() * width;
      y[index] = Math.random() * height;
      return;
    }

    const horizontalExit = Math.abs(oppositeX - width / 2) >= Math.abs(oppositeY - height / 2);
    if (horizontalExit) {
      x[index] = oppositeX < width / 2 ? width + radius[index] : -radius[index];
      y[index] = Math.random() * height;
      vx[index] = x[index] > width ? -Math.abs(vx[index]) - 4 : Math.abs(vx[index]) + 4;
    } else {
      y[index] = oppositeY < height / 2 ? height + radius[index] : -radius[index];
      x[index] = Math.random() * width;
      vy[index] = y[index] > height ? -Math.abs(vy[index]) - 4 : Math.abs(vy[index]) + 4;
    }
  }

  function resize() {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const firstLayout = width === 1 && height === 1;
    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (firstLayout) {
      for (let i = 0; i < count; i++) resetBubble(i, true);
    }
  }

  function movePointer(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  }

  window.addEventListener('pointermove', movePointer, { passive: true });
  window.addEventListener('pointerdown', event => {
    movePointer(event);
    enablePopAudio();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; });
  window.addEventListener('blur', () => { pointer.active = false; });
  window.addEventListener('resize', resize, { passive: true });

  function animate(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.032);
    lastTime = now;
    context.clearRect(0, 0, width, height);

    for (let i = 0; i < count; i++) {
      if (!reducedMotion) {
        vx[i] += Math.sin(now * 0.00035 + phase[i]) * 0.075;
        vy[i] += Math.cos(now * 0.00028 + phase[i]) * 0.055;

        if (pointer.active) {
          const dx = x[i] - pointer.x;
          const dy = y[i] - pointer.y;
          const distanceSquared = dx * dx + dy * dy;
          const popRadius = radius[i] + 1.5;
          if (distanceSquared < popRadius * popRadius) {
            playSoftPop(radius[i]);
            resetBubble(i, false, pointer.x, pointer.y);
            continue;
          }

          const influence = 145 + radius[i];
          if (distanceSquared < influence * influence && distanceSquared > 0.01) {
            const distance = Math.sqrt(distanceSquared);
            const strength = (1 - distance / influence) ** 2 * 1500;
            vx[i] += (dx / distance) * strength * dt;
            vy[i] += (dy / distance) * strength * dt;
          }
        }

        const speed = Math.hypot(vx[i], vy[i]);
        if (speed > 95) {
          vx[i] = (vx[i] / speed) * 95;
          vy[i] = (vy[i] / speed) * 95;
        }
        const damping = Math.pow(0.985, dt * 60);
        vx[i] *= damping;
        vy[i] *= damping;
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
      }

      const margin = radius[i] * 1.6;
      if (x[i] < -margin) x[i] = width + margin;
      else if (x[i] > width + margin) x[i] = -margin;
      if (y[i] < -margin) y[i] = height + margin;
      else if (y[i] > height + margin) y[i] = -margin;

      const sprite = sprites[spriteIndex[i]];
      const drawSize = radius[i] * 2.8;
      context.globalAlpha = 0.58 + Math.sin(now * 0.0007 + phase[i]) * 0.10;
      context.drawImage(sprite, x[i] - drawSize / 2, y[i] - drawSize / 2, drawSize, drawSize);
    }
    context.globalAlpha = 1;
    requestAnimationFrame(animate);
  }

  resize();
  requestAnimationFrame(animate);
})();
