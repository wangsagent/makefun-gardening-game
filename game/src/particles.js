// particles.js — water drops, leaves, sparkles and floating "+coins" text.
// Pure canvas juice: spawned by actions, updated every frame, forgotten fast.

export function newFx() {
  return { particles: [], floats: [] };
}

export function spawnWater(fx, x, y) {
  for (let i = 0; i < 14; i++) {
    fx.particles.push({
      kind: 'drop',
      x: x + (Math.random() - 0.5) * 26,
      y: y - 8 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 30,
      vy: 60 + Math.random() * 90,
      life: 0.55 + Math.random() * 0.25,
      age: 0,
      size: 2.5 + Math.random() * 2.5,
      color: '#4db2ff',
    });
  }
}

export function spawnLeaves(fx, x, y, color) {
  for (let i = 0; i < 10; i++) {
    fx.particles.push({
      kind: 'leaf',
      x,
      y: y - 6,
      vx: (Math.random() - 0.5) * 90,
      vy: -40 - Math.random() * 70,
      life: 0.7 + Math.random() * 0.3,
      age: 0,
      size: 3 + Math.random() * 3,
      color,
    });
  }
}

export function spawnSparkles(fx, x, y) {
  for (let i = 0; i < 8; i++) {
    fx.particles.push({
      kind: 'spark',
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 20,
      vy: -20 - Math.random() * 30,
      life: 0.6 + Math.random() * 0.4,
      age: 0,
      size: 2 + Math.random() * 2.5,
      color: '#ffd23f',
    });
  }
}

export function spawnFloat(fx, x, y, text, color = '#2e7d32') {
  fx.floats.push({ x, y, text, color, age: 0, life: 1.1 });
}

export function updateFx(fx, dt) {
  for (const p of fx.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'drop') p.vy += 260 * dt;
    if (p.kind === 'leaf') p.vy += 140 * dt;
    if (p.kind === 'spark') p.vy -= 10 * dt;
  }
  fx.particles = fx.particles.filter((p) => p.age < p.life);
  for (const f of fx.floats) {
    f.age += dt;
    f.y -= 34 * dt;
  }
  fx.floats = fx.floats.filter((f) => f.age < f.life);
}
