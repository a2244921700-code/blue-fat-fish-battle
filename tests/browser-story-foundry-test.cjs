/* Actual Edge input, pointer unlock/relock, unselected recording branch and legacy keys. */
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.setDefaultTimeout(7500);
 page.on('pageerror',e=>errors.push(e.message));
 async function check(s,fn){assert(await page.evaluate(fn),s);console.log('PASS',s);}
 try{
   await page.addInitScript(()=>{
     if(!sessionStorage.getItem('seeded')){
       sessionStorage.setItem('seeded','1');
       localStorage.setItem('bff_save_v1',JSON.stringify({v:2,story:{unlocked:3,checkpoint:{step:'line',factory:{spawn:[0,-7,0]}}}}));
     }
   });
   const url=process.env.FISH_TEST_URL||'http://127.0.0.1:8123';
   async function openChapter(){
     await page.goto(url);await page.waitForFunction(()=>window.FishGame);
     await page.click('#btn-start');await page.click('#btn-mode-campaign');await page.click('#btn-story-3');
     await page.waitForFunction(()=>document.querySelector('#loading-overlay').classList.contains('hidden'),null,{timeout:90000});
     if(await page.locator('#pointer-overlay').isVisible())await page.click('#btn-pointer-enter');
     await page.waitForFunction(()=>document.pointerLockElement&&FishGame.__debug.getState()==='playing',null,{timeout:6000});
     await page.evaluate(()=>{window.d=FishGame.__debug;window.r=d.getStory().runtime;});
   }
   await openChapter();
   await check('恢复任务与现场位置',()=>r.step==='line'&&Math.abs(d.getPlayer().pos.z+7)<.05);
   await check('旧存档六处检查点可恢复，清除旧巡逻机与掉落索引',()=>['power','archive','pod','relay','escape','road'].every(step=>{
     const s=FishStoryKit.normalize({checkpoint:{step,loot:3,defeated:5}}).checkpoint;
     return s.step===step&&s.loot===0&&s.defeated===0&&s.factory.freed===['relay','escape','road'].includes(step)&&s.factory.lab===['pod','relay','escape','road'].includes(step);
   }));
   await page.keyboard.press('m');await page.waitForFunction(()=>!document.pointerLockElement);
   await page.waitForTimeout(240);
   await check('地图主动释放锁定，不触发暂停菜单',()=>r.state.modal==='works'&&d.getState()==='playing'&&!document.pointerLockElement);
   await page.click('#works-panel [data-code="tab1"]');
   await check('鼠标翻页查看夜班线索',()=>document.querySelector('#works-panel h2').textContent==='第十三份饭');
   await page.click('#works-panel header button');
   await page.waitForFunction(()=>document.pointerLockElement,null,{timeout:4000});
   await check('关闭地图回到锁定视角',()=>!r.state.modal&&d.getState()==='playing');
   await page.keyboard.press('f');await page.waitForFunction(()=>!document.pointerLockElement);
   await page.keyboard.press('h');await page.click('#works-panel [data-code="turn7"]');
   await check('连续终端不抢鼠标',()=>document.querySelectorAll('.works-options button').length===2&&!document.pointerLockElement&&d.getState()==='playing');
   await page.click('#works-panel [data-code="pick1"]');
   await page.waitForFunction(()=>document.pointerLockElement,null,{timeout:4000});
   for(let i=0;i<5&&await page.evaluate(()=>r.state.modal==='dialog');i++)await page.keyboard.press('f');
   await check('仅保留原声，工人延迟撤离，北库巡逻机仍在',()=>r.step==='gantry'&&r.state.run.factory.tape&&!r.state.run.factory.workers&&!r.patrol.guards[6].dead);
   await openChapter();
   await check('原声分支与大门状态跨刷新保留',()=>r.step==='gantry'&&r.state.run.factory.tape&&!r.state.run.factory.workers&&r.world.props.factory.nav.clear(23,-12,23,-17));
   assert.deepEqual(errors,[]);
 }catch(e){
   console.log(await page.evaluate(()=>[window.FishGame?.__debug?.getState(),window.r?.step,window.r?.state.modal,!!document.pointerLockElement,document.querySelector('#works-panel h2')?.textContent]));
   await page.screenshot({path:path.join(process.env.FISH_TEST_OUTPUT?process.env.FISH_TEST_OUTPUT+'-error.jpg':'foundry-error.jpg')});
   throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
