const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const geo=require('../regatta-core.js');
const source=fs.readFileSync(require.resolve('../regatta-demo.js'),'utf8');
let clock=0,latest,timer,oneShot,serial=0;
const session=new Map();
const world={URLSearchParams,location:{search:'?demo=1'},navigator:{},performance:{now:()=>clock},Date:{now:()=>1700000000000+clock},window:{},document:{documentElement:{dataset:{}}},SpeedFeetRegattaCore:geo,
 setTimeout(fn){oneShot=fn;},setInterval(fn){timer=fn;return ++serial;},clearInterval(){timer=null;},
 sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)}};
vm.runInNewContext(source,world);
const demo=world.window.SpeedFeetDemo;
const id=world.navigator.geolocation.watchPosition(p=>{latest=p;});
demo.bindNavigation('fixture-1');oneShot();
assert.equal(demo.paused,true);
assert.equal(latest.coords.speed,0);
const {committee,pin}=demo.ends;
assert.ok(Math.abs(geo.line(committee,pin,latest.coords).across+150)<0.01);
demo.toggle();
assert.equal(latest.coords.heading,90);
assert.equal(geo.predictCrossing(committee,pin,latest.coords,5,90).status,'parallel');
clock=41000;timer();
assert.equal(geo.predictCrossing(committee,pin,latest.coords,5,latest.coords.heading).status,'crossing');
let after=latest.coords;
demo.toggle();
clock+=60000;timer();
assert.equal(geo.range(after,latest.coords).meters,0);
assert.equal(latest.coords.speed,0);
demo.toggle();
let peak=0,crossed=false,last=latest.coords,prev=geo.line(committee,pin,last).across;
for(let i=0;i<1200;i++){
 clock+=1000;timer();const p=latest.coords,g=geo.line(committee,pin,p);
 assert.ok(geo.range(last,p).meters<=5.2,'GPS path jumped or exceeded 10 knots');
 if(prev<0&&g.across>=0){assert.ok(g.along>70&&g.along<130);crossed=true;}
 last=p;prev=g.across;peak=Math.max(peak,p.speed);
}
assert.ok(crossed);
assert.ok(peak>=9.95*1852/3600&&peak<=10*1852/3600+0.001);
world.navigator.geolocation.clearWatch(id);
assert.equal(demo.paused,true);
assert.equal(timer,null);
demo.bindNavigation('fixture-2');
assert.equal(demo.elapsedSeconds,0);
assert.equal(demo.paused,true);
console.log('Pass: continuous approach, parallel then crossing, pause/reprise, no jumps, max 10 kn');
