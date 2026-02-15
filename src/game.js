const TERRAIN = {
  PASSAVEL: 'passavel',
  SOLIDO: 'solido',
  LIQUIDO: 'liquido',
  DEPRESSAO: 'depressao',
};

const DIFFICULTIES = {
  '1': { label: 'Fácil', health: 340, targets: 10, predatorMultiplier: 0.7 },
  '2': { label: 'Normal', health: 260, targets: 15, predatorMultiplier: 1.0 },
  '3': { label: 'Difícil', health: 190, targets: 22, predatorMultiplier: 1.35 },
};

const ANIMALS = [
  { kind: 'serpente', color: '#db8cff', damage: 7, baseSpeed: 0.026, aggro: 5 },
  { kind: 'aranha', color: '#202020', damage: 5, baseSpeed: 0.021, aggro: 4 },
  { kind: 'urso polar', color: '#f3f3f3', damage: 25, baseSpeed: 0.015, aggro: 7 },
  { kind: 'tigre', color: '#ffc064', damage: 8, baseSpeed: 0.025, aggro: 6 },
  { kind: 'lobo', color: '#9da5b8', damage: 5, baseSpeed: 0.027, aggro: 6 },
  { kind: 'urso kodiak', color: '#6f4f32', damage: 40, baseSpeed: 0.01, aggro: 7 },
  { kind: 'vespa', color: '#ff4e57', damage: 2, baseSpeed: 0.03, aggro: 4 },
];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const ui = {
  difficultyLabel: document.getElementById('difficultyLabel'),
  health: document.getElementById('health'),
  captured: document.getElementById('captured'),
  totalTargets: document.getElementById('totalTargets'),
  hits: document.getElementById('hits'),
  score: document.getElementById('score'),
  timer: document.getElementById('timer'),
  message: document.getElementById('message'),
};

const game = {
  width: 34,
  height: 34,
  tileW: 42,
  tileH: 20,
  originX: canvas.width / 2,
  originY: 100,
  difficultyKey: '2',
  terrain: [],
  player: null,
  enemies: [],
  animals: [],
  items: [],
  captured: 0,
  hits: 0,
  score: 0,
  running: true,
  startedAt: performance.now(),
  lastTick: performance.now(),
};

function isoToScreen(x, y, z = 0) {
  return {
    x: game.originX + (x - y) * (game.tileW / 2),
    y: game.originY + (x + y) * (game.tileH / 2) - z,
  };
}

function randomCell(filter) {
  while (true) {
    const x = Math.floor(Math.random() * game.width);
    const y = Math.floor(Math.random() * game.height);
    if (!filter || filter(x, y)) return { x, y };
  }
}

function walkable(x, y) {
  if (x < 0 || y < 0 || x >= game.width || y >= game.height) return false;
  const t = game.terrain[y][x];
  return t !== TERRAIN.SOLIDO && t !== TERRAIN.DEPRESSAO;
}

function initialize(difficulty = game.difficultyKey) {
  game.difficultyKey = difficulty;
  const settings = DIFFICULTIES[difficulty];
  game.terrain = Array.from({ length: game.height }, (_, y) =>
    Array.from({ length: game.width }, (_, x) => {
      const v = Math.random();
      if (v < 0.08 || x === 0 || y === 0 || x === game.width - 1 || y === game.height - 1) return TERRAIN.SOLIDO;
      if (v < 0.14) return TERRAIN.DEPRESSAO;
      if (v < 0.26) return TERRAIN.LIQUIDO;
      return TERRAIN.PASSAVEL;
    }),
  );

  game.player = { ...randomCell(walkable), color: '#ffe16e', health: settings.health };
  game.enemies = Array.from({ length: settings.targets }, () => ({
    ...randomCell((x, y) => walkable(x, y) && distance(x, y, game.player.x, game.player.y) > 7),
    alive: true,
  }));

  game.animals = Array.from({ length: 35 }, (_, i) => {
    const profile = ANIMALS[i % ANIMALS.length];
    return {
      ...profile,
      ...randomCell((x, y) => walkable(x, y)),
      cooldown: Math.random() * 200,
      speed: profile.baseSpeed * settings.predatorMultiplier,
    };
  });

  game.items = Array.from({ length: 10 }, () => ({
    ...randomCell((x, y) => walkable(x, y)),
    kind: 'life',
  }));

  game.captured = 0;
  game.hits = 0;
  game.score = 0;
  game.running = true;
  game.startedAt = performance.now();
  game.lastTick = performance.now();
  ui.message.textContent = 'Missão iniciada. Capture os terroristas e sobreviva à fauna local.';
  updateUI();
}

function distance(x1, y1, x2, y2) {
  return Math.abs(x1 - x2) + Math.abs(y1 - y2);
}

