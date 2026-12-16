(function(){
'use strict';
const $=id=>document.getElementById(id);
const C=window.SpeedFeetRegattaCore,H=window.SpeedFeetRegattaHost;
if(!C||!H)return;
const audio=window.SpeedFeetStartAudio.make(window);
const demo=window.SpeedFeetDemo,KEY=demo?'sf-beta-demo-brest-courses-v1':'sf-beta-courses-v1';
const panel=document.createElement('section'); panel.id='sf-race-panel'; panel.className='sf-panel';
const heading=$('navHeading');const headingLabel=document.createElement('div');headingLabel.className='sf-heading';headingLabel.innerHTML='<small>CAP GPS</small>';headingLabel.append(heading);$('navSpeedRefresh').after(headingLabel);
$('navWindRefresh').hidden=true;
$('navWindRefresh').after(panel);
$('navigationOptionsModal')?.querySelector('.modalContent')?.insertAdjacentHTML('beforeend','<button id="sf-mode" class="secondaryButton sf-mode" type="button">Passer en mode régate</button>');
const carto=$('btnWind').cloneNode(false);carto.id='sf-carto';carto.innerHTML='<span aria-hidden="true">⌖</span><strong>RÉGATE</strong>';$('btnWind').replaceWith(carto);
const navMenu=$('navigationOptionsModal').querySelector('.modalContent');
navMenu.insertAdjacentHTML('beforeend','<button id="sf-courses" class="secondaryButton sf-menu-extra" type="button" hidden>Choisir le parcours</button><button id="sf-nav-prefs" class="secondaryButton sf-menu-extra" type="button">Réglages régate</button>');
$('settingsPage')?.querySelector('#btnSaveSettings')?.insertAdjacentHTML('afterend','<button id="sf-settings-prefs" class="secondaryButton fullWidthAction" type="button">Réglages régate</button>');
if(demo)navMenu.insertAdjacentHTML('beforeend','<button id="sf-demo-toggle" class="secondaryButton sf-menu-extra" type="button">DÉMO · Lancer l’approche</button><button id="sf-demo-line" class="secondaryButton sf-menu-extra" type="button" hidden>Effacer la ligne de démo</button>');
const mark=$('btnMarker').cloneNode(true);$('btnMarker').replaceWith(mark);mark.id='sf-marker';
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const overlays=document.createElement('div');
overlays.innerHTML=`
<dialog id="sf-map-dialog" class="sf-full">
 <div id="sf-map" class="sf-map" aria-label="Carte GPS plein écran"></div>
 <div id="sf-wind-guide" class="sf-wind-guide" aria-hidden="true" hidden></div>
 <button id="sf-wind-indicator" class="sf-wind-indicator" type="button" aria-label="Régler l’axe du vent" aria-expanded="false" aria-describedby="sf-wind-description"><svg viewBox="0 0 40 40" aria-hidden="true"><path class="sf-wind-flow" d="M12 32V10 M20 36V4 M28 28V12"/><path class="sf-wind-tip" d="m17 9 3-5 3 5"/></svg><span id="sf-wind-value">Vent</span></button>
 <div id="sf-wind-hint" class="sf-wind-hint" hidden><span>Indique d’où vient le vent.</span><button id="sf-wind-dial" class="sf-wind-dial" type="button" aria-label="Rose du vent. Touche ou fais glisser vers sa provenance."><span>N</span><span>E</span><span>S</span><span>O</span><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 31V8M15 15l5-7 5 7"/></svg></button><button id="sf-hide-wind" type="button" hidden>Masquer</button></div><div id="sf-wind-description" class="sf-sr">Un appui ouvre la rose du vent. Maintenir puis tourner et relâcher règle directement l’axe. Au clavier : utiliser les flèches.</div>
 <header><button id="sf-close-map" type="button" aria-label="Retour au cadran">✕</button><div class="sf-map-speed"><small>Vitesse GPS</small><b id="sf-map-top">— nd</b><time id="sf-map-time">—</time></div><button id="sf-map-orient" type="button" aria-pressed="false">Nord en haut</button></header>
 <div id="sf-map-cursor" class="sf-map-cursor" aria-hidden="true" hidden><svg viewBox="0 0 32 32"><path d="M16 3 26 27 16 22 6 27Z"/></svg></div>
 <aside><div class="sf-map-foot"><select id="sf-map-layer" aria-label="Fond de carte"><option value="photo">Photo IGN</option><option value="plan">Plan IGN</option><option value="schematic">Schéma GPS</option></select></div><div id="sf-map-caption">Schéma GPS · pas une carte marine</div></aside>
</dialog>
<dialog id="sf-prefs-dialog" class="sf-dialog"><header><b>Réglages régate</b><button id="sf-prefs-close" type="button" aria-label="Fermer">×</button></header>
 <label class="sf-checkbox"><input id="sf-auto" type="checkbox"> Passer automatiquement à la bouée suivante</label>
 <label>Rayon autour de la bouée (m)<input id="sf-radius" type="number" min="10" max="200" step="1" inputmode="numeric"></label>
 <p>En course uniquement, après deux points GPS fiables. La proximité ne valide pas le contournement de la bouée.</p>
 <button id="sf-prefs-save" class="sf-primary" type="button">Enregistrer</button><p id="sf-prefs-msg" role="status"></p>
</dialog>
<dialog id="sf-course-dialog" class="sf-dialog"><header><b>Parcours</b><button id="sf-close-course" type="button" aria-label="Fermer">×</button></header>
 <p>Choisir ou modifier le parcours ne change ni la ligne ni le chrono.</p>
 <div class="sf-row"><select id="sf-course-select" aria-label="Parcours enregistré"></select><button id="sf-course-use" type="button">Utiliser</button></div>
 <div class="sf-row"><button id="sf-course-edit" type="button">Modifier une copie</button><button id="sf-course-new" type="button">Nouveau</button><button id="sf-course-none" type="button">Sans parcours</button></div>
 <section id="sf-editor" hidden>
   <label>Nom du parcours <input id="sf-course-name" maxlength="50" placeholder="Parcours 4"></label>
   <p>Ajoute des points sur le schéma, au GPS ou avec leurs coordonnées, puis ajuste l’ordre.</p>
   <div id="sf-edit-map" class="sf-map"></div>
   <div id="sf-waypoint-list"></div>
   <div class="sf-row"><input id="sf-lat" type="number" step="any" placeholder="Latitude" aria-label="Latitude"><input id="sf-lon" type="number" step="any" placeholder="Longitude" aria-label="Longitude"><button id="sf-add-ll" type="button">Ajouter</button></div>
   <div class="sf-row"><button id="sf-add-gps" type="button">Ajouter ici (GPS)</button><button id="sf-save-course" class="sf-primary" type="button">Enregistrer et utiliser</button></div>
 </section><div id="sf-course-msg" class="sf-msg" role="status"></div>
</dialog>
<dialog id="sf-marker-dialog" class="sf-dialog"><header><b>Marqueur</b><button id="sf-close-marker" type="button" aria-label="Fermer">×</button></header>
 <div id="sf-finish-row" class="sf-row" hidden><button id="sf-finish-round" class="sf-primary" type="button">Finir cette manche</button></div>
 <div id="sf-next-row" class="sf-row" hidden><button id="sf-mark-next" class="sf-primary" type="button">Bouée suivante</button></div>
 <div class="sf-row"><button id="sf-normal-marker" type="button">Autres marqueurs</button></div>
 <label>Nouvelle force, facultatif (nd) <input id="sf-wind-force" type="number" min="0" max="100" step="0.5" inputmode="decimal" placeholder="Sans chiffre"></label>
 <div class="sf-row"><button id="sf-wind-up" type="button">Vent monté</button><button id="sf-wind-down" type="button">Vent baissé</button></div><div id="sf-wind-msg" role="status"></div>
</dialog>`;
document.body.append(overlays);
let courses=[];
try{courses=JSON.parse(localStorage.getItem(KEY)||'[]').map(C.cleanCourse).filter(Boolean);}catch{}
if(demo&&courses.length===0)courses=demo.courses.map(C.cleanCourse);
let draft=null,zoom=1,sim=false,simWind=270,voice=null,voiceWanted=false,voiceStatus='',voiceSnapshot=null,lastKey='',lastMapKey='',editTransform=null,uiMessage='',msgUntil=0,undo=null,lastNavId=null;
let photo=null,mini=null,mapLayer="photo",photoFit=false,photoStatus="",miniStatus="",audioHint="",touchUntil=0,miniKey='',orientation='north',overview=false,rotation=0,mapFollow=false,lastBoatHeading=null;
const PREFS=KEY+'-prefs';
let prefs={auto:false,radius:30},arrival=null,cadranLayout='carte';
let windGrab=null,skipWindClick=0;
const normAngle=x=>((x%360)+360)%360;
try{const stored=JSON.parse(localStorage.getItem(PREFS));if(stored){if(Number.isInteger(stored.radius)&&stored.radius>=10&&stored.radius<=200)prefs={auto:stored.auto===true,radius:stored.radius};orientation=stored.orientation==='gps'?'gps':'north';cadranLayout=stored.cadranLayout==='instruments'?'instruments':'carte';}}catch{}
function persistPrefs(){try{localStorage.setItem(PREFS,JSON.stringify({...prefs,orientation,cadranLayout}));return true;}catch{return false;}}
const miniHost=document.createElement('section');miniHost.id='sf-mini-shell';miniHost.hidden=true;
miniHost.innerHTML='<div id="sf-mini-map" class="sf-map" aria-label="Aperçu de la carte"></div><button id="sf-mini-open" type="button" aria-label="Agrandir la carte">⤢</button><span id="sf-mini-caption"></span>';
const layoutGrip=document.createElement('button');layoutGrip.id='sf-layout-grip';layoutGrip.type='button';layoutGrip.className='sf-layout-grip';layoutGrip.hidden=true;
panel.before(miniHost,layoutGrip);
function refreshLayout(){
 $('navigationPage').dataset.sfLayout=cadranLayout;
 layoutGrip.innerHTML='<span class="sf-grip-line" aria-hidden="true"></span>';
 layoutGrip.setAttribute('aria-label',cadranLayout==='carte'?'Tirer vers le haut ou toucher pour agrandir les instruments':'Tirer vers le bas ou toucher pour agrandir la carte');
 layoutGrip.setAttribute('aria-pressed',String(cadranLayout==='instruments'));
}
function setLayout(next){if(cadranLayout!==next){cadranLayout=next;refreshLayout();persistPrefs();}}
refreshLayout();
let gripStart=null,skipGripClick=0;
function liveGrip(y){
 if(!gripStart)return;
 const page=$('navigationPage');
 const mix=Math.max(0,Math.min(1,gripStart.mix+(gripStart.y-y)/gripStart.range));
 page.style.setProperty('--sf-grip-size',(gripStart.max-(gripStart.max-gripStart.min)*mix)+'px');
 page.style.setProperty('--sf-grip-mix',mix.toFixed(3));
 page.classList.add('sf-grip-dragging');
}
function beginGrip(y,id){
 const vh=document.documentElement.clientHeight;
 const min=Math.max(128,Math.min(255,vh*.24)),max=Math.max(225,Math.min(480,vh*.39));
 gripStart={id,y,min,max,range:Math.max(32,max-min),mix:cadranLayout==='carte'?0:1};
}
function endGrip(y,id,cancel=false){
 if(gripStart?.id!==id)return;
 const delta=y-gripStart.y,n=$('navigationPage');
 gripStart=null;n.classList.remove('sf-grip-dragging');n.style.removeProperty('--sf-grip-size');n.style.removeProperty('--sf-grip-mix');
 if(!cancel&&Math.abs(delta)>15){skipGripClick=Date.now()+450;setLayout(delta<0?'instruments':'carte');}
}
layoutGrip.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||!e.isPrimary||e.button!==0)return;beginGrip(e.clientY,e.pointerId);layoutGrip.setPointerCapture(e.pointerId);});
layoutGrip.addEventListener('pointermove',e=>{if(gripStart?.id===e.pointerId)liveGrip(e.clientY);});
layoutGrip.addEventListener('pointerup',e=>endGrip(e.clientY,e.pointerId));
layoutGrip.addEventListener('pointercancel',e=>endGrip(e.clientY,e.pointerId,true));
layoutGrip.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;e.preventDefault();const p=e.changedTouches[0];beginGrip(p.clientY,'t'+p.identifier);},{passive:false});
layoutGrip.addEventListener('touchmove',e=>{for(const p of e.changedTouches){if(gripStart?.id==='t'+p.identifier){e.preventDefault();liveGrip(p.clientY);break;}}},{passive:false});
for(const type of ['touchend','touchcancel'])layoutGrip.addEventListener(type,e=>{for(const p of e.changedTouches){if(gripStart?.id==='t'+p.identifier){e.preventDefault();endGrip(p.clientY,'t'+p.identifier,type==='touchcancel');break;}}},{passive:false});
layoutGrip.onclick=e=>{if(e.detail!==0&&Date.now()<skipGripClick)return;setLayout(cadranLayout==='carte'?'instruments':'carte');};

