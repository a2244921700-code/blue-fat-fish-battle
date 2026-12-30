/* node tests/conquest-test.cjs — deterministic fixed-zone rules and map checks */
'use strict';
const assert=require('node:assert/strict'),rules=require('../js/conquest.js');
const layout=require('../js/fps-map.js').createLayout();
const tactics=new (require('../js/fps-ai.js').Tactics)({
  obstacles:layout.solids,limit:layout.limit,cell:1,surfaces:layout.surfaces,
  jumpAnchors:layout.jumpAnchors,routes:layout.routes
});
const nav=tactics.nav,match=()=>new rules.Match(nav);
function own(g,index,team){
  Object.assign(g.flags[index],{owner:team,value:team==='red'?-1:team==='blue'?1:0});
}
function actor(id,team,p,brain){
  return {id,team,alive:true,position:{x:p.x,y:p.y,z:p.z},eyeY:p.y+1.4,brain};
}
function seconds(g,roster,n){
  let win=null;
  for(let i=0;i<Math.round(n*60)&&!win;i++)win=g.step(roster,1/60);
  return win;
}
function check(label,fn){fn();console.log('PASS',label);}
check('三旗各有可走站点和候选复活位，南北可达',()=>{
  for(const f of match().flags){
    assert.ok(f.spots.length>=10&&f.spawns.length>=10);
    for(const z of [-64,64])assert.ok(nav.route({x:0,y:0,z},f).length>0);
    for(const p of [...f.spots,...f.spawns])assert.ok(nav.clear(p.x,p.z,p.y)&&Math.abs(p.y-f.y)<.25);
  }
});
check('桥上与桥下分层，阵亡者不计入',()=>{
  const g=match(),f=g.flags[1],a=actor('player','blue',f),b=actor('dead','red',f);
  a.position.y=0;b.alive=false;seconds(g,[a,b],9);
  assert.equal(f.value,0);
  a.position.y=f.y;seconds(g,[a,b],7);assert.equal(f.owner,'blue');
  assert.deepEqual(g.score,{red:0,blue:1});
});
check('相同人数僵持，多人加速，中和后再升旗',()=>{
  const g=match(),f=g.flags[0],a=actor('player','red',f),b=actor('b','blue',f);
  seconds(g,[a,b],8);assert.equal(f.value,0);assert.ok(f.contested);
  seconds(g,[a,actor('r','red',f)],5.2);assert.equal(f.owner,'red');
  seconds(g,[b],5);assert.equal(f.owner,null);assert.equal(f.value,0);
  seconds(g,[b],7);assert.equal(f.owner,'blue');
  assert.deepEqual(g.events.map(e=>e.type),['taken','neutral','taken']);
  assert.equal(g.records.player,1);assert.equal(g.records.b,1);
});
check('空旗进度回退，控制中受压后恢复，中和后停止该旗得分',()=>{
  const g=match(),f=g.flags[0],b=actor('b','blue',f);
  seconds(g,[b],2);seconds(g,[],4);assert.equal(f.value,0);
  seconds(g,[b],7);seconds(g,[actor('r','red',f)],2);assert.ok(f.value>0&&f.value<1);
  seconds(g,[],5);assert.equal(f.value,1);
  const prior=g.score.blue;seconds(g,[actor('r','red',f)],5);assert.equal(f.owner,null);
  assert.equal(g.score.blue,prior+4);seconds(g,[],5);assert.equal(g.score.blue,prior+4);
});
check('目标不随队伍规模变化，最低 450 分，默认 600 分',()=>{
  assert.deepEqual([2,3,5].map(rules.targetFor),[450,600,900]);
  assert.equal(match().target,600);
  assert.equal(rules.targetFor(),600);assert.equal(rules.targetFor(7),600);
  assert.equal(new rules.Match(nav,90).target,450);
});
check('双方同时计分，零旗不加分，每面旗每秒 1 分',()=>{
  const g=match();
  seconds(g,[],2);assert.deepEqual(g.score,{red:0,blue:0});
  own(g,0,'red');own(g,2,'blue');seconds(g,[],10);assert.deepEqual(g.score,{red:10,blue:10});
  own(g,1,'red');seconds(g,[],4.9);assert.deepEqual(g.score,{red:18,blue:14});
  seconds(g,[],.1);assert.deepEqual(g.score,{red:20,blue:15});
  own(g,2,'red');seconds(g,[],5);assert.deepEqual(g.score,{red:35,blue:15});
  own(g,0,null);own(g,1,null);own(g,2,null);seconds(g,[],4);assert.deepEqual(g.score,{red:35,blue:15});
});
check('不同模拟帧率得分一致，全占 200 秒达标，胜负锁定',()=>{
  for(const dt of [1/60,.05,.033,1.17]){
    const g=match();g.flags.forEach((_,i)=>own(g,i,'blue'));
    for(let t=0;t<199.5;t+=dt)g.step([],Math.min(199.5-t,dt));
    assert.equal(g.score.blue,597);assert.equal(g.winner,null);
    assert.equal(g.step([],1),'blue');assert.equal(g.score.blue,600);
    const before=g.snapshot();assert.equal(g.step([],10),null);assert.deepEqual(g.snapshot(),before);
  }
});
check('同时同分达标进入加时，双方任一队都可先领先',()=>{
  for(const winner of ['red','blue']){
    const g=match();own(g,0,'red');own(g,2,'blue');g.score={red:599,blue:599};
    assert.equal(g.step([],1),null);assert(g.overtime);assert.equal(g.rounds.length,0);
    g.step([],3);assert.deepEqual(g.score,{red:603,blue:603});
    own(g,1,winner);assert.equal(g.step([],1),winner);
    assert.equal(g.rounds[0].winner,winner);assert.equal(g.rounds[0].overtime,true);
  }
});
check('同一秒同时越线由高分方获胜，不受阵营遍历顺序影响',()=>{
  for(const winner of ['red','blue']){
    const g=match();own(g,0,'red');own(g,1,winner);own(g,2,'blue');
    g.score={red:599,blue:599};assert.equal(g.step([],1),winner);
    assert.equal(g.score[winner],601);assert.equal(g.score[rules.other(winner)],600);
  }
});
check('新回合保留占旗记录和局分，旗圈完全重置，沿用导航和场景引用',()=>{
  const g=match(),f=g.flags[0],a=actor('player','red',f);g.preference='A';
  seconds(g,[a],7);g.score.red=599;assert.equal(g.step([a],1),'red');
  const before=g.elapsed;
  g.resetRound();assert.equal(g.flags[0],f);assert.equal(g.clock,0);
  assert.equal(g.preference,'auto');assert.deepEqual(g.score,{red:0,blue:0});assert.equal(g.winner,null);
  assert(g.flags.every(f=>!f.owner&&!f.red&&!f.blue&&!f.value&&!f.contested));assert.equal(g.events.length,0);
  assert.equal(g.records.player,1);assert.equal(g.caps.red,1);assert.equal(g.rounds[0].winner,'red');
  seconds(g,[],2);assert.ok(Math.abs(g.elapsed-before-2)<1e-7);assert.equal(g.rounds.length,1);
});
check('临近目标时领先方增派防守，落后方尝试夺回产分旗',()=>{
  const g=match(),roster=[];
  own(g,0,'red');own(g,1,'red');own(g,2,'blue');
  for(const team of ['red','blue'])for(let k=0;k<8;k++)roster.push(actor(team+k,team,{x:k,y:0,z:team==='red'?62:-62},{slot:k}));
  function count(team){return roster.filter(a=>a.team===team&&a.brain.order.index!==2).length;}
  g.plan(roster);const r=count('red'),b=count('blue');
  g.score.red=580;g.clock+=2;g.plan(roster);
  assert(count('red')>r);assert(count('blue')>b);
});
check('指定重生区、同帧占位、争夺锁定、危险回基地',()=>{
  const g=match(),f=g.flags[0],a=actor('player','red',f);
  seconds(g,[a],7);g.preference='A';a.alive=false;
  const first=g.deployment('red',0,a,[a],tactics);assert.ok(first);
  const p=g.deployment('red',0,a,[actor('r','red',first)],tactics);
  assert.ok(Math.hypot(p.x-first.x,p.z-first.z)>1.8);
  const b=actor('b','blue',f);
  g.step([b],.03);assert.equal(g.deployment('red',0,a,[a,b],tactics),null);
  g.step([],1);const danger=f.spawns.map((p,i)=>actor('x'+i,'blue',p));
  assert.equal(g.deployment('red',0,a,danger,tactics),null);
  g.preference='base';assert.equal(g.deployment('red',0,a,[],tactics),null);
});
for(const size of [6,8,12,16])check(size+'v'+size+' 档位、分兵、守点与回援',()=>{
  const g=match(),roster=[];
  for(const team of ['red','blue']){
    for(let k=team==='red'?1:0;k<size;k++)roster.push(actor(team+k,team,{x:k,y:0,z:team==='red'?62:-62},{slot:k}));
  }
  g.plan(roster);
  for(const team of ['red','blue']){
    const group=roster.filter(a=>a.team===team);
    assert.equal(new Set(group.map(a=>a.brain.order.index)).size,3);
    assert.equal(new Set(group.map(a=>a.brain.order.spot)).size,group.length);
  }
  const f=g.flags[0];Object.assign(f,{owner:'red',value:-1});g.clock+=2;g.plan(roster);
  const count=role=>roster.filter(a=>a.team==='red'&&a.brain.order.role===role).length;
  const guards=count('defend');assert.ok(guards>0);
  f.blue=1;g.clock+=2;g.plan(roster);assert.ok(count('relieve')>guards);
});