function movePlayer(dx, dy) {
  if (!game.running) return;
  const nx = game.player.x + dx;
  const ny = game.player.y + dy;
  if (!walkable(nx, ny)) return;
  game.player.x = nx;
  game.player.y = ny;

  for (const target of game.enemies) {
    if (target.alive && target.x === nx && target.y === ny) {
      target.alive = false;
      game.captured += 1;
      game.score += 120;
      ui.message.textContent = 'Terrorista capturado!';
    }
  }

  const item = game.items.find((it) => it.x === nx && it.y === ny);
  if (item) {
    game.player.health += 25;
    game.score += 40;
    game.items = game.items.filter((it) => it !== item);
    ui.message.textContent = 'Kit de vida coletado.';
  }

  endConditions();
  updateUI();
}

function updateAnimals(dt) {
  if (!game.running) return;
  for (const a of game.animals) {
    a.cooldown -= dt;
    if (a.cooldown > 0) continue;
    a.cooldown = 25 + Math.random() * 220;

    let nx = a.x;
    let ny = a.y;
    const d = distance(a.x, a.y, game.player.x, game.player.y);
    if (d <= a.aggro) {
      nx += Math.sign(game.player.x - a.x);
      ny += Math.sign(game.player.y - a.y);
    } else {
      nx += Math.floor(Math.random() * 3) - 1;
      ny += Math.floor(Math.random() * 3) - 1;
    }

    if (walkable(nx, ny)) {
      a.x = nx;
      a.y = ny;
    }

    if (a.x === game.player.x && a.y === game.player.y) {
      game.player.health -= a.damage;
      game.hits += 1;
      game.score = Math.max(0, game.score - a.damage * 2);
      ui.message.textContent = `Ataque de ${a.kind}!`;
    }
  }

  endConditions();
  updateUI();
}

function endConditions() {
  const total = game.enemies.length;
  if (game.player.health <= 0) {
    game.running = false;
    ui.message.textContent = 'Missão fracassou. Seu agente foi abatido pela vida selvagem.';
  } else if (game.captured >= total) {
    game.running = false;
    game.score += Math.max(0, Math.floor(game.player.health));
    ui.message.textContent = 'Missão concluída! Todos os terroristas foram capturados.';
  }
}

function tileColor(type) {
  switch (type) {
    case TERRAIN.SOLIDO: return '#6f7784';
    case TERRAIN.LIQUIDO: return '#2e6fd7';
    case TERRAIN.DEPRESSAO: return '#11253c';
    default: return '#2d8d4e';
  }
}

function drawDiamond(cx, cy, color, outline = 'rgba(0,0,0,.25)') {
  const w = game.tileW;
  const h = game.tileH;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.stroke();
}

function drawEntity(x, y, color, size = 7) {
  const p = isoToScreen(x, y, 12);
  ctx.beginPath();
  ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#0008';
  ctx.stroke();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < game.height; y++) {
    for (let x = 0; x < game.width; x++) {
      const p = isoToScreen(x, y);
      drawDiamond(p.x, p.y, tileColor(game.terrain[y][x]));
    }
  }

  for (const e of game.enemies) {
    if (e.alive) drawEntity(e.x, e.y, '#ff495a', 6);
  }
  for (const item of game.items) {
    drawEntity(item.x, item.y, '#72ffe2', 4);
  }
  for (const a of game.animals) {
    drawEntity(a.x, a.y, a.color, 5);
  }
  drawEntity(game.player.x, game.player.y, game.player.color, 8);
}

function updateUI() {
  const total = game.enemies.length;
  ui.difficultyLabel.textContent = DIFFICULTIES[game.difficultyKey].label;
  ui.health.textContent = Math.max(0, Math.floor(game.player.health));
  ui.captured.textContent = game.captured;
  ui.totalTargets.textContent = total;
  ui.hits.textContent = game.hits;
  ui.score.textContent = game.score;
  ui.timer.textContent = `${((performance.now() - game.startedAt) / 1000).toFixed(1)}s`;
}

function frame(now) {
  const dt = now - game.lastTick;
  game.lastTick = now;
  updateAnimals(dt);
  render();
  updateUI();
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'w' || ev.key === 'ArrowUp') movePlayer(0, -1);
  if (k === 's' || ev.key === 'ArrowDown') movePlayer(0, 1);
  if (k === 'a' || ev.key === 'ArrowLeft') movePlayer(-1, 0);
  if (k === 'd' || ev.key === 'ArrowRight') movePlayer(1, 0);

  if (k === ' ') {
    game.running = !game.running;
    ui.message.textContent = game.running ? 'Missão retomada.' : 'Missão pausada.';
  }
  if (k === 'r') initialize(game.difficultyKey);
  if (['1', '2', '3'].includes(k)) initialize(k);
});

initialize('2');
requestAnimationFrame(frame);
