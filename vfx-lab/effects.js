'use strict';

const slider = (label, value, min, max, step = 1) => ({ label, value, min, max, step });
const tint = value => ({ label: 'Color', value });
const strength = (value = 35) => slider('Strength', value, 0, 100);
const speed = (value = 1) => slider('Speed', value, 0, 4, .05);
const period = () => slider('Repeat (s)', 2.4, .5, 8, .1);

function emitter(color, rate, velocity, gravity, size, life) {
  return {
    color: tint(color), rate: slider('Emission rate', rate, 1, 120),
    velocity: slider('Velocity', velocity, 0, 140), gravity: slider('Gravity', gravity, -100, 180),
    spread: slider('Spread (°)', 160, 0, 360), angle: slider('Direction (°)', 270, 0, 360),
    size: slider('Size', size, 1, 10), life: slider('Lifetime (s)', life, .15, 3, .05),
    opacity: slider('Opacity', 85, 0, 100)
  };
}

const groups = {
  Particles: {
    dust: ['Dust', emitter('#c1a89b', 32, 20, 15, 2, .65)],
    sparks: ['Sparks', emitter('#ffdb8b', 29, 63, 78, 2, .75)],
    smoke: ['Smoke', emitter('#80758f', 18, 16, -14, 5, 1.3)],
    embers: ['Embers', emitter('#ff7649', 19, 23, -24, 2, 1.25)],
    magic: ['Magical energy', emitter('#cd93ff', 30, 24, 0, 2, 1.35)],
    explosion: ['Explosion', {
      ...emitter('#ff9c59', 48, 88, 52, 3, .85),
      rate: slider('Burst count', 48, 1, 120), spread: slider('Spread (°)', 360, 0, 360), repeat: period()
    }]
  },
  Textures: Object.fromEntries([
    ['grain', 'Grain', '#fde7ff'], ['dither', 'Dithering', '#272036'],
    ['stone', 'Stone', '#6a6479'], ['metal', 'Metal', '#d7e9ff'], ['scratches', 'Scratches', '#fff3ce']
  ].map(([id, label, color]) => [id, [label, {
    color: tint(color), strength: strength(), scale: slider('Pixel scale', 1, 1, 6),
    density: slider('Coverage', 55, 0, 100), seed: slider('Pattern seed', 42, 0, 999)
  }]])),
  Lighting: {
    light: ['Directional light', { color: tint('#fff0c9'), strength: strength(58), angle: slider('Angle (°)', 315, 0, 360) }],
    glow: ['Glow', { color: tint('#ac63ff'), strength: strength(70), radius: slider('Radius', 12, 1, 24) }],
    ring: ['Pulse ring', {
      color: tint('#a6eaff'), strength: strength(80), speed: speed(.85),
      radius: slider('Outer radius', 34, 12, 48), thickness: slider('Thickness', 2, 1, 6)
    }],
    shadow: ['Shadow', { color: tint('#0b0712'), strength: strength(60), x: slider('Horizontal offset', 4, -20, 20), y: slider('Vertical offset', 6, -20, 20), radius: slider('Softness', 5, 0, 18) }],
    reflection: ['Metallic reflection', { color: tint('#fff5dc'), strength: strength(64), speed: speed(), angle: slider('Angle (°)', 32, 0, 360), width: slider('Band width', 7, 1, 24) }]
  },
  Animation: {
    squash: ['Squash & stretch', { strength: strength(24), speed: speed(1.6) }],
    breathe: ['Breathing', { strength: strength(15), speed: speed(.65) }],
    hover: ['Hover', { height: slider('Travel height', 8, 0, 24), speed: speed(.8) }],
    wobble: ['Wobble', { strength: strength(26), speed: speed(1.15) }],
    trail: ['Motion trails', { color: tint('#ab79ff'), strength: strength(53), count: slider('Copies', 5, 1, 12), speed: speed(), distance: slider('Travel distance', 15, 1, 35), spacing: slider('Trail spacing', .07, .02, .25, .01) }],
    flash: ['Impact flash', { color: tint('#fff0c9'), strength: strength(90), duration: slider('Duration (s)', .28, .05, 1, .01), repeat: period() }],
    dissolve: ['Pixel dissolve', {
      strength: strength(100), duration: slider('Duration (s)', .85, .15, 2, .05),
      repeat: slider('Repeat (s)', 2.4, 2, 8, .1), scale: slider('Pixel scale', 2, 1, 6),
      seed: slider('Pattern seed', 42, 0, 999)
    }]
  }
};
const definitions = Object.assign({}, ...Object.values(groups));

