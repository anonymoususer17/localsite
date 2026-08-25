(() => {
  const canvas = document.getElementById('work-phoenix-canvas');
  if (!canvas) return;

  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const outline = [
    [0.50, 0.055], [0.455, 0.145], [0.395, 0.115], [0.42, 0.195],
    [0.335, 0.135], [0.355, 0.225], [0.255, 0.155], [0.285, 0.255],
    [0.165, 0.195], [0.225, 0.315], [0.075, 0.29], [0.19, 0.395],
    [0.045, 0.43], [0.22, 0.48], [0.105, 0.575], [0.285, 0.55],
    [0.205, 0.68], [0.395, 0.61], [0.405, 0.755], [0.46, 0.70],
    [0.445, 0.865], [0.50, 0.955], [0.555, 0.865], [0.54, 0.70],
    [0.595, 0.755], [0.605, 0.61], [0.795, 0.68], [0.715, 0.55],
    [0.895, 0.575], [0.78, 0.48], [0.955, 0.43], [0.81, 0.395],
    [0.925, 0.29], [0.775, 0.315], [0.835, 0.195], [0.715, 0.255],
    [0.745, 0.155], [0.645, 0.225], [0.665, 0.135], [0.58, 0.195],
    [0.605, 0.115], [0.545, 0.145]
  ];
  const letters = ['W', 'O', 'R', 'K'].map((text, index) => ({
    text,
    x: 0.38 + (index % 2) * 0.20,
    y: 0.36 + Math.floor(index / 2) * 0.22,
    vx: reducedMotion ? 0 : (index % 2 ? -1 : 1) * (0.075 + index * 0.008),
    vy: reducedMotion ? 0 : (index < 2 ? 1 : -1) * (0.065 + index * 0.007),
    radius: 0.057
  }));
  const flames = [];
  let lastTime = performance.now();
  let flameAccumulator = 0;

  function pointInPolygon(x, y) {
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [xi, yi] = outline[i];
      const [xj, yj] = outline[j];
      if (((yi > y) !== (yj > y)) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function nearestEdge(x, y) {
    let best = { distance: Infinity, nx: 0, ny: 0 };
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i];
      const b = outline[(i + 1) % outline.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      const px = a[0] + t * dx;
      const py = a[1] + t * dy;
      const distance = Math.hypot(x - px, y - py);
      if (distance < best.distance) {
        const length = Math.hypot(x - px, y - py) || 1;
        best = { distance, nx: (x - px) / length, ny: (y - py) / length };
      }
    }
    return best;
  }

  function updateLetters(dt) {
    for (const letter of letters) {
      letter.x += letter.vx * dt;
      letter.y += letter.vy * dt;
      const edge = nearestEdge(letter.x, letter.y);
      if (!pointInPolygon(letter.x, letter.y) || edge.distance < letter.radius) {
        const direction = pointInPolygon(letter.x, letter.y) ? 1 : -1;
        letter.x += edge.nx * (letter.radius - edge.distance + 0.004) * direction;
        letter.y += edge.ny * (letter.radius - edge.distance + 0.004) * direction;
        const dot = letter.vx * edge.nx + letter.vy * edge.ny;
        letter.vx -= 2 * dot * edge.nx;
        letter.vy -= 2 * dot * edge.ny;
      }
    }

    for (let i = 0; i < letters.length; i++) {
      for (let j = i + 1; j < letters.length; j++) {
        const a = letters[i];
        const b = letters[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 0.001;
        const minimum = a.radius + b.radius;
        if (distance >= minimum) continue;
        const nx = dx / distance;
        const ny = dy / distance;
        const overlap = (minimum - distance) / 2;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relative < 0) {
          a.vx += relative * nx;
          a.vy += relative * ny;
          b.vx -= relative * nx;
          b.vy -= relative * ny;
        }
      }
    }
  }

  function spawnFlame() {
    const edgeIndex = Math.floor(Math.random() * outline.length);
    const a = outline[edgeIndex];
    const b = outline[(edgeIndex + 1) % outline.length];
    const amount = Math.random();
    const x = a[0] + (b[0] - a[0]) * amount;
    const y = a[1] + (b[1] - a[1]) * amount;
    const fromCenterX = x - 0.5;
    const fromCenterY = y - 0.5;
    const length = Math.hypot(fromCenterX, fromCenterY) || 1;
    flames.push({
      x,
      y,
      vx: (fromCenterX / length) * (0.025 + Math.random() * 0.025),
      vy: (fromCenterY / length) * 0.018 - 0.045 - Math.random() * 0.025,
      life: 1,
      size: 0.018 + Math.random() * 0.025
    });
  }

  function drawOutline(size) {
    context.save();
    context.beginPath();
    outline.forEach(([x, y], index) => index ? context.lineTo(x * size, y * size) : context.moveTo(x * size, y * size));
    context.closePath();
    context.lineJoin = 'round';
    context.lineWidth = size * 0.018;
    context.strokeStyle = '#ff6d00';
    context.shadowColor = '#ff3d00';
    context.shadowBlur = size * 0.05;
    context.stroke();
    context.lineWidth = size * 0.006;
    context.strokeStyle = '#fff59d';
    context.stroke();
    drawPhoenixDetails(size);
    context.restore();
  }

  function drawPhoenixDetails(size) {
    const drawLine = (points, width = 0.008, alpha = 0.72) => {
      context.beginPath();
      points.forEach(([x, y], index) => index ? context.lineTo(x * size, y * size) : context.moveTo(x * size, y * size));
      context.lineWidth = size * width;
      context.strokeStyle = `rgba(255, 145, 0, ${alpha})`;
      context.shadowColor = '#ff6d00';
      context.shadowBlur = size * 0.018;
      context.stroke();
    };

    // Layered flight feathers on both wings.
    drawLine([[0.47, 0.23], [0.36, 0.26], [0.23, 0.34], [0.10, 0.40]]);
    drawLine([[0.45, 0.29], [0.32, 0.34], [0.19, 0.43]], 0.007, 0.6);
    drawLine([[0.43, 0.36], [0.30, 0.42], [0.18, 0.52]], 0.007, 0.55);
    drawLine([[0.53, 0.23], [0.64, 0.26], [0.77, 0.34], [0.90, 0.40]]);
    drawLine([[0.55, 0.29], [0.68, 0.34], [0.81, 0.43]], 0.007, 0.6);
    drawLine([[0.57, 0.36], [0.70, 0.42], [0.82, 0.52]], 0.007, 0.55);

    // Breast, split tail feathers and small hooked talons.
    drawLine([[0.47, 0.25], [0.44, 0.42], [0.46, 0.61], [0.50, 0.76]], 0.009, 0.82);
    drawLine([[0.53, 0.25], [0.56, 0.42], [0.54, 0.61], [0.50, 0.76]], 0.009, 0.82);
    drawLine([[0.50, 0.70], [0.47, 0.82], [0.50, 0.93]], 0.007, 0.65);
    drawLine([[0.50, 0.70], [0.53, 0.82], [0.50, 0.93]], 0.007, 0.65);
    drawLine([[0.45, 0.59], [0.40, 0.65], [0.37, 0.63]], 0.008, 0.78);
    drawLine([[0.55, 0.59], [0.60, 0.65], [0.63, 0.63]], 0.008, 0.78);

    // Crown, eyes and a small beak give the central head a clear identity.
    drawLine([[0.465, 0.205], [0.50, 0.15], [0.535, 0.205]], 0.009, 0.9);
    context.fillStyle = '#fff59d';
    context.shadowColor = '#ff3d00';
    context.shadowBlur = size * 0.025;
    context.beginPath();
    context.arc(0.478 * size, 0.215 * size, 0.009 * size, 0, Math.PI * 2);
    context.arc(0.522 * size, 0.215 * size, 0.009 * size, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(0.475 * size, 0.235 * size);
    context.lineTo(0.50 * size, 0.275 * size);
    context.lineTo(0.525 * size, 0.235 * size);
    context.closePath();
    context.fillStyle = '#ffb300';
    context.fill();
  }

  function render(now) {
    const bounds = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(bounds.width * dpr);
    const pixelHeight = Math.round(bounds.height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, bounds.width, bounds.height);
    const size = Math.min(bounds.width, bounds.height);
    const dt = Math.min((now - lastTime) / 1000, 0.034);
    lastTime = now;

    updateLetters(dt);
    if (!reducedMotion) {
      flameAccumulator += dt;
      while (flameAccumulator > 0.025) {
        spawnFlame();
        flameAccumulator -= 0.025;
      }
    }
    for (let index = flames.length - 1; index >= 0; index--) {
      const flame = flames[index];
      flame.x += flame.vx * dt;
      flame.y += flame.vy * dt;
      flame.life -= dt * 1.75;
      if (flame.life <= 0) {
        flames.splice(index, 1);
        continue;
      }
      const gradient = context.createRadialGradient(flame.x * size, flame.y * size, 0, flame.x * size, flame.y * size, flame.size * size);
      gradient.addColorStop(0, `rgba(255,255,180,${flame.life})`);
      gradient.addColorStop(0.35, `rgba(255,109,0,${flame.life * 0.9})`);
      gradient.addColorStop(1, 'rgba(229,57,53,0)');
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(flame.x * size, flame.y * size, flame.size * size, 0, Math.PI * 2);
      context.fill();
    }

    drawOutline(size);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `900 ${Math.round(size * 0.105)}px Arial, Helvetica, sans-serif`;
    for (const letter of letters) {
      context.lineWidth = size * 0.018;
      context.strokeStyle = '#fff';
      context.strokeText(letter.text, letter.x * size, letter.y * size);
      context.fillStyle = '#1a73e8';
      context.fillText(letter.text, letter.x * size, letter.y * size);
    }
    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
