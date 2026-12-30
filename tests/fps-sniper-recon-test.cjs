'use strict';
const assert=require('node:assert/strict'),{Tactics}=require('../js/fps-ai.js'),E=require('../js/equipment.js');
const weapons={rifle:{magSize:30,reserveMagMul:3,reloadTime:2,shootInterval:.1},pistol:{magSize:12,reloadTime:1,shootInterval:.2},sniper:{magSize:5,reserveMagMul:4,reloadTime:2.8,shootInterval:1.35,sniper:true}};
const wall={min:{x:-40,y:0,z:11},max:{x:40,y:5,z:12}};
function actor(id,team,x,z){return {id,team,alive:true,position:{x,y:1.4,z},eyeY:1.8,aimY:1.4,lowY:.7,hp:100,primary:'sniper',sidearm:'pistol',characterId:'claude_true',goggles:E.createGoggles(E.gogglesId),recon:{readyAt:0,activeUntil:0,contacts:[]}};}
function setup(obstacles=[],fire){const t=new Tactics({obstacles,limit:44,weapons,random:()=>.5,fire}),a=actor('a','blue',0,0),e=actor('e','red',0,28);t.reset(a,0);a.brain.yaw=0;return {t,a,e};}
function step(t,actors,seconds){for(let n=0;n<seconds-1e-7;n+=.05)t.step(actors,Math.min(.05,seconds-n));}
let count=0;function test(name,fn){fn();console.log('PASS | '+name);count++;}
test('红方显著偏向头盔、极少选护目镜，双方狙击配额/头盔差与玩家配装保持',()=>{
 let seed=1,skins=new Set(),red={total:0,helmet:0,goggles:0,bySkin:{}};const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),limits={6:1,8:1,12:2,16:2};
 for(const n of [6,8,12,16])for(const team of ['red','blue'])for(const head of [null,E.helmetId,E.gogglesId])for(const primary of ['rifle','sniper'])for(let k=0;k<150;k++){
  const kit={skin:E.validSkin(null,team),primary,helmet:head===E.helmetId?head:null,goggles:head===E.gogglesId?head:null},p=E.roster(n,team,kit,rng);
  assert.equal(E.botSniperLimit(n),limits[n]);assert.equal(p.teams[team][0].primary,primary);assert.equal(p.teams[team][0].skin,kit.skin);assert.equal(p.teams[team][0].helmet,kit.helmet);assert.equal(p.teams[team][0].goggles,kit.goggles);assert(Math.abs(p.helmets.counts.red-p.helmets.counts.blue)<=2);
  for(const side of ['red','blue']){
   const bots=p.teams[side].filter((_,i)=>!(side===team&&i===0));assert(bots.filter(b=>b.preferred).length>bots.length/2);assert.equal(bots.filter(b=>b.primary==='sniper').length,limits[n]);
   for(const bot of bots){skins.add(bot.skin);assert(E.characters.some(c=>c.id===bot.skin&&c.available&&c.team===side));assert(!(bot.helmet&&bot.goggles));if(side==='red'){if(bot.preferred){assert.equal(bot.helmet,E.helmetId);assert.equal(bot.primary,'rifle');}const counts=red.bySkin[bot.skin]||(red.bySkin[bot.skin]={total:0,helmet:0,goggles:0});for(const c of [red,counts]){c.total++;if(bot.helmet)c.helmet++;if(bot.goggles)c.goggles++;}}if(side==='blue'){assert(bot.helmet||bot.goggles);if(bot.primary==='sniper')assert.equal(bot.goggles,E.gogglesId);}}
  }
 }
 assert.deepEqual([...skins].sort(),['claude_fake','claude_true','deepseek','gpt']);
 for(const c of Object.values(red.bySkin)){assert(c.helmet/c.total>.84&&c.helmet/c.total<.92);assert(c.goggles/c.total>.02&&c.goggles/c.total<.06);}
 console.log('RED HEADGEAR | '+JSON.stringify(red));
});
test('狙击手停步开镜、反应并稳定瞄准后单发射击，保持完整拉栓间隔',()=>{const shots=[];const {t,a,e}=setup([],(bot)=>{assert(bot.brain.scoped);assert(bot.brain.aimStable>=.48);assert(bot.brain.motion.onGround);shots.push(t.clock);return true;});step(t,[a,e],6);assert(shots.length>=3);assert(shots[0]>=.6);for(let i=1;i<shots.length;i++)assert(shots[i]-shots[i-1]>=1.349);assert.equal(t.stats.sniperShots,shots.length);});
test('AI开火立即退镜，失去目标视线也先完成拉栓，弹药不增加',()=>{const {t,a,e}=setup([],()=>true);for(let n=0;n<80&&!a.brain.shots;n++)t.step([a,e],.05);assert.equal(a.brain.shots,1);assert(!a.brain.scoped);const mag=a.brain.magazines.rifle,reserve=a.brain.reserves.rifle;t.obstacles.push(wall);step(t,[a,e],1);assert.equal(a.brain.state,'sniper-cycle');assert(!a.brain.scoped);assert.equal(a.brain.magazines.rifle,mag);assert.equal(a.brain.reserves.rifle,reserve);});
test('AI最后一发完成拉栓后才开始补充弹匣',()=>{const {t,a,e}=setup([],()=>true);a.brain.magazines.rifle=1;for(let n=0;n<80&&!a.brain.shots;n++)t.step([a,e],.05);assert.equal(a.brain.magazines.rifle,0);step(t,[a,e],1.1);assert.equal(a.brain.reload,0);assert.equal(a.brain.magazines.rifle,0);assert.equal(a.brain.reserves.rifle,20);step(t,[a,e],.1);assert(a.brain.reload>0);assert(!a.brain.scoped);});
test('近身改用副武器，切换期间不能射击；拉开距离后回到狙击枪',()=>{let shots=0;const {t,a,e}=setup([],()=>{shots++;return true;});e.position.z=8;step(t,[a,e],.2);assert.equal(a.brain.weapon,'pistol');assert.equal(shots,0);assert(a.brain.switchWait>0);e.position.z=30;step(t,[a,e],2.3);assert.equal(a.brain.weapon,'sniper');assert(!a.brain.scoped||a.brain.switchWait===0);});
test('狙击开镜缩窄视野、延长观察距离；墙体仍能遮挡',()=>{const {t,a,e}=setup();e.position.z=80;assert.equal(t.visible(a,e),null);a.brain.scoped=true;assert(t.visible(a,e));e.position.x=25;assert.equal(t.visible(a,e),null);e.position.x=0;t.obstacles.push(wall);assert.equal(t.visible(a,e),null);});
test('技能只需存活的真Claude与完好护目镜',()=>{for(const patch of ['character','goggles','weapon','scope','reload','switch','air','throw','dead']){const {t,a,e}=setup([wall]);t.clock=20;a.brain.probeAt=0;a.brain.spawnTime=-5;a.brain.scoped=true;if(patch==='character')a.characterId='claude_fake';if(patch==='goggles')a.goggles.charges=0;if(patch==='weapon')a.brain.weapon='pistol';if(patch==='scope')a.brain.scoped=false;if(patch==='reload')a.brain.reload=1;if(patch==='switch')a.brain.switchWait=1;if(patch==='air')a.brain.motion.onGround=false;if(patch==='throw')a.throwing=true;if(patch==='dead')a.alive=false;t.updateRecon(a,[a,e],null);const ok=!['character','goggles','dead'].includes(patch);assert.equal(a.recon.readyAt,ok?80:0,patch);assert.equal(a.recon.contacts.length,ok?1:0,patch);}});
test('完整行为树主动侦察，获得墙后分布并转移/预瞄，但不向墙开枪',()=>{let shots=0;const {t,a,e}=setup([wall],()=>{shots++;return true;});a.brain.spawnTime=-20;a.brain.probeAt=0;step(t,[a,e],.6);assert(t.stats.reconUses===1);assert.equal(a.recon.contacts[0].id,e.id);assert.equal(a.brain.visibleId,null);assert.equal(a.brain.memory.kind,'recon');assert(['recon-reposition','recon-watch'].includes(a.brain.state));assert(t.stats.sniperRepositions>0);assert.equal(shots,0);assert.equal(Object.keys(t.contacts.blue).length,0);});
test('常规武器侦察会绕侧预瞄并规避多方向压力，墙后不射击也不共享坐标',()=>{
 for(const weapon of ['rifle','pistol']){
  let shots=0;const {t,a,e}=setup([wall],()=>{shots++;return true;});
  a.primary='rifle';t.reset(a,0);a.brain.weapon=weapon;a.brain.spawnTime=-30;a.brain.probeAt=0;
  step(t,[a,e],.3);assert.equal(a.brain.state,'recon-flank');assert(a.brain.intelGoal);assert(!a.brain.scoped);
  e.position.z=14;const flank=actor('flank','red',-3,14);
  step(t,[a,e,flank],.2);assert.equal(a.brain.state,'recon-cover');assert.equal(shots,0);assert.equal(Object.keys(t.contacts.blue).length,0);
  a.goggles.charges=0;step(t,[a,e,flank],.2);assert.equal(a.recon.activeUntil,0);assert.equal(a.brain.intel,null);
 }
});
test('侦察仅在3秒期间刷新全场敌方坐标，结束后保留快照而非继续追踪',()=>{const {t,a,e}=setup([wall]);a.brain.scoped=true;t.clock=20;a.brain.spawnTime=0;a.brain.probeAt=0;const friend=actor('f','blue',2,0),far=actor('far','red',180,150);t.updateRecon(a,[a,e,friend,far],null);assert.equal(a.recon.activeUntil,23);assert.equal(a.recon.readyAt,80);assert.deepEqual(a.recon.contacts.map(c=>c.id),['e','far']);e.position.x=6;t.clock=20.2;t.updateRecon(a,[a,e,friend,far],null);assert.equal(a.recon.contacts[0].position.x,6);t.clock=23.1;e.position.x=10;t.updateRecon(a,[a,e,friend,far],null);assert.equal(a.recon.contacts[0].position.x,6);t.clock=26.3;assert.equal(t.reconContact(a),null);});
test('死亡/复活及回合重置不刷新60秒冷却，时间到期后才可再次使用',()=>{const {t,a,e}=setup([wall]);t.clock=20;a.brain.scoped=true;a.brain.probeAt=0;a.brain.spawnTime=0;t.updateRecon(a,[a,e],null);const deadline=a.recon.readyAt;a.alive=false;t.updateRecon(a,[a,e],null);assert.equal(a.recon.activeUntil,0);a.alive=true;t.clock=25;t.reset(a,0);assert.equal(a.recon.readyAt,deadline);a.brain.scoped=true;a.brain.probeAt=0;a.brain.spawnTime=0;t.updateRecon(a,[a,e],null);assert.equal(t.stats.reconUses,1);t.clock=80.1;t.updateRecon(a,[a,e],null);assert.equal(t.stats.reconUses,2);assert.equal(a.recon.readyAt,140.1);});
test('只有护目镜损坏终止刷新，退镜、换弹和空中保持',()=>{for(const state of ['broken','scope','reload','air']){const {t,a,e}=setup([wall]);t.clock=20;a.brain.scoped=true;a.brain.probeAt=0;a.brain.spawnTime=0;t.updateRecon(a,[a,e],null);if(state==='broken')a.goggles.charges=0;if(state==='scope')a.brain.scoped=false;if(state==='reload')a.brain.reload=1;if(state==='air')a.brain.motion.onGround=false;t.clock=20.2;t.updateRecon(a,[a,e],null);assert.equal(a.recon.activeUntil,state==='broken'?0:23);assert.equal(a.recon.readyAt,80);}});
test('狙击射线有友军时不开火',()=>{let shots=0;const {t,a,e}=setup([],()=>{shots++;return true;}),friend=actor('f','blue',0,10);step(t,[a,e,friend],2);assert.equal(shots,0);assert(t.stats.blockedShots>0);});
test('没有装备侦察时，隐藏敌人的位置不会被写入记忆',()=>{const {t,a,e}=setup([wall]);a.goggles=E.createGoggles(null);a.brain.spawnTime=-25;a.brain.probeAt=0;step(t,[a,e],2);assert.equal(a.recon.contacts.length,0);assert.equal(a.brain.memory,null);assert.equal(t.stats.reconUses,0);});
test('侦察发现近身威胁后改用副武器并保留效果，不重置冷却',()=>{const {t,a,e}=setup([wall]);t.clock=20;a.brain.scoped=true;a.brain.probeAt=0;a.brain.spawnTime=0;e.position.z=6;t.updateRecon(a,[a,e],null);t.chooseCombatWeapon(a,null);assert.equal(a.brain.weapon,'pistol');assert.equal(a.recon.activeUntil,23);assert.equal(a.recon.readyAt,80);});
test('侦察发现背后近敌时，不会继续只盯着正面远敌',()=>{const {t,a,e}=setup();t.clock=20;a.brain.scoped=true;const flank={id:'flank',position:{x:2,y:1.4,z:-5},time:20};a.recon.contacts=[flank];assert(t.chooseCombatWeapon(a,e));assert.equal(a.brain.weapon,'pistol');assert.equal(a.brain.memory.position.z,-5);a.brain.switchWait=0;assert(t.defendRecon(a,[a,e],.1));assert.equal(a.brain.state,'recon-defend');assert.equal(a.brain.aim.z,-5);assert(a.brain.yaw>0);});
test('侦察显示侧翼多人威胁时，狙击手重新寻找交火位置',()=>{const {t,a,e}=setup();t.clock=20;a.recon.contacts=[{id:'f1',position:{x:12,y:1.4,z:0},time:20},{id:'f2',position:{x:-12,y:1.4,z:0},time:20}];a.brain.react=0;assert(t.sniperDecision(a,e,{x:0,y:1.4,z:28},[a,e],.05));assert.equal(a.brain.state,'recon-reposition');assert(t.stats.sniperRepositions>0);});
test('GPT 人机弹挂只在部署增加备弹，机枪按叠加后的速度换弹',()=>{
 const {t,a,e}=setup([wall]);
 t.weapons={...t.weapons,lmg:{magSize:60,reserveMagMul:3,reloadTime:2.43/.8,shootInterval:.1/1.5,moveMul:.9}};
 a.primary='lmg';a.chest=E.chestId;a.characterId='gpt';t.reset(a,0);
 assert.equal(a.brain.reserves.rifle,420);assert.equal(a.brain.reserves.sidearm,96);
 a.brain.magazines.rifle=0;t.step([a,e],.05);assert(Math.abs(a.brain.reload-2.43/.8/1.6)<1e-6);
 step(t,[a,e],1.91);assert.equal(a.brain.magazines.rifle,60);assert.equal(a.brain.reserves.rifle,360);
});
test('夺旗侦察对旗区威胁排序，远敌不会诱使守点角色脱离任务',()=>{
 const {t,a,e}=setup([wall]);a.primary='rifle';t.reset(a,0);
 a.brain.spawnTime=-20;a.brain.probeAt=0;a.brain.order={index:0,role:'defend'};
 const threat=actor('threat','red',12,30);let kept=0;
 t.objectives={flags:[{x:12,z:30,r:5}],plan(){},act(){kept++;return true;}};
 step(t,[a,e,threat],.2);
 assert.equal(a.brain.intel.id,'threat');assert.equal(a.brain.state,'recon-guard');
 assert(kept>0);assert.equal(a.brain.shots,0);assert.equal(t.stats.reconUses,1);
});
console.log(count+' sniper/recon scenarios passed');
