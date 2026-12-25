// The view out of the window: one tall sky from Earth to the nearest star.
// Height is measured in points, so a round's score is also a place in the sky.

export const MAX_SCORE = 500;

// Distances are rounded averages from Earth, in kilometres.
export const WAYPOINTS = [
  { score: 0, name: 'Earth', km: 0 },
  { score: 25, name: 'Low orbit', km: 400, side: 1, draw: station },
  { score: 60, name: 'The Moon', km: 384400, side: -1, draw: moon },
  { score: 100, name: 'Mars', km: 225e6, side: 1, draw: mars },
  { score: 150, name: 'Jupiter', km: 780e6, side: -1, draw: jupiter },
  { score: 200, name: 'Saturn', km: 1.4e9, side: 1, draw: saturn },
  { score: 250, name: 'Uranus', km: 2.9e9, side: -1, draw: uranus },
  { score: 300, name: 'Neptune', km: 4.5e9, side: 1, draw: neptune },
  { score: 350, name: 'Pluto', km: 5.9e9, side: -1, draw: pluto },
  { score: 400, name: 'The heliopause', km: 18e9, side: 1, draw: heliopause },
  { score: 450, name: 'The Oort cloud', km: 500e9, side: -1, draw: oort },
  { score: 500, name: 'Proxima Centauri', km: 40e12, side: 1, draw: proxima },
];

export function placeFor(score) {
  let i = WAYPOINTS.length - 1;
  while (WAYPOINTS[i].score > score) i--;
  return { reached: WAYPOINTS[i], next: WAYPOINTS[i + 1] || null };
}

export function kmFor(score) {
  const { reached, next } = placeFor(score);
  if (!next) return reached.km;
  const t = (score - reached.score) / (next.score - reached.score);
  // Space is too big for even steps, so distance grows by multiples.
  return reached.km === 0 ? next.km * t : reached.km * (next.km / reached.km) ** t;
}

export function formatKm(km) {
  const units = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
  for (const [size, word] of units) {
    if (km >= size) return `${Number((km / size).toPrecision(3))} ${word} km`;
  }
  return `${Math.round(km).toLocaleString('en-US')} km`;
}

const SKY = [
  [-30, [255, 222, 150]], [4, [166, 219, 204]], [22, [63, 147, 163]],
  [45, [31, 79, 116]], [90, [27, 47, 92]], [180, [38, 32, 82]],
  [300, [45, 23, 68]], [400, [29, 15, 45]], [500, [17, 10, 24]],
];

function skyAt(score) {
  if (score <= SKY[0][0]) return `rgb(${SKY[0][1]})`;
  for (let i = 1; i < SKY.length; i++) {
    const [s1, c1] = SKY[i];
    if (score <= s1) {
      const [s0, c0] = SKY[i - 1];
      const t = (score - s0) / (s1 - s0);
      return `rgb(${c0.map((v, k) => Math.round(v + (c1[k] - v) * t))})`;
    }
  }
  return `rgb(${SKY[SKY.length - 1][1]})`;
}

function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

// ---------- drawing helpers ----------

function disc(c, r, fill) {
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function globe(c, r, base, details, shade = 'rgba(20,10,40,.32)') {
  c.save();
  disc(c, r, base);
  c.clip();
  details();
  c.beginPath();
  c.arc(0, 0, r * 1.5, 0, Math.PI * 2);
  c.arc(-r * 0.35, -r * 0.3, r * 1.08, 0, Math.PI * 2, true);
  c.fillStyle = shade;
  c.fill();
  c.restore();
}

function spots(c, fill, list) {
  c.fillStyle = fill;
  for (const [x, y, rx, ry = rx] of list) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
}

function bands(c, r, list) {
  for (const [y, h, fill] of list) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(-r, y);
    c.quadraticCurveTo(0, y + r * 0.13, r, y);
    c.lineTo(r, y + h);
    c.quadraticCurveTo(0, y + h + r * 0.13, -r, y + h);
    c.fill();
  }
}

function ring(c, rx, ry, width, stroke, from, to) {
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, from, to);
  c.lineWidth = width;
  c.strokeStyle = stroke;
  c.stroke();
}

// ---------- places. Each returns its radius so its label can sit clear. ----------

function station(c) {
  c.save();
  c.rotate(-0.25);
  c.fillStyle = '#ffd23f';
  for (const x of [-52, -34, 20, 38]) c.fillRect(x, -19, 14, 38);
  c.fillStyle = '#10332f';
  for (const x of [-52, -34, 20, 38]) c.fillRect(x, -1, 14, 2);
  c.fillStyle = '#f4fbf5';
  c.fillRect(-54, -3, 108, 6);
  c.beginPath();
  c.roundRect(-13, -15, 26, 30, 9);
  c.fill();
  spots(c, '#ff6f59', [[0, 0, 5]]);
  c.restore();
  return 34;
}

