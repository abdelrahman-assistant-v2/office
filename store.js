/* store.js — state, storage, helpers */
const STORE_KEY = 'office2d.state.v1';
const UI_KEY = 'office2d.ui.v1';

let state = null;
let DATA_META = null;   /* where the live data came from (ClickUp sync) */
let ui = {lang:'ar', mode:'owner', memberId:null, view:'office', tab:'people'};

function loadUI(){
  try{
    const raw = localStorage.getItem(UI_KEY);
    if(raw){
      const p = JSON.parse(raw);
      if(p && typeof p === 'object'){
        ui.lang = (p.lang === 'en') ? 'en' : 'ar';
        ui.mode = (p.mode === 'member') ? 'member' : 'owner';
        ui.memberId = p.memberId || null;
        ui.view = ['office','board','today','settings'].indexOf(p.view) > -1 ? p.view : 'office';
      }
    }
  }catch(e){ /* ignore corrupt prefs */ }
}
function saveUI(){
  try{ localStorage.setItem(UI_KEY, JSON.stringify({lang:ui.lang, mode:ui.mode, memberId:ui.memberId, view:ui.view})); }catch(e){}
}
function loadState(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return null;
    const p = JSON.parse(raw);
    if(!p || !Array.isArray(p.rooms) || !Array.isArray(p.people) || !Array.isArray(p.tasks)) return null;
    if(!Array.isArray(p.roles)) p.roles = seedState().roles;
    return p;
  }catch(e){ return null; }
}
function saveState(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch(e){ toast(ui.lang === 'ar' ? 'مش قادر أحفظ في المتصفح.' : 'Could not save in this browser.'); }
}
/* build the app state from the ClickUp snapshot the page ships with */
function stateFromData(d){
  DATA_META = {syncedAt: d.syncedAt || null, source: d.source || null};
  return {
    version: 2, isDemo: false,
    officeName: d.officeName || 'المكتب', officeNameEn: d.officeNameEn || 'Office',
    rooms: d.rooms || [], roles: d.roles || [], people: d.people || [], tasks: d.tasks || [],
    createdAt: d.syncedAt || new Date().toISOString()
  };
}
function fetchLiveData(){
  return fetch('data.json?v=' + Math.floor(Date.now() / 3600000), {cache:'no-store'})
    .then(function(r){ if(!r.ok) throw new Error('data.json ' + r.status); return r.json(); })
    .then(function(d){
      if(!d || !Array.isArray(d.people) || !Array.isArray(d.tasks)) throw new Error('bad data.json');
      return stateFromData(d);
    });
}
function resetToSeed(){ state = seedState(); saveState(); }
function clearDemoData(){
  state.people = state.people.filter(function(p){ return p.id === 'p-duda'; });
  state.tasks = [];
  saveState();
}

/* ---------- lookups ---------- */
function personById(id){ return state.people.filter(function(p){ return p.id === id; })[0] || null; }
function roomById(id){ return state.rooms.filter(function(r){ return r.id === id; })[0] || null; }
function tasksOf(personId){
  return state.tasks.filter(function(t){ return t.assigneeId === personId; });
}
function openTasksOf(personId){
  return tasksOf(personId).filter(function(t){ return t.status !== 'done'; })
    .sort(function(a,b){ return (a.due||'9999').localeCompare(b.due||'9999'); });
}
function currentTaskOf(personId){ return openTasksOf(personId)[0] || null; }
function ownerPerson(){
  return state.people.filter(function(p){ return p.isOwner; })[0] || personById('p-duda') || state.people[0] || null;
}
function actorId(){
  if(ui.mode === 'member' && ui.memberId) return ui.memberId;
  const o = ownerPerson();
  return o ? o.id : null;
}
function canManage(){ return ui.mode === 'owner'; }

/* ---------- dates ---------- */
function todayStr(){
  const x = new Date();
  return new Date(x.getTime() - x.getTimezoneOffset()*60000).toISOString().slice(0,10);
}
function isLate(t){ return t.status !== 'done' && t.due && t.due < todayStr(); }
function isToday(t){ return t.status !== 'done' && t.due === todayStr(); }
function fmtDate(iso){
  if(!iso) return '—';
  const parts = String(iso).slice(0,10).split('-');
  if(parts.length !== 3) return iso;
  const dt = new Date(+parts[0], +parts[1]-1, +parts[2]);
  try{
    return new Intl.DateTimeFormat(ui.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {day:'numeric', month:'short'}).format(dt);
  }catch(e){ return iso; }
}
function fmtWhen(iso){
  if(!iso) return '—';
  const dt = new Date(iso);
  if(isNaN(dt.getTime())) return '—';
  const diff = Date.now() - dt.getTime();
  const mins = Math.round(diff/60000);
  if(mins < 60) return ui.lang === 'ar' ? ('من ' + Math.max(mins,1) + ' دقيقة') : (Math.max(mins,1) + ' min ago');
  const hrs = Math.round(mins/60);
  if(hrs < 24) return ui.lang === 'ar' ? ('من ' + hrs + ' ساعة') : (hrs + 'h ago');
  const days = Math.round(hrs/24);
  if(days < 8) return ui.lang === 'ar' ? ('من ' + days + ' يوم') : (days + 'd ago');
  return fmtDate(iso.slice(0,10));
}

/* ---------- labels ---------- */
function statusLabel(s){
  return {available:tr('statusAvailable'), busy:tr('statusBusy'), waiting:tr('statusWaiting')}[s] || s;
}
function colLabel(s){
  return {new:tr('colNew'), progress:tr('colProgress'), review:tr('colReview'), done:tr('colDone')}[s] || s;
}
const COL_KEYS = ['new','progress','review','done'];
const COL_COLORS = {new:'#8a8f98', progress:'#3b6ea5', review:'#b9761f', done:'#2b8a63'};
const STATUS_KEYS = ['available','busy','waiting'];

/* ---------- small utils ---------- */
function esc(v){
  return String(v == null ? '' : v)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function initials(name){
  const parts = String(name||'').trim().split(/\s+/).filter(Boolean);
  if(!parts.length) return '؟';
  if(/[\u0600-\u06FF]/.test(name)) return parts[0].slice(0,2);
  if(parts.length === 1) return parts[0].slice(0,2).toUpperCase();
  return ((parts[0][0] || '') + (parts[1][0] || '')).toUpperCase();
}
function colorFor(id){
  const palette = ['#2f5d50','#3b6ea5','#b06a3c','#6355b8','#2f7a5f','#8a5a12','#9d3a35','#3f6b7a','#7a4f8a','#4a6b3f'];
  let h = 0;
  String(id||'').split('').forEach(function(c){ h = (h*31 + c.charCodeAt(0)) % 9973; });
  return palette[h % palette.length];
}
let toastTimer = null;
function toast(msg){
  const el = document.getElementById('toast');
  if(!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ el.hidden = true; }, 2600);
}
function uid(prefix){
  return (prefix||'x') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
}
