(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const scoreEl = document.getElementById("score");
  const livesEl = document.getElementById("lives");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayMsg = document.getElementById("overlay-msg");
  const restartBtn = document.getElementById("restart");

  // --- Config ---
  const PLAYER_W = 40;
  const PLAYER_H = 18;
  const PLAYER_SPEED = 320; // px/sec
  const BULLET_SPEED = 480;
  const ALIEN_BULLET_SPEED = 220;
  const ALIEN_COLS = 8;
  const ALIEN_ROWS = 4;
  const ALIEN_W = 32;
  const ALIEN_H = 24;
  const ALIEN_GAP_X = 20;
  const ALIEN_GAP_Y = 18;
  const ALIEN_DROP = 24;

  // --- State ---
  let player, bullets, alienBullets, aliens, alienDir, alienSpeed;
  let score, lives, running, lastTime, fireCooldown, alienFireTimer;
  const keys = { left: false, right: false, fire: false };

  function resetGame() {
    player = { x: W / 2 - PLAYER_W / 2, y: H - PLAYER_H - 16 };
    bullets = [];
    alienBullets = [];
    aliens = [];
    alienDir = 1;
    alienSpeed = 40; // px/sec horizontal
    score = 0;
    lives = 3;
    fireCooldown = 0;
    alienFireTimer = 0;
    running = true;

    const gridW = ALIEN_COLS * ALIEN_W + (ALIEN_COLS - 1) * ALIEN_GAP_X;
    const startX = (W - gridW) / 2;
    const startY = 60;
    for (let r = 0; r < ALIEN_ROWS; r++) {
      for (let c = 0; c < ALIEN_COLS; c++) {
        aliens.push({
          x: startX + c * (ALIEN_W + ALIEN_GAP_X),
          y: startY + r * (ALIEN_H + ALIEN_GAP_Y),
          alive: true,
          row: r,
        });
      }
    }
    updateHud();
    overlay.classList.add("hidden");
  }

  function updateHud() {
    scoreEl.textContent = score;
    livesEl.textContent = lives;
  }

  function endGame(won) {
    running = false;
    overlayTitle.textContent = won ? "YOU WIN" : "GAME OVER";
    overlayMsg.textContent = "Final score: " + score;
    overlay.classList.remove("hidden");
  }

  // --- Input ---
  document.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft") keys.left = true;
    else if (e.code === "ArrowRight") keys.right = true;
    else if (e.code === "Space") {
      keys.fire = true;
      e.preventDefault();
    }
  });
  document.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft") keys.left = false;
    else if (e.code === "ArrowRight") keys.right = false;
    else if (e.code === "Space") keys.fire = false;
  });
  restartBtn.addEventListener("click", () => {
    resetGame();
    lastTime = performance.now();
  });

  // --- Collision helper ---
  function hit(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  // --- Update ---
  function update(dt) {
    // Player movement
    if (keys.left) player.x -= PLAYER_SPEED * dt;
    if (keys.right) player.x += PLAYER_SPEED * dt;
    player.x = Math.max(0, Math.min(W - PLAYER_W, player.x));

    // Player firing
    fireCooldown -= dt;
    if (keys.fire && fireCooldown <= 0) {
      bullets.push({ x: player.x + PLAYER_W / 2 - 2, y: player.y - 10 });
      fireCooldown = 0.35;
    }

    // Player bullets
    for (const b of bullets) b.y -= BULLET_SPEED * dt;
    bullets = bullets.filter((b) => b.y + 12 > 0);

    // Alien bullets
    for (const b of alienBullets) b.y += ALIEN_BULLET_SPEED * dt;
    alienBullets = alienBullets.filter((b) => b.y < H);

    // Alien movement
    const living = aliens.filter((a) => a.alive);
    if (living.length === 0) {
      endGame(true);
      return;
    }
    let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const a of living) {
      minX = Math.min(minX, a.x);
      maxX = Math.max(maxX, a.x + ALIEN_W);
      maxY = Math.max(maxY, a.y + ALIEN_H);
    }
    // Speed ramps up as aliens are destroyed
    const speed = alienSpeed + (ALIEN_ROWS * ALIEN_COLS - living.length) * 4;
    let drop = false;
    if (alienDir > 0 && maxX + speed * dt >= W) drop = true;
    if (alienDir < 0 && minX - speed * dt <= 0) drop = true;
    if (drop) {
      alienDir *= -1;
      for (const a of living) a.y += ALIEN_DROP;
    } else {
      for (const a of living) a.x += alienDir * speed * dt;
    }

    // Aliens reach the player line
    if (maxY >= player.y) {
      endGame(false);
      return;
    }

    // Alien firing: a random living alien shoots periodically
    alienFireTimer -= dt;
    if (alienFireTimer <= 0) {
      const shooter = living[Math.floor(Math.random() * living.length)];
      alienBullets.push({ x: shooter.x + ALIEN_W / 2 - 2, y: shooter.y + ALIEN_H });
      alienFireTimer = 0.6 + Math.random() * 0.8;
    }

    // Player bullets vs aliens
    for (const b of bullets) {
      for (const a of living) {
        if (a.alive && hit(b.x, b.y, 4, 12, a.x, a.y, ALIEN_W, ALIEN_H)) {
          a.alive = false;
          b.y = -100; // mark for removal
          score += (ALIEN_ROWS - a.row) * 10;
          updateHud();
          break;
        }
      }
    }
    bullets = bullets.filter((b) => b.y + 12 > 0);

    // Alien bullets vs player
    for (const b of alienBullets) {
      if (hit(b.x, b.y, 4, 12, player.x, player.y, PLAYER_W, PLAYER_H)) {
        b.y = H + 100;
        lives -= 1;
        updateHud();
        if (lives <= 0) {
          endGame(false);
          return;
        }
      }
    }
    alienBullets = alienBullets.filter((b) => b.y < H);
  }

  // --- Render ---
  function drawShip(x, y) {
    ctx.fillStyle = "#39ff14";
    ctx.fillRect(x, y + 8, PLAYER_W, PLAYER_H - 8);
    ctx.fillRect(x + PLAYER_W / 2 - 4, y, 8, 10);
  }

  function drawAlien(a) {
    ctx.fillStyle = a.row % 2 === 0 ? "#00e5ff" : "#ff4dd2";
    ctx.fillRect(a.x, a.y, ALIEN_W, ALIEN_H);
    ctx.fillStyle = "#000";
    ctx.fillRect(a.x + 6, a.y + 8, 5, 5);
    ctx.fillRect(a.x + ALIEN_W - 11, a.y + 8, 5, 5);
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    drawShip(player.x, player.y);

    for (const a of aliens) if (a.alive) drawAlien(a);

    ctx.fillStyle = "#fff";
    for (const b of bullets) ctx.fillRect(b.x, b.y, 4, 12);

    ctx.fillStyle = "#ff5555";
    for (const b of alienBullets) ctx.fillRect(b.x, b.y, 4, 12);
  }

  // --- Main loop ---
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (running) {
      update(dt);
      render();
    }
    requestAnimationFrame(loop);
  }

  resetGame();
  lastTime = performance.now();
  requestAnimationFrame(loop);
})();
