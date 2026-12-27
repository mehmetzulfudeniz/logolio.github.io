'use strict';
const $=id=>document.getElementById(id);
const catalog=window.LOGOS,byId=new Map(catalog.map(v=>[v.id,v])),all=catalog.map(v=>v.id);
const API_BASE=window.LOGOLIO_API_BASE||'/api';
const SESSION_KEY='logolio-arena-session-v3',REMEMBER_KEY='logolio-arena-remember-v5';
const total=all.length;
const initial=()=>({round:1,remaining:[...all],selected:[],history:[],winner:null,volume:35,musicEnabled:true,voted:null,voteRequestId:null,voteConflict:false});
const categories=[...new Set(catalog.map(v=>v.category))].sort((a,b)=>a.localeCompare(b,'tr'));
let category='',searchTerm='';
let state=initial(),profile=null,key=null,filter='all',viewing=null,started=false,toastTimer,joining=false,voting=false,retryTimer=null,retryCount=0;
function load(){state=initial();if(!key)return;try{const r=JSON.parse(localStorage.getItem(key));if(r&&Array.isArray(r.remaining)&&r.remaining.length&&Array.isArray(r.selected)&&r.remaining.every(id=>byId.has(id))&&r.selected.every(id=>r.remaining.includes(id))){state={...initial(),...r};if(state.winner&&!byId.has(state.winner))state=initial();if(state.voted&&byId.has(state.voted)){state.winner=state.voted;state.remaining=[state.voted];state.selected=[];}else if(!state.winner&&state.round===1&&state.history.length===0)state.remaining=[...all];}}catch{}}
function save(){if(!key)return;try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
function remember(p){try{localStorage.setItem(REMEMBER_KEY,JSON.stringify({name:p.name,email:p.email,player:p.player}));if(p.token)sessionStorage.setItem(SESSION_KEY,JSON.stringify(p));}catch{}}
function savedProfile(){try{const local=JSON.parse(localStorage.getItem(REMEMBER_KEY)),session=JSON.parse(sessionStorage.getItem(SESSION_KEY));return local?{...local,token:session?.player===local.player?session.token:null}:session}catch{return null}}
async function api(path,body){const res=await fetch(API_BASE+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(12000)});let data;try{data=await res.json()}catch{throw new Error('Oy sunucusuna erişilemiyor.')}if(!res.ok){const e=new Error(data.error||'İşlem tamamlanamadı.');e.status=res.status;throw e}return data}
function enterPlayer(p){profile=p;remember(p);key='logolio-arena-v3-'+p.player;load();save();retryCount=0;$('lobby').hidden=true;$('game').hidden=false;$('playerName').textContent=p.name;$('playerName').hidden=false;$('logout').hidden=false;$('reset').hidden=!!state.winner;filter='all';clearFilters();music.volume=Math.max(0,Math.min(1,state.volume/100));$('volume').value=state.volume;render();window.scrollTo(0,0);}
function showLobby(){clearTimeout(retryTimer);profile=null;key=null;state=initial();$('game').hidden=true;$('bar').hidden=true;$('lobby').hidden=false;$('playerName').hidden=true;$('logout').hidden=true;$('reset').hidden=true;$('joinStatus').textContent='';$('joinForm').reset();music.pause();started=false;try{sessionStorage.removeItem(SESSION_KEY);localStorage.removeItem(REMEMBER_KEY)}catch{};document.body.style.paddingBottom='0';window.scrollTo(0,0);}
$('joinForm').addEventListener('submit',async e=>{e.preventDefault();if(joining)return;let name=$('joinName').value.trim(),email=$('joinEmail').value.trim().toLowerCase();if(name.length<2||!$('joinConsent').checked)return;joining=true;$('joinButton').disabled=true;$('joinStatus').textContent='Katılım hazırlanıyor…';try{let result=await api('/join',{name,email,consent:true,participantConsent:true});let p={name,email,player:result.player,token:result.token};enterPlayer(p);maybeMusic();}catch(err){$('joinStatus').textContent=err.message;}finally{joining=false;$('joinButton').disabled=false;}});
$('logout').onclick=showLobby;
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
function label(id){return '#'+n(id)+' · '+byId.get(id).name}
function visibleIds(){const term=searchTerm.trim().toLocaleLowerCase('tr');return state.remaining.filter(id=>{const l=byId.get(id);return (filter!=='selected'||state.selected.includes(id))&&(filter!=='new'||id>400)&&(!category||l.category===category)&&(!term||(''+id).includes(term)||n(id).includes(term)||l.name.toLocaleLowerCase('tr').includes(term)||l.category.toLocaleLowerCase('tr').includes(term))})}
function clearFilters(){category='';searchTerm='';$('category').value='';$('searchLogo').value=''}
function categoryOptions(){let select=$('category');select.replaceChildren();for(const c of ['',...categories]){let opt=document.createElement('option');opt.value=c;opt.textContent=(c||'Tüm kategoriler')+' ('+state.remaining.filter(id=>(filter!=='new'||id>400)&&(filter!=='selected'||state.selected.includes(id))&&(!c||byId.get(id).category===c)).length+')';select.append(opt)}select.value=category;}
function toggle(id){maybeMusic();let idx=state.selected.indexOf(id);if(idx>=0)state.selected.splice(idx,1);else state.selected.push(id);save();renderStats();if(filter==='selected')renderGrid();else syncCards();updatePreview();}
function syncCards(){document.querySelectorAll('.logo-card').forEach(el=>{let yes=state.selected.includes(Number(el.dataset.id));el.classList.toggle('selected',yes);el.querySelector('.cardButton').setAttribute('aria-pressed',String(yes))})}
function renderGrid(){let g=$('grid');g.replaceChildren();const ids=visibleIds();$('visibleCount').textContent=ids.length+' tasarım gösteriliyor';for(let id of ids){let wrap=document.createElement('article');wrap.className='logo-card'+(state.selected.includes(id)?' selected':'');wrap.dataset.id=id;let b=document.createElement('button');b.className='cardButton';b.setAttribute('aria-label',label(id)+(state.selected.includes(id)?', seçildi':''));b.setAttribute('aria-pressed',String(state.selected.includes(id)));let art=document.createElement('div');art.className='art';art.append(sprite(id));let foot=document.createElement('div');foot.className='cardfoot';foot.innerHTML='<div class="cardmeta"><span class="num">NO. '+n(id)+(id>400?' <small class="newtag">YENİ</small>':'')+'</span><strong class="designname"></strong><span class="designcategory"></span></div><span class="check" aria-hidden="true">✓</span>';foot.querySelector('.designname').textContent=byId.get(id).name;foot.querySelector('.designcategory').textContent=byId.get(id).category;b.append(art,foot);b.onclick=()=>toggle(id);let zoom=document.createElement('button');zoom.className='zoom';zoom.setAttribute('aria-label',label(id)+' büyüt');zoom.title='Büyüt';zoom.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M10.5 7v7m-3.5-3.5h7"/></svg>';zoom.onclick=()=>openPreview(id);wrap.append(b,zoom);g.append(wrap)}$('empty').hidden=ids.length>0;$('empty').textContent=filter==='selected'?'Henüz logo seçmedin. Beğendiklerini kartların üzerinden seçebilirsin.':'Bu filtrelerle eşleşen logo bulunamadı.';}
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
 for(let [id,f] of [['showAll','all'],['showSelected','selected'],['showNew','new']]){$(id).classList.toggle('active',filter===f)}
 categoryOptions();
 let s=$('stack');s.replaceChildren();if(k){state.selected.slice(0,4).forEach(id=>s.append(sprite(id,'thumb')))}else{let el=document.createElement('div');el.className='thumb';el.style.background='#e5ecee';s.append(el)}
 $('undo').hidden=!state.history.length;$('missionLine').textContent=state.winner?'GÖREV TAMAMLANDI':'TUR '+state.round+' · '+(profile?profile.name.split(' ')[0]:'')+' · '+(total-count)+' ELENDİ';$('headline').textContent=state.winner?'Değerli katkınız için teşekkür ederiz.':state.round===1?'Markanın yüzünü seç.':count<=3?'Son kararını ver.':'En güçlü tasarımları tut.';
 $('intro').textContent=state.winner?'EZ Browser markasının gelişimine verdiğiniz destek bizim için çok değerli.':state.round===1?total+' tasarım. İster tek seçimde karar ver, ister kendi eleme turlarını oluştur.':count+' logo kaldı. Kaç logo tutacağına yalnızca sen karar ver.';
}
function render(){if(!profile)return;renderStats();let won=!!state.winner;$('reset').hidden=won;$('grid').hidden=won;$('bar').hidden=won;document.querySelector('.sectionhead').hidden=won;$('winner').hidden=!won;document.body.style.paddingBottom=won?'35px':'';$('empty').hidden=true;if(won){$('winnerTitle').textContent=label(state.winner);showWinner();renderVote();autoVote();}else renderGrid()}
for(let [id,f] of [['showAll','all'],['showSelected','selected'],['showNew','new']]){$(id).onclick=()=>{filter=f;clearFilters();renderStats();renderGrid()}}
$('category').onchange=e=>{category=e.target.value;renderGrid()};$('searchLogo').oninput=e=>{searchTerm=e.target.value;renderGrid()};
$('next').onclick=()=>{if(!state.selected.length||state.selected.length===state.remaining.length)return;let chosen=state.remaining.filter(id=>state.selected.includes(id));state.history.push({remaining:[...state.remaining],selected:[...state.selected],round:state.round,advancedTo:chosen.length});state.remaining=chosen;state.selected=[];state.round++;if(chosen.length===1)state.winner=chosen[0];filter='all';clearFilters();save();render();window.scrollTo({top:0,behavior:'smooth'});if(state.winner)confetti()};
function undo(){let p=state.history.pop();if(!p)return;state.remaining=p.remaining;state.selected=p.selected;state.round=p.round;state.winner=null;filter='all';clearFilters();save();render();window.scrollTo({top:0,behavior:'smooth'})}
$('undo').onclick=undo;$('reset').onclick=()=>{$('resetDialog').showModal()};$('cancelReset').onclick=()=>$('resetDialog').close();$('confirmReset').onclick=()=>{let v=state.volume,m=state.musicEnabled;let voted=state.voted;state=initial();state.voted=voted;state.volume=v;state.musicEnabled=m;filter='all';clearFilters();save();$('resetDialog').close();render();window.scrollTo(0,0)};
function openPreview(id){viewing=id;$('preview').showModal();updatePreview()}
function updatePreview(){if(!$('preview').open||viewing===null)return;$('previewName').textContent=label(viewing);$('previewArt').replaceChildren(sprite(viewing));$('pickPreview').textContent=state.selected.includes(viewing)?'✓ Seçimi kaldır':'Bu logoyu seç';let idx=state.remaining.indexOf(viewing);$('prevLogo').disabled=idx===0;$('nextLogo').disabled=idx===state.remaining.length-1}
function go(dir){let idx=state.remaining.indexOf(viewing)+dir;if(idx>=0&&idx<state.remaining.length){viewing=state.remaining[idx];updatePreview()}}
$('prevLogo').onclick=()=>go(-1);$('nextLogo').onclick=()=>go(1);$('pickPreview').onclick=()=>toggle(viewing);$('closePreview').onclick=()=>$('preview').close();
document.addEventListener('keydown',e=>{if($('preview').open){if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1);if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle(viewing)}}});
function showWinner(){if(!state.winner)return;const art=$('winnerArt');Object.assign(art.style,bg(state.winner));art.setAttribute('aria-label','Seçilen logo '+n(state.winner));prepareShareCard(state.winner);}
function renderVote(){const status=$('voteStatus'),done=state.voted===state.winner,conflict=state.voteConflict;status.textContent=done?'✓ Oyunuz başarıyla kaydedildi.':conflict?'Bu e-posta ile daha önce oy kullanılmış. Yeni oy kaydedilmedi.':voting?'Oyunuz kaydediliyor…':'Oyunuz otomatik olarak kaydedilecek.';status.classList.toggle('saved',done);updateShareButton();}
async function refreshToken(p){const result=await api('/join',{name:p.name,email:p.email,consent:true,participantConsent:true});if(result.player!==p.player)throw Error('Oturum doğrulanamadı.');p.token=result.token;if(profile===p)remember(p);}
async function autoVote(){if(!profile||!state.winner||state.voted||state.voteConflict||voting)return;clearTimeout(retryTimer);const p=profile,id=state.winner;if(!state.voteRequestId){state.voteRequestId=crypto.randomUUID();save();}const requestId=state.voteRequestId;voting=true;renderVote();try{if(!p.token)await refreshToken(p);let result;try{result=await api('/vote',{token:p.token,name:p.name,email:p.email,logoId:id,requestId});}catch(e){if(e.status!==401)throw e;await refreshToken(p);result=await api('/vote',{token:p.token,name:p.name,email:p.email,logoId:id,requestId});}if(profile!==p||state.winner!==id)return;state.voted=result.logoId??id;state.winner=state.voted;state.remaining=[state.voted];state.selected=[];retryCount=0;save();showWinner();$('winnerTitle').textContent=label(state.winner);renderVote();}catch(err){if(profile!==p||state.winner!==id)return;if(err.status===409){state.voteConflict=true;save();renderVote();}else{$('voteStatus').textContent='Bağlantı sorunu. Oyunuz otomatik olarak yeniden gönderilecek.';retryTimer=setTimeout(autoVote,Math.min(30000,3000*2**Math.min(retryCount++,4)));}}finally{voting=false;if(profile!==p&&profile&&state.winner)autoVote();}}
// Prepare the selected design before a click so native mobile sharing retains
// the browser's transient user activation. Never include the participant's PII.
let shareCardId=null,shareImage=null,shareFile=null,sharePreparing=false,shareBusy=false;
const SHARE_URL='https://logolio.lumivexsoft.com/';
const SHARE_QR=["11111110010001110101101111111","10000010011111111010101000001","10111010111111010010101011101","10111010111000110100001011101","10111010111000011001101011101","10000010100000000110001000001","11111110101010101010101111111","00000000110100101001100000000","10111110010110001100101111100","00110000111111110111111110001","01011111100001111100101100000","01010100001001010000010101010","10001011001100110101000001100","01011101100110011011111110001","01110110101010000100111101100","11110000000010101010100110010","01010010011110000101000001100","11110001000001110001111110101","10100110010101111000101100100","10011100000101001010101100010","10001111110000100110111110111","00000000111000000111100011111","11111110001010011101101011100","10000010110100111011100010010","10111010110100000100111110110","10111010110110101010010001111","10111010110110111111111111110","10000010001011001000101011010","11111110110010000101011100100"];
function shareCopy(id){return "✨ Ben EZ Browser’ın yeni logosu için seçimimi yaptım!\nSeçimim: "+label(id)+"\n\n"+total+" tasarımın hepsi burada. Şimdi sıra sende!\n"+SHARE_URL;}
function updateShareButton(){const btn=$('share');const ready=state.winner&&(state.voted===state.winner||state.voteConflict);btn.disabled=!ready||sharePreparing||shareBusy;btn.textContent=sharePreparing?'Paylaşım görseli hazırlanıyor…':shareBusy?'Paylaşım açılıyor…':'Sonucu paylaş';}
function loadShareAtlas(path){return new Promise((resolve,reject)=>{const img=new Image();const timer=setTimeout(()=>{img.onload=null;img.onerror=null;reject(Error('Logo yükleme süresi doldu'));},12000);img.onload=()=>{clearTimeout(timer);resolve(img)};img.onerror=()=>{clearTimeout(timer);reject(Error('Logo yüklenemedi'))};img.src=path;});}
function canvasBlob(canvas,type='image/png',quality){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Görsel oluşturulamadı')),type,quality));}
function drawRound(ctx,x,y,w,h,r,fill){ctx.beginPath();if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,w,h,r);else{ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}ctx.fillStyle=fill;ctx.fill();}
function drawQR(ctx,x,y){const step=5,quiet=4,size=(SHARE_QR.length+2*quiet)*step;ctx.fillStyle='#fff';ctx.fillRect(x,y,size,size);ctx.fillStyle='#0d1829';SHARE_QR.forEach((row,r)=>{[...row].forEach((v,c)=>{if(v==='1')ctx.fillRect(x+(c+quiet)*step,y+(r+quiet)*step,step,step)})});}
async function createShareImage(id){
 const design=byId.get(id),atlas=await loadShareAtlas(design.atlas);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas bulunamadı');
 const g=ctx.createLinearGradient(0,0,1080,1350);g.addColorStop(0,'#101d31');g.addColorStop(.58,'#152640');g.addColorStop(1,'#0b1b2b');ctx.fillStyle=g;ctx.fillRect(0,0,1080,1350);
 // Editorial, brand-led composition; one logo isolated against neutral white.
 const glow=ctx.createRadialGradient(970,160,0,970,160,650);glow.addColorStop(0,'rgba(48,124,139,.23)');glow.addColorStop(1,'rgba(48,124,139,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,1080,1350);
 ctx.textBaseline='middle';ctx.textAlign='left';
 drawRound(ctx,76,67,70,70,18,'#233b58');ctx.fillStyle='#fff';ctx.fillRect(91,83,12,37);ctx.fillRect(91,108,35,12);ctx.fillStyle='#77eacc';ctx.fillRect(113,83,13,11);ctx.strokeStyle='#77eacc';ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(110,99);ctx.lineTo(116,105);ctx.lineTo(130,91);ctx.stroke();
 ctx.fillStyle='#fff';ctx.font='700 44px Arial, sans-serif';ctx.fillText('logolio',163,90);ctx.fillStyle='#77eacc';ctx.fillText('.',163+ctx.measureText('logolio').width,90);ctx.fillStyle='#aebed1';ctx.font='600 19px Arial, sans-serif';ctx.fillText('LUMIVEX LABS',166,126);
 ctx.textAlign='right';ctx.fillStyle='#aebed1';ctx.font='600 22px Arial, sans-serif';ctx.fillText('EZ BROWSER',1004,88);ctx.fillStyle='#77eacc';ctx.font='600 19px Arial, sans-serif';ctx.fillText('LOGO OYLAMASI',1004,124);ctx.textAlign='left';
 ctx.fillStyle='#77eacc';ctx.fillRect(76,168,928,3);
 ctx.fillStyle='#fff';ctx.font='800 67px Arial, sans-serif';ctx.fillText('Ben seçimimi yaptım.',76,234,928);
 ctx.fillStyle='#c2cfde';ctx.font='400 29px Arial, sans-serif';ctx.fillText('EZ Browser’ın yeni kimliği için tercihim:',76,292,928);
 ctx.save();ctx.shadowColor='rgba(0,0,0,.25)';ctx.shadowBlur=32;ctx.shadowOffsetY=15;drawRound(ctx,76,335,928,598,30,'#fff');ctx.restore();
 const sw=atlas.naturalWidth/5,sh=atlas.naturalHeight/2,slot=design.slot;
 ctx.drawImage(atlas,(slot%5)*sw,Math.floor(slot/5)*sh,sw,sh,272,353,536,536);
 // ID is deliberately separate from the logo, with high contrast and no personal data.
 drawRound(ctx,403,875,274,40,20,'#eef3f8');ctx.textAlign='center';ctx.fillStyle='#233b58';ctx.font='700 22px Arial, sans-serif';ctx.fillText('SEÇİMİM  /  #'+n(id),540,895);ctx.textAlign='left';
 ctx.fillStyle='#77eacc';ctx.font='800 57px Arial, sans-serif';ctx.fillText('Şimdi sıra sende.',76,1001,928);
 ctx.fillStyle='#fff';ctx.font='600 35px Arial, sans-serif';ctx.fillText(total+' tasarımın hepsi burada.',76,1064,928);
 ctx.fillStyle='#b9c8da';ctx.font='400 24px Arial, sans-serif';ctx.fillText('Favori logonu seç, geleceğe yön ver.',76,1110,720);
 ctx.fillStyle='#36536b';ctx.fillRect(76,1129,928,2);
 ctx.fillStyle='#fff';ctx.font='600 30px Arial, sans-serif';ctx.fillText('logolio.lumivexsoft.com',76,1206,710);
 ctx.fillStyle='#aebed1';ctx.font='400 23px Arial, sans-serif';ctx.fillText('Katılmak için bağlantıyı aç veya QR kodu okut.',76,1250,710);
 drawQR(ctx,819,1137);
 // PNG for clipboard, JPEG for broadly supported native photo sharing.
 const [png,jpeg]=await Promise.all([canvasBlob(canvas),canvasBlob(canvas,'image/jpeg',.94)]);
 return {png,jpeg};
}
function prepareShareCard(id){
 if(shareCardId===id&&(shareImage||sharePreparing))return;
 shareCardId=id;shareImage=null;shareFile=null;sharePreparing=true;$('shareHelp').hidden=true;updateShareButton();
 createShareImage(id).then(({png,jpeg})=>{if(shareCardId!==id)return;shareImage=png;if(typeof File==='function')shareFile=new File([jpeg],'Logolio-EZ-Browser-Logo-'+n(id)+'.jpg',{type:'image/jpeg'});}).catch(()=>{}).finally(()=>{if(shareCardId===id){sharePreparing=false;updateShareButton()}});
}
function shareHint(message){$('shareHelpText').textContent=message;$('shareHelp').hidden=false;}
async function clipboardShare(text,blob){
 if(blob&&navigator.clipboard?.write&&typeof ClipboardItem==='function'){
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob,'text/plain':new Blob([text],{type:'text/plain'})})]);shareHint('Görsel ve metin panoya kopyalandı. WhatsApp’ta gerekirse metni ayrıca yapıştır.');return}catch{}
 }
 if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);shareHint('Bu cihaz görsel paylaşımını desteklemedi. Davet metni kopyalandı.');return}
 shareHint('Davet bağlantısı: '+SHARE_URL);
}
$('copyCaption').onclick=async()=>{if(!state.winner)return;try{await navigator.clipboard.writeText(shareCopy(state.winner));msg('Davet metni kopyalandı. WhatsApp’ta açıklamaya yapıştırabilirsin.')}catch{shareHint('Davet metni: '+shareCopy(state.winner))}};
$('share').onclick=async()=>{
 if(!state.winner||sharePreparing||shareBusy)return;
 const id=state.winner,fullText=shareCopy(id);
 shareBusy=true;updateShareButton();
 try{
  // Send a photo file AND a caption in one native operation. No separate URL or
  // title fields: the clickable invitation URL is part of the caption itself.
  const withFile=shareFile&&shareCardId===id?{text:fullText,files:[shareFile]}:null;
  if(withFile&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare(withFile)){
   await navigator.share(withFile);
   shareHint('WhatsApp açıklamayı otomatik eklemediyse davet metnini kopyalayıp görselin açıklamasına yapıştırabilirsin.');
  }else if(shareImage&&navigator.clipboard?.write&&typeof ClipboardItem==='function'&&!navigator.share){
   await clipboardShare(fullText,shareImage);
  }else if(typeof navigator.share==='function'){
   await navigator.share({text:fullText});
   shareHint('Bu cihaz görsel paylaşımını desteklemedi; yalnızca davet metni paylaşım ekranına gönderildi.');
  }else await clipboardShare(fullText,shareImage);
 }catch(e){if(e.name!=='AbortError')shareHint('Paylaşım açılamadı. Tekrar deneyebilir veya davet metnini kopyalayabilirsin.')}
 finally{shareBusy=false;updateShareButton()}
};
function resume(){if(profile&&state.winner){showWinner();autoVote();}}
window.addEventListener('pageshow',resume);window.addEventListener('online',resume);document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
let confettiToken=0;function confetti(){let my=++confettiToken;if(window.matchMedia('(prefers-reduced-motion:reduce)').matches){msg('Kazanan belirlendi!');return}let can=$('confetti'),c=can.getContext('2d'),w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2);can.width=w*dpr;can.height=h*dpr;c.scale(dpr,dpr);let colors=['#61e9c2','#2686ff','#ffcc5c','#ff6c8a','#ffffff','#0e9a8d'];let pieces=Array.from({length:210},(_,i)=>({x:i%2?0:w,y:h*.18+Math.random()*h*.16,vx:(i%2?1:-1)*(2+Math.random()*10),vy:-Math.random()*8-3,g:.08+Math.random()*.18,a:Math.random()*6,s:4+Math.random()*6,spin:(Math.random()-.5)*.18,color:colors[i%colors.length]}));let start=performance.now();function tick(t){if(my!==confettiToken)return;c.clearRect(0,0,w,h);for(let p of pieces){p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.992;p.a+=p.spin;c.save();c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle=p.color;c.fillRect(-p.s/2,-p.s/2,p.s,p.s*.58);c.restore()}if(t-start<4500)requestAnimationFrame(tick);else c.clearRect(0,0,w,h)}requestAnimationFrame(tick)}
const remembered=savedProfile();if(remembered?.player&&remembered?.name&&remembered?.email)enterPlayer(remembered);else showLobby();musicState();
