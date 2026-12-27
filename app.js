'use strict';
const $=id=>document.getElementById(id);
const catalog=window.LOGOS,byId=new Map(catalog.map(v=>[v.id,v])),all=catalog.map(v=>v.id);
const key='logolio-ez-v2';
const oldKey='logolio-ez-v1';
const total=all.length;
const initial=()=>({round:1,remaining:[...all],selected:[],history:[],winner:null,volume:35,musicEnabled:true});
let state=initial(), filter='all', viewing=null, started=false, toastTimer;
function load(){try{let raw=localStorage.getItem(key),legacy=!raw;const r=JSON.parse(raw||localStorage.getItem(oldKey));if(r&&Array.isArray(r.remaining)&&r.remaining.length&&Array.isArray(r.selected)&&r.remaining.every(id=>byId.has(id))&&r.selected.every(id=>r.remaining.includes(id))){state={...initial(),...r};delete state.target;if(legacy){if(state.round===1&&!state.winner)state.remaining=[...all];else {state=initial();state.volume=r.volume??35;state.musicEnabled=r.musicEnabled??true;}}if(state.winner&&!byId.has(state.winner))state=initial();}}catch{}}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
load();
const music=$('audio');music.volume=Math.max(0,Math.min(1,state.volume/100));$('volume').value=state.volume;
function msg(t){clearTimeout(toastTimer);$('toast').textContent=t;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function musicState(){let on=!music.paused;$('music').setAttribute('aria-pressed',String(on));$('music').setAttribute('aria-label',on?'Müziği duraklat':'Müziği başlat');$('musicIcon').textContent=on?'♫':'♪';$('musicLabel').textContent=on?'Müzik çalıyor':'Klasik müzik'}
function playMusic(){if(!state.musicEnabled)return;started=true;music.play().catch(()=>{musicState();});}
$('music').addEventListener('click',()=>{if(music.paused){state.musicEnabled=true;playMusic()}else{state.musicEnabled=false;music.pause()}save();musicState()});
music.addEventListener('play',musicState);music.addEventListener('pause',musicState);
$('volumeBtn').onclick=()=>{$('volume').hidden=!$('volume').hidden};
$('volume').oninput=e=>{state.volume=Number(e.target.value);music.volume=state.volume/100;save()};
function maybeMusic(){if(!started&&state.musicEnabled)playMusic()}
function bg(id){let l=byId.get(id);let p=l.slot;return {backgroundImage:'url("'+l.atlas+'")',backgroundPosition:(p%5)*25+'% '+Math.floor(p/5)*100+'%'};}
function sprite(id,cls='sprite'){let e=document.createElement('div');e.className=cls;Object.assign(e.style,bg(id));if(cls==='thumb')e.style.backgroundSize='500% 200%';return e}
function n(id){return String(id).padStart(3,'0')}
function toggle(id){maybeMusic();let idx=state.selected.indexOf(id);if(idx>=0)state.selected.splice(idx,1);else state.selected.push(id);save();renderStats();if(filter==='selected')renderGrid();else syncCards();updatePreview();}
function syncCards(){document.querySelectorAll('.logo-card').forEach(el=>{let yes=state.selected.includes(Number(el.dataset.id));el.classList.toggle('selected',yes);el.querySelector('.cardButton').setAttribute('aria-pressed',String(yes))})}
function renderGrid(){let g=$('grid');g.replaceChildren();const ids=filter==='selected'?state.remaining.filter(id=>state.selected.includes(id)):filter==='new'?state.remaining.filter(id=>id>100):filter==='classic'?state.remaining.filter(id=>id<=100):state.remaining;for(let id of ids){let wrap=document.createElement('article');wrap.className='logo-card'+(state.selected.includes(id)?' selected':'');wrap.dataset.id=id;let b=document.createElement('button');b.className='cardButton';b.setAttribute('aria-label','Logo '+n(id)+(state.selected.includes(id)?', seçildi':''));b.setAttribute('aria-pressed',String(state.selected.includes(id)));let art=document.createElement('div');art.className='art';art.append(sprite(id));let foot=document.createElement('div');foot.className='cardfoot';foot.innerHTML='<span class="num">NO. '+n(id)+(id>100?' <small class="newtag">YENİ</small>':'')+'</span><span class="check" aria-hidden="true">✓</span>';b.append(art,foot);b.onclick=()=>toggle(id);let zoom=document.createElement('button');zoom.className='zoom';zoom.setAttribute('aria-label','Logo '+n(id)+' büyüt');zoom.title='Büyüt';zoom.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M10.5 7v7m-3.5-3.5h7"/></svg>';zoom.onclick=()=>openPreview(id);wrap.append(b,zoom);g.append(wrap)}$('empty').hidden=ids.length>0;$('empty').textContent=filter==='selected'?'Henüz logo seçmedin. Beğendiklerini kartların üzerinden seçebilirsin.':'Bu turda bu gruptan logo kalmadı.';}
function renderStats(){
 let count=state.remaining.length,k=state.selected.length;
 $('remain').textContent=count;$('chosen').textContent=k;$('eliminated').textContent=total-count;
 $('roundLabel').textContent=state.winner?'KAZANAN':'TUR '+String(state.round).padStart(2,'0');
 let counts=[total,...state.history.map(h=>h.advancedTo)];let timeline=$('timeline');timeline.replaceChildren();
 for(let j=0;j<counts.length;j++){let q=document.createElement('i');q.className=state.winner||j<counts.length-1?'done':'current';q.title=counts[j]+' logo';timeline.append(q)}
 $('progressText').textContent=k+' logo seçildi';$('progressFill').style.width=(100*k/Math.max(1,count))+'%';
 $('next').disabled=k===0||k===count;
 $('next').innerHTML=k===1?'Kazananı belirle <span>✦</span>':'Seçilenlerle devam <span>→</span>';
 $('selectionHint').textContent=k===1?'Doğrudan final':k===count?'Hepsini seçtin':k?((count-k)+' logo elenecek'):'Sınır yok · istediğin kadar seç';
 $('galleryTitle').textContent=state.round===1?'Tüm tasarımlar':count===2?'Final':count+' tasarım · Tur '+state.round;
 $('galleryInfo').textContent='Dilediğin kadar logo seç. Tek logo seçersen doğrudan finale geçersin.';
 $('showSelected').textContent='Seçilenler'+(k?' ('+k+')':'');
 for(let [id,f] of [['showAll','all'],['showSelected','selected'],['showNew','new'],['showClassic','classic']]){$(id).classList.toggle('active',filter===f)}
 let s=$('stack');s.replaceChildren();if(k){state.selected.slice(0,4).forEach(id=>s.append(sprite(id,'thumb')))}else{let el=document.createElement('div');el.className='thumb';el.style.background='#e5ecee';s.append(el)}
 $('undo').hidden=!state.history.length;$('headline').textContent=state.winner?'Bir marka doğdu.':state.round===1?'Markanın yüzünü seç.':count<=3?'Son kararını ver.':'En güçlü tasarımları tut.';
 $('intro').textContent=state.winner?'Seçim tamamlandı. Kazanan tasarımı indir veya kararı yeniden değerlendir.':state.round===1?total+' tasarım. İster tek seçimde karar ver, ister kendi eleme turlarını oluştur.':count+' logo kaldı. Kaç logo tutacağına yalnızca sen karar ver.';
}
function render(){renderStats();let won=!!state.winner;$('grid').hidden=won;$('bar').hidden=won;document.querySelector('.sectionhead').hidden=won;$('winner').hidden=!won;document.body.style.paddingBottom=won?'35px':'';$('empty').hidden=true;if(won){$('winnerTitle').textContent='Logo '+n(state.winner)+' · Seçimin tamamlandı';drawWinner(state.winner);}else renderGrid()}
for(let [id,f] of [['showAll','all'],['showSelected','selected'],['showNew','new'],['showClassic','classic']]){$(id).onclick=()=>{filter=f;renderStats();renderGrid()}}
$('next').onclick=()=>{if(!state.selected.length||state.selected.length===state.remaining.length)return;let chosen=state.remaining.filter(id=>state.selected.includes(id));state.history.push({remaining:[...state.remaining],selected:[...state.selected],round:state.round,advancedTo:chosen.length});state.remaining=chosen;state.selected=[];state.round++;if(chosen.length===1)state.winner=chosen[0];filter='all';save();render();window.scrollTo({top:0,behavior:'smooth'});if(state.winner)confetti()};
function undo(){let p=state.history.pop();if(!p)return;state.remaining=p.remaining;state.selected=p.selected;state.round=p.round;state.winner=null;filter='all';save();render();window.scrollTo({top:0,behavior:'smooth'})}
$('undo').onclick=undo;$('winnerUndo').onclick=undo;$('reset').onclick=()=>{$('resetDialog').showModal()};$('cancelReset').onclick=()=>$('resetDialog').close();$('confirmReset').onclick=()=>{let v=state.volume,m=state.musicEnabled;state=initial();state.volume=v;state.musicEnabled=m;filter='all';save();$('resetDialog').close();render();window.scrollTo(0,0)};
function openPreview(id){viewing=id;$('preview').showModal();updatePreview()}
function updatePreview(){if(!$('preview').open||viewing===null)return;$('previewName').textContent='Logo '+n(viewing);$('previewArt').replaceChildren(sprite(viewing));$('pickPreview').textContent=state.selected.includes(viewing)?'✓ Seçimi kaldır':'Bu logoyu seç';let idx=state.remaining.indexOf(viewing);$('prevLogo').disabled=idx===0;$('nextLogo').disabled=idx===state.remaining.length-1}
function go(dir){let idx=state.remaining.indexOf(viewing)+dir;if(idx>=0&&idx<state.remaining.length){viewing=state.remaining[idx];updatePreview()}}
$('prevLogo').onclick=()=>go(-1);$('nextLogo').onclick=()=>go(1);$('pickPreview').onclick=()=>toggle(viewing);$('closePreview').onclick=()=>$('preview').close();
document.addEventListener('keydown',e=>{if($('preview').open){if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1);if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle(viewing)}}});
let drawSeq=0;async function drawWinner(id){let seq=++drawSeq;const l=byId.get(id),img=new Image();img.src=l.atlas;await img.decode();if(seq!==drawSeq||state.winner!==id)return;let cv=$('winnerCanvas'),ctx=cv.getContext('2d'),tw=img.naturalWidth/5,th=img.naturalHeight/2;cv.width=tw;cv.height=th;ctx.clearRect(0,0,tw,th);ctx.drawImage(img,(l.slot%5)*tw,Math.floor(l.slot/5)*th,tw,th,0,0,tw,th)}
$('download').onclick=async()=>{try{await drawWinner(state.winner);$('winnerCanvas').toBlob(blob=>{if(!blob)return;let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='EZ_Browser_Logo_'+n(state.winner)+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)},'image/png')}catch{msg('Logo henüz yüklenmedi. Tekrar dene.')}};
let confettiToken=0;function confetti(){let my=++confettiToken;if(window.matchMedia('(prefers-reduced-motion:reduce)').matches){msg('Kazanan belirlendi!');return}let can=$('confetti'),c=can.getContext('2d'),w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2);can.width=w*dpr;can.height=h*dpr;c.scale(dpr,dpr);let colors=['#61e9c2','#2686ff','#ffcc5c','#ff6c8a','#ffffff','#0e9a8d'];let pieces=Array.from({length:210},(_,i)=>({x:i%2?0:w,y:h*.18+Math.random()*h*.16,vx:(i%2?1:-1)*(2+Math.random()*10),vy:-Math.random()*8-3,g:.08+Math.random()*.18,a:Math.random()*6,s:4+Math.random()*6,spin:(Math.random()-.5)*.18,color:colors[i%colors.length]}));let start=performance.now();function tick(t){if(my!==confettiToken)return;c.clearRect(0,0,w,h);for(let p of pieces){p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.992;p.a+=p.spin;c.save();c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle=p.color;c.fillRect(-p.s/2,-p.s/2,p.s,p.s*.58);c.restore()}if(t-start<4500)requestAnimationFrame(tick);else c.clearRect(0,0,w,h)}requestAnimationFrame(tick)}
$('replay').onclick=confetti;
render();musicState();
