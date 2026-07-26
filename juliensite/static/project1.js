const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
const dotCount = 6600;
const radius = 84;
const dots = [];

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;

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

for (let i = 0; i < dotCount; i += 1) {
  dots.push(createDot());
}

function animate() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  for (const dot of dots) {
    const dx = dot.x - mouseX;
    const dy = dot.y - mouseY;
    const distance = Math.hypot(dx, dy);

    if (distance < radius && distance > 0) {
      const push = (radius - distance) / radius;
      const forceX = (dx / distance) * push * 2.8;
      const forceY = (dy / distance) * push * 2.8;
      dot.x += forceX;
      dot.y += forceY;
    } else {
      dot.x += Math.sin(dot.angle) * dot.drift;
      dot.y += Math.cos(dot.angle) * dot.drift;
      dot.angle += 0.018;
    }

    dot.x = Math.min(window.innerWidth - 3, Math.max(3, dot.x));
    dot.y = Math.min(window.innerHeight - 3, Math.max(3, dot.y));

    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${dot.alpha})`;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(mouseX, mouseY, 10, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.stroke();

  requestAnimationFrame(animate);
}

window.addEventListener('mousemove', (event) => {
  mouseX = event.clientX;
  mouseY = event.clientY;
});

window.addEventListener('resize', () => {
  resizeCanvas();
  mouseX = Math.min(window.innerWidth, Math.max(0, mouseX));
  mouseY = Math.min(window.innerHeight, Math.max(0, mouseY));
});

resizeCanvas();
requestAnimationFrame(animate);
