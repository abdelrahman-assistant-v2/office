/* voice.js — talk to a person in the office, answers built from their real ClickUp tasks */
const voice = {
  rec: null, listening: false, personId: null, speaking: false,
  SR: window.SpeechRecognition || window.webkitSpeechRecognition || null,
  heard: '', answer: ''
};

function vTasks(p){ return tasksOf(p.id); }
function vOpen(p){ return vTasks(p).filter(function(t){ return t.status !== 'done'; }); }
function vSorted(p){
  return vTasks(p).slice().sort(function(a, b){ return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); });
}

/* everything the answer is built from: the same numbers the card shows */
function projectFacts(p){
  const all = vTasks(p);
  const open = all.filter(function(t){ return t.status !== 'done'; });
  return {
    name: p.listName || L(p),
    total: all.length,
    open: open.length,
    progress: open.filter(function(t){ return t.status === 'progress'; }).length,
    review: open.filter(function(t){ return t.status === 'review'; }).length,
    fresh: open.filter(function(t){ return t.status === 'new'; }).length,
    done: all.filter(function(t){ return t.status === 'done'; }).length,
    decide: open.filter(function(t){ return t.needsOwner; }),
    last: vSorted(p)[0] || null
  };
}

function sentence(f, lang){
  const ar = lang !== 'en';
  if(!f.total){
    return ar ? ('مفيش مهام على ' + f.name + ' في ClickUp دلوقتي.') : ('There are no tasks on ' + f.name + ' in ClickUp right now.');
  }
  const parts = [];
  if(ar){
    parts.push('المشروع ' + f.name + ' فيه ' + f.open + ' مهمة مفتوحة من ' + f.total + '.');
    if(f.progress) parts.push(f.progress + ' شغال عليها.');
    if(f.review) parts.push(f.review + ' مستنية مراجعة.');
    if(f.decide.length) parts.push(f.decide.length + ' مستنية قرارك انت.');
    if(f.last) parts.push('آخر مهمة اتحركت: ' + f.last.title + '.');
  }else{
    parts.push(f.name + ' has ' + f.open + ' open tasks out of ' + f.total + '.');
    if(f.progress) parts.push(f.progress + ' in progress.');
    if(f.review) parts.push(f.review + ' waiting for review.');
    if(f.decide.length) parts.push(f.decide.length + ' waiting on your decision.');
    if(f.last) parts.push('Last task to move: ' + f.last.title + '.');
  }
  return parts.join(' ');
}

/* the answer to a spoken question, always from the person's own ClickUp tasks */
function voiceAnswer(p, question){
  const q = String(question || '').toLowerCase();
  const f = projectFacts(p);
  const ar = ui.lang !== 'en';
  const has = function(){ for(let i = 0; i < arguments.length; i++){ if(q.indexOf(arguments[i]) > -1) return true; } return false; };

  if(has('مستني قرار', 'قرار', 'محتاج موافقة', 'decide', 'decision', 'approve')){
    if(!f.decide.length) return ar ? ('مفيش حاجة مستنية قرارك على ' + f.name + ' دلوقتي.') : ('Nothing on ' + f.name + ' is waiting on your decision.');
    const names = f.decide.slice(0, 3).map(function(t){ return t.title; }).join('، ');
    return ar
      ? (f.decide.length + ' مهام على ' + f.name + ' مستنية قرارك: ' + names + '.')
      : (f.decide.length + ' tasks on ' + f.name + ' are waiting on your decision: ' + names + '.');
  }
  if(has('آخر', 'اخر', 'جديد', 'أحدث', 'latest', 'last', 'recent')){
    if(!f.last) return ar ? ('مفيش مهام على ' + f.name + ' لسه.') : ('No tasks on ' + f.name + ' yet.');
    const when = fmtWhen(f.last.updatedAt || f.last.createdAt);
    return ar
      ? ('آخر مهمة اتحركت على ' + f.name + ' هي "' + f.last.title + '"، ' + colLabel(f.last.status) + '، اتحدّثت ' + when + '.')
      : ('The last task to move on ' + f.name + ' is "' + f.last.title + '", ' + colLabel(f.last.status) + ', updated ' + when + '.');
  }
  if(has('خلص', 'مكتمل', 'done', 'complete', 'finished')){
    return ar
      ? ('خلص على ' + f.name + ' ' + f.done + ' مهمة من ' + f.total + '، وفاضل ' + f.open + ' مفتوحة.')
      : (f.done + ' of ' + f.total + ' tasks on ' + f.name + ' are done, ' + f.open + ' still open.');
  }
  if(has('شغال', 'جاري', 'progress', 'working', 'doing')){
    const prog = f.open.filter(function(t){ return t.status === 'progress'; }).slice(0, 3).map(function(t){ return t.title; });
    if(!prog.length) return ar ? ('مفيش حاجة شغال عليها على ' + f.name + ' دلوقتي.') : ('Nothing is in progress on ' + f.name + ' right now.');
    return ar ? ('شغال على ' + f.name + ': ' + prog.join('، ') + '.') : ('In progress on ' + f.name + ': ' + prog.join(', ') + '.');
  }
  return sentence(f, ui.lang);
}

