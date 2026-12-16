(function(){
 'use strict';
 if(new URLSearchParams(location.search).get('demo')!=='1')return;
 const geo=SpeedFeetRegattaCore;
 const base={latitude:48.334,longitude:-4.470};
 const make=(xy,i)=>({...geo.position(base,...xy),name:'Bouée '+(i+1)});
 const ends={committee:{...geo.position(base,0,0),accuracy:4},pin:{...geo.position(base,200,0),accuracy:4}};
 const courses=[{id:'brest-loop-1',name:'Rade de Brest · démo 1',points:[[100,1050],[760,440],[400,-650]].map(make)},
 {id:'brest-loop-2',name:'Rade de Brest · démo 2',points:[[-850,300],[-1400,325],[-700,-650]].map(make)}];
 const ms=1852/3600;
 const nodes=[[15,-150,5],[92,-150,5,28],[92,115,5,32],[420,220,10,40],[79,1044,5,32],
  [115,1080,4,12],[415,790,8,35],[746,465,4,22],[783,434,4,13],
  [635,27,10,45],[423,-644,5,20],[396,-684,3,13],[267,-800,0]];
 const route=[nodes[0]];
 for(let i=1;i<nodes.length-1;i++){
   const [x,y,v,r]=nodes[i],a=nodes[i-1],b=nodes[i+1];
   const cut=p=>{const f=Math.min(.35,r/Math.hypot(p[0]-x,p[1]-y));return [x+(p[0]-x)*f,y+(p[1]-y)*f];};
   const inPt=cut(a),outPt=cut(b);
   for(let j=0;j<=32;j++){
     const t=j/32,m=1-t;
     route.push([m*m*inPt[0]+2*m*t*x+t*t*outPt[0],m*m*inPt[1]+2*m*t*y+t*t*outPt[1],v]);
   }
 }
 route.push(nodes.at(-1));
 let duration=0;
 const segments=route.slice(1).map((b,i)=>{
   const a=route[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),v0=a[2]*ms,v1=b[2]*ms;
   const t=2*len/(v0+v1),start=duration;
   duration+=t;
   return {a,dx,dy,len,v0,dv:v1-v0,t,start,heading:(Math.atan2(dx,dy)*180/Math.PI+360)%360};
 });
 let elapsed=0,startedAt=null,nextWatch=0,lastTimestamp=0,navId=null,savedAt=-1;
 const watchers=new Map();
 const key='sf-demo-approach-v1';
 const clock=()=>Math.min(duration,elapsed+(startedAt===null?0:(performance.now()-startedAt)/1000));
 function save(value){
   if(value===savedAt||!navId)return;
   try{sessionStorage.setItem(key,JSON.stringify({navId,elapsed:value}));}catch{}
   savedAt=value;
 }
 function point(){
   const time=clock();
   const s=segments.find(v=>time<v.start+v.t)||segments.at(-1);
   const dt=Math.max(0,Math.min(s.t,time-s.start)),f=(s.v0*dt+s.dv*dt*dt/(2*s.t))/s.len;
   const at=geo.position(base,s.a[0]+s.dx*f,s.a[1]+s.dy*f);
   const speed=startedAt!==null&&time<duration?Math.max(0,s.v0+s.dv*dt/s.t):0;
   const timestamp=lastTimestamp=Math.max(Date.now(),lastTimestamp+1);
   save(time);
   return {coords:{...at,accuracy:4,speed,heading:speed>0?s.heading:null,altitude:null,altitudeAccuracy:null},timestamp};
 }
 function signal(){if(!watchers.size)return;const fix=point();watchers.forEach(w=>w.fn(fix));}
 function pause(){elapsed=clock();startedAt=null;save(elapsed);}
 function bindNavigation(id){
   if(!id||id===navId)return;
   navId=id;elapsed=0;startedAt=null;savedAt=-1;
   try{const row=JSON.parse(sessionStorage.getItem(key));if(row?.navId===id)elapsed=Math.min(duration,Math.max(0,Number(row.elapsed)||0));}catch{}
   // Defer the initial sample so paint and GPS callbacks don't re-enter one another.
   setTimeout(signal,0);
 }
 try {Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
   watchPosition(fn){
     const id=++nextWatch;
     const tick=()=>{if(watchers.has(id))fn(point());};
     watchers.set(id,{fn,timer:setInterval(tick,1000)});
     setTimeout(tick,0);
     return id;
   },
   clearWatch(id){
     const w=watchers.get(id);
     if(!w)return;
     clearInterval(w.timer);watchers.delete(id);
     if(!watchers.size)pause();
   },
   getCurrentPosition(fn){setTimeout(()=>fn(point()),0);}
 }});}
 catch {return;}
 window.SpeedFeetDemo={
   bindNavigation,
   toggle(){
     if(clock()>=duration)return false;
     if(startedAt===null)startedAt=performance.now();
     else pause();
     signal();
     return true;
   },
   get paused(){return startedAt===null||clock()>=duration;},
   get finished(){return clock()>=duration;},
   get elapsedSeconds(){return clock();},
   base,ends,courses
 };
 document.documentElement.dataset.sfDemo='true';
})();
