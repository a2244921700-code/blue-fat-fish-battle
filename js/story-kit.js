/* Campaign-only items and checkpoints. Never read or modify the lobby kit. */
(function(root){
'use strict';
const acts=['失真的求救','最后一班车','同一个人'];
const steps=[
  ['signal',1,'卧室电台'],['host',1,'客厅回声'],['slip',1,'冷链送货单'],['exit',1,'出门'],
  ['car',2,'夜街'],['drive',2,'沿港公路'],['yard',2,'厂门潜入'],
  ...root.FishFoundry.steps,['road',3,'跨海桥']
];
const items={
  rice:['带饭','食物','恢复 30 点生命。家里的饭还热着。','饭'],
  med:['医疗包','医疗','立即恢复 55 点生命。','+'],
  soda:['能量饮料','增益','移动速度提高 35%，持续 12 秒。','闪'],
  rifle:['突击步枪','主武器','按 1 切换，按住左键连续攻击。'],
  lmg:['云鲸 LM60','主武器','大容量弹匣，手持时移动速度降低 10%。'],
  pistol:['手枪','副武器','按 2 切换，单击左键攻击。'],
  fishpistol:['鱼人手枪','副武器','可替换普通手枪，弹匣容量更高。'],
  knife:['匕首','近战','按 3 切换，近身使用。'],
  'white-dragon':['白龙·战术弹挂','胸部','首次装配为每把主武器多带 1 匣、副武器多带 3 匣。'],
  'iron-rice-bowl':['铁饭碗','头部','挡下 3 次巡逻机的脉冲伤害。'],
  'tactical-goggles':['战术护目镜','头部','显示附近尚未收集的补给位置。']
};
const known=id=>Object.prototype.hasOwnProperty.call(items,id);
const limit=(a,b,x)=>Number.isFinite(x)?Math.max(a,Math.min(b,Math.floor(x))):a;
function info(step){return steps.find(s=>s[0]===step);}
function pack(source,defs){
  const s=source||{}, bag={counts:{},slots:{},ammo:{},held:'unarmed',armor:limit(0,3,s.armor)};
  function bonus(id){
    const a=bag.ammo[id],def=defs[id];
    if(!a||a.extra||!bag.slots['胸部'])return;
    a.reserve+=def.magSize*(def.key==='1'?1:3);a.extra=true;
  }
  function equip(id){
    if(!known(id)||!bag.counts[id]||items[id][3])return false;
    const slot=items[id][1];
    if(!defs[id]&&bag.slots[slot]===id){delete bag.slots[slot];return true;}
    bag.slots[slot]=id;
    if(defs[id])bag.held=id;
    else if(slot==='胸部')Object.keys(bag.ammo).forEach(bonus);
    return true;
  }
  function add(id){
    if(!known(id))return;
    const [name,slot,,use]=items[id],def=defs[id];
    if(use){bag.counts[id]=(bag.counts[id]||0)+1;return;}
    if(bag.counts[id])return;
    bag.counts[id]=1;
    if(id==='iron-rice-bowl')bag.armor=3;
    if(def&&def.magSize){bag.ammo[id]={mag:def.magSize,reserve:def.reserveStart,extra:false};bonus(id);}
    if(!bag.slots[slot]){
      const old=bag.held;equip(id);
      if(def&&old!=='unarmed'&&defs[old].key<def.key)bag.held=old;
    }
  }
  for(let id of Object.keys(items)){
    let n=limit(0,99,s.counts&&s.counts[id]);if(!n)continue;
    add(id);
    if(items[id][3])bag.counts[id]=n;
    if(id==='iron-rice-bowl')bag.armor=limit(0,3,s.armor);
    if(bag.ammo[id]&&s.ammo&&s.ammo[id]){
      const a=s.ammo[id];bag.ammo[id]={mag:limit(0,defs[id].magSize,a.mag),reserve:limit(0,500,a.reserve),extra:a.extra===true};
    }
  }
  for(let slot in bag.slots){
    const id=s.slots&&s.slots[slot];
    if(known(id)&&bag.counts[id]&&items[id][1]===slot)bag.slots[slot]=id;
    else if(slot==='头部'||slot==='胸部')delete bag.slots[slot];
  }
  if(known(s.held)&&defs[s.held]&&bag.slots[items[s.held][1]]===s.held)bag.held=s.held;
  return {bag,add,equip};
}
function normalize(src){
  src=src||{};
  const legacy=src.checkpoint==='foyer',s=src.checkpoint,valid=s&&info(s.step);
  const completed=src.completed===true;
  const unlocked=Math.max(1,limit(1,3,src.unlocked),completed?3:src.act1Complete?2:1,valid?valid[1]:1);
  return {unlocked,completed,act1Complete:unlocked>=2,bestTime:completed&&src.bestTime>0?limit(1,1e8,src.bestTime):null,
    checkpoint:legacy?{step:'exit',seconds:limit(0,1e7,src.checkpointTime)}:valid?{
      step:s.step,seconds:limit(0,1e7,s.seconds),hp:limit(1,100,s.hp||100),kit:s.kit||null,
      alarms:limit(0,1e4,s.alarms),down:limit(0,7,s.down),
      factory:root.FishFoundry.restore(s),loot:s.factory?limit(0,65535,s.loot):0,defeated:s.factory?limit(0,65535,s.defeated):0,energy:limit(0,12,s.energy)
    }:null};
}
root.FishStoryKit={acts,steps,items,info,pack,normalize};
})(typeof window==='undefined'?globalThis:window);
