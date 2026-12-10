/* views.js — office, board, today */
function kpiStrip(){
  const busy = state.people.filter(function(p){ return p.status === 'busy'; }).length;
  const open = state.tasks.filter(function(t){ return t.status !== 'done'; }).length;
  const late = state.tasks.filter(isLate).length;
  const dec = state.tasks.filter(function(t){ return t.needsOwner && t.status !== 'done'; }).length;
  return '<div class="kpis">' +
    kpi('users','brand', busy, tr('kpiBusy')) +
    kpi('board','ok', open, tr('kpiOpen')) +
    kpi('alert','wait', late, tr('kpiLate')) +
    kpi('flag','busy', dec, tr('kpiDecision')) +
  '</div>';
}
function kpi(icon, tone, val, label){
  return '<div class="kpi kpi--' + tone + '"><span class="kpi-ico">' + ic(icon) + '</span>' +
    '<div><div class="kpi-val">' + val + '</div><div class="kpi-lbl">' + esc(label) + '</div></div></div>';
}
function pageHead(title, sub, actions){
  return '<div class="page-head"><div><h1 class="page-title">' + esc(title) + '</h1>' +
    '<p class="page-sub">' + esc(sub) + '</p></div>' +
    (actions ? '<div class="page-head-actions">' + actions + '</div>' : '') + '</div>';
}
function newTaskBtn(){
  if(!state.isDemo) return '';   /* live ClickUp tasks are created in ClickUp, not here */
  return '<button class="btn btn-primary" data-action="new-task">' + ic('plus','ic-sm') + esc(tr('newTask')) + '</button>';
}

/* ---------------- office ---------------- */
function deskCard(p){
  const task = currentTaskOf(p.id);
  const locked = (ui.mode === 'member' && p.id !== ui.memberId);
  const st = locked
    ? '<span class="st muted">' + ic('lock','ic-sm') + ' —</span>'
    : '<span class="st st--' + p.status + '"><i class="dot"></i>' + esc(statusLabel(p.status)) + '</span>';
  const taskHtml = locked
    ? '<div class="desk-task desk-task--empty">' + esc(tr('drawerLimited')) + '</div>'
    : (task
        ? '<div class="desk-task' + (isLate(task) ? ' desk-task--late' : '') + '">' + esc(L(task,'title')) + '</div>'
        : '<div class="desk-task desk-task--empty">' + esc(tr('deskNoTask')) + '</div>');
  return '<button class="desk' + (locked ? ' desk-locked' : '') + '" data-action="open-desk" data-id="' + p.id + '" ' +
    'aria-label="' + esc(L(p) + ' — ' + (locked ? tr('drawerLimited') : statusLabel(p.status))) + '">' +
    '<div class="desk-top"><span class="avatar" style="background:' + colorFor(p.id) + '">' + esc(initials(L(p))) + '</span>' +
    '<div style="min-width:0"><div class="desk-name">' + esc(L(p)) + '</div><div class="desk-role">' + esc(L(p,'role')) + '</div></div></div>' +
    st + taskHtml + '</button>';
}
function roomChips(people){
  return STATUS_KEYS.map(function(k){
    const n = people.filter(function(p){ return p.status === k; }).length;
    if(!n) return '';
    return '<span class="chip chip--' + (k === 'available' ? 'ok' : k === 'busy' ? 'busy' : 'wait') + '"><i class="dot"></i>' + n + ' ' + esc(statusLabel(k)) + '</span>';
  }).join('');
}
function roomDesksLabel(n){
  if(ui.lang === 'en') return n === 1 ? '1 desk' : n + ' desks';
  return tr('roomDesks',{n:n});
}
function roomCard(room){
  const people = state.people.filter(function(p){ return p.roomId === room.id; });
  const head = '<div class="room-head">' +
    '<span class="room-ico" style="background:' + room.color + '">' + ic(room.icon || 'office','ic-sm') + '</span>' +
    '<div><div class="room-title">' + esc(L(room)) + '</div><div class="room-meta">' + esc(roomDesksLabel(people.length)) + '</div></div>' +
    '<div class="room-chips">' + roomChips(people) + '</div></div>';
  let body = people.length
    ? '<div class="desks">' + people.map(deskCard).join('') + '</div>'
    : '<div class="empty">' + ic('users','ic-lg') + '<div>' + esc(tr('roomEmpty')) + '</div></div>';
  let extra = '';
  if(room.kind === 'reception'){
    const dec = state.tasks.filter(function(t){ return t.needsOwner && t.status !== 'done'; });
    const late = state.tasks.filter(isLate);
    const items = dec.concat(late.filter(function(t){ return !t.needsOwner; })).slice(0,4);
    body = '<div class="reception-grid">' +
      (people.length ? '<div class="desks">' + people.map(deskCard).join('') + '</div>'
        : '<div class="empty">' + ic('users','ic-lg') + '<div>' + esc(tr('roomEmpty')) + '</div></div>') +
      '<div class="reception-note">' + ic('inbox','ic-lg') + '<div>' + esc(tr('receptionNote')) + '</div></div>' +
      '<div class="inbox-list">' + (items.length ? items.map(function(t){
        const p = personById(t.assigneeId);
        return '<button class="inbox-item" data-action="open-task" data-id="' + t.id + '">' +
          ic(t.needsOwner ? 'flag' : 'alert','ic-sm') +
          '<span class="grow">' + esc(L(t,'title')) + '</span>' +
          '<span class="tiny muted">' + esc(p ? L(p) : '—') + '</span></button>';
      }).join('') : '<div class="empty">' + ic('checkCircle','ic-lg') + '<div>' + esc(tr('todayNone')) + '</div></div>') +
      '</div>';
  }
  return '<section class="room' + (room.kind === 'reception' ? ' room--reception' : '') + '">' + head + body + extra + '</section>';
}
function renderOffice(){
  const reception = state.rooms.filter(function(r){ return r.kind === 'reception'; });
  const others = state.rooms.filter(function(r){ return r.kind !== 'reception'; });
  return pageHead(tr('officeTitle'), tr('officeSub'), newTaskBtn()) +
    kpiStrip() +
    '<div class="plan">' + reception.map(roomCard).join('') + others.map(roomCard).join('') + '</div>' +
    '<p class="tiny muted" style="margin-top:14px">' + esc(tr('footer')) + '</p>';
}

