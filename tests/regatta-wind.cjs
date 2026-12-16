const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const js=fs.readFileSync(require.resolve('../regatta.js'),'utf8');
const first=js.indexOf('const windButton='),last=js.indexOf('function openPrefs()',first);
class El{
 constructor(){this.listeners={};this.hidden=true;this.style={setProperty:()=>{}};this.classList={toggle:()=>{}};this.attrs={};this.captured=null;}
 addEventListener(type,fn){this.listeners[type]=fn;}
 setAttribute(k,v){this.attrs[k]=v;}
 getBoundingClientRect(){return {left:300,top:330,height:60};}
 setPointerCapture(id){this.captured=id;}
 hasPointerCapture(id){return this.captured===id;}
 releasePointerCapture(id){this.captured=null;}
 trigger(type,x,y){this.listeners[type]({clientX:x,clientY:y,isPrimary:true,button:0,pointerId:1,preventDefault(){}});}
}
const els=new Map();const $=id=>{if(!els.has(id))els.set(id,new El());return els.get(id);};
$('sf-map-dialog').open=true;let delayed,render=0;
const ctx=vm.createContext({$,Date,sim:false,simWind:270,rotation:0,windGrab:null,windHintTimer:0,skipWindClick:0,normAngle:x=>((x%360)+360)%360,angleText:x=>x+'°',setTimeout:fn=>{delayed=fn;return 1;},clearTimeout:()=>{},paint:()=>render++});
vm.runInContext(js.slice(first,last),ctx);
const w=$('sf-wind-indicator');
w.trigger('pointerdown',325,360);w.trigger('pointerup',325,360);
assert.equal(ctx.sim,false);
assert.equal($('sf-wind-hint').hidden,false);
w.trigger('pointerdown',325,360);delayed();
assert.equal($('sf-wind-guide').hidden,false);
w.trigger('pointermove',254,310);
w.trigger('pointerup',254,310);
assert.equal(ctx.sim,true);
assert.equal(ctx.simWind,180);
assert.equal($('sf-wind-guide').hidden,true);
w.trigger('pointerdown',325,360);delayed();
w.trigger('pointermove',254,411);
w.trigger('pointercancel',254,411);
assert.equal(ctx.simWind,180);
const touch=(type,x,y)=>{const p={clientX:x,clientY:y,identifier:4};w.listeners[type]({touches:[p],changedTouches:[p],preventDefault(){}});};
touch('touchstart',325,360);touch('touchend',325,360);
assert.equal($('sf-wind-hint').hidden,false);
touch('touchstart',325,360);delayed();touch('touchmove',254,410);touch('touchend',254,410);
assert.equal(ctx.simWind,270);
assert.equal($('sf-wind-hint').hidden,true);
assert.ok(render>=3);
console.log('Pass: short tap explains, hold/turn/release sets bearing, canceled gesture keeps old bearing');
