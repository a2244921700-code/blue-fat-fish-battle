/* File-mode game, real GLTFLoader and WebGL. No business-logic mocks. */
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const out=process.env.FISH_TEST_OUTPUT;
 if(out)fs.mkdirSync(out,{recursive:true});
 try{
 const page=await browser.newPage({viewport:{width:1336,height:810}}),errors=[];
 const check=(name,val)=>{assert.ok(val,name);console.log('PASS',name);};
 page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message);});
 page.on('console',m=>{if(/潮汐领主|WebGLProgram: Shader Error/.test(m.text()))console.log(m.text());});
 await page.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=cb=>raf(t=>{if(!window.freezeSimulation)cb(t);});});
 await page.goto(pathToFileURL(path.resolve(__dirname,'..','index.html')).href);
 await page.click('#btn-start');check('大厅不请求领主包',await page.evaluate(()=>!FishTideBoss.ready()));
 await page.click('#btn-mode-endless');await page.click('#btn-map-desert');
 await page.waitForFunction(()=>document.getElementById('loading-overlay').classList.contains('hidden')&&FishGame.__debug.getCharacters().local,null,{timeout:90000});
 await page.evaluate(()=>{
   window.freezeSimulation=true;window.d=FishGame.__debug;d.enterFallback();d.setState('playing');
   window.step=n=>{for(let j=0;j<n;j++)d.update(1/60);};
   window.go=(x,z)=>{d.getPlayer().pos.set(x,0,z);d.getPlayer().velY=0;};
   window.goal=i=>{const p=d.getTide().objective.points[i];go(p.x,p.z);};
   step(9);
 });
 const shot=async(name)=>{if(out)await page.screenshot({path:path.join(out,name+'.png')});};
 check('无尽载入实际领主包',await page.evaluate(()=>FishTideBoss.ready()));
 check('带随机掩体时可寻路并接近玩家',await page.evaluate(()=>{
   d.startWave(1);
   const live=d.getEnemies().filter(e=>e.alive),dist=e=>e.mesh.position.distanceTo(d.getPlayer().pos);
   const before=live.map(dist);
   step(210);const stats=d.getTide().normal;
   const ok=live.filter((e,i)=>dist(e)<before[i]-3).length>=3&&stats.searches+stats.shortcuts>=6&&stats.failed===0;
   console.log(JSON.stringify(stats));d.restart();d.clearCovers();d.setState('playing');step(9);return ok;
 }));
 await page.keyboard.press('n');
 await page.evaluate(()=>{step(18);d.renderFrame();});
 await shot('beacon');
 check('第一波包含可达目标和六个分散出生点',await page.evaluate(()=>d.getTide().objective.type===0&&new Set(d.getEnemies().map(e=>e.mesh.position.x+','+e.mesh.position.z)).size===6));
 check('站圈得到一格潮能',await page.evaluate(()=>{d.inertEnemies();goal(0);step(96);return d.getTide().bank===1&&d.getTide().objective.done;}));
 await page.evaluate(()=>{d.killAllEnemies();step(12);});
 await page.keyboard.press('q');
 check('空放不消耗',await page.evaluate(()=>d.getTide().bank===1));
 await page.keyboard.press('n');
 check('接力第二站保留中途进度',await page.evaluate(()=>{d.inertEnemies();goal(0);step(78);goal(0);step(26);go(0,40);step(25);const g=d.getTide().objective;return g.step===2&&g.points[0].held>0&&!g.done;}));
 check('接力只结算一次',await page.evaluate(()=>{goal(0);step(98);return d.getTide().bank===2&&d.getTide().count===2;}));
 check('击败信使后回收金标',await page.evaluate(()=>{d.killAllEnemies();d.startWave(3);d.inertEnemies();d.killKindForTest('normal');step(6);goal(0);step(30);return d.getTide().count===3;}));
 check('守点可暂停，最多三格',await page.evaluate(()=>{d.killAllEnemies();d.startWave(4);d.inertEnemies();goal(0);step(110);const t=d.getTide().clock;d.setState('paused');step(120);if(d.getTide().clock!==t)return false;d.setState('playing');step(166);return d.getTide().bank===3&&d.getTide().count===4;}));
 check('双潮二选一，完成金色站加补给',await page.evaluate(()=>{d.killAllEnemies();d.startWave(5);d.inertEnemies();const v=d.getNadeCount();if(d.getTide().objective.points.length!==2)return false;goal(1);step(90);return d.getNadeCount()===v+1&&d.getTide().objective.points.length===0;}));
 await page.evaluate(()=>{d.killAllEnemies();go(0,40);step(285);const b=d.getBoss();b.mesh.position.set(0,3,29);b.fireTimer=.6;step(7);d.renderFrame();});
 await shot('combat');
 check('自然刷出领主，预警开始',await page.evaluate(()=>d.getBoss().rig&&d.getBoss().telegraph>0));
 await page.keyboard.press('q');
 check('退潮打断蓄力并冻结领主',await page.evaluate(()=>{step(70);return d.getBoss().stunned>0&&d.getBossShots().length===0&&d.getTide().bank===2;}));
 await page.keyboard.press('q');
 check('冷却期不可连按',await page.evaluate(()=>d.getTide().bank===2));
 await page.addStyleTag({content:'body>*:not(#game-canvas):not(script){visibility:hidden!important}'});
 const palette=[];
 for(let i=0;i<5;i++){
   const info=await page.evaluate(i=>{
    d.clearBossNow();d.clearProjectiles();d.killAllEnemies();go(0,40);d.setState('playing');
    d.setBossKillCount(i*4);d.spawnBossNow(i);const b=d.getBoss();b.mesh.position.set(0,3,28);
    step(66);
    const cam=new THREE.PerspectiveCamera(39,innerWidth/innerHeight,.07,250);cam.position.set(3.25,2.74,b.mesh.position.z+9.19);cam.lookAt(0,2.62,b.mesh.position.z);d.renderFrame(cam);
    let skinned=0,triangles=0,hair,valid=true;
    b.mesh.traverse(o=>{if(o.isSkinnedMesh){skinned++;triangles+=o.geometry.index.count/3;
      if(!o.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))valid=false;
      if(o.material.name==='Tide_hair')hair=o.material.emissive.getHexString();
    }});
    const head=b.rig.capsules[0];
    return {mode:b.mode,hat:!!b.mesh.getObjectByName("RiceBowl"),motion:b.motion,skinned,triangles,hair,valid,head:head.b.y,prop:b.weapon.children[0].geometry.name,anchor:b.weapon.position.toArray()};
   },i);
   console.log(JSON.stringify(info));
   check(info.mode+' 的骨骼、模型和头部胶囊',info.skinned>=16&&info.triangles>100000&&info.valid&&info.head>4&&info.head<6&&!!info.hair);
   check(info.mode+' 的头饰配置',info.hat===(info.mode==='barrage'));
   palette.push(info.hair);
   await shot('form-'+i);
   check(info.mode+' 半血换色',await page.evaluate(before=>{const b=d.getBoss();d.setBossHp(b.maxHp*.42);step(2);let c;b.mesh.traverse(o=>{if(o.material?.name==='Tide_hair')c=o.material.emissive.getHexString();});return c!==before;},info.hair));
 }
 check('形态配色不同',new Set(palette).size===5);
 check('锁定冲锋路线后侧移不会继续追踪，停顿不漂移',await page.evaluate(()=>{
   d.clearBossNow();d.clearProjectiles();d.killAllEnemies();go(0,40);d.setBossKillCount(0);d.spawnBossNow(1);
   const b=d.getBoss();b.mesh.position.set(0,3,27);step(68);
   if(!b.rushLock||!b.rushLane?.visible||b.motion!=='Coil')throw Error('lock '+JSON.stringify([b.chargeCd,b.motion,b.rushLock,d.getState(),d.getPlayer().pos]));
   const p=b.weapon.position.clone(),k=b.rig.capsules[0].a.clone();
   d.setState('paused');step(36);d.setState('playing');
   if(!b.weapon.position.equals(p)||!k.equals(b.rig.capsules[0].a))throw Error('pause '+JSON.stringify([b.weapon.position.distanceTo(p),k.distanceTo(b.rig.capsules[0].a)]));
   go(4,40);step(36);
   if(!b.chargeDir)throw Error('dash '+JSON.stringify([b.motion,b.chargeT,b.chargeCd,b.stunned]));return b.motion==='Surge'&&!b.rushLane.visible&&Math.abs(b.chargeDir.x)<.001;
 }));
 check('实际播放走跑、抬手、出招及硬直，手部与尾部骨骼移动',await page.evaluate(()=>{
   d.clearBossNow();d.clearProjectiles();d.killAllEnemies();go(0,40);d.spawnBossNow(0);
   const b=d.getBoss(),seen=new Set(),tail=[],hand=[];
   b.mesh.position.set(0,3,19);b.fireTimer=2;
   let fin;b.mesh.traverse(o=>{if(o.isBone&&o.name.endsWith('TideFin'))fin=o;});
   for(let j=0;j<210;j++){
     if(j===162)b.stunned=.55;
     step(1);seen.add(b.motion);tail.push(fin.quaternion.y);hand.push(b.weapon.position.y);
   }
   return ['Emerge','Stride','Focus','Release','Stagger'].every(m=>seen.has(m))&&
     Math.max(...tail)-Math.min(...tail)>.01&&Math.max(...hand)-Math.min(...hand)>.24;
 }));
 check('主动召唤与召唤动作同步',await page.evaluate(()=>{
   d.clearBossNow();d.clearProjectiles();d.killAllEnemies();go(0,40);d.spawnBossNow(2);
   const b=d.getBoss();b.mesh.position.set(0,3,27);b.summonTimer=1.6;step(73);
   const ready=b.motion==='Rally';step(31);
   return ready&&b.motion==='Release'&&d.getEnemies().some(e=>e.alive&&e.tideMinion);
 }));
 console.log('NAV',await page.evaluate(()=>d.getTide()));
 check('重开清除潮能、目标与首领',await page.evaluate(()=>{d.restart();step(5);return !d.getBoss()&&!d.getTide().bank&&!d.getTide().objective;}));
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
