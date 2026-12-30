/* 沙海与月光 | Blender 4.5 原创模型。离线脚本仅运送二进制数据，关卡继续负责碰撞和玩法。 */
(function(root){
'use strict';
var T=root.THREE,assets=new Map(),models=new Map(),pending=new Map(),atlas;
function accept(key,payload){
  var job=pending.get(key);
  if(job)job(payload);
}
function read(key){
  return new Promise(function(resolve,reject){
    var script=document.createElement('script'),data=null;
    pending.set(key,function(s){data=s;});
    script.src='assets/scenery/'+key+'.js';
    script.onload=script.onerror=function(){
      pending.delete(key);script.remove();
      if(data)resolve(data);else reject(new Error('未找到场景包 '+key));
    };
    document.head.appendChild(script);
  });
}
async function texture(){
  var data=await read('atlas');
  var map=await new T.TextureLoader().loadAsync('data:image/png;base64,'+data);
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.artShared=true;
  return map;
}
async function decode(key){
  var bytes=Uint8Array.from(atob(await read(key)),function(c){return c.charCodeAt(0);});
  var stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  var data=await new Response(stream).arrayBuffer();
  return new Promise(function(resolve,reject){
    new FishGLTF.GLTFLoader().parse(data,'',resolve,reject);
  });
}
async function prepare(key){
  if(!atlas)atlas=texture().catch(function(err){atlas=null;throw err;});
  var all=await Promise.all([atlas,decode(key)]),items=[];
  all[1].scene.traverse(function(m){
    if(!m.isMesh)return;
    m.geometry.userData.artShared=true;
    var mat=m.material;
    if(!mat.userData.artShared){
      mat.map=all[0];mat.userData.artShared=true;mat.needsUpdate=true;
      if(root.FishRenderStyle)FishRenderStyle.material(mat,'world');
    }
    items.push(m);
  });
  var required=key==='home'
    ? 'TideBed CoveSofa LinenDrapes HarbourDoor CloudPlant BentChair TeaTable FamilyTable DeepRug DawnRug TideLamp TideMobile SailCabinet ShelfVoyage SupperClock BreakfastTray CanalNight Landscape'
    : 'BrassLantern CopperDome WatchSpire GateCrown RoyalArchivolt AmberPennant AzurePennant SunSail CaravanLights ArchedDoor OrchardBay StarWindow WaterAmphora CargoChest TeaStall SpicePyramid LotusFountain OutpostArch Lighthouse DatePalm Skyline DawnEmblem DuskEmblem SunTile TunnelRib WallGarden LotusPad SpiceLoft KioskIndigo KioskSaffron Basin Screen';
  var names=new Set(items.map(function(m){return m.name;}));
  required.split(' ').forEach(function(name){
    if(!names.has(name))throw new Error('场景包缺少模型 '+name);
  });
  items.forEach(function(m){models.set(m.name,m);});
  return true;
}
function load(mode){
  var key=mode==='story'?'home':'caravan';
  if(!assets.has(key))assets.set(key,prepare(key).catch(function(e){
    assets.delete(key);console.warn('场景模型载入失败，使用内置简化场景',e);return false;
  }));
  return assets.get(key);
}
function has(name){return models.has(name);}
function tag(o,name){
  o.name='Blender/'+name;o.userData.blenderModel=name;
  o.castShadow=name!=='CanalNight'&&name!=='Skyline'&&name!=='SunTile'&&!name.endsWith('Rug');o.receiveShadow=name!=='Skyline'&&name!=='CanalNight';
  return o;
}
function setup(o,x,y,z,turn,sx,sy,sz){
  o.position.set(x,y,z);o.rotation.y=turn||0;
  o.scale.set(sx||1,sy||sx||1,sz||sx||1);o.updateMatrix();
}
function place(parent,name,x,y,z,turn,sx,sy,sz){
  var src=models.get(name),m=tag(new T.Mesh(src.geometry,src.material),name);
  setup(m,x,y,z,turn,sx,sy,sz);parent.add(m);return m;
}
// 保留原箱子的对象身份和中心，移动掩体、碰撞、清理代码仍能使用同一个对象。
function replaceBox(mesh,name){
  var src=models.get(name),g=mesh.geometry,p=g.parameters;
  mesh.scale.set(p.width,p.height,p.depth);
  mesh.geometry=src.geometry;mesh.material=src.material;
  if(!g.userData.artShared)g.dispose();
  tag(mesh,name);
}
// 同一街区的同款物件合批，其他街区可按视锥独立裁掉。实例不接管射线或导航。
function batch(parent,cell,walls){
  var buckets=new Map(),obj=new T.Object3D();
  function add(name,x,y,z,turn,sx,sy,sz){
    var key=name;
    if(cell&&/^(OrchardBay|StarWindow|ArchedDoor|BrassLantern|CargoChest|DatePalm)$/.test(name))
      key+='@'+Math.floor(x/cell)+','+Math.floor(z/cell);
    if(!buckets.has(key))buckets.set(key,{name:name,list:[]});
    setup(obj,x,y,z,turn,sx,sy,sz);buckets.get(key).list.push(obj.matrix.clone());
  }
  function flush(){
    var parts=0;
    buckets.forEach(function(entry){
      var src=models.get(entry.name),list=entry.list;
      var m=tag(new T.InstancedMesh(src.geometry,src.material,list.length),entry.name);
      list.forEach(function(a,i){m.setMatrixAt(i,a);});m.computeBoundingSphere();parent.add(m);
      if(walls&&/^(CargoChest|DatePalm|OutpostArch|TeaStall|LotusFountain|WaterAmphora|SpicePyramid|Lighthouse|KioskIndigo|KioskSaffron|Screen|Basin)$/.test(entry.name))walls.push(m);
      m.userData.modelParts=list.length*(src.userData.pieces||1);
      m.userData.triangles=list.length*src.geometry.index.count/3;
      parts+=m.userData.modelParts;
    });
    buckets.clear();return parts;
  }
  return {add:add,flush:flush};
}
function skyline(kit,radius){
  for(var i=0;i<19;i++){
    var a=i*Math.PI*2/19,r=radius*(1+(i%3)*.037);
    kit.add('Skyline',Math.sin(a)*r,-1,Math.cos(a)*r,a+Math.PI,r*.38,r*(.175+(i*13%9)*.019),r*.18);
  }
}
// 在各个场景的零层地面上画一张静态的软接触阴影，避免为家具、柱脚和墙角各自增加绘制调用。
function contacts(parent,obstacles,size,height){
  var canvas=document.createElement('canvas'),res=1024,k=res/size;
  canvas.width=canvas.height=res;
  var ctx=canvas.getContext('2d'),scale=size>40?.34:.12;
  ctx.fillStyle='#361c25';ctx.shadowColor='rgba(43,20,28,.84)';ctx.shadowBlur=scale*k;
  ctx.translate(res/2,res/2);
  obstacles.forEach(function(o){
    if(!o.min||o.min.y>.16||o.max.y<.15||o.kind==='story-door')return;
    var w=o.max.x-o.min.x,d=o.max.z-o.min.z;
    if(w*d>size*size*.19)return;
    ctx.fillRect(o.min.x*k,o.min.z*k,w*k,d*k);
  });
  var t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  var m=new T.MeshBasicMaterial({color:0x885351,map:t,transparent:true,opacity:.45,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  var sheet=new T.Mesh(new T.PlaneGeometry(size,size),m);
  sheet.name='地表/接触阴影';sheet.rotation.x=-Math.PI/2;sheet.position.y=height;sheet.renderOrder=-2;parent.add(sheet);
}
// 局部暖光只贴在背墙、地面上，不额外分配动态灯光和阴影贴图。
function glows(parent,panels){
  var c=document.createElement('canvas');c.width=c.height=128;
  var g=c.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'rgba(255,217,137,.87)');
  grad.addColorStop(.31,'rgba(255,166,74,.43)');
  grad.addColorStop(1,'rgba(255,167,92,0)');
  g.fillStyle=grad;g.fillRect(0,0,128,128);
  var tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  var mat=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending});
  var o=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,panels.length),dummy=new T.Object3D();
  panels.forEach(function(p,i){
    dummy.position.set(p[0],p[1],p[2]);dummy.scale.set(p[3],p[4],1);
    dummy.rotation.set(p[5]||0,p[6]||0,0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);
  });
  o.name='灯笼/墙面暖光';o.computeBoundingSphere();parent.add(o);
}
root.FishScenery={load:load,accept:accept,has:has,place:place,replaceBox:replaceBox,batch:batch,skyline:skyline,contacts:contacts,glows:glows};
})(window);
