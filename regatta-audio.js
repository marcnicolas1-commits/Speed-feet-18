(function(root,factory){const c=factory();if(typeof module!=='undefined'&&module.exports)module.exports=c;else root.SpeedFeetStartAudio=c;})(globalThis,function(){
'use strict';
function cue(seconds){
 if(!Number.isInteger(seconds)||seconds<0)return null;
 if(seconds===0)return 'start';
 if(seconds<=5)return 'triple';
 if(seconds<=10)return 'double';
 if(seconds<=20||(seconds<60&&seconds%10===0)||(seconds>=60&&seconds%60===0))return 'short';
 return null;
}
function make(scope){
 const Audio=scope.AudioContext||scope.webkitAudioContext;
 let ac=null,lastDeadline=null,lastSecond=null,muted=false;
 function play(kind){
  if(!kind||!ac||ac.state!=='running'||muted)return false;
  const pulses=kind==='start'?[[0,1.15,2450]]:kind==='triple'?[[0,.13,2600],[.19,.13,2600],[.38,.13,2600]]:kind==='double'?[[0,.16,2600],[.235,.16,2600]]:[[0,.24,2400]];
  for(const [delay,length,hz] of pulses){
    const t=ac.currentTime+.015+delay,osc=ac.createOscillator(),gain=ac.createGain();
    osc.type='square';osc.frequency.value=hz;
    gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.98,t+.008);
    gain.gain.setValueAtTime(.98,t+length*.84);gain.gain.exponentialRampToValueAtTime(.001,t+length);
    osc.connect(gain);gain.connect(ac.destination);osc.onended=()=>{osc.disconnect();gain.disconnect();};
    osc.start(t);osc.stop(t+length+.01);
  }
  return true;
 }
 function arm(){
  if(!Audio)return Promise.resolve(false);
  try{
   if(!ac||ac.state==='closed')ac=new Audio();
   return Promise.resolve(ac.resume()).then(()=>ac.state==='running',()=>false);
  }catch{return Promise.resolve(false);}
 }
 function tick(deadline,now=Date.now(),audible=true){
   if(!Number.isFinite(deadline))return null;
   const s=Math.max(0,Math.ceil((deadline-now)/1000));
   if(deadline!==lastDeadline){lastDeadline=deadline;lastSecond=null;}
   if(lastSecond===s)return null;
   const kind=cue(s);
   if(kind&&audible&&Audio&&ac&&ac.state==="suspended")return null;
   lastSecond=s;
   if(audible&&now<=deadline+600)play(kind); // No old signals after wake-up.
   return kind;
 }
 function reset(){lastDeadline=null;lastSecond=null;}
 return {arm,tick,reset,test:()=>arm().then(ok=>ok&&play('short')),play,get ready(){return ac?.state==='running';},get supported(){return Boolean(Audio);},mute(x){muted=Boolean(x);}};
}
return {cue,make};
});
