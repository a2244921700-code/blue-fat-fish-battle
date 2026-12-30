'use strict';
const assert=require('node:assert/strict'),E=require('../js/equipment.js'),C=require('../js/actor-collision.js'),P=require('../js/player-physics.js');
let passed=0;function test(name,fn){fn();passed++;console.log('PASS | '+name);}
const head={damageType:'bullet',hit:{part:'head'}},id=E.helmetId;
test('四名实机角色可用、四名预告保留',()=>{assert.equal(E.characters.length,8);assert.deepEqual(E.characters.filter(c=>c.available).map(c=>c.id),['deepseek','claude_fake','claude_true','gpt']);});
test('GPT娘可作为蓝方出战，跨阵营装配无效，保存后仍为本人选择',()=>{
 const lo=E.equip({skins:{red:'claude_fake'}},'blue','skin','gpt');
 assert.deepEqual(E.normalize(JSON.parse(JSON.stringify(lo))).skins,{red:'claude_fake',blue:'gpt'});
 assert.deepEqual(E.choices('skin','blue').map(c=>c.id),['claude_true','gpt']);
 assert.deepEqual(E.equip(lo,'red','skin','gpt'),lo);
});
test('新默认红deepseek蓝真Claude、非法角色回退',()=>{assert.deepEqual(E.normalize().skins,{red:'deepseek',blue:'claude_true'});assert.equal(E.normalize({skin:'qwen'}).skin,'deepseek');assert.equal(E.normalize({skin:'claude_fake'}).skin,'claude_fake');});
test('阵营四对四，伪Claude回红方、真Claude蓝方',()=>{assert.deepEqual(Object.fromEntries(E.characterPreviewGroups.map(g=>[g.id,g.characters])),{red:['deepseek','claude_fake','kimi','qwen'],blue:['claude_true','grok','gpt','gemini']});assert.equal(new Set(E.characterPreviewGroups.flatMap(g=>g.characters)).size,8);});
test('旧蓝伪Claude存档迁移，保留有效红方配置及其他装备',()=>{const c=E.normalize({skins:{red:'deepseek',blue:'claude_fake'},team:'red',secondary:'fishpistol',helmet:id});assert.deepEqual(c.skins,{red:'deepseek',blue:'claude_true'});assert.equal(c.team,'red');assert.equal(c.helmet,id);assert.equal(c.secondary,'fishpistol');assert.deepEqual(E.normalize(c),c);});
test('可分别配装红方伪Claude和蓝方真Claude',()=>{assert.deepEqual(E.normalize({skins:{red:'claude_fake',blue:'claude_true'}}).skins,{red:'claude_fake',blue:'claude_true'});});
test('头部装备共一位，非法双装备存档会修正',()=>{assert.equal(E.normalize({}).helmet,null);assert.equal(E.normalize({helmet:id}).helmet,id);assert.equal(E.normalize({helmet:id,goggles:E.gogglesId}).helmet,null);assert.equal(E.normalize({helmet:id,goggles:E.gogglesId}).goggles,E.gogglesId);});
test('旧通用配装迁移到两队，保存再读取结果不变且两队不共享对象',()=>{const n=E.normalize({primary:'sniper',secondary:'fishpistol',goggles:E.gogglesId});assert.equal(n.version,2);assert.deepEqual(n.loadouts.red,n.loadouts.blue);assert.notEqual(n.loadouts.red,n.loadouts.blue);assert.equal(n.loadouts.red.goggles,E.gogglesId);assert.deepEqual(E.normalize(JSON.parse(JSON.stringify(n))),n);});
test('红蓝独立换枪、换头部装备，兼容字段不覆盖已保存的分队配置',()=>{let n=E.normalize();n=E.equip(n,'red','primary','sniper');n=E.equip(n,'red','head',id);n=E.equip(n,'blue','secondary','fishpistol');n=E.equip(n,'blue','head',E.gogglesId);assert.equal(E.forTeam(n,'red').primary,'sniper');assert.equal(E.forTeam(n,'blue').primary,'rifle');assert.equal(E.forTeam(n,'red').helmet,id);assert.equal(E.forTeam(n,'blue').goggles,E.gogglesId);const switched=E.normalize({...n,team:'red',primary:'rifle'});assert.equal(switched.primary,'sniper');assert.equal(switched.secondary,'pistol');assert.deepEqual(switched.loadouts,n.loadouts);});
test('指定阵营卸装不改另一队，重新佩戴同位装备替换原有装备',()=>{let n=E.normalize({helmet:id});n=E.equip(n,'blue','head',E.gogglesId);assert.equal(n.loadouts.blue.helmet,null);assert.equal(n.loadouts.red.helmet,id);n=E.equip(n,'blue','head',null);assert.equal(n.loadouts.blue.goggles,null);assert.equal(n.loadouts.red.helmet,id);});
test('槽位选择只允许已有同位置物品与同阵营已开放角色',()=>{const n=E.normalize();for(const [team,slot,item]of [['red','skin','claude_true'],['blue','skin','gemini'],['red','primary','pistol'],['red','head','sniper'],['blue','shield','energy-shield'],['red','grenade','grenade']])assert.deepEqual(E.equip(n,team,slot,item),n);assert.deepEqual(E.choices('skin','red').map(c=>c.id),['deepseek','claude_fake']);assert.deepEqual(E.choices('head','blue').map(c=>c.id),[id,E.gogglesId]);assert.equal(E.forTeam(E.equip(n,'red','skin','claude_fake'),'red').skin,'claude_fake');});
test('八类总览按类别名称排列，头部分类含头盔与护目镜',()=>{assert.equal(E.categories.length,8);assert.equal(E.list().length,11);assert.equal(E.list('primary').length,3);assert.deepEqual(new Set(E.list('helmet').map(i=>i.id)),new Set([id,E.gogglesId]));assert(E.list().slice(0,3).every(i=>i.slot==='primary'));assert.equal(E.normalize({primary:'sniper'}).primary,'sniper');});
test('护目镜四次减伤20%，第四次仍保护、第五次恢复',()=>{const g=E.createGoggles(E.gogglesId);for(let i=0;i<4;i++){const hit=E.protectGoggles(g,100,head);assert.equal(hit.damage,80);assert.equal(hit.broken,i===3);}assert.equal(E.protectGoggles(g,100,head).damage,100);assert.equal(g.charges,0);});
test('身体与无部位爆炸不消耗护目镜、头部近战可减伤',()=>{const g=E.createGoggles(E.gogglesId);for(const hit of [{damageType:'bullet',hit:{part:'chest'}},{damageType:'blast'},{trueDamage:true,hit:{part:'head'}}])assert.equal(E.protectGoggles(g,20,hit).damage,20);assert.equal(g.charges,4);assert.equal(E.protectGoggles(g,20,{damageType:'melee',hit:{part:'head'}}).damage,16);});
test('侦察所有条件必须同时满足，持续3秒冷却60秒',()=>{const valid={pvp:true,alive:true,character:'claude_true',weapon:'sniper',scoped:true,goggles:E.createGoggles(E.gogglesId)};for(const weapon of ['rifle','lmg','sniper','fishpistol','pistol','grenade','knife'])assert(E.canRecon({...valid,weapon,scoped:false}));for(const patch of [{pvp:false},{alive:false},{character:'claude_fake'},{character:'gpt'},{goggles:null},{goggles:{id:E.gogglesId,charges:0}}])assert(!E.canRecon({...valid,...patch}));assert.equal(E.reconDuration,3);assert.equal(E.reconCooldown,60);});
test('弹挂是独立可卸槽，旧档默认无弹挂并保持另一队不变',()=>{
 const kit=E.equip(E.equip(E.normalize({helmet:E.helmetId}),'blue','primary','lmg'),'blue','chest',E.chestId);
 assert.equal(kit.loadouts.blue.chest,E.chestId);assert.equal(kit.loadouts.blue.helmet,E.helmetId);
 assert.equal(kit.loadouts.red.chest,null);assert.equal(kit.loadouts.blue.primary,'lmg');
 assert.equal(E.equip(kit,'blue','chest',null).chest,null);assert(!E.normalize({chest:'bad'}).chest);
});
test('白龙区分角色、备弹、换弹倍率及受击部位',()=>{
 const c=E.chestId;
 for(const id of ['gpt','claude_true','claude_fake','deepseek']){
  const special=id==='gpt';
  assert.equal(E.extraMags(c,id,'primary'),special?4:1);assert.equal(E.extraMags(c,id,'secondary'),special?4:3);
  assert.equal(E.reloadSeconds({reloadTime:2.4},c,id),special?2.4/1.6:2.4);
  for(const part of ['chest','abdomen','pelvis','head','forearm','shin']){
   assert.equal(E.bodyDamage(c,id,100,{hit:{part}}),special&&['chest','abdomen','pelvis'].includes(part)?70:100);
   assert.equal(E.bodyDamage(c,id,100,{hit:{part},trueDamage:true}),100);
  }
  assert.equal(E.bodyDamage(c,id,100),100);assert.equal(E.bodyDamage(c,id,100,{damageType:'blast'}),100);
 }
});
test('GPT人机偏好轻机枪和弹挂，红蓝配装不越界',()=>{
 let seed=1,dragon=0,lmg=0,chest=0,other=0,count=0;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<500;i++)for(const bot of E.roster(8,'red',{},random).teams.blue){
  if(bot.skin==='gpt'){dragon++;lmg+=bot.primary==='lmg';chest+=bot.chest===E.chestId;}else{count++;other+=bot.primary==='lmg';}
 }
 assert(lmg/dragon>.66&&chest/dragon>.75&&other/count<.2);
 console.log({dragon,lmg,chest,other,count});
});
test('标准角色三次减伤85%，第三次有效而第四次不再保护',()=>{const h=E.createHelmet(id,'gpt');for(let i=0;i<3;i++){const r=E.protect(h,70,head);assert.equal(r.damage,10.5);assert.equal(r.broken,i===2);}assert.equal(E.protect(h,70,head).damage,70);assert.equal(h.charges,0);});
test('deepseek娘和伪·Claude娘三次爆头免疫',()=>{for(const c of ['deepseek','claude_fake']){const h=E.createHelmet(id,c);for(let i=0;i<3;i++)assert.equal(E.protect(h,1000,head).damage,0);assert.equal(E.protect(h,1000,head).damage,1000);}});
test('身体/爆炸/近战/零伤害不消耗头盔次数',()=>{const h=E.createHelmet(id,'deepseek');for(const s of [{damageType:'bullet',hit:{part:'chest'}},{damageType:'melee',hit:{part:'head'}},{damageType:'blast'},undefined])assert.equal(E.protect(h,40,s).damage,40);E.protect(h,0,head);assert.equal(h.charges,3);});
test('1000种随机分配、各队规模、玩家戴或不戴均满足差距<=2',()=>{let seed=1;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);let on=0,off=0;for(const n of [6,8,12,16])for(const player of [true,false])for(const team of ['red','blue'])for(let k=0;k<1000;k++){const p=E.allocate(n,player,rng,team);assert.equal(p[team][0],player);assert.equal(p.red.length,n);assert.equal(p.blue.length,n);assert(Math.abs(p.counts.red-p.counts.blue)<=2);on+=p.counts.blue;off+=n-p.counts.blue;}assert(on&&off);});
function actor(x,z,y=0){return {pos:{x,y,z},radius:.46,height:1.9};}
function solve(a,obstacles=[]){return C.solve(a,{move:(a,dx,dz)=>{const y=a.pos.y;P.step({pos:a.pos,velY:0},dx,dz,0,{obstacles,radius:a.radius,height:a.height,gravity:0,limit:100});a.pos.y=y;}});}
test('两名角色贴近时分开，不穿身体',()=>{const a=actor(0,0),b=actor(.5,0);solve([a,b]);assert(b.pos.x-a.pos.x>=.9199);});
test('高速相向移动不交换位置穿透',()=>{const a=actor(2,0),b=actor(-2,0);a.previous={x:-2,y:0,z:0};b.previous={x:2,y:0,z:0};solve([a,b]);assert(a.pos.x<b.pos.x);assert(b.pos.x-a.pos.x>=.9199);});
test('角色靠墙受挤时不会进入墙体',()=>{const a=actor(.46,0),b=actor(.7,0);solve([a,b],[{min:{x:-3,y:0,z:-3},max:{x:0,y:4,z:3}}]);assert(a.pos.x>=.46-1e-5);assert(b.pos.x-a.pos.x>=.9199);});
test('跳跃高度分离后可以越过，不能被侧面推上头顶',()=>{const a=actor(0,0,2),b=actor(0,0);solve([a,b]);assert.equal(a.pos.x,0);assert.equal(a.pos.y,2);const c=actor(0,0),d=actor(.5,0);solve([c,d]);assert.equal(c.pos.y,0);assert.equal(d.pos.y,0);});
test('落到另一角色头顶形成支撑，跳起撞到上方角色被挡下',()=>{const a=actor(0,0,1.7),b=actor(0,0);a.previous={x:0,y:2.2,z:0};solve([a,b]);assert(a.land);assert.equal(a.pos.y,1.9);const c=actor(0,0,.6),d=actor(0,0,2.1);c.previous={x:0,y:0,z:0};solve([c,d]);assert(c.ceiling);assert(Math.abs(c.pos.y-.2)<1e-5);});
console.log(passed+' equipment / collision checks passed.');