const nav=()=>H.active;
function state(make=false){const n=nav();if(!n)return null;if(!n.regatta&&make)n.regatta={mode:'balade',phase:'ready',ends:{},side:null,duration:300,startAt:null,course:null,leg:0,events:[],roundNumber:1,rounds:[]};return n.regatta||null;}
const phase=s=>s?.mode==='regate'?(s.phase==='race'?'race':'pre'):'balade';
function event(type, extra={}){const s=state(true);if(!s)return;s.events??=[];s.events.push({type,at:new Date().toISOString(),...extra});}
function save(){H.checkpoint();lastKey='';lastMapKey='';paint(true);}
const lastPoint=()=>nav()?.track?.at(-1);
function currentFix(limit=15){const p=lastPoint();return nav()?.gpsStatus==='active'&&C.fix(p,Date.now(),limit)?p:null;}
const pos=(p)=>({latitude:p.latitude,longitude:p.longitude,accuracy:p.accuracy,timestamp:p.timestamp});
const START_ENDS_KEY=KEY+'-start-ends-v1',startEndNames=['pin','committee'];
function localStartDay(value=new Date()){
 if(value===null||value==='')return null;
 const d=new Date(value);
 return Number.isFinite(d.getTime())?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):null;
}
function currentDayEnds(ends,day){
 return Object.fromEntries(startEndNames.filter(k=>{
  const p=ends?.[k];
  return C.ok(p)&&Number.isFinite(p.accuracy)&&p.accuracy>=0&&p.accuracy<=15&&typeof p.timestamp==='string'&&localStartDay(p.timestamp)===day;
 }).map(k=>[k,pos(ends[k])]));
}
function readStartEnds(day){
 try{const row=JSON.parse(localStorage.getItem(START_ENDS_KEY));return row?.day===day?currentDayEnds(row.ends,day):null;}catch{return null;}
}
function writeStartEnds(s,day=localStartDay()){
 try{localStorage.setItem(START_ENDS_KEY,JSON.stringify({day,ends:currentDayEnds(s.ends,day)}));}catch{}
}
function carryStartEnds(s){
 if(!s||s.mode!=='regate'||s.phase!=='ready')return false;
 const day=localStartDay();if(s.endsDay===day)return false;
 const stored=readStartEnds(day),own=currentDayEnds(s.ends,day);
 s.ends={...stored,...own};
 if(demo&&stored===null&&!Object.keys(own).length){
  const timestamp=new Date().toISOString();
  s.ends=Object.fromEntries(startEndNames.map(k=>[k,{...demo.ends[k],timestamp}]));
 }
 s.endsDay=day;undo=null;writeStartEnds(s,day);return true;
}

