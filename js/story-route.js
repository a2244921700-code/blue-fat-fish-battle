/* Scene adapter for the linked Blender prefabs. No fetch needed on file://. */
(function(root){
'use strict';
let pending;
function load(){
  if(root.FishNightData)return Promise.resolve();
  if(!pending)pending=new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src='assets/scenery/story-night.js';
    s.onload=()=>{s.remove();resolve();};
    s.onerror=()=>{pending=null;s.remove();reject(new Error('无法读取夜航场景包'));};
    document.head.appendChild(s);
  });
  return pending;
}
function collider([x,y,z,w,h,d]){
  return {kind:'chapter',min:new THREE.Vector3(x-w/2,y-h/2,z-d/2),max:new THREE.Vector3(x+w/2,y+h/2,z+d/2)};
}
function geometry(encoded){
  const raw=atob(encoded),n=raw.length/12,v=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer);
  const p=new Float32Array(3*n),normal=new Float32Array(3*n),color=new Float32Array(3*n),c=new THREE.Color();
  for(let i=0;i<n;i++){
    let k=i*12;
    for(let j=0;j<3;j++){p[i*3+j]=v.getInt16(k+2*j,true)/1000;normal[i*3+j]=v.getInt8(k+6+j)/127;}
    c.setRGB(v.getUint8(k+9)/255,v.getUint8(k+10)/255,v.getUint8(k+11)/255,THREE.SRGBColorSpace);
    c.multiplyScalar(1.09);c.r+=.022;c.g+=.022;c.b+=.021;c.toArray(color,i*3);
  }
  const g=new THREE.BufferGeometry();
  for(let [id,a] of [['position',p],['normal',normal],['color',color]])g.setAttribute(id,new THREE.BufferAttribute(a,3));
  return g;
}
function build(opts,zone){
  const T=THREE, V=T.Vector3, data=root.FishNightData, scene=opts.scene, home=opts.home;
  const bridge=zone==='bridge',outside=zone==='street'||bridge,house=zone==='home',bank={},group=new T.Group(),props={};
  group.name='Night / '+zone;scene.add(group);home.root.visible=house;
  const blocks=house?home.cameraSolids.slice():data.solids[zone].map(collider);
  const paper=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
  FishRenderStyle.material(paper,'world');
  const lit=new T.MeshBasicMaterial({vertexColors:true});
  function source(id){
    if(!bank[id])bank[id]=data.models[id].map(e=>e?geometry(e):null);
    return bank[id];
  }
  function prop(id,x,y,z,angle=0){
    let o=new T.Group();o.name=id;
    source(id).forEach((g,i)=>{
      if(g){let m=new T.Mesh(g,i?lit:paper);m.castShadow=m.receiveShadow=!i;o.add(m);}
    });
    o.position.set(x,y,z);o.rotation.y=angle;group.add(o);return o;
  }
  function plane(parent,mat,w,h,x,y,z,ry=0,rx=0){
    const o=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    o.position.set(x,y,z);o.rotation.set(rx,ry,0,'YXZ');parent.add(o);return o;
  }
  function paint(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  }
  function sign(parent,text,x,y,z,w,h,a=0,color='#a7fff2',face=false){
    const t=paint(face?256:1024,256,(ctx,W,H)=>{
      if(!face){
        ctx.fillStyle='#10223e';ctx.fillRect(0,0,W,H);ctx.strokeStyle=color;ctx.lineWidth=6;ctx.strokeRect(10,10,W-20,H-20);
        ctx.fillStyle=color;ctx.fillRect(28,28,14,200);ctx.fillRect(W-42,28,14,200);
      }
      ctx.fillStyle=color;ctx.font='900 '+(face?220:136)+'px Microsoft YaHei, sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,W/2,H*.53,W*.87);
    });
    return plane(parent,new T.MeshBasicMaterial({map:t,transparent:face,depthWrite:!face}),w,h,x,y,z,a);
  }
  const halo=paint(128,128,ctx=>{
    const r=ctx.createRadialGradient(64,64,0,64,64,64);
    r.addColorStop(0,'#fff');r.addColorStop(.35,'#ffffff83');r.addColorStop(1,'#ffffff00');
    ctx.fillStyle=r;ctx.fillRect(0,0,128,128);
  });
  function wash(x,z,w,d,color,opacity=.32){
    return plane(group,new T.MeshBasicMaterial({map:halo,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}),w,d,x,.031,z,0,-Math.PI/2);
  }
  function lamp(x,y,z,c,intensity,dist){
    const l=new T.PointLight(c,intensity,dist,2);l.position.set(x,y,z);group.add(l);return l;
  }
  if(house){
    const host=prop('host',2.15,0,-.45,-.95);
    sign(host,'梁',0,1.184,.361,.343,.348,0,'#33243a',true);
    blocks.push(collider([2.15,.9,-.45,.86,1.8,.75]));
    props.signal=lamp(-3.26,1.58,-3.08,0x5ceaff,2,3.5);
    wash(-3.26,-2,2.5,2,0x43d9fe);
  }else{
    const batches=new Map(),dummy=new T.Object3D();
    props.rotors=[];
    data.maps[zone].forEach(([k,...transform])=>{
      if(k==='rotor'){
        const [x,y,z]=transform;
        props.rotors.push(prop(k,x,y,z));return;
      }
      if(!batches.has(k))batches.set(k,[]);
      batches.get(k).push(transform);
    });
    batches.forEach((list,k)=>source(k).forEach((g,i)=>{
      if(!g)return;
      const mesh=new T.InstancedMesh(g,i?lit:paper,list.length);mesh.name=k;
      mesh.castShadow=mesh.receiveShadow=!i;
      list.forEach(([x,y,z,a,w,h,d],j)=>{
        dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix);
      });
      group.add(mesh);
    }));
    scene.background=new T.Color(outside?0x151a41:0x13283e);
    scene.fog=new T.FogExp2(bridge?0xffad81:outside?0x544972:0x2f4964,bridge?.0065:outside?.017:.021);
    group.add(new T.HemisphereLight(bridge?0xffeed7:outside?0xdfdeff:0xe2f4ff,0xb097a8,outside?2.08:2.35));
    let sun=props.sun=new T.DirectionalLight(bridge?0xffc080:outside?0xb8cfff:0xd3edff,2.07);
    group.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:.1,far:68});
    sun.shadow.normalBias=.037;sun.shadow.bias=-.00015;
    props.fill=lamp(0,3,0,0xb9efff,9,12);
    if(outside){
      const sky=new T.Mesh(new T.SphereGeometry(195,40,24),new T.ShaderMaterial({
        side:T.BackSide,depthWrite:false,
        vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:bridge?'varying vec3 d; void main(){vec3 v=normalize(d);float r=distance(v,normalize(vec3(.32,.15,-1.)));vec3 c=mix(vec3(1.,.44,.198),vec3(.025,.08,.29),smoothstep(-.1,.49,v.y));c+=vec3(.84,.4,.1)*exp(-6.*r)+vec3(1.,.96,.75)*(1.-smoothstep(.068,.072,r));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}':'varying vec3 d; void main(){vec3 v=normalize(d);float r=distance(v,normalize(vec3(-.135,.33,-1.)));vec3 c=mix(vec3(.148,.093,.235),vec3(.004,.009,.049),smoothstep(-.05,.55,v.y)); c+=vec3(.18,.35,.67)*exp(-12.*r)+vec3(.86,.99,1.)*(1.-smoothstep(.055,.057,r)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'
      }));group.add(sky);props.sky=sky;
      if(bridge){
        sign(group,'白塔试验站　 ↑',0,8.9,-47,11,2.55,0,'#ffdda4');
        for(let z of [51,2,-47])wash(0,z,20,9,0xffcd85,.19);
      }else{
      const names=['蓝湾便利店','鲸 港 夜 市','雨 巷 旅 社','零 点 电 台','深 蓝 工 坊'];
      [-1,1].forEach(s=>{
        for(let i=0;i<12;i++){
          let z=80-i*10;
          sign(group,names[(i+(s+1))%5],s*11.688,2.194,z,5.17,1.055,-s*Math.PI/2,i%2?'#ffbe8b':'#95f4ff');
          wash(6.17*s,z,3.98,11,i%2?0x678eff:0xff5577,.22);
          if(i%2===0)wash(5.8*s,z,8,9,0xffcb81,.43);
        }
        for(let z of [-41,-51,-61])wash(s*8.6,z,8,10,0xffc987,.44);
      });
      const signs=['七号厂   ↑  01','冷链港   ↑  02','慢 行   ↓  停 车'];
      [57,14,-20].forEach((z,i)=>sign(group,signs[i],0,6.475,z+.487,8.34,1.954));
      sign(group,'07    潮 汐 冷 链',0,7,-63,7.6,1.76);
      lamp(0,4,-60,0xffac68,36,12);
      }
      props.car=prop('coupe',-3,0,71);
      props.lights=[-1,1].map(s=>wash(s,71,2.3,8,0xffe1a0,.58));
      props.carBox=collider([-3,.72,71,2.13,1.44,4.32]);blocks.push(props.carBox);
    }else{
      props.factory=FishWorksView.build({zone,props,group,scene,prop,sign,wash,lamp,blocks,collider,plane,paint});
    }
  }
  opts.obstacles.splice(0,opts.obstacles.length,...blocks);
  function update(t,dt,p,open,rescued){
    if(house){home.updateSteam(t);props.signal.intensity=open?0:2+Math.sin(t*4);return;}
    props.sun.target.position.copy(p);props.sun.position.set(p.x-8,p.y+18,p.z+8);
    props.fill.position.set(p.x,2.85,p.z+1);
    if(outside){
      props.sky.position.copy(p);
      props.lights.forEach((o,i)=>o.position.set(props.car.position.x+(i?1:-1)*.65,.026,props.car.position.z-4.2));
    }else{
      props.factory.update(t,dt,p,open);
      props.rotors.forEach((o,i)=>{o.rotation.z+=dt*(open.quiet?.12:1.06)*(i%2?-1:1);});
    }
  }
  return {group,prop,props,wash,update,dispose(){
    FishArt.disposeTree(group);halo.dispose();paper.dispose();lit.dispose();
    home.root.visible=true;scene.background=new T.Color(0x21384c);scene.fog=null;
    opts.obstacles.splice(0,opts.obstacles.length,...home.cameraSolids);
  }};
}
root.FishNight={build,load};
})(window);
