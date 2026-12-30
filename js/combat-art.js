/* OpenAI Codex · 战斗表现层。Three.js r159 / 纯本地，无额外运行依赖。
 * 玩家模型朝 -Z；敌方武器与炮弹统一朝 +Z。伤害、射速、碰撞仍由 game.js 管理。
 * 固定几何/材质缓存使用 artShared 标记，与 FishArt.disposeTree 协同回收。
 */
(function () {
'use strict';
var T = THREE, geometries = {}, materials = {};
function shared(resource) { resource.userData.artShared = true;if(window.FishRenderStyle)FishRenderStyle.material(resource);return resource; }
function geo(key, make) { return geometries[key] || (geometries[key] = shared(make())); }
function mat(name) {
  if (materials[name]) return materials[name];
  var palette = {
    steel: [0x72929c, .32, .65], dark: [0x233746, .5, .42], rubber: [0x15242c, .88, .08],
    sand: [0xd4ba88, .57, .32], ivory: [0xeee3cb, .4, .35], bronze: [0xc68d45, .34, .65],
    teal: [0x2a969b, .4, .48], blade: [0xc8e8ed, .22, .7], edge: [0xf3f7ed, .25, .48],
    olive: [0x526654, .6, .3], purple: [0x70659a, .4, .5], red: [0xb94d34, .5, .25]
  };
  var p = palette[name] || palette.steel;
  return materials[name] = shared(new T.MeshStandardMaterial({color:p[0],roughness:p[1],metalness:p[2]}));
}
function glow(name, color) {
  return materials[name] || (materials[name] = shared(new T.MeshBasicMaterial({color:color,toneMapped:false})));
}
function mesh(parent, geometry, material, x, y, z) {
  var m = new T.Mesh(geometry, typeof material === 'string' ? mat(material) : material);
  m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m;
}
function box(p,w,h,d,x,y,z,m,bevel) {
  var key = ['box',w,h,d,bevel ? 1 : 0].join(':');
  return mesh(p,geo(key,function(){
    if (!bevel) return new T.BoxGeometry(w,h,d);
    var r = Math.min(w,h,d)*.13, s = new T.Shape();
    s.moveTo(-w/2+r,-h/2); s.lineTo(w/2-r,-h/2);s.lineTo(w/2,-h/2+r);
    s.lineTo(w/2,h/2-r);s.lineTo(w/2-r,h/2);s.lineTo(-w/2+r,h/2);
    s.lineTo(-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.closePath();
    var g = new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r*.35,bevelSegments:1,steps:1,curveSegments:1});
    g.translate(0,0,-d/2+r);return g;
  }),m,x,y,z);
}
function tube(p,r,len,x,y,z,m,open) {
  var g=geo(['tube',r,len,!!open].join(':'),function(){return new T.CylinderGeometry(r,r,len,12,1,!!open);});
  var n=mesh(p,g,m,x,y,z);n.rotation.x=Math.PI/2;return n;
}
function ring(p,r,thick,x,y,z,m) {
  return mesh(p,geo('ring:'+r+':'+thick,function(){return new T.TorusGeometry(r,thick,5,16);}),m,x,y,z);
}
function anchor(p,x,y,z) { var a=new T.Object3D();a.position.set(x,y,z);p.add(a);return a; }
// Blender flat enamel panels. Expand indexed color IDs once per mesh, not per bot.
var library=window.Tideglass, swatches=library.swatches.map(function(hex){return new T.Color('#'+hex);});
function unpack(encoded,Type){
  var raw=atob(encoded),bytes=new Uint8Array(raw.length);
  for(var i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
  return new Type(bytes.buffer);
}
function propGeometry(kind,part){
  return geo('studio/'+kind+'/'+part,function(){
    var spec=library.models[kind].parts[part],pos=unpack(spec[0],Int16Array),ix=unpack(spec[1],Uint16Array),ids=unpack(spec[2],Uint8Array);
    var g=new T.BufferGeometry(),xyz=new Float32Array(ix.length*3),rgb=new Float32Array(ix.length*3);
    for(var i=0;i<ix.length;i++){
      for(var k=0;k<3;k++)xyz[i*3+k]=pos[ix[i]*3+k]*.0001;
      swatches[ids[Math.floor(i/3)]].toArray(rgb,3*i);
    }
    g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.computeVertexNormals();g.computeBoundingSphere();return g;
  });
}
var glaze;
function prop(kind,part){
  if(!glaze)glaze=shared(new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.22}));
  var p=new T.Mesh(propGeometry(kind,part),glaze);p.name=kind+'/'+part;p.castShadow=p.receiveShadow=true;return p;
}
function playerWeapon(kind,forward){
  var g=new T.Group(),axis=new T.Group(),data=library.models[kind];
  g.name='Tideglass/'+kind;g.add(axis);if(forward)axis.rotation.y=Math.PI;
  Object.keys(data.parts).forEach(function(part){
    var p=prop(kind,part);axis.add(p);
    switch(part){
      case 'magazine':g.magazine=p;p.position.set(0,-.06,-.105);break;
      case 'slide':g.slide=p;break;
      case 'disc':g.disc=p;break;
      case 'bolt':
        g.bolt=p;p.name='sniper-bolt';p.position.set(0,.07,.095);p.userData.homeZ=.095;
        g.boltGrip=anchor(p,.113,-.02,0);g.boltGrip.name='sniper-bolt-grip';break;
      case 'case':g.spentCase=p;p.name='sniper-spent-case';p.visible=false;break;
    }
  });
  if(data.tip)g.muzzleTip=anchor(g,data.tip[0],data.tip[1],data.tip[2]*(forward?-1:1));
  return g;
}
function rigBlade(kind){
  var g=playerWeapon(kind,true);
  g.userData.blade={base:[0,0,.04],tip:g.muzzleTip.position.toArray(),radius:kind==='sword'?.0325:.0225};
  return g;
}
function relic(mode,material){
  var p=new T.Mesh(propGeometry('tide_'+mode,'body'),material||glaze);
  p.rotation.y=Math.PI;p.castShadow=true;return p;
}
function bossWeapon(mode){
  var g=playerWeapon('tide_'+mode,true);g.position.set(-2.06,-1.52,.34);g.scale.setScalar(1.05);g.aimMode=mode;
  if(mode==='barrage'){
    g.muzzles=[anchor(g,0,.18,1.2),anchor(g,-.236,-.15,1.2),anchor(g,.236,-.15,1.2)];
    g.barrels=g.muzzles;g.muzzleTip=g.muzzles[0];
  }
  return g;
}
function fishGun(){
  var g=playerWeapon('fishpistol',true);
  g.children[0].position.y=-g.muzzleTip.position.y;g.muzzleTip.position.y=0;
  g.position.set(-.44,-.44,.23);g.scale.setScalar(1.65);return g;
}
function fishSword(){
  var g=rigBlade('sword');g.rotation.x=-Math.PI/2;g.position.set(-.5,-.46,.3);g.scale.setScalar(1.35);return g;
}
function grenade(){return playerWeapon('grenade',false);}
var _origin=new T.Vector3(),_local=new T.Vector3(),_q=new T.Quaternion();
var _look=new T.Matrix4(),_parentInverse=new T.Matrix4(),_localUp=new T.Vector3();
var _up=new T.Vector3(0,1,0),_axis=new T.Vector3(0,0,1),_direction=new T.Vector3();
function aimNode(node,target,offset) {
  node.getWorldPosition(_origin);_local.copy(target);
  if(offset) {
    _direction.subVectors(target,_origin).applyAxisAngle(_up,-offset);_local.copy(_origin).add(_direction);
  }
  if(_local.distanceToSquared(_origin)<.00001)return;
  if(node.parent){
    // 使用完整逆矩阵，包含普通鱼呼吸时的非等比缩放。
    _parentInverse.copy(node.parent.matrixWorld).invert();
    _local.applyMatrix4(_parentInverse);_localUp.copy(_up).transformDirection(_parentInverse);
    _look.lookAt(_local,node.position,_localUp);
  } else {_look.lookAt(_local,_origin,_up);}
  node.quaternion.setFromRotationMatrix(_look);node.updateWorldMatrix(false,true);
}
function aimWeapon(g,target,spread) {
  aimNode(g,target,0);
  if(g.barrels)g.barrels.forEach(function(b,i){aimNode(b,target,i===1?spread:i===2?-spread:0);});
}
function muzzleDirection(a,out) { return a.getWorldDirection(out); }
function projectile() {
  var g=new T.Group();g.name='boss-rocket';
  tube(g,.15,.46,0,0,-.03,'steel');
  var tip=mesh(g,geo('rocket-tip',function(){return new T.ConeGeometry(.15,.25,10);}), 'red',0,0,.31);tip.rotation.x=Math.PI/2;
  ring(g,.153,.028,0,0,.12,'bronze');
  for(var i=0;i<4;i++){var fin=box(g,.06,.20,.23,0,.15,-.21,'dark');fin.position.applyAxisAngle(_axis,i*Math.PI/2);fin.rotation.z=i*Math.PI/2;}
  tube(g,.10,.06,0,0,-.28,glow('exhaust',0xffc568));
  return g;
}
function flashMesh() {
  var g=geo('flash-planes',function(){
    var coords=[],uv=[];
    function quad(a,b,c,d){[a,b,c,a,c,d].forEach(function(v){coords.push.apply(coords,v);});uv.push(0,0,1,0,1,1,0,0,1,1,0,1);}
    quad([-.11,-.11,-.03],[.11,-.11,-.03],[.11,.11,-.03],[-.11,.11,-.03]);
    quad([-.07,0,.01],[.07,0,.01],[.015,0,-.26],[-.015,0,-.26]);
    quad([0,-.07,.01],[0,.07,.01],[0,.015,-.26],[0,-.015,-.26]);
    var b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(coords,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.computeVertexNormals();return b;
  });
  return new T.Mesh(g,window.FishAnimeFX?FishAnimeFX.material('burst',0xffcf72):new T.MeshBasicMaterial({map:geoTexture(),color:0xffd599,transparent:true,opacity:1,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
}
var softTexture;
function geoTexture() {
  if(softTexture)return softTexture;
  var c=document.createElement('canvas');c.width=c.height=64;var ctx=c.getContext('2d');
  var gr=ctx.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.2,'rgba(255,255,255,.94)');gr.addColorStop(.5,'rgba(255,255,255,.36)');gr.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gr;ctx.fillRect(0,0,64,64);softTexture=shared(new T.CanvasTexture(c));return softTexture;
}

// 固定容量特效池：冲击环、示踪线、烟团共用几何；不在每发子弹时分配几何或纹理。
function effects(scene) {
  var active=[],free=[],created=0,MAX=112;
  var ringGeo=geo('fx-ring',function(){return new T.RingGeometry(.92,1,48);});
  var lineGeo=geo('fx-line',function(){return new T.CylinderGeometry(1.15,.37,1,5);});
  var puffGeo=geo('fx-puff',function(){return new T.PlaneGeometry(1,1);});
  var flareGeo=geo('fx-flare',function(){return new T.IcosahedronGeometry(1,1);});
  var slashGeo=geo('fx-slash',function(){return new T.RingGeometry(.79,1,28,1,-.8,2.1);});
  var p1=new T.Vector3(),p2=new T.Vector3(),unitY=new T.Vector3(0,1,0);
  function take(kind,color,life) {
    var f=free.pop();
    if(!f && created>=MAX){f=active.shift();scene.remove(f.mesh);}
    if(!f){f={mesh:new T.Mesh(puffGeo,window.FishAnimeFX?FishAnimeFX.material('puff'):new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false}))};created++;}
    var m=f.mesh;m.geometry=kind==='ring'?ringGeo:kind==='line'?lineGeo:kind==='slash'?slashGeo:kind==='flare'?flareGeo:puffGeo;
    var mt=m.material;
    if(mt.isShaderMaterial)FishAnimeFX.setKind(mt,kind);
    else {var map=kind==='puff'?geoTexture():null;if(mt.map!==map){mt.map=map;mt.needsUpdate=true;}}
    mt.color.set(color);mt.blending=T.NormalBlending;mt.opacity=1;
    m.position.set(0,0,0);m.quaternion.identity();m.scale.set(1,1,1);m.visible=true;m.renderOrder=kind==='flare'?1:0;
    f.kind=kind;f.t=0;f.life=life;f.size=1;f.grow=0;f.rise=0;f.alpha=1;f.spin=0;f.fadePower=2;
    scene.add(m);active.push(f);return f;
  }
  function puff(pos,color,size,life,rise) {
    var f=take('puff',color,life);f.mesh.position.copy(pos);f.size=size;f.grow=size*.9;f.rise=rise||0;f.alpha=.7;f.mesh.scale.setScalar(size);return f;
  }
  function shock(pos,color,radius,floorY) {
    var f=take('ring',color,.55);f.mesh.position.set(pos.x,(floorY||0)+.07,pos.z);f.mesh.rotation.x=-Math.PI/2;
    f.size=.15;f.grow=radius;f.alpha=.8;f.fadePower=1.36;f.mesh.scale.setScalar(.15);return f;
  }
  return {
    tracer:function(from,to,color,width){
      var dist=from.distanceTo(to);if(dist<.05)return;
      var f=take('line',color||0xffd58c,.092);
      f.mesh.position.copy(from).lerp(to,.5);p1.subVectors(to,from).normalize();f.mesh.quaternion.setFromUnitVectors(unitY,p1);
      f.mesh.scale.set(width||.012,dist,width||.012);f.alpha=.93;f.fadePower=1.36;
    },
    muzzle:function(pos,color,size){var f=take('burst',color||0xffd291,.08);f.mesh.position.copy(pos);f.size=size||.45;f.mesh.scale.setScalar(f.size);f.alpha=1;},
    trail:function(pos,color,size){puff(pos,color,size,.24,.16).alpha=.42;},
    impact:function(pos,color){if(window.FishArcadeFX)FishArcadeFX.burst('impact',pos.x,pos.y,pos.z,color);var f=take('burst',color||0xffdc8b,.18);f.mesh.position.copy(pos);f.size=.34;f.grow=.2;f.mesh.scale.setScalar(f.size);f.alpha=.95;f.spin=1.2;},
    explosion:function(pos,radius,color,floorY){
      if(window.FishArcadeFX)FishArcadeFX.burst('blast',pos.x,pos.y,pos.z,color||0xffab42);
      shock(pos,color||0xffb352,radius,floorY);
      var fire=take('burst',0xffa43d,.32);fire.mesh.position.copy(pos);fire.size=radius*.90;fire.grow=radius*.28;fire.mesh.scale.setScalar(fire.size);fire.alpha=.98;fire.fadePower=.65;
      var core=take('burst',0xffefb5,.18);core.mesh.position.copy(pos);core.size=radius*.48;core.mesh.scale.setScalar(core.size);core.alpha=1;core.fadePower=.8;core.spin=.8;
      // 极短的立体焰核保证日间仍能读清爆点，随后完全交给轻薄烟尘。
      for(var fi=0;fi<3;fi++){
        var flash=take('flare',fi===1?0xffe2a1:0xff9b38,.23+fi*.015);
        flash.mesh.position.set(pos.x+(fi-1)*radius*.13,pos.y+(fi===1?.32:0),pos.z);
        flash.size=radius*(fi===1?.16:.12);flash.grow=radius*.10;flash.rise=.6;flash.fadePower=1.2;
        flash.mesh.scale.setScalar(flash.size);
      }
      for(var i=0;i<7;i++){
        var a=i*Math.PI*2/7;p2.set(pos.x+Math.cos(a)*radius*.19,pos.y+.15+(i%3)*radius*.10,pos.z+Math.sin(a)*radius*.19);
        var f=puff(p2,i%2?0xc4b8a6:0x747a8d,radius*.42,.95+(i%3)*.16,.8+i*.1);f.alpha=.71;f.grow=radius*.5;f.spin=(i%2?.42:-.36);
      }
      // Short radial speed strokes make the force readable without opaque
      // full-screen flashes or extra lights. They share the same 112-slot pool.
      for(var si=0;si<9;si++){
        var angle=si*Math.PI*2/9,stroke=take('line',si%2?0xffd77f:0xf4f3df,.18+si*.008);
        p1.set(Math.cos(angle),.2+si%3*.22,Math.sin(angle)).normalize();
        stroke.mesh.position.copy(pos).addScaledVector(p1,radius*.55);stroke.mesh.quaternion.setFromUnitVectors(unitY,p1);
        stroke.mesh.scale.set(.022,radius*.42,.022);stroke.alpha=.9;
      }
    },
    slash:function(pos,dir,heavy){var f=take('slash',heavy?0xffd286:0xc6f9ff,.19);f.mesh.position.copy(pos);f.mesh.quaternion.setFromUnitVectors(_axis,dir);f.mesh.rotateZ(heavy?-.65:.45);f.size=heavy?.8:.5;f.grow=.4;f.spin=-2.2;f.mesh.scale.setScalar(f.size);f.alpha=.6;},
    pulse:function(pos,color,radius){shock(pos,color,radius);},
    update:function(dt,camera){
      camera.getWorldQuaternion(_q);
      for(var i=active.length-1;i>=0;i--){var f=active[i];f.t+=dt;var k=f.t/f.life;
        if(k>=1){scene.remove(f.mesh);free.push(f);active.splice(i,1);continue;}
        f.mesh.material.opacity=f.alpha*Math.pow(1-k,f.fadePower);
        if(f.kind!=='line'){var s=f.size+f.grow*(1-Math.pow(1-k,2));f.mesh.scale.setScalar(s);f.mesh.position.y+=f.rise*dt;}
        if(f.kind==='puff'||f.kind==='burst'){f.mesh.quaternion.copy(_q);if(f.spin)f.mesh.rotateZ(f.spin*f.t);}
        else if(f.spin)f.mesh.rotateZ(f.spin*dt);
      }
    },
    clear:function(){while(active.length){var f=active.pop();scene.remove(f.mesh);free.push(f);}},
    stats:function(){return {active:active.length,allocated:created,capacity:MAX};}
  };
}
window.FishCombat={relic:relic,playerWeapon:playerWeapon,rigBlade:rigBlade,bossWeapon:bossWeapon,fishGun:fishGun,fishSword:fishSword,grenade:grenade,aimWeapon:aimWeapon,muzzleDirection:muzzleDirection,projectile:projectile,flashMesh:flashMesh,effects:effects};
})();
