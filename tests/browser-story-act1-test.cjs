/* WebGL campaign route. Time is deterministic. Approach points are placed for
 * the combat checks, but interactions, walking and both drives use game input. */
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.env.FISH_TEST_OUTPUT||path.join(__dirname,'story-act1-results');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource')){console.error(m.text());errors.push(m.text());}});
async function check(name,fn){
 let value=await page.evaluate(fn);
 assert(value,name);console.log('PASS',name);
}
async function shot(name,clean=false){
 await page.evaluate(clean=>{if(clean)document.querySelector('#story-hud').style.visibility='hidden';d.renderFrame();requestAnimationFrame(()=>{});},clean);
 await page.waitForTimeout(330);
 await page.evaluate(()=>d.renderFrame());
 await page.screenshot({path:path.join(dir,name+'.jpg'),quality:90});
 if(clean)await page.evaluate(()=>document.querySelector('#story-hud').style.visibility='');
}
try{
 await page.addInitScript(()=>{const raf=requestAnimationFrame;window.paintGame=()=>{if(window.frozen&&window.d)d.renderFrame();raf(paintGame);};requestAnimationFrame=cb=>raf(t=>{if(!window.frozen)cb(t);});});
 await page.goto(process.env.FISH_TEST_URL||'http://localhost:8123/');await page.waitForFunction(()=>window.FishGame);
 await page.click('#btn-start');await page.click('#btn-mode-campaign');
 await page.waitForTimeout(580);await page.screenshot({path:path.join(dir,'00-menu.jpg')});
 await page.click('#btn-story-1');
 await page.waitForFunction(()=>document.querySelector('#loading-overlay').classList.contains('hidden')||document.getElementById('loading-back').classList.contains('hidden')===false,null,{polling:100,timeout:90000});
 await page.evaluate(()=>{
  window.frozen=true;window.d=FishGame.__debug;d.enterFallback();d.setState('playing');
  window.r=d.getStory().runtime;window.p=d.getPlayer();
  window.storyHelpers=()=>{
  window.key=(code,down)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
  window.tap=(s='F')=>{let code=s.length===1?'Key'+s:s;key(code,true);key(code,false);};
  window.tick=n=>{for(let time=0;time<n-.00001;time+=1/30)d.update(Math.min(1/30,n-time));};
  window.place=(x,z,yaw=0,pitch=-.1)=>{p.pos.set(x,0,z);p.yaw=yaw;p.pitch=pitch;tick(.04);};
  window.walk=(x,z)=>{
   key('KeyW',true);key('ShiftLeft',true);
   for(let j=0;j<190;j++){
    let dx=x-p.pos.x,dz=z-p.pos.z;
    if(Math.hypot(dx,dz)<.14)break;
    p.yaw=Math.atan2(-dx,-dz);d.update(1/30);
   }
   key('KeyW',false);key('ShiftLeft',false);
   if(Math.hypot(x-p.pos.x,z-p.pos.z)>.3)throw Error('walk blocked '+JSON.stringify([x,z,p.pos]));
  };
  window.lines=()=>{for(let j=0;j<15&&r.state.modal==='dialog';j++)tap('E');tick(.08);};
  window.driveRoad=()=>{
    key('KeyW',true);
    key('KeyD',true);tick(r.step==='road'?.964:.94);key('KeyD',false);
    for(let i=0;i<450&&r.driving()&&!r.state.modal;i++){
      let offset=p.pos.x+r.state.turn*.54;
      key('KeyD',offset<-.043);key('KeyA',offset>.043);d.update(1/30);
    }
    key('KeyD',false);key('KeyA',false);
    key('KeyW',false);tick(1.16);
  };
  window.expectStep=k=>{if(r.step!==k)throw Error(k+' required but '+JSON.stringify([r.state.run,r.state.modal,p.pos,document.querySelector('#ch-toast').textContent]));};
  window.actions=keys=>{for(let s of keys)tap(s);tick(.08);};
  window.go=(x,z)=>place(x,z);
  window.visit=(x,z)=>{go(x,z);tap();lines();};
  window.knock=()=>{
    for(let n=0;n<3;n++){
      for(let j=0;j<170;j++){
        let delta=Math.abs(parseFloat(document.querySelector('.works-pulse i').style.left)-parseFloat(document.querySelector('.works-pulse b').style.left));
        if(delta<8)break;
        tick(1/30);
      }
      tap();tick(.05);
    }
  };
  window.midway=()=>{
    visit(-31,39);expectStep('manifest');visit(23,28);expectStep('diner');
    tick(1.25);visit(-30,-6.25);expectStep('line');
  };
  window.puzzle=(cell=true)=>{
    if(cell)visit(33,-8.4);
    go(0,-7);tap();
    // Bottom cable connected with nine turns, or one assisted turn below.
    if(cell)actions('FFFS DDF DFF WFFF'.replaceAll(' ',''));else actions('HF');
  };
  window.hoist=()=>{tap();lines();expectStep('gantry');tick(1.3);go(27,-30);tap();actions('SSFDDSDDF');lines();expectStep('transfer');tick(1.25);visit(0,-48);tick(1.2);expectStep('archive');};
  window.follow=(x,z)=>{go(x,z);tick(5.48);tap();lines();};
  window.investigate=()=>{
    visit(0,25);tick(1.2);expectStep('trace');
    for(let [x,z] of [[-14,13],[-35,3],[-23,-11],[15,3],[35,-5],[21,-11]])visit(x,z);
    expectStep('mix');go(0,25);tap();actions('DFDFF');lines();expectStep('echo');
    follow(1.6,11.45);follow(-1.45,2.55);follow(0,-11.5);tick(1.3);expectStep('pod');
  };
  window.agent=(key,x,z,n=6)=>{
    tap('Q');if(r.state.modal==='works'){tap();lines();}
    go(x,z);tick(n);tap();lines();expectStep(key);tick(1.23);
  };
  };window.storyHelpers();tick(.1);paintGame();
 });
 await check('肩后视角与独立故事 HUD',()=>r.step==='signal'&&!r.firstPerson()&&d.getCharacters().local.weaponId==='unarmed'&&!d.getCharacters().view.root.visible&&getComputedStyle(document.querySelector('#hud')).display==='none');
 await shot('01-home');
 await page.evaluate(()=>{walk(-4.32,-2.08);tap();tick(.08);});
 await check('进入电台',()=>r.state.modal==='tune');await shot('02-tune');
 await check('接收求救录音',()=>{for(let i=0;i<6;i++)tap('D');tap();lines();return r.step==='host';});
 await page.evaluate(()=>{walk(-4.5,1.5);walk(-.5,1.5);walk(.67,.82);p.yaw=-.86;p.pitch=-.02;tick(.12);tap();tick(.04);});
 await check('静态梁字角色与临时男声',()=>r.state.modal==='dialog'&&!!r.world.group.getObjectByName('host')&&Object.keys(FISH_VOICE_BANK).includes('night-dock'));
 await shot('03-host');await page.evaluate(()=>{lines();walk(0,-3.74);walk(0,-6.41);walk(-4.87,-6.61);tap();tap();tick(.1);});
 await check('误选车次只提示线索，保留本幕进度',()=>r.step==='slip'&&r.state.modal==='waybill'&&!!document.querySelector('[data-verdict]').textContent);
 await shot('03-waybill');await page.evaluate(()=>{tap('D');tap();lines();});
 await check('餐盒与饮料',()=>r.step==='exit'&&r.state.bag.counts.rice&&r.state.bag.counts.soda);
 await page.evaluate(()=>{walk(0,-6.5);walk(0,-3.55);walk(2.96,2.2);walk(6.53,3.05);walk(6.53,6.3);walk(.1,8.7);tap();tick(1.2);});
 await check('出门切入第一人称',()=>r.step==='car'&&r.firstPerson()&&d.getStory().saved.unlocked===2);
 await shot('04-street');
 await page.evaluate(()=>{walk(-2.72,74.1);tap();tick(1.1);});
 await check('驾驶跟车视角',()=>r.driving()&&!r.firstPerson()&&!d.getCharacters().local.root.visible);
 await shot('05-car');await shot('act2-drive',true);
 await page.evaluate(()=>driveRoad());
 await check('到厂门并下车',()=>r.step==='yard'&&r.firstPerson()&&r.patrol.guards.length===3);
 await shot('06-yard');
 if(process.env.STORY_WALK==='1'){
  // No placement or health/quest writes. The robot positions set the controller's
  // desired heading, the same movement/collision code is used as on the desktop.
  await page.evaluate(()=>{
   window.tailGuard=(i,side=1)=>{
     let g=r.patrol.guards[i];key('KeyW',true);key('ShiftLeft',true);
     for(let j=0;j<120;j++){
       const x=g.pos.x-p.pos.x,z=g.pos.z+side*1.52-p.pos.z;
       if(Math.hypot(x,z)<.25)break;
       p.yaw=Math.atan2(-x,-z);d.update(1/30);
     }
     key('KeyW',false);key('ShiftLeft',false);
     if(!r.patrol.behind(g)){
       key('KeyW',true);key('ShiftLeft',true);p.yaw=0;tick(.45);key('KeyW',false);key('ShiftLeft',false);
     }
     tap();tick(.15);
     if(!g.dead)throw Error('missed guard '+JSON.stringify([i,p.pos,g.pos,g.model.rotation.y]));
   };
   walk(-7.5,-32.7);walk(-7.42,-36.53);tailGuard(0);
   walk(-5,-42.68);walk(1,-42.7);walk(1,-50.92);walk(7,-50.91);tailGuard(1,-1);
   walk(6.74,-51.34);walk(-1.62,-51.49);tailGuard(2);
   walk(0,-59.23);walk(0,-61.3);tap();tick(1.1);
  });
  await check('连续穿越厂门，无警报',()=>r.step==='power'&&r.state.run.alarms===0);
  await page.evaluate(()=>{
   window.clearLane=()=>{
     for(let j=0;j<48&&r.step!=='yard';j++){
       const g=r.patrol.guards.filter(g=>!g.dead).sort((a,b)=>a.pos.distanceToSquared(p.pos)-b.pos.distanceToSquared(p.pos))[0];
       if(!g||g.pos.distanceTo(p.pos)>16.4)break;
       const dx=g.pos.x-p.pos.x,dz=g.pos.z-p.pos.z;
       p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.atan2(1.06-d.getCamera().position.y,Math.hypot(dx,dz));d.update(1/30);
       r.mouse(true);d.update(1/30);
       if(r.state.reload)break;
     }
     r.mouse(false);p.pitch=-.081;
   };
   // Drive the same keys as a player. Navigation supplies corner positions,
   // never coordinates to write to the avatar, and cannot open closed shutters.
   window.go=(x,z)=>{
     const nav=r.world.props.factory.nav;
     let list=nav.path(p.pos,{x,z});
     if(list.length===0||Math.hypot(list.at(-1).x-x,list.at(-1).z-z)>.39)
       throw Error('unreachable '+JSON.stringify([r.step,p.pos,x,z,list]));
     for(let point of list){
       let a=point.x,b=point.z;
       for(let n=0;n<440;n++){
         let dx=a-p.pos.x,dz=b-p.pos.z;
         if(Math.hypot(dx,dz)<.15)break;
         if(n%20===0){
           if(p.hp<64)tap('H');
           let g=r.patrol.guards.find(g=>!g.dead&&g.pos.distanceTo(p.pos)<10);
           if(g)clearLane();
           let ammo=r.state.bag.ammo[r.state.bag.held];
           if(ammo&&ammo.mag<3&&ammo.reserve){tap('R');tick(2.7);}
         }
         if(!document.querySelector('#works-danger').hidden&&document.querySelector('#works-danger').textContent.includes('起跳'))tap('Space');
         key('KeyW',true);key('ShiftLeft',true);
         p.yaw=Math.atan2(-dx,-dz);d.update(1/30);
         key('KeyW',false);key('ShiftLeft',false);
         if(n>435||r.state.modal)throw Error('walk failed '+JSON.stringify([r.step,p.pos,x,z,list,point,r.state.modal,p.hp]));
       }
     }
   };
   visit(-4,43);visit(4,43);tick(.43);midway();
   puzzle(false);hoist();investigate();
   go(0,-31.5);tap();knock();lines();expectStep('relay');
   agent('haul',23,-42.5,1.5);
   visit(0,-49);tick(1.25);expectStep('vent');
   agent('clerk',29,32.76,1.6);
   if(p.pos.y<.8)throw Error('bridge height');
   for(let x of [16,-16]){go(x,2);go(x,5.9);tick(1.42);}
   if(r.state.run.factory.stamps!==3)throw Error('clock cards');
   visit(26,2.76);expectStep('wave');
   tap('Q');
   for(let [i,[x,z]] of [[0,9],[-12,-10],[12,-10]].entries())if(!(r.state.run.factory.valves&(1<<i)))visit(x,z);
   expectStep('escape');tick(1.2);visit(0,-41.81);tick(1.17);
   expectStep('road');driveRoad();
  });
  await check('全程输入移动，场景碰撞、交战、协作与两次驾车后抵达章末',()=>d.getState()==='storyComplete'&&d.getStory().saved.completed&&r.state.run.factory.workers&&!r.state.run.factory.tape);
  console.log('WALK_SECONDS',await page.evaluate(()=>Math.round(r.state.run.seconds)));
  assert.deepEqual(errors,[]);return;
 }
 await check('暴露后重试',()=>{
   let g=r.patrol.guards[0];place(g.pos.x+2.1,g.pos.z);tick(2.3);return r.state.run.alarms===1&&p.pos.z===-28;
 });
 await check('击晕三名巡逻机并获得装备',()=>{
   for(let g of r.patrol.guards){
    place(g.pos.x-Math.sin(g.model.rotation.y)*1.38,g.pos.z-Math.cos(g.model.rotation.y)*1.38);
    tap();tick(.22);
   }
   return r.state.run.down===7&&r.state.bag.held==='pistol'&&p.chest==='white-dragon';
 });
 await page.evaluate(()=>{place(0,-61);tap();tick(1.18);});
 await check('工厂与跨幕装备',()=>r.step==='power'&&d.getGun().group.visible&&r.state.bag.counts.knife&&d.getStory().saved.unlocked===3);
 await shot('07-plant');
 await check('巡逻机造成伤害，倒下后在同一幕复原',()=>{
   const before=r.state.run.seconds;
   p.hp=8;
   const g=r.patrol.guards[0];place(g.pos.x,g.pos.z+1.9);tick(2.92);
   return r.step==='power'&&p.hp===100&&p.pos.z===47&&r.state.run.seconds>=before&&r.state.bag.held==='pistol';
 });
 await page.evaluate(()=>{for(let [x,z] of [[-4,43],[4,43],[32,31],[-16,-6],[-28,-30],[17,-10]]){place(x,z);tap();}tick(.61);tap('B');});
 await check('背包暂停',()=>{const old=r.state.run.seconds;tick(2);return r.state.modal==='bag'&&r.state.run.seconds===old;});
 await check('背包卡片均可见，图标和插画不挤出面板',()=>{
   const box=document.querySelector('.ch-pouch'),items=[...document.querySelectorAll('.ch-cards button')];
   return box.scrollWidth<=box.clientWidth+1&&box.scrollHeight<=box.clientHeight+1&&items.length>=9&&items.every(node=>node.getBoundingClientRect().width>=100&&node.firstElementChild.getBoundingClientRect().height<=77);
 });
 await shot('08-bag');
 await page.locator('[data-item="lmg"]').click();await page.locator('[data-item="tactical-goggles"]').click();
 await check('背包更换武器和护具',()=>{tap('B');tick(.53);return r.state.bag.held==='lmg'&&p.goggles.id==='tactical-goggles'&&d.getCharacters().view.weaponId==='lmg';});
 await check('保存已选装备和物品，不重复领取弹药',()=>{
   const saved=JSON.parse(localStorage.getItem('bff_save_v1')).story.checkpoint;
   return saved.kit.held==='lmg'&&saved.kit.slots['头部']==='tactical-goggles'&&saved.kit.ammo.lmg.reserve===240;
 });
 await check('开火与装填',()=>{
   place(0,46);r.mouse(true);tick(.12);r.mouse(false);const a=r.state.bag.ammo.lmg,old=a.mag;tap('R');tick(2.6);return old<60&&a.mag===60;
 });
 await check('治疗、加速和呼吸回血',()=>{
   place(0,46);p.hp=14;tap('H');tap('T');const hp=p.hp;tick(7.2);return hp===69&&r.state.run.energy>0&&p.hp>hp;
 });
  await page.evaluate(()=>{visit(-31,39);expectStep('manifest');place(23,32);});
  await shot('07-whale');
  await page.evaluate(()=>{visit(-23,28);visit(23,28);tick(1.22);visit(-30,-6.25);tap('M');tap('S');});
  await check('地图可选中电芯支线',()=>document.querySelector('.works-log').textContent.includes('取备用电芯'));
  await shot('09-power-map');
  await page.evaluate(()=>{tap('M');visit(33,-8.34);place(0,-7);tap();tick(.17);});
  await shot('09-current');
  await check('配电台暂停并显示完整线路',()=>!!document.querySelector('.works-power svg')&&r.state.modal==='works');
  await page.evaluate(()=>{actions('FFFS DDF DFF WFFF'.replaceAll(' ',''));});
  await check('额外探索解锁两路供电',()=>document.querySelectorAll('.works-options button').length===3);
  await shot('09-choice');
  await page.evaluate(()=>{tap();lines();tick(1.3);place(27,-30);tap();});
  await check('夜班工人撤离，保存原声并停用两台巡逻机',()=>r.state.run.factory.workers&&r.state.run.factory.tape&&r.patrol.guards[6].dead&&r.patrol.guards[7].dead);
  await shot('09-crane');
  await page.evaluate(()=>{actions('SSFDDSDDF');lines();expectStep('transfer');tick(1.26);place(0,-29);});
  await shot('09-cargo');
  await check('货柜抬起并腾出通道',()=>r.world.props.factory.nav.clear(0,-39,0,-45));
  await page.evaluate(()=>{visit(0,-48);tick(1.18);expectStep('archive');p.pitch=.15;tick(.1);});
  await shot('10-atrium');await shot('act3-lab',true);
  await page.evaluate(()=>{visit(0,25);tick(1.21);place(-25,14,0,-.08);tick(.3);});
  await shot('10-house');
  await page.evaluate(()=>{visit(-14,13);visit(-35,3);visit(-23,-11);place(19,13,-.32,-.05);tick(.07);});
  await shot('10-garden');
  await check('逆序转阀只提示，不读档',()=>{visit(35,-5);return r.state.run.factory.flow===0&&r.step==='trace';});
  await page.evaluate(()=>{visit(15,3);visit(35,-5);visit(21,-11);expectStep('mix');tap('M');});
  await shot('10-map');
  await page.evaluate(()=>{actions('DD');});
  await shot('10-journal');
  await check('记忆档案保存三段声音',()=>document.querySelectorAll('.works-log div').length===3);
  await page.evaluate(()=>{tap('M');place(0,25);tap();actions('DFDFF');lines();tick(1.48);});
  await check('重排声音显现 Claude 的行走投影',()=>r.step==='echo'&&r.patrol.echo.rig.characterId==='claude_true');
  await page.evaluate(()=>{place(1.6,11.88);tick(4.39);});
  await shot('10-echo');
  await page.evaluate(()=>{tap();lines();follow(-1.45,2.55);follow(0,-11.5);tick(1.3);});
  await check('声纹排序解锁实验室',()=>r.step==='pod'&&r.world.props.factory.nav.clear(0,-15,0,-23));
 await page.addInitScript('window.storyHelpers='+await page.evaluate(()=>storyHelpers.toString())+';');
 await page.reload();await page.waitForFunction(()=>window.FishGame);
 await page.click('#btn-start');await page.click('#btn-mode-campaign');
 await check('重载后第三幕显示继续',()=>document.querySelector('#btn-story-3').classList.contains('resume'));
 await page.click('#btn-story-3');
 await page.waitForFunction(()=>document.querySelector('#loading-overlay').classList.contains('hidden'),null,{polling:100,timeout:90000});
 await page.evaluate(()=>{
   window.frozen=true;window.d=FishGame.__debug;d.enterFallback();d.setState('playing');
   window.r=d.getStory().runtime;window.p=d.getPlayer();window.storyHelpers();tick(.13);paintGame();
 });
  await check('重载恢复解谜、门和装备',()=>r.step==='pod'&&r.world.props.factory.nav.clear(0,-15,0,-23)&&r.state.run.factory.tape&&r.state.bag.held==='lmg'&&r.state.bag.ammo.lmg.reserve<240);
  await page.evaluate(()=>{visit(-32,-36);place(.12,-28,0,.06);});
  await shot('11-lab');
  await page.evaluate(()=>{walk(0,-31.5);tap();tick(.07);});
  await shot('11-pulse');
  await page.evaluate(()=>knock());
  await check('橙发女孩与真相',()=>r.state.modal==='dialog'&&r.patrol.friend.characterId==='claude_fake');
  await shot('11-rescue');await shot('act3-rescue',true);
  await page.evaluate(()=>{lines();tick(1);tap('Q');});
  await shot('11-invite');
  await page.evaluate(()=>{tap();lines();place(23,-42.47);tick(5.76);tap();lines();tick(1.4);});
  await check('子代理抵达副席后双人开门',()=>r.step==='haul'&&r.state.run.factory.supper);
  await page.evaluate(()=>{visit(0,-49);tick(1.15);p.pitch=.1;tick(.06);});
  await shot('12-pump');
  await page.evaluate(()=>{agent('clerk',29,32.74,5.92);place(.6,13,0,.14);});
  await shot('12-clerk');
  await page.evaluate(()=>{tap('H');visit(21,7);place(16,2);tick(.21);place(16,8.6,0,.22);tick(1.18);});
  await shot('12-stamp');
  await check('吸引落章并及时退出，东卡盖章且免伤',()=>{let hp=p.hp;tick(1.31);return r.state.run.factory.stamps===1&&p.hp>=hp;});
  await page.evaluate(()=>{tick(1.2);place(-16,2);place(-16,6);tick(2);});
  await check('西卡完成并提交电机组',()=>{if(r.state.run.factory.stamps!==3)return false;visit(26,2.8);return r.step==='wave';});
  await page.evaluate(()=>{tap('H');place(-3,14,0,.04);tick(2.85);});
  await shot('12-wave');
  await check('子代理可代关一阀',()=>{tap('Q');tick(2.8);if(p.hp<70)tap('H');tick(4.5);return r.step==='wave'&&r.state.run.factory.assisted;});
  await page.evaluate(()=>{for(let [i,[x,z]] of [[0,9],[-12,-10],[12,-10]].entries())if(!(r.state.run.factory.valves&(1<<i)))visit(x,z);
    expectStep('escape');if(r.patrol.guards.some(g=>!g.dead))throw Error('power still on');tick(1.24);visit(-29,-31);place(0,-35);});
  await shot('13-depart');
  await page.evaluate(()=>{visit(0,-41.82);tick(1.1);});
  await check('撤离驾驶',()=>r.step==='road'&&r.driving()&&r.state.run.factory.broadcast);
  await shot('14-bridge');
  await page.evaluate(()=>driveRoad());
  await check('章末结算',()=>d.getState()==='storyComplete'&&d.getStory().saved.completed&&d.getStory().saved.checkpoint===null&&document.querySelector('#works-ending').textContent.includes('找到白塔北门暗号'));
  await shot('15-end');
 assert.deepEqual(errors,[]);
 console.log('PASS all chapter checks');
} catch(err){
 console.log(await page.evaluate(()=>[window.r?.step,window.r?.state,window.p?.pos,document.querySelector('#loading-overlay')?.innerText]));
 await page.screenshot({path:path.join(dir,'error.jpg')});throw err;
} finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