function moon(c) {
  globe(c, 50, '#e9e4d4', () => {
    spots(c, '#cbc5b6', [[-20, -14, 13], [14, 8, 17, 14], [-14, 24, 8], [24, -22, 7], [-34, 8, 5]]);
  });
  return 50;
}

function mars(c) {
  globe(c, 44, '#f0683f', () => {
    spots(c, '#c84a30', [[-8, 4, 34, 6], [16, 18, 24, 7], [-26, -14, 12, 5]]);
    spots(c, '#fff0dc', [[-4, -42, 20, 8]]);
  });
  return 44;
}

function jupiter(c) {
  globe(c, 84, '#f6d9a8', () => {
    bands(c, 84, [[-58, 12, '#dc9a62'], [-30, 18, '#c9713f'], [6, 9, '#e5ae74'], [30, 20, '#c9713f'], [62, 10, '#dc9a62']]);
    spots(c, '#f6d9a8', [[30, 44, 21, 13]]);
    spots(c, '#e5482f', [[30, 44, 16, 9]]);
  });
  return 84;
}

function saturn(c) {
  c.save();
  c.rotate(-0.32);
  ring(c, 108, 27, 15, '#b98a4a', Math.PI, Math.PI * 2);
  globe(c, 58, '#ffd98a', () => {
    bands(c, 58, [[-30, 9, '#eab65c'], [-6, 12, '#f3c673'], [22, 10, '#eab65c']]);
  });
  ring(c, 108, 27, 15, '#f4e2b4', 0, Math.PI);
  ring(c, 101, 24, 2, '#b98a4a', 0, Math.PI);
  c.restore();
  return 70;
}

function uranus(c) {
  c.save();
  c.rotate(1.2);
  ring(c, 78, 15, 3, '#7fb8bd', Math.PI, Math.PI * 2);
  c.rotate(-1.2);
  globe(c, 48, '#a7ece2', () => bands(c, 48, [[-20, 14, '#8fdcd6'], [14, 10, '#c3f5ec']]));
  c.rotate(1.2);
  ring(c, 78, 15, 3, '#e4fffa', 0, Math.PI);
  c.restore();
  return 74;
}

function neptune(c) {
  globe(c, 48, '#4674ea', () => {
    bands(c, 48, [[-26, 8, '#5f8df5'], [14, 12, '#345ccc']]);
    spots(c, '#274aa8', [[-12, -4, 13, 7]]);
    spots(c, '#e6efff', [[-6, 7, 12, 2], [18, -16, 9, 2]]);
  });
  return 48;
}

function pluto(c) {
  globe(c, 28, '#d9b48f', () => {
    spots(c, '#8a5a48', [[-18, 12, 15, 9], [22, 14, 9, 7]]);
    spots(c, '#fff3e0', [[-2, 2, 8, 9], [9, 3, 8, 8], [3, 10, 8, 6]]);
  });
  c.save();
  c.translate(46, -26);
  globe(c, 12, '#a9a3a6', () => {});
  c.restore();
  return 34;
}

function heliopause(c, time) {
  c.save();
  c.lineCap = 'round';
  ['#ff6f59', '#ffd23f', '#8fe3c8'].forEach((colour, i) => {
    c.beginPath();
    for (let x = -100; x <= 100; x += 4) {
      const y = i * 15 - 15 + (x * x) / 420 + Math.sin(x / 13 + time * 0.8 + i) * 4;
      x === -100 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.lineWidth = 5 - i;
    c.strokeStyle = colour;
    c.stroke();
  });
  c.restore();
  return 46;
}

const ICE = (() => {
  const rnd = seeded(77);
  return Array.from({ length: 34 }, () => {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd());
    return { x: Math.cos(a) * d * 110, y: Math.sin(a) * d * 52, r: 2 + rnd() * 8, a: rnd() * 3, p: rnd() };
  });
})();

function oort(c, time) {
  for (const chunk of ICE) {
    c.save();
    c.translate(chunk.x, chunk.y + Math.sin(time * 0.5 + chunk.p * 6) * 3);
    c.rotate(chunk.a);
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = chunk.r * (0.75 + ((i * 7 + chunk.p * 10) % 3) / 6);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.fillStyle = chunk.p > 0.6 ? '#f1fbff' : chunk.p > 0.3 ? '#a9d4e6' : '#7a88b8';
    c.fill();
    c.restore();
  }
  return 56;
}

