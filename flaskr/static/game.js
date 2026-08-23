(function () {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const titleScreen = document.getElementById("title-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const levelScreen = document.getElementById("level-screen");
  const bossHealth = document.getElementById("boss-health");
  const bossHealthFill = document.getElementById("boss-health-fill");
  const levelResult = document.getElementById("level-result");
  const levelResultText = document.getElementById("level-result-text");
  const nextLevelButton = document.getElementById("next-level-button");
  const startButton = document.getElementById("start-button");
  const resumeButton = document.getElementById("resume-button");
  const scoreEl = document.getElementById("score");
  const highScoreEl = document.getElementById("high-score");
  const levelEl = document.getElementById("level-name");
  const livesEl = document.getElementById("lives");
  const statusEl = document.getElementById("status");
  const levelSelect = document.getElementById("level-select");
  const archer = { x: 78, y: 250 };
  const levels = [
    { name: "Target Practice", type: "balloon", count: 8 },
    { name: "More Target Practice", type: "red-balloon", count: 8 },
    { name: "Bouncing Bubbles", type: "bubble", count: 7 },
    { name: "SLIMED", type: "slime", count: 10 },
    { name: "Unfriendly Skies", type: "bird", count: 12 },
    { name: "Dark Forest", type: "tree", count: 10 },
    { name: "LinkedIn", type: "boss", count: 1, boss: true }
  ];
  const state = { running: false, paused: false, awaitingNext: false, score: 0, high: Number(localStorage.getItem("bow-arrow-high-score") || 0), maxLevel: Math.min(levels.length, Math.max(1, Number(localStorage.getItem("bow-arrow-last-level") || 1))), level: 0, lives: 6, bossHp: 0, targets: [], arrows: [], enemyArrows: [], effects: [], hitStop: 0, drawing: false, autoFireTimer: null, drawStarted: 0, aim: 0, last: 0, nextTarget: 0, spawnTimer: 0 };
  highScoreEl.textContent = state.high;

  function populateLevelSelector() {
    levelSelect.innerHTML = "";
    levels.forEach((level, index) => {
      const option = document.createElement("option"); option.value = index; option.textContent = "Level " + (index + 1) + ": " + level.name; option.disabled = index >= state.maxLevel; levelSelect.appendChild(option);
    });
    levelSelect.value = String(state.maxLevel - 1);
  }
  function setBossHealth() { const visible = levels[state.level].boss && state.bossHp > 0; bossHealth.hidden = !visible; if (visible) bossHealthFill.style.width = (state.bossHp / 100 * 100) + "%"; }

  function setStatus(text) { statusEl.textContent = text; }
  function setHud() {
    scoreEl.textContent = state.score;
    highScoreEl.textContent = state.high;
    levelEl.textContent = "Level " + (state.level + 1) + ": " + levels[state.level].name;
    livesEl.innerHTML = "";
    for (let i = 0; i < state.lives; i += 1) { const life = document.createElement("i"); life.className = "life"; livesEl.appendChild(life); }
  }
  function pointer(event) { const r = canvas.getBoundingClientRect(); return { x: (event.clientX - r.left) * W / r.width, y: (event.clientY - r.top) * H / r.height }; }
  function aimAt(point) { const oldY = archer.y; archer.y = Math.max(60, Math.min(H - 55, point.y)); state.aim = Math.atan2(point.y - oldY, Math.max(20, point.x - archer.x)); }

  function startGame() {
    state.running = true; state.paused = false; state.awaitingNext = false; state.score = 0; state.level = Number(levelSelect.value) || 0; state.lives = 6; state.bossHp = 0; state.arrows = []; state.enemyArrows = []; state.targets = []; state.effects = []; state.hitStop = 0; state.nextTarget = 0; state.spawnTimer = 0; state.maxLevel = Math.max(state.maxLevel, state.level + 1); localStorage.setItem("bow-arrow-last-level", state.maxLevel);
    titleScreen.querySelector("h1").textContent = "Bow and Arrow"; titleScreen.querySelector(".subtitle").innerHTML = "In Search of the<br><b>GREATEST Archer</b>"; startButton.textContent = "Begin Quest";
    titleScreen.hidden = true; pauseScreen.hidden = true; levelScreen.hidden = true; beginLevel(); setHud(); setStatus("Press and hold the left button to fire a rapid stream of arrows."); canvas.focus(); requestAnimationFrame(frame);
  }
  function beginLevel() {
    state.targets = []; state.arrows = []; state.enemyArrows = []; state.effects = []; state.hitStop = 0; state.nextTarget = 0; state.spawnTimer = 0; state.bossHp = levels[state.level].boss ? 100 : 0; setBossHealth(); setHud();
    setStatus("Level " + (state.level + 1) + ": " + levels[state.level].name);
  }
  function nextLevel() {
    if (state.level < levels.length - 1) { state.level += 1; beginLevel(); }
    else { state.running = false; setStatus("You have found the Black Archer! Final score: " + state.score); startButton.textContent = "Play again"; titleScreen.hidden = false; }
  }
  function completeLevel() {
    state.running = false; state.awaitingNext = true; levelResult.textContent = "Level " + (state.level + 1) + " Complete!"; levelResultText.textContent = "Score: " + state.score + " — your aim is true."; nextLevelButton.textContent = state.level < levels.length - 1 ? "Next Level" : "Finish Quest"; levelScreen.hidden = false;
  }
  function continueQuest() {
    levelScreen.hidden = true; state.awaitingNext = false; state.maxLevel = Math.max(state.maxLevel, Math.min(levels.length, state.level + 2)); localStorage.setItem("bow-arrow-last-level", state.maxLevel); populateLevelSelector(); bossHealth.hidden = true;
    if (state.level < levels.length - 1) { state.level += 1; state.running = true; beginLevel(); state.last = performance.now(); requestAnimationFrame(frame); }
    else { titleScreen.querySelector("h1").textContent = "Quest Complete"; titleScreen.querySelector(".subtitle").innerHTML = "The greatest archer!<br><b>Score: " + state.score + "</b>"; startButton.textContent = "Play again"; titleScreen.hidden = false; }
  }
  function fire() {
    if (!state.running || state.paused) return;
    const power = Math.min(1, (performance.now() - state.drawStarted) / 1100);
    const speed = 285 + power * 170;
    state.arrows.push({ x: archer.x + 27, y: archer.y - 22, vx: speed, vy: 0, age: 0 });
  }
  function addImpact(x, y, kind) { state.effects.push({ x: x, y: y, kind: kind, life: .34, maxLife: .34, score: kind === "boss" ? 25 : 100 }); state.hitStop = .018; }
  function updateEffects(dt) { state.effects = state.effects.filter((effect) => { effect.life -= dt; return effect.life > 0; }); }
  function stopAutoFire() { if (state.autoFireTimer !== null) { clearInterval(state.autoFireTimer); state.autoFireTimer = null; } }
  function startDraw(event) { if (!state.running || state.paused) return; event.preventDefault(); stopAutoFire(); state.drawing = true; state.drawStarted = performance.now(); aimAt(pointer(event)); fire(); state.autoFireTimer = setInterval(fire, 100); canvas.setPointerCapture(event.pointerId); }
  function moveDraw(event) { if (state.drawing) aimAt(pointer(event)); }
  function endDraw(event) { if (!state.drawing) return; aimAt(pointer(event)); state.drawing = false; stopAutoFire(); }

  function createTarget() {
    const type = levels[state.level].type;
    if (type === "boss") { state.targets.push({ type: type, x: W - 135, y: H / 2, r: 65, speed: 0, phase: 0, shootTimer: 1.1, alive: true }); return; }
    const rising = type === "balloon" || type === "red-balloon";
    const colors = ["#db2020", "#f0d12c", "#3475c4"];
    const colorIndex = Math.floor(Math.random() * colors.length);
    const target = { type: type, x: rising ? 180 + Math.random() * 560 : W + 35, y: rising ? H + 35 : 60 + Math.random() * (H - 160), r: type === "tree" ? 25 : 19, speed: rising ? [58, 74, 91][colorIndex] : 35 + state.level * 9 + Math.random() * 28, color: colors[colorIndex], phase: Math.random() * 6, alive: true };
    state.targets.push(target);
  }
  function update(dt) {
    const level = levels[state.level];
    state.spawnTimer -= dt;
    if (state.targets.length + state.nextTarget < level.count && state.spawnTimer <= 0) { state.nextTarget += 1; createTarget(); state.spawnTimer = .34; }
    state.arrows.forEach((a) => { a.x += a.vx * dt; a.age += dt; });
    state.enemyArrows.forEach((a) => { a.x += a.vx * dt; a.age += dt; });
    state.targets.forEach((t) => { if (t.type === "boss") { t.phase += dt; t.y = H / 2 + Math.sin(t.phase * 1.5) * 100; t.shootTimer -= dt; if (t.shootTimer <= 0) { state.enemyArrows.push({ x: t.x - 72, y: t.y, vx: -245, vy: 0, age: 0, enemy: true }); t.shootTimer = .85; } } else if (t.type === "balloon" || t.type === "red-balloon") { t.y -= t.speed * dt; t.x += Math.sin(t.phase + t.y / 45) * 5 * dt; } else { t.x -= t.speed * dt; t.y += Math.sin(t.phase + t.x / 48) * 18 * dt; } });
    state.arrows = state.arrows.filter((a) => a.x < W + 50 && a.y > -40 && a.y < H + 40 && a.age < 3);
    state.enemyArrows = state.enemyArrows.filter((a) => a.x > -50 && a.age < 4);
    for (let i = state.enemyArrows.length - 1; i >= 0; i -= 1) { const arrow = state.enemyArrows[i]; if (Math.hypot(arrow.x - archer.x, arrow.y - (archer.y - 22)) < 20) { state.enemyArrows.splice(i, 1); state.lives -= 1; setHud(); if (state.lives <= 0) return gameOver(); } }
    for (let i = state.targets.length - 1; i >= 0; i -= 1) {
      const target = state.targets[i];
      if (target.type === "boss") {
        for (let j = state.arrows.length - 1; j >= 0; j -= 1) { const arrow = state.arrows[j]; if (Math.hypot(arrow.x - target.x, arrow.y - target.y) < target.r + 8) { state.arrows.splice(j, 1); addImpact(target.x, target.y, "boss"); state.bossHp -= 1; state.score += 25; if (state.score > state.high) { state.high = state.score; localStorage.setItem("bow-arrow-high-score", state.high); } setBossHealth(); setHud(); if (state.bossHp <= 0) { state.targets.splice(i, 1); state.score += 1000; setHud(); bossHealth.hidden = true; } break; } }
        continue;
      }
      if ((target.type === "balloon" || target.type === "red-balloon") ? target.y < -45 : target.x < -45) { state.targets.splice(i, 1); state.lives -= 1; setHud(); if (state.lives <= 0) return gameOver(); continue; }
      for (let j = state.arrows.length - 1; j >= 0; j -= 1) {
        const arrow = state.arrows[j];
        if (Math.hypot(arrow.x - target.x, arrow.y - target.y) < target.r + 8) { state.targets.splice(i, 1); addImpact(target.x, target.y, target.type); state.score += target.type === "tree" ? 150 : 100; if (state.score > state.high) { state.high = state.score; localStorage.setItem("bow-arrow-high-score", state.high); } setHud(); break; }
      }
    }
    if (state.targets.length === 0 && state.nextTarget >= level.count) completeLevel();
  }
  function gameOver() { state.running = false; state.drawing = false; stopAutoFire(); startButton.textContent = "Try again"; setStatus("The quest has ended. Final score: " + state.score); titleScreen.querySelector("h1").textContent = "Game Over"; titleScreen.querySelector(".subtitle").innerHTML = "Score: <b>" + state.score + "</b>"; titleScreen.hidden = false; }

  function draw() {
    ctx.fillStyle = "#00a000"; ctx.fillRect(0, 0, W, H);
    state.targets.forEach(drawTarget); state.arrows.forEach(drawArrow); state.enemyArrows.forEach(drawArrow); drawArcher(); drawEffects();
  }
  function drawEffects() { state.effects.forEach((effect) => { const progress = 1 - effect.life / effect.maxLife; const radius = 8 + progress * 34; const alpha = Math.max(0, 1 - progress); ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = effect.kind === "boss" ? "#fff36a" : "#fff"; ctx.lineWidth = 4 - progress * 2; ctx.beginPath(); ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = effect.kind === "boss" ? "#ffd52e" : "#fff8b0"; for (let i = 0; i < 8; i += 1) { const angle = i * Math.PI / 4; const inner = radius + 4; const outer = radius + 15 + progress * 8; ctx.beginPath(); ctx.moveTo(effect.x + Math.cos(angle) * inner, effect.y + Math.sin(angle) * inner); ctx.lineTo(effect.x + Math.cos(angle) * outer, effect.y + Math.sin(angle) * outer); ctx.lineWidth = 3; ctx.stroke(); } ctx.font = "bold 14px Arial"; ctx.fillText("+" + effect.score, effect.x + 18, effect.y - 18 - progress * 20); ctx.restore(); }); }
  function drawTarget(t) {
    if (t.type === "boss") return drawBoss(t);
    if (t.type === "balloon" || t.type === "red-balloon") return drawBalloon(t, t.type === "red-balloon" ? "#db2020" : t.color);
    if (t.type === "bubble") { ctx.strokeStyle = "#2269d2"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(t.x, t.y, 25, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = "#f1e9c2"; ctx.beginPath(); ctx.arc(t.x, t.y + 2, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#e56b2e"; ctx.fillRect(t.x - 2, t.y - 14, 4, 24); return; }
    if (t.type === "slime") { ctx.fillStyle = "#8247ad"; ctx.beginPath(); ctx.arc(t.x, t.y, 22, Math.PI, 0); ctx.lineTo(t.x + 22, t.y + 18); ctx.lineTo(t.x + 10, t.y + 12); ctx.lineTo(t.x, t.y + 20); ctx.lineTo(t.x - 11, t.y + 12); ctx.lineTo(t.x - 22, t.y + 18); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#111"; ctx.fillRect(t.x - 8, t.y - 3, 5, 5); ctx.fillRect(t.x + 4, t.y - 3, 5, 5); return; }
    if (t.type === "bird") { ctx.fillStyle = "#f1eee1"; ctx.beginPath(); ctx.arc(t.x, t.y, 17, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#555"; ctx.beginPath(); ctx.moveTo(t.x - 10, t.y); ctx.lineTo(t.x - 33, t.y - 15); ctx.lineTo(t.x - 19, t.y + 7); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#d43a22"; ctx.beginPath(); ctx.moveTo(t.x + 17, t.y - 4); ctx.lineTo(t.x + 31, t.y); ctx.lineTo(t.x + 17, t.y + 4); ctx.fill(); return; }
    ctx.fillStyle = "#18531b"; ctx.fillRect(t.x - 9, t.y - 30, 18, 45); ctx.fillStyle = "#0e3c13"; ctx.beginPath(); ctx.arc(t.x, t.y - 35, 30, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#f4e8b0"; ctx.fillRect(t.x - 7, t.y - 41, 4, 5); ctx.fillRect(t.x + 4, t.y - 41, 4, 5);
  }
  function drawBoss(t) {
    const x = t.x, y = t.y;
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(x - 67, y - 86, 134, 174);
    ctx.fillStyle = "#fff"; ctx.fillRect(x - 72, y - 92, 134, 174);
    ctx.fillStyle = "#2b579a"; ctx.fillRect(x - 72, y - 92, 134, 23);
    ctx.fillStyle = "#0a66c2"; ctx.fillRect(x - 72, y - 92, 134, 23);
    ctx.fillStyle = "#fff"; ctx.font = "bold 18px Arial"; ctx.fillText("in", x - 62, y - 75); ctx.font = "bold 10px Arial"; ctx.fillText("LinkedIn", x - 37, y - 77);
    ctx.fillStyle = "#d9eaf7"; ctx.fillRect(x - 72, y - 69, 134, 35);
    ctx.fillStyle = "#0a66c2"; ctx.beginPath(); ctx.arc(x - 45, y - 52, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#222"; ctx.font = "bold 11px Arial"; ctx.fillText("THE BLACK ARCHER", x - 24, y - 51); ctx.font = "9px Arial"; ctx.fillText("Professional marksman", x - 24, y - 39);
    ctx.fillStyle = "#555"; for (let row = 0; row < 6; row += 1) { ctx.fillRect(x - 55, y - 20 + row * 12, 96 - (row % 3) * 13, 3); }
    ctx.fillStyle = "#0a66c2"; ctx.fillRect(x - 49, y + 54, 59, 13); ctx.fillStyle = "#fff"; ctx.font = "bold 9px Arial"; ctx.fillText("CONNECT", x - 42, y + 64);
    ctx.fillStyle = "#d7d3c8"; ctx.fillRect(x - 72, y + 72, 134, 10);
  }
  function drawBalloon(t, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(t.x, t.y, 19, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.beginPath(); ctx.arc(t.x - 6, t.y - 7, 5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#444"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(t.x, t.y + 19); ctx.lineTo(t.x, t.y + 42); ctx.stroke(); }
  function drawArrow(a) { const angle = Math.atan2(a.vy, a.vx); ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(angle); ctx.strokeStyle = a.enemy ? "#7b1d1d" : "#5a2b12"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(16, 0); ctx.stroke(); ctx.fillStyle = a.enemy ? "#c22" : "#ddd4ae"; ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(13, -6); ctx.lineTo(16, 0); ctx.lineTo(13, 6); ctx.closePath(); ctx.fill(); ctx.restore(); }
  function drawArcher() {
    ctx.save(); ctx.translate(archer.x, archer.y);
    // Boots, legs, and a green tunic.
    ctx.fillStyle = "#111114"; ctx.fillRect(-20, 27, 15, 9); ctx.fillRect(4, 27, 15, 9); ctx.fillStyle = "#38383e"; ctx.fillRect(-22, 34, 18, 4); ctx.fillRect(3, 34, 18, 4);
    ctx.fillStyle = "#29292f"; ctx.fillRect(-13, 0, 10, 29); ctx.fillRect(3, 0, 10, 29);
    ctx.fillStyle = "#151519"; ctx.beginPath(); ctx.moveTo(-17, -32); ctx.lineTo(-34, 16); ctx.lineTo(-17, 10); ctx.lineTo(-7, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#242429"; ctx.beginPath(); ctx.moveTo(-20, -38); ctx.lineTo(17, -38); ctx.lineTo(25, 5); ctx.lineTo(10, 1); ctx.lineTo(1, 12); ctx.lineTo(-24, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#aaaab0"; ctx.fillRect(-21, -2, 43, 4); ctx.fillStyle = "#e1e1df"; ctx.fillRect(-3, -3, 7, 6);
    // Face, ears, brown hair, and bright eyes.
    ctx.fillStyle = "#f0b477"; ctx.fillRect(-13, -65, 27, 27); ctx.fillRect(-17, -58, 4, 11); ctx.fillRect(14, -58, 4, 11);
    ctx.fillStyle = "#4b291b"; ctx.fillRect(-14, -69, 29, 9); ctx.fillRect(-16, -61, 6, 14); ctx.fillRect(10, -61, 7, 14);
    ctx.fillStyle = "#fff"; ctx.fillRect(-8, -53, 6, 5); ctx.fillRect(5, -53, 6, 5); ctx.fillStyle = "#111"; ctx.fillRect(-6, -52, 3, 4); ctx.fillRect(6, -52, 3, 4);
    ctx.fillStyle = "#9a4c2f"; ctx.fillRect(0, -43, 4, 3); ctx.strokeStyle = "#9a4c2f"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(1, -40, 5, .2, 1.1); ctx.stroke();
    // Robin Hood cap and feather.
    ctx.fillStyle = "#16161a"; ctx.beginPath(); ctx.moveTo(-21, -66); ctx.quadraticCurveTo(-8, -85, 14, -73); ctx.lineTo(22, -64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#77777f"; ctx.beginPath(); ctx.moveTo(10, -76); ctx.quadraticCurveTo(20, -96, 27, -82); ctx.quadraticCurveTo(19, -84, 14, -73); ctx.closePath(); ctx.fill();
    // Arm, grip, and a connected decorated longbow.
    ctx.strokeStyle = "#f0b477"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(9, -25); ctx.lineTo(25, -22); ctx.stroke();
    ctx.fillStyle = "#c5c5c5"; ctx.fillRect(21, -29, 8, 14); ctx.fillStyle = "#d3a227"; ctx.fillRect(21, -31, 8, 3); ctx.fillRect(21, -14, 8, 3);
    ctx.strokeStyle = "#6b3519"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(27, -58); ctx.quadraticCurveTo(57, -42, 27, -22); ctx.quadraticCurveTo(57, -2, 27, 14); ctx.stroke();
    ctx.strokeStyle = "#d3a227"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(28, -56); ctx.quadraticCurveTo(53, -41, 28, -22); ctx.quadraticCurveTo(53, -3, 28, 12); ctx.stroke();
    ctx.strokeStyle = "#e8dfbd"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(27, -58); ctx.lineTo(27, -22); ctx.lineTo(27, 14); ctx.stroke();
    if (state.drawing) { ctx.strokeStyle = "#f5d34e"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(27, -22); ctx.lineTo(12, -22); ctx.stroke(); }
    ctx.restore();
  }

  function frame(time) { const dt = Math.min((time - state.last) / 1000 || 0, .04); state.last = time; updateEffects(dt); if (!state.running || state.paused) { draw(); if (state.effects.length && !state.paused) requestAnimationFrame(frame); return; } if (state.hitStop > 0) { state.hitStop -= dt; draw(); requestAnimationFrame(frame); return; } update(dt); draw(); requestAnimationFrame(frame); }
  canvas.addEventListener("pointerdown", startDraw);
  canvas.addEventListener("pointermove", moveDraw);
  canvas.addEventListener("pointerup", endDraw);
  canvas.addEventListener("pointercancel", () => { state.drawing = false; stopAutoFire(); });
  startButton.addEventListener("click", startGame);
  nextLevelButton.addEventListener("click", continueQuest);
  resumeButton.addEventListener("click", () => { state.paused = false; pauseScreen.hidden = true; state.last = performance.now(); requestAnimationFrame(frame); });
  document.querySelectorAll("[data-menu]").forEach((button) => button.addEventListener("click", () => {
    if (button.dataset.menu === "file") { if (state.running) { state.paused = true; pauseScreen.hidden = false; } else startGame(); }
    if (button.dataset.menu === "options") setStatus("Options: press and hold the left mouse button for rapid fire.");
    if (button.dataset.menu === "help") setStatus("Shoot the targets. Move the archer by moving the mouse while drawing the bow.");
  }));
  populateLevelSelector(); setHud(); draw();
}());
