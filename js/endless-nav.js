/* 沙海哨站。分普通身形、领主体型，各自只使用能从主街到达的地面连通区。 */
(function(root){
'use strict';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function grid(blocks,half,radius,height){
  const n=half*2+1,size=n*n,allowed=new Uint8Array(size),nodes=new Array(size);
  const edge=half-radius,boxes=blocks.filter(o=>o.max.y>.085&&o.min.y<height)
    .map(o=>[o.min.x-radius,o.min.z-radius,o.max.x+radius,o.max.z+radius]);
  const bins=new Map(),stride=128;
  function key(x,z){return Math.floor(x/5)+Math.floor(z/5)*stride;}
  for(const b of boxes){
    for(let x=Math.floor(b[0]/5);x<=Math.floor(b[2]/5);x++)
      for(let z=Math.floor(b[1]/5);z<=Math.floor(b[3]/5);z++){
        const k=x+z*stride;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(b);
      }
  }
  function free(x,z){
    if(Math.abs(x)>edge||Math.abs(z)>edge)return false;
    const list=bins.get(key(x,z));
    if(list)for(const b of list)if(x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3])return false;
    return true;
  }
  // A continuous swept segment is also used for path smoothing, so diagonal steps cannot cut a corner.
  function clear(a,b,exit=false){
    if((!exit&&!free(a.x,a.z))||!free(b.x,b.z))return false;
    const dx=b.x-a.x,dz=b.z-a.z;
    for(let x=Math.floor(Math.min(a.x,b.x)/5);x<=Math.floor(Math.max(a.x,b.x)/5);x++)
      for(let z=Math.floor(Math.min(a.z,b.z)/5);z<=Math.floor(Math.max(a.z,b.z)/5);z++){
        const list=bins.get(x+z*stride);if(!list)continue;
        for(const r of list){
          if(exit&&a.x>=r[0]&&a.x<=r[2]&&a.z>=r[1]&&a.z<=r[3]){
            // Separation can use the last few centimetres of the navigation margin.
            // Only leave by the nearest face, never cross the physical obstruction.
            const left=a.x-r[0],right=r[2]-a.x,back=a.z-r[1],front=r[3]-a.z;
            const gap=Math.min(left,right,back,front);
            if(gap>=radius)return false;
            if((left===gap&&dx<0)||(right===gap&&dx>0)||(back===gap&&dz<0)||(front===gap&&dz>0))continue;
            return false;
          }
          let t0=0,t1=1;
          if(!dx){if(a.x<r[0]||a.x>r[2])continue;}
          else{const u=(r[0]-a.x)/dx,v=(r[2]-a.x)/dx;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v));if(t0>t1)continue;}
          if(!dz){if(a.z<r[1]||a.z>r[3])continue;}
          else{const u=(r[1]-a.z)/dz,v=(r[3]-a.z)/dz;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v));}
          if(t0<=t1)return false;
        }
      }
    return true;
  }
  const id=(x,z)=>(z+half)*n+x+half;
  for(let z=-half;z<=half;z++)for(let x=-half;x<=half;x++)if(free(x,z)){
    const i=id(x,z);nodes[i]={i,x,z,links:[]};
  }
  for(const a of nodes)if(a)for(const d of [1,n,n-1,n+1]){
    const b=nodes[a.i+d];
    if(b&&clear(a,b)){a.links.push(b.i);b.links.push(a.i);}
  }
  let main=[];
  for(const p of nodes)if(p&&!allowed[p.i]){
    const q=[p];allowed[p.i]=1;
    for(let i=0;i<q.length;i++)for(const j of q[i].links)if(!allowed[j]){allowed[j]=1;q.push(nodes[j]);}
    if(q.length>main.length)main=q;
  }
  allowed.fill(0);main.forEach(p=>{allowed[p.i]=1;});
  function nearest(a,visible=false){
    const x=Math.round(a.x),z=Math.round(a.z);
    let best=null,bd=Infinity;
    for(let r=0;r<=half*2&&r<bd+1;r++){
      for(let j=Math.max(-half,z-r);j<=Math.min(half,z+r);j++)
        for(let i=Math.max(-half,x-r);i<=Math.min(half,x+r);i++){
          if(r>0&&Math.abs(j-z)!==r&&Math.abs(i-x)!==r)continue;
          const p=nodes[id(i,j)];if(!p||!allowed[p.i])continue;
          const d=dist(p,a);if(d<bd&&(!visible||clear(a,p,visible==='exit'))){best=p;bd=d;}
        }
      if(visible&&r>=4)break;
    }
    return best;
  }
  const costs=new Float32Array(size),prev=new Int32Array(size),closed=new Uint8Array(size);
  const stats={nodes:main.length,searches:0,failed:0,shortcuts:0,replans:0,recovered:0};
  // Costed A* with a binary heap and reusable buffers. Paths are never retained across cover rerolls.
  function path(a,b){
    if(clear(a,b)){stats.shortcuts++;return [{x:b.x,z:b.z}];}
    const start=nearest(a,true),end=nearest(b);
    stats.searches++;
    if(!start||!end){stats.failed++;return [];}
    costs.fill(Infinity);closed.fill(0);costs[start.i]=0;
    const heap=[];
    function push(i,f){
      let k=heap.length;
      while(k){const j=(k-1)>>1;if(heap[j].f<=f)break;heap[k]=heap[j];k=j;}
      heap[k]={i,f};
    }
    function pop(){
      const top=heap[0],tail=heap.pop();
      if(heap.length){
        let i=0;
        while(i*2+1<heap.length){
          let j=i*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
          if(heap[j].f>=tail.f)break;heap[i]=heap[j];i=j;
        }
        heap[i]=tail;
      }
      return top.i;
    }
    push(start.i,0);
    while(heap.length){
      const i=pop();if(closed[i])continue;closed[i]=1;
      if(i===end.i){
        const out=[end];let j=i;
        while(j!==start.i){j=prev[j];out.push(nodes[j]);}
        out.reverse();
        if(clear(end,b))out.push({x:b.x,z:b.z});
        return out;
      }
      const p=nodes[i];
      for(const j of p.links){
        if(closed[j])continue;
        const t=nodes[j],g=costs[i]+(t.x===p.x||t.z===p.z?1:Math.SQRT2)+Math.max(0,5-t.links.length)*.084;
        if(g>=costs[j]-1e-5)continue;
        costs[j]=g;prev[j]=i;push(j,g+dist(t,end));
      }
    }
    stats.failed++;return [];
  }
  function step(e,target,speed,dt,clock){
    const p=e.mesh.position;
    if(dist(p,target)<.07||speed<=0)return;
    if(!free(p.x,p.z)){
      const q=nearest(p,'exit');
      if(q&&dist(p,q)<=2.25){
        const t=Math.min(1,speed*dt/dist(p,q));p.x+=(q.x-p.x)*t;p.z+=(q.z-p.z)*t;
        if(free(p.x,p.z))stats.recovered++;
      }
      e.tidePath=null;return;
    }
    let nav=e.tidePath;
    if(!nav||nav.grid!==stats||clock>=nav.expires||dist(nav.goal,target)>2.3||nav.stuck>.65){
      if(nav&&nav.stuck>.65)stats.replans++;
      const chain=path(p,target);
      nav=e.tidePath={grid:stats,chain,goal:{x:target.x,z:target.z},expires:clock+.66+((e.tideId||0)%7)*.047,
        idx:0,stuck:0,last:{x:p.x,z:p.z}};
    }
    nav.stuck=dist(p,nav.last)<speed*dt*.08?nav.stuck+dt:0;nav.last.x=p.x;nav.last.z=p.z;
    const chain=nav.chain;
    if(!chain.length)return;
    while(nav.idx<chain.length-1&&dist(p,chain[nav.idx])<.11&&clear(p,chain[nav.idx+1]))nav.idx++;
    for(let i=Math.min(chain.length-1,nav.idx+6);i>nav.idx;i--)if(clear(p,chain[i])){nav.idx=i;break;}
    const goal=nav.idx===chain.length-1&&clear(p,target)?target:chain[nav.idx],d=dist(p,goal);
    if(d<.005)return;
    const t=Math.min(1,speed*dt/d),q={x:p.x+(goal.x-p.x)*t,z:p.z+(goal.z-p.z)*t};
    if(clear(p,q)){p.x=q.x;p.z=q.z;}else nav.expires=0;
  }
  function spawn(center,min,max,seed,taken){
    let best=null,bd=Infinity;
    const angle=(seed+.06*Math.random())*2.399963,goal=(min+max)*.5;
    for(const p of main){
      const dx=p.x-center.x,dz=p.z-center.z,d=Math.hypot(dx,dz);if(d<min)continue;
      const s=Math.abs(d-goal)+Math.max(0,d-max)*3+
        8*(1-(dx*Math.cos(angle)+dz*Math.sin(angle))/(d||1))+Math.max(0,7-p.links.length)*.66;
      if(s>=bd||taken.some(q=>dist(q,p)<2.5))continue;
      best=p;bd=s;
    }
    return best;
  }
  return {free,clear,nearest,path,step,spawn,stats,main};
}
const api={grid,dist};
root.FishEndlessNav=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
