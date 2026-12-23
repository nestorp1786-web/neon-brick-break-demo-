const BEST_KEY = "neon_breaker_best";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const comboEl = document.getElementById("combo");
const livesEl = document.getElementById("lives");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlaySub = document.getElementById("overlay-sub");
const startBtn = document.getElementById("start-btn");
const soundBtn = document.getElementById("sound-btn");

let audioCtx = null;
let soundOn = true;

function beep(freq, duration = 0.06, type = "square") {
  if (!soundOn) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audioCtx) audioCtx = new AudioContextClass();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = 0.04;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

const palette = ["#ff2a85", "#9b5de5", "#00f5d4", "#fee440"];

let best = Number(localStorage.getItem(BEST_KEY)) || 0;
let score = 0;
let combo = 1;
let lives = 3;
let running = false;
let shake = 0;
let keys = { left: false, right: false };

const paddle = { w: 112, h: 12, x: canvas.width / 2 - 56, y: canvas.height - 28, speed: 8.5 };
const ball = { x: canvas.width / 2, y: canvas.height - 46, r: 7, vx: 4.5, vy: -4.5, trail: [] };
let bricks = [];
let particles = [];

function buildBricks() {
  bricks = [];
  const rows = 4;
  const cols = 9;
  const gap = 8;
  const marginX = 36;
  const bw = (canvas.width - marginX * 2 - gap * (cols - 1)) / cols;
  const bh = 20;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      bricks.push({
        x: marginX + c * (bw + gap),
        y: 52 + r * (bh + gap),
        w: bw,
        h: bh,
        color: palette[r % palette.length],
        alive: true
      });
    }
  }
}

function spawnParticles(x, y, color) {
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 3.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      color
    });
  }
}

function resetBall() {
  paddle.x = canvas.width / 2 - paddle.w / 2;
  ball.x = canvas.width / 2;
  ball.y = paddle.y - ball.r - 2;
  const dir = Math.random() > 0.5 ? 1 : -1;
  ball.vx = dir * 4.4;
  ball.vy = -4.6;
  ball.trail = [];
}

function updateHud() {
  scoreEl.textContent = score;
  bestEl.textContent = best;
  comboEl.textContent = `x${combo}`;
  livesEl.textContent = lives;
}

function startGame(title, sub) {
  if (title) {
    overlayTitle.textContent = title;
    overlaySub.textContent = sub;
    overlay.classList.remove("hidden");
    running = false;
    return;
  }
  score = 0;
  combo = 1;
  lives = 3;
  particles = [];
  buildBricks();
  resetBall();
  updateHud();
  overlay.classList.add("hidden");
  running = true;
  beep(520, 0.09, "triangle");
}

function movePaddleFromClientX(clientX) {
  const rect = canvas.getBoundingClientRect();
  const relX = ((clientX - rect.left) / rect.width) * canvas.width;
  paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, relX - paddle.w / 2));
}

canvas.addEventListener("mousemove", (e) => movePaddleFromClientX(e.clientX));
canvas.addEventListener("touchmove", (e) => {
  if (e.touches[0]) movePaddleFromClientX(e.touches[0].clientX);
}, { passive: true });

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a") keys.left = true;
  if (e.key === "ArrowRight" || e.key === "d") keys.right = true;
  if (e.code === "Space" && !running) startGame();
});
window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a") keys.left = false;
  if (e.key === "ArrowRight" || e.key === "d") keys.right = false;
});

startBtn.addEventListener("click", () => startGame());
soundBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  soundBtn.textContent = soundOn ? "SFX: ON" : "SFX: OFF";
});

function step() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    shake *= 0.85;
  }

  ctx.fillStyle = "#040409";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid
  ctx.strokeStyle = "rgba(0, 245, 212, 0.06)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  if (running) {
    if (keys.left) paddle.x = Math.max(0, paddle.x - paddle.speed);
    if (keys.right) paddle.x = Math.min(canvas.width - paddle.w, paddle.x + paddle.speed);

    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 9) ball.trail.shift();

    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.x - ball.r < 0 || ball.x + ball.r > canvas.width) {
      ball.vx *= -1;
      beep(310, 0.04);
    }
    if (ball.y - ball.r < 0) {
      ball.vy *= -1;
      beep(310, 0.04);
    }

    if (
      ball.vy > 0 &&
      ball.y + ball.r >= paddle.y &&
      ball.y - ball.r <= paddle.y + paddle.h &&
      ball.x >= paddle.x &&
      ball.x <= paddle.x + paddle.w
    ) {
      const hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      ball.vx = hit * 6.2;
      ball.vy = -Math.abs(ball.vy);
      combo = 1;
      updateHud();
      beep(440, 0.05);
    }

    for (const b of bricks) {
      if (!b.alive) continue;
      if (
        ball.x + ball.r > b.x &&
        ball.x - ball.r < b.x + b.w &&
        ball.y + ball.r > b.y &&
        ball.y - ball.r < b.y + b.h
      ) {
        b.alive = false;
        ball.vy *= -1;
        score += 10 * combo;
        combo = Math.min(8, combo + 1);
        shake = 6;
        if (score > best) {
          best = score;
          localStorage.setItem(BEST_KEY, String(best));
        }
        spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color);
        updateHud();
        beep(620 + combo * 45, 0.06, "sawtooth");
        break;
      }
    }

    if (bricks.every((b) => !b.alive)) {
      startGame("STAGE CLEAR", `Final score: ${score} — Press PLAY for another run.`);
    }

    if (ball.y - ball.r > canvas.height) {
      lives -= 1;
      combo = 1;
      updateHud();
      beep(170, 0.16, "sawtooth");
      if (lives <= 0) {
        startGame("GAME OVER", `Score: ${score} — Press PLAY to retry.`);
      } else {
        resetBall();
      }
    }
  }

  // Bricks
  for (const b of bricks) {
    if (!b.alive) continue;
    ctx.fillStyle = b.color;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 10;
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }
  ctx.shadowBlur = 0;

  // Paddle
  ctx.fillStyle = "#00f5d4";
  ctx.shadowColor = "#00f5d4";
  ctx.shadowBlur = 14;
  ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
  ctx.shadowBlur = 0;

  // Ball trail & ball
  ball.trail.forEach((p, idx) => {
    ctx.fillStyle = `rgba(255, 42, 133, ${(idx + 1) / (ball.trail.length * 2.5)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ball.r * 0.75, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#ff2a85";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Particles
  particles = particles.filter((pt) => pt.life > 0.05);
  for (const pt of particles) {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life *= 0.92;
    ctx.globalAlpha = pt.life;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, 4, 4);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
  requestAnimationFrame(step);
}

buildBricks();
updateHud();
step();