/* Sandwatch | fixed objective props, markers and map layers. */
(function(){
'use strict';
const colors={red:'#ff6255',blue:'#47bcff',neutral:'#fff4c9'};
const $=s=>document.querySelector(s),ink='#101c32';
function banner(color){
  const surface=document.createElement('canvas');surface.width=384;surface.height=224;
  const c=surface.getContext('2d');
  c.fillStyle=color;c.fillRect(0,0,384,224);
  c.fillStyle=ink;c.fillRect(0,0,22,224);c.fillRect(0,10,384,6);c.fillRect(0,208,384,6);
  c.save();c.translate(193,112);c.rotate(Math.PI/4);c.fillRect(-64,-64,128,128);
  c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(-71,-71,142,142);c.restore();
  c.fillStyle=color;
  c.beginPath();c.moveTo(133,106);c.quadraticCurveTo(165,79,200,107);c.quadraticCurveTo(222,125,228,100);
  c.quadraticCurveTo(205,89,218,78);c.lineTo(233,88);c.lineTo(250,84);c.quadraticCurveTo(250,99,236,103);
  c.bezierCurveTo(232,158,147,162,133,106);c.fill();
  c.fillStyle=ink;c.beginPath();c.arc(156,111,4,0,7);c.fill();
  for(const x of [68,310]){c.fillRect(x-4,85,8,54);c.fillRect(x-19,108,38,8);}
  const tex=new THREE.CanvasTexture(surface);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function create(scene,match,team){
  const body=document.body,root=new THREE.Group(),vec=new THREE.Vector3();
  scene.add(root);root.name='Sandwatch • Objectives';
  const host=document.createElement('div');
  host.id='flag-layer';host.innerHTML='<div class="flag-board"></div><div class="capture-card" hidden><strong></strong><span></span><i></i></div>';
  body.appendChild(host);body.classList.add('flag-mode');
  const board=host.firstChild,detail=host.lastChild,resp=$('#pvp-respawn small');
  const captions=[...document.querySelectorAll('.ps-caption')],mapTitle=$('#field-map header small');
  const tip=$('.sb-tip'),oldTip=tip.textContent;
  tip.textContent='⚑ 参与占领　·　击杀 / 阵亡　·　全场累计';
  mapTitle.textContent='夺旗战  /  A 南市   B 天桥   C 月池';
  const cloth={},gold=new THREE.MeshStandardMaterial({color:0xffcc66,roughness:.44}),steel=new THREE.MeshStandardMaterial({color:0x263451});
  for(const key in colors)cloth[key]=banner(colors[key]);
  function put(parent,geometry,material,y){
    const node=new THREE.Mesh(geometry,material);node.position.y=y;parent.add(node);return node;
  }
  const flags=match.flags.map((f,i)=>{
    const group=new THREE.Group();root.add(group);group.position.set(f.x,f.y,f.z);group.rotation.y=-.4+i*.55;
    put(group,new THREE.CylinderGeometry(.05,.076,4.3,10),steel,2.15);
    put(group,new THREE.OctahedronGeometry(.158),gold,4.36).scale.y=1.48;
    for(const y of [.15,.44,2.95,4.14])put(group,new THREE.CylinderGeometry(.092,.092,.095,10),gold,y);
    const trim=new THREE.MeshBasicMaterial({color:colors.neutral,transparent:true,opacity:.84,depthWrite:false,side:THREE.DoubleSide});
    const circle=put(group,new THREE.RingGeometry(f.r-.106,f.r,80),trim,.065);circle.rotation.x=-Math.PI/2;
    const ring=put(group,new THREE.RingGeometry(.33,.42,28),trim,.055);ring.rotation.x=-Math.PI/2;
    const fabric=new THREE.MeshBasicMaterial({map:cloth.neutral,side:THREE.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
    const plane=put(group,new THREE.PlaneGeometry(1.92,1.12,16,2),fabric,3.54);plane.position.x=.97;
    const badge=document.createElement('div');badge.className='flag-badge';
    badge.innerHTML='<b>'+f.id+'</b><span>'+f.name+'</span><i></i>';board.appendChild(badge);
    const pin=document.createElement('div');pin.className='flag-pin';pin.innerHTML='<b>'+f.id+'</b><span></span>';host.appendChild(pin);
    return {f,trim,plane,fabric,badge,pin,previous:null};
  });
  function pulse(event){
    const v=flags.find(a=>a.f.id===event.id);
    v.badge.classList.remove('claimed');void v.badge.offsetWidth;v.badge.classList.add('claimed');
    if(window.FishArcadeFX)FishArcadeFX.burst('flag',v.f.x,v.f.y+1,v.f.z,colors[event.team]);
  }
  function clothOpacity(plane,camera,f){
    // Fade the cloth only when it actually crosses the camera at close range.
    const d=Math.hypot(camera.position.x-f.x,camera.position.z-f.z);
    plane.material.opacity=.23+.77*Math.min(1,Math.max(0,(d-1.25)/3.2));
  }
  function render(camera){
    camera.updateMatrixWorld();
    const w=innerWidth,h=innerHeight;
    const occupied=flags;
    for(let i=0;i<flags.length;i++){
      const {f,pin,plane}=flags[i],p=plane.geometry.attributes.position;
      for(let k=0;k<17;k++){
        const s=k/16,wind=Math.sin(match.clock*5-s*6+i)*s;
        for(let j=0;j<3;j++){
          p.setZ(j*17+k,wind*.24);p.setY(j*17+k,(1-j)*.56+wind*.094-s*.062);
        }
      }
      p.needsUpdate=true;plane.position.y=2.75+Math.abs(f.value)*.79;
      clothOpacity(plane,camera,f);
      if(pin.hidden){occupied[i].x=-100;occupied[i].y=-100;continue;}
      vec.set(f.x,f.y+4.9,f.z);
      const meters=Math.round(vec.distanceTo(camera.position));
      vec.project(camera);
      const behind=vec.z>1||vec.z< -1;
      let x=behind?(vec.x>0?-1:1):vec.x,y=behind?-.18+i*.16:vec.y;
      if(Math.abs(x)<.15&&Math.abs(y)<.17)y=.19;
      let px=Math.max(40,Math.min(w-40,(x+1)*w*.5)),py=Math.max(Math.abs(x)*w<310?218:170,Math.min(h-112,(1-y)*h*.5));
      for(let j=0;j<i;j++){
        const last=occupied[j];
        if(Math.abs(px-last.x)<44&&Math.abs(py-last.y)<49)py+=py+52<h-96?52:-52;
      }
      occupied[i].x=px;occupied[i].y=py;
      pin.style.transform='translate3d('+Math.round(px)+'px,'+Math.round(py)+'px,0)';
      pin.style.setProperty('--pin-alpha',behind?'.49':Math.abs(x)<.18?'.69':'.96');
      if(pin.meters!==meters){pin.lastChild.textContent=meters+' m';pin.meters=meters;}
    }
  }
  function hud(pvp,a){
    const live=pvp.roundState==='live';
    for(const [i,side] of ['red','blue'].entries()){
      const rate=live?match.owned(side):0,caption=captions[i],text='+'+rate+' 分/秒';
      if(caption.textContent!==text)caption.textContent=text;
      caption.classList.toggle('earning',rate>0);
    }
    if(pvp.roundState==='over')$('#pvp-status').textContent='本局结束 · '+(pvp.myRounds>=pvp.winRounds||pvp.botRounds>=pvp.winRounds?'比赛结算':'准备下一局');
    else if(match.overtime)$('#pvp-status').textContent='加时 · 率先领先的一方赢下本局';
    else if(pvp.protection<=0||!a.alive||!live)$('#pvp-status').textContent='目标 '+match.target+' 分　·　七局四胜';
    board.classList.toggle('overtime',match.overtime&&live);
    detail.hidden=true;
    for(const v of flags){
      const {f,trim,fabric,badge,pin}=v,key=f.owner||'neutral',pct=Math.round(Math.abs(f.value)*100)+'%';
      if(v.previous!==key){
        v.previous=key;trim.color.set(colors[key]);fabric.map=cloth[key];
        pin.style.setProperty('--flag',colors[key]);badge.style.setProperty('--flag',colors[key]);
      }
      const fill=colors[f.value<0?'red':'blue'];
      badge.lastChild.style.width=pct;badge.lastChild.style.background=fill;
      badge.classList.toggle('hot',f.contested||!!(f.owner&&f[FishConquest.other(f.owner)]));
      // The capture card replaces this point's pin while standing in its zone.
      pin.hidden=FishConquest.inside(f,a)&&pvp.roundState==='live';
      if(pin.hidden){
        detail.hidden=false;detail.style.setProperty('--flag',fill);
        detail.firstChild.textContent=f.id+'  '+f.name+'  /  '+(f.contested?'争夺中':f.owner===team?'我方控制':f.owner?'解除控制':'占领中');
        detail.children[1].textContent=f[team]+' 对 '+f[FishConquest.other(team)]+'    '+pct;
        detail.lastChild.style.width=pct;
      }
    }
    if(!a.alive&&!pvp.spawnBlocked){
      const target=match.flags.find(f=>f.id===match.preference);
      if(target&&!match.secure(team,target))match.preference='auto';
      const choices=['基地',...match.flags.map(f=>match.secure(team,f)?f.id:'—'),'自动'];
      resp.textContent=choices.map((v,i)=>i+' '+(match.preference===['base','A','B','C','auto'][i]?'【'+v+'】':v)).join('　')+'   ·  危险时回基地';
    }
  }
  function map(ctx,project,full,c,scale){
    ctx.save();ctx.font='900 '+(full?17:12)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const {f} of flags){
      let [x,y]=project(f.x,f.z);
      const d=Math.hypot(x-c,y-c),r=full?16:10;
      if(!full&&d>c-17){x=c+(x-c)*(c-17)/d;y=c+(y-c)*(c-17)/d;}
      ctx.fillStyle=colors[f.owner||'neutral'];
      if(full){ctx.globalAlpha=.35;ctx.beginPath();ctx.arc(x,y,f.r*scale,0,7);ctx.fill();ctx.globalAlpha=1;}
      ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.closePath();
      ctx.strokeStyle=f.contested?'white':ink;ctx.lineWidth=3;ctx.stroke();ctx.fill();
      ctx.fillStyle=ink;ctx.fillText(f.id,x,y+1);
    }
    ctx.restore();
  }
  function dispose(){
    host.remove();body.classList.remove('flag-mode');tip.textContent=oldTip;
    captions.forEach(c=>{c.textContent='剩余额度';c.classList.remove('earning');});mapTitle.textContent='红蓝歼灭战';
    flags.forEach(v=>v.fabric.map=null);Object.values(cloth).forEach(t=>t.dispose());FishArt.disposeTree(root);
  }
  return {render,hud,map,dispose,pulse};
}
window.FishFlagView={create};
})();