function note(x){uiMessage=x;msgUntil=Date.now()+4200;lastKey='';paint(true);}
function routeState(){const s=state(true);return {s,points:s?.course?.points||[]};}
const met=m=>m>=1852?(m/1852).toLocaleString('fr-FR',{maximumFractionDigits:2})+' NM':Math.round(m)+' m';
const angleText=n=>String(Math.round(n)%360).padStart(3,'0')+'°';
const timeText=n=>n==null?'—:—':String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const fmtGPS=n=>Number.isFinite(n)?n.toFixed(5):'';
function modeSwitch(){
 if(!nav())return;
 const s=state(true);H.closeMenus();
 if(s.mode==='regate'){
   if(s.phase==='countdown'&&!confirm('Revenir en balade arrête le chrono. Continuer ?'))return;
   s.mode='balade';s.phase='ready';s.startAt=null;stopVoice();event('mode',{mode:'balade'});
 }else{
   s.mode='regate';s.phase='ready';s.startAt=null;s.leg=0;arrival=null;event('mode',{mode:'regate'});
   if(demo&&!s.demoBrestSeeded){
    s.demoBrestSeeded=true;
    if(!s.course)s.course=C.cleanCourse(demo.courses[0]);
   }
   carryStartEnds(s);
 }
 save();
}
function pointEnd(which,p=currentFix()){
 const s=state();if(phase(s)!=='pre')return false;
 carryStartEnds(s);
 if(!p||!C.fix(p,Date.now())||nav()?.gpsStatus!=='active'){note('GPS insuffisant : attends une position récente à ±15 m ou mieux.');return false;}
 const old=s.ends[which],other=s.ends[which==='committee'?'pin':'committee'];
 if(other&&C.range(other,p).meters<5){note('Les deux points sont à moins de 5 m. Vérifie le côté pointé.');return false;}
 undo={which,old};s.ends[which]=pos(p);writeStartEnds(s);event('endpoint',{which,position:pos(p)});save();
 note((which==='committee'?'Comité':'Bouée')+' enregistré · GPS ±'+Math.round(p.accuracy)+' m');
 return true;
}
function armStartAudio(){
 audioHint='';
 audio.arm().then(ok=>{if(!ok)audioHint='Son indisponible : touche « Tester le son ».';});
}
function start(){const s=state();if(phase(s)!=='pre')return;armStartAudio();s.startAt=Date.now()+s.duration*1000;s.phase='countdown';audio.reset();event('timer-start',{startAt:s.startAt,duration:s.duration});save();}
function sync(){const s=state(),next=C.nearestMinute(s?.startAt);if(s?.phase!=='countdown'||!next)return;armStartAudio();s.startAt=next;audio.reset();event('timer-sync',{startAt:next});save();note('Recalé à '+timeText(C.left(next)));}
function markNext(method='manual',p=null){
 const {s,points}=routeState();const target=points[s?.leg];if(!target||phase(s)!=='race')return false;
 event('waypoint',{index:s.leg,name:target.name,method,position:p?pos(p):null});
 s.leg++;arrival=null;save();note(target.name+(method==='auto'?' · proximité GPS':' · marquée'));
 return true;
}
function autoWaypoint(s,p,now){
 const target=s?.course?.points?.[s.leg];
 if(!prefs.auto||phase(s)!=='race'||!target){arrival=null;return;}
 const key=JSON.stringify([s.course.id,s.leg,s.roundNumber,target.latitude,target.longitude]);
 if(arrival?.key!==key)arrival={key};
 const result=C.proximity(arrival,p,target,prefs.radius,now);
 arrival={...result.state,key};
 if(result.advance){arrival.stamp=p.timestamp;return p;}
}
function finishRound(){
 arrival=null;
 const s=state(),n=nav(),p=currentFix(25);
 if(!n)return;
 const round=C.finishRound(s);if(!round)return;
 n.markers??=[];
 n.markers.push({type:'race-finish',name:'Fin de manche '+round.number,timestamp:round.endedAt,position:p?pos(p):null});
 audio.reset();stopVoice();undo=null;carryStartEnds(s);
 event('race-finish',{round:round.number});$('sf-marker-dialog').close();save();
 note('Manche '+round.number+' terminée. Tu peux repointer Comité et Bouée pour la suivante.');
}
function countdownTick(s){
 if(s?.mode!=='regate'||s.phase!=='countdown')return;
 audio.tick(s.startAt,Date.now(),!document.hidden);
 if(C.left(s.startAt)===0){s.phase='race';stopVoice();event('start',{startAt:s.startAt});H.checkpoint();lastKey='';}
}
function startEndButton(key,label,isSet,icon){
 return '<button class="sf-start-point'+(isSet?' sf-pointed':'')+'" type="button" data-act="'+key+'" aria-label="'+(isSet?'Repointer ':'Pointer ')+label+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icon+'"/></svg></button>';
}
function startRay(x,y,dx,dy){
 let begin=0,end=Infinity;
 for(const [v,d,min,max] of [[x,dx,12,388],[y,dy,13,143]]){
  if(Math.abs(d)<1e-8){if(v<min||v>max)return '';continue;}
  const lo=(min-v)/d,hi=(max-v)/d;begin=Math.max(begin,Math.min(lo,hi));end=Math.min(end,Math.max(lo,hi));
 }
 return end>begin&&Number.isFinite(end)?'<path class="sf-start-ray" d="M'+(x+begin*dx)+' '+(y+begin*dy)+'L'+(x+end*dx)+' '+(y+end*dy)+'"/>':'';
}
function startDiagram(s,p,projection){
 const a=s.ends.pin,b=s.ends.committee,f=C.line(a,b,p),x0=58,x1=342,y0=78,ky=1.16;
 const lineStyle=a&&b?'sf-start-line':'sf-start-line sf-start-unset';
 let scale='',boat='';
 for(const side of [-1,1])for(const m of [10,25,50]){
  const y=y0+side*m*ky;
  scale+='<path d="M29 '+y+'h8"/><text x="25" y="'+(y+3)+'" text-anchor="end">'+m+' m</text>';
 }
 if(f){
  const kx=(x1-x0)/f.length,trueX=x0+f.along*kx,trueY=y0+f.across*ky;
  const x=Math.min(388,Math.max(12,trueX)),y=Math.min(y0+50*ky,Math.max(y0-50*ky,trueY));
  const rel=C.offset(a,b),d=Number.isFinite(p.heading)?p.heading*Math.PI/180-Math.atan2(rel.x,rel.y):null;
  const rotation=d===null?null:Math.atan2(kx*Math.cos(d),ky*Math.sin(d))*180/Math.PI;
  if(d!==null&&projection&&projection.status!=='missing'&&projection.status!=='no-course')boat+=startRay(trueX,trueY,kx*Math.cos(d),-ky*Math.sin(d));
  if(projection?.status==='crossing'){
   const aim=x0+(x1-x0)*(1-projection.target/f.length);
   boat+='<circle class="sf-aim" cx="'+aim+'" cy="'+y0+'" r="4"/>';
  }
  boat+='<circle class="sf-halo" cx="'+x+'" cy="'+y+'" r="10"/>'+(rotation===null?'<circle class="sf-boat" cx="'+x+'" cy="'+y+'" r="5"/>':'<path class="sf-boat" transform="translate('+x+' '+y+') rotate('+rotation+')" d="M0 -8L-5 6L0 3L5 6Z"/>');
 }
 return '<div class="sf-start-graphic"><svg class="sf-start-geometry" viewBox="0 0 400 156" preserveAspectRatio="none" role="img" aria-label="Schéma de départ : bouée à gauche, comité à droite"><g class="sf-start-scale">'+scale+'</g><path class="'+lineStyle+'" d="M'+x0+' '+y0+'H'+x1+'"/></svg>'+
 startEndButton('pin','Bouée',a,'M4 20h16m-6 0v-6a2 2 0 0 0-4 0v6m2-8V5m-2 0h4')+
 startEndButton('committee','Comité',b,'M3 15h18l-3 5H6zm9 0V4m0 1h7l-4 3 4 3h-7')+'<svg class="sf-start-track" viewBox="0 0 400 156" preserveAspectRatio="none" aria-hidden="true">'+boat+'</svg></div>';
}
function crossingPanel(proj,remaining){
 const d=proj?.status!=='missing'&&Number.isFinite(proj?.distance)?met(proj.distance):'—';
 const cross=proj?.status==='crossing';
 const explanation=(!proj||proj.status==='missing')?'Pointe les deux extrémités et attends le GPS.':proj.status==='no-course'?'Il faut avancer pour estimer la route.':proj.status==='parallel'?'Ta route longe la ligne.':proj.status==='away'?'Ta route ne va pas vers la ligne.':proj.status==='outside'?'Ta route passe en dehors des deux extrémités.':met(proj.travel)+' à parcourir sur ta route actuelle.';
 let status='';const timing=C.startTiming(proj,remaining);
 if(timing){const n=Math.max(1,Math.round(Math.abs(timing.spare)));
  if(timing.status==='go')status='<div class="sf-go sf-go-now"><strong>À l’heure</strong><small>Estimation · garde ce cap et cette vitesse</small></div>';
  if(timing.status==='early')status='<div class="sf-go"><strong>En avance</strong><small>≈ '+n+' s avant le top</small></div>';
  if(timing.status==='late')status='<div class="sf-go"><strong>En retard</strong><small>≈ '+n+' s après le top</small></div>';
  if(timing.status==='uncertain')status='<div class="sf-go"><strong>Estimation indisponible</strong><small>'+(proj.nearEnd?'Passage trop près d’une extrémité':'Précision GPS insuffisante pour le top')+'</small></div>';
 }
 return '<div class="sf-approach"><div><small>Distance à la ligne</small><b>'+d+'</b></div><div><small>Pour couper la ligne</small><b>'+(cross?'≈ '+timeText(Math.max(1,Math.round(proj.seconds))):'—')+'</b></div></div><p class="sf-sub">'+explanation+'</p>'+status;
}
function nextSummary(s,p){
 const points=s?.course?.points??[];const point=points[s?.leg??0];const r=C.range(p,point);
 if(!point)return '<p class="sf-sub">'+(points.length?'Toutes les marques ont été notées.':'Aucun parcours. Choisis-le avec le bouton Régate.')+'</p>';
 return '<div class="sf-leg"><div><small>'+esc(point.name)+'</small><b>'+(r?met(r.meters):'—')+'</b></div><div><small>Direction GPS</small><b>'+(r?angleText(r.bearing):'—')+'</b></div></div>';
}
function mapPiece(s,full=false,editing=false){
 const p=currentFix(25),n=nav(),pts=editing?draft?.points??[]:s?.course?.points??[],ends=s?.ends||{};
 const track=editing||!full?[]:(n?.track??[]).slice(-180).filter((_,i)=>i%3===0);
 const route=[p,ends.committee,ends.pin,...pts,...track].filter(C.ok);
 const base=route[0]??demo?.base??null;
 if(!base){if(editing)editTransform=null;return '<div class="sf-blank">Pas de position ni de parcours. Ajoute une coordonnée pour commencer.</div>';}
 const W=420,V=full||editing?345:185;
 const a=full?rotation*Math.PI/180:0,turn=v=>({x:v.x*Math.cos(a)-v.y*Math.sin(a),y:v.x*Math.sin(a)+v.y*Math.cos(a)});
 const xy=route.map(p=>turn(C.offset(base,p)));const minX=Math.min(...xy.map(a=>a.x)),maxX=Math.max(...xy.map(a=>a.x)),minY=Math.min(...xy.map(a=>a.y)),maxY=Math.max(...xy.map(a=>a.y));
 const k=Math.min((W-70)/Math.max(180,maxX-minX),(V-55)/Math.max(180,maxY-minY))*(full?zoom:1);
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 const xyOf=a=>{const b=turn(C.offset(base,a));return [W/2+(b.x-cx)*k,V/2-(b.y-cy)*k];};
 if(editing)editTransform={W,V,convert:(x,y)=>C.position(base,cx+(x-W/2)/k,cy-(y-V/2)/k)};
 const seq=(route)=>route.map(q=>xyOf(q).join(',')).join(' ');
 let svg='<svg class="sf-course-map" viewBox="0 0 '+W+' '+V+'" role="img" aria-label="Schéma du parcours GPS">';
 for(let a=35;a<W;a+=35)svg+='<path d="M'+a+' 0V'+V+'" class="sf-gridline"/>';
 for(let a=35;a<V;a+=35)svg+='<path d="M0 '+a+'H'+W+'" class="sf-gridline"/>';
 if(track.length>1)svg+='<polyline class="sf-track" points="'+seq(track)+'"/>';
 if(ends.committee&&ends.pin)svg+='<polyline class="sf-start-line" points="'+seq([ends.committee,ends.pin])+'"/>';
 if(pts.length>1)svg+='<polyline class="sf-route" points="'+seq(pts)+'"/>';
 pts.forEach((v,i)=>{const [x,y]=xyOf(v);svg+='<circle class="'+(i===(s?.leg??0)?'sf-mark-active':'sf-mark')+'" cx="'+x+'" cy="'+y+'" r="8"/><text x="'+x+'" y="'+(y+3.4)+'" text-anchor="middle">'+(i+1)+'</text>';
 if(full&&sim&&i>0){const prev=pts[i-1],[a,b]=xyOf(prev),g=C.range(prev,v);svg+='<text x="'+((x+a)/2+7)+'" y="'+((y+b)/2-5)+'">'+Math.round(C.angle(g.bearing,simWind))+'°</text>'; }});

 if(p){const [x,y]=xyOf(p);svg+='<circle class="sf-halo" cx="'+x+'" cy="'+y+'" r="12"/><path class="sf-boat" transform="translate('+x+' '+y+') rotate('+(Number.isFinite(p.heading)?p.heading-(full?rotation:0):0)+')" d="M0 -9L-6 7L0 4L6 7Z"/>';}
 return svg+'</svg>';
}
function renderPanel(s,m,p){
 if(m==='balade')return '';
 if(m==='race')return nextSummary(s,p);
 const nav=H.active,projection=C.predictCrossing(s.ends.committee,s.ends.pin,p,nav?.currentSpeedKn,p?.heading);
 const tick=C.left(s.startAt),running=s.phase==='countdown';
 return '<div class="sf-start-face"><div class="sf-timer" aria-label="Temps avant le départ">'+timeText(running?tick:s.duration)+'</div><button class="sf-start-map" type="button" data-act="map" aria-label="Agrandir la carte">⤢</button>'+
 startDiagram(s,p,projection)+'</div>'+
 crossingPanel(projection,running?Math.max(0,(s.startAt-Date.now())/1000):null)+
 '<div class="sf-row sf-start-actions">'+(running?'<button data-act="sync" class="sf-primary" type="button">Recaler</button><button data-act="reset" type="button">Arrêter</button>':'<label class="sf-sr" for="sf-duration">Durée du chrono</label><select id="sf-duration"><option value="300"'+(s.duration===300?' selected':'')+'>5 min</option><option value="240"'+(s.duration===240?' selected':'')+'>4 min</option><option value="180"'+(s.duration===180?' selected':'')+'>3 min</option><option value="120"'+(s.duration===120?' selected':'')+'>2 min</option><option value="60"'+(s.duration===60?' selected':'')+'>1 min</option></select><button data-act="start" class="sf-primary" type="button">Lancer le chrono</button>')+'</div>'+
 '<div class="sf-row sf-secondary">'+(audio.supported?'<button data-act="audio" type="button">Tester le son</button>':'')+(undo?'<button data-act="undo" type="button">Annuler le pointage</button>':'')+
 (('SpeechRecognition'in window||'webkitSpeechRecognition'in window)&&!demo?'<button data-act="voice" type="button">'+(voiceWanted?'Couper le micro':'Micro (essai)')+'</button>':'')+
 '</div>'+(audioHint?'<p class="sf-sub">'+esc(audioHint)+'</p>':'')+(voiceStatus?'<p class="sf-sub">'+esc(voiceStatus)+'</p>':'');
}
function demoLabel(){return demo.finished?'DÉMO · Approche terminée':demo.paused?(demo.elapsedSeconds<1?'DÉMO · Lancer l’approche':'DÉMO · Reprendre'):'DÉMO · Pause';}
function paint(force=false){
 const n=nav();if(lastNavId!==n?.id){lastBoatHeading=null;demo?.bindNavigation(n?.id);lastNavId=n?.id;undo=null;stopVoice();audio.reset();lastKey='';}
 panel.hidden=!n||!H.visible;miniHost.hidden=!n||!H.visible;layoutGrip.hidden=true;if(!n){stopMini();stopVoice();if($('sf-map-dialog').open)$('sf-map-dialog').close();if($('sf-course-dialog').open)$('sf-course-dialog').close();return;}
 const s=state(),now=Date.now(),p=currentFix(25);
 if(carryStartEnds(s)){H.checkpoint();lastKey='';}
 countdownTick(s);const m=phase(s);
 const arrived=autoWaypoint(s,p,now);
 if(arrived){markNext('auto',arrived);return;}
 miniHost.hidden=!H.visible||m==='pre';layoutGrip.hidden=miniHost.hidden;
 if(demo){
  const button=$('sf-demo-toggle'),line=$('sf-demo-line');
  button.textContent=demoLabel();button.disabled=demo.finished;
  line.hidden=m!=='pre'||s.phase!=='ready';
  line.textContent=s?.ends?.pin||s?.ends?.committee?'Effacer la ligne de démo':'Rétablir la ligne de démo';
 }
 $('sf-courses').hidden=m==='balade';
 $('sf-next-row').hidden=m!=='race'||!s?.course?.points?.[s.leg];
 if(!miniHost.hidden&&!$('sf-map-dialog').open)paintMini(s,n,p);
 else if(miniHost.hidden&&mini)stopMini();

 $('navigationPage').dataset.sfPhase=m;$('sf-mode').textContent=m==='balade'?'Passer en mode régate':'Revenir en balade';
 const key=JSON.stringify([n.id,m,p?.timestamp,s?.phase,s?.startAt,C.left(s?.startAt,now),s?.course?.id,s?.leg,s?.endsDay,demo?.paused,demo?.finished,audioHint,voiceStatus,msgUntil>now?uiMessage:'']);
 if((force||key!==lastKey)&&Date.now()>touchUntil&&!panel.contains(document.activeElement?.closest('select, input'))){const focused=panel.contains(document.activeElement)?document.activeElement.dataset.act:null;
   panel.innerHTML=renderPanel(s,m,p)+(msgUntil>now?'<div class="sf-msg" role="status">'+esc(uiMessage)+'</div>':'');
   if(focused)panel.querySelector('[data-act="'+focused+'"]')?.focus({preventScroll:true});
   panel.hidden=!panel.innerHTML||!H.visible;panel.classList.toggle('sf-empty',!panel.innerHTML);lastKey=key;
 }
 if($('sf-map-dialog').open){
  $('sf-map-top').textContent=p?Number(n.currentSpeedKn||0).toFixed(1)+' nd':'— nd';
  $('sf-map-time').textContent=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  if(p&&Number(n.currentSpeedKn)>=1&&Number.isFinite(p.heading))lastBoatHeading=p.heading;
  rotation=windGrab?.active?windGrab.rotation:(mapFollow?(lastBoatHeading??0):0);
  $('sf-map-orient').textContent=mapFollow?'Bateau en haut':'Nord en haut';
  $('sf-map-orient').setAttribute('aria-pressed',String(mapFollow));
  $('sf-map-cursor').hidden=!(mapFollow&&p);
  $('sf-map-cursor').classList.toggle('sf-cursor-no-heading',lastBoatHeading===null);
  drawWind();
  const k=JSON.stringify([n.id,p?.timestamp,rotation,overview,mapFollow,zoom,sim,simWind,s?.course?.id,s?.leg,s?.ends,mapLayer,photoStatus,navigator.onLine]);
  if(force||k!==lastMapKey){
   paintPhoto(s,n,p,rotation);
   lastMapKey=k;
  }
  const msg={live:mapLayer==='plan'?'Plan IGN':'Photo IGN',loading:'IGN en chargement','preview-loading':'Aperçu IGN · chargement','preview':'Aperçu IGN hors ligne',unavailable:'IGN indisponible · schéma GPS'};
  const desc=mapLayer==='schematic'?'Schéma GPS':(msg[photoStatus]||'IGN en chargement');
  const area=demo?'Démo Brest':(!p&&!s?.course?.points?.length&&!s?.ends?.committee&&!s?.ends?.pin)?'Aperçu Brest · GPS en attente':null;
  $('sf-map-caption').textContent=(area?area+' · ':'')+desc+(sim?' · Vent manuel '+simWind+'°':'')+' · pas une carte marine';
 }

}
panel.addEventListener('change',e=>{if(e.target.id==='sf-duration'){const s=state();if(s)s.duration=Number(e.target.value);H.checkpoint();}});
panel.addEventListener('pointerdown',e=>{if(e.target.closest('[data-act]'))touchUntil=Date.now()+1400;});
panel.addEventListener('pointercancel',()=>{touchUntil=0;});
panel.addEventListener('pointerup',()=>{touchUntil=Math.min(touchUntil,Date.now()+100);});
panel.addEventListener('click',e=>{const act=e.target.closest('[data-act]')?.dataset.act;touchUntil=0;const s=state();
 if(act==='map'){openMap();return;}
 if(!s)return;
 if(act==='committee'||act==='pin')pointEnd(act);
 else if(act==='audio'){audio.test().then(ok=>{audioHint=ok?'Bip de test envoyé. Si tu ne l’entends pas, vérifie le volume de l’iPhone.':'Son indisponible dans ce navigateur.';paint(true);});}
 else if(act==='start')start();
 else if(act==='sync')sync();
 else if(act==='reset'&&confirm('Arrêter le chrono ?')){s.phase='ready';s.startAt=null;stopVoice();event('timer-stop');save();}

 else if(act==='undo'&&undo){const u=undo;undo=null;if(u.old)s.ends[u.which]=u.old;else delete s.ends[u.which];writeStartEnds(s);event('endpoint-undo',{which:u.which});save();}
 else if(act==='voice'){if(voiceWanted)stopVoice();else if(confirm('Activer le micro jusqu’au départ ? La reconnaissance peut utiliser le service vocal du navigateur.'))beginVoice();lastKey='';paint(true);}
});
$('sf-mode').addEventListener('click',modeSwitch);
if(demo){
 $('sf-demo-toggle').onclick=()=>{demo.toggle();H.closeMenus();lastKey='';paint(true);};
 $('sf-demo-line').onclick=()=>{
  const s=state();if(phase(s)!=='pre'||s.phase!=='ready')return;
  const clear=Boolean(s.ends.pin||s.ends.committee),timestamp=new Date().toISOString();
  s.ends=clear?{}:{committee:{...demo.ends.committee,timestamp},pin:{...demo.ends.pin,timestamp}};
  s.endsDay=localStartDay();undo=null;writeStartEnds(s);H.closeMenus();save();
 };
}

