/* app.js — shell, drawer, modals, events, init */
function navBtn(view, icon, label){
  const on = ui.view === view;
  return '<button class="nav-btn' + (on ? ' is-on' : '') + '" data-action="nav" data-view="' + view + '">' +
    ic(icon,'ic-sm') + esc(label) + '</button>';
}
function shell(body){
  const memberOpts = state.people.map(function(p){
    return '<option value="' + p.id + '"' + (p.id === ui.memberId ? ' selected' : '') + '>' + esc(L(p)) + '</option>';
  }).join('');
  const top = '<header class="topbar">' +
    '<div class="brand"><span class="brand-mark">' + ic('office','ic-lg') + '</span>' +
      '<div style="min-width:0"><div class="brand-name">' + esc(tr('brand')) + '</div>' +
      '<div class="brand-sub">' + esc(tr('brandSub')) + '</div></div>' +
      '<span class="demo-pill' + (state.isDemo ? '' : ' demo-pill--live') + '">' + ic('dot','ic-sm') + esc(state.isDemo ? tr('demo') : tr('live')) + '</span></div>' +
    '<nav class="nav">' +
      navBtn('office','office',tr('navOffice')) + navBtn('board','board',tr('navBoard')) +
      navBtn('today','sun',tr('navToday')) + (canManage() ? navBtn('settings','settings',tr('navSettings')) : '') +
    '</nav>' +
    '<div class="topbar-right">' +
      '<div class="seg" role="group" aria-label="' + esc(tr('roleLabel')) + '">' +
        '<button data-action="set-mode" data-mode="owner" class="' + (ui.mode === 'owner' ? 'is-on' : '') + '">' + esc(tr('roleOwner')) + '</button>' +
        '<button data-action="set-mode" data-mode="member" class="' + (ui.mode === 'member' ? 'is-on' : '') + '">' + esc(tr('roleMember')) + '</button>' +
      '</div>' +
      (ui.mode === 'member'
        ? '<select class="select" id="member-pick" aria-label="' + esc(tr('pickMember')) + '" style="width:auto;height:34px;font-size:12.5px;padding:0 8px">' + memberOpts + '</select>'
        : '') +
      '<button class="icon-btn" data-action="toggle-lang" aria-label="Language" title="AR / EN">' + ic('globe') + '</button>' +
    '</div></header>';
  const mnav = '<nav class="mobile-nav">' +
    [['office','office',tr('navOffice')],['board','board',tr('navBoard')],['today','sun',tr('navToday')],['settings','settings',tr('navSettings')]]
      .filter(function(x){ return x[0] !== 'settings' || canManage(); })
      .map(function(x){
        return '<button data-action="nav" data-view="' + x[0] + '" class="' + (ui.view === x[0] ? 'is-on' : '') + '">' +
          ic(x[1],'ic-lg') + '<span>' + esc(x[2]) + '</span></button>';
      }).join('') + '</nav>';
  return '<div class="shell">' + top + '<main class="main">' + body + '</main>' + mnav + '</div>';
}
function setHash(){
  const h = '#/' + ui.view;
  if(location.hash !== h){ try{ history.replaceState(null, '', h); }catch(e){ location.hash = h; } }
}
function viewFromHash(){
  const m = String(location.hash || '').replace(/^#\/?/, '');
  return ['office','board','today','settings'].indexOf(m) > -1 ? m : null;
}
function render(){
  document.documentElement.lang = ui.lang;
  document.documentElement.dir = ui.lang === 'ar' ? 'rtl' : 'ltr';
  const view = ui.view;
  let body;
  if(view === 'board') body = renderBoard();
  else if(view === 'today') body = renderToday();
  else if(view === 'settings') body = renderSettings();
  else body = renderScene();
  document.getElementById('app').innerHTML = shell(body);
  setHash();
  if(view === 'board') attachDnD();
  if(view === 'office') initScene();
}

/* ---------------- drawer ---------------- */
function openDesk(id){
  const p = personById(id);
  if(!p) return;
  if(typeof selectChar === 'function') selectChar(p.id);
  const locked = (ui.mode === 'member' && p.id !== ui.memberId);
  const room = roomById(p.roomId);
  const drawer = document.getElementById('drawer');
  const scrim = document.getElementById('scrim');
  let body;
  if(locked){
    body = '<div class="drawer-body"><div class="empty">' + ic('lock','ic-lg') + '<div>' + esc(tr('drawerLimited')) + '</div></div></div>';
  }else{
    const resp = (ui.lang === 'en' && p.respEn && p.respEn.length ? p.respEn : p.resp) || [];
    const tasks = openTasksOf(p.id);
    const isStream = !!p.listId;
    body = '<div class="drawer-body">' +
      (isStream
        ? '<div class="kv"><span class="sect-label">' + esc(tr('drawerStatus')) + '</span>' +
            '<span class="st st--' + p.status + '"><i class="dot"></i>' + esc(statusLabel(p.status)) + '</span></div>'
        : '<div class="kv"><span class="sect-label">' + esc(tr('drawerStatus')) + '</span>' +
            '<div class="status-set">' + STATUS_KEYS.map(function(k){
              return '<button data-action="set-status" data-id="' + p.id + '" data-status="' + k + '" class="' + (p.status === k ? 'is-on' : '') + '">' + esc(statusLabel(k)) + '</button>';
            }).join('') + '</div></div>') +
      (typeof voiceSection === 'function' ? voiceSection(p) : '') +
      (isStream ? '' : '<div class="kv"><span class="sect-label">' + esc(tr('drawerResponsibilities')) + '</span>' +
        (resp.length ? '<ul class="resp-list" style="list-style:none;padding:0;margin:0">' + resp.map(function(r){
          return '<li>' + ic('check','ic-sm') + '<span>' + esc(r) + '</span></li>';
        }).join('') + '</ul>' : '<p class="tiny muted">' + esc(tr('noResp')) + '</p>') + '</div>') +
      (p.listName ? '<div class="kv"><span class="sect-label">' + esc(tr('cuProject')) + '</span>' +
        '<div class="cu-box"><div class="cu-name">' + esc(p.listName) + '</div>' +
          '<div class="cu-meta">' + esc(tr('cuMeta',{open:(p.openCount||0), total:(p.total||0)})) + '</div>' +
          '<a class="btn btn-sm" href="' + esc(p.listUrl) + '" target="_blank" rel="noopener">' + ic('arrowLeft','ic-sm') + esc(tr('cuOpen')) + '</a></div></div>' : '') +
      '<div class="kv"><span class="sect-label">' + esc(tr('drawerTasks')) + '</span>' +
        (tasks.length ? tasks.map(function(t){
          const r = roomById(t.roomId);
          return '<button class="task-line" data-action="' + (t.url ? 'view-task' : 'open-task') + '" data-id="' + t.id + '">' +
            '<span class="grow"><span class="t">' + esc(L(t,'title')) + '</span>' +
            '<span class="s">' + esc(colLabel(t.status)) + (r ? ' · ' + esc(L(r)) : '') + ' · ' + esc(t.due ? fmtDate(t.due) : fmtWhen(t.updatedAt || t.createdAt)) + '</span></span>' +
            (t.needsOwner ? '<span class="flag-owner">' + ic('flag','ic-sm') + '</span>' : '') + '</button>';
        }).join('') : '<p class="tiny muted">' + esc(tr('drawerNoTasks')) + '</p>') + '</div>' +
      '<div class="kv"><span class="sect-label">' + esc(tr('drawerLast')) + '</span>' +
        '<p class="tiny">' + esc(fmtWhen(p.lastUpdate)) + '</p></div>' +
      (canManage() ? '<div style="display:flex;gap:8px"><button class="btn btn-sm" data-action="edit-person" data-id="' + p.id + '">' + ic('pencil','ic-sm') + esc(tr('edit')) + '</button>' +
        '<button class="btn btn-sm btn-primary" data-action="new-task" data-assignee="' + p.id + '">' + ic('plus','ic-sm') + esc(tr('newTask')) + '</button></div>' : '') +
      '</div>';
  }
  drawer.innerHTML = '<div class="drawer-head">' +
    '<span class="avatar" style="background:' + colorFor(p.id) + '">' + esc(initials(L(p))) + '</span>' +
    '<div style="min-width:0;flex:1"><div style="font-weight:600;font-size:16px">' + esc(L(p)) + '</div>' +
    '<div class="tiny muted">' + esc(L(p,'role')) + (room ? ' · ' + esc(L(room)) : '') + '</div></div>' +
    '<button class="icon-btn" data-action="close-drawer" aria-label="' + esc(tr('close')) + '">' + ic('x') + '</button></div>' + body;
  drawer.hidden = false;
  scrim.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeDesk(){
  if(typeof voiceStop === 'function') voiceStop();
  document.getElementById('drawer').hidden = true;
  document.getElementById('scrim').hidden = true;
  document.body.style.overflow = '';
}

/* ---------------- modals ---------------- */
function openModal(html, width){
  const root = document.getElementById('modal-root');
  root.innerHTML = '<div class="modal-wrap"><div class="modal"' + (width ? ' style="width:min(' + width + 'px,100%)"' : '') + '>' + html + '</div></div>';
  document.body.style.overflow = 'hidden';
}
function closeModal(){
  document.getElementById('modal-root').innerHTML = '';
  document.body.style.overflow = '';
}
function confirmModal(msg, onYes){
  openModal('<div class="modal-head"><h3>' + esc(tr('confirm')) + '</h3></div>' +
    '<div class="modal-body"><p style="font-size:13.5px;line-height:1.6">' + esc(msg) + '</p></div>' +
    '<div class="modal-foot"><div class="spacer"></div>' +
    '<button class="btn" data-action="close-modal">' + esc(tr('cancel')) + '</button>' +
    '<button class="btn btn-danger" id="confirm-yes">' + esc(tr('confirm')) + '</button></div>', 430);
  document.getElementById('confirm-yes').addEventListener('click', function(){ closeModal(); onYes(); });
}
function histItem(h){
  const by = personById(h.byId);
  const note = L(h,'note');
  const next = h.nextOwnerId ? personById(h.nextOwnerId) : null;
  const text = h.type === 'created'
    ? esc(by ? L(by) : '—') + ' ' + esc(tr('histCreated'))
    : esc(by ? L(by) : '—') + ' ' + esc(tr('histMoved',{from:colLabel(h.from), to:colLabel(h.to)}));
  return '<div class="hist"><span class="dotm"></span><div class="grow"><div>' + text + '</div>' +
    (note ? '<div style="color:var(--ink-2)">' + esc(tr('histNote',{note:note})) + '</div>' : '') +
    (next ? '<div class="meta">' + esc(tr('histNext',{name:L(next)})) + '</div>' : '') +
    '<div class="meta">' + esc(fmtWhen(h.at)) + '</div></div></div>';
}
function openTaskView(id){
  const t = state.tasks.filter(function(x){ return x.id === id; })[0];
  if(!t) return;
  const p = personById(t.assigneeId);
  const room = roomById(t.roomId);
  openModal('<div class="modal-head"><h3>' + esc(tr('cuTask')) + '</h3>' +
    '<button class="icon-btn" data-action="close-modal" aria-label="' + esc(tr('close')) + '">' + ic('x') + '</button></div>' +
    '<div class="modal-body">' +
      '<div class="cu-title">' + esc(L(t,'title')) + '</div>' +
      '<div class="cu-tags">' +
        '<span class="chip"><i class="dot" style="background:' + COL_COLORS[t.status] + '"></i>' + esc(colLabel(t.status)) + '</span>' +
        (t.cuStatus ? '<span class="chip">' + esc(t.cuStatus) + '</span>' : '') +
        (room ? '<span class="chip"><i class="dot" style="background:' + room.color + '"></i>' + esc(L(room)) + '</span>' : '') +
        (p ? '<span class="chip">' + esc(L(p)) + '</span>' : '') +
      '</div>' +
      (t.output ? '<p class="cu-desc">' + esc(t.output) + '</p>' : '') +
      '<div class="kv"><span class="sect-label">' + esc(tr('cuUpdated')) + '</span><p class="tiny">' + esc(fmtWhen(t.updatedAt)) + '</p></div>' +
    '</div>' +
    '<div class="modal-foot"><div class="spacer"></div>' +
      '<button class="btn" data-action="close-modal">' + esc(tr('close')) + '</button>' +
      '<a class="btn btn-primary" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + ic('arrowLeft','ic-sm') + esc(tr('cuOpen')) + '</a>' +
    '</div>', 520);
}

function openTaskModal(id, opts){
  opts = opts || {};
  const existing = id ? state.tasks.filter(function(t){ return t.id === id; })[0] : null;
  const isNew = !existing;
  const firstRoom = state.rooms.filter(function(r){ return r.kind !== 'reception'; })[0] || state.rooms[0];
  const t = existing ? JSON.parse(JSON.stringify(existing)) : {
    id:'', title:'', titleEn:'', roomId: opts.roomId || (firstRoom ? firstRoom.id : ''),
    assigneeId: opts.assignee || (state.people[0] ? state.people[0].id : ''),
    due: todayStr(), status: opts.status || 'new', output:'', outputEn:'', needsOwner:false, history:[]
  };
  const roomOpts = state.rooms.map(function(r){
    return '<option value="' + r.id + '"' + (r.id === t.roomId ? ' selected' : '') + '>' + esc(L(r)) + '</option>';
  }).join('');
  const personOpts = state.people.map(function(p){
    return '<option value="' + p.id + '"' + (p.id === t.assigneeId ? ' selected' : '') + '>' + esc(L(p)) + ' — ' + esc(L(p,'role')) + '</option>';
  }).join('');
  const statusOpts = COL_KEYS.map(function(k){
    return '<option value="' + k + '"' + (k === t.status ? ' selected' : '') + '>' + esc(colLabel(k)) + '</option>';
  }).join('');
  const nextOpts = '<option value="">' + esc(tr('handoffSame')) + '</option>' + state.people.map(function(p){
    return '<option value="' + p.id + '">' + esc(L(p)) + '</option>';
  }).join('');
  const hist = (t.history || []).slice().reverse();
  const head = '<div class="modal-head"><h3>' + esc(isNew ? tr('taskNew') : tr('taskEdit')) + '</h3>' +
    '<button class="icon-btn" data-action="close-modal" aria-label="' + esc(tr('close')) + '">' + ic('x') + '</button></div>';
  const form = '<form id="task-form" data-id="' + esc(t.id) + '" data-orig-status="' + t.status + '">' +
    '<div class="modal-body">' +
      '<div class="field"><label>' + esc(tr('taskTitle')) + '</label>' +
        '<input class="input" id="f-title" required value="' + esc(t.title) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label>' + esc(tr('taskProject')) + '</label><select class="select" id="f-room">' + roomOpts + '</select></div>' +
        '<div class="field"><label>' + esc(tr('taskOwner')) + '</label><select class="select" id="f-owner">' + personOpts + '</select></div>' +
      '</div>' +
      '<div class="grid2">' +
        '<div class="field"><label>' + esc(tr('taskDue')) + '</label><input class="input" type="date" id="f-due" value="' + esc(t.due || '') + '"></div>' +
        '<div class="field"><label>' + esc(tr('taskStatus')) + '</label><select class="select" id="f-status">' + statusOpts + '</select></div>' +
      '</div>' +
      '<div class="field"><label>' + esc(tr('taskOutput')) + '</label>' +
        '<textarea class="textarea" id="f-output" placeholder="' + esc(tr('handoffPh')) + '">' + esc(t.output || '') + '</textarea></div>' +
      '<label class="check"><input type="checkbox" id="f-needs"' + (t.needsOwner ? ' checked' : '') + '><span>' + esc(tr('taskNeedsOwner')) + '</span></label>' +
      '<div class="handoff" id="handoff" hidden>' +
        '<div class="h">' + ic('arrowLeft','ic-sm') + esc(tr('handoffTitle')) + '</div>' +
        '<div class="field"><label>' + esc(tr('handoffNote')) + '</label>' +
          '<textarea class="textarea" id="f-note" placeholder="' + esc(tr('handoffPh')) + '"></textarea></div>' +
        '<div class="field"><label>' + esc(tr('handoffNext')) + '</label><select class="select" id="f-next">' + nextOpts + '</select></div>' +
      '</div>' +
      '<div id="form-err" class="err" hidden></div>' +
      '<div class="field"><span class="sect-label">' + esc(tr('taskHistory')) + '</span>' +
        (hist.length ? '<div class="history" style="margin-top:8px">' + hist.map(histItem).join('') + '</div>'
          : '<p class="tiny muted">' + esc(tr('taskNoHistory')) + '</p>') + '</div>' +
    '</div>' +
    '<div class="modal-foot">' +
      (isNew ? '' : '<button type="button" class="btn btn-danger" data-action="del-task" data-id="' + esc(t.id) + '">' + ic('trash','ic-sm') + esc(tr('del')) + '</button>') +
      '<div class="spacer"></div>' +
      '<button type="button" class="btn" data-action="close-modal">' + esc(tr('cancel')) + '</button>' +
      '<button class="btn btn-primary" type="submit">' + esc(tr('save')) + '</button>' +
    '</div></form>';
  openModal(head + form);
  const sel = document.getElementById('f-status');
  if(sel && !isNew){
    sel.addEventListener('change', function(){
      const box = document.getElementById('handoff');
      if(!box) return;
      const changed = sel.value !== t.status;
      box.hidden = !changed;
      if(changed){ const n = document.getElementById('f-note'); if(n) n.focus(); }
    });
  }
}
function openPersonModal(id){
  const p = id ? personById(id) : null;
  const roles = state.roles.map(function(r){
    return '<option value="' + esc(r.name) + '"' + (p && p.role === r.name ? ' selected' : '') + '>' + esc(L(r)) + '</option>';
  }).join('');
  const rooms = state.rooms.map(function(r){
    return '<option value="' + r.id + '"' + (p && p.roomId === r.id ? ' selected' : '') + '>' + esc(L(r)) + '</option>';
  }).join('');
  const sts = STATUS_KEYS.map(function(k){
    return '<option value="' + k + '"' + (p && p.status === k ? ' selected' : '') + '>' + esc(statusLabel(k)) + '</option>';
  }).join('');
  const resp = p ? ((p.resp || []).join('\n')) : '';
  openModal('<div class="modal-head"><h3>' + esc(p ? tr('editPerson') : tr('addPerson')) + '</h3>' +
    '<button class="icon-btn" data-action="close-modal" aria-label="' + esc(tr('close')) + '">' + ic('x') + '</button></div>' +
    '<form id="person-form" data-id="' + (p ? p.id : '') + '"><div class="modal-body">' +
      '<div class="grid2"><div class="field"><label>' + esc(tr('fName')) + '</label><input class="input" id="p-name" required value="' + esc(p ? p.name : '') + '"></div>' +
      '<div class="field"><label>' + esc(tr('fNameEn')) + '</label><input class="input" id="p-name-en" value="' + esc(p ? (p.nameEn || '') : '') + '"></div></div>' +
      '<div class="grid2"><div class="field"><label>' + esc(tr('fRole')) + '</label><select class="select" id="p-role">' + roles + '</select></div>' +
      '<div class="field"><label>' + esc(tr('fRoom')) + '</label><select class="select" id="p-room">' + rooms + '</select></div></div>' +
      '<div class="field"><label>' + esc(tr('status')) + '</label><select class="select" id="p-status">' + sts + '</select></div>' +
      '<div class="field"><label>' + esc(tr('fResp')) + '</label><textarea class="textarea" id="p-resp">' + esc(resp) + '</textarea></div>' +
    '</div><div class="modal-foot"><div class="spacer"></div>' +
      '<button type="button" class="btn" data-action="close-modal">' + esc(tr('cancel')) + '</button>' +
      '<button class="btn btn-primary" type="submit">' + esc(tr('save')) + '</button></div></form>');
}
function openRoomModal(id){
  const r = id ? roomById(id) : null;
  openModal('<div class="modal-head"><h3>' + esc(r ? tr('editRoom') : tr('addRoom')) + '</h3>' +
    '<button class="icon-btn" data-action="close-modal" aria-label="' + esc(tr('close')) + '">' + ic('x') + '</button></div>' +
    '<form id="room-form" data-id="' + (r ? r.id : '') + '"><div class="modal-body">' +
      '<div class="grid2"><div class="field"><label>' + esc(tr('fRoomName')) + '</label><input class="input" id="r-name" required value="' + esc(r ? r.name : '') + '"></div>' +
      '<div class="field"><label>' + esc(tr('fRoomNameEn')) + '</label><input class="input" id="r-name-en" value="' + esc(r ? (r.nameEn || '') : '') + '"></div></div>' +
      '<div class="field"><label>' + esc(tr('fColor')) + '</label><input type="color" id="r-color" value="' + esc(r ? r.color : '#2f5d50') + '" style="width:64px;height:38px;border:1px solid var(--line-2);border-radius:10px;background:#fff;padding:3px"></div>' +
    '</div><div class="modal-foot"><div class="spacer"></div>' +
      '<button type="button" class="btn" data-action="close-modal">' + esc(tr('cancel')) + '</button>' +
      '<button class="btn btn-primary" type="submit">' + esc(tr('save')) + '</button></div></form>', 520);
}

/* ---------------- form saves ---------------- */
function saveTaskForm(f){
  const id = f.dataset.id;
  const orig = f.dataset.origStatus;
  const title = f.querySelector('#f-title').value.trim();
  const roomId = f.querySelector('#f-room').value;
  let assigneeId = f.querySelector('#f-owner').value;
  const due = f.querySelector('#f-due').value;
  const status = f.querySelector('#f-status').value;
  const output = f.querySelector('#f-output').value.trim();
  const needsOwner = f.querySelector('#f-needs').checked;
  const noteEl = f.querySelector('#f-note');
  const note = noteEl ? noteEl.value.trim() : '';
  const nextEl = f.querySelector('#f-next');
  const next = nextEl ? nextEl.value : '';
  const err = f.querySelector('#form-err');
  if(!title){ return; }
  const changed = !!id && status !== orig;
  if(changed && note.length < 2){
    err.hidden = false;
    err.textContent = tr('errNote');
    if(noteEl) noteEl.focus();
    return;
  }
  const now = new Date().toISOString();
  if(id){
    const t = state.tasks.filter(function(x){ return x.id === id; })[0];
    if(!t) return;
    const prevAssignee = t.assigneeId;
    t.title = title; t.roomId = roomId; t.due = due; t.status = status;
    t.output = output; t.needsOwner = needsOwner;
    if(changed){
      t.history = t.history || [];
      t.history.push({at:now, byId:actorId(), type:'moved', from:orig, to:status, note:note, noteEn:'', nextOwnerId: next || ''});
      if(next) assigneeId = next;
      if(status === 'done') t.needsOwner = false;
    }
    t.assigneeId = assigneeId;
    [prevAssignee, assigneeId].forEach(function(pid){
      const p = personById(pid);
      if(p) p.lastUpdate = now;
    });
  }else{
    const t = {
      id: uid('t'), title: title, titleEn:'', roomId: roomId, assigneeId: assigneeId, due: due,
      status: status, output: output, outputEn:'', needsOwner: needsOwner, createdAt: now,
      history:[{at:now, byId:actorId(), type:'created', note:'', noteEn:''}]
    };
    state.tasks.push(t);
    const p = personById(assigneeId);
    if(p) p.lastUpdate = now;
  }
  saveState();
  render();
  closeModal();
  toast(tr('saved'));
}
function savePersonForm(f){
  const id = f.dataset.id;
  const name = f.querySelector('#p-name').value.trim();
  const nameEn = f.querySelector('#p-name-en').value.trim();
  const role = f.querySelector('#p-role').value;
  const roomId = f.querySelector('#p-room').value;
  const status = f.querySelector('#p-status').value;
  const resp = f.querySelector('#p-resp').value.split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
  if(!name) return;
  const roleObj = state.roles.filter(function(r){ return r.name === role; })[0];
  if(id){
    const p = personById(id);
    if(!p) return;
    p.name = name; p.nameEn = nameEn; p.role = role; p.roleEn = roleObj ? roleObj.nameEn : ''; p.roomId = roomId;
    p.status = status; p.resp = resp; p.respEn = []; p.lastUpdate = new Date().toISOString();
  }else{
    state.people.push({id: uid('p'), name: name, nameEn: nameEn, role: role, roleEn: roleObj ? roleObj.nameEn : '',
      roomId: roomId, status: status, resp: resp, respEn: [], lastUpdate: new Date().toISOString()});
  }
  saveState();
  render();
  closeModal();
  if(!document.getElementById('drawer').hidden) closeDesk();
  toast(tr('saved'));
}
function saveRoomForm(f){
  const id = f.dataset.id;
  const name = f.querySelector('#r-name').value.trim();
  const nameEn = f.querySelector('#r-name-en').value.trim();
  const color = f.querySelector('#r-color').value;
  if(!name) return;
  if(id){
    const r = roomById(id);
    if(!r) return;
    r.name = name; r.nameEn = nameEn; r.color = color;
  }else{
    state.rooms.push({id: uid('r'), name: name, nameEn: nameEn, color: color, icon:'office'});
  }
  saveState();
  render();
  closeModal();
  toast(tr('saved'));
}

/* ---------------- drag & drop ---------------- */
function attachDnD(){
  let dragId = null;
  Array.prototype.forEach.call(document.querySelectorAll('.tcard'), function(card){
    card.addEventListener('dragstart', function(e){
      dragId = card.dataset.id;
      card.classList.add('is-drag');
      try{ e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; }catch(err){}
    });
    card.addEventListener('dragend', function(){ card.classList.remove('is-drag'); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.col'), function(col){
    col.addEventListener('dragover', function(e){ e.preventDefault(); col.classList.add('is-over'); });
    col.addEventListener('dragleave', function(){ col.classList.remove('is-over'); });
    col.addEventListener('drop', function(e){
      e.preventDefault();
      col.classList.remove('is-over');
      let id = dragId;
      try{ id = e.dataTransfer.getData('text/plain') || dragId; }catch(err){}
      const status = col.dataset.col;
      const t = state.tasks.filter(function(x){ return x.id === id; })[0];
      if(!t || t.status === status) return;
      if(t.url){ toast(tr('cuReadOnly')); return; }
      openTaskModal(id, {status: status});
      const sel = document.getElementById('f-status');
      if(sel){ sel.value = status; sel.dispatchEvent(new Event('change')); }
    });
  });
}

/* ---------------- events ---------------- */
document.addEventListener('click', function(e){
  const el = e.target.closest('[data-action]');
  if(!el){
    if(e.target.classList && e.target.classList.contains('modal-wrap')) closeModal();
    if(e.target.id === 'scrim') closeDesk();
    return;
  }
  const a = el.dataset.action;
  const id = el.dataset.id;
  if(a === 'nav'){ ui.view = el.dataset.view; saveUI(); render(); }
  else if(a === 'toggle-lang'){ ui.lang = ui.lang === 'ar' ? 'en' : 'ar'; saveUI(); render(); }
  else if(a === 'set-mode'){
    ui.mode = el.dataset.mode;
    if(ui.mode === 'member' && !ui.memberId){
      const other = state.people.filter(function(p){ return !p.isOwner; })[0] || state.people[0];
      ui.memberId = other ? other.id : null;
    }
    if(ui.mode === 'member' && ui.view === 'settings') ui.view = 'office';
    saveUI(); render();
  }
  else if(a === 'open-desk'){ if(typeof sceneSuppressOpen === 'function' && sceneSuppressOpen()) return; openDesk(id); }
  else if(a === 'zoom-in' || a === 'zoom-out'){
    const s = document.getElementById('scene');
    if(s){ const v = visibleUserRect(s); zoomAt(a === 'zoom-in' ? 1.25 : 0.8, v.x + v.w/2, v.y + v.h/2); }
  }
  else if(a === 'zoom-reset'){ sceneReset(); }
  else if(a === 'focus-room'){ focusRoom(el.dataset.room); }
  else if(a === 'close-drawer'){ closeDesk(); }
  else if(a === 'close-modal'){ closeModal(); }
  else if(a === 'set-status'){
    if(!canManage()){ toast(tr('memberOnly')); return; }
    const p = personById(id);
    if(!p) return;
    p.status = el.dataset.status;
    p.lastUpdate = new Date().toISOString();
    saveState(); render(); openDesk(id); toast(tr('saved'));
  }
  else if(a === 'new-task'){ openTaskModal(null, {status: el.dataset.status, assignee: el.dataset.assignee, roomId: el.dataset.room}); }
  else if(a === 'open-task'){ openTaskModal(id); }
  else if(a === 'view-task'){ openTaskView(id); }
  else if(a === 'voice-talk'){ if(typeof voiceStart === 'function') voiceStart(id); }
  else if(a === 'voice-stop'){ if(typeof voiceStop === 'function') voiceStop(); }
  else if(a === 'voice-fallback'){
    const fb = document.getElementById('voice-fallback');
    if(fb){ fb.hidden = false; const i = document.getElementById('voice-input'); if(i) i.focus(); }
  }
  else if(a === 'voice-ask'){
    const inp = document.getElementById('voice-input');
    const q = inp ? inp.value.trim() : '';
    if(!q) return;
    if(typeof voiceAsk === 'function'){ voice.personId = id; voiceAsk(q); }
  }
  else if(a === 'new-person'){ if(!canManage()) return toast(tr('memberOnly')); openPersonModal(null); }
  else if(a === 'edit-person'){ if(!canManage()) return toast(tr('memberOnly')); closeDesk(); openPersonModal(id); }
  else if(a === 'del-person'){
    if(!canManage()) return toast(tr('memberOnly'));
    const p = personById(id);
    if(!p) return;
    const open = tasksOf(id).filter(function(t){ return t.status !== 'done'; });
    if(open.length){ toast(tr('personBlocked')); return; }
    confirmModal(tr('del') + ' — ' + L(p) + '؟', function(){
      state.people = state.people.filter(function(x){ return x.id !== id; });
      state.tasks = state.tasks.filter(function(t){ return t.assigneeId !== id; });
      saveState(); render(); toast(tr('deleted'));
    });
  }
  else if(a === 'new-room'){ if(!canManage()) return toast(tr('memberOnly')); openRoomModal(null); }
  else if(a === 'edit-room'){ if(!canManage()) return toast(tr('memberOnly')); openRoomModal(id); }
  else if(a === 'del-room'){
    if(!canManage()) return toast(tr('memberOnly'));
    const r = roomById(id);
    if(!r) return;
    if(state.people.some(function(p){ return p.roomId === id; })){ toast(tr('roomBlocked')); return; }
    confirmModal(tr('del') + ' — ' + L(r) + '؟', function(){
      state.rooms = state.rooms.filter(function(x){ return x.id !== id; });
      saveState(); render(); toast(tr('deleted'));
    });
  }
  else if(a === 'set-tab'){ ui.tab = el.dataset.tab; render(); }
  else if(a === 'del-role'){
    if(!canManage()) return toast(tr('memberOnly'));
    state.roles = state.roles.filter(function(r){ return r.name !== el.dataset.name; });
    saveState(); render();
  }
  else if(a === 'reset-demo'){
    if(!canManage()) return toast(tr('memberOnly'));
    confirmModal(tr('resetConfirm'), function(){ resetToSeed(); render(); toast(tr('saved')); });
  }
  else if(a === 'clear-demo'){
    if(!canManage()) return toast(tr('memberOnly'));
    confirmModal(tr('clearConfirm'), function(){ clearDemoData(); render(); toast(tr('deleted')); });
  }
  else if(a === 'del-task'){
    if(!canManage()) return toast(tr('memberOnly'));
    confirmModal(tr('del') + '؟', function(){
      state.tasks = state.tasks.filter(function(t){ return t.id !== id; });
      saveState(); render(); closeModal(); toast(tr('deleted'));
    });
  }
});
document.addEventListener('submit', function(e){
  const f = e.target;
  if(f.id === 'task-form'){ e.preventDefault(); saveTaskForm(f); }
  else if(f.id === 'person-form'){ e.preventDefault(); savePersonForm(f); }
  else if(f.id === 'room-form'){ e.preventDefault(); saveRoomForm(f); }
  else if(f.id === 'role-form'){
    e.preventDefault();
    const input = f.querySelector('#f-role-name');
    const name = input.value.trim();
    if(!name) return;
    if(state.roles.some(function(r){ return r.name === name; })) return;
    state.roles.push({name: name, nameEn: name});
    saveState(); render(); toast(tr('saved'));
  }
});
document.addEventListener('change', function(e){
  if(e.target && e.target.id === 'member-pick'){
    ui.memberId = e.target.value;
    saveUI(); render();
  }
});
window.addEventListener('hashchange', function(){
  const v = viewFromHash();
  if(v && v !== ui.view){ ui.view = v; saveUI(); render(); }
});
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape'){
    if(document.getElementById('modal-root').innerHTML){ closeModal(); }
    else if(!document.getElementById('drawer').hidden){ closeDesk(); }
  }
});

/* ---------------- init ---------------- */
function boot(){
  const hv = viewFromHash();
  if(hv) ui.view = hv;
  if(!ui.memberId){
    const other = state.people.filter(function(p){ return !p.isOwner; })[0];
    ui.memberId = other ? other.id : null;
  }
  render();
}
(function init(){
  loadUI();
  state = loadState() || seedState();     /* something to show while the snapshot loads */
  boot();
  fetchLiveData().then(function(live){
    state = live;
    boot();
  }).catch(function(err){
    /* offline or the snapshot is missing: keep the local copy */
    console.warn('[office] live data unavailable:', err && err.message);
    if(DATA_META) DATA_META = null;
  });
})();
