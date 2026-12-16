(function(){
 if(new URLSearchParams(location.search).get('demo')!=='1')return;
 const geo=SpeedFeetRegattaCore;
 const base={latitude:48.334,longitude:-4.470};
 const make=(xy,i)=>({...geo.position(base,...xy),name:'Bouée '+(i+1)});
 const ends={committee:{...geo.position(base,0,0),accuracy:4},pin:{...geo.position(base,200,0),accuracy:4}};
 const courses=[{id:'brest-loop-1',name:'Rade de Brest · démo 1',points:[[100,1050],[760,440],[400,-650]].map(make)},
 {id:'brest-loop-2',name:'Rade de Brest · démo 2',points:[[-850,300],[-1400,325],[-700,-650]].map(make)}];
 const pts=[[0,0],[200,0],[100,-75],[103,-56],[106,-41],[109,-29],[112,-18],[115,-8],[117,8],[120,24],[100,995],[100,1034],[100,1038],[710,464],[753,447],[756,444]];
 let ix=0,emit=null;
 function point(){const at=geo.position(base,...pts[ix]);return {coords:{...at,accuracy:4,speed:2.16,heading:10},timestamp:Date.now()};}
 try {Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(fn){emit=()=>fn(point());setTimeout(emit,0);return setInterval(emit,1000);},clearWatch(id){clearInterval(id);emit=null;},getCurrentPosition(fn){setTimeout(()=>fn(point()),0);}}});}
 catch {return;}
 window.SpeedFeetDemo={
 next(){ix=(ix+1)%pts.length;emit?.();return ix+1;},
 get index(){return ix+1;},count:pts.length,base,ends,courses
 };
 document.documentElement.dataset.sfDemo='true';
})();
