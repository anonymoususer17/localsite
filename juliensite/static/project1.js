const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
const dots = [];
const radius = 84;
const maxDots = 20000;

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let pointerActive = false;
let frameRequest = null;
let lastTime = 0;
const frameInterval = 1000 / 60;

function getDotCount() {
  return Math.min(maxDots, window.innerWidth * window.innerHeight > 0 ? Math.floor((window.innerWidth * window.innerHeight) / 5) : 2000);
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function createDot() {
  const size = 1 + Math.random() * 3;
  const x = Math.random() * window.innerWidth;
  const y = Math.random() * window.innerHeight;
  const drift = 0.01 + Math.random() * 0.025;

  return {
    x,
    y,
    drift,
    angle: Math.random() * Math.PI * 2,
    size,
    alpha: 0.35 + Math.random() * 0.55,
  };
}

function rebuildDots() {
  dots.length = 0;
  const dotCount = getDotCount();
  for (let i = 0; i < dotCount; i += 1) {
    dots.push(createDot());
  }
  console.log(`Dots: ${dots.length}`);
}

rebuildDots();

function animate(timestamp) {
  if (timestamp - lastTime < frameInterval) {
    frameRequest = requestAnimationFrame(animate);
    return;
  }
  lastTime = timestamp;

  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  const width = window.innerWidth;
  const height = window.innerHeight;
  const pointerRadius = radius;
  const pointerActiveNow = pointerActive;

  for (const dot of dots) {
    if (pointerActiveNow) {
      const dx = dot.x - mouseX;
      const dy = dot.y - mouseY;
      const distance = Math.hypot(dx, dy);

      if (distance < pointerRadius && distance > 0) {
        const push = (pointerRadius - distance) / pointerRadius;
        const forceX = (dx / distance) * push * 2.8;
        const forceY = (dy / distance) * push * 2.8;
        dot.x += forceX;
        dot.y += forceY;
      } else {
        dot.x += Math.sin(dot.angle) * dot.drift;
        dot.y += Math.cos(dot.angle) * dot.drift;
        dot.angle += 0.018;
      }
    } else {
      dot.x += Math.sin(dot.angle) * dot.drift;
      dot.y += Math.cos(dot.angle) * dot.drift;
      dot.angle += 0.018;
    }

    dot.x = Math.min(width - 3, Math.max(3, dot.x));
    dot.y = Math.min(height - 3, Math.max(3, dot.y));

    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${dot.alpha})`;
    ctx.fill();
  }

  if (pointerActiveNow) {
    ctx.beginPath();
    ctx.arc(mouseX, mouseY, 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.stroke();
  }

  frameRequest = requestAnimationFrame(animate);
}

function updatePointer(x, y) {
  mouseX = x;
  mouseY = y;
  pointerActive = true;
}

function pointerHandler(event) {
  const point = event.touches && event.touches[0]
    ? event.touches[0]
    : event.changedTouches && event.changedTouches[0]
      ? event.changedTouches[0]
      : event;

  if (!point) return;
  event.preventDefault();
  updatePointer(point.clientX, point.clientY);
}

function mousePointerHandler(event) {
  updatePointer(event.clientX, event.clientY);
}

canvas.addEventListener('pointermove', mousePointerHandler);
canvas.addEventListener('pointerdown', mousePointerHandler);
canvas.addEventListener('touchmove', pointerHandler, { passive: false });
canvas.addEventListener('touchstart', pointerHandler, { passive: false });
canvas.addEventListener('touchend', () => {
  pointerActive = false;
});
canvas.addEventListener('touchcancel', () => {
  pointerActive = false;
});
canvas.addEventListener('pointerleave', () => {
  pointerActive = false;
});
canvas.addEventListener('pointerup', () => {
  pointerActive = false;
});

window.addEventListener('resize', () => {
  resizeCanvas();
  rebuildDots();
  mouseX = Math.min(window.innerWidth, Math.max(0, mouseX));
  mouseY = Math.min(window.innerHeight, Math.max(0, mouseY));
});

resizeCanvas();
frameRequest = requestAnimationFrame(animate);
