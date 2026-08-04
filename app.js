const $=(s,p=document)=>p.querySelector(s);const $$=(s,p=document)=>[...p.querySelectorAll(s)];
const tiers=[
 {min:0,max:2.9,name:'Sub-3',desc:'Нижняя часть развлекательной шкалы'},
 {min:3,max:3.9,name:'Sub-5',desc:'Ниже средней зоны шкалы'},
 {min:4,max:4.9,name:'LTN',desc:'Low Tier Normie'},
 {min:5,max:5.9,name:'MTN',desc:'Mid Tier Normie'},
 {min:6,max:6.9,name:'HTN',desc:'High Tier Normie'},
 {min:7,max:7.7,name:'Chadlite',desc:'Выраженно выше средней зоны'},
 {min:7.8,max:9.7,name:'Chad',desc:'Высокая зона шкалы'},
 {min:9.8,max:10,name:'True Adam',desc:'Верхняя символическая точка шкалы'}
];
function tierFor(score){return tiers.find(t=>score>=t.min&&score<=t.max)||tiers[0]}
function renderTable(score){const body=$('#tierBody');body.innerHTML='';tiers.forEach(t=>{const tr=document.createElement('tr');if(score>=t.min&&score<=t.max)tr.className='active';tr.innerHTML=`<td>${t.min.toFixed(1)}–${t.max.toFixed(1)}</td><td>${t.name}</td><td>${t.desc}</td>`;body.appendChild(tr)})}
function clamp(v,min,max){return Math.max(min,Math.min(max,v))}
function metricLabel(v){return v>=82?'Отлично':v>=68?'Хорошо':v>=52?'Средне':'Нужно улучшить'}
function readImage(file){return new Promise((resolve,reject)=>{const img=new Image();const url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Не удалось прочитать изображение'))};img.src=url})}
function analyzePixels(img){
 const maxSide=420,scale=Math.min(1,maxSide/Math.max(img.naturalWidth,img.naturalHeight));
 const w=Math.max(48,Math.round(img.naturalWidth*scale)),h=Math.max(48,Math.round(img.naturalHeight*scale));
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);
 const data=ctx.getImageData(0,0,w,h).data;const gray=new Float32Array(w*h);let sum=0,sumSq=0,satSum=0,rSum=0,gSum=0,bSum=0;
 for(let i=0,p=0;i<data.length;i+=4,p++){const r=data[i],g=data[i+1],b=data[i+2];const lum=.2126*r+.7152*g+.0722*b;gray[p]=lum;sum+=lum;sumSq+=lum*lum;rSum+=r;gSum+=g;bSum+=b;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);satSum+=mx===0?0:(mx-mn)/mx}
 const n=w*h,mean=sum/n,std=Math.sqrt(Math.max(0,sumSq/n-mean*mean));
 let edge=0,centerEdge=0,centerCount=0,leftSum=0,rightSum=0,symCount=0;
 const x1=Math.floor(w*.22),x2=Math.floor(w*.78),y1=Math.floor(h*.16),y2=Math.floor(h*.84);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;const lap=Math.abs(4*gray[i]-gray[i-1]-gray[i+1]-gray[i-w]-gray[i+w]);edge+=lap;if(x>=x1&&x<=x2&&y>=y1&&y<=y2){centerEdge+=lap;centerCount++}}
 for(let y=0;y<h;y++)for(let x=0;x<Math.floor(w/2);x++){const a=gray[y*w+x],b=gray[y*w+(w-1-x)];leftSum+=Math.abs(a-b);symCount++}
 const exposure=clamp(100-Math.abs(mean-148)*1.25,0,100);
 const contrast=clamp(100-Math.abs(std-55)*1.55,0,100);
 const sharpness=clamp((edge/n)/18*100,0,100);
 const centerRatio=centerEdge/Math.max(1,edge);const expected=((x2-x1)*(y2-y1))/n;const balance=clamp(58+(centerRatio-expected)*135-(leftSum/Math.max(1,symCount))/2.5,0,100);
 const saturation=satSum/n;const colorBalance=clamp(92-(Math.max(rSum,gSum,bSum)-Math.min(rSum,gSum,bSum))/n*.65-Math.abs(saturation-.28)*85,0,100);
 const technical=exposure*.28+contrast*.20+sharpness*.24+balance*.20+colorBalance*.08;
 // Score reflects presentation quality of this exact photo, not intrinsic human worth.
 const score=clamp(2.4+technical/100*7.2,1,9.6);
 return {score:Number(score.toFixed(1)),exposure:Math.round(exposure),contrast:Math.round(contrast),sharpness:Math.round(sharpness),balance:Math.round(balance),colorBalance:Math.round(colorBalance),mean:Math.round(mean),std:Math.round(std),width:img.naturalWidth,height:img.naturalHeight};
}
function strongest(m){return Object.entries({свет:m.exposure,контраст:m.contrast,резкость:m.sharpness,'баланс кадра':m.balance}).sort((a,b)=>b[1]-a[1])[0]}
function weakest(m){return Object.entries({свет:m.exposure,контраст:m.contrast,резкость:m.sharpness,'баланс кадра':m.balance}).sort((a,b)=>a[1]-b[1])[0]}
function adviceForMetric(name,value){
 if(name==='свет') return value<55?'Свет сейчас сильнее всего ограничивает результат: попробуй мягкий дневной свет перед лицом, не стой спиной к окну и избегай жёсткой лампы сверху.':'Свет уже помогает образу: он достаточно ровный и не скрывает детали.';
 if(name==='резкость') return value<55?'Фотография выглядит недостаточно чёткой. Протри камеру, зафиксируй телефон, не используй цифровой зум и дождись фокусировки по лицу.':'Резкость хорошая: детали образа считываются уверенно.';
 if(name==='контраст') return value<55?'Контраст кадра слабый или слишком жёсткий. Лучше выбрать нейтральный фон и более равномерный свет, чтобы лицо не терялось и не было пересвечено.':'Контраст помогает отделить образ от фона и делает кадр выразительнее.';
 return value<55?'Композицию стоит собрать: камера на уровне глаз, немного воздуха над головой, лицо ближе к центру и меньше случайных деталей по краям.':'Кадр собран достаточно уверенно, взгляд быстро находит главный объект.';
}
function buildReview(m,goal,style,sleep,activity){
 const tier=tierFor(m.score),best=strongest(m),weak=weakest(m);
 const opening=m.score>=8?'Эта фотография производит сильное и собранное первое впечатление. Технические условия кадра хорошо поддерживают внешность, поэтому внимание зрителя остаётся на лице, образе и подаче.':m.score>=6?'Фотография уже даёт хорошую базу для разбора. В кадре есть сильные стороны, а результат можно заметно усилить несколькими точными изменениями без полной смены внешнего образа.':m.score>=4?'На этой фотографии потенциал виден, но часть впечатления теряется из-за условий съёмки и подачи. Это важно: текущий балл описывает именно этот кадр, а не человека в целом.':'Эта фотография сейчас больше показывает ограничения съёмки, чем реальный потенциал внешности. Поэтому первым шагом должно быть улучшение света, резкости и композиции, а уже затем — выводы об образе.';
 const sleepText=sleep<7?'Указанный сон ниже семи часов может усиливать визуальную усталость: взгляд становится менее открытым, а кожа и общий тон кадра могут выглядеть менее свежими. В плане стоит начать не с покупок, а со стабильного сна хотя бы несколько дней подряд.':'Указанная продолжительность сна создаёт нормальную основу для более свежего вида. Сохрани регулярность и сравнивай контрольные фотографии в одинаковое время суток.';
 const activityText=activity==='Низкая'?'При низкой активности особенно полезны короткая разминка для шеи и плеч, прогулки и работа над положением корпуса: на фотографии это часто меняет впечатление быстрее новой одежды.':activity==='Высокая'?'Высокая активность уже поддерживает тонус. Следующий визуальный резерв — восстановление, расслабленное положение плеч и более спокойная подача перед камерой.':'Средняя активность — хорошая база. Добавь несколько минут работы над осанкой и положением головы перед контрольной фотографией.';
 return `${opening} Итоговая оценка этой конкретной фотографии — ${m.score.toFixed(1)} из 10, что соответствует уровню ${tier.name} в развлекательной интернет-шкале. Алгоритм не выбрал случайное число: он обработал пиксели загруженного файла и учёл яркость, контраст, резкость, распределение деталей в центре кадра и визуальный баланс. Лучший показатель здесь — ${best[0]} (${best[1]} из 100). Слабее всего проявился показатель «${weak[0]}» (${weak[1]} из 100). ${adviceForMetric(weak[0],weak[1])} ${adviceForMetric(best[0],best[1])} Твоя выбранная цель — «${goal.toLowerCase()}», а близкий стиль — «${style.toLowerCase()}». Поэтому не стоит менять всё сразу: сначала повтори фото в более сильных условиях, затем оцени форму волос, посадку одежды и положение плеч. ${sleepText} ${activityText} На ближайшие семь дней план такой: сделай контрольный снимок при дневном свете с камерой на уровне глаз; выбери один аккуратный вариант причёски; собери один базовый комплект одежды с хорошей посадкой; повтори снимок с тем же расстоянием и ракурсом. Сравнивай не отдельные черты лица, а весь образ: свет, выражение, осанку, фон и уверенность подачи. Эта шкала субъективна и развлекательна; она не измеряет ценность человека и не заменяет мнение стилиста, фотографа или специалиста.`
}