function proxima(c, time) {
  const pulse = 1 + Math.sin(time * 1.4) * 0.02;
  disc(c, 92 * pulse, 'rgba(255,90,60,.14)');
  disc(c, 74 * pulse, 'rgba(255,110,70,.24)');
  disc(c, 56, '#ff7a52');
  spots(c, '#ffb27a', [[-16, -14, 26, 22]]);
  c.save();
  c.translate(-88, 40);
  globe(c, 11, '#8fe3c8', () => {});
  c.restore();
  return 80;
}

function probe(c, time, burn) {
  const flame = burn * (30 + Math.sin(time * 40) * 7);
  if (flame > 1) {
    c.fillStyle = '#ffd23f';
    c.beginPath();
    c.moveTo(-9, 26);
    c.quadraticCurveTo(-6, 26 + flame, 0, 30 + flame * 1.5);
    c.quadraticCurveTo(6, 26 + flame, 9, 26);
    c.fill();
  }
  // Two leaf-shaped sails around a stubby hull.
  c.fillStyle = '#ffd23f';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 10, 10);
    c.quadraticCurveTo(side * 44, -8, side * 46, 24);
    c.quadraticCurveTo(side * 26, 30, side * 10, 18);
    c.fill();
  }
  c.fillStyle = '#ff6f59';
  c.beginPath();
  c.moveTo(0, -38);
  c.bezierCurveTo(20, -22, 18, 12, 11, 27);
  c.lineTo(-11, 27);
  c.bezierCurveTo(-18, 12, -20, -22, 0, -38);
  c.fill();
  c.fillStyle = '#c94836';
  c.fillRect(-13, 16, 26, 5);
  spots(c, '#f4fbf5', [[0, -8, 9]]);
  spots(c, '#10332f', [[0, -8, 6]]);
  spots(c, '#a7ece2', [[-2, -10, 2]]);
}

// ---------- the scene ----------