/* ---------------- board ---------------- */
function taskCard(t){
  const p = personById(t.assigneeId);
  const room = roomById(t.roomId);
  const late = isLate(t), today = isToday(t);
  return '<div class="tcard" data-action="open-task" data-id="' + t.id + '" draggable="true" role="button" tabindex="0" ' +
    'aria-label="' + esc(L(t,'title')) + '">' +
    '<div class="tcard-top">' +
      '<span class="proj" style="color:' + (room ? room.color : '#555') + '">' + esc(room ? L(room) : '—') + '</span>' +
      (t.needsOwner ? '<span class="flag-owner">' + ic('flag','ic-sm') + esc(tr('kpiDecision')) + '</span>' : '') +
    '</div>' +
    '<div class="tcard-title">' + esc(L(t,'title')) + '</div>' +
    '<div class="tcard-foot">' +
      (p ? '<span class="avatar" style="background:' + colorFor(p.id) + '" title="' + esc(L(p)) + '">' + esc(initials(L(p))) + '</span>' : '') +
      (t.due
        ? '<span class="due' + (late ? ' due--late' : today ? ' due--today' : '') + '">' + ic('calendar','ic-sm') + esc(fmtDate(t.due)) + '</span>'
        : '<span class="due">' + ic('clock','ic-sm') + esc(fmtWhen(t.updatedAt || t.createdAt)) + '</span>') +
    '</div></div>';
}
function renderBoard(){
  const tasks = (ui.mode === 'member' && ui.memberId)
    ? state.tasks.filter(function(t){ return t.assigneeId === ui.memberId; })
    : state.tasks;
  const cols = COL_KEYS.map(function(key){
    const list = tasks.filter(function(t){ return t.status === key; })
      .sort(function(a,b){ return (a.due||'9999').localeCompare(b.due||'9999'); });
    return '<section class="col" data-col="' + key + '">' +
      '<div class="col-head"><i class="bar" style="background:' + COL_COLORS[key] + '"></i>' +
      '<span class="col-title">' + esc(colLabel(key)) + '</span>' +
      '<span class="col-count">' + list.length + '</span></div>' +
      (list.length ? list.map(taskCard).join('')
        : '<div class="empty">' + ic('board','ic-lg') + '<div>' + esc(tr('taskEmptyCol')) + '</div>' +
          '<button class="btn btn-sm" data-action="new-task" data-status="' + key + '">' + ic('plus','ic-sm') + esc(tr('addFirst')) + '</button></div>') +
      '</section>';
  }).join('');
  return pageHead(tr('boardTitle'), tr('boardSub'), newTaskBtn()) + '<div class="board">' + cols + '</div>';
}