function buildLifeRoadmap({sleep,activity,energy,confidence,stress,consistency,goal,notes}){
 const issues=[];
 if(sleep<7)issues.push('недостаточный сон');
 if(activity==='Низкая')issues.push('низкая ежедневная активность');
 if(energy==='Часто нет сил')issues.push('нестабильная энергия');
 if(confidence==='Низкая')issues.push('низкая уверенность в себе');
 if(stress==='Высокий')issues.push('высокий уровень стресса');
 if(consistency==='Почти нет режима')issues.push('отсутствие устойчивого режима');
 const primary=issues[0]||'нехватка последовательности';
 const secondary=issues[1]||'разрозненные действия без единого плана';
 const stop=`Перестань пытаться менять всё одновременно и оценивать себя только по одному снимку. На ближайший месяц убери хаотичные эксперименты, ночной режим и сравнение себя с чужими фотографиями.`;
 const start=sleep<7?`Начни со сна: одинаковое время отбоя хотя бы 5 дней в неделю, затем добавь 20–30 минут движения и один простой ритуал ухода.`:`Начни с ежедневной системы: короткая разминка, базовый уход, подготовленный образ и одно выполненное действие в день.`;
 const focus=`Главный фокус — ${primary}. Второй приоритет — ${secondary}. Цель «${goal.toLowerCase()}» станет реалистичной, если не распыляться и закреплять изменения по одному.`;
 const check=`Через 7 дней повтори фотографию в тех же условиях и оцени сон, энергию и выполненные действия. Через 30 дней сравни два снимка и реши, какой следующий маршрут нужен: стиль, форма, питание или уверенность.`;
 const summary=`По фотографии и анкете видно, что человеку нужен не набор случайных советов, а понятная система. Текущий образ жизни сильнее всего зависит от режима, уровня энергии и последовательности действий. ${notes?`Особенно важно учесть: ${notes}. `:''}План построен так, чтобы сначала убрать факторы, которые снижают ресурс, затем усилить внешний образ и только после этого переходить к более сложным изменениям.`;
 return {summary,stop,start,focus,check};
}

