/* One mesh, one atlas. The fitting deltas and two weights follow the supplied dress rigs. */
(function(){
'use strict';
var T=THREE, data=window.WhiteDragonData, pending, materials, cache={};
function array(str,Type){
  var bytes=atob(str),u=new Uint8Array(bytes.length);
  for(var i=0;i<u.length;i++)u[i]=bytes.charCodeAt(i);
  return new Type(u.buffer);
}
function load(){
  if(!pending)pending=new T.TextureLoader().loadAsync('data:image/png;base64,'+data.texture).then(function(map){
    map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;map.userData.artShared=true;
    materials=[.025,.36].map(function(metal,i){
      var m=new T.MeshStandardMaterial({map:map,metalness:metal,roughness:i?.265:.71});
      m.userData.artShared=true;
      if(window.FishRenderStyle)FishRenderStyle.material(m,'character');
      return m;
    });
  }).catch(function(e){pending=null;throw e;});
  return pending;
}
function fit(id,skeleton){
  var spine=skeleton.bones.findIndex(function(b){return b.name==='Spine';});
  var chest=skeleton.bones.findIndex(function(b){return b.name==='Chest';});
  if(spine<0||chest<0||!data.fit[id])throw Error('缺少白龙弹挂骨骼或适配数据 '+id);
  var key=id+'/'+spine+'/'+chest;
  if(cache[key])return cache[key];
  var base=array(data.fit.gpt[0],Int16Array),offset=id==='gpt'?null:array(data.fit[id][0],Int16Array);
  var weights=array(data.fit[id][1],Uint16Array);
  return cache[key]=data.parts.map(function(part){
    var ref=array(part.ref,Uint16Array),n=ref.length,p=new Float32Array(n*3),j=new Uint16Array(n*4),w=new Float32Array(n*4);
    for(var i=0;i<n;i++){
      var r=ref[i];
      for(var k=0;k<3;k++){var a=3*r+k;p[3*i+k]=(base[a]+(offset?offset[a]:0))/40000;}
      j[i*4]=spine;j[i*4+1]=chest;w[i*4+1]=weights[r]/65535;w[i*4]=1-w[i*4+1];
    }
    var g=new T.BufferGeometry();g.userData.artShared=true;
    g.setIndex(new T.BufferAttribute(array(part.indices,Uint16Array),1));
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('uv',new T.BufferAttribute(array(part.uv,Uint16Array),2,true));
    g.setAttribute('skinIndex',new T.BufferAttribute(j,4));
    g.setAttribute('skinWeight',new T.BufferAttribute(w,4));
    g.computeVertexNormals();return g;
  });
}
function equip(rig,id){
  if(!rig||rig.view)return;
  if(rig.chestRig){if(id===FishEquipment.chestId)return;rig.chestRig.removeFromParent();rig.chestRig=null;}
  if(id!==FishEquipment.chestId)return;
  var ref=rig.meshes[0],root=new T.Group();root.name='WhiteDragon';
  fit(rig.characterId,ref.skeleton).forEach(function(geo,i){
    var part=new T.SkinnedMesh(geo,materials[i]);part.bind(ref.skeleton,ref.bindMatrix);
    part.frustumCulled=false;part.castShadow=part.receiveShadow=true;root.add(part);
  });
  rig.model.add(root);rig.chestRig=root;
}
window.FishChest={load:load,equip:equip};
})();
