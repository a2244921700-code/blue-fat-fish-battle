/* GPT娘从仓库到实机。使用 Edge，支持直接 file:// 打开。 */
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const out=process.env.FISH_TEST_OUTPUT,errors=[];
function pass(v,label){assert(v,label);console.log('PASS',label);}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1520,height:944}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
   const msg=m.text();
   if(/THREE\.PropertyBinding|Shader Error/.test(msg)||m.type()==='error'&&/shader|WebGL/i.test(msg))errors.push(msg);
   else if(/THREE\.WebGLProgram: Program Info Log/.test(msg))console.log('GLSL',msg.split('\n')[0]);
  });
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame;
   window.requestAnimationFrame=cb=>raf(t=>{if(!window.stopFrame)cb(t);});
  });
  async function snap(name){
   if(!out)return;
   fs.mkdirSync(out,{recursive:true});
   await page.screenshot({path:path.join(out,name+'.jpg'),quality:94});
  }
  await page.goto(process.env.FISH_TEST_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await page.click('#btn-start');await page.click('#btn-inventory');await page.click('.inv-tab[data-tab="skin"]');
  await page.click('#inv-item-gpt');await page.click('#btn-inv-equip');
  pass(await page.evaluate(()=>{
   const img=document.querySelector('#inv-faction-blue #inv-item-gpt img'),lo=JSON.parse(localStorage.getItem('bff_loadout_v1'));
   return img.src.endsWith('/equipment/gpt.png')&&lo.skins.blue==='gpt'&&lo.skins.red==='deepseek';
  }),'蓝方卡片使用游戏模型预览，装配不改红方');
  await page.waitForFunction(()=>document.querySelector('#inv-item-gpt img').naturalWidth>0);
  await page.waitForTimeout(400);await snap('warehouse');
  await page.click('#inv-slot-blue-skin');
  pass(await page.isVisible('#inv-slot-choices [data-item="gpt"]'),'蓝方角色槽可选白龙');
  await page.keyboard.press('Escape');
  for(const mode of ['conquest','elimination']){
   const goggles=mode==='conquest';
   if(!goggles){
    await page.evaluate(()=>{window.stopFrame=false;d.restart(true);});
    await page.click('#btn-start');await page.click('#btn-inventory');
   }
   await page.click('#inv-slot-blue-head');
   await page.click('#inv-slot-choices [data-item="'+(goggles?'tactical-goggles':'iron-rice-bowl')+'"]');
   await page.reload();await page.click('#btn-start');await page.selectOption('#lobby-deploy-team','blue');
   pass(await page.textContent('#lobby-skin-name')==='GPT娘','保存后大厅显示 GPT 娘');
   if(goggles)await page.click('#btn-rule-conquest');
   else await page.click('#btn-rule-elimination');
   await page.selectOption('#lobby-size','8');
   await page.evaluate(()=>{let seed=643;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);});
   await page.click('#btn-pvp-mode');
   await page.waitForFunction(()=>document.getElementById('loading-overlay').classList.contains('hidden')&&FishGame.__debug.getPvp().active,null,{timeout:90000});
   await page.evaluate(()=>{
    window.stopFrame=true;window.d=FishGame.__debug;d.enterFallback();d.setState('playing');
    window.step=n=>{for(let i=0;i<n;i++)d.update(1/30);};step(151);d.renderFrame();
   });
   pass(await page.evaluate(mode=>{
    const p=d.getPvp(),c=d.getCharacters(),bots=d.getEnemies().filter(b=>b.isBot);
    return p.rules===mode&&p.myTeam==='blue'&&p.mySkin==='gpt'&&c.local.characterId==='gpt'&&c.view.characterId==='gpt'&&
     bots.every(b=>b.pvpSkin===b.character.characterId&&(b.team==='blue'||b.pvpSkin!=='gpt'))&&bots.some(b=>b.pvpSkin==='gpt');
   },mode),mode+' 玩家与蓝方 AI 使用 GPT 实机模型');
   pass(await page.evaluate(()=>{
    const c=d.getCharacters(),g=c.local;
    return c.view.meshes.filter(m=>m.visible).map(m=>m.name).join()==='Mesh_Arms'&&g.meshes.length===5&&
     g.meshes.every(m=>m.visible&&m.castShadow)&&g.capsules.length===16&&g.meshes[0].skeleton.bones.length===65;
   }),'完整五网格、65 骨、16 个受击区，第一人称只显示双臂');
   pass(await page.evaluate(goggles=>{
    const gear=d.getEquipment(),head=d.getCharacters().local.bones.Head;
    return goggles?gear.goggles.object?.parent===head&&!gear.player.object:gear.player.object?.parent===head&&!gear.goggles.object;
   },goggles),'头部装备与头骨同步并互斥');
   if(goggles){
    pass(await page.evaluate(()=>{
     const ids=FishCharacters.stats().characters;
     return ids.length===4&&ids.every(id=>{
      const rig=FishCharacters.create({character:id}),mat=rig.meshes[0].material;
      const ok=[mat.map,mat.normalMap].every(t=>t.image.width===1024&&t.image.height===1024)&&FishCharacters.stats().details[id].animations===91;
      rig.dispose();return ok;
     });
    }),'四人运行时共八张贴图均为 1024×1024，各有 91 个动作');
    pass(await page.evaluate(()=>{
     const g=FishCharacters.create({character:'gpt',weapon:'unarmed'}),ids=['Tail8','Wing3_L','Wing3_R','Hem_FL','Tassel_L'];
     const q=ids.map(id=>g.bones[id].quaternion.clone().normalize()),angles=ids.map(()=>0);
     for(let i=0;i<42;i++){
      g.update(1/30,{speed:3,grounded:i<15});
      ids.forEach((id,j)=>angles[j]=Math.max(angles[j],q[j].angleTo(g.bones[id].quaternion.clone().normalize())));
     }
     const moved=angles.every(v=>v>1e-4);
     g.update(1/30,{weapon:'grenade',grounded:true,speed:3,grenadeTime:.33,grenadeHeld:true});
     const part=[];g.mixer._actions.forEach(a=>{if(a.isScheduled())part.push(a.getClip());});
     const has=(key,name)=>part.some(c=>c.name.endsWith(key)&&c.tracks.some(t=>t.name.startsWith(name+'.')));
     const layers=has('UpperOnly','Wing3_L')&&has('UpperOnly','Tassel_L')&&has('LowerOnly','Tail8')&&has('LowerOnly','Hem_FL');
     if(!moved||!layers)throw Error(JSON.stringify({angles,layers,clips:part.map(c=>c.name)}));
     g.dispose();return true;
    }),'翅尖、尾尖、裙摆与流苏参与动作和上下身分层');
    await snap('first-person');
   }
   await page.evaluate(()=>{d.pvpHurtPlayer(999);step(10);d.renderFrame();});
   pass(await page.evaluate(()=>d.getRagdolls().local?.rig.characterId==='gpt'&&d.getRagdolls().local.rig.meshes.length===5),'阵亡保留白龙布娃娃');
   await page.evaluate(()=>{step(121);d.renderFrame();});
   pass(await page.evaluate(goggles=>{
    const eq=d.getEquipment();
    return d.getPlayer().hp>0&&!d.getRagdolls().local&&d.getCharacters().local.characterId==='gpt'&&
     (goggles?eq.goggles.charges===4&&!!eq.goggles.object:eq.player.charges===3&&!!eq.player.object);
   },goggles),'复活清理布娃娃并恢复当前头具');
  }
  assert.deepEqual(errors,[]);console.log('PASS 无脚本、动画绑定或着色器错误');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