export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.ship = 0;
    this.zoom = 0; // 0 follows the probe, 1 shows the whole voyage
    this.burn = 0;
    this.marks = [];
    this.tween = null;
    const rnd = seeded(4242);
    this.stars = Array.from({ length: 1100 }, () => ({
      x: rnd(), score: 14 + rnd() * 640, r: 0.5 + rnd() ** 3 * 1.9, p: rnd() * 6,
    }));
    this.clouds = Array.from({ length: 7 }, (_, i) => ({ x: (0.08 + i * 0.38) % 1, score: 3 + i * 2.6, w: 60 + rnd() * 90 }));
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    const loop = (now) => {
      if (!this.still.matches) this.frame(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    this.w = width;
    this.h = height;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.draw(performance.now() / 1000);
  }

  moveTo({ ship = this.ship, zoom = this.zoom, marks = this.marks }) {
    this.marks = marks;
    if (this.still.matches) {
      this.ship = ship;
      this.zoom = zoom;
      this.draw(0);
      return;
    }
    const far = Math.abs(ship - this.ship);
    this.tween = {
      start: performance.now(),
      time: Math.max(1100, 700 + far * 14),
      from: { ship: this.ship, zoom: this.zoom },
      to: { ship, zoom },
      burning: ship > this.ship,
    };
  }

  frame(now) {
    if (this.tween) {
      const { start, time, from, to, burning } = this.tween;
      const t = Math.min(1, Math.max(0, (now - start) / time));
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      this.ship = from.ship + (to.ship - from.ship) * e;
      this.zoom = from.zoom + (to.zoom - from.zoom) * e;
      this.burn = burning ? Math.sin(t * Math.PI) : 0;
      if (t === 1) this.tween = null;
    }
    this.draw(now / 1000);
  }

  draw(time) {
    const { ctx: c, w, h, zoom } = this;
    if (!w) return;
    const lerp = (a, b) => a + (b - a) * zoom;
    const k = lerp(Math.max(5.5, h / 100), (h * 0.84) / MAX_SCORE);
    const camera = lerp(this.ship, MAX_SCORE / 2);
    const focusY = lerp(h * 0.6, h * 0.5);
    const close = Math.min(1.15, Math.max(0.42, Math.min(w, h) / 680));
    const size = lerp(close, Math.min(0.34, (h * 0.84) / 2300));
    const y = (score) => focusY - (score - camera) * k;
    const pathX = (score) => w / 2 + Math.sin(score / 38) * w * 0.05;

    const sky = c.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 16; i++) sky.addColorStop(i / 16, skyAt(camera + (focusY - (i / 16) * h) / k));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    for (const s of this.stars) {
      const sy = y(s.score);
      if (sy < -4 || sy > h + 4) continue;
      c.globalAlpha = Math.min(1, (s.score - 14) / 60) * (0.65 + 0.35 * Math.sin(time * 1.3 + s.p));
      c.fillStyle = '#fff8e2';
      c.beginPath();
      c.arc(s.x * w, sy, s.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    this.drawEarth(y(0) + 46 * size, size);

    c.fillStyle = 'rgba(255,255,255,.72)';
    for (const cloud of this.clouds) {
      const cw = cloud.w * size;
      const cx = ((cloud.x * w + time * 5) % (w + cw * 2)) - cw;
      c.beginPath();
      c.roundRect(cx - cw / 2, y(cloud.score), cw, cw * 0.16, cw * 0.08);
      c.roundRect(cx - cw / 5, y(cloud.score) - cw * 0.1, cw * 0.55, cw * 0.18, cw * 0.09);
      c.fill();
    }

    c.beginPath();
    for (let s = 0; s <= this.ship; s += 1) c.lineTo(pathX(s), y(s));
    c.lineTo(pathX(this.ship), y(this.ship));
    c.setLineDash([2, 9]);
    c.lineCap = 'round';
    c.lineWidth = 3;
    c.strokeStyle = '#ffd23f';
    c.stroke();
    c.setLineDash([]);

    for (const place of WAYPOINTS) {
      if (!place.draw) continue;
      const py = y(place.score);
      if (py < -200 || py > h + 200) continue;
      const px = w / 2 + place.side * Math.min(w * 0.27, 300);
      c.save();
      c.translate(px, py);
      c.scale(size, size);
      const radius = place.draw(c, time) * size;
      c.restore();
      this.label(place, px, py, radius);
    }

    for (const mark of this.marks) {
      c.save();
      c.translate(pathX(mark), y(mark));
      disc(c, lerp(8, 5), '#10332f');
      disc(c, lerp(5, 3), '#8fe3c8');
      c.restore();
    }

    c.save();
    c.translate(pathX(this.ship), y(this.ship) + Math.sin(time * 1.6) * 3 * (1 - zoom));
    c.rotate(Math.cos(this.ship / 38) * 0.09);
    const shipSize = lerp(Math.max(close, 0.6), 0.45);
    c.scale(shipSize, shipSize);
    probe(c, time, this.burn);
    c.restore();
  }

  label(place, px, py, radius) {
    const { ctx: c, zoom, h } = this;
    const small = h < 340 ? 12 : 15;
    c.fillStyle = place.score < 40 ? '#0c2b2a' : '#fff8e2';
    c.textBaseline = 'middle';
    if (zoom < 0.5) {
      c.globalAlpha = 1 - zoom * 2;
      c.textAlign = 'center';
      c.font = `700 ${small}px Gabarito, sans-serif`;
      c.fillText(place.name, px, py + radius + small * 1.3);
    } else if (this.w < 820) {
      // No room beside the planets on phones and small windows.
      c.globalAlpha = zoom * 2 - 1;
      c.textAlign = 'center';
      c.font = '600 12px Gabarito, sans-serif';
      c.fillText(place.name, px, py + radius + 10);
    } else {
      c.globalAlpha = zoom * 2 - 1;
      c.textAlign = place.side > 0 ? 'left' : 'right';
      c.font = '600 13px Gabarito, sans-serif';
      c.fillText(place.name, px + place.side * Math.max(radius + 14, 46), py);
    }
    c.globalAlpha = 1;
  }

  drawEarth(top, size) {
    const { ctx: c, w, h } = this;
    if (top > h + 10) return;
    const r = Math.max(w * 0.95, 420);
    c.save();
    c.translate(w / 2, top + r);
    disc(c, r + 16 * size, 'rgba(255,255,255,.35)');
    disc(c, r, '#2a9a9b');
    c.clip();
    c.fillStyle = '#7cc36a';
    c.beginPath();
    c.ellipse(-w * 0.1, -r * 0.98, w * 0.36, r * 0.13, -0.05, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(w * 0.44, -r * 0.78, w * 0.13, r * 0.1, 0.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#4f9f57';
    c.beginPath();
    c.ellipse(-w * 0.16, -r * 0.92, w * 0.17, r * 0.05, -0.1, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.fillStyle = '#10332f';
    c.fillRect(w / 2 - 34 * size, top - 7 * size, 68 * size, 12 * size);
  }
}
