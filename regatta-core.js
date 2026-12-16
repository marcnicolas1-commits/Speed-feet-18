(function(root,factory){const c=factory();if(typeof module!=='undefined'&&module.exports)module.exports=c;else root.SpeedFeetRegattaCore=c;})(globalThis,function(){
'use strict';
const rad=Math.PI/180,R=6371008.8;
const ok=p=>p&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180;
const dlon=(a,b)=>((b-a+540)%360)-180;
const offset=(a,b)=>({x:R*dlon(a.longitude,b.longitude)*rad*Math.cos((a.latitude+b.latitude)*rad/2),y:R*(b.latitude-a.latitude)*rad});
function position(a,e,n){const latitude=a.latitude+n/(R*rad),d=e/(R*rad*Math.max(1e-6,Math.cos((a.latitude+latitude)*rad/2)));return {latitude,longitude:((a.longitude+d+540)%360)-180};}
function line(a,b,p,side=1){if(![a,b,p].every(ok))return null;const t=offset(a,b),v=offset(a,p),length=Math.hypot(t.x,t.y);if(length<5)return null;return {length,along:(t.x*v.x+t.y*v.y)/length,across:(t.x*v.y-t.y*v.x)*side/length};}
function range(a,b){if(!ok(a)||!ok(b))return null;const u=a.latitude*rad,v=b.latitude*rad,d=dlon(a.longitude,b.longitude)*rad;const h=Math.sin((v-u)/2)**2+Math.cos(u)*Math.cos(v)*Math.sin(d/2)**2;const meters=2*R*Math.asin(Math.sqrt(Math.min(1,h)));const bearing=(Math.atan2(Math.sin(d)*Math.cos(v),Math.cos(u)*Math.sin(v)-Math.sin(u)*Math.cos(v)*Math.cos(d))/rad+360)%360;return {meters,bearing};}
const angle=(a,b)=>Math.abs(((a-b+540)%360)-180);
const left=(end,now=Date.now())=>Number.isFinite(end)?Math.max(0,Math.ceil((end-now)/1000)):null;
function nearestMinute(end,now=Date.now()){const seconds=left(end,now);return seconds===null||seconds<=0?null:now+60000*Math.max(1,Math.round(seconds/60));}
function fix(p,now=Date.now(),limit=15){if(!ok(p)||!Number.isFinite(p.accuracy)||p.accuracy<0||p.accuracy>limit)return false;const time=Date.parse(p.timestamp);return Number.isFinite(time)&&now-time>=-1000&&now-time<=5000;}
function cleanCourse(x){if(!x||!Array.isArray(x.points)||!x.points.length||x.points.length>40)return null;const name=String(x.name??'').trim().slice(0,50);if(!name||!x.points.every(ok))return null;return {id:String(x.id??'').slice(0,90),name,points:x.points.map((y,i)=>({latitude:y.latitude,longitude:y.longitude,name:String(y.name||('Bouée '+(i+1))).trim().slice(0,35)}))};}
function predictCrossing(a,b,p,speedKn,cog){
 const g=line(a,b,p);if(!g)return {status:'missing'};
 const nearest=Math.max(0,Math.min(g.length,g.along));
 const distance=Math.hypot(g.across,g.along-nearest);
 const unavailable=status=>({status,distance,along:g.along,across:g.across});
 if(!Number.isFinite(speedKn)||speedKn<.8||!Number.isFinite(cog))return unavailable('no-course');
 const t=offset(a,b),h=cog*rad,ms=speedKn*1852/3600;
 const east=ms*Math.sin(h),north=ms*Math.cos(h);
 const acrossRate=(t.x*north-t.y*east)/g.length,alongRate=(t.x*east+t.y*north)/g.length;
 if(Math.abs(acrossRate)<Math.max(.25,ms*.15))return unavailable('parallel');
 const seconds=-g.across/acrossRate;
 if(seconds<=0)return unavailable('away');
 const target=g.along+alongRate*seconds;
 if(target<0||target>g.length)return unavailable('outside');
 const aAcc=Number.isFinite(a.accuracy)?a.accuracy:10,bAcc=Number.isFinite(b.accuracy)?b.accuracy:10,pAcc=Number.isFinite(p.accuracy)?p.accuracy:15;
 const f=target/g.length,uncertaintyMeters=Math.max(2,Math.hypot(pAcc,(1-f)*aAcc,f*bAcc));
 const uncertaintySeconds=uncertaintyMeters/Math.abs(acrossRate);
 return {status:'crossing',distance,seconds,travel:seconds*ms,target,uncertaintySeconds,
         nearEnd:Math.min(target,g.length-target)<uncertaintyMeters,normalSpeed:acrossRate};
}
function startTiming(result,remaining){
 if(result?.status!=='crossing'||!Number.isFinite(remaining)||remaining<=0)return null;
 const spare=remaining-result.seconds;
 if(result.nearEnd||result.uncertaintySeconds>5)return {status:'uncertain',spare};
 if(spare>0.15)return {status:'early',spare};
 if(spare>=-3)return {status:'go',spare};
 return {status:'late',spare};
}
function finishRound(r, at=new Date().toISOString()){
 if(!r||r.mode!=='regate'||r.phase!=='race')return null;
 const n=Number.isInteger(r.roundNumber)&&r.roundNumber>0?r.roundNumber:1;
 const round={number:n,startedAt:Number.isFinite(r.startAt)?new Date(r.startAt).toISOString():null,endedAt:at,
   course:r.course?cleanCourse(r.course):null,ends:JSON.parse(JSON.stringify(r.ends||{})),marksPassed:Number.isInteger(r.leg)?r.leg:0};
 (r.rounds??=[]).push(round);
 r.roundNumber=n+1;r.phase='ready';r.startAt=null;r.leg=0;
 return round;
}
// Two distinct reliable fixes wholly inside the radius, after being seen outside it.
function proximity(previous,p,target,radius,now=Date.now()){
 const state={...previous};
 const result=advance=>({state,advance});
 if(!fix(p,now,Math.min(15,radius/2))||!ok(target)){
   state.hits=0;state.insideAt=null;return result(false);
 }
 const at=Date.parse(p.timestamp);
 if(Number.isFinite(state.at)&&at<=state.at)return result(false);
 state.at=at;
 const d=range(p,target).meters;
 if(d-p.accuracy>radius){state.armed=true;state.hits=0;state.insideAt=null;return result(false);}
 if(!state.armed||d+p.accuracy>radius){state.hits=0;state.insideAt=null;return result(false);}
 state.hits=state.insideAt!=null&&at-state.insideAt<=5000?(state.hits||0)+1:1;
 state.insideAt=at;
 return result(state.hits>=2);
}
return {proximity,ok,offset,position,line,range,angle,left,nearestMinute,fix,cleanCourse,finishRound,predictCrossing,startTiming};
});
