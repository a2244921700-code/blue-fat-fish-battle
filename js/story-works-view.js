/* Navigation and moving set pieces for the three Blender factory maps. */
(function(root){
'use strict';
// Conservative 1 m lattice. Visibility checks use the actual padded boxes, so
// narrow barriers still block diagonal cuts and the first/last partial step.
function navigation(blocks){
  const W=81,N=W*105,occupied=new Uint8Array(N),prev=new Int16Array(N),q=new Int16Array(N);
  const X=i=>i%W-40,Z=i=>Math.floor(i/W)-52;
  let walls,dirty=true;
  function rebuild(){
    dirty=false;occupied.fill(0);
    walls=blocks.filter(o=>o.kind!=='story-actor'&&o.min.y<1.72&&o.max.y>.21&&(o.max.x-o.min.x<79||o.max.y>1))
      .map(b=>[b.min.x-.54,b.max.x+.54,b.min.z-.54,b.max.z+.54]);
    for(let [l,r,a,b] of walls)
      for(let x=Math.max(-40,Math.ceil(l));x<=Math.min(40,r);x++)
        for(let z=Math.max(-52,Math.ceil(a));z<=Math.min(52,b);z++)occupied[x+40+(z+52)*W]=1;
  }
  function clear(x,z,u,v){
    if(dirty)rebuild();
    for(const [l,r,a,b] of walls){
      if((x<l&&u<l)||(x>r&&u>r)||(z<a&&v<a)||(z>b&&v>b))continue;
      const dx=u-x||1e-8,dz=v-z||1e-8;
      if(Math.max(0,(dx>0?l-x:r-x)/dx,(dz>0?a-z:b-z)/dz)<=Math.min(1,(dx>0?r-x:l-x)/dx,(dz>0?b-z:a-z)/dz))return false;
    }
    return true;
  }
  function path(from,to){
    if(dirty)rebuild();
    let x=from.x,z=from.z,first=-1,best=Infinity;
    if(clear(x,z,to.x,to.z))return [new THREE.Vector3(to.x,0,to.z)];
    for(let i=0;i<N;i++)if(!occupied[i]){
      const d=(X(i)-x)**2+(Z(i)-z)**2;
      if(d<best){first=i;best=d;}
    }
    if(first<0)return [];
    let n=0,end=first,len=1;prev.fill(-1);q[0]=first;prev[first]=first;best=Infinity;
    while(n<len){
      let i=q[n++],d=(X(i)-to.x)**2+(Z(i)-to.z)**2;
      if(d<best){end=i;best=d;if(d<.05)break;}
      for(let k of [i+1,i-1,i+W,i-W])if(k>=0&&k<N&&!occupied[k]&&prev[k]<0&&Math.abs(X(i)-X(k))<2){
        q[len++]=k;prev[k]=i;
      }
    }
    let list=[],out=[];
    for(let i=end;;i=prev[i]){list.push(i);if(i===first)break;}
    for(let i=list.length-1;i>=0;){
      let k=0;
      while(k<i&&!clear(x,z,X(list[k]),Z(list[k])))k++;
      x=X(list[k]);z=Z(list[k]);out.push(new THREE.Vector3(x,0,z));i=k-1;
    }
    if(best>.001&&best<3&&clear(x,z,to.x,to.z))out.push(new THREE.Vector3(to.x,0,to.z));
    return out;
  }
  return {path,clear,invalidate(){dirty=true;}};
}
function build({zone,props,group,scene,prop,sign,wash,lamp,blocks,collider,plane,paint}){
  const T=THREE,nav=navigation(blocks),gates=[],ticks=[];
  const label=(s,x,y,z,w=5,c='#ffda90',a=0)=>sign(group,s,x,y,z,w,w*.223,a,c);
  const light=(x,z,c=0x62fadd,s=8,h=0)=>{let a=wash(x,z,s,s,c,.46);a.position.y+=h;return a;};
  const terminal=(text,x,z,y=0,c='#90ffec')=>{label(text,x,y+2.24,z,2.84,c);light(x,z,0x50ede1,5,y);};
  function gate(x,z,key,freight=false){
    const box=collider([x,freight?1.61:2.7,z,8,freight?3.22:5.4,freight?3.22:.72]);
    const model=prop(freight?'freight':'shutter',x,0,z);
    blocks.push(box);gates.push({x,z,key,box,model,freight});
    if(freight){
      const hook=prop('spreader',x,4,z);
      ticks.push(()=>hook.position.y=4+model.position.y*.57);
    }
  }
  // A recurring hand-marked shipping seal, printed as a prop, never a HUD icon.
  function paper(x,y,z,size,variant,tilt=0){
    const tex=paint(512,320,(ctx,w,h)=>{
      ctx.fillStyle='#f6e3b6';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#e9bf9e';ctx.lineWidth=2;
      for(let y=23;y<h;y+=29){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y+1);ctx.stroke();}
      ctx.save();ctx.translate(24,10);ctx.lineJoin='round';ctx.lineCap='round';
      ctx.strokeStyle='#2765a2';ctx.lineWidth=12;
      ctx.beginPath();ctx.moveTo(323,172);
      ctx.bezierCurveTo(280,167,290,66,177,70);ctx.bezierCurveTo(35,69,27,240,179,237);
      ctx.quadraticCurveTo(301,242,352,178);ctx.lineTo(397,168);ctx.lineTo(353,143);ctx.lineTo(323,172);ctx.stroke();
      if(variant===2){ctx.beginPath();ctx.moveTo(354,147);ctx.lineTo(369,103);ctx.lineTo(325,119);ctx.lineTo(325,168);ctx.stroke();}
      ctx.strokeStyle='#a35442';ctx.lineWidth=8;ctx.beginPath();ctx.arc(120,171,33,.44,1.95);ctx.stroke();
      ctx.beginPath();ctx.arc(132,149,6,0,Math.PI*2);ctx.fillStyle='#163763';ctx.fill();
      ctx.strokeStyle='#4480ad';ctx.beginPath();ctx.moveTo(181,53);ctx.quadraticCurveTo(163,8,131,27);ctx.moveTo(185,52);ctx.quadraticCurveTo(204,3,227,29);ctx.stroke();
      ctx.fillStyle='#ac5940';ctx.font='bold 30px monospace';ctx.fillText(variant===0?'07 / 23:18':variant===1?'C-02   381':'C-02   382',270,278);
      ctx.restore();ctx.fillStyle='#d69c58';ctx.fillRect(170,0,158,18);
    });
    const o=plane(group,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),size,size*.625,x,y,z);
    o.rotation.z=tilt;return o;
  }
  function alarm(x,z){
    const o=light(x,z,0xff9864,3.25);
    ticks.push(t=>o.material.opacity=.43+.28*Math.sin(3*t));
  }
  if(zone==='port'){
    paper(23,1.49,26.79,2.62,0,.08);
    paper(-23,1.32,26.81,2.29,1,-.125);
    paper(-30,1.32,-7.55,.96,1,.025);
    alarm(-31,37.65);
    scene.fog=new T.FogExp2(0x72516a,.017);props.sun.color.setHex(0xffd4aa);
    for(let [x,s] of [[-23,'04　膳食'],[0,'09　返空'],[23,'07　冷链']]){
      label(s,x,3.86,26.75,6.6);light(x,30,0xffb147,13);
    }
    label('七号厂    /    夜班签收',0,6.21,26.83,7.96);
    terminal('交班钟',-31,37);terminal('食堂  ·  内线',-30,-8);terminal('应急母线',0,-9);
    terminal('备用电芯',33,-10);terminal('吊运控制',27,-32);
    for(let x of [-23,23]){
      gate(x,17,'shipment');gate(x,-15,'grid');
      label(x<0?'夜班食堂':'变电所',x,6.87,17.68,7);
      label('北库    03',x,6.87,-14.32,7);
      for(let z of [15,-16,-33])light(x,z,0xffac60,16);
    }
    label('生 物 样 本 通 道',-11,5.9,-40.51,9);
    gate(0,-41,'lift',true);
    lamp(-29,3.8,5,0xff8c44,65,15);lamp(0,3,-7,0x41dce7,50,13);lamp(0,4,-35,0xff8149,75,17);
  }else if(zone==='vault'){
    scene.fog=new T.FogExp2(0x4a427f,.017);props.sun.color.setHex(0xe4d7ff);
    for(let [x,s] of [[-25,'A   回声公寓'],[0,'记忆保育所'],[25,'B   冷凝花园']]){
      label(s,x,6.98,16.67,8,x<0?'#ffc286':'#b7fff5');gate(x,16,'index');
    }
    const scrap=paper(-32,1.75,-37.19,1.5,2,.072);
    ticks.push((t,f)=>scrap.visible=!f.letter);
    for(let j=0;j<6;j++)paper(-29+j*2,1.55+.18*Math.cos(j*8),-16.2,1.67,1,Math.sin(j*5)*.15);
    paper(-23,1.326,-12.551,.95,1,-.032);
    alarm(-32,-36.86);
    terminal('访客索引',0,23);light(0,30,0x6c6fff,22);
    for(let [s,x,z] of [['饭桌',-14,11],['门铃',-35,1],['窗台',-23,-13],['根',15,1],['叶',35,-7],['花',21,-13]]){
      terminal(s,x,z,0,x<0?'#ffd691':'#86fdf5');
      light(x,z,x<0?0xff843d:0x38ceff,14);
    }
    for(let x of [-23,23])terminal(x<0?'副席':'主席',x,-44);
    gate(0,-19,'lab');gate(0,-47,'paired');
    label('静养室   /   02',0,6.88,-18.36,8,'#a4faff');
    label('排 潮 泵 站',0,6.81,-46.55,8);
    label('C  -  02',0,4.68,-35,3.4,'#ffbca3');
    props.glass=new T.Mesh(new T.CylinderGeometry(1.57,1.57,3.06,48,1,true),new T.MeshBasicMaterial({color:0x9aeaff,transparent:true,opacity:.105,depthWrite:false,side:T.DoubleSide}));
    group.add(props.glass);props.glass.position.set(0,1.96,-35);
    lamp(0,2.7,-32.78,0xffd7b1,17,7);lamp(-24,4,0,0xff8141,154,24);lamp(24,4,1,0x4effde,158,23);
    light(0,-35,0x00caff,14);
    props.bubbles=new T.InstancedMesh(new T.IcosahedronGeometry(.034,1),new T.MeshBasicMaterial({color:0xcffaff}),47);
    props.bubbles.frustumCulled=false;group.add(props.bubbles);
    let m=new T.Matrix4();
    ticks.push((t,f)=>{
      props.glass.visible=props.bubbles.visible=!f.freed;
      if(f.freed)return;
      for(let j=0;j<47;j++)props.bubbles.setMatrixAt(j,m.makeTranslation(Math.sin(9*j)*1.29,.49+(j*.83+t*(.31+j%4*.083))%2.94,-35+Math.cos(9*j)*1.29));
      props.bubbles.instanceMatrix.needsUpdate=true;
    });
    // An ink-coloured line scans the beds. The light band is the actual hit plane.
    const beam=plane(group,new T.MeshBasicMaterial({color:0xff657d,side:T.DoubleSide,transparent:true,opacity:.8}),28,.085,24,1.3,0);
    const band=wash(24,0,48,4,0xe53767,.7);
    ticks.push((t,f)=>{beam.visible=band.visible=f.index&&f.flow!==3;beam.position.z=band.position.z=f.scanZ;});
  }else{
    scene.fog=new T.FogExp2(0x626083,.015);props.sun.color.setHex(0xffbb98);
    const sky=new T.Mesh(new T.SphereGeometry(165,44,21),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec3 d;void main(){vec3 v=normalize(d);float r=distance(v,normalize(vec3(-.38,.31,-1.)));vec3 c=mix(vec3(.99,.4,.2),vec3(.016,.023,.146),smoothstep(.04,.58,v.y));c+=vec3(.83,.4,.25)*exp(-7.*r)+vec3(.98,.74,.52)*(1.-smoothstep(.047,.052,r));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'
    }));group.add(sky);
    for(let [x,z,s] of [[-25,31,'副席  ·  通风'],[29,31,'主席  ·  引潮'],[-26,1,'子代理接入'],[26,1,'电机组'],[-29,-33,'末班车']])terminal(s,x,z,z===31?.826:0);
    for(let [x,z,s] of [[0,7,'潮头'],[-12,-12,'西堤'],[12,-12,'东堤']])terminal(s,x,z);
    gate(-23,18,'vent');gate(23,18,'vent');gate(-23,-18,'quiet');gate(23,-18,'quiet');
    label('副席通道',-23,6.81,18.67,7);label('点名大厅',23,6.81,18.67,7);for(let x of [-23,23])label('职工停车场',x,6.81,-17.34,8);
    lamp(0,4,-6,0xff7063,103,17);lamp(29,4,31,0x6ad7ff,67,18);lamp(0,4,-43,0xffbd7a,57,16);
    alarm(-29,-32.1);
    const punch=prop('punch',0,8,2);
    const slips=[16,-16].map((x,i)=>{
      const marker=new T.Mesh(new T.RingGeometry(1.87,2.09,40),new T.MeshBasicMaterial({side:T.DoubleSide,color:0xff8f25,transparent:true,opacity:.92}));
      marker.position.set(x,.104,2);marker.rotation.x=-Math.PI/2;group.add(marker);
      const ink=paint(384,384,(ctx,w,h)=>{
        ctx.strokeStyle=ctx.fillStyle='#aa3830';ctx.lineWidth=12;
        ctx.beginPath();ctx.arc(192,192,181,0,Math.PI*2);ctx.stroke();
        ctx.font='bold 98px Microsoft YaHei';ctx.textAlign='center';ctx.fillText('准 出',192,210);
        ctx.font='bold 35px monospace';ctx.fillText('07  # '+(i?'C-02':'001'),192,279);
      });
      const seal=plane(group,new T.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false}),3.24,3.24,x,.098,2,0,-Math.PI/2);
      seal.rotation.z=i?.22:-.211;
      return {marker,seal};
    });
    ticks.push((t,f)=>{
      punch.visible=f.strike>=0;
      if(punch.visible){
        punch.position.x=f.strike?-16:16;
        const r=f.fall;
        punch.position.y=r>0?Math.max(0,Math.min(1,r*2.9))**2*6.68:Math.max(0,-r-.25)*10;
      }
      slips.forEach(({marker,seal},i)=>{
        const active=f.strike===i;
        seal.visible=!!(f.stamps&(1<<i));
        marker.visible=f.vent&&!seal.visible;
        marker.material.color.setHex(active?0xff2945:0xffb24c);
        marker.scale.setScalar(active?1.08+.15*Math.sin(19*t):1+.04*Math.cos(4*t));
      });
    });
    const boss=prop('clerk',0,5.42,-7);
    const ring=new T.Mesh(new T.RingGeometry(.965,1,128),new T.MeshBasicMaterial({color:0xff674f,side:T.DoubleSide,transparent:true,opacity:.88}));
    ring.rotation.x=-Math.PI/2;ring.position.set(0,.091,-7);group.add(ring);
    const beacon=light(0,-7,0xff364a,17);
    const vents=[14,21,28].map(x=>{
      const steam=new T.Mesh(new T.CylinderGeometry(1.67,1.11,3,14),new T.MeshBasicMaterial({color:0xc9f8ff,transparent:true,opacity:.52,depthWrite:false}));
      steam.position.set(x,2.3,35);group.add(steam);return [steam,light(x,35,0xff6127,7,.826)];
    });
    ticks.push((t,f,p)=>{
      sky.position.copy(p);boss.position.y=f.quiet?3.6:5.47+.41*Math.sin(2.3*t);
      boss.rotation.y=Math.atan2(f.strike>=0?(f.strike?-16:16):p.x,f.strike>=0?9:p.z+7);boss.rotation.x=f.quiet?.67:.04*Math.sin(t*4);
      ring.visible=f.radius>0;ring.scale.setScalar(f.radius||.01);
      beacon.material.opacity=f.quiet?.05:f.warning?.72+.24*Math.cos(22*t):.28;
      vents.forEach(([m,h],i)=>{let s=f.steam[i];m.visible=s===2;h.visible=!!s;h.material.opacity=.7+.21*Math.cos(t*17);});
    });
  }
  return {nav,update(t,dt,p,f){
    for(let g of gates)if(f[g.key]&&g.model.position.y<5.6){
      let y=g.model.position.y=Math.min(5.6,g.model.position.y+dt*5.1);
      g.box.min.y=y;g.box.max.y=y+(g.freight?3.22:5.4);nav.invalidate();
    }
    for(let tick of ticks)tick(t,f,p);
  }};
}
root.FishWorksView={build};
})(window);
