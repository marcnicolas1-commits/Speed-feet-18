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
const carto=$('btnWind').cloneNode(false);carto.id='sf-carto';carto.innerHTML='<span aria-hidden="true">⌖</span><strong>CARTO</strong>';$('btnWind').replaceWith(carto);
const navMenu=$('navigationOptionsModal').querySelector('.modalContent');
navMenu.insertAdjacentHTML('beforeend','<button id="sf-courses" class="secondaryButton sf-menu-extra" type="button" hidden>Choisir le parcours</button><button id="sf-nav-prefs" class="secondaryButton sf-menu-extra" type="button">Réglages régate</button>');
$('settingsPage')?.querySelector('#btnSaveSettings')?.insertAdjacentHTML('afterend','<button id="sf-settings-prefs" class="secondaryButton fullWidthAction" type="button">Réglages régate</button>');
const mark=$('btnMarker').cloneNode(true);$('btnMarker').replaceWith(mark);mark.id='sf-marker';
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const overlays=document.createElement('div');
overlays.innerHTML=`
<dialog id="sf-map-dialog" class="sf-full">
 <div id="sf-map" class="sf-map" aria-label="Carte GPS plein écran"></div>
 <div id="sf-wind-indicator" class="sf-wind-indicator" role="img" aria-label="Direction du vent saisi" hidden><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6 55 31H39V57H25V31H9Z"/></svg></div>
 <header><button id="sf-close-map" type="button" aria-label="Retour au cadran">‹ Cadran</button><b id="sf-map-top">— nd · —</b><button id="sf-map-orient" type="button" aria-pressed="false">Nord ↑</button></header>
 <div class="sf-map-tools"><button id="sf-map-minus" type="button" aria-label="Zoom arrière">−</button><button id="sf-map-plus" type="button" aria-label="Zoom avant">+</button><button id="sf-map-wide" type="button">Vue d’ensemble</button></div>
 <aside><div class="sf-map-foot"><button id="sf-plan" type="button" aria-expanded="false">Vent</button><select id="sf-map-layer" aria-label="Fond de carte"><option value="photo">Photo IGN</option><option value="plan">Plan IGN</option><option value="schematic">Schéma GPS</option></select></div><div id="sf-plan-editor" hidden><label><input id="sf-wind-show" type="checkbox"> Flèche sur la carte</label><label>Vent venant de <input id="sf-plan-input" type="number" min="0" max="359" inputmode="numeric" value="270"> °</label><small>Axe saisi à la main · n’affecte ni la polaire ni le journal.</small></div><div id="sf-map-caption">Schéma GPS · pas une carte marine</div></aside>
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
let photo=null,mini=null,mapLayer="photo",photoFit=false,photoStatus="",miniStatus="",audioHint="",touchUntil=0,miniKey='',orientation='north',overview=false,rotation=0;
const PREFS=KEY+'-prefs';
let prefs={auto:false,radius:30},arrival=null;
try{const stored=JSON.parse(localStorage.getItem(PREFS));if(stored){if(Number.isInteger(stored.radius)&&stored.radius>=10&&stored.radius<=200)prefs={auto:stored.auto===true,radius:stored.radius};orientation=stored.orientation==='gps'?'gps':'north';}}catch{}
function persistPrefs(){try{localStorage.setItem(PREFS,JSON.stringify({...prefs,orientation}));return true;}catch{return false;}}
const miniHost=document.createElement('section');miniHost.id='sf-mini-shell';miniHost.hidden=true;
miniHost.innerHTML='<div id="sf-mini-map" class="sf-map" aria-label="Aperçu de la carte"></div><button id="sf-mini-open" type="button" aria-label="Agrandir la carte">⤢</button><span id="sf-mini-caption"></span>';
panel.before(miniHost);

const nav=()=>H.active;
function state(make=false){const n=nav();if(!n)return null;if(!n.regatta&&make)n.regatta={mode:'balade',phase:'ready',ends:{},side:null,duration:300,startAt:null,course:null,leg:0,events:[],roundNumber:1,rounds:[]};return n.regatta||null;}
const phase=s=>s?.mode==='regate'?(s.phase==='race'?'race':'pre'):'balade';
function event(type, extra={}){const s=state(true);if(!s)return;s.events??=[];s.events.push({type,at:new Date().toISOString(),...extra});}
function save(){H.checkpoint();lastKey='';lastMapKey='';paint(true);}
const lastPoint=()=>nav()?.track?.at(-1);
function currentFix(limit=15){const p=lastPoint();return nav()?.gpsStatus==='active'&&C.fix(p,Date.now(),limit)?p:null;}
const pos=(p)=>({latitude:p.latitude,longitude:p.longitude,accuracy:p.accuracy,timestamp:p.timestamp});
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
    s.demoBrestSeeded=true;s.ends={committee:{...demo.ends.committee},pin:{...demo.ends.pin}};
    if(!s.course)s.course=C.cleanCourse(demo.courses[0]);
   }
 }
 save();
}
function pointEnd(which,p=currentFix()){
 const s=state();if(phase(s)!=='pre')return false;
 if(!p||!C.fix(p,Date.now())||nav()?.gpsStatus!=='active'){note('GPS insuffisant : attends une position récente à ±15 m ou mieux.');return false;}
 const old=s.ends[which],other=s.ends[which==='committee'?'pin':'committee'];
 if(other&&C.range(other,p).meters<5){note('Les deux points sont à moins de 5 m. Vérifie le côté pointé.');return false;}
 undo={which,old};s.ends[which]=pos(p);event('endpoint',{which,position:pos(p)});save();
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
 audio.reset();stopVoice();undo=null;
 event('race-finish',{round:round.number});$('sf-marker-dialog').close();save();
 note('Manche '+round.number+' terminée. Tu peux repointer Comité et Bouée pour la suivante.');
}
function countdownTick(s){
 if(s?.mode!=='regate'||s.phase!=='countdown')return;
 audio.tick(s.startAt,Date.now(),!document.hidden);
 if(C.left(s.startAt)===0){s.phase='race';stopVoice();event('start',{startAt:s.startAt});H.checkpoint();lastKey='';}
}
function startDiagram(s,p,projection){
 const a=s.ends.committee,b=s.ends.pin,f=C.line(a,b,p);
 const x0=57,x1=273,y0=68;
 const lineStyle=a&&b?'sf-start-line':'sf-start-line sf-start-unset';
 const end=(key,x,label,set)=>'<g class="sf-end-tap'+(set?' is-set':'')+'" role="button" tabindex="0" data-act="'+key+'" aria-label="'+(set?'Repointer ':'Pointer ')+label+'"><rect x="'+(x-51)+'" y="12" width="102" height="51" rx="9"/><text x="'+x+'" y="36" text-anchor="middle">'+label+(set?' ✓':'')+'</text><circle cx="'+x+'" cy="'+y0+'" r="7"/><rect class="sf-end-hit" x="'+(x-51)+'" y="8" width="102" height="76" rx="9"/></g>';
 let boat='';
 if(f){
  const at=x0+(x1-x0)*f.along/f.length,x=Math.min(315,Math.max(15,at)),y=y0+Math.sign(f.across)*Math.min(49,16+Math.log1p(Math.abs(f.across))*8);
  const rel=C.offset(a,b),d=Number.isFinite(p.heading)?p.heading*Math.PI/180-Math.atan2(rel.x,rel.y):0;
  const rotation=Math.atan2(Math.cos(d),Math.sin(d))*180/Math.PI;
  const aim=projection?.status==='crossing'?x0+(x1-x0)*projection.target/f.length:null;
  if(aim!=null)boat+='<path class="sf-offset" d="M'+x+' '+y+'L'+aim+' '+y0+'"/><circle class="sf-aim" cx="'+aim+'" cy="'+y0+'" r="3.5"/>';
  boat+='<circle class="sf-halo" cx="'+x+'" cy="'+y+'" r="10"/><path class="sf-boat" transform="translate('+x+' '+y+') rotate('+rotation+')" d="M0 -8L-5 6L0 3L5 6Z"/>';
 }
 return '<svg class="sf-start-sketch" viewBox="0 0 330 126" role="group" aria-label="Ligne de départ, schéma non à l’échelle"><path class="'+lineStyle+'" d="M'+x0+' '+y0+'H'+x1+'"/>'+boat+end('committee',x0,'Comité',a)+end('pin',x1,'Bouée',b)+'</svg>';
}
function crossingPanel(proj,remaining){
 const d=proj?.status!=='missing'&&Number.isFinite(proj?.distance)?met(proj.distance):'—';
 const cross=proj?.status==='crossing';
 const explanation=(!proj||proj.status==='missing')?'Pointe les deux extrémités et attends le GPS.':proj.status==='no-course'?'Il faut avancer pour estimer la route.':proj.status==='parallel'?'Ta route longe la ligne.':proj.status==='away'?'Ta route ne va pas vers la ligne.':proj.status==='outside'?'Ta route passe en dehors des deux extrémités.':met(proj.travel)+' à parcourir sur ta route actuelle.';
 let status='';const timing=C.startTiming(proj,remaining);
 if(timing){const n=Math.max(1,Math.round(Math.abs(timing.spare)));
  if(timing.status==='go')status='<div class="sf-go sf-go-now"><strong>GO estimé</strong><small>Garde ce cap et cette vitesse</small></div>';
  if(timing.status==='early')status='<div class="sf-go"><strong>≈ '+n+' s avant le top</strong><small>À ce cap et à cette vitesse</small></div>';
  if(timing.status==='late')status='<div class="sf-go"><strong>≈ '+n+' s après le top</strong><small>À ce cap et à cette vitesse</small></div>';
  if(timing.status==='uncertain')status='<div class="sf-go"><strong>Pas de GO fiable</strong><small>'+(proj.nearEnd?'Passage trop près d’une extrémité':'Précision GPS insuffisante pour le top')+'</small></div>';
 }
 return '<div class="sf-approach"><div><small>Distance à la ligne</small><b>'+d+'</b></div><div><small>Pour couper la ligne</small><b>'+(cross?'≈ '+timeText(Math.max(1,Math.round(proj.seconds))):'—')+'</b></div></div><p class="sf-sub">'+explanation+'</p>'+status;
}
function nextSummary(s,p){
 const points=s?.course?.points??[];const point=points[s?.leg??0];const r=C.range(p,point);
 if(!point)return '<p class="sf-sub">'+(points.length?'Toutes les marques ont été notées.':'Aucun parcours. Choisis-le dans ☰ → Choisir le parcours.')+'</p>';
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
 return '<div class="sf-title"><b>Pré-départ · M'+(s.roundNumber||1)+'</b><span>'+ (s.ends.committee&&s.ends.pin?'Ligne pointée':'Touche Comité et Bouée')+'</span></div>'+
 '<div class="sf-timer">'+timeText(running?tick:s.duration)+'</div>'+startDiagram(s,p,projection)+
 crossingPanel(projection,running?Math.max(0,(s.startAt-Date.now())/1000):null)+
 '<div class="sf-row sf-start-actions">'+(running?'<button data-act="sync" class="sf-primary" type="button">Recaler</button><button data-act="reset" type="button">Arrêter</button>':'<label class="sf-sr" for="sf-duration">Durée du chrono</label><select id="sf-duration"><option value="300"'+(s.duration===300?' selected':'')+'>5 min</option><option value="240"'+(s.duration===240?' selected':'')+'>4 min</option><option value="180"'+(s.duration===180?' selected':'')+'>3 min</option><option value="120"'+(s.duration===120?' selected':'')+'>2 min</option><option value="60"'+(s.duration===60?' selected':'')+'>1 min</option></select><button data-act="start" class="sf-primary" type="button">Lancer le chrono</button>')+'</div>'+
 '<div class="sf-row sf-secondary">'+(audio.supported?'<button data-act="audio" type="button">Tester le son</button>':'')+(undo?'<button data-act="undo" type="button">Annuler le pointage</button>':'')+
 (('SpeechRecognition'in window||'webkitSpeechRecognition'in window)&&!demo?'<button data-act="voice" type="button">'+(voiceWanted?'Couper le micro':'Micro (essai)')+'</button>':'')+
 '</div>'+(audioHint?'<p class="sf-sub">'+esc(audioHint)+'</p>':'')+(voiceStatus?'<p class="sf-sub">'+esc(voiceStatus)+'</p>':'');
}
function paint(force=false){
 const n=nav();if(lastNavId!==n?.id){lastNavId=n?.id;undo=null;stopVoice();audio.reset();lastKey='';}
 panel.hidden=!n||!H.visible;miniHost.hidden=!n||!H.visible;if(!n){stopMini();stopVoice();if($('sf-map-dialog').open)$('sf-map-dialog').close();if($('sf-course-dialog').open)$('sf-course-dialog').close();return;}
 const s=state(),now=Date.now(),p=currentFix(25);
 countdownTick(s);const m=phase(s);
 const arrived=autoWaypoint(s,p,now);
 if(arrived){markNext('auto',arrived);return;}
 miniHost.hidden=!H.visible||m==='pre';
 $('sf-courses').hidden=m==='balade';
 $('sf-next-row').hidden=m!=='race'||!s?.course?.points?.[s.leg];
 if(!miniHost.hidden&&!$('sf-map-dialog').open)paintMini(s,n,p);
 else if(miniHost.hidden&&mini)stopMini();

 $('navigationPage').dataset.sfPhase=m;$('sf-mode').textContent=m==='balade'?'Passer en mode régate':'Revenir en balade';
 const key=JSON.stringify([n.id,m,p?.timestamp,s?.phase,s?.startAt,C.left(s?.startAt,now),s?.course?.id,s?.leg,audioHint,voiceStatus,msgUntil>now?uiMessage:'']);
 if((force||key!==lastKey)&&Date.now()>touchUntil&&!panel.contains(document.activeElement?.closest('select, input'))){const focused=panel.contains(document.activeElement)?document.activeElement.dataset.act:null;
   panel.innerHTML=renderPanel(s,m,p)+(msgUntil>now?'<div class="sf-msg" role="status">'+esc(uiMessage)+'</div>':'')+(demo?'<button data-act="demo" class="sf-demo-btn" type="button">DÉMO · Position suivante ('+demo.index+'/'+demo.count+')</button>':'');
   if(focused)panel.querySelector('[data-act="'+focused+'"]')?.focus({preventScroll:true});
   panel.hidden=!panel.innerHTML||!H.visible;panel.classList.toggle('sf-empty',!panel.innerHTML);lastKey=key;
 }
 if($('sf-map-dialog').open){
  $('sf-map-top').textContent=(p?Number(n.currentSpeedKn||0).toFixed(1)+' nd':'— nd')+' · '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  const gpsUp=orientation==='gps'&&!overview;
  const h=gpsUp&&p&&Number(n.currentSpeedKn)>=1&&Number.isFinite(p.heading)?p.heading:null;
  rotation=h??0;
  $('sf-map-orient').textContent=overview&&orientation==='gps'?'Nord · vue large':!gpsUp?'Nord ↑':h===null?'Axe GPS · attente':'Axe GPS ↑';
  $('sf-map-orient').setAttribute('aria-pressed',String(gpsUp));
  const wind=$('sf-wind-indicator');
  wind.hidden=!sim;wind.style.setProperty('--sf-wind-angle',(simWind+180-rotation)+'deg');
  wind.setAttribute('aria-label','Vent venant de '+simWind+' degrés');
  const k=JSON.stringify([n.id,p?.timestamp,rotation,overview,zoom,sim,simWind,s?.course?.id,s?.leg,s?.ends,mapLayer,photoStatus,navigator.onLine]);
  if(force||k!==lastMapKey){
   if(mapLayer!=='schematic')paintPhoto(s,n,p,h);
   else $('sf-map').innerHTML=mapPiece(s,true);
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
panel.addEventListener('keydown',e=>{const target=e.target.closest('g[data-act]');if(target&&(e.key==='Enter'||e.key===' ')){e.preventDefault();target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
panel.addEventListener('click',e=>{const act=e.target.closest('[data-act]')?.dataset.act;touchUntil=0;const s=state();
 if(act==='demo'){demo.next();lastKey='';paint(true);}
 if(!s)return;
 if(act==='committee'||act==='pin')pointEnd(act);
 else if(act==='audio'){audio.test().then(ok=>{audioHint=ok?'Bip de test envoyé. Si tu ne l’entends pas, vérifie le volume de l’iPhone.':'Son indisponible dans ce navigateur.';paint(true);});}
 else if(act==='start')start();
 else if(act==='sync')sync();
 else if(act==='reset'&&confirm('Arrêter le chrono ?')){s.phase='ready';s.startAt=null;stopVoice();event('timer-stop');save();}

 else if(act==='undo'&&undo){const u=undo;undo=null;if(u.old)s.ends[u.which]=u.old;else delete s.ends[u.which];event('endpoint-undo',{which:u.which});save();}
 else if(act==='voice'){if(voiceWanted)stopVoice();else if(confirm('Activer le micro jusqu’au départ ? La reconnaissance peut utiliser le service vocal du navigateur.'))beginVoice();lastKey='';paint(true);}
});
$('sf-mode').addEventListener('click',modeSwitch);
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
 host.classList.toggle('sf-show-fallback',mapLayer==='schematic'||miniStatus==='unavailable');
 let fallback=host.querySelector('.sf-map-fallback');if(!fallback){fallback=document.createElement('div');fallback.className='sf-map-fallback';host.append(fallback);}
 if(mapLayer==='schematic'||miniStatus==='unavailable')fallback.innerHTML=mapPiece(s);
 $('sf-mini-caption').textContent=mapLayer==='schematic'?'Schéma GPS':miniStatus==='unavailable'?'IGN indisponible · Schéma GPS':demo?'Démo · Rade de Brest':p?'': 'Aperçu Brest · GPS en attente';
 if(mapLayer!=='schematic')mini.refresh({...mapData(s,n,p),kind:mapLayer,follow:C.ok(p)});
 miniKey=k;
}
function paintPhoto(s,n,p,h){
 const host=$('sf-map');
 if(!photo){
  host.innerHTML='<div class="sf-aerial-inner"></div>';host.classList.add('sf-aerial');
  photo=window.SpeedFeetPhoto.create(host.firstElementChild,(status)=>queueMicrotask(()=>{
    if(!$('sf-map-dialog').open||mapLayer==='schematic'||photoStatus===status)return;
    photoStatus=status;host.classList.toggle('sf-show-fallback',status==='unavailable');lastMapKey='';paint();
  }));
  if(!photo){photoStatus='unavailable';host.innerHTML=mapPiece(s,true);return;}
  photoFit=true;
 }
 let fallback=host.querySelector('.sf-map-fallback');if(!fallback){fallback=document.createElement('div');fallback.className='sf-map-fallback';host.append(fallback);}
 host.classList.toggle('sf-show-fallback',photoStatus==='unavailable');
 if(photoStatus==='unavailable')fallback.innerHTML=mapPiece(s,true);
 photo.refresh({...mapData(s,n,p),simWind:sim?simWind:null,kind:mapLayer,rotation:h??0,overview,follow:orientation==='gps'&&!overview&&C.ok(p)},photoFit);
 photoFit=false;
}
function openMap(){if(!nav())return;overview=false;photoStatus='';$('sf-map-dialog').showModal();paint(true);}
carto.addEventListener('click',openMap);$('sf-mini-open').onclick=openMap;
$('sf-close-map').onclick=()=>$('sf-map-dialog').close();
$('sf-map-dialog').addEventListener('close',()=>{stopPhoto();lastMapKey='';miniKey='';paint(true);});
$('sf-map-layer').onchange=e=>{mapLayer=e.target.value;photoStatus='';photoFit=true;miniKey='';if(mapLayer==='schematic'){stopPhoto();$('sf-map').classList.remove('sf-show-fallback');}paint(true);};
for(const name of ['online','offline'])window.addEventListener(name,()=>{photo?.retry();mini?.retry();lastMapKey=miniKey='';paint(true);});
$('sf-map-plus').onclick=()=>{if(photo)photo.zoom(1);else{zoom=Math.min(5,zoom*1.35);paint(true);}};
$('sf-map-minus').onclick=()=>{if(photo)photo.zoom(-1);else{zoom=Math.max(.35,zoom/1.35);paint(true);}};
$('sf-map-wide').onclick=()=>{overview=true;zoom=1;photoFit=true;paint(true);};
$('sf-map-orient').onclick=()=>{orientation=overview&&orientation==='gps'?'gps':orientation==='north'?'gps':'north';overview=false;photoFit=true;persistPrefs();paint(true);};
$('sf-plan').onclick=()=>{const editor=$('sf-plan-editor');editor.hidden=!editor.hidden;$('sf-plan').setAttribute('aria-expanded',String(!editor.hidden));};
$('sf-wind-show').onchange=e=>{sim=e.target.checked;paint(true);};
$('sf-plan-input').oninput=e=>{const v=e.target.valueAsNumber;if(Number.isInteger(v)&&v>=0&&v<=359){simWind=v;sim=true;$('sf-wind-show').checked=true;paint(true);}};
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
$('sf-courses').onclick=()=>{H.closeMenus();draft=null;editorDraw();renderCourses();$('sf-course-msg').textContent='';$('sf-course-dialog').showModal();};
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
