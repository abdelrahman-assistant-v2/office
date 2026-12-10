/* scene.js — isometric office scene (v2) */
const ISO_W = 34, ISO_H = 17, WALL_H = 34;
const DESK_W = 1.7, DESK_D = 0.95, DESK_H = 20;

function isoPt(x, y){ return [ (x - y) * ISO_W, (x + y) * ISO_H ]; }
function pts(list){ return list.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
function shift(p, dy){ return [p[0], p[1] + dy]; }
function tint(hex, alpha){
  const c = hex.replace('#','');
  const r = parseInt(c.slice(0,2),16), g = parseInt(c.slice(2,4),16), b = parseInt(c.slice(4,6),16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
}
function mixWhite(hex, amt){
  const c = hex.replace('#','');
  let r = parseInt(c.slice(0,2),16), g = parseInt(c.slice(2,4),16), b = parseInt(c.slice(4,6),16);
  r = Math.round(r + (255-r)*amt); g = Math.round(g + (255-g)*amt); b = Math.round(b + (255-b)*amt);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function darken(hex, amt){
  const c = hex.replace('#','');
  let r = parseInt(c.slice(0,2),16), g = parseInt(c.slice(2,4),16), b = parseInt(c.slice(4,6),16);
  r = Math.round(r*(1-amt)); g = Math.round(g*(1-amt)); b = Math.round(b*(1-amt));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

/* ---- plan: reception strip + a grid of department rooms ---- */
function buildPlan(){
  const rec = state.rooms.filter(function(r){ return r.kind === 'reception'; });
  const rooms = state.rooms.filter(function(r){ return r.kind !== 'reception'; });
  const cols = Math.min(Math.max(rooms.length, 1), 2);
  const RW = 7.4, RD = 4.4, GAP = 0.5, REC_H = rec.length ? 2.0 : 0;
  const totalW = cols * RW + (cols - 1) * GAP;
  const cells = [];
  if(rec.length) cells.push({room: rec[0], x0: 0, y0: 0, x1: totalW, y1: REC_H});
  rooms.forEach(function(r, i){
    const cx = i % cols, cy = Math.floor(i / cols);
    const x0 = cx * (RW + GAP), y0 = REC_H + GAP + cy * (RD + GAP);
    cells.push({room: r, x0: x0, y0: y0, x1: x0 + RW, y1: y0 + RD});
  });
  const rows = Math.ceil(rooms.length / cols);
  const worldH = REC_H + (rooms.length ? GAP + rows * (RD + GAP) : 0);
  return {cells: cells, worldW: totalW, worldH: worldH};
}

/* ---- pieces ---- */
function roomFloor(cell){
  const r = cell.room;
  const a = isoPt(cell.x0, cell.y0), b = isoPt(cell.x1, cell.y0), c = isoPt(cell.x1, cell.y1), d = isoPt(cell.x0, cell.y1);
  return '<polygon points="' + pts([a,b,c,d]) + '" fill="' + tint(r.color, .11) + '" stroke="' + tint(r.color, .30) + '" stroke-width="1"/>';
}
function roomWalls(cell){
  const r = cell.room;
  const a = isoPt(cell.x0, cell.y0), b = isoPt(cell.x1, cell.y0), d = isoPt(cell.x0, cell.y1);
  const wallY = [a, b, shift(b, -WALL_H), shift(a, -WALL_H)];
  const wallX = [a, d, shift(d, -WALL_H), shift(a, -WALL_H)];
  return '<polygon points="' + pts(wallY) + '" fill="#fdfcf8" stroke="#e6e2d8" stroke-width="1"/>' +
         '<polygon points="' + pts(wallX) + '" fill="#f1eee6" stroke="#e6e2d8" stroke-width="1"/>' +
         '<polyline points="' + pts([shift(a,-WALL_H), shift(b,-WALL_H)]) + '" fill="none" stroke="' + tint(r.color,.5) + '" stroke-width="2.4"/>' +
         '<polyline points="' + pts([shift(a,-WALL_H), shift(d,-WALL_H)]) + '" fill="none" stroke="' + tint(r.color,.34) + '" stroke-width="2.4"/>';
}
function roomLabel(cell){
  const r = cell.room;
  const base = isoPt((cell.x0 + cell.x1) / 2, cell.y1 - 0.55);
  return '<text x="' + base[0].toFixed(1) + '" y="' + (base[1] + 12).toFixed(1) + '" text-anchor="middle" class="room-name" fill="' + darken(r.color, .08) + '">' + esc(L(r)) + '</text>';
}
function sideLabel(cell){
  const r = cell.room;
  const base = isoPt(cell.x0, (cell.y0 + cell.y1) / 2);
  return '<text x="' + base[0].toFixed(1) + '" y="' + (base[1] - WALL_H * 0.5).toFixed(1) + '" text-anchor="middle" class="room-name" fill="' + darken(r.color, .08) + '">' + esc(L(r)) + '</text>';
}
function wallLabel(cell, wx, anchor){
  const r = cell.room;
  const base = isoPt(wx, cell.y0);
  return '<text x="' + base[0].toFixed(1) + '" y="' + (base[1] - 12).toFixed(1) + '" text-anchor="' + (anchor || 'middle') + '" class="room-name" fill="' + darken(r.color, .08) + '">' + esc(L(r)) + '</text>';
}
function deskSVG(x, y){
  const a = isoPt(x, y), b = isoPt(x + DESK_W, y), c = isoPt(x + DESK_W, y + DESK_D), d = isoPt(x, y + DESK_D);
  const top = [shift(a,-DESK_H), shift(b,-DESK_H), shift(c,-DESK_H), shift(d,-DESK_H)];
  const faceRight = [shift(d,-DESK_H), shift(c,-DESK_H), c, d];
  const faceLeft = [shift(c,-DESK_H), shift(b,-DESK_H), b, c];
  const mid = isoPt(x + DESK_W * 0.5, y + DESK_D * 0.5);
  const monitor = '<rect x="' + (mid[0] - 7).toFixed(1) + '" y="' + (mid[1] - DESK_H - 15).toFixed(1) + '" width="14" height="11" rx="1.8" fill="#3d4048" opacity=".9"/>' +
                  '<rect x="' + (mid[0] - 1.5).toFixed(1) + '" y="' + (mid[1] - DESK_H - 4).toFixed(1) + '" width="3" height="4" fill="#8b8478"/>';
  return '<polygon points="' + pts(faceRight) + '" fill="#c3baa8"/>' +
         '<polygon points="' + pts(faceLeft) + '" fill="#d5cdbc"/>' +
         '<polygon points="' + pts(top) + '" fill="#e8e1d2" stroke="#cdc4b2" stroke-width="1"/>' +
         monitor;
}
function personSVG(p, cell, sx, sy){
  const locked = (ui.mode === 'member' && p.id !== ui.memberId);
  const torso = locked ? '#d9dadd' : mixWhite(cell.room.color, .22);
  const edge = locked ? '#b9bcc1' : darken(cell.room.color, .2);
  const st = locked ? '#a8acb3' : ({available:'#2b8a63', busy:'#b9761f', waiting:'#c0453f'}[p.status] || '#8a8f98');
  const name = L(p);
  const hair = locked ? '#8f9298' : '#3f4149';
  /* hit box + highlight ring are resized to real pixels by sizeHitAreas() */
  const hx = (sx - 24).toFixed(1), hy = (sy - 64).toFixed(1);
  return '<g class="char" data-action="open-desk" data-id="' + p.id + '" tabindex="0" role="button" aria-label="' + esc(name) + ' — ' + esc(statusLabel(p.status)) + '">' +
    '<rect class="char-ring" x="' + hx + '" y="' + hy + '" width="48" height="68" rx="12" fill="none" vector-effect="non-scaling-stroke"/>' +
    '<rect x="' + (sx - 9).toFixed(1) + '" y="' + (sy - 33).toFixed(1) + '" width="18" height="24" rx="7" fill="' + torso + '" stroke="' + edge + '" stroke-width=".9"/>' +
    '<circle cx="' + sx.toFixed(1) + '" cy="' + (sy - 41).toFixed(1) + '" r="7.8" fill="' + (locked ? '#e6e7e9' : '#eedac6') + '" stroke="' + edge + '" stroke-width=".9"/>' +
    '<path d="M' + (sx - 7.8).toFixed(1) + ' ' + (sy - 42).toFixed(1) + ' a7.8 7.8 0 0 1 15.6 0 z" fill="' + hair + '"/>' +
    '<text x="' + sx.toFixed(1) + '" y="' + (sy - 53).toFixed(1) + '" text-anchor="middle" class="char-name">' + esc(name) + '</text>' +
    '<circle cx="' + (sx + 16).toFixed(1) + '" cy="' + (sy - 51).toFixed(1) + '" r="3.6" fill="' + st + '" stroke="#fff" stroke-width="1.5"/>' +
    '<rect class="char-hit" data-cx="' + sx.toFixed(1) + '" data-cy="' + (sy - 30).toFixed(1) + '" x="' + hx + '" y="' + hy + '" width="48" height="68" fill="#000" pointer-events="all"/>' +
  '</g>';
}
function plantSVG(x, y){
  const p = isoPt(x, y);
  const px = p[0].toFixed(1), py = p[1].toFixed(1);
  const pot = '<polygon points="' + pts([[p[0]-9,p[1]-12],[p[0]+9,p[1]-12],[p[0]+6,p[1]],[p[0]-6,p[1]]]) + '" fill="#cdbda6"/>' +
    '<ellipse cx="' + px + '" cy="' + (p[1]-12).toFixed(1) + '" rx="9" ry="4" fill="#dbcbb4"/>';
  const leaves = '<ellipse cx="' + (p[0]-5).toFixed(1) + '" cy="' + (p[1]-23).toFixed(1) + '" rx="6" ry="9.5" fill="#5f8f6d" transform="rotate(-20 ' + (p[0]-5).toFixed(1) + ' ' + (p[1]-23).toFixed(1) + ')"/>' +
    '<ellipse cx="' + (p[0]+5).toFixed(1) + '" cy="' + (p[1]-24).toFixed(1) + '" rx="6" ry="9.5" fill="#6fa07c" transform="rotate(18 ' + (p[0]+5).toFixed(1) + ' ' + (p[1]-24).toFixed(1) + ')"/>' +
    '<ellipse cx="' + px + '" cy="' + (p[1]-29).toFixed(1) + '" rx="5.5" ry="9.5" fill="#4f7f5f"/>';
  return pot + leaves;
}
function counterSVG(x, y, w, d){  const a = isoPt(x, y), b = isoPt(x + w, y), c = isoPt(x + w, y + d), e = isoPt(x, y + d);
  const h = 26;
  const top = [shift(a,-h), shift(b,-h), shift(c,-h), shift(e,-h)];
  return '<polygon points="' + pts([shift(e,-h), shift(c,-h), c, e]) + '" fill="#c9c0ae"/>' +
         '<polygon points="' + pts([shift(c,-h), shift(b,-h), b, c]) + '" fill="#dbd3c3"/>' +
         '<polygon points="' + pts(top) + '" fill="#efe9dc" stroke="#d2c9b7" stroke-width="1"/>' +
         '<polygon points="' + pts([shift(a,-h-2), shift(b,-h-2), shift(b,-h-9), shift(a,-h-9)]) + '" fill="#e2dacb" opacity=".8"/>';
}

/* ---- the scene ---- */
function sceneSVG(){
  const plan = buildPlan();
  const cells = plan.cells;
  const objects = [];
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  function track(p){ if(p[0]<minX)minX=p[0]; if(p[0]>maxX)maxX=p[0]; if(p[1]<minY)minY=p[1]; if(p[1]>maxY)maxY=p[1]; }
  function trackCell(cell){
    [[cell.x0,cell.y0],[cell.x1,cell.y0],[cell.x1,cell.y1],[cell.x0,cell.y1]].forEach(function(c){
      const p = isoPt(c[0], c[1]); track(p); track(shift(p, -WALL_H));
    });
  }

  let floors = '', labels = '';
  cells.forEach(function(cell){
    trackCell(cell);
    floors += roomFloor(cell) + roomWalls(cell);
    if(cell.room.kind !== 'reception') labels += sideLabel(cell);
  });

  // platform slab + soft shadow
  const m = 0.45;
  const s0 = isoPt(-m, -m), s1 = isoPt(plan.worldW + m, -m), s2 = isoPt(plan.worldW + m, plan.worldH + m), s3 = isoPt(-m, plan.worldH + m);
  const slabEdge = '<polygon points="' + pts([s3, s2, shift(s2, 14), shift(s3, 14)]) + '" fill="#dedad0"/>' +
                   '<polygon points="' + pts([s2, s1, shift(s1, 14), shift(s2, 14)]) + '" fill="#e7e3da"/>';
  const slabTop = '<polygon points="' + pts([s0,s1,s2,s3]) + '" fill="#f7f5ef" stroke="#e3dfd5" stroke-width="1"/>';
  track(s0); track(s1); track(s2); track(s3); track(shift(s2,14)); track(shift(s3,14)); track(shift(s1,14));

  cells.forEach(function(cell){
    const room = cell.room;
    const people = state.people.filter(function(p){ return p.roomId === room.id; });
    const w = cell.x1 - cell.x0, d = cell.y1 - cell.y0;
    if(room.kind === 'reception'){
      const cw = 3.4, cd = 0.8;
      const cx0 = cell.x0 + (w - cw) / 2 - 0.7;
      const cy0 = cell.y0 + 0.95;
      labels += wallLabel(cell, cx0 + cw / 2);
      objects.push({ z: -998, s: plantSVG(cx0 - 0.9, cy0 + 0.35) });
      objects.push({ z: -998, s: plantSVG(cx0 + cw + 0.9, cy0 + 0.35) });
      people.forEach(function(p, i){
        const foot = isoPt(cx0 + 0.9 + i * 1.5, cy0 - 0.18);
        objects.push({ z: cy0 + 0.2, s: personSVG(p, cell, foot[0], foot[1]) });
      });
      objects.push({ z: cy0 + 0.9, s: counterSVG(cx0, cy0, cw, cd) });
      return;
    }
    const perRow = Math.min(Math.max(people.length, 1), 3);
    const gap = 0.5;
    const totalW = perRow * DESK_W + (perRow - 1) * gap;
    const startX = cell.x0 + Math.max(0.5, (w - totalW) / 2);
    const rowY = cell.y0 + Math.max(1.25, d / 2 - 0.35);
    people.forEach(function(p, i){
      const row = Math.floor(i / perRow);
      const dx = startX + (i % perRow) * (DESK_W + gap);
      const dy = rowY + row * 1.9;
      const foot = isoPt(dx + DESK_W / 2, dy);
      objects.push({ z: dx + dy - 0.01, s: personSVG(p, cell, foot[0], foot[1] - 6) });
      objects.push({ z: dx + dy, s: deskSVG(dx, dy) });
    });
  });

  objects.sort(function(a,b){ return a.z - b.z; });
  const objs = objects.map(function(o){ return o.s; }).join('');

  const padL = 54, padT = 64, padB = 40;
  const bx = minX - padL, by = minY - padT, bw = (maxX - minX) + padL * 2, bh = (maxY - minY) + padT + padB;
  return '<svg id="scene" viewBox="' + bx.toFixed(0) + ' ' + by.toFixed(0) + ' ' + bw.toFixed(0) + ' ' + bh.toFixed(0) + '" ' +
    'preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(tr('officeTitle')) + '">' +
    '<defs><radialGradient id="glow" cx="50%" cy="40%" r="65%">' +
      '<stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#eeece5"/>' +
    '</radialGradient></defs>' +
    '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" fill="url(#glow)"/>' +
    '<g id="cam">' + slabEdge + slabTop + floors + objs + labels +
      '<path id="focus-mask" d="" fill="#f7f5ef" fill-rule="evenodd" fill-opacity="0.82" pointer-events="none" style="display:none"/>' +
    '</g>' +
    '</svg>';
}

/* ---- camera ---- */
let cam = {s:1, x:0, y:0};
let activeRoom = null;
let selectedId = null;
const TAP_SLOP_PX = 14;   /* how far a finger may wander and still count as a tap */
const TAP_MAX_MS = 800;
let tapHandledAt = -1e9, dragEndedAt = -1e9;

function nowMs(){ return (window.performance && performance.now) ? performance.now() : Date.now(); }
/* true right after a tap opened a card, or right after a drag: stops the same gesture
   from opening a second card through the click event that follows it */
function sceneSuppressOpen(){
  const t = nowMs();
  return (t - tapHandledAt) < 600 || (t - dragEndedAt) < 600;
}

function applyCam(){
  const g = document.getElementById('cam');
  if(g) g.setAttribute('transform', 'translate(' + cam.x.toFixed(2) + ',' + cam.y.toFixed(2) + ') scale(' + cam.s.toFixed(3) + ')');
  sizeHitAreas();
}
function svgPoint(svg, clientX, clientY){
  const p = svg.createSVGPoint();
  p.x = clientX; p.y = clientY;
  const m = svg.getScreenCTM();
  return m ? p.matrixTransform(m.inverse()) : {x:0,y:0};
}
/* CSS pixels per viewBox unit, after the letterboxed fit */
function viewBoxScale(svg){
  const m = svg && svg.getScreenCTM();
  if(!m) return 1;
  return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
}
/* every character keeps a hit box of at least 46x46 CSS px on screen, at any zoom */
function sizeHitAreas(){
  const svg = document.getElementById('scene');
  if(!svg) return;
  const s = viewBoxScale(svg) * cam.s;   /* CSS px per cam user unit */
  if(!s) return;
  const w = Math.max(48, 46 / s), h = Math.max(68, 46 / s);
  Array.prototype.forEach.call(svg.querySelectorAll('.char'), function(g){
    const hit = g.querySelector('.char-hit');
    const ring = g.querySelector('.char-ring');
    if(!hit) return;
    const cx = parseFloat(hit.getAttribute('data-cx')), cy = parseFloat(hit.getAttribute('data-cy'));
    const x = cx - w / 2, y = cy - h / 2;
    hit.setAttribute('x', x.toFixed(1)); hit.setAttribute('y', y.toFixed(1));
    hit.setAttribute('width', w.toFixed(1)); hit.setAttribute('height', h.toFixed(1));
    if(ring){
      ring.setAttribute('x', (x - 2).toFixed(1)); ring.setAttribute('y', (y - 2).toFixed(1));
      ring.setAttribute('width', (w + 4).toFixed(1)); ring.setAttribute('height', (h + 4).toFixed(1));
    }
  });
}
/* nearest character to a screen point, within thumb reach */
function charAtPoint(x, y){
  const svg = document.getElementById('scene');
  if(!svg) return null;
  let best = null, bestD = Infinity;
  Array.prototype.forEach.call(svg.querySelectorAll('.char'), function(g){
    const hit = g.querySelector('.char-hit');
    if(!hit) return;
    const r = hit.getBoundingClientRect();
    if(!r.width && !r.height) return;
    const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
    if(d < bestD){ bestD = d; best = g; }
  });
  return (best && bestD <= 44) ? best : null;
}
function zoomAt(factor, cx, cy){
  const ns = Math.min(3.4, Math.max(0.55, cam.s * factor));
  const k = ns / cam.s;
  cam.x = cx - (cx - cam.x) * k;
  cam.y = cy - (cy - cam.y) * k;
  cam.s = ns;
  applyCam();
}
/* the user-space rect actually visible in the stage (the SVG letterboxes with meet) */
function visibleUserRect(svg){
  const vb = svg.viewBox.baseVal;
  const r = svg.getBoundingClientRect();
  const k = Math.min(r.width / vb.width, r.height / vb.height) || 1;
  const w = r.width / k, h = r.height / k;
  return {x: vb.x + vb.width / 2 - w / 2, y: vb.y + vb.height / 2 - h / 2, w: w, h: h};
}
/* the room's own diamond + its two back walls, in scene coords */
function roomFootprint(cell){
  const up = WALL_H + 26;
  const a = isoPt(cell.x0, cell.y0), b = isoPt(cell.x1, cell.y0),
        c = isoPt(cell.x1, cell.y1), d = isoPt(cell.x0, cell.y1);
  return pts([shift(a, -up), shift(b, -up), b, c, d, shift(d, -up)]);
}
function setFocusMask(poly){
  const mask = document.getElementById('focus-mask');
  if(!mask) return;
  if(!poly){ mask.style.display = 'none'; mask.setAttribute('d', ''); return; }
  const o = 'M -6000 -6000 H 6000 V 6000 H -6000 Z';
  mask.setAttribute('d', o + ' M ' + poly + ' Z');
  mask.style.display = '';
}
function fitTo(vis, box, maxS){
  const s = Math.min(maxS || 3.4, Math.max(0.5, Math.min(vis.w / box.w, vis.h / box.h)));
  cam.s = s;
  cam.x = (vis.x + vis.w / 2) - s * (box.x + box.w / 2);
  cam.y = (vis.y + vis.h / 2) - s * (box.y + box.h / 2);
  applyCam();
}
/* whole office, filling the stage */
function sceneFit(){
  const svg = document.getElementById('scene');
  if(!svg) return;
  const vb = svg.viewBox.baseVal;
  fitTo(visibleUserRect(svg), {x: vb.x, y: vb.y, w: vb.width, h: vb.height}, 1.4);
}
function sceneReset(){ sceneFit(); activeRoom = null; markRoomNav(null); setFocusMask(null); }

function markRoomNav(roomId){
  const nav = document.querySelector('.room-nav');
  if(nav){
    Array.prototype.forEach.call(nav.querySelectorAll('.room-tab'), function(b){
      b.classList.toggle('on', !!roomId && b.getAttribute('data-room') === roomId);
    });
  }
  const svg = document.getElementById('scene');
  if(svg) svg.classList.toggle('focused', !!roomId);
  const chip = document.querySelector('.scene-room-chip');
  if(chip){
    const room = roomId ? state.rooms.filter(function(r){ return r.id === roomId; })[0] : null;
    if(room){
      chip.style.display = '';
      chip.querySelector('span').textContent = L(room);
      chip.querySelector('i').style.background = room.color;
    }else{
      chip.style.display = 'none';
    }
  }
}

/* ---- selection: the picked person's bar under the scene (the fallback button lives there) ---- */
function selectChar(id){
  selectedId = id || null;
  markSelected(selectedId);
}
function markSelected(id){
  const svg = document.getElementById('scene');
  if(svg){
    Array.prototype.forEach.call(svg.querySelectorAll('.char'), function(g){
      g.classList.toggle('is-sel', !!id && g.getAttribute('data-id') === id);
    });
  }
  const pick = document.getElementById('scene-pick');
  if(!pick) return;
  const p = id ? personById(id) : null;
  if(!p){ pick.hidden = true; pick.innerHTML = ''; return; }
  const room = roomById(p.roomId);
  pick.hidden = false;
  pick.innerHTML = '<span class="pick-label">' + esc(tr('pickHint')) + '</span>' +
    '<span class="avatar" style="background:' + colorFor(p.id) + '">' + esc(initials(L(p))) + '</span>' +
    '<span class="pick-txt"><b>' + esc(L(p)) + '</b>' +
      '<span class="pick-meta">' + esc(L(p,'role')) + (room ? ' · ' + esc(L(room)) : '') + ' · ' + esc(statusLabel(p.status)) + '</span></span>' +
    '<button type="button" class="btn btn-primary btn-sm pick-open" data-action="open-desk" data-id="' + esc(p.id) + '">' +
      ic('office','ic-sm') + esc(tr('deskOpen')) + '</button>';
}

/* frame one room in the viewport at a readable zoom */
function focusRoom(roomId){
  const svg = document.getElementById('scene');
  if(!svg) return;
  const cell = buildPlan().cells.filter(function(c){ return c.room.id === roomId; })[0];
  if(!cell) return;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  [[cell.x0, cell.y0], [cell.x1, cell.y0], [cell.x1, cell.y1], [cell.x0, cell.y1]].forEach(function(c){
    const p = isoPt(c[0], c[1]);
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  });
  minY -= WALL_H + 20;
  maxY += 8;
  const padX = (maxX - minX) * 0.045, padY = (maxY - minY) * 0.045;
  const box = {
    x: minX - padX, y: minY - padY,
    w: (maxX - minX) + padX * 2, h: (maxY - minY) + padY * 2
  };
  fitTo(visibleUserRect(svg), box);
  setFocusMask(roomFootprint(cell));
  activeRoom = roomId;
  markRoomNav(roomId);
}
/* the synthetic click that follows a tap must never land on the card that
   just opened under the finger */
document.addEventListener('click', function(e){
  if(nowMs() - tapHandledAt > 400) return;
  const t = e.target;
  if(t && t.closest && t.closest('#scene')) return;
  e.preventDefault();
  e.stopPropagation();
}, true);

let sceneBooted = false;
function initScene(){
  const svg = document.getElementById('scene');
  if(!svg) return;
  applyCam();
  if(!sceneBooted){
    sceneBooted = true;
    if(window.matchMedia('(max-width: 900px)').matches){
      const first = state.rooms.filter(function(r){ return r.kind !== 'reception'; })[0];
      if(first) focusRoom(first.id);
    }
  }
  markRoomNav(activeRoom);
  markSelected(selectedId);

  const pointers = new Map();
  let drag = null, pinchStart = null;

  function pressChar(g){
    Array.prototype.forEach.call(svg.querySelectorAll('.char.is-press'), function(x){ x.classList.remove('is-press'); });
    if(g) g.classList.add('is-press');
  }
  function clearRoomFocus(){
    if(!activeRoom) return;
    activeRoom = null; markRoomNav(null); setFocusMask(null);
  }

  svg.addEventListener('pointerdown', function(e){
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    try{ svg.setPointerCapture(e.pointerId); }catch(err){}
    if(pointers.size === 1){
      /* decide what was pressed in screen pixels, not scene units */
      drag = {x0:e.clientX, y0:e.clientY, cx:cam.x, cy:cam.y, t0:Date.now(), moved:false,
              char: charAtPoint(e.clientX, e.clientY)};
      pressChar(drag.char);
    }else if(pointers.size === 2){
      const arr = Array.from(pointers.values());
      pinchStart = { d: Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y), s: cam.s };
      drag = null;
      pressChar(null);
    }
  });

  svg.addEventListener('pointermove', function(e){
    if(!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if(pointers.size === 1 && drag){
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if(!drag.moved && Math.hypot(dx, dy) < TAP_SLOP_PX) return;   /* still a tap, do not pan */
      if(!drag.moved){ drag.moved = true; pressChar(null); }
      const k = 1 / viewBoxScale(svg);   /* screen px -> viewBox units */
      cam.x = drag.cx + dx * k;
      cam.y = drag.cy + dy * k;
      applyCam();
      clearRoomFocus();
    }else if(pointers.size === 2 && pinchStart){
      const arr = Array.from(pointers.values());
      const d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
      const mid = svgPoint(svg, (arr[0].x + arr[1].x)/2, (arr[0].y + arr[1].y)/2);
      const target = Math.min(3.4, Math.max(0.55, pinchStart.s * (d / (pinchStart.d || 1))));
      zoomAt(target / cam.s, mid.x, mid.y);
      clearRoomFocus();
    }
  });

  function endPointer(e, canceled){
    const d = drag;
    const isTap = !canceled && !!d && !d.moved && pointers.size === 1 && (Date.now() - d.t0) < TAP_MAX_MS;
    pointers.delete(e.pointerId);
    pressChar(null);
    if(pointers.size === 0){
      if(d && d.moved) dragEndedAt = nowMs();
      drag = null; pinchStart = null;
      if(isTap){
        tapHandledAt = nowMs();
        const pickedId = d.char ? d.char.getAttribute('data-id') : null;
        /* open after the browser's synthetic click, so that click cannot land
           on a button inside the card that just appeared under the finger */
        setTimeout(function(){
          if(pickedId){ selectChar(pickedId); openDesk(pickedId); }
          else { selectChar(null); }
        }, 0);
      }
    }else if(pointers.size === 1){
      const arr = Array.from(pointers.values());
      pinchStart = null;
      drag = {x0:arr[0].x, y0:arr[0].y, cx:cam.x, cy:cam.y, t0:Date.now(), moved:true, char:null};
    }
  }
  svg.addEventListener('pointerup', function(e){ endPointer(e, false); });
  svg.addEventListener('pointercancel', function(e){ endPointer(e, true); });
  svg.addEventListener('wheel', function(e){
    e.preventDefault();
    const p = svgPoint(svg, e.clientX, e.clientY);
    zoomAt(e.deltaY < 0 ? 1.12 : 0.89, p.x, p.y);
    clearRoomFocus();
  }, {passive:false});
  if(!window.__sceneResize){
    window.__sceneResize = true;
    let lastW = window.innerWidth;
    let tmr = null;
    window.addEventListener('resize', function(){
      clearTimeout(tmr);
      tmr = setTimeout(function(){
        if(Math.abs(window.innerWidth - lastW) < 100) return;
        lastW = window.innerWidth;
        if(activeRoom) focusRoom(activeRoom); else sceneFit();
        sizeHitAreas();
      }, 220);
    });
  }
  svg.addEventListener('keydown', function(e){
    const charEl = (e.target && e.target.closest) ? e.target.closest('.char') : null;
    if(charEl && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')){
      e.preventDefault();
      selectChar(charEl.getAttribute('data-id'));
      openDesk(charEl.getAttribute('data-id'));
      return;
    }
    const step = 26;
    if(e.key === 'ArrowLeft'){ cam.x += step; applyCam(); }
    if(e.key === 'ArrowRight'){ cam.x -= step; applyCam(); }
    if(e.key === 'ArrowUp'){ cam.y += step; applyCam(); }
    if(e.key === 'ArrowDown'){ cam.y -= step; applyCam(); }
  });
}

/* ---- view ---- */
function renderScene(){
  const busy = state.people.filter(function(p){ return p.status === 'busy'; }).length;
  const open = state.tasks.filter(function(t){ return t.status !== 'done'; }).length;
  const late = state.tasks.filter(isLate).length;
  const dec = state.tasks.filter(function(t){ return t.needsOwner && t.status !== 'done'; }).length;
  const chips = '<div class="scene-kpis">' +
    '<span class="sk"><i style="background:#b9761f"></i>' + busy + ' ' + esc(tr('kpiBusy')) + '</span>' +
    '<span class="sk"><i style="background:#3b6ea5"></i>' + open + ' ' + esc(tr('kpiOpen')) + '</span>' +
    '<span class="sk"><i style="background:#c0453f"></i>' + late + ' ' + esc(tr('kpiLate')) + '</span>' +
    '<span class="sk"><i style="background:#2b8a63"></i>' + dec + ' ' + esc(tr('kpiDecision')) + '</span>' +
    '</div>';
  const legend = STATUS_KEYS.map(function(k){
    const c = {available:'#2b8a63', busy:'#b9761f', waiting:'#c0453f'}[k];
    return '<span class="lg"><i style="background:' + c + '"></i>' + esc(statusLabel(k)) + '</span>';
  }).join('');
  const nav = '<div class="room-nav" role="group" aria-label="' + esc(tr('sceneSub')) + '">' +
    state.rooms.map(function(r){
      return '<button type="button" class="room-tab" data-action="focus-room" data-room="' + esc(r.id) + '">' + esc(L(r)) + '</button>';
    }).join('') + '</div>';
  return '<div class="scene-page">' +
    '<div class="scene-head"><div><h1 class="page-title">' + esc(tr('officeTitle')) + '</h1>' +
      '<p class="page-sub">' + esc(tr('sceneSub')) + '</p></div>' +
      '<div class="scene-head-right">' + chips +
        '<button class="btn btn-primary btn-sm" data-action="new-task">' + ic('plus','ic-sm') + esc(tr('newTask')) + '</button>' +
      '</div></div>' +
    nav +
    '<div class="scene-tip">' + ic('user','ic-sm') + '<b>' + esc(tr('tapHint')) + '</b>' +
      '<span class="tip-sub">' + esc(tr('tapHintSub')) + '</span></div>' +
    '<div class="scene-stage">' + sceneSVG() +
      '<div class="scene-room-chip" style="display:none"><i></i><span></span></div>' +
      '<div class="scene-tools">' +
        '<button class="icon-btn" data-action="zoom-in" aria-label="zoom in">' + ic('plus','ic-sm') + '</button>' +
        '<button class="icon-btn" data-action="zoom-out" aria-label="zoom out">' + ic('minus','ic-sm') + '</button>' +
        '<button class="icon-btn" data-action="zoom-reset" aria-label="' + esc(tr('sceneReset')) + '" title="' + esc(tr('sceneReset')) + '">' + ic('fit','ic-sm') + '</button>' +
      '</div>' +
      '<div class="scene-legend">' + legend + '</div>' +
      '<div class="scene-hint">' + esc(tr('sceneHint')) + '</div>' +
    '</div>' +
    '<div class="scene-pick" id="scene-pick" hidden></div>' +
  '</div>';
}
