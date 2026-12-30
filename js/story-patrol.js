/* Chapter encounters. Vision, pulse warning, cover and companion routes all
 * use the colliders exported from the level, including the moving shutter. */
(function(root){
'use strict';
function create(o,world,run,zone,events){
  const T=THREE,V=T.Vector3,group=world.group,player=o.player,guards=[],yard=zone==='street';
  const staticWalls=o.obstacles.slice();
  const wall=(a,d,max,r=0)=>FishHitboxes.wallDistance(a,d,staticWalls,max,r);
  const clear=(a,b,r=0)=>{const d=b.clone().sub(a),n=d.length();return n<.001||wall(a,d.normalize(),n,r)>=n-.025;};
  const at=(x,z,y=1.17)=>new V(x,y,z);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const routes=yard?[
    [-8.6,-39,-4.6,-39,'pistol'],[5.7,-47,9.5,-47,'white-dragon'],[-6,-56,-1.6,-56,'knife']
  ]:FishFoundry.zones[zone].routes;
  function marker(radius,color,ring){
    let obj=new T.Mesh(ring?new T.RingGeometry(radius*.89,radius,48):new T.CircleGeometry(radius,32),
      new T.MeshBasicMaterial({color,transparent:true,opacity:ring?.87:.54,depthWrite:false}));
    obj.rotation.x=-Math.PI/2;group.add(obj);return obj;
  }
  routes.forEach(([x,z,bx,bz,item],i)=>{
    let model=world.prop('sentry',x,0,z),g={model,i,item,from:at(x,z,0),to:at(bx,bz,0),health:yard?1:78,dir:1,alert:0,wait:i*.21,charge:0,rest:.45,aim:null};
    g.pos=model.position;g.model.rotation.y=yard?Math.PI/2:0;
    g.collider={kind:'story-actor',min:new V(),max:new V()};o.obstacles.push(g.collider);syncBox(g);
    g.base=marker(.61,0x020d1c,false);
    if(yard){
      let geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(3*26),3));
      const ix=[];for(let j=1;j<=24;j++)ix.push(0,j,j+1);geometry.setIndex(ix);
      g.fan=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xffbc50,side:T.DoubleSide,transparent:true,opacity:.17,depthWrite:false}));
      g.fan.frustumCulled=false;group.add(g.fan);
    }else{
      g.warning=marker(1.32,0xff5b35,true);
      g.warning.visible=false;
      g.ray=new T.Mesh(new T.CylinderGeometry(.042,.042,1,7),new T.MeshBasicMaterial({color:0xff6343}));g.ray.visible=false;group.add(g.ray);
    }
    guards.push(g);if((yard?run.down:run.defeated)&(1<<i))disable(g,true);
  });
  // Rescued workers lure two units to the staff exit. Fewer units on the bridge, too.
  function sleep(){
    let ids=run.factory.quiet?guards.map(g=>g.i):zone==='port'?[6,7]:zone==='pump'?[2,6]:[0,1];
    for(let i of ids)if(guards[i]){
      if(!guards[i].dead)disable(guards[i],true);
      guards[i].model.visible=guards[i].base.visible=false;
    }
  }
  if(!yard&&run.factory.workers)sleep();
  function syncBox(g){
    const p=g.pos;
    g.collider.min.set(p.x-.29,0,p.z-.27);g.collider.max.set(p.x+.29,1.72,p.z+.27);
  }
  function disable(g,silent){
    const index=o.obstacles.indexOf(g.collider);if(index>=0)o.obstacles.splice(index,1);
    g.dead=true;g.health=0;
    if(g.fan)g.fan.visible=false;
    if(g.warning)g.warning.visible=g.ray.visible=false;
    if(silent){g.model.rotation.x=-Math.PI/2;g.pos.y=.4;}
    if(!yard)run.defeated|=1<<g.i;
  }
  function scan(g,from,arc,range){
    const p=g.fan.geometry.attributes.position;
    g.fan.position.set(g.pos.x,.044,g.pos.z);
    for(let i=0;i<=24;i++){
      let a=g.model.rotation.y+arc*(i/12-1),d=new V(Math.sin(a),0,Math.cos(a)),len=wall(from,d,range);
      p.setXYZ(i+1,len*d.x,0,len*d.z);
    }
    p.needsUpdate=true;g.fan.material.color.setHex(g.alert>.1?0xff4a34:0xffbd4f);
    g.fan.material.opacity=.155+g.alert*.22;
  }
  function pulse(g,eye){
    let end=g.aim.clone();end.y=.76;
    let d=end.clone().sub(eye),length=wall(eye,d.normalize(),eye.distanceTo(end));
    g.ray.position.copy(eye).addScaledVector(d,length/2);g.ray.scale.y=length;
    g.ray.quaternion.setFromUnitVectors(new V(0,1,0),d);
    g.ray.visible=true;g.rayTime=.14;
    if(dist(player.pos,g.aim)<1.32&&clear(eye,at(player.pos.x,player.pos.z,.9)))events.hurt(17);
    g.aim=null;g.rest=1.48+g.i*.096;g.warning.visible=false;
  }
  function tick(dt,t){
    let alert=0,threat=false;
    const p=player.pos,low=o.crouched(),head=at(p.x,p.z,low?.79:1.34);
    for(let g of guards){
      const b=g.pos,m=g.model;
      g.base.position.set(b.x,.026,b.z);
      if(g.dead){m.rotation.x=Math.max(-Math.PI/2,m.rotation.x-5.3*dt);b.y=-Math.sin(m.rotation.x)*.4;continue;}
      if(!yard&&run.step==='echo'){
        // Visitor playback temporarily silences security in the memory wing.
        g.warning.visible=g.ray.visible=false;g.aim=null;g.rest=1;g.alert=0;
        continue;
      }
      const d=dist(b,p),eye=at(b.x,b.z,1.34),yaw=Math.atan2(p.x-b.x,p.z-b.z);
      let forward=Math.cos(yaw-m.rotation.y),range=yard?10:g.i===0?9.5:g.i===1?11:14;
      let seen=d<range*(low&&!yard?.55:1)&&Math.abs(b.y-p.y)<2.6&&clear(eye,head)&&(forward>Math.cos(yard?.81:1.26)||(!yard&&(d<6||g.alert>.2)));
      if(yard){
        g.alert=Math.min(1,Math.max(0,g.alert+dt*(seen?(low?.55:1.17)*(d<3?1.35:1):-.91)));
        alert=Math.max(alert,g.alert);scan(g,eye,.81,range);
        if(g.alert>=1){events.alarm();return {alert:0};}
      }else{
        g.rayTime=(g.rayTime||0)-dt;if(g.rayTime<0)g.ray.visible=false;
        g.alert=seen?1:Math.max(0,g.alert-dt*.42);g.rest-=dt;
        if(seen||g.aim){
          threat=true;
          if(!g.aim&&g.rest<=0){o.sound('pulseWarn');g.aim=p.clone();g.charge=.93;g.warning.visible=true;g.warning.position.set(p.x,.06,p.z);}
          if(g.aim){
            g.charge-=dt;g.warning.material.opacity=.65+.34*Math.cos(t*19);
            if(g.charge<=0)pulse(g,eye);
          }
        }
      }
      if(!yard&&(seen||g.aim))m.rotation.y=yaw;
      else if(!seen){
        g.wait-=dt;
        if(g.wait<=0){
          const dest=g.dir>0?g.to:g.from,dx=dest.x-b.x,dz=dest.z-b.z;
          let len=Math.hypot(dx,dz),a=Math.atan2(dx,dz)-m.rotation.y;
          if(len<.09){g.wait=1.33;g.dir*=-1;}
          else{
            m.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*4.8);
            if(Math.cos(a)>.76&&d>1.15)b.addScaledVector(new V(dx,0,dz),(yard?1.08:1.44)*dt/len);
          }
        }
      }
      b.y=.018+.021*Math.sin(7*t+g.i);syncBox(g);
    }
    return {alert,threat};
  }
  function near(){
    let best=null,range=2.38;
    for(let g of guards){
      const p=player.pos,d=dist(g.pos,p);
      if(!g.dead&&d<range&&clear(at(g.pos.x,g.pos.z),at(p.x,p.z))){
        best=g;range=d;
      }
    }
    return best;
  }
  function take(g){
    if(!yard||g.dead||near()!==g||!behind(g))return false;
    run.down|=1<<g.i;disable(g,false);return true;
  }
  function behind(g){
    let p=player.pos;return Math.cos(Math.atan2(p.x-g.pos.x,p.z-g.pos.z)-g.model.rotation.y)<.39;
  }
  function hit(weapon){
    const eye=o.camera.position,dir=o.camera.getWorldDirection(new V()),ray=new T.Ray(eye,dir);
    const melee=weapon==='knife';
    let reach=wall(eye,dir,melee?2.45:45),target=null;
    for(let g of guards)if(!g.dead){
      const v=g.pos,box=new T.Box3(new V(v.x-.48,0,v.z-.45),new V(v.x+.48,1.77,v.z+.45));
      if(melee)box.expandByScalar(.22);
      let cross=ray.intersectBox(box,new V());
      if(cross&&cross.distanceTo(eye)<reach){target=g;reach=cross.distanceTo(eye);}
      if(!melee&&dist(g.pos,player.pos)<12)g.alert=1;
    }
    if(!target)return false;
    target.health-=melee?100:Math.round(40*o.defs[weapon].damageMul);
    target.alert=1;target.model.rotation.y=Math.atan2(player.pos.x-target.pos.x,player.pos.z-target.pos.z);
    if(target.health<=0)disable(target,false);
    return true;
  }
  let friend=null,route=[],nextPath=0,exitTime=0,wasInPod=false;
  if(zone==='vault'||zone==='pump'){
    friend=FishCharacters.create({character:'claude_fake',weapon:'unarmed'});
    group.add(friend.root);
    if(zone==='vault'&&!run.factory.freed)friend.root.position.set(0,.97,-35);
    else {
      const p=player.pos,nav=world.props.factory.nav;
      const offset=[[-2.3,0],[2.3,0],[0,2.3],[0,-2.3],[-1.3,1.3],[1.3,1.3]].find(([x,z])=>nav.clear(p.x,p.z,p.x+x,p.z+z))||[-1,0];
      friend.root.position.set(p.x+offset[0],p.y,p.z+offset[1]);
    }
  }
  // Reuse the real skin, with a separate material pass only on this recording.
  // A checkpoint restarts the current walk from the last recovered frame.
  let echo=null;
  function replay(dt,t,track,frame){
    if(!track){
      if(echo){group.remove(echo.rig.root);echo.rig.dispose();echo.light.visible=false;echo=null;}
      return true;
    }
    if(!echo){
      const rig=FishCharacters.create({character:'claude_true',weapon:'unarmed'});
      const light=world.wash(0,0,4.1,4.1,0x52fbff,.8),shades=new Set();
      rig.root.name='23:18 / Claude';
      rig.root.traverse(obj=>{
        if(!obj.isSkinnedMesh)return;
        const mat=new T.MeshBasicMaterial({map:obj.material.map,color:0x9cffff,transparent:true,opacity:.82,depthWrite:true});
        // Lines are evaluated in screen space and do not smear the skinned pose.
        mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
          'outgoingLight += vec3(.01,.28,.4) * (.38 + .62*step(3., mod(gl_FragCoord.y,4.))); \n#include <opaque_fragment>');};
        obj.castShadow=false;obj.material=mat;shades.add(mat);
      });
      group.add(rig.root);
      const [x,z]=track[frame];rig.root.position.set(x,0,z);
      echo={rig,shades,light};
    }
    const m=echo.rig.root,p=m.position,[x,z]=track[frame+1];
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    const speed=d>.05&&(dist(player.pos,p)<10||Math.hypot(x-player.pos.x,z-player.pos.z)<6)&&dt>0?Math.min(2.85,d/dt):0;
    let yaw=speed?Math.atan2(dx,dz):Math.atan2(player.pos.x-p.x,player.pos.z-p.z);
    m.rotation.y+=Math.atan2(Math.sin(yaw-m.rotation.y),Math.cos(yaw-m.rotation.y))*Math.min(1,dt*9);
    if(speed){p.x+=dx/d*speed*dt;p.z+=dz/d*speed*dt;}
    echo.rig.update(dt,{speed,forward:speed,side:0,weapon:'unarmed',grounded:true});
    m.visible=dist(player.pos,p)>.88;
    echo.light.position.set(p.x,.063,p.z);
    for(let mat of echo.shades)mat.opacity=.79+Math.sin(14*t)*.096;
    return d<=.06;
  }
  let lastCommand;
  function companion(dt,t,rescued,command){
    if(lastCommand!==command){route=[];nextPath=-1;lastCommand=command;}
    if(!friend)return false;
    let m=friend.root,p=m.position,speed=0;
    if(!rescued){wasInPod=true;p.y=.96+Math.sin(t*1.4)*.085;m.rotation.y=.12*Math.sin(t*.8);}
    else{
      if(wasInPod&&exitTime<.76){
        exitTime=Math.min(.76,exitTime+dt);const k=exitTime/.76;
        p.set(-2.36*k,Math.max(0,.51-Math.max(0,k-.58)*1.23),-35+k);
        m.rotation.y=-1.16;
        friend.update(dt,{speed:3.4,forward:3.4,side:0,weapon:'unarmed',grounded:true});
        return false;
      }
      let dest=command?at(command[0],command[1]):player.pos;
      let remaining=dist(p,dest);
      if(remaining>(command?.14:2.44)){
        if(t>=nextPath){route=world.props.factory.nav.path(p,dest);nextPath=t+.5;}
        if(route.length){
          const b=route[0],d=dist(p,b);
          m.rotation.y=Math.atan2(b.x-p.x,b.z-p.z);
          speed=Math.min(6.25,d/Math.max(dt,.001));
          p.x+=Math.sin(m.rotation.y)*dt*speed;p.z+=Math.cos(m.rotation.y)*dt*speed;
          if(d<.15)route.shift();
        }
      }else m.rotation.y=command?Math.PI:Math.atan2(dest.x-p.x,dest.z-p.z);
    }
    m.visible=dist(p,player.pos)>1.02||!rescued;
    friend.update(dt,{speed,forward:speed,side:0,weapon:'unarmed',grounded:true});
    if(zone==='pump')p.y=FishFoundry.deck(p.z);
    return !!command&&dist(p,at(command[0],command[1]))<.28;
  }
  return {guards,replay,get echo(){return echo;},sleep,near,take,behind,hit,tick,companion,friend,dispose(){replay(0,0,null);if(friend)friend.dispose();}};
}
root.FishStoryPatrol={create};
})(window);