function voiceSpeak(text){
  if(!window.speechSynthesis) return false;
  try{
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = ui.lang === 'en' ? 'en-US' : 'ar-EG';
    u.rate = 0.98; u.pitch = 1;
    const voices = window.speechSynthesis.getVoices() || [];
    const ar = voices.filter(function(v){ return /^ar/i.test(v.lang); })[0];
    if(ui.lang !== 'en' && ar) u.voice = ar;
    u.onend = function(){ voice.speaking = false; voicePaint(); };
    u.onerror = function(){ voice.speaking = false; voicePaint(); };
    window.speechSynthesis.speak(u);
    return true;
  }catch(e){ return false; }
}

function voicePaint(){
  const heard = document.getElementById('voice-heard');
  const ans = document.getElementById('voice-answer');
  const btn = document.getElementById('voice-btn');
  const stop = document.getElementById('voice-stop');
  if(heard) heard.textContent = voice.heard ? (tr('voiceYouSaid') + ': ' + voice.heard) : '';
  if(ans) ans.textContent = voice.answer || '';
  if(btn) btn.textContent = voice.listening ? tr('voiceListening') : tr('voiceTalk');
  if(btn) btn.classList.toggle('is-live', voice.listening);
  if(stop) stop.hidden = !(voice.listening || voice.speaking);
}

function voiceAsk(question){
  const p = personById(voice.personId);
  if(!p) return;
  voice.heard = question;
  voice.answer = voiceAnswer(p, question);
  voicePaint();
  voice.speaking = voiceSpeak(voice.answer);
  setTimeout(voicePaint, 50);
}

function voiceStop(){
  try{ if(voice.rec && voice.listening) voice.rec.stop(); }catch(e){}
  voice.listening = false;
  try{ if(window.speechSynthesis) window.speechSynthesis.cancel(); }catch(e){}
  voice.speaking = false;
  voicePaint();
}

function voiceStart(id){
  voice.personId = id;
  const p = personById(id);
  if(!p) return;
  if(!voice.SR){ toast(tr('voiceNoSupport')); return; }
  if(voice.listening){ voiceStop(); return; }
  try{
    const rec = new voice.SR();
    voice.rec = rec;
    rec.lang = ui.lang === 'en' ? 'en-US' : 'ar-EG';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onstart = function(){ voice.listening = true; voicePaint(); };
    rec.onerror = function(e){
      voice.listening = false;
      voicePaint();
      toast(tr('voiceError') + (e && e.error ? ' (' + e.error + ')' : ''));
      const fb = document.getElementById('voice-fallback');
      if(fb) fb.hidden = false;
    };
    rec.onend = function(){ voice.listening = false; voicePaint(); };
    rec.onresult = function(ev){
      let text = '';
      for(let i = ev.resultIndex; i < ev.results.length; i++) text += ev.results[i][0].transcript;
      text = text.trim();
      if(!text) return;
      voice.heard = text;
      voicePaint();
      if(ev.results[ev.results.length - 1].isFinal){
        voiceAsk(text);
      }
    };
    rec.start();
    voice.listening = true;
    voicePaint();
  }catch(e){
    voice.listening = false;
    voicePaint();
    toast(tr('voiceError'));
  }
}

function voiceSection(p){
  const supported = !!voice.SR;
  return '<div class="kv voice" data-voice-for="' + esc(p.id) + '">' +
    '<span class="sect-label">' + esc(tr('voiceTitle')) + '</span>' +
    '<p class="tiny muted" style="margin:0 0 8px">' + esc(tr('voiceHint')) + '</p>' +
    '<div class="voice-row">' +
      (supported
        ? '<button type="button" class="btn btn-primary btn-sm voice-btn" id="voice-btn" data-action="voice-talk" data-id="' + esc(p.id) + '">' + ic('mic','ic-sm') + esc(tr('voiceTalk')) + '</button>' +
          '<button type="button" class="btn btn-sm" id="voice-stop" data-action="voice-stop" hidden>' + esc(tr('voiceClose')) + '</button>' +
          '<button type="button" class="link-btn" data-action="voice-fallback">' + esc(tr('voiceTypeLink')) + '</button>'
        : '') +
    '</div>' +
    '<div class="voice-heard" id="voice-heard"></div>' +
    '<div class="voice-answer" id="voice-answer"></div>' +
    '<div class="voice-fallback" id="voice-fallback"' + (supported ? ' hidden' : '') + '>' +
      (supported ? '' : '<p class="tiny muted" style="margin:0 0 6px">' + esc(tr('voiceNoSupport')) + '</p>') +
      '<div class="voice-ask"><input class="input" id="voice-input" placeholder="' + esc(tr('voicePlaceholder')) + '">' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="voice-ask" data-id="' + esc(p.id) + '">' + esc(tr('voiceSend')) + '</button></div>' +
    '</div>' +
  '</div>';
}