function stopPhoto(){if(photo){photo.destroy();photo=null;}$('sf-map').classList.remove('sf-aerial');}
function stopMini(){if(mini){mini.destroy();mini=null;}miniKey='';miniStatus='';}
function mapData(s,n,p){const ends=s?.ends||{};return {boat:p,points:s?.course?.points??[],track:(n.track??[]).slice(-180).filter((x,i)=>i%3===0&&C.ok(x)),committee:ends.committee,pin:ends.pin,leg:s?.leg??0,online:navigator.onLine,brest:Boolean(demo)};}
function paintMini(s,n,p){
 const host=$('sf-mini-map');
 if(!mini){
  host.innerHTML='<div class="sf-aerial-inner"></div>';
  mini=window.SpeedFeetPhoto.create(host.firstElementChild,(status)=>queueMicrotask(()=>{
   if(!mini||miniStatus===status)return;
   miniStatus=status;host.classList.toggle('sf-show-fallback',status==='unavailable');
   miniKey='';paint();
  }),{compact:true});
  if(!mini){host.innerHTML=mapPiece(s);return;}
 }
 const k=JSON.stringify([n.id,p?.timestamp,s?.leg,s?.course?.id,s?.ends,mapLayer,navigator.onLine]);
 if(k===miniKey)return;
 host.classList.remove('sf-show-fallback');
 $('sf-mini-caption').textContent=mapLayer==='schematic'?'Schéma GPS':miniStatus==='unavailable'?'IGN indisponible · Schéma GPS':demo?'Démo · Rade de Brest':p?'': 'Aperçu Brest · GPS en attente';
 mini.refresh({...mapData(s,n,p),kind:mapLayer,follow:C.ok(p)});
 miniKey=k;
}
function paintPhoto(s,n,p,h){
 const host=$('sf-map');
 if(!photo){
  host.innerHTML='<div class="sf-aerial-inner"></div>';host.classList.add('sf-aerial');
  photo=window.SpeedFeetPhoto.create(host.firstElementChild,(status)=>queueMicrotask(()=>{
    if(!$('sf-map-dialog').open||photoStatus===status)return;
    photoStatus=status;lastMapKey='';paint();
  }));
  if(!photo){photoStatus='unavailable';host.innerHTML=mapPiece(s,true);return;}
  photoFit=true;
 }
 photo.refresh({...mapData(s,n,p),simWind:sim?simWind:null,kind:mapLayer,rotation:h??0,overview,follow:mapFollow},photoFit);
 photoFit=false;
}
function openMap(){
 if(!nav()||$('sf-map-dialog').open)return;
 overview=true;mapFollow=false;zoom=1;photoStatus='';$('sf-map-dialog').showModal();paint(true);
}
carto.addEventListener('click',()=>{if(!nav())return;if(phase(state())==='balade')modeSwitch();else openCourses();});
$('sf-mini-open').onclick=openMap;
$('sf-close-map').onclick=()=>$('sf-map-dialog').close();
$('sf-map-dialog').addEventListener('close',()=>{finishWind(false);hideWindHint();stopPhoto();lastMapKey='';miniKey='';paint(true);});
$('sf-map-layer').onchange=e=>{mapLayer=e.target.value;photoStatus='';lastMapKey='';miniKey='';paint(true);};
for(const name of ['online','offline'])window.addEventListener(name,()=>{photo?.retry();mini?.retry();lastMapKey=miniKey='';paint(true);});
$('sf-map-orient').onclick=()=>{
 mapFollow=!mapFollow;overview=false;lastMapKey='';paint(true);
};
const windButton=$('sf-wind-indicator'),windGuide=$('sf-wind-guide'),windHint=$('sf-wind-hint'),windDial=$('sf-wind-dial');
const windDirections=['N','NE','E','SE','S','SO','O','NO'];
function drawWind(){
 const editing=Boolean(windGrab?.active),angle=editing?windGrab.value:simWind;
 const set=sim||editing;
 windButton.classList.toggle('sf-wind-set',set);
 windButton.classList.toggle('sf-wind-editing',editing);
 windButton.style.setProperty('--sf-wind-angle',(set?normAngle(angle+180-rotation):0)+'deg');
 windDial.style.setProperty('--sf-wind-from',normAngle(angle-rotation)+'deg');
 $('sf-wind-value').textContent=set?windDirections[Math.round(angle/45)%8]+' '+angleText(angle):'Vent';
 windButton.setAttribute('aria-label',set?'Vent venant de '+angle+' degrés. Toucher ou maintenir pour régler.':'Régler l’axe du vent');
}
function hideWindHint(){windHint.hidden=true;windButton.setAttribute('aria-expanded','false');}
function showWindHint(){windHint.hidden=false;windButton.setAttribute('aria-expanded','true');$('sf-hide-wind').hidden=!sim;}
const pointerAngle=(x,y,cx,cy)=>Math.atan2(x-cx,cy-y)*180/Math.PI;
function finishWind(commit){
 const grab=windGrab;if(!grab)return;
 clearTimeout(grab.timer);windGrab=null;windGuide.hidden=true;
 if(commit){
  skipWindClick=Date.now()+650;
  if(grab.active&&grab.moved){sim=true;simWind=grab.value;hideWindHint();}
  else if(windHint.hidden)showWindHint();else hideWindHint();
 }
 if(typeof grab.id==='number'&&grab.el.hasPointerCapture(grab.id))grab.el.releasePointerCapture(grab.id);
 if($('sf-map-dialog').open)paint(true);
}
function beginWind(id,x,y,el,dial=false){
 if(windGrab)return;
 const r=el.getBoundingClientRect();
 const g=windGrab={id,el,x,y,active:false,dial,value:simWind,rotation};
 const arm=()=>{
  if(windGrab!==g)return;
  g.active=true;g.rotation=rotation;
  g.cx=dial?r.left+r.width/2:r.left-46;g.cy=r.top+r.height/2;
  g.baseline=pointerAngle(x,y,g.cx,g.cy);
  if(dial){moveWind(id,x,y);return;}
  hideWindHint();
  const screen=$('sf-map-dialog').getBoundingClientRect();
  windGuide.style.left=(g.cx-screen.left)+'px';windGuide.style.top=(g.cy-screen.top)+'px';
  windGuide.hidden=false;drawWind();
 };
 if(dial)arm();else g.timer=setTimeout(arm,330);
}
function moveWind(id,x,y){
 const g=windGrab;if(g?.id!==id)return;
 if(!g.active)return;
 if(Math.hypot(x-g.cx,y-g.cy)<12)return;
 const angle=pointerAngle(x,y,g.cx,g.cy),delta=angle-g.baseline;
 if(g.dial||Math.abs(normAngle(delta+180)-180)>=3)g.moved=true;
 g.value=Math.round(normAngle(g.dial?angle+g.rotation:simWind+delta))%360;drawWind();
}
function wireWind(el,dial){
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||!e.isPrimary||e.button!==0||windGrab)return;
  beginWind(e.pointerId,e.clientX,e.clientY,el,dial);el.setPointerCapture(e.pointerId);
 });
 el.addEventListener('pointermove',e=>moveWind(e.pointerId,e.clientX,e.clientY));
 el.addEventListener('pointerup',e=>{if(windGrab?.id===e.pointerId)finishWind(true);});
 for(const type of ['pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(windGrab?.id===e.pointerId)finishWind(false);});
 el.addEventListener('touchstart',e=>{
  if(e.touches.length!==1||windGrab)return;
  e.preventDefault();const p=e.changedTouches[0];beginWind('t'+p.identifier,p.clientX,p.clientY,el,dial);
 },{passive:false});
 el.addEventListener('touchmove',e=>{for(const p of e.changedTouches){if(windGrab?.id==='t'+p.identifier){e.preventDefault();moveWind('t'+p.identifier,p.clientX,p.clientY);break;}}},{passive:false});
 for(const type of ['touchend','touchcancel'])el.addEventListener(type,e=>{for(const p of e.changedTouches){if(windGrab?.id==='t'+p.identifier){e.preventDefault();finishWind(type==='touchend');break;}}},{passive:false});
 el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!windHint.hidden){e.preventDefault();e.stopPropagation();hideWindHint();windButton.focus();return;}
  const step=['ArrowLeft','ArrowDown'].includes(e.key)?-5:['ArrowRight','ArrowUp'].includes(e.key)?5:0;
  if(!step)return;e.preventDefault();sim=true;simWind=normAngle(simWind+step);$('sf-hide-wind').hidden=false;paint(true);
 });
}
wireWind(windButton,false);wireWind(windDial,true);
windButton.onclick=()=>{if(Date.now()<skipWindClick)return;if(windHint.hidden)showWindHint();else hideWindHint();};
$('sf-hide-wind').onclick=()=>{sim=false;hideWindHint();paint(true);windButton.focus();};
function openPrefs() {H.closeMenus();$('sf-auto').checked=prefs.auto;$('sf-radius').value=prefs.radius;$('sf-prefs-msg').textContent='';$('sf-prefs-dialog').showModal();}
$('sf-nav-prefs').onclick=openPrefs;
$('sf-settings-prefs')?.addEventListener('click',openPrefs);
$('sf-prefs-close').onclick=()=>$('sf-prefs-dialog').close();
$('sf-prefs-save').onclick=()=>{const radius=$('sf-radius').valueAsNumber;
 if(!Number.isInteger(radius)||radius<10||radius>200){$('sf-prefs-msg').textContent='Choisis un rayon de 10 à 200 m.';return;}
 prefs={auto:$('sf-auto').checked,radius};arrival=null;const kept=persistPrefs();$('sf-prefs-dialog').close();
 if(nav())note(kept?'Réglages régate enregistrés.':'Stockage indisponible : réglage temporaire.');
};
function renderCourses(){const select=$('sf-course-select'),previous=state()?.course?.id||select.value;
 select.replaceChildren(new Option('Choisir un parcours…',''),...courses.map(c=>new Option(c.name,c.id)));select.value=previous||'';
}
function setRoute(c){const s=state(true);if(!s)return;s.course=c?C.cleanCourse(c):null;s.leg=0;arrival=null;event('course',{name:s.course?.name??null});save();$('sf-course-dialog').close();}
function editorDraw(){
 $('sf-editor').hidden=!draft;if(!draft)return;
 $('sf-edit-map').innerHTML=mapPiece(state(),false,true);
 $('sf-waypoint-list').innerHTML=draft.points.map((p,i)=>'<div class="sf-point-row"><span>'+esc(p.name)+' · '+fmtGPS(p.latitude)+', '+fmtGPS(p.longitude)+'</span><button aria-label="Monter la marque '+(i+1)+'" type="button" data-i="'+i+'" data-op="up">↑</button><button aria-label="Descendre la marque '+(i+1)+'" type="button" data-i="'+i+'" data-op="down">↓</button><button aria-label="Supprimer la marque '+(i+1)+'" type="button" data-i="'+i+'" data-op="del">×</button></div>').join('');
}
function editCourse(copy){draft={points:copy?.points.map(x=>({...x}))??[]};$('sf-course-name').value=copy?copy.name+' (copie)':'';$('sf-course-msg').textContent='';editorDraw();}
function draftAdd(p){if(!draft||!C.ok(p)||draft.points.length>=40){$('sf-course-msg').textContent='Coordonnées non valides (40 marques maximum).';return;}
 draft.points.push({latitude:p.latitude,longitude:p.longitude,name:'Bouée '+(draft.points.length+1)});$('sf-course-msg').textContent='';editorDraw();
}
function openCourses(){H.closeMenus();draft=null;editorDraw();renderCourses();$('sf-course-msg').textContent='';$('sf-course-dialog').showModal();}
$('sf-courses').onclick=openCourses;
$('sf-close-course').onclick=()=>$('sf-course-dialog').close();
$('sf-course-use').onclick=()=>{const c=courses.find(x=>x.id===$('sf-course-select').value);if(c)setRoute(c);else $('sf-course-msg').textContent='Choisis un parcours dans la liste.';};
$('sf-course-none').onclick=()=>setRoute(null);
$('sf-course-edit').onclick=()=>{const c=courses.find(x=>x.id===$('sf-course-select').value);if(c)editCourse(c);else $('sf-course-msg').textContent='Choisis le parcours à copier.';};
$('sf-course-new').onclick=()=>editCourse(null);
$('sf-add-gps').onclick=()=>{const p=currentFix();if(p)draftAdd(p);else $('sf-course-msg').textContent='GPS insuffisant : attends un point récent à ±15 m.';};
$('sf-add-ll').onclick=()=>draftAdd({latitude:$('sf-lat').valueAsNumber,longitude:$('sf-lon').valueAsNumber});
$('sf-edit-map').onclick=e=>{const svg=e.target.closest('svg');if(!svg||!editTransform)return;const b=svg.getBoundingClientRect();draftAdd(editTransform.convert((e.clientX-b.left)/b.width*editTransform.W,(e.clientY-b.top)/b.height*editTransform.V));};
$('sf-waypoint-list').onclick=e=>{const b=e.target.closest('button');if(!b||!draft)return;const i=Number(b.dataset.i),j=i+(b.dataset.op==='up'?-1:1);
 if(b.dataset.op==='del')draft.points.splice(i,1);else if(j>=0&&j<draft.points.length)[draft.points[i],draft.points[j]]=[draft.points[j],draft.points[i]];
 draft.points.forEach((p,k)=>p.name='Bouée '+(k+1));editorDraw();};
