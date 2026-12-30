/* Desktop, no server. Uses the same scripts, loaded assets and WebGL scene as the game. */
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const out=process.env.FISH_TEST_OUTPUT;
 if(out)fs.mkdirSync(out,{recursive:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:850}}),errors=[];
 const check=(name,val)=>{assert.ok(val,name);console.log('PASS',name);};
 const snap=async name=>{if(out)await page.screenshot({path:path.join(out,name+'.jpg'),quality:91});};
 page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack);});
 page.on('console',m=>{if(/WebGLProgram: Shader Error/.test(m.text()))errors.push(m.text());});
 await page.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=cb=>raf(t=>{if(!window.freezeSimulation)cb(t);});});
 await page.goto(pathToFileURL(path.resolve(__dirname,'..','index.html')).href);
 await page.click('#btn-start');await page.click('#btn-lobby-settings');
 await page.click('#set-motion');
 await page.locator('#set-markers').fill('55');
 await page.reload();
 check('动效与标识不透明度重载后保留',await page.evaluate(()=>document.body.classList.contains('reduced-ui')&&document.body.style.getPropertyValue('--marker-opacity')==='0.55'));
 await page.click('#btn-start');await page.click('#btn-lobby-settings');
 await page.click('#set-motion');await page.locator('#set-markers').fill('100');
 await page.click('#btn-settings-close');
 await page.click('#btn-rule-conquest');
 await page.selectOption('#lobby-size','16');
 await page.click('#btn-mode-pvp');await page.click('[data-filter="rules"][data-value="conquest"]');
 check('房间按玩法筛选',await page.locator('.rl-row').count()===2);
 await page.click('#btn-room-create');
 check('创建房间沿用规则、人数',await page.inputValue('#cr-rules')==='conquest'&&await page.inputValue('#cr-teamsize')==='16');
 check('自定义房间三档积分从 450 分起',await page.evaluate(()=>[...document.querySelectorAll('#cr-tickets option')].map(o=>o.textContent).join('|')==='450 分|600 分|900 分'));
 await page.selectOption('#cr-rules','elimination');
 check('切回歼灭战可设置复活额度',await page.textContent('#cr-ticket-label')==='每队复活额度'&&/人数/.test(await page.textContent('#cr-tickets')));
 await page.selectOption('#cr-rules','conquest');
 await page.selectOption('#cr-teamsize','12');await page.selectOption('#cr-tickets','5');
 await page.click('#btn-cr-create');
 check('12v12 长局 900 分，七局四胜',/900 分.*七局四胜/.test(await page.textContent('#room-ticket-text')));
 await page.click('#btn-room-leave');await page.click('#btn-roomlist-back');
 await page.selectOption('#lobby-deploy-team','red');await page.waitForTimeout(500);await snap('lobby');
 check('快速出战说明每旗 1 分且每局默认 600 分',/七局四胜/.test(await page.textContent('#deploy-goal'))&&/600 分/.test(await page.textContent('#deploy-specs')));
 await page.click('#btn-pvp-mode');
 await page.waitForFunction(()=>document.getElementById('loading-overlay').classList.contains('hidden')&&FishGame.__debug.getPvp().active,null,{timeout:90000});
 await page.evaluate(()=>{
   window.freezeSimulation=true;window.d=FishGame.__debug;d.enterFallback();d.setState('playing');
   window.step=n=>{for(let j=0;j<n;j++)d.update(1/30);};
   window.game=d.getConquest();window.actor=d.getPlayer();
   window.go=(x,y,z)=>{actor.pos.set(x,y,z);actor.velY=0;actor.yaw=0;actor.pitch=0;};
 });
 check('32 人部署，目标独立于人数',await page.evaluate(()=>d.getPvp().botTotal===31&&game===d.getPvpTactics().objectives&&game.target===600&&game.score.red===0&&game.score.blue===0));
 check('三旗各有不同的站位和部署点',await page.evaluate(()=>game.flags.every(f=>f.spots.length>8&&f.spawns.length>0)));
 await page.evaluate(()=>{step(135);d.renderFrame();});await snap('deployment');
 check('人机分组',await page.evaluate(()=>['red','blue'].every(team=>new Set(d.getPvpActors().filter(a=>a.team===team&&a.brain).map(a=>a.brain.order?.index)).size===3)));
 await page.evaluate(()=>{go(-17.48,0,53.8);actor.yaw=-.28;actor.pitch=.14;step(35);d.renderFrame();});await snap('flag');
 check('区内进度卡替代近处旗标',await page.isVisible('.capture-card')&&await page.locator('.flag-pin:visible').count()===2);
 await page.keyboard.down('m');await page.evaluate(()=>{step(2);d.renderFrame();});check('M 展开全图，隐藏悬浮旗标',await page.isVisible('#field-map')&&!await page.isVisible('#flag-layer'));await snap('map');await page.keyboard.up('m');
 await page.keyboard.down('Tab');await page.evaluate(()=>{step(2);d.renderFrame();});check('Tab 显示目标及占领数',await page.isVisible('.flag-title')&&/600 分/.test(await page.textContent('.flag-title'))&&await page.locator('.sb-row').count()===32);await snap('scores');await page.keyboard.up('Tab');
 check('暂停冻结占旗',await page.evaluate(()=>{let t=game.clock;d.setState('paused');step(30);d.setState('playing');return t===game.clock;}));
 check('新增特效池上限、暂停与设置清理',await page.evaluate(()=>{
   for(let i=0;i<18;i++)FishArcadeFX.burst('flag',-16,1,49,0xfca62f);
   step(3);d.renderFrame();const a=FishArcadeFX.stats();
   d.setState('paused');step(16);const b=FishArcadeFX.stats();
   d.setParticles(false);const c=FishArcadeFX.stats();d.setParticles(true);d.setState('playing');
   return a.count===a.capacity&&b.clock===a.clock&&!c.count;
 }));
 for(let i=0;i<5;i++){
  console.log('SIM',await page.evaluate(()=>{step(90);return JSON.stringify([game.clock,game.flags.map(f=>[f.owner,f.value.toFixed(2),f.red,f.blue]),game.score]);}));
 }
 check('AI 无需玩家支援占领',await page.evaluate(()=>game.caps.blue>0));
 check('玩家有参与占领记录',await page.evaluate(()=>game.records.player>0));
 await page.evaluate(()=>{d.pvpHurtPlayer(999);step(2);d.renderFrame();});await page.keyboard.press('1');
 check('已控制旗点可用数字键部署',await page.evaluate(()=>game.preference==='A'));
 check('复活到 A 的外围，而非旗杆上',await page.evaluate(()=>{
    step(119);const f=game.flags[0],r=Math.hypot(actor.pos.x-f.x,actor.pos.z-f.z);return actor.hp>0&&r>f.r&&r<11;
 }));
 await page.evaluate(()=>{d.pvpHurtPlayer(999);step(2);d.renderFrame();});await page.keyboard.press('0');
 check('选择基地部署',await page.evaluate(()=>game.preference==='base'));
 await page.evaluate(()=>{step(14);d.renderFrame();});await snap('respawn');
 check('4 秒复活',await page.evaluate(()=>{step(125);return actor.hp>0&&actor.pos.z>55;}));
 check('玩家和 AI 阵亡仅影响复活，不加减积分或提前结算',await page.evaluate(()=>{
   const before=JSON.stringify(game.score);d.pvpSetTickets(1,1);d.pvpDamageBot(0,999);d.pvpHurtPlayer(999);
   return !actor.hp&&d.getPvp().roundState==='live'&&JSON.stringify(game.score)===before;
 }));
 await page.evaluate(()=>{
   step(140);
   // Only fast-forward the score. Actual simulation handles captures, round changes and redeployment.
   window.assignFlags=(sides)=>d.getConquest().flags.forEach((f,i)=>Object.assign(f,{owner:sides[i],value:sides[i]==='red'?-1:sides[i]?1:0}));
   window.finishRound=(side,other=390)=>{
     const g=d.getConquest();assignFlags([side,side,side]);
     g.score[side]=g.target-1;g.score[FishConquest.other(side)]=other;
     step(32);
   };
   game.score={red:361,blue:295};assignFlags(['red','red','blue']);step(34);d.renderFrame();
 });
 check('HUD 分别显示每队实时积分、局分与每秒收益',await page.evaluate(()=>
   document.querySelector('.ps-mine').textContent==game.score.red&&document.querySelector('.ps-goal').textContent==='0 : 0'&&
   document.querySelector('.ps-team.red .ps-caption').textContent==='+2 分/秒'&&document.querySelector('.ps-team.blue .ps-caption').textContent==='+1 分/秒'));
 await page.waitForTimeout(300);await snap('scoring');
 await page.keyboard.down('Tab');await page.evaluate(()=>{step(2);d.renderFrame();});await snap('scoreboard');await page.keyboard.up('Tab');
 check('首局达标只记一胜，3 秒后再部署',await page.evaluate(()=>{
   window.capsBefore=game.records.player;finishRound('red',532);d.renderFrame();
   const p=d.getPvp();return p.active&&!p.over&&p.roundState==='over'&&p.myRounds===1&&p.botRounds===0&&game.rounds.length===1;
 }));
 await page.waitForTimeout(400);await snap('round');
 check('旗点、积分、偏好还原，战绩与 32 人配装保留，场景无重复旗标',await page.evaluate(()=>{
   step(93);const p=d.getPvp();
   return p.roundNum===2&&p.roundState==='prepare'&&p.botTotal===31&&game===d.getConquest()&&game.records.player===capsBefore&&
    !game.score.red&&!game.score.blue&&game.flags.every(f=>!f.owner&&!f.value)&&game.preference==='auto'&&document.querySelectorAll('.flag-pin').length===3;
 }));
 check('打满六局 3 比 3，继续决胜局',await page.evaluate(()=>{
   for(const [side,score] of [['blue',482],['red',584],['blue',311],['blue',468],['red',523]]){
     step(95);finishRound(side,score);step(93);
   }
   const p=d.getPvp();return !p.over&&p.roundNum===7&&p.myRounds===3&&p.botRounds===3&&game.rounds.length===6;
 }));
 check('同时达到 600 分，平分加时',await page.evaluate(()=>{
   step(101);assignFlags(['red',null,'blue']);game.score={red:599,blue:599};step(36);d.renderFrame();
   return game.overtime&&!game.winner&&d.getPvp().roundState==='live'&&game.score.red===game.score.blue;
 }));
 await page.waitForTimeout(410);await snap('overtime');
 check('第七局蓝方领先后，红方以 3 比 4 落败，清理旗点',await page.evaluate(()=>{
   assignFlags(['red','blue','blue']);step(129);
   const p=d.getPvp();
   return p.over&&!p.resultWin&&p.myRounds===3&&p.botRounds===4&&d.getState()==='gameover'&&!d.getConquest()&&!document.querySelector('#flag-layer')&&
     document.querySelectorAll('.final-rounds span').length===7&&document.querySelectorAll('.final-rounds .won').length===3&&document.querySelector('.final-rounds').textContent.includes('加时');
 }));
 check('结算清理局内对话与提示',await page.evaluate(()=>!document.querySelector('#notice-pop.show,#dialog-box.show')));
 await page.waitForTimeout(620);await snap('result');
 await page.evaluate(()=>{window.freezeSimulation=false;document.getElementById('btn-restart').click();});
 await page.waitForFunction(()=>d.getPvp().active&&document.getElementById('loading-overlay').classList.contains('hidden'),null,{timeout:90000});
 check('再来一局沿用规则，旗点、积分与局分重置',await page.evaluate(()=>{
   window.freezeSimulation=true;d.enterFallback();d.setState('playing');const p=d.getPvp();
   return p.rules==='conquest'&&p.roundNum===1&&!p.myRounds&&!p.botRounds&&!p.conquest.rounds.length&&!p.conquest.score.blue&&p.conquest.target===600&&p.botTotal===31&&p.conquest.flags.every(f=>!f.owner)&&document.querySelectorAll('#flag-layer').length===1;
 }));
 check('4 比 0 提前获胜，不进入第五局',await page.evaluate(()=>{
   for(let i=0;i<4;i++){step(100);finishRound('red',400+i);step(95);}
   const p=d.getPvp();
   return p.resultWin&&p.myRounds===4&&p.roundNum===4&&d.getState()==='gameover'&&document.getElementById('gameover-title').textContent.includes('夺旗战胜利');
 }));
 check('结算返回大厅',await page.evaluate(()=>{document.getElementById('btn-result-lobby').click();return d.getState()==='levelSelect'&&!document.querySelector('#flag-layer');}));
 check('6v6 最低 450 分，蓝方视角与红蓝局分方向一致',await page.evaluate(()=>{
   d.startPvp({teamSize:6,team:'blue',rules:'conquest',ticketMultiplier:2});d.setState('playing');step(98);
   finishRound('blue',381);
   return d.getPvp().myRounds===1&&d.getConquest().target===450&&d.getConquest().score.blue===450&&document.querySelector('.ps-goal').textContent==='0 : 1';
 }));
 check('恢复歼灭战',await page.evaluate(()=>{d.startPvp({teamSize:6});d.setState('playing');step(2);const p=d.getPvp();return !p.conquest&&p.botTotal===11&&p.ticketLimit===18&&!document.body.classList.contains('flag-mode');}));
 check('歼灭战恢复原扣减规则',await page.evaluate(()=>{
   step(101);d.pvpSetTickets(1,1);d.pvpHurtPlayer(999);
   return d.getPvp().roundState==='over'&&d.getPvp().botRounds===1&&document.querySelector('.ps-caption').textContent==='剩余额度';
 }));
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