const photo=$('#photoInput'),adult=$('#adult'),btn=$('#analyseBtn');function validate(){btn.disabled=!(photo?.files?.[0]&&adult?.checked)}photo?.addEventListener('change',validate);adult?.addEventListener('change',validate);
btn?.addEventListener('click',async()=>{try{btn.disabled=true;btn.textContent='Анализируем фотографию…';$('#resultCard').classList.add('analysis-working');const file=photo.files[0];const img=await readImage(file);const m=analyzePixels(img);const photoObjectUrl=URL.createObjectURL(file);$('#analysedPhoto').src=photoObjectUrl;const photoReader=new FileReader();photoReader.onload=()=>{try{localStorage.setItem('glowupPhotoData',photoReader.result)}catch(e){}};photoReader.readAsDataURL(file);$('#score').textContent=m.score.toFixed(1);$('#tierName').textContent=tierFor(m.score).name;$('#metricLight').textContent=`${m.exposure}/100 · ${metricLabel(m.exposure)}`;$('#metricSharp').textContent=`${m.sharpness}/100 · ${metricLabel(m.sharpness)}`;$('#metricBalance').textContent=`${m.balance}/100 · ${metricLabel(m.balance)}`;$('#metricContrast').textContent=`${m.contrast}/100 · ${metricLabel(m.contrast)}`;$('#review').textContent=buildReview(m,$('#goal').value,$('#style').value,Number($('#sleep').value),$('#activity').value);const life=buildLifeRoadmap({sleep:Number($('#sleep').value),activity:$('#activity').value,energy:$('#energy').value,confidence:$('#confidence').value,stress:$('#stress').value,consistency:$('#consistency').value,goal:$('#goal').value,notes:$('#notes').value.trim()});$('#lifeSummary').textContent=life.summary;$('#stopDoing').textContent=life.stop;$('#startDoing').textContent=life.start;$('#mainFocus').textContent=life.focus;$('#checkpoint').textContent=life.check;renderTable(m.score);$('#emptyResult').classList.add('hidden');$('#result').classList.remove('hidden');localStorage.setItem('glowupLastResult',JSON.stringify({score:m.score,tier:tierFor(m.score).name,review:$('#review').textContent,lifePlan:life,goal:$('#goal').value,metrics:m,analysedAt:new Date().toISOString()}));}catch(e){alert('Не удалось проанализировать фотографию. Попробуйте другой JPG, PNG или WEBP.')}finally{btn.textContent='Создать мой Glow Up-план';$('#resultCard').classList.remove('analysis-working');validate()}});
$('#savePlan')?.addEventListener('click',()=>{window.location.href='cabinet.html'});
$$('[data-open-login]').forEach(b=>b.addEventListener('click',()=>$('#loginModal').classList.add('open')));$$('[data-close]').forEach(b=>b.addEventListener('click',()=>$$('.modal').forEach(m=>m.classList.remove('open'))));
$('#loginSubmit')?.addEventListener('click',()=>{const code=$('#loginCode').value;if(code){window.location.href='cabinet.html'}else $('#loginStatus').textContent='Введите персональный код'});
$$('.buy').forEach(b=>b.addEventListener('click',()=>{const plan=b.dataset.plan;$('#selectedPlan').textContent=`Вы выбрали: ${plan}`;$('#waLink').href=`https://wa.me/79184343411?text=${encodeURIComponent('Здравствуйте! Хочу оплатить Glow Up AI: '+plan)}`;$('#paymentModal').classList.add('open')}));
