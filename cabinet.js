const cab$=(s,p=document)=>p.querySelector(s);const cab$$=(s,p=document)=>[...p.querySelectorAll(s)];
function getResult(){try{return JSON.parse(localStorage.getItem('glowupLastResult')||'null')}catch(e){return null}}
function getState(){try{return JSON.parse(localStorage.getItem('glowupCabinetState')||'{}')}catch(e){return {}}}
function setState(v){localStorage.setItem('glowupCabinetState',JSON.stringify(v))}
function getHistory(){try{return JSON.parse(localStorage.getItem('glowupHistory')||'[]')}catch(e){return []}}
function setHistory(v){localStorage.setItem('glowupHistory',JSON.stringify(v))}
function grade(v){return v>=82?'Сильный':v>=68?'Хороший':v>=52?'Средний':'Приоритет'}
function makeInsights(r){
 const m=r?.metrics||{};const pairs=[['Свет',m.exposure],['Резкость',m.sharpness],['Баланс кадра',m.balance],['Контраст',m.contrast]].filter(x=>Number.isFinite(x[1])).sort((a,b)=>b[1]-a[1]);
 const best=pairs.slice(0,2), weak=[...pairs].reverse().slice(0,2);
 const strengths=best.length?best.map(([n,v])=>`${n}: ${v}/100 — ${grade(v).toLowerCase()} показатель этой фотографии.`):['Разбор появится после загрузки фотографии.'];
 const growth=weak.length?weak.map(([n,v])=>`${n}: ${v}/100 — именно здесь можно получить самый быстрый визуальный эффект.`):['Зона роста появится после анализа.'];
 return {strengths,growth};
}
function todayFromResult(r){
 const m=r?.metrics||{};const list=[['Свет',m.exposure],['Резкость',m.sharpness],['Баланс кадра',m.balance],['Контраст',m.contrast]].filter(x=>Number.isFinite(x[1])).sort((a,b)=>a[1]-b[1]);
 const weakest=list[0]?.[0];
 const map={
  'Свет':['Переснять фото при дневном свете','Встань лицом к окну, выключи жёсткий верхний свет и сделай кадр без пересвета.'],
  'Резкость':['Сделать чёткое контрольное фото','Протри камеру, зафиксируй телефон и дождись фокусировки по лицу перед снимком.'],
  'Баланс кадра':['Собрать более уверенную композицию','Поставь камеру на уровень глаз, оставь немного воздуха над головой и убери лишние детали по краям.'],
  'Контраст':['Отделить образ от фона','Выбери нейтральный фон и одежду, которая не сливается с ним по тону.']
 };
 return map[weakest]||['Подготовить контрольное фото','Сделай фотографию в дневном свете, на уровне глаз и с нейтральным фоном.'];
}
function updateProgress(){
 const state=getState();const daily=cab$$('[data-daily]'),weeks=cab$$('[data-week]');
 daily.forEach(i=>{i.checked=!!state[i.dataset.daily]});weeks.forEach(i=>{i.checked=!!state[i.dataset.week]});
 const dailyDone=daily.filter(i=>i.checked).length;const weekDone=weeks.filter(i=>i.checked).length;
 cab$('#todayProgress').textContent=`${Math.round(dailyDone/daily.length*100)}%`;
 const total=Math.round(((dailyDone+weekDone*4)/(daily.length+weeks.length*4))*100);
 cab$('#overallProgress').textContent=`${total}%`;cab$('#progressRing').style.setProperty('--progress',`${total*3.6}deg`);
}
function bindChecks(){cab$$('[data-daily],[data-week]').forEach(i=>i.addEventListener('change',()=>{const s=getState();s[i.dataset.daily||i.dataset.week]=i.checked;setState(s);updateProgress()}))}
function saveToHistory(r){if(!r)return;let h=getHistory();const stamp=r.analysedAt||new Date().toISOString();if(!h.some(x=>x.analysedAt===stamp)){h.unshift({...r,analysedAt:stamp});h=h.slice(0,6);setHistory(h)}}
function renderHistory(){const list=cab$('#historyList');const h=getHistory();if(!h.length){list.innerHTML='<div class="history-empty">Пока нет сохранённых результатов.</div>';return}list.innerHTML=h.map((x,i)=>`<article><div><span>${new Date(x.analysedAt).toLocaleDateString('ru-RU')}</span><b>${Number(x.score).toFixed(1)} / 10</b></div><div><span>Уровень</span><b>${x.tier||'—'}</b></div><div><span>Цель</span><b>${x.goal||'Полный план'}</b></div></article>`).join('')}
function init(){
 const r=getResult();if(r){
  cab$('#cabScore').textContent=Number(r.score).toFixed(1);cab$('#cabTier').textContent=r.tier||'—';cab$('#cabReview').textContent=r.review||'';cab$('#cabHeadline').textContent=Number(r.score)>=8?'Сильная основа: закрепляем подачу':Number(r.score)>=6?'Хорошая база: усиливаем ключевые детали':'Сначала улучшаем условия и собираем образ';cab$('#cabAnalyseLink').textContent='Повторить анализ';
  const m=r.metrics||{};const lp=r.lifePlan||{};if(cab$('#cabLifeSummary')){cab$('#cabLifeSummary').textContent=lp.summary||'План появится после нового анализа.';cab$('#cabStop').textContent=lp.stop||'';cab$('#cabStart').textContent=lp.start||'';cab$('#cabFocus').textContent=lp.focus||'';cab$('#cabCheck').textContent=lp.check||'';}cab$('#cabLight').textContent=Number.isFinite(m.exposure)?`${m.exposure}/100`:'—';cab$('#cabSharp').textContent=Number.isFinite(m.sharpness)?`${m.sharpness}/100`:'—';cab$('#cabBalance').textContent=Number.isFinite(m.balance)?`${m.balance}/100`:'—';cab$('#cabContrast').textContent=Number.isFinite(m.contrast)?`${m.contrast}/100`:'—';
  const ins=makeInsights(r);cab$('#strengthList').innerHTML=ins.strengths.map(x=>`<li>${x}</li>`).join('');cab$('#growthList').innerHTML=ins.growth.map(x=>`<li>${x}</li>`).join('');
  const t=todayFromResult(r);cab$('#todayTitle').textContent=t[0];cab$('#todayDescription').textContent=t[1];saveToHistory(r);
  const savedPhoto=localStorage.getItem('glowupPhotoData');if(savedPhoto)cab$('#cabPhoto').src=savedPhoto;
 }
 bindChecks();updateProgress();renderHistory();cab$('#clearHistory')?.addEventListener('click',()=>{setHistory([]);renderHistory()});cab$('#cabLogout')?.addEventListener('click',()=>window.location.href='index.html');
}
document.addEventListener('DOMContentLoaded',init);
