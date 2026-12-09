/* settings.js — settings views */
function renderSettings(){
  if(!canManage()){
    return pageHead(tr('settingsTitle'), tr('settingsSub'), '') +
      '<div class="card" style="text-align:center;padding:34px">' + ic('lock','ic-lg') +
      '<p style="margin-top:10px">' + esc(tr('memberOnly')) + '</p></div>';
  }
  const tab = ui.tab || 'people';
  const tabs = [['people',tr('tabPeople')],['rooms',tr('tabRooms')],['roles',tr('tabRoles')],['data',tr('tabData')]]
    .map(function(p){
      return '<button data-action="set-tab" data-tab="' + p[0] + '" class="' + (tab === p[0] ? 'is-on' : '') + '">' + esc(p[1]) + '</button>';
    }).join('');
  let body = '';
  if(tab === 'people') body = settingsPeople();
  else if(tab === 'rooms') body = settingsRooms();
  else if(tab === 'roles') body = settingsRoles();
  else body = settingsData();
  return pageHead(tr('settingsTitle'), tr('settingsSub'), '') +
    '<div class="tabs">' + tabs + '</div>' + body;
}
function settingsPeople(){
  const rows = state.people.map(function(p){
    const room = roomById(p.roomId);
    return '<tr><td><div class="who"><span class="avatar" style="background:' + colorFor(p.id) + '">' + esc(initials(L(p))) + '</span>' +
      '<div><div style="font-weight:600">' + esc(L(p)) + '</div><div class="tiny muted">' + esc(L(p,'role')) + '</div></div></div></td>' +
      '<td>' + (room ? '<span class="room-pill"><i style="background:' + room.color + '"></i>' + esc(L(room)) + '</span>' : '—') + '</td>' +
      '<td><span class="st st--' + p.status + '"><i class="dot"></i>' + esc(statusLabel(p.status)) + '</span></td>' +
      '<td>' + tasksOf(p.id).filter(function(t){ return t.status !== 'done'; }).length + '</td>' +
      '<td><div class="row-actions">' +
        '<button class="icon-btn" data-action="edit-person" data-id="' + p.id + '" aria-label="' + esc(tr('edit')) + '">' + ic('pencil','ic-sm') + '</button>' +
        '<button class="icon-btn" data-action="del-person" data-id="' + p.id + '" aria-label="' + esc(tr('del')) + '">' + ic('trash','ic-sm') + '</button>' +
      '</div></td></tr>';
  }).join('');
  return '<div class="card"><div class="card-head"><h3>' + esc(tr('tabPeople')) + '</h3>' +
    '<button class="btn btn-primary btn-sm" data-action="new-person">' + ic('plus','ic-sm') + esc(tr('addPerson')) + '</button></div>' +
    (state.people.length
      ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + esc(tr('fName')) + '</th><th>' + esc(tr('fRoom')) + '</th><th>' + esc(tr('status')) + '</th><th>' + esc(tr('kpiOpen')) + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
      : '<div class="empty">' + ic('users','ic-lg') + '<div>' + esc(tr('todayNone')) + '</div><button class="btn btn-sm" data-action="new-person">' + ic('plus','ic-sm') + esc(tr('addPerson')) + '</button></div>') +
    '</div>';
}
function settingsRooms(){
  const cards = state.rooms.map(function(r){
    const n = state.people.filter(function(p){ return p.roomId === r.id; }).length;
    return '<tr><td><span class="room-pill"><i style="background:' + r.color + ';width:12px;height:12px"></i>' +
      '<span style="font-weight:600">' + esc(L(r)) + '</span></span></td>' +
      '<td>' + n + '</td><td class="tiny muted">' + esc(r.nameEn || '—') + '</td>' +
      '<td><div class="row-actions">' +
      '<button class="icon-btn" data-action="edit-room" data-id="' + r.id + '" aria-label="' + esc(tr('edit')) + '">' + ic('pencil','ic-sm') + '</button>' +
      '<button class="icon-btn" data-action="del-room" data-id="' + r.id + '" aria-label="' + esc(tr('del')) + '">' + ic('trash','ic-sm') + '</button>' +
      '</div></td></tr>';
  }).join('');
  return '<div class="card"><div class="card-head"><h3>' + esc(tr('tabRooms')) + '</h3>' +
    '<button class="btn btn-primary btn-sm" data-action="new-room">' + ic('plus','ic-sm') + esc(tr('addRoom')) + '</button></div>' +
    '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + esc(tr('fRoomName')) + '</th><th>' + esc(tr('peopleCount',{n:''}).replace('{n}','')) + '</th><th>EN</th><th></th></tr></thead><tbody>' + cards + '</tbody></table></div></div>';
}
function settingsRoles(){
  const chips = state.roles.map(function(r){
    return '<span class="tag">' + esc(L(r)) + '<button data-action="del-role" data-name="' + esc(r.name) + '" aria-label="' + esc(tr('del')) + '">' + ic('x','ic-sm') + '</button></span>';
  }).join('');
  return '<div class="card"><div class="card-head"><h3>' + esc(tr('tabRoles')) + '</h3></div>' +
    '<p class="tiny muted" style="margin-bottom:12px">' + esc(tr('rolesHint')) + '</p>' +
    '<div class="tag-list">' + chips + '</div>' +
    '<form id="role-form" style="display:flex;gap:8px;margin-top:16px;max-width:420px">' +
      '<input class="input" id="f-role-name" placeholder="' + esc(tr('roleAdd')) + '" required>' +
      '<button class="btn btn-primary" type="submit">' + ic('plus','ic-sm') + esc(tr('add')) + '</button>' +
    '</form></div>';
}
function settingsData(){
  return '<div class="card"><div class="card-head"><h3>' + esc(tr('demoTitle')) + '</h3>' +
    '<span class="chip">' + (state.isDemo ? esc(tr('demo')) : '') + '</span></div>' +
    '<p class="tiny muted" style="max-width:640px">' + esc(tr('demoHint')) + '</p>' +
    '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">' +
      '<button class="btn" data-action="reset-demo">' + ic('refresh','ic-sm') + esc(tr('resetDemo')) + '</button>' +
      '<button class="btn btn-danger" data-action="clear-demo">' + ic('trash','ic-sm') + esc(tr('clearDemo')) + '</button>' +
    '</div></div>';
}