function defaults(demo = false) {
  const active = demo ? ['glow', 'magic', 'breathe', 'reflection'] : [];
  return {
    version: 1, sprite: 'gold', pixelSnap: true,
    effects: Object.fromEntries(Object.entries(definitions).map(([id, [, parameters]]) => [
      id, { enabled: active.includes(id), ...Object.fromEntries(
        Object.entries(parameters).map(([key, { value }]) => [key, value])
      ) }
    ]))
  };
}

const TAU = 2 * Math.PI;
const radians = degrees => degrees * Math.PI / 180;
const fraction = x => x - Math.floor(x);

function makeLayer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function clear(ctx) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

function drawArt(ctx, sprite, time, x, y) {
  ctx.save();
  ctx.translate(x, y);
  sprite.draw(ctx, time);
  ctx.restore();
}

function noise(x, y, seed) {
  let hash = Math.imul(x + 113, 374761393) ^ Math.imul(y + 73, 668265263) ^ Math.imul(seed, 1274126177);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function texture(ctx, id, params) {
  const { scale, seed, density, strength, color } = params;
  const coverage = density / 100;
  if (coverage === 0) return;
  ctx.fillStyle = color;
  for (let y = 0; y < ctx.canvas.height; y += scale) {
    for (let x = 0; x < ctx.canvas.width; x += scale) {
      const u = x / scale;
      const v = y / scale;
      const grain = noise(u, v, seed);
      let field;
      switch (id) {
        case 'dither': field = ((u + seed) % 2 * 2 + (v % 2) * 3) % 4 / 4; break;
        case 'stone': field = noise(u >> 2, v >> 2, seed) * .8 + grain * .2; break;
        case 'metal': field = noise(u >> 4, v, seed) * .9 + grain * .1; break;
        case 'scratches': field = noise(u - Math.floor(v / 4), v >> 4, seed);
          if (field > .12) continue;
          break;
        default: field = grain;
      }
      if (field >= coverage) continue;
      ctx.globalAlpha = strength / 100 * (1 - field * .75);
      ctx.fillRect(x, y, scale, scale);
    }
  }
}

function shade(ctx, effect, time, snap, reflective = false) {
  const angle = radians(effect.angle);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const band = Math.sin(time * effect.speed * TAU) * 38;
  const alphaAt = (x, y) => {
    const distance = (x - 32) * dx + (y - 32) * dy;
    const value = reflective ? 1 - Math.abs(distance - band) / effect.width : (distance + 23) / 46;
    return Math.min(1, Math.max(0, value)) * effect.strength / 100;
  };
  ctx.fillStyle = effect.color;
  const size = snap ? 2 : 1;
  for (let y = 6; y < 58; y += size) {
    for (let x = 6; x < 58; x += size) {
      ctx.globalAlpha = alphaAt(x, y);
      ctx.fillRect(x, y, size, size);
    }
  }
}

function pose(time, effects) {
  const oscillate = effect => effect.enabled ? Math.sin(time * effect.speed * TAU) * effect.strength / 100 : 0;
  const squash = oscillate(effects.squash) * .65;
  const breathe = oscillate(effects.breathe) * .27;
  const wobble = oscillate(effects.wobble) * .6;
  const trail = effects.trail;
  const travel = trail.enabled ? Math.sin(time * trail.speed * TAU) * trail.distance : 0;
  const hover = effects.hover;
  const lift = hover.enabled ? (1 - Math.cos(time * hover.speed * TAU)) * hover.height / 2 : 0;
  return { x: 80 + travel, y: 60 - lift, sx: 1.5 * (1 + squash + breathe), sy: 1.5 * (1 - squash + breathe), wobble };
}

function stamp(ctx, source, transform, snap, dx = 0, dy = 0) {
  const { x, y, sx, sy, wobble } = transform;
  if (snap) {
    const width = Math.round(source.width * sx);
    const height = Math.round(source.height * sy);
    const left = Math.round(x + dx - width / 2);
    const top = Math.round(y + dy - height / 2);
    if (Math.abs(wobble) < .02) {
      ctx.drawImage(source, left, top, width, height);
      return;
    }
    for (let row = 0; row < height; row++) {
      const srcY = Math.floor((row + .5) * source.height / height);
      const offset = Math.round((row - height / 2) * wobble);
      ctx.drawImage(source, 0, srcY, source.width, 1, left + offset, top + row, width, 1);
    }
    return;
  }
  ctx.save();
  ctx.translate(x + dx, y + dy);
  ctx.rotate(wobble);
  ctx.scale(sx, sy);
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
  ctx.restore();
}

function tintLayer(ctx, source, color) {
  clear(ctx);
  ctx.drawImage(source, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

function halo(ctx, layer, transform, effect, snap, shadow = false) {
  const x = shadow ? effect.x : 0;
  const y = shadow ? effect.y : 0;
  const { radius, strength } = effect;
  ctx.save();
  const base = strength / 100;
  ctx.globalAlpha = shadow ? base * (radius ? .52 : 1) : base * .16;
  stamp(ctx, layer, transform, snap, x, y);
  if (radius > 0) {
    for (const ring of [.33, .66, 1]) {
      ctx.globalAlpha = base * (shadow ? .08 : .16) * (1.15 - ring);
      for (let step = 0; step < 8; step++) {
        const angle = step * TAU / 8;
        stamp(ctx, layer, transform, snap, x + Math.cos(angle) * radius * ring, y + Math.sin(angle) * radius * ring);
      }
    }
  }
  ctx.restore();
}

function timeSinceImpact(time, impactTime, repeat) {
  const elapsed = time - (Number.isFinite(impactTime) ? impactTime : 0);
  return fraction(elapsed / repeat) * repeat;
}

function pulseRing(ctx, { x, y }, effect, time, snap) {
  const progress = fraction(time * effect.speed);
  const radius = effect.speed ? 8 + (effect.radius - 8) * progress : effect.radius;
  const halfWidth = effect.thickness / 2;
  ctx.save();
  ctx.globalAlpha = (1 - progress) * effect.strength / 100;
  if (snap) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const outer = (radius + halfWidth) ** 2;
    const inner = (radius - halfWidth) ** 2;
    const rows = Math.floor(radius + halfWidth);
    ctx.fillStyle = effect.color;
    for (let row = -rows; row <= rows; row++) {
      const outerX = Math.floor(Math.sqrt(outer - row * row));
      if (row * row >= inner) {
        ctx.fillRect(cx - outerX, cy + row, outerX * 2 + 1, 1);
      } else {
        const innerX = Math.ceil(Math.sqrt(inner - row * row));
        const width = outerX - innerX + 1;
        ctx.fillRect(cx - outerX, cy + row, width, 1);
        ctx.fillRect(cx + innerX, cy + row, width, 1);
      }
    }
  } else {
    ctx.strokeStyle = effect.color;
    ctx.lineWidth = effect.thickness;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function dissolveArt(ctx, effect, time, impactTime) {
  const progress = timeSinceImpact(time, impactTime, effect.repeat) / effect.duration;
  if (progress <= 0 || progress >= 1 || effect.strength === 0) return;
  const amount = Math.min(progress / .7, (1 - progress) / .3) * effect.strength / 100;
  const { scale, seed } = effect;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  for (let y = 0; y < ctx.canvas.height; y += scale) {
    for (let x = 0; x < ctx.canvas.width; x += scale) {
      if (noise(x / scale, y / scale, seed) < amount) ctx.fillRect(x, y, scale, scale);
    }
  }
  ctx.restore();
}

function particles(ctx, id, effect, time, impactTime, effects, snap) {
  const { rate, velocity, gravity, spread, angle, size, life, opacity } = effect;
  const burst = id === 'explosion';
  const seed = Object.keys(groups.Particles).indexOf(id) + 1;
  const latest = burst ? rate - 1 : Math.floor(time * rate);
  const oldest = burst ? 0 : Math.max(0, Math.ceil((time - life) * rate));
  const burstStart = burst ? time - timeSinceImpact(time, impactTime, effect.repeat) : 0;
  ctx.save();
  ctx.fillStyle = effect.color;
  for (let index = oldest; index <= latest; index++) {
    const born = burst ? burstStart : index / rate;
    const age = time - born;
    const lifetime = life * (.55 + noise(index, 1, seed) * .45);
    if (age >= lifetime) continue;
    const direction = radians(angle + (noise(index, 2, seed) - .5) * spread);
    const pace = velocity * (.4 + noise(index, 3, seed) * .7);
    const origin = pose(born, effects);
    const drift = age * pace;
    let x = origin.x + Math.cos(direction) * drift;
    let y = origin.y + Math.sin(direction) * drift + gravity * age * age / 2;
    if (id === 'dust') y += 18;
    if (id === 'magic') {
      x += Math.cos(direction + age * 7) * 23;
      y += Math.sin(direction + age * 7) * 20;
    }
    const remaining = 1 - age / lifetime;
    const growth = id === 'smoke' ? 1 + (1 - remaining) * 2 : .6 + remaining * .5;
    const side = Math.max(1, size * growth * (.6 + noise(index, 4, seed) * .55));
    ctx.globalAlpha = remaining * opacity / 100 * (id === 'smoke' ? .28 : 1);
    ctx.fillRect(snap ? Math.round(x) : x, snap ? Math.round(y) : y,
      snap ? Math.round(side) : side, snap ? Math.round(side) : side);
    if ((id === 'sparks' || id === 'magic') && side > 1.2) {
      ctx.fillRect(Math.round(x + 1), Math.round(y - 1), 1, Math.round(side) + 2);
    }
  }
  ctx.restore();
}

class EffectsRenderer {
  constructor(original, enhanced) {
    this.original = original;
    this.enhanced = enhanced;
    this.art = makeLayer(64, 64);
    this.tinted = makeLayer(64, 64);
    this.textures = Object.fromEntries(Object.keys(groups.Textures).map(id => [
      id, { context: makeLayer(64, 64), key: '' }
    ]));
  }

  draw(sprite, config, time, impactTime) {
    const { effects, pixelSnap } = config;
    const { art, tinted, original, enhanced } = this;
    const transform = pose(time, effects);
    clear(art);
    drawArt(art, sprite, time, 32, 32);
    clear(original);
    clear(enhanced);
    original.imageSmoothingEnabled = enhanced.imageSmoothingEnabled = !pixelSnap;
    stamp(original, art.canvas, pose(0, defaultsPose), pixelSnap);

    if (effects.dissolve.enabled) dissolveArt(art, effects.dissolve, time, impactTime);
    if (effects.ring.enabled) pulseRing(enhanced, transform, effects.ring, time, pixelSnap);
    for (const id of ['shadow', 'glow', 'trail']) {
      const effect = effects[id];
      if (!effect.enabled) continue;
      tintLayer(tinted, art.canvas, effect.color);
      if (id === 'trail') {
        enhanced.save();
        for (let i = effect.count; i >= 1; i--) {
          enhanced.globalAlpha = effect.strength / 100 * (1 - i / (effect.count + 1));
          stamp(enhanced, tinted.canvas, pose(time - i * effect.spacing, effects), pixelSnap);
        }
        enhanced.restore();
      } else {
        halo(enhanced, tinted.canvas, transform, effect, pixelSnap, id === 'shadow');
      }
    }

    art.save();
    art.globalCompositeOperation = 'source-atop';
    for (const [id, cache] of Object.entries(this.textures)) {
      const effect = effects[id];
      if (!effect.enabled) continue;
      const key = JSON.stringify(effect);
      if (cache.key !== key) {
        clear(cache.context);
        cache.context.save();
        texture(cache.context, id, effect);
        cache.context.restore();
        cache.key = key;
      }
      art.drawImage(cache.context.canvas, 0, 0);
    }
    if (effects.light.enabled) shade(art, effects.light, time, pixelSnap);
    art.globalCompositeOperation = 'source-atop';
    if (effects.reflection.enabled) shade(art, effects.reflection, time, pixelSnap, true);
    const flash = effects.flash;
    if (flash.enabled) {
      const since = timeSinceImpact(time, impactTime, flash.repeat);
      art.globalAlpha = flash.strength / 100 * Math.max(0, 1 - since / flash.duration);
      art.fillStyle = flash.color;
      art.fillRect(0, 0, 64, 64);
    }
    art.restore();
    stamp(enhanced, art.canvas, transform, pixelSnap);
    for (const id of Object.keys(groups.Particles)) {
      if (effects[id].enabled) particles(enhanced, id, effects[id], time, impactTime, effects, pixelSnap);
    }
  }
}

const defaultsPose = defaults().effects;