/* ---------------- today ---------------- */
function rowTask(t, extra){
  const p = personById(t.assigneeId);
  return '<button class="row-item" data-action="open-task" data-id="' + t.id + '">' +
    ic(t.status === 'review' ? 'clock' : 'flag','ic-sm') +
    '<span class="grow"><span class="t">' + esc(L(t,'title')) + '</span>' +
    '<span class="s">' + esc(p ? L(p) : '—') + ' · ' + esc(colLabel(t.status)) + (extra ? ' · ' + esc(extra) : '') + '</span></span>' +
    '<span class="tiny muted">' + esc(fmtDate(t.due)) + '</span></button>';
}
function panel(icon, tone, title, list, emptyText){
  return '<section class="panel"><div class="panel-head">' + ic(icon) +
    '<span class="k">' + esc(title) + '</span><span class="n">' + list.length + '</span></div>' +
    (list.length ? list.join('') : '<div class="empty">' + ic('checkCircle','ic-lg') + '<div>' + esc(emptyText) + '</div></div>') +
    '</section>';
}
function renderToday(){
  const late = state.tasks.filter(isLate).sort(function(a,b){ return (a.due||'').localeCompare(b.due||''); }).map(function(t){ return rowTask(t, fmtDate(t.due)); });
  const due = state.tasks.filter(isToday).map(function(t){ return rowTask(t); });
  const dec = state.tasks.filter(function(t){ return t.needsOwner && t.status !== 'done'; }).map(function(t){ return rowTask(t, colLabel(t.status)); });
  const waiting = state.people.filter(function(p){ return p.status === 'waiting'; });
  const peoplePanel = '<section class="panel"><div class="panel-head">' + ic('users') +
    '<span class="k">' + esc(tr('todayPeople')) + '</span><span class="n">' + waiting.length + '</span></div>' +
    (waiting.length ? waiting.map(function(p){
      const t = currentTaskOf(p.id);
      return '<button class="row-item" data-action="open-desk" data-id="' + p.id + '">' +
        '<span class="avatar" style="background:' + colorFor(p.id) + '">' + esc(initials(L(p))) + '</span>' +
        '<span class="grow"><span class="t">' + esc(L(p)) + '</span><span class="s">' + esc(t ? L(t,'title') : tr('deskNoTask')) + '</span></span></button>';
    }).join('') : '<div class="empty">' + ic('checkCircle','ic-lg') + '<div>' + esc(tr('todayNone')) + '</div></div>') +
    '</section>';
  return pageHead(tr('todayTitle'), tr('todaySub'), newTaskBtn()) + kpiStrip() +
    '<div class="today-grid">' +
      panel('alert','wait', tr('todayLate'), late, tr('todayNone')) +
      panel('clock','busy', tr('todayDue'), due, tr('todayNone')) +
      panel('flag','wait', tr('todayDecision'), dec, tr('todayNone')) +
    '</div>' +
    '<div style="margin-top:14px">' + peoplePanel + '</div>';
}
