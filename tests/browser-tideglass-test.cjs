/* Actual file:// deployment and in-game interaction checks in isolated desktop Edge. */
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const out=process.env.FISH_TEST_OUTPUT;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true}), errors=[];
 try {
 const page=await browser.newPage({viewport:{width:1600,height:960}});
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',m=>{if(/THREE\.PropertyBinding|Shader Error/.test(m.text()))errors.push(m.text());});
 await page.addInitScript(()=>{const raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>raf(t=>{if(!window.freezeGame)f(t);});});
 const click=q=>page.click(q,{timeout:10000});
 const pass=async (msg,fn)=>{const value=await page.evaluate(fn);assert(value,msg);console.log('PASS',msg);};
 async function shot(name){
   if(!out)return;fs.mkdirSync(out,{recursive:true});
   await page.evaluate(()=>{if(window.freezeGame)d.renderFrame();});
   await page.screenshot({path:path.join(out,name+'.jpg'),quality:94});
 }
 const choose=async(team,slot,id)=>{await click('#inv-slot-'+team+'-'+slot);await click('#inv-slot-choices [data-item="'+id+'"]');};
 await page.goto(process.env.FISH_TEST_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await click('#btn-start');await click('#btn-inventory');
 await choose('blue','skin','gpt');await choose('blue','head','tactical-goggles');
 await choose('blue','primary','lmg');await choose('blue','chest','white-dragon');
 await choose('red','chest','white-dragon');await choose('red','primary','lmg');
 await choose('red','chest','none');await click('#inv-filter-chest');await click('#inv-item-white-dragon');
 await pass('胸挂独立保存和卸下，保留头部槽与另一阵营配装',()=>{
   const l=JSON.parse(localStorage.getItem('bff_loadout_v1')).loadouts;
   return l.blue.chest==='white-dragon'&&l.blue.goggles==='tactical-goggles'&&l.red.chest===null&&l.blue.primary==='lmg';
 });
 await click('#inv-filter-all');await click('#inv-item-lmg');await page.waitForTimeout(450);await shot('warehouse');
 await click('#inv-slot-blue-primary');await page.waitForTimeout(240);await shot('primary');await page.keyboard.press('Escape');
 await choose('red','chest','white-dragon');
 await page.reload();await click('#btn-start');await page.selectOption('#lobby-deploy-team','blue');
 await pass('大厅展示机枪和弹挂',()=>document.querySelector('#lobby-chest').textContent.includes('白龙')&&document.querySelector('#lobby-primary').textContent.includes('LM60'));
 await page.waitForTimeout(380);await shot('lobby');
 await page.evaluate(()=>{let seed=643;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);});
 await click('#btn-rule-conquest');await page.selectOption('#lobby-size','8');await click('#btn-pvp-mode');
 await page.waitForFunction(()=>FishGame.__debug.getPvp().active&&document.querySelector('#loading-overlay').classList.contains('hidden'),null,{timeout:90000});
 await page.evaluate(()=>{
  window.freezeGame=true;window.d=FishGame.__debug;
  window.run=(sec,dt=1/60)=>{d.setState('playing');for(let t=0;t<sec-1e-8;t+=dt)d.update(Math.min(dt,sec-t));};
  window.enter=()=>{d.enterFallback();d.getPvpTactics().step=()=>{};run(5.2,1/30);};enter();
 });
 await shot('lm60');
 await pass('夺旗战蓝方机枪 60 + 420，副武器备弹 96，换弹速度倍率叠乘',()=>{
   const stock=d.getWeaponStock();console.log(JSON.stringify(stock));
   return d.getWeapon()==='lmg'&&stock.lmg.mag===60&&stock.lmg.reserve===420&&stock.pistol.reserve===96&&d.getAmmoLimits().reserveMax===420&&Math.abs(d.getEquipment().reloadSeconds-2.43/.8/1.6)<1e-7;
 });
 await pass('人物与胸挂共用骨架，双臂视图不重复挂载',()=>{
  const c=d.getCharacters(),ref=c.local.meshes[0].skeleton;
  return !c.view.chestRig&&c.local.chestRig.children.length===2&&c.local.chestRig.children.every(m=>m.skeleton===ref&&m.castShadow)&&!!d.getEquipment().goggles.object;
 });
 await pass('AI 部署同步弹挂备弹，专属减伤只作用于躯干',()=>{
  const bots=d.getEnemies().filter(b=>b.isBot);
  const outfitted=bots.filter(e=>e.chest==='white-dragon');
  for(const e of outfitted){
   const def=d.getPvpTactics().weapons[e.pvpPrimary],n=e.pvpSkin==='gpt'?4:1;
   if(!e.character.chestRig||e.brain.reserves.rifle!==def.magSize*(def.reserveMagMul+n))return false;
   e.protection=0;d.damageBot(e,10,true,{hit:{part:'abdomen'}});
   if(e.hp!==(n===4?93:90))return false;
  }
  return outfitted.length>0&&bots.filter(e=>!e.chest).every(e=>!e.character.chestRig);
 });
 await pass('玩家胸部减伤 30%，四肢和范围伤害不变',()=>{
   const start=d.getPlayer().hp;d.damagePlayer(10,{hit:{part:'chest'}});d.damagePlayer(10,{hit:{part:'hand'}});d.damagePlayer(10,{damageType:'blast'});
   return start-d.getPlayer().hp===27;
 });
 await page.mouse.down();await page.evaluate(()=>run(.98));await page.mouse.up();
 await pass('实际按住鼠标 0.98 秒连发 15 次',()=>d.getAmmo().mag===45);
 await page.keyboard.press('KeyR');await page.evaluate(()=>run(.94));
 await shot('reload');
 await pass('真实动作与进度条同步换弹，结束时扣减真实备弹',()=>{
  const a=d.getAmmo();if(!a.reloading||Math.abs(a.reloadTimer-.959)>.03||d.getCharacters().view.weapon.disc.position.y<.05)return false;
  run(.97);return !a.reloading&&a.mag===60&&a.reserve===405;
 });
 await pass('手持移速降低 10%，切副武器恢复',()=>{
  const speed=d.getMoveSpeedNow();d.switchWeapon('pistol');run(.8);return Math.abs(speed/d.getMoveSpeedNow()-.9)<1e-6;
 });
 await page.evaluate(()=>{d.switchWeapon('lmg');run(.95);d.pvpHurtPlayer(999);run(.15);});
 await pass('阵亡胸挂跟随布娃娃，机枪掉落保留弹药和新模型',()=>{
  const r=d.getRagdolls().local,w=d.getDroppedWeapons().at(-1);
  return !!r.rig.chestRig&&r.rig.chestRig.children[0].skeleton===r.rig.meshes[0].skeleton&&w.id==='lmg'&&w.mag===60&&w.reserve===405&&!!w.object.disc;
 });
 await pass('复活重新配发一次，无重复胸挂和备弹叠加',()=>{run(4.3,1/30);return !d.getRagdolls().local&&d.getCharacters().local.model.children.filter(c=>c.name==='WhiteDragon').length===1&&d.getAmmo().reserve===420;});
 await page.evaluate(()=>{d.startPvp({team:'blue',skins:{blue:'claude_true'},primary:'rifle',goggles:'tactical-goggles',chest:'white-dragon',teamSize:6});enter();});
 await pass('歼灭战真 Claude 仅多 1 匣主武器和 3 匣副武器，无额外防护和加速',()=>{
  const a=d.getWeaponStock();d.damagePlayer(10,{hit:{part:'chest'}});
  return a.rifle.reserve===120&&a.pistol.reserve===84&&d.getEquipment().reloadSeconds===2.43&&d.getPlayer().hp===90;
 });
 await page.keyboard.press('KeyV');await page.evaluate(()=>run(.18));await shot('recon');
 await pass('步枪腰射时按 V，真实画面已生成敌人描边',()=>{
  const s=d.getScope();window.deadline=s.readyAt;return !s.held&&s.activeUntil>s.clock&&s.fx?.meshes>0;
 });
 await pass('侦察跨切枪持续，3 秒后结束，仍保留冷却',()=>{
  d.switchWeapon('pistol');run(.86);const s=d.getScope();if(s.activeUntil<=s.clock||!s.eligible)return false;
  run(2.1);return d.getScope().activeUntil<d.getScope().clock&&d.getScope().readyAt===deadline;
 });
 await page.evaluate(()=>{d.restart(true);d.enterGameWorld();d.enterFallback();run(.2);});
 await pass('无尽读取红方机枪和弹挂，备用弹药增加 60 和 21 发',()=>{
  const a=d.getWeaponStock();return a.lmg.reserve===240&&a.pistol.reserve===63&&!!d.getCharacters().local.chestRig;
 });
 await pass('无尽模式机枪与射速和换弹参数',()=>{
  d.switchWeapon('lmg');run(1);return d.getWeapon()==='lmg'&&d.getEquipment().reloadSeconds===2.5&&d.getAmmo().mag===60;
 });
 await shot('endless');assert.deepEqual(errors,[]);console.log('PASS 无脚本、模型绑定或着色器错误');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
