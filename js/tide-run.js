/* 沙海哨站 / 潮汐试炼。目标与地面导航只在无尽模式创建。 */
(function(root){
'use strict';
const T=root.THREE,nav=root.FishEndlessNav,distance=nav.dist;
const titles=['点亮航标','双站接力','追猎信使','坚守潮眼','双潮抉择'];
const rules=['可选 · 站进光圈获得潮能','按顺序点亮两座航标','击败金标信使，捡回核心','留在圈内蓄能，离开保留进度','二选一 · 青色修复 / 金色补给'];
const tint=[0x43f3d8,0xffbc48];
function create(scene,obstacles,half,player,blocked,award){
  const normal=nav.grid(obstacles,half,.52,1.92),big=nav.grid(obstacles,half,1.08,5.02);
  let clock=0,serial=0,bank=0,cool=0,count=0,objective=null,signal=null;
  const effects=[];
  function ring(parent,radius,width,color,opacity){
    const g=new T.Mesh(new T.RingGeometry(radius-width,radius,72),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity,depthWrite:false,toneMapped:false}));
    g.rotation.x=-Math.PI/2;parent.add(g);return g;
  }
  function beacon(p,index,r){
    const group=new T.Group(),color=tint[index];group.position.set(p.x,.064,p.z);scene.add(group);
    const edge=ring(group,r,.085,color,.93);ring(group,r-.23,.021,color,.85);
    ring(group,r-.04,r-.04,color,.095);
    const core=new T.Mesh(new T.OctahedronGeometry(.35),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.74,flatShading:true}));
    core.scale.y=1.46;group.add(core);
    const halo=ring(group,.6,.048,color,.87);halo.rotation.x=-.92;
    const shaft=new T.Mesh(new T.CylinderGeometry(.17,.33,5.6,8,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.105,depthWrite:false}));
    shaft.position.y=2.82;group.add(shaft);
    return {p:{x:p.x,z:p.z},group,index,r,core,halo,edge,held:0};
  }
  function markRush(b,dir,range){
    // World-aligned strip under the boss. Stop the warning at the same wall as the body sweep.
    let lane=b.rushLane;
    if(!lane){
      const geom=new T.PlaneGeometry(1.54,1).rotateX(-Math.PI/2).translate(0,0,.5);
      const mat=new T.ShaderMaterial({
        transparent:true,depthWrite:false,side:T.DoubleSide,
        uniforms:{len:{value:range},pulse:{value:0},locked:{value:0}},
        vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader:[
          'varying vec2 v;uniform float len,pulse,locked;',
          'void main(){float side=abs(v.x-.5)*2.;float arrow=fract((1.-v.y)*len*.54+side*.23-pulse);',
          'float band=smoothstep(.91,.97,side)+step(.84,arrow)*step(side,.7);',
          'vec3 ink=mix(vec3(1.,.56,.08),vec3(1.,.17,.065),locked);',
          'gl_FragColor=vec4(ink,.16+.11*locked+.56*band);}'
        ].join('\n')
      });
      lane=b.rushLane=new T.Mesh(geom,mat);lane.renderOrder=3;b.mesh.add(lane);
    }
    const p=b.mesh.position;
    let lo=0,hi=range;
    for(let j=0;j<8;j++){
      const m=(lo+hi)/2;
      if(big.clear(p,{x:p.x+dir.x*m,z:p.z+dir.z*m}))lo=m;else hi=m;
    }
    lane.visible=lo>.3;lane.position.y=.102-p.y;
    lane.rotation.y=Math.atan2(dir.x,dir.z)-b.mesh.rotation.y;
    lane.scale.z=lo;const u=lane.material.uniforms;
    u.len.value=lo;u.pulse.value=clock*2;u.locked.value=b.rushLock?1:0;
  }
  function clearGoals(){
    if(objective)for(const a of objective.points)FishArt.disposeTree(a.group);
    objective=null;
  }
  function location(origin,min,max,seed,exclude){
    const a=seed*2.399963+player.yaw;
    const tx=origin.x+Math.sin(a)*(min+max)/2,tz=origin.z-Math.cos(a)*(min+max)/2;
    let best,score=Infinity;
    for(const p of normal.main){
      const d=distance(p,origin);if(d<min||d>max||p.links.length<8||exclude&&distance(p,exclude)<11)continue;
      if(![[2.1,0],[-2.1,0],[0,2.1],[0,-2.1]].every(v=>normal.free(p.x+v[0],p.z+v[1])))continue;
      const s=Math.hypot(p.x-tx,p.z-tz)+(blocked(p.x,1.1,p.z,origin.x,1.1,origin.z)?7:0);
      if(s<score){best=p;score=s;}
    }
    return best||normal.spawn(origin,min,max,seed,exclude?[exclude]:[])||normal.nearest(origin);
  }
  function start(n,unit){
    clearGoals();signal=null;
    const type=(n-1)%5,seed=type===0?Math.floor(n/5)*.6:type*1.17+n*.11;
    const p=location(player.pos,9,17,seed);
    const goal=objective={type,n,points:[],need:[1.35,1.1,.15,4.2,1.35][type],step:1,done:false};
    if(type===2&&unit){
      goal.unit=unit;unit.courier=true;unit.hp+=2;unit.eliteHp=unit.hp;
      goal.points.push(beacon(unit.mesh.position,1,1.68));
    }else{
      goal.points.push(beacon(p,0,type===3?3.8:2.9));
      if(type===4)goal.points.push(beacon(location(player.pos,9,19,seed+1.37,p),1,2.9));
    }
  }
  function update(dt){
    clock+=dt;cool=Math.max(0,cool-dt);
    for(let i=effects.length-1;i>=0;i--){
      const fx=effects[i];fx.t+=dt;
      const f=Math.min(1,fx.t/.59);
      fx.m.scale.setScalar(.04+(1-(1-f)*(1-f))*fx.r);fx.m.material.opacity=(1-f)*.9;
      if(f===1){FishArt.disposeTree(fx.m);effects.splice(i,1);}
    }
    const g=objective;if(!g||g.done)return;
    for(const a of g.points){
      const escort=g.unit&&g.unit.alive;
      if(g.unit){
        if(escort){a.p.x=g.unit.mesh.position.x;a.p.z=g.unit.mesh.position.z;}
        else{
          const p=normal.nearest(a.p);a.p.x=p.x;a.p.z=p.z;g.unit=null;
        }
        a.group.position.set(a.p.x,.064,a.p.z);
      }
      a.core.rotation.y=clock*1.61;a.core.position.y=(escort?2.65:1.18)+Math.sin(clock*2.7)*.11;
      a.halo.position.y=a.core.position.y;a.halo.rotation.y=clock*1.27;
      a.edge.material.opacity=.77+.22*Math.sin(clock*4);
      const p=player.pos;
      const inside=!escort&&distance(p,a.p)<a.r&&p.y<1.45&&!blocked(p.x,p.y+.74,p.z,a.p.x,.74,a.p.z);
      a.held=Math.min(g.need,a.held+(inside?dt:0));
      if(a.held<g.need)continue;
      flash(a.p,a.r*1.5,tint[a.index]);
      for(const old of g.points)FishArt.disposeTree(old.group);
      g.points=[];
      if(g.type===1&&g.step===1){
        g.step=2;g.points.push(beacon(location(a.p,10,17,g.n+.51),0,2.9));
      }else{
        g.done=true;count++;bank=Math.min(3,bank+1);
        g.reward=g.type===4?(a.index?'supply':'restore'):['restore','supply','supply','restore'][g.type];
        award(g.reward,count,g.type);
      }
      break;
    }
  }
  function flash(pos,r,color){
    if(window.FishArcadeFX)FishArcadeFX.burst('tide',pos.x,.35,pos.z,color);
    const m=ring(scene,1,.051,color,.83);m.position.set(pos.x,.16,pos.z);m.scale.setScalar(.05);
    effects.push({m,r,t:0});
  }
  function pulse(enemies,boss){
    if(!bank||cool>0||player.hp<=0)return false;
    const p=player.pos;
    function near(e){
      const q=e.mesh.position;
      return distance(p,q)<=16&&!blocked(p.x,p.y+1,p.z,q.x,q.y,q.z);
    }
    let hit=0;
    for(const e of enemies)if(e.alive&&!e.isBot&&near(e)){
      e.stunned=3;e.tidePath=null;e.attackTimer=.32;
      if(e.character)e.character.cancelAttack();
      if(e.kind==='bomber')e.fuseTimer=-1;
      hit++;
    }
    if(boss&&near(boss)){
      boss.releaseTime=0;boss.stunned=2.35;boss.chargeT=0;boss.chargeCd=2.2;boss.fireTimer=1.45;
      boss.rushLock=null;if(boss.rushLane)boss.rushLane.visible=false;
      boss.summonTimer=Math.max(boss.summonTimer,1.9);boss.telegraph=0;hit++;
    }
    if(!hit)return false;
    bank--;cool=5;flash(p,16,tint[0]);return hit;
  }
  // Vision is sampled at staggered intervals. A lost player leaves a last-known location.
  // The periodic, coarse rally signal keeps stragglers participating without granting a shot.
  function think(e,dt,range,canSpot){
    if(!e.tideId)e.tideId=++serial;
    const p=e.mesh.position,t=player.pos,d=distance(p,t);
    e.seeCheckTimer-=dt;
    if(e.seeCheckTimer<=0){
      e.seeCheckTimer=.15+.018*(e.tideId%5);
      e.sighted=canSpot&&d<range*(e.state==='chase'?1.31:1)&&
        !blocked(p.x,1.44,p.z,t.x,t.y+1.1,t.z);
      if(e.sighted){e.memory={x:t.x,z:t.z,until:clock+3.6};signal={x:t.x,z:t.z,until:clock+2.1};}
    }
    const direct=!!e.sighted&&canSpot;
    const memory=direct?t:e.memory&&e.memory.until>clock?e.memory:signal&&signal.until>clock?signal:null;
    if(!memory&&(!e.rally||clock>e.rally.until||distance(p,e.rally)<1)){
      const h=e.tideId*2.4+clock*.17,reach=d<9?3:5.8;
      const focus=objective&&objective.type===3&&!objective.done&&e.tideId%2?objective.points[0].p:t;
      const q=normal.nearest({x:Math.round(focus.x/5)*5+Math.sin(h)*reach,z:Math.round(focus.z/5)*5+Math.cos(h)*reach});
      e.rally={x:q.x,z:q.z,until:clock+3.3+(e.tideId%3)*.45};
    }
    return {direct,d,goal:memory||e.rally};
  }
  function move(e,goal,speed,dt,bulky){
    (bulky?big:normal).step(e,goal,speed,dt,clock);
  }
  function flank(e,d,ranged){
    const t=player.pos,p=e.mesh.position;
    if(!e.strafe||e.strafe.ranged!==ranged||e.strafe.until<clock||distance(t,e.strafe.center)>3){
      const size=ranged?(d<7?10:d>14?12:d):Math.min(3,d*.37);
      const side=(e.tideId%2?1:-1)*(ranged&&Math.floor(clock/3+e.tideId)%2?-1:1);
      const base=Math.atan2(p.z-t.z,p.x-t.x);
      let best=null;
      for(const delta of (ranged?[.34,-.34,.59,-.59,0]:[.59,-.59,.26,0])){
        const a=base+side*delta,x=t.x+Math.cos(a)*size,z=t.z+Math.sin(a)*size;
        if(!normal.free(x,z)||blocked(x,1.35,z,t.x,t.y+1,t.z))continue;
        best={x,z};break;
      }
      e.strafe=Object.assign(best||{x:t.x,z:t.z},{ranged,until:clock+1.45,center:{x:t.x,z:t.z}});
    }
    return e.strafe;
  }
  function hud(boss){
    const g=objective;
    let heading='潮汐试炼',hint='清空敌人过波 · 航标可选',f=0,kind=0;
    if(boss){
      heading=boss.stunned>0?'破势 · '+boss.stunned.toFixed(1)+' 秒':boss.hp<=boss.maxHp*.5?'领主 · 怒潮':'领主 · 初潮';
      hint=boss.stunned>0?'领主短暂失衡':boss.telegraph>0?boss.castName+'  '+boss.telegraph.toFixed(1)+' 秒':boss.variant.tip;
      f=boss.stunned>0?boss.stunned/2.35:boss.telegraph>0?1-boss.telegraph/boss.warnTime:0;kind=1;
    }else if(g){
      heading=g.done?'目标完成':titles[g.type]+(g.type===1?'  '+g.step+'/2':'');
      hint=g.done?(g.reward==='supply'?'备弹补给已送达':'修复完成')+'  ·  本局 '+count+' 次':g.type===2&&!g.unit?'靠近金色核心回收':rules[g.type];
      f=g.done?1:Math.max(0,...g.points.map(a=>a.held/g.need));
      if(!g.done){
        const a=g.points.reduce((a,b)=>distance(player.pos,a.p)<distance(player.pos,b.p)?a:b);
        kind=a.index;
        const dx=a.p.x-player.pos.x,dz=a.p.z-player.pos.z;
        const angle=Math.atan2(dx,-dz)+player.yaw;
        const arrow='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8];
        heading+='　'+arrow+' '+Math.round(distance(player.pos,a.p))+' m';
      }
    }
    return {heading,hint,f,kind,bank,cool,count};
  }
  function radar(ctx,project){
    if(!objective)return;
    for(const a of objective.points){
      const s=project(a.p.x,a.p.z);
      ctx.beginPath();ctx.arc(s[0],s[1],6.5,0,Math.PI*2);ctx.lineWidth=2;
      ctx.strokeStyle=a.index?'#ffc45a':'#65ffe6';ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(s[0]-2,s[1]-2,4,4);
    }
  }
  function dispose(){clearGoals();effects.forEach(f=>FishArt.disposeTree(f.m));effects.length=0;}
  function status(){
    const g=objective;
    return {bank,cool,count,clock,normal:normal.stats,big:big.stats,objective:g&&{type:g.type,done:g.done,step:g.step,points:g.points.map(a=>({x:a.p.x,z:a.p.z,held:a.held}))}};
  }
  return {markRush,time:()=>clock,normal,big,move,think,flank,update,start,clearGoals,pulse,hud,radar,dispose,status};
}
root.FishTideRun={create};
})(window);
