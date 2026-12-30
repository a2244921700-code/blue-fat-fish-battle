/* 沙海行动 | 叠加在既有烟雾、弹道与场景上的漫画笔触。
 * 单批实例，不加动态光源。着色器计算轨迹，模拟时钟暂停时每个实例原地冻结。 */
(function(root){
'use strict';
const T=root.THREE,capacity=256;
let mesh,geo,clock=0,count=0,dirty=false,enabled=()=>false;
const color=new T.Color(),end=new Float64Array(capacity),columns=[];
const vertex=`
attribute vec4 source,velocity,pigment,style;
uniform float tick;
varying vec2 vCoord;
varying vec4 vTint;
varying float vAge;
void main(){
 float age=max(0.,tick-source.w);
 float t=clamp(age/velocity.w,0.,1.);
 float kind=pigment.w;
 vec3 world=source.xyz+velocity.xyz*age;
 world.y-=style.w*age*age;
 vec4 view=modelViewMatrix*vec4(world,1.);
 float angle=style.y+style.z*t;
 vec2 local=position.xy;
 float size=style.x*(1.-.75*t*t)*smoothstep(-.06,.09,t);
 if(kind<.5){
   vec3 speed=velocity.xyz-vec3(0.,2.*style.w*age,0.);
   vec2 dir=(modelViewMatrix*vec4(speed,0.)).xy;
   angle=atan(dir.y,dir.x);
   local.y*=.2;
 }else if(kind<1.5){
   local.y*=.86+.14*sin(angle*5.);
 }else if(kind<2.5){
   size=style.x*(.7+.3*sin(3.14*t));
 }else if(kind<3.5){
   size=style.x*(.12+.88*t*(2.-t));
   local.y*=.85;
 }else{
   local.x*=.57;local.y*=.35+.65*abs(cos(angle*3.));
 }
 // Avoid a sheet of particles passing across the camera.
 size*=smoothstep(.45,1.8,-view.z);
 float c=cos(angle),s=sin(angle);
 view.xy+=mat2(c,s,-s,c)*local*size;
 gl_Position=projectionMatrix*view;
 vCoord=uv*2.-1.;vTint=pigment;vAge=t;
}`;
const fragment=`
varying vec2 vCoord;
varying vec4 vTint;
varying float vAge;
void main(){
 vec2 p=vCoord,q=abs(p);
 float shape=vTint.w,t=vAge,d;
 if(shape<.5){
   d=abs(p.x+.26)+q.y*.84+max(0.,-p.x-.25)*.39;
 }else if(shape<1.5){
   d=pow(sqrt(q.x)+sqrt(q.y),2.);
 }else if(shape<2.5){
   d=max(max(q.x,q.y),min(q.x,q.y)*3.15);
 }else if(shape<3.5){
   float arc=atan(p.y,p.x);
   d=abs(length(p)-.82)*11.+smoothstep(.45,1.,sin(7.*arc))*1.1;
 }else{
   d=max(q.x,q.y)+q.x*q.y*.14;
 }
 float aa=clamp(fwidth(d),.025,.21);
 if(d>1.+aa)discard;
 vec3 ink=vec3(.009,.022,.066),lit=mix(vTint.rgb,vec3(1.),.47*(1.-smoothstep(.08,.54,d)));
 vec3 c=mix(lit,ink,smoothstep(.65,.72+aa,d)*.85);
 float opacity=(1.-smoothstep(.49,1.,t))*(1.-smoothstep(1.-aa,1.+aa,d));
 gl_FragColor=vec4(c,opacity);
 #include <colorspace_fragment>
}`;
function attach(scene,allow){
  enabled=allow;
  if(mesh){clear();scene.add(mesh);return;}
  const plane=new T.PlaneGeometry(2,2);
  geo=new T.InstancedBufferGeometry();geo.index=plane.index;
  geo.setAttribute('position',plane.attributes.position);geo.setAttribute('uv',plane.attributes.uv);
  for(const name of ['source','velocity','pigment','style']){
    const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
    columns.push(a);geo.setAttribute(name,a);
  }
  const mat=new T.ShaderMaterial({name:'Sandwatch/Print FX',uniforms:{tick:{value:0}},
    transparent:true,depthTest:true,depthWrite:false,toneMapped:false,vertexShader:vertex,fragmentShader:fragment});
  mesh=new T.Mesh(geo,mat);mesh.name='Sandwatch • Impact strokes';
  mesh.frustumCulled=false;mesh.renderOrder=4;mesh.visible=false;geo.instanceCount=0;scene.add(mesh);
}
function spawn(kind,x,y,z,vx,vy,vz,life,size,hex,spin,gravity,delay){
  if(count===capacity)return;
  const k=count++,start=clock+(delay||0);
  end[k]=start+life;
  columns[0].setXYZW(k,x,y,z,start);
  columns[1].setXYZW(k,vx,vy,vz,life);
  color.set(hex);columns[2].setXYZW(k,color.r,color.g,color.b,kind);
  columns[3].setXYZW(k,size,kind===2?0:Math.random()*6.28,spin,gravity);
  dirty=true;
}
const kinds={
  flag:[32,4,3.5,1.05,.149,4.4],boss:[31,1,5.4,1.15,.32,3.5],
  impact:[5,0,2.6,.19,.108,1.1],blast:[20,0,8,.5,.55,5.1],
  heal:[6,2,.74,.69,.109,.14],tide:[21,1,3,.86,.2,1.7],
  story:[9,1,.63,.72,.095,.42],shield:[12,4,2.1,.42,.11,2.6],
  jump:[5,0,.8,.27,.09,1.6],item:[10,1,1.1,.52,.11,.9]
};
function burst(type,x,y,z,hex){
  if(!mesh||!enabled()||!Number.isFinite(x+y+z))return;
  const [total,kind,speed,life,radius,gravity]=kinds[type];
  if(count>capacity-50&&(type==='impact'||type==='jump'))return;
  const origin=Math.random()*6.28;
  for(let i=0;i<total;i++){
    const angle=origin+i*2.399963,mag=speed*(.28+.72*Math.random());
    const amplitude=mag*(.52+Math.random()*.52),shape=i%4===0&&kind!==2?1:kind;
    const tint=i%5===0?0xfff5db:type==='flag'&&i%3===0?0xffd237:hex;
    const lift=type==='boss'?5.2:type==='flag'?3.9:type==='heal'?1.26:type==='story'?.49:mag*(Math.random()*1.5-.1);
    spawn(shape,x,y,z,amplitude*Math.cos(angle),lift,amplitude*Math.sin(angle),
      life*(.72+.46*Math.random()),radius*(.62+.64*Math.random()),tint,shape===2?.18:(i%2?1:-1)*2.4,gravity,0);
  }
  if(['blast','flag','boss','tide','shield'].includes(type)){
    spawn(3,x,y,z,0,.82,0,.46,type==='boss'?3.8:type==='blast'?2.2:1.1,hex,.53,0,0);
  }
}
function clear(){
  clock=0;count=0;dirty=false;
  if(mesh){mesh.visible=false;geo.instanceCount=0;mesh.material.uniforms.tick.value=0;}
}
function update(dt){
  if(!mesh)return;
  if(!enabled()){if(count)clear();return;}
  if(!count)return;
  clock+=dt;mesh.material.uniforms.tick.value=clock;
  for(let i=count-1;i>=0;i--){
    if(end[i]>clock)continue;
    count--;end[i]=end[count];dirty=true;
    if(i!==count)for(const col of columns)col.array.copyWithin(4*i,4*count,4*count+4);
  }
  if(!count){clear();return;}
  if(dirty){for(const col of columns)col.needsUpdate=true;dirty=false;}
  geo.instanceCount=count;mesh.visible=true;
}
root.FishArcadeFX={attach,burst,update,clear,stats:()=>({count,capacity,clock})};
})(window);
