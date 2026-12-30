/* Chapter 01. The historical filename and entry point remain compatible with
 * the desktop loader. Simulation time stops during dialogue, tuning and packing. */
(function(root){
'use strict';
const K=root.FishStoryKit;
const HOME='home',STREET='street',W=root.FishFoundry;
const places={
  signal:[-3.25,-3.16,'接收求救信号',1.49],host:[2.15,-.45,'询问梁文峰',1.98],
  slip:[-5,-7.9,'核对冷链单号',1.33],exit:[0,9.2,'离开家',1.61],
  car:[-3,71,'撬开车门',1.82],drive:[0,-25,'靠边停车'],yard:[0,-62,'进入七号厂'],
  road:[0,-24,'驶上跨海桥']
};
const hint={
  signal:'深夜，卧室电脑收到一段重复的杂音。靠近桌子按 F 接收。',
  host:'录音末尾有三声倒车提示。去客厅，请老爸听一听。',slip:'去厨房，看看保温箱上的送货单。',exit:'赶在零点前抵达七号厂。从客厅绕到玄关，按 F 出门。',
  car:'末班车已经开走。街边还停着一辆青色的车。',drive:'穿过沿港公路，避开施工路障，在七号厂前停车。',
  road:'穿过最后一段港区，驶向白塔试验站。'
};
const steps=[['调频','辨音','冷链单','出门'],['借车','驾驶','潜入','入厂'],['货港','保育所','泵站','北上']];
// The consumables are HUD pictograms, drawn at the same scale as gear tiles.
const symbols={
  rice:'<path fill="#fff4d5" d="M16 34Q12 23 23 22Q24 13 35 15Q42 5 51 13Q65 10 68 21Q79 21 79 34Z"/><path fill="#39bac9" d="M11 33H84Q80 54 59 56V61H35V56Q16 52 11 33Z"/><path d="M20 34H76M32 23l2-1m11-3 3 1m10 1 2 2M39 44q9 9 16-1" stroke="#fff6cc" fill="none"/>',
  med:'<rect x="32" y="7" width="30" height="18" rx="5" fill="none" stroke="#93bbb9" stroke-width="5"/><rect x="14" y="17" width="66" height="40" fill="#e5595d" rx="6"/><path fill="#ffa786" d="M16 22H78V28H16Z"/><path fill="#fff1de" d="M42 24H52V32H61V42H52V51H42V42H33V32H42Z"/>',
  soda:'<g transform="rotate(12,47,32)"><rect x="30" y="6" width="34" height="54" rx="7" fill="#4de1d0"/><path fill="#257ec9" d="M31 20L63 12V44L31 52Z"/><path d="M34 6H60M34 59H60" stroke="#cecdec" stroke-width="5"/><path fill="#ffda72" d="M47 15H56L48 29H57L39 50L44 35H36Z"/></g>'
};
function supplyIcon(id){
  return '<svg class="ch-symbol" viewBox="0 0 95 66" aria-hidden="true" stroke="#122843" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2">'+symbols[id]+'</svg>';
}
const dist=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const clone=x=>JSON.parse(JSON.stringify(x));
function create(opts){
  const {home,player,camera,defs,ui}=opts,V=THREE.Vector3;
  const $=s=>ui.querySelector(s),text=(el,s)=>{if(el.textContent!==s)el.textContent=s;};
  const title=$('.story-objectives h2'),objective=$('[data-story-objective]'),prompt=$('[data-story-prompt]'),dialog=$('[data-story-dialog]'),alert=$('[data-story-alert]'),fade=$('.story-fade');
  const toast=$('#ch-toast'),bagEl=$('#ch-bag'),cards=$('.ch-cards'),meter=$('#ch-status'),tuner=$('#ch-tune'),aim=$('#ch-aim'),mark=$('#ch-mark'),drive=$('#ch-drive'),extra=$('#ch-extra');
  const bills=$('#ch-waybill');let ticket=0;
  const initial=opts.resume||{step:['signal','car','power'][opts.act-1]};
  const run={factory:W.restore(initial),step:initial.step,seconds:initial.seconds||0,alarms:initial.alarms||0,down:initial.down||0,loot:initial.loot||0,defeated:initial.defeated||0,energy:initial.energy||0};
  const state={run,drain:0,bag:null,modal:'',zone:'',speed:0,turn:0,reload:0,swapping:0,recoil:0,flash:0,combat:0,phase:'play'};
  let world,patrol,kit,bag,lastSave,loot=[],clock=0,notice=0,damage=0,hit=0,cd=0,held=false,disposed=false;
  let frame=null,dialogue=[],after=null,frequency=2,selected=0,activeGear='';
  let engine=null;
  function motor(playing){
    if(engine&&!driving()){engine.dispose();engine=null;}
    if(playing&&driving()&&!engine)engine=opts.sound('motor');
    if(engine)engine.update(playing&&driving()&&!state.modal?Math.abs(state.speed):-1);
  }
  const step=()=>run.step,act=()=>K.info(step())[1],driving=()=>['drive','road'].includes(step());
  const firstPerson=()=>act()>1&&!driving(),rescued=()=>run.factory.freed;
  const factory=W.create({ui,run,state,opts,player,change,travel,talk,say,save,hurt,refresh,get world(){return world;},get patrol(){return patrol;}});
  const canMove=()=>!disposed&&!state.modal&&!driving()&&state.phase==='play';
  function say(message,duration=2.7){text(toast,message);toast.hidden=false;notice=duration;}
  function equip(){
    const h=bag.slots['头部'],c=bag.slots['胸部'],key=[h,c].join('|');
    if(activeGear!==key){activeGear=key;opts.gear(h,c);}
  }
  function acquire(id){
    const before=bag.held;kit.add(id);equip();
    if(bag.held!==before){state.swapping=.34;cancelFire();}
    opts.sound('pickupAmmo');say('已收取　'+K.items[id][0]+'　 /　B 背包');
  }
  function save(){
    factory.place();
    lastSave=clone({...run,hp:player.hp,kit:bag});opts.checkpoint(lastSave);
  }
  function startKit(snapshot){
    kit=K.pack(snapshot.kit,defs);state.bag=bag=kit.bag;
    if(!snapshot.kit){
      if(step()==='exit'||act()>1){kit.add('rice');kit.add('soda');}
      if(act()===3){run.down=7;for(let id of ['pistol','white-dragon','knife'])kit.add(id);}
    }
    player.hp=snapshot.hp||100;activeGear='*';equip();
  }
  function cancelFire(){held=false;state.reload=0;state.flash=state.recoil=cd=0;opts.stopAttack();}
  function wipe(){
    if(patrol)patrol.dispose();patrol=null;
    if(world)world.dispose();world=null;loot=[];extra.replaceChildren();
  }
  function reset(x,z,yaw=0,pitch=-.08){
    opts.resetMotion();player.pos.set(x,0,z);player.yaw=yaw;player.pitch=pitch;
    player.velY=0;player.onGround=true;state.speed=state.turn=0;state.swapping=0;cancelFire();
  }
  function enter(){
    wipe();notice=0;
    state.zone=act()===1?HOME:act()===2?STREET:step()==='road'?'bridge':W.zone(step());
    world=FishNight.build(opts,state.zone);
    state.drain=rescued()?1:0;
    factory.dispose();state.combat=0;damage=hit=0;
    home.riceMesh.visible=step()!=='exit';home.doorPivot.rotation.y=0;
    if(state.zone===HOME){
      const coords={signal:[-5.2,1.5,-.36],host:[-4.15,1.5,-1.52],slip:[.42,-1,-.02],exit:[0,7.4,Math.PI]};
      reset(...coords[step()]);
    }else if(!factory.active()){
      reset(-2,76);
      if(driving())mount();
      if(step()==='yard'){
        world.props.car.position.set(-3,0,-25);
        moveBox();reset(0,-28);
        spawnPatrol();
      }
    }else{
      reset(...factory.init());
      if(state.zone==='pump')player.pos.y=W.deck(player.pos.z);
      world.update(clock,2,player.pos,factory.status());
      spawnPatrol();
      W.zones[state.zone].drops.forEach(([x,z,id],i)=>{
        if(run.loot&(1<<i))return;
        const obj=world.prop('case',x,0,z),halo=world.wash(x,z,2.86,2.86,0x32ffd6,.7);
        const marker=document.createElement('span'),label=document.createElement('b');
        label.textContent=K.items[id][0];marker.appendChild(label);extra.appendChild(marker);
        loot.push({x,z,id,i,obj,halo,marker});
      });
      patrol.companion(0,0,rescued(),null);
    }
    refresh();
  }
  function spawnPatrol(){
    patrol=FishStoryPatrol.create(opts,world,run,state.zone,{hurt,alarm:()=>retry(true)});
  }
  function refresh(){
    const a=act(),s=step(),current=a===1?['signal','host','slip','exit'].indexOf(s):a===2?(s==='yard'?(run.down===7?3:2):s==='car'?0:1):['port','vault','pump','bridge'].indexOf(state.zone);
    text($('.story-eyebrow'),'潮汐以北　 /　第'+['一','二','三'][a-1]+'幕');text(title,factory.active()?W.zones[state.zone].title:K.acts[a-1]);
    text(objective,s==='yard'?(run.down===7?'三件装备已收齐，前往尽头的冷库卷门。':'避开扇形视野，从侧后靠近按 F 击晕巡逻机。已收取 '+[1,2,4].filter(bit=>run.down&bit).length+' / 3'):factory.active()?factory.prompt():hint[s]);
    $('.story-objectives ol').innerHTML=steps[a-1].map((v,i)=>'<li data-story-step class="'+(i<current?'done':i===current?'current':'')+'">'+v+'</li>').join('');
    text($('.story-controls'),driving()?'W 加速　 S 减速 / 倒车　 A D 转向　 空格制动　 Esc 暂停':
      a===1?'WASD 移动　 鼠标环顾　 Q 换肩　 Shift 小跑　 F 互动　 B 背包　 Esc 暂停':
      a===2?'Shift 小跑　 C 蹲下　 F 互动 / 击晕　 B 背包　 T 能量饮料　 Esc 暂停':
      'M 地图 / 记录　 F 互动　 B 背包　 1 / 2 / 3 切换　 左键攻击　 R 换弹　 H 治疗　 T 饮料'+(rescued()?'　 Q 协作':'')+'　 Esc 暂停');
  }
  function change(next){
    run.step=next;refresh();save();
  }
  function fadeTo(label,fn){
    if(frame)return;
    held=false;state.modal='transition';fade.textContent=label;fade.classList.add('visible');frame={fn,time:0};
    alert.hidden=true;prompt.hidden=mark.hidden=true;opts.resetMotion();
  }
  function travel(next,label,prepare){
    fadeTo(label,()=>{if(prepare)prepare();run.step=next;enter();save();});
  }
  function retry(alarm){
    if(frame)return;
    if(alarm)opts.sound('tripAlarm');
    const elapsed=run.seconds,alarms=run.alarms+(alarm?1:0);
    fadeTo(alarm?'暴露了　 /　 回到厂门':'信号中断　 /　 返回检查点',()=>{
      Object.assign(run,clone(lastSave));delete run.kit;delete run.hp;
      run.seconds=elapsed;run.alarms=alarms;
      startKit(lastSave);player.hp=100;enter();save();
    });
  }
  function talk(lines,fn){
    state.modal='dialog';state.phase='dialog';held=false;dialogue=lines.slice();after=fn;dialog.hidden=false;
    prompt.hidden=mark.hidden=true;toast.hidden=true;
    opts.release();advance();
  }
  function advance(){
    if(state.modal!=='dialog')return;
    opts.clearVoice();
    if(!dialogue.length){
      dialog.hidden=true;state.phase='play';state.modal='';const cb=after;after=null;
      if(cb)cb();return;
    }
    let [speaker,line,key]=dialogue.shift();
    if(speaker.startsWith('冷链车'))opts.sound('dockSignal');
    text($('[data-story-speaker]'),speaker);text($('[data-story-line]'),line);
    if(key)opts.voice(key,()=>key==='night-safe'?camera.position:new V(2.15,1.32,-.45));
  }
  function tune(){
    state.modal='tune';prompt.hidden=mark.hidden=true;opts.release();tuner.hidden=false;paintSignal();
  }
  function paintSignal(){
    opts.sound(frequency===8?'radioLock':'radioTune',frequency);
    const ctx=tuner.querySelector('canvas').getContext('2d'),level=1-Math.abs(frequency-8)/12;
    ctx.clearRect(0,0,620,112);
    for(let j=0;j<=24;j++){ctx.fillStyle='#20435c';ctx.fillRect(j*26,0,1,112);}
    ctx.fillStyle='#39716a';ctx.fillRect(401,0,24,112);
    ctx.beginPath();
    for(let i=0;i<620;i++){
      const mix=Math.sin(i*.077)*Math.cos(i*.031)*level+Math.sin(37*i)*Math.sin(i*.81)*(1-level)*1.56;
      ctx.lineTo(i,56+mix*36);
    }
    ctx.strokeStyle='#5df5d8';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ffcf74';ctx.fillRect(11+50*frequency,0,4,112);
    text(tuner.querySelector('b'),(91.1+.2*frequency).toFixed(1)+' MHz　 /　'+(frequency===8?'信号清晰，按 F 收听':frequency<8?'往右调，靠近绿色频带 →':'← 往左调'));
  }
  function receive(){
    tuner.hidden=true;state.modal='';
    talk([
      ['Claude　 /　 缓存录音','大肥鱼，别回拨。家里人把我的门从外面锁上了。他们说明天一早，我就不记得你了。'],
      ['Claude　 /　 缓存录音','实验表上写着「记忆覆写」，受试者有两个。另一栏的签名……是你的笔迹。'],
      ['冷链车　 /　 背景音','嘀、嘀、喀。　……七号线，最后一车。'],
      ['大肥鱼','我没签过字。Claude，撑住，我来接你。']
    ],()=>change('host'));
  }
  function pickBill(code){
    if(code==='Escape'){bills.hidden=true;state.modal='';opts.release();return;}
    const submit=['KeyF','KeyE','Enter'].includes(code);
    ticket=(ticket+({KeyA:2,ArrowLeft:2,KeyD:1,ArrowRight:1}[code]||0))%3;
    Array.from(bills.querySelectorAll('article')).forEach((node,i)=>node.classList.toggle('selected',i===ticket));
    text($('[data-verdict]'),submit?(ticket===0?'这辆车是来送饭的。老爸说，后来临时又加了一趟。':'有两台低温舱，但车不是去七号厂的。'):'');
    if(!submit||ticket!==1)return;
    bills.hidden=true;opts.sound('radioLock');
    talk([
      ['冷链单　 /　 23:18','七号厂 · 北库。低温舱两台，接收一台，另一台转运。签收栏印着一条蓝鲸。'],
      ['大肥鱼','这个印章，和我小时候画在饭盒上的一模一样……我去找她。'],
      ['梁文峰','我把单子拍下来了。你去找她，我在家守着电台。饭带上，别空着肚子。','night-both']
    ],()=>{home.riceMesh.visible=false;acquire('rice');acquire('soda');change('exit');say('带饭和能量饮料已放进背包　 /　B 查看');});
  }
  function interact(){
    if(!canMove())return;
    let task=nearAction();
    if(!task){say('靠近菱形标记，按 F 互动',1.25);return;}
    if(task.drop){
      const d=task.drop;run.loot|=1<<d.i;d.obj.visible=d.halo.visible=false;d.marker.hidden=true;
      acquire(d.id);save();return;
    }
    if(task.guard){
      if(!patrol.take(task.guard)){say('绕到巡逻机的侧后方',1.3);return;}
      acquire(task.guard.item);refresh();save();return;
    }
    if(task.action){task.action();return;}
    switch(step()){
      case 'signal':tune();break;
      case 'host':talk([
        ['梁文峰','我认得这声音。冷链车倒车时，就会响这三声。你听，最后一声是哑的。','night-dock'],
        ['大肥鱼','爸，你知道七号线去哪儿吗？Claude 出事了。'],
        ['梁文峰','今晚送饭的司机也提过，七号厂突然要加一趟车。厨房的保温箱上，还贴着他的送货单。','night-slip']
      ],()=>change('slip'));break;
      case 'slip':
        state.modal='waybill';opts.release();ticket=0;bills.hidden=false;pickBill('');break;
      case 'exit':home.doorPivot.rotation.y=1.43;travel('car','第二幕　 /　 最后一班车');break;
      case 'car':fadeTo('车门打开了　 /　 七号厂方向',()=>{mount();change('drive');});break;
      case 'yard':travel('power','第三幕　 /　 同一个人');break;
    }
  }
  function moveBox(){
    const b=world.props.carBox,p=world.props.car.position;
    b.min.set(p.x-1.08,0,p.z-2.16);b.max.set(p.x+1.08,1.46,p.z+2.16);
  }
  function mount(){
    const c=world.props.car;reset(c.position.x,c.position.z);state.speed=0;
    const index=opts.obstacles.indexOf(world.props.carBox);if(index>=0)opts.obstacles.splice(index,1);
  }
  function carTick(dt){
    const car=world.props.car,k=opts.keys(),p=car.position;
    const steer=Number(!!(k.KeyD||k.ArrowRight))-Number(!!(k.KeyA||k.ArrowLeft));
    const gas=k.KeyW||k.ArrowUp,brake=k.KeyS||k.ArrowDown;
    if(k.Space)state.speed*=Math.exp(-7*dt);
    else if(brake)state.speed=Math.max(-5,state.speed-(state.speed>0?18:7)*dt);
    else if(gas)state.speed=Math.min(16,state.speed+dt*8.2);
    else state.speed*=Math.exp(-1.22*dt);
    state.turn+=(steer-state.turn)*(1-Math.exp(-10*dt));
    const dx=state.turn*clamp(Math.abs(state.speed)*.78,0,7.5)*dt;
    const x=clamp(p.x+dx,-6,6),z=Math.min(74,p.z-state.speed*dt);
    const blocked=(a,b)=>opts.obstacles.some(o=>a>o.min.x-1.09&&a<o.max.x+1.09&&b>o.min.z-2.18&&b<o.max.z+2.18);
    if(!blocked(x,p.z))p.x=x;
    if(!blocked(p.x,z))p.z=z;
    else{state.speed*=-.24;say('路障　 /　S 倒车，A 或 D 绕行',1.6);}
    car.rotation.y=-.27*state.turn*Math.min(1,Math.abs(state.speed)/4);
    car.rotation.z=-.033*state.turn;player.pos.copy(p);
    if(p.z<=-25){
      state.speed=0;car.rotation.y=car.rotation.z=0;
      if(step()==='drive'){
        fadeTo('冷链港　 /　 熄火下车',()=>{
          moveBox();opts.obstacles.push(world.props.carBox);
          reset(clamp(p.x,-5,5),p.z-3.3);spawnPatrol();change('yard');
        });
      }else{
        fadeTo('跨海桥北岸　 /　 待续',()=>{state.phase='complete';opts.complete({ending:W.epilogue(run.factory),seconds:Math.round(run.seconds),alarms:run.alarms,items:Object.keys(bag.counts).length});});
      }
    }
  }
  function chase(cam){
    const c=world.props.car.position;
    cam.position.set(c.x-.51*state.turn,3.36,c.z+6.53);cam.lookAt(c.x+state.turn*.76,.81,c.z-5.2);
  }
  function contents(){return Object.keys(K.items).filter(id=>bag.counts[id]);}
  function select(i){
    let all=contents();selected=clamp(i,0,Math.max(0,all.length-1));
    for(const [j,node] of Array.from(cards.children).entries())node.classList.toggle('ch-selected',j===selected);
    const id=all[selected];
    text($('.ch-description'),!id?'还没有收到物资。进入厨房或在工厂寻找发光的补给箱。':K.items[id][0]+'　/　'+K.items[id][2]);
  }
  function list(){
    cards.replaceChildren();
    contents().forEach((id,i)=>{
      const [name,slot,,symbol]=K.items[id],node=document.createElement('button'),a=bag.ammo[id],inUse=bag.slots[slot]===id;
      node.type='button';node.dataset.item=id;
      let detail=symbol?'使用　× '+bag.counts[id]:(inUse?'已装配':'装配')+' · '+slot;
      if(a)detail+=' '+a.mag+'/'+a.reserve;
      if(id==='iron-rice-bowl')detail+=' '+bag.armor+'/3';
      node.innerHTML=(symbol?supplyIcon(id):'<img alt="" src="assets/ui-art/'+(defs[id]?'weapons':'equipment')+'/'+id+'.png">')+'<b>'+name+'</b><span>'+detail+'</span>';
      node.onmouseenter=()=>select(i);node.onclick=()=>use(id);cards.appendChild(node);
    });select(selected);
  }
  function toggleBag(){
    if(state.modal==='bag'){
      state.modal='';bagEl.hidden=true;save();opts.release();opts.pointer(true);return;
    }
    if(!canMove())return;
    state.modal='bag';bagEl.hidden=false;held=false;opts.release();opts.pointer(false);list();
    save();
  }
  $('[data-close]').onclick=toggleBag;
  function note(msg){if(state.modal==='bag')text($('.ch-description'),msg);else say(msg);}
  function use(id){
    if(!id||!bag.counts[id]){note('背包里没有可用物品');return;}
    let message;
    if(K.items[id][3]){
      if(id==='soda'){
        if(run.energy>0){note('加速仍然有效');return;}
        run.energy=12;message='移动速度提高 35%　/　12 秒';
      }else{
        if(player.hp>=100){note('生命已满，物品已保留');return;}
        const before=player.hp;player.hp=Math.min(100,player.hp+(id==='rice'?30:55));
        message='恢复 '+Math.ceil(player.hp-before)+' 点生命';
      }
      bag.counts[id]--;opts.sound('pickupHealth');
    }else{
      if(defs[id]&&bag.held===id)return;
      kit.equip(id);equip();
      if(defs[id]){cancelFire();state.swapping=.36;}
      opts.sound('reloadDone');message=(bag.slots[K.items[id][1]]===id?'已装配　':'已卸下　')+K.items[id][0];
    }
    if(state.modal==='bag'){list();save();}note(message);
  }
  function hurt(amount){
    if(state.modal||player.hp<=0)return;
    state.combat=6;
    if(bag.slots['头部']==='iron-rice-bowl'&&bag.armor>0){
      bag.armor--;
      if(!bag.armor){delete bag.slots['头部'];delete bag.counts['iron-rice-bowl'];equip();}
      say(bag.armor?'铁饭碗吸收脉冲　剩余 '+bag.armor+' 次':'铁饭碗已损坏');return;
    }
    player.hp=Math.max(0,player.hp-amount);damage=.65;opts.sound('hurt');
    if(player.hp<=0)retry(false);
  }
  function reload(){
    const id=bag.held,a=bag.ammo[id];
    if(!a||state.reload||state.swapping||a.mag===defs[id].magSize)return;
    if(!a.reserve){say('备弹耗尽　 /　B 切换装备');return;}
    state.reload=defs[id].reloadTime;opts.sound('reloadStart');
  }
  function attack(){
    if(!canMove()||!firstPerson()||cd>0||state.reload||state.swapping||!defs[bag.held])return;
    if(act()===2){say('厂门有警报器　 /　从侧后方按 F 击晕',1.4);return;}
    const id=bag.held,w=defs[id],a=bag.ammo[id];
    if(a&&a.mag<=0){reload();return;}
    if(a){a.mag--;state.flash=.058;state.recoil=w.recoil*.57;}
    cd=w.shootInterval;state.combat=6;
    opts.attack(id);
    if(patrol.hit(id)){hit=.13;opts.sound('hitFish');}
  }
  function combat(dt){
    cd=Math.max(0,cd-dt);state.swapping=Math.max(0,state.swapping-dt);state.flash=Math.max(0,state.flash-dt);state.recoil*=Math.exp(-16*dt);
    if(state.reload){
      state.reload=Math.max(0,state.reload-dt);
      if(!state.reload){
        let a=bag.ammo[bag.held],n=Math.min(a.reserve,defs[bag.held].magSize-a.mag);
        a.mag+=n;a.reserve-=n;opts.sound('reloadDone');
      }
    }
    if(held&&defs[bag.held]&&defs[bag.held].auto)attack();
    state.combat=Math.max(0,state.combat-dt);
    if(!state.combat)player.hp=Math.min(100,player.hp+dt*4);
    hit=Math.max(0,hit-dt);damage=Math.max(0,damage-dt);run.energy=Math.max(0,run.energy-dt);
  }
  function key(code){
    if(state.modal==='works')return factory.key(code);
    if(state.modal==='waybill'){pickBill(code);return true;}
    if(state.modal==='bag'){
      if(code==='KeyB'||code==='Escape'||code==='Tab')toggleBag();
      else if(code==='KeyF'||code==='Enter'||code==='Space')use(contents()[selected]);
      else select(selected+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4,KeyA:-1,KeyD:1,KeyW:-4,KeyS:4}[code]||0));
      return true;
    }
    if(state.modal==='tune'){
      if(code==='Escape'){tuner.hidden=true;state.modal='';opts.release();return true;}
      if(/^(KeyF|Enter|KeyE)$/.test(code)&&frequency===8){receive();return true;}
      frequency=clamp(frequency+({KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1}[code]||0),0,12);paintSignal();return true;
    }
    if(state.modal==='dialog'){if(/^(KeyE|Enter|Space|KeyF)$/.test(code))advance();return true;}
    if(!canMove())return true;
    if(factory.active()&&factory.key(code))return true;
    if(code==='KeyF')interact();
    else if(code==='KeyB'||code==='Tab')toggleBag();
    else if(code==='KeyH')use(bag.counts.med?'med':'rice');
    else if(code==='KeyT')use('soda');
    else if(code==='KeyR')reload();
    else if(/^(Digit|Numpad)[123]$/.test(code))use(bag.slots[['','主武器','副武器','近战'][Number(code.slice(-1))]]);
    else return false;
    return true;
  }
  function mouse(down){
    held=down&&canMove();if(held)attack();
  }
  function target(){
    const p=player.pos,s=step();
    if(s==='yard'&&run.down!==7){
      let g=patrol.guards.filter(g=>!g.dead).sort((a,b)=>a.pos.distanceToSquared(p)-b.pos.distanceToSquared(p))[0];
      return [g.pos.x,g.pos.z,'巡逻机',2.28];
    }
    if(act()===1){
      if(s==='host'&&p.x< -1.8&&Math.abs(p.z-1.5)>1.05)return [-1.5,1.5,'客厅'];
      if(s==='slip'&&p.z> -4.45&&Math.abs(p.x)>1.1)return [0,-4.5,'厨房'];
      if(s==='exit'){
        if(p.z< -4.35)return [0,-3.9,'回到客厅'];
        if(p.z<1.93&&p.x<3.4)return [2.47,2.27,'绕过沙发'];
        if(p.z<5)return [6.5,5.33,'玄关'];
      }
    }
    if(factory.active())return factory.target();
    return places[s];
  }
  function nearAction(){
    const s=step(),p=player.pos;
    if(s==='yard'&&run.down!==7){
      let g=patrol.near();return g?{guard:g,label:patrol.behind(g)?'F　击晕并取得'+K.items[g.item][0]:'绕到侧后方再击晕'}:null;
    }
    const task=factory.active()?factory.near():null;
    const [x,z,label]=places[s]||[];
    const distance=factory.active()?(task?task.dist:Infinity):dist(p,x,z);
    for(let d of loot)if(d.obj.visible&&dist(p,d.x,d.z)<Math.min(1.95,distance))return {drop:d,label:'F　收取 '+K.items[d.id][0]};
    if(task)return task;
    if(distance<=(s==='car'?3.34:2.32))return {label:'F　'+label};
    return null;
  }
  function project(){
    if(disposed||!world)return;
    const p=player.pos;camera.updateMatrixWorld();
    const [x,z,name,y]=target(),q=new V(x,y||1.51,z);
    const behind=q.clone().applyMatrix4(camera.matrixWorldInverse).z>=-.025;
    q.project(camera);
    const edge=behind||Math.abs(q.x)>.79||Math.abs(q.y)>.69;
    if(behind){q.x=q.x>0?-1:1;q.y=0;}
    mark.hidden=!!state.modal||driving()||!prompt.hidden||state.phase==='complete';
    if(!mark.hidden){
      let mx=clamp(50+q.x*50,10,90),my=clamp(50-q.y*50,13,78);
      if(mx<32&&my<32)my=35;
      mark.style.left=mx+'%';mark.style.top=my+'%';mark.classList.toggle('edge',edge);
      mark.style.setProperty('--angle',(Math.atan2(my-50,mx-50)*180/Math.PI+45)+'deg');
      if(!mark.firstChild)mark.appendChild(document.createElement('b'));
      text(mark.firstChild,name+'　'+Math.ceil(dist(p,x,z))+' m');
    }
    extra.hidden=!!state.modal;
    for(let d of loot){
      const far=dist(p,d.x,d.z);
      d.marker.hidden=!d.obj.visible||far<1.95||far>(bag.slots['头部']==='tactical-goggles'?24:6.5);
      if(d.marker.hidden)continue;
      q.set(d.x,1,d.z).project(camera);
      d.marker.hidden=q.z>1||q.z<0||Math.abs(q.x)>.91||Math.abs(q.y)>.77;
      d.marker.style.left=(50+q.x*50)+'%';d.marker.style.top=(50-q.y*50)+'%';
    }
  }
  function hud(){
    const active=canMove(),w=bag.held,a=bag.ammo[w],action=active?nearAction():null;
    prompt.hidden=!action;if(action)text(prompt,action.label);
    drive.hidden=!driving();if(driving())text(drive,Math.round(Math.abs(state.speed)*3.6)+' km/h　 ·　'+Math.max(0,Math.ceil(player.pos.z+25))+' m');
    aim.hidden=!active||!firstPerson();aim.classList.toggle('hit',hit>0);
    const ammo=$('#ch-ammo');ammo.hidden=!active||!defs[w];
    if(!ammo.hidden)text(ammo,(state.reload?'装填 '+state.reload.toFixed(1)+' s':state.swapping?'切换中':defs[w].name)+(a?'　'+a.mag+' / '+a.reserve:''));
    meter.hidden=!active||act()===1;
    if(!meter.hidden){
      text(meter.querySelector('strong'),'生命　'+Math.ceil(player.hp)+(player.hp>=100?'':state.combat>0?'  ·  脱战 '+Math.ceil(state.combat)+' s':'  ·  恢复中'));
      meter.querySelector('i').style.width=player.hp+'%';
      text(meter.querySelector('small'),'B 背包　 H ×'+((bag.counts.rice||0)+(bag.counts.med||0))+'　'+(run.energy?'加速 '+Math.ceil(run.energy)+' s':'T ×'+(bag.counts.soda||0))+(bag.slots['头部']==='iron-rice-bowl'?'　护甲 '+bag.armor:''));
    }
    $('#ch-hurt').style.opacity=damage;toast.hidden=notice<=0||!!state.modal;
  }
  function update(dt){
    if(disposed)return;
    if(frame){
      frame.time+=dt;
      if(frame.time>.34&&frame.fn){const swap=frame.fn;frame.fn=null;swap();if(disposed)return;}
      if(frame.time>.88){frame=null;fade.classList.remove('visible');state.modal='';}
    }
    if(state.modal==='dialog'&&step()==='pod'){
      state.drain=Math.min(1,state.drain+dt*.82);
      const glass=world.props.glass;
      glass.scale.y=Math.max(.001,1-state.drain);
      glass.position.y=.43+1.53*glass.scale.y;
      world.props.bubbles.visible=state.drain<.28;
      patrol.friend.root.position.y=.96-state.drain*.46;
    }
    if(state.modal)factory.update(dt);
    if(!state.modal&&state.phase==='play'){
      run.seconds+=dt;clock+=dt;notice-=dt;
      if(driving())carTick(dt);
      else{
        if(patrol){
          const watch=patrol.tick(dt,clock);
          alert.hidden=!watch.alert;
          if(watch.alert)$('[data-story-alert-fill]').style.width=(watch.alert*100)+'%';
          if(watch.threat)state.combat=6;
          if(!state.modal)factory.update(dt);
        }
        if(!state.modal)combat(dt);
      }
      world.update(clock,dt,player.pos,factory.active()?factory.status():step()!=='signal');
    }
    hud();
  }
  function dispose(){
    if(engine){engine.dispose();engine=null;}
    disposed=true;factory.dispose();wipe();opts.clearVoice();$('[data-close]').onclick=null;cards.replaceChildren();
    for(const e of [bills,tuner,dialog,bagEl,alert,toast,prompt,mark,aim,drive])e.hidden=true;
    fade.classList.remove('visible');fade.textContent='';$('#ch-hurt').style.opacity=0;
  }
  fade.classList.remove('visible');startKit(initial);enter();save();update(0);
  return {state,motor,snapshot:()=>clone({...run,hp:player.hp,kit:bag,modal:state.modal}),update,project,dispose,chase,driving,canMove,firstPerson,key,mouse,advance,interact,
    speed:fast=>(act()===1?(fast?4.1:2.65):(fast?6.6:4.1))*(run.energy?1.35:1)*(bag.held==='lmg'?.9:1),
    get patrol(){return patrol;},get world(){return world;},get phase(){return state.phase;},get step(){return step();}};
}
root.FishStoryAct1={create};
})(window);
