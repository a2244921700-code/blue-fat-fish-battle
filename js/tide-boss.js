/* 潮汐领主 | one cached offline GLB, one instance per encounter. */
(function(root){
'use strict';
const T=root.THREE;
let source,task,receive;
const modes=['rocket','charge','summon','barrage','split'];
const colors=[0x40d9ff,0xff563d,0xc182ff,0xffb03c,0x3df2af];
function read(){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    let data;
    receive=value=>{data=value;};
    script.src='assets/boss/tide-keeper.js';
    script.onload=script.onerror=()=>{
      receive=null;script.remove();
      if(data)resolve(data);else reject(Error('找不到潮汐领主离线包'));
    };
    document.head.appendChild(script);
  });
}
async function prepare(){
  const raw=Uint8Array.from(atob(await read()),c=>c.charCodeAt(0));
  const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data=await new Response(stream).arrayBuffer();
  const gltf=await new Promise((ok,no)=>new FishGLTF.GLTFLoader().parse(data,'',ok,no));
  const props={};
  for(const key of modes.concat('Bowl')){
    const part=gltf.scene.getObjectByName('Sigil_'+key);
    if(!part||!part.isMesh)throw Error('缺少领主部件 '+key);
    props[key]=part;part.geometry.userData.artShared=true;part.removeFromParent();
  }
  const joints=[];
  gltf.scene.traverse(node=>{
    if(node.isBone)joints.push(node.name.replace(/^mixamorig[:_]?/,''));
    if(!node.isMesh)return;
    node.geometry.userData.artShared=true;
    if(node.material.map)node.material.map.userData.artShared=true;
  });
  if(!gltf.animations.length||!['RightHand','RightForeArm','Head','Hips','Spine2'].every(k=>joints.includes(k)))throw Error('角色骨骼数据不完整');
  const clips=new Map(gltf.animations.map(a=>[a.name,a]));
  for(const name of ['Ready','Stride','Surge','Rally','Focus','Release','Coil','Flinch','Stagger','Emerge'])
    if(!clips.has(name))throw Error('缺少领主动作 '+name);
  source={model:gltf.scene,clips,props};
  return true;
}
function load(){
  if(!task)task=prepare().catch(error=>{console.warn('潮汐领主载入失败，暂用旧版形象',error);task=null;return false;});
  return task;
}
function create(mode,stage){
  if(!source)return null;
  const group=new T.Group(),model=FishSkeletonUtils.clone(source.model);
  group.name='TideKeeper';group.add(model);
  const base=new T.Color(colors[modes.indexOf(mode)]),accent=base.clone();
  const bones={},mats=new Map(),skeletons=new Set(),capsules=[],connections=[];
  const scale=2.59;
  model.scale.setScalar(scale);
  model.traverse(node=>{
    if(node.isBone)bones[node.name.replace(/^mixamorig[:_]?/,'')]=node;
    if(!node.isMesh)return;
    if(node.skeleton){
      const first=skeletons.values().next().value,sk=node.skeleton;
      if(first&&first.bones.length===sk.bones.length&&sk.bones.every((bone,i)=>bone===first.bones[i]&&sk.boneInverses[i].equals(first.boneInverses[i])))node.skeleton=first;
      else skeletons.add(sk);
    }
    node.castShadow=node.receiveShadow=true;node.frustumCulled=false;
    if(!mats.has(node.material)){
      const m=node.material.clone(),cloth=m.name.startsWith('Tide_');
      if(cloth){m.roughness=m.name==='Tide_hair'?.56:.78;m.metalness=0;m.side=T.DoubleSide;}
      if(m.name==='Pilot_Lashes'){m.alphaTest=.36;m.side=T.DoubleSide;}
      if(root.FishRenderStyle)FishRenderStyle.material(m,'character');
      // The source hair and fin are violet. Restore the muted steel-blue midtones
      // without tinting the face, leather or the white cuffs.
      if(m.name==='Tide_hair'||m.name==='Tide_tail'){
        const shaderFn=m.onBeforeCompile,cache=m.customProgramCacheKey();
        m.onBeforeCompile=function(shader,renderer){
          shaderFn.call(m,shader,renderer);
          shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\nfloat valueBlue = dot(diffuseColor.rgb, vec3(.29,.46,.25));\n'+
            'diffuseColor.rgb=mix(diffuseColor.rgb, valueBlue*vec3(.89,1.25,1.79),.81);');
        };
        m.customProgramCacheKey=()=>cache+'|tide-steel-blue';
      }
      mats.set(node.material,{m,cloth,original:m.color.clone()});
    }
    node.material=mats.get(node.material).m;
  });
  function connect(part,a,b,r){
    const c={part,multiplier:FishHitboxes.multipliers[part],a:new T.Vector3(),b:new T.Vector3(),radius:r*scale};
    capsules.push(c);connections.push({c,a:bones[a],b:bones[b]});
  }
  connect('head','Head','HeadTop_End',.101);
  connect('chest','Spine1','Neck',.158);connect('abdomen','Hips','Spine1',.137);
  for(const s of ['Left','Right']){
    connect('thigh',s+'UpLeg',s+'Leg',.091);connect('shin',s+'Leg',s+'Foot',.079);
    connect('foot',s+'Foot',s+'ToeBase',.082);
    connect('upperArm',s+'Arm',s+'ForeArm',.083);connect('forearm',s+'ForeArm',s+'Hand',.072);
  }
  const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.23});
  enamel.side=T.DoubleSide;enamel.roughness=.49;
  if(root.FishRenderStyle)FishRenderStyle.material(enamel,'character');
  let bowl=null;
  if(mode==='barrage'){
    const steel=source.props.Bowl.material.clone();
    steel.side=T.DoubleSide;steel.roughness=.32;steel.metalness=.33;
    if(root.FishRenderStyle)FishRenderStyle.material(steel,'metal');
    bowl=new T.Mesh(source.props.Bowl.geometry,steel);
    bowl.name='RiceBowl';bowl.scale.set(scale,scale*1.16,scale);bowl.castShadow=true;group.add(bowl);
  }
  const weapon=new T.Group();weapon.name='Tide_'+mode;group.add(weapon);
  const relic=FishCombat.relic(mode,enamel);
  relic.castShadow=true;weapon.add(relic);
  function anchor(x,y,z){
    const a=new T.Object3D();a.position.set(x,y,z);weapon.add(a);return a;
  }
  if(mode==='barrage'){
    weapon.muzzles=[anchor(0,.18,1.2),anchor(-.236,-.15,1.2),anchor(.236,-.15,1.2)];
    weapon.barrels=weapon.muzzles;
  }
  weapon.muzzleTip=weapon.muzzles?weapon.muzzles[0]:anchor(0,0,mode==='summon'?1.94:mode==='charge'?2.17:1.21);
  const mixer=new T.AnimationMixer(model),clips={};
  for(const [name,clip] of source.clips){
    if(name==='Drift')continue; // The source reference idle stays available in the Blender file.
    const action=mixer.clipAction(clip);
    action.paused=true;action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
    clips[name]={action:action.play(),duration:clip.duration,weight:0,at:0};
  }
  const warm=new T.Color(0xffdf88),rage=new T.Color(0xff427d),hit=new T.Color(0xff6659);
  const up=new T.Vector3(0,1,0),dir=new T.Vector3(),knuckle=new T.Vector3(),grip=new T.Vector3();
  let stride=0,age=0,current='',lastX,lastZ,impact=0,wasHurt=false;
  function pose(b,dt,target){
    const pos=group.position,dx=target.x-pos.x,dz=target.z-pos.z;
    const x=pos.x-(lastX??pos.x),z=pos.z-(lastZ??pos.z);
    const dist=dt>0?Math.min(18*dt,Math.hypot(x,z)):0;
    lastX=pos.x;lastZ=pos.z;
    const surge=b.hp<=b.maxHp*.5,charging=b.chargeT>0,cast=charging||b.telegraph>0;
    const look=charging?b.chargeDir:b.rushLock;
    const backwards=x*dx+z*dz<0;
    const walk=dist>.0002;
    let angle=look?Math.atan2(look.x,look.z):Math.atan2(dx,dz);
    if(walk&&!cast&&b.stunned<=0&&b.releaseTime<=0){
      angle=Math.atan2(backwards?-x:x,backwards?-z:z);
    }
    const delta=angle-group.rotation.y;
    group.rotation.y+=!dt||charging?delta:Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*15));
    pos.y=b.baseY;model.position.y=-b.baseY+.074;
    b.motionT=age+=dt;
    if(walk)stride=(stride+dist/(scale*(charging?3.10:1.66))*(backwards&&!charging?-1:1)+1)%1;
    if(!wasHurt&&b.hurt>0)impact=clips.Flinch.duration;
    wasHurt=b.hurt>0;
    impact=Math.max(0,impact-dt);
    const phase=Math.max(0,Math.min(1,1-b.telegraph/(b.warnTime||1)));
    const next=b.stunned>0?'Stagger':charging?'Surge':cast?
      (mode==='charge'?'Coil':mode==='summon'?'Rally':'Focus'):
      b.releaseTime>0?'Release':age<clips.Emerge.duration?'Emerge':walk?'Stride':'Ready';
    const blend=current?1-Math.exp(-dt*(charging?29:18)):1;
    // All clip clocks are derived from simulation time. Reading a socket twice must not advance a pose.
    if(dt>0||!current){
      const reaction=impact>0&&!cast&&b.stunned<=0&&next!=='Emerge'?(walk?.23:.65):0;
      for(const name in clips){
        const c=clips[name],a=c.action;
        const weight=name==='Flinch'?reaction:name===next?1-reaction:0;
        c.weight+=(weight-c.weight)*blend;
        if(weight===0&&c.weight<.0001)c.weight=0;
        a.enabled=c.weight>0;
        a.setEffectiveWeight(c.weight);
        if(!a.enabled)continue;
        if(name==='Flinch')c.at=1-impact/c.duration;
        else if(name==='Stride'||name==='Surge')c.at=stride;
        else if(name==='Stagger'||name==='Ready')c.at=age/c.duration%1;
        else if(name===next)c.at=name==='Emerge'?age/c.duration:name==='Release'?1-b.releaseTime/.58:phase;
        a.time=Math.min(.99999,Math.max(0,c.at))*c.duration;
      }
      current=next;b.motion=current;
      mixer.update(0);
    }
    const wave=age*2+b.phase;
    group.updateWorldMatrix(true,true);
    for(const {c,a,b:end} of connections){
      c.a.setFromMatrixPosition(a.matrixWorld);c.b.setFromMatrixPosition(end.matrixWorld);
    }
    if(bowl){
      const head=capsules[0];
      group.worldToLocal(bowl.position.copy(head.a).lerp(head.b,.711));
      dir.subVectors(head.b,head.a).normalize().applyAxisAngle(up,-group.rotation.y);
      bowl.quaternion.setFromUnitVectors(up,dir);
    }
    grip.setFromMatrixPosition(bones.RightHand.matrixWorld);
    knuckle.setFromMatrixPosition(bones.RightHandMiddle1.matrixWorld);
    grip.lerp(knuckle,.83);
    group.worldToLocal(weapon.position.copy(grip));
    if(mode!=='charge'&&mode!=='summon')weapon.position.z+=.19;
    if(mode==='split')relic.rotation.z=age*1.8;
    if(mode==='summon')relic.rotation.z=Math.sin(age)*.32;
    accent.copy(base).lerp(warm,Math.min(.46,.084*(stage-1)));
    if(surge)accent.lerp(rage,.58);
    if(b.stunned>0)accent.set(0x5efde6);
    const glow=(surge?.15:.067)+.012*stage+(cast?.12*phase:0)+Math.sin(wave*1.45)*.016;
    enamel.emissive.copy(accent).multiplyScalar(.17+glow);
    mats.forEach(({m,original,cloth})=>{
      m.color.copy(original);m.emissive.set(0);
      if(cloth){
        const hair=m.name==='Tide_hair'||m.name==='Tide_tail';
        m.color.lerp(accent,hair?.24:.11);
        m.emissive.copy(accent).multiplyScalar(glow*(hair?.34:.07));
        if(!hair)m.emissive.addScalar(.0065);
      }
      if(m.name==='Pilot_Iris')m.emissive.copy(accent).multiplyScalar(glow*.65);
      if(b.hurt>0)m.emissive.lerp(hit,.21);
    });
    weapon.updateWorldMatrix(false,true);
  }
  function dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);skeletons.forEach(sk=>sk.dispose());}
  return {mesh:group,weapon,pose,capsules,dispose,base};
}
root.FishTideBoss={load,accept:s=>{if(receive)receive(s);},create,ready:()=>!!source};
})(window);
