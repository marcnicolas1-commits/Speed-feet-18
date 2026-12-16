(function(){
 if(new URLSearchParams(location.search).get('demo')!=='1')return;
 const geo=SpeedFeetRegattaCore;
 const base={latitude:48.3598,longitude:-4.4493};
 const pts=[[0,0],[90,0],[45,-42],[46,-36],[49,-28],[52,-20],[55,-12],[58,-4],[60,8],[60,20]];
 let ix=0,emit=null;
 function point(){const at=geo.position(base,...pts[ix]);return {coords:{...at,accuracy:4,speed:2.16,heading:28},timestamp:Date.now()};}
 try {Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(fn){emit=()=>fn(point());setTimeout(emit,0);return setInterval(emit,1000);},clearWatch(id){clearInterval(id);emit=null;},getCurrentPosition(fn){setTimeout(()=>fn(point()),0);}}});}
 catch {return;}
 window.SpeedFeetDemo={
 next(){ix=(ix+1)%pts.length;emit?.();return ix+1;},
 get index(){return ix+1;},base
 };
 document.documentElement.dataset.sfDemo='true';
})();
