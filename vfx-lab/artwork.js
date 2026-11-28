'use strict';

// Isolated draw routines from index.html and knight.js, which also own game state.
function coinArtwork(ctx, c) {
  const R = 14;
  ctx.save();
  ctx.textAlign = 'center';
  // A dark rim and offset face distinguish overlapping quarters from flat coins.
  ctx.fillStyle = '#926b32'; ctx.beginPath(); ctx.arc(0, 3, R, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(c.angle); ctx.shadowColor = '#0008'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 3;
  ctx.fillStyle = c.revenge ? '#29282d' : c.red ? '#c84343' : '#e6bd62'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#ffe7a4'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R - 2, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#956c30'; ctx.font = 'bold 9px sans-serif'; ctx.fillText('25', 0, 3.5);
  ctx.restore();
}

function tokenArtwork(ctx, c) {
 ctx.save();ctx.translate(c.x,c.y-Math.max(0,c.z)*.38);if(c.falling)ctx.globalAlpha=Math.max(0,1+c.z/80);
 ctx.fillStyle='#58d9d1';ctx.strokeStyle='#eafffa';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,c.radius-1,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#102b2b';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText('NEXT',0,-2);ctx.fillText('WAVE',0,10);ctx.restore();
}

function knightArtwork(ctx) {
  const pose = { x: -9, y: 24, floor: 24, facing: 1, walk: 0, poseBob: () => 0 };
  drawKnightPose.call(pose, ctx);
}

function drawKnightPose(ctx) {
    ctx.save(); ctx.globalAlpha = this.damageAlpha ?? 1; ctx.translate(this.x, this.y); ctx.scale(this.facing, 1);
    const airborne = this.y < this.floor;
    const stride = airborne ? 3 : Math.sin(this.walk) * 4;
    ctx.fillStyle = '#653d54'; ctx.fillRect(-13, -32, 10, 24); // cloak
    ctx.fillStyle = '#777f93'; ctx.fillRect(-8, -16, 6, 12 - stride); ctx.fillRect(3, -16, 6, 12 + stride);
    ctx.fillStyle = '#30303c'; ctx.fillRect(-10, -5 - stride, 10, 5); ctx.fillRect(2, -5 + stride, 11, 5);
    const bob = this.poseBob();
    ctx.translate(0, -bob);
    ctx.fillStyle = '#a4adbc'; ctx.fillRect(-10, -33, 20, 19); // torso
    ctx.fillStyle = '#e2bb6c'; ctx.fillRect(-10, -18, 20, 3);
    ctx.fillStyle = '#d7b99a'; ctx.fillRect(-6, -44, 13, 12); // head
    ctx.fillStyle = '#b6bfce'; ctx.fillRect(-9, -48, 18, 13); // helmet
    ctx.fillStyle = '#252735'; ctx.fillRect(1, -42, 9, 3); // visor points forward
    ctx.fillStyle = '#d3dbea'; ctx.fillRect(8, -29, 10, 6); ctx.fillRect(19, -27, this.swordReach ?? 13, 3); // arm and sword
    ctx.fillStyle = '#e2bb6c'; ctx.fillRect(17, -31, 3, 11); // sword guard
    ctx.restore();
}

function batArtwork(state) {
  return (ctx, time) => Bat.prototype.draw.call({
    x: 0, y: 0, moveDirection: 1, state, age: time, hitTimer: 0
  }, ctx);
}

function boostArtwork(type) {
  return (ctx, time) => CombatPowerups.prototype.draw.call({
    config: POWERUP_CONFIG, age: time, pickups: [{ type, x: 0, y: 0 }], knight: { shielded: false }
  }, ctx);
}

const artworks = [
  { id: 'bat', name: 'Flying bat', draw: batArtwork('FLUTTER') },
  { id: 'ceiling-bat', name: 'Ceiling bat', draw: batArtwork('CEILING_CRAWL') },
  ...Object.entries(POWERUP_CONFIG.types).map(([type, { name }]) => ({
    id: 'boost-' + type, name, draw: boostArtwork(type)
  })),
  { id: 'gold', name: 'Gold coin', draw: ctx => coinArtwork(ctx, { angle: 0 }) },
  { id: 'red', name: 'Red coin', draw: ctx => coinArtwork(ctx, { angle: 0, red: true }) },
  { id: 'revenge', name: 'Revenge coin', draw: ctx => coinArtwork(ctx, { angle: 0, revenge: true }) },
  { id: 'token', name: 'Wave token', draw: ctx => tokenArtwork(ctx, { x: 0, y: 0, z: 0, radius: 21 }) },
  { id: 'knight', name: 'Knight', draw: knightArtwork },
  ...['Green', 'Purple', 'Blue'].map((color, index) => {
    const spec = STAGE_DEFINITIONS[index + 1].enemies[0];
    const slime = new Slime(0, { ...COMBAT_CONFIG.slime, ...spec.appearance });
    return { id: color.toLowerCase() + '-slime', name: color + ' slime', draw: (ctx, time) => {
      slime.age = time;
      slime.draw(ctx, 16);
    } };
  }),
  ...Object.entries(LOOT_TYPES).map(([id, type]) => ({
    id, name: type.name,
    draw: ctx => drawLoot(ctx, { loot: id, x: 0, y: 0, z: 0, radius: Math.ceil(Math.hypot(type.width, type.height) / 2) })
  }))
];
