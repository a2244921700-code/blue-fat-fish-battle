'use strict';
const assert=require('node:assert/strict');
const {grid,dist}=require('../js/endless-nav.js');
const wall=(x,z,X,Z,y=0,h=6)=>({min:{x,y,z},max:{x:X,y:h,z:Z}});
const normal=blocks=>grid(blocks,14,.52,1.92),big=blocks=>grid(blocks,14,1.08,5.02);
const goal={x:0,z:8},start={x:0,z:0};
const ring=[wall(-4,-3,-3.9,4),wall(3.9,-3,4,4),wall(-4,4,4,4.2)];
for(const n of [normal(ring),big(ring)]){
 const agent={mesh:{position:{...start}},tideId:1},p=agent.mesh.position;
 const path=n.path(p,goal);
 assert(path.some(v=>v.z<-3)&&path.some(v=>Math.abs(v.x)>4));
 for(let i=0;i<600&&dist(p,goal)>.09;i++){
   const prev={...p};n.step(agent,goal,5,1/60,i/60);
   assert(n.clear(prev,p));assert(dist(p,prev)<=5/60+1e-6);
 }
 assert(dist(p,goal)<.09,'escape U');assert.equal(n.stats.failed,0);
 const taken=[];
 for(let i=0;i<20;i++){
   const p=n.spawn(goal,5,11,i,taken);assert(p&&n.free(p.x,p.z));
   assert(taken.every(q=>dist(q,p)>=2.5));taken.push(p);
 }
}
const alley=[wall(-10,3,-.92,4),wall(.92,3,10,4)];
assert(normal(alley).clear(start,goal));assert(!big(alley).clear(start,goal));
assert(big(alley).path(start,goal).some(v=>Math.abs(v.x)>11));
const bridge=[wall(-10,3,10,4,2.04,3.4)];
assert(normal(bridge).clear(start,goal));assert(!big(bridge).clear(start,goal));
const thin=normal([wall(.49,-5,.5,5)]);
assert(!thin.clear({x:-1,z:0},{x:2,z:0}));
const pushed={mesh:{position:{x:0,z:0}}};
for(let i=0;i<60;i++)thin.step(pushed,{x:4,z:0},4,1/60,i/60);
assert(pushed.mesh.position.x<0&&thin.stats.recovered===1);
const corner=normal([wall(.55,.5,.56,.51)]);
assert(!corner.clear(start,{x:1.5,z:1.5}));
console.log('PASS small / large U detours, continuous moves, clearances, corners, 40 spawns and push recovery');