$('sf-save-course').onclick=()=>{const c=C.cleanCourse({id:globalThis.crypto?.randomUUID?.()||String(Date.now()),name:$('sf-course-name').value,points:draft?.points});
 if(!c){$('sf-course-msg').textContent='Donne un nom et ajoute au moins une bouée.';return;}
 try{localStorage.setItem(KEY,JSON.stringify([...courses,c]));courses.push(c);setRoute(c);}catch{$('sf-course-msg').textContent='Stockage indisponible : parcours non enregistré.';}
};
mark.onclick=()=>{$('sf-finish-row').hidden=phase(state())!=='race';$('sf-wind-force').value='';$('sf-wind-msg').textContent='';$('sf-marker-dialog').showModal();};
$('sf-mark-next').onclick=()=>{$('sf-marker-dialog').close();markNext();};
$('sf-finish-round').onclick=finishRound;
$('sf-close-marker').onclick=()=>$('sf-marker-dialog').close();
$('sf-normal-marker').onclick=()=>{$('sf-marker-dialog').close();H.openMarker();};
function wind(dir){const f=$('sf-wind-force'),v=f.value===''?null:f.valueAsNumber;if(f.value!==''&&(!Number.isFinite(v)||v<0||v>100)){$('sf-wind-msg').textContent='Indique une force entre 0 et 100 nd, ou laisse vide.';return;}H.wind(dir,v);$('sf-marker-dialog').close();note('Observation de vent ajoutée au journal.');}
$('sf-wind-up').onclick=()=>wind('monté');$('sf-wind-down').onclick=()=>wind('baissé');
function stopVoice(){voiceWanted=false;const old=voice;voice=null;voiceStatus='';voiceSnapshot=null;try{old?.abort();}catch{}}
function beginVoice(){
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech)return;
 voiceWanted=true;voiceStatus='Écoute active : « SpeedFeet, pointe comité / bouée »';
 const r=new Speech();voice=r;r.lang='fr-FR';r.continuous=true;r.interimResults=false;
 r.onspeechstart=()=>{const fix=currentFix();voiceSnapshot=fix?pos(fix):null;};
 r.onresult=e=>{
   for(let i=e.resultIndex;i<e.results.length;i++){if(!e.results[i].isFinal)continue;
     const t=e.results[i][0].transcript.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
     const m=t.match(/^(?:speedfeet|speed feet|speed fit) pointe (?:le |la )?(comite|bouee)$/);
     if(!m||!voiceSnapshot||!voiceWanted)continue;
     if(pointEnd(m[1]==='comite'?'committee':'pin',voiceSnapshot)){const u=new SpeechSynthesisUtterance(m[1]==='comite'?'Comité enregistré':'Bouée enregistrée');u.lang='fr-FR';try{speechSynthesis.speak(u);}catch{}}
     voiceSnapshot=null;
   }
 };
 r.onerror=e=>{if(e.error==='no-speech')return;stopVoice();voiceStatus='Micro indisponible. Les deux boutons restent actifs.';paint(true);};
 r.onend=()=>{if(voice===r&&voiceWanted&&!document.hidden&&phase(state())==='pre'){setTimeout(()=>{if(voice===r&&voiceWanted)try{r.start();}catch{stopVoice();}},350);}};
 try{r.start();}catch{stopVoice();voiceStatus='Impossible d’activer le micro.';}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice();});
setInterval(()=>{if(voiceWanted&&(!H.visible||phase(state())!=='pre'))stopVoice();paint();},125);
})();
