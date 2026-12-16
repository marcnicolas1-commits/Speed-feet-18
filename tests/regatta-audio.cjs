const assert=require('node:assert/strict');
const {cue,make}=require('../regatta-audio.js');
assert.deepEqual(Array.from({length:301},(_,i)=>300-i).filter(i=>cue(i)),[300,240,180,120,60,50,40,30,...Array.from({length:21},(_,i)=>20-i)]);
for(let i=1;i<=5;i++)assert.equal(cue(i),'triple');
for(let i=6;i<=10;i++)assert.equal(cue(i),'double');
for(let i=11;i<=20;i++)assert.equal(cue(i),'short');
assert.equal(cue(0),'start');
let tones=0;const pulses=[];
class Audio{
 constructor(){this.currentTime=1;this.destination={};this.state='suspended';}
 resume(){this.state='running';return Promise.resolve();}
 createOscillator(){return {frequency:{},connect(){},disconnect(){},start(t){tones++;this.begin=t;},stop(t){pulses.push([this.type,t-this.begin]);}};}
 createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
}
(async()=>{
 const a=make({AudioContext:Audio}),d=100000;
 assert.equal(await a.arm(),true);
 assert.equal(a.tick(d,d-10000),'double');assert.equal(tones,2);
 assert.equal(a.tick(d,d-9900),null);assert.equal(tones,2);
 assert.equal(a.tick(d,d-5000),'triple');assert.equal(tones,5);assert.equal(a.tick(d,d-4990),null);
 a.tick(d,d+700);assert.equal(tones,5);
 a.reset();a.tick(d,d);assert.equal(tones,6);assert.equal(pulses[5][0],'square');assert.ok(pulses[5][1]>1.1);
 console.log('Pass: cadence complète, double à 10 s, triple à 5 s, signal à zéro, aucun doublon ni signal retardé');
})();
