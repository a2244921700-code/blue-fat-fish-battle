/* Three persistent control zones in the original Sand Twin Courts layout.
 * Positions are foot coordinates, positive z is the red base. No render dependency. */
(function(root){
'use strict';
const teams=['red','blue'],other=t=>t==='red'?'blue':'red',sign=t=>t==='red'?-1:1;
const layout=[
  {id:'A',name:'南市',x:-16,y:0,z:49,r:5.65},
  {id:'B',name:'天桥',x:10,y:3.2,z:-12,r:5.1},
  {id:'C',name:'月池',x:-6,y:0,z:-39,r:5.65}
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// The existing room presets also select the length of a conquest round.
const targets={2:450,3:600,5:900};
function targetFor(pace){return targets[+pace]||targets[3];}
function feet(a){return a.position.y-(a.baseY||0);}
function inside(f,a){
  return a.alive&&Math.abs(feet(a)-f.y)<1.25&&distance(a.position,f)<=f.r;
}
function zone(def,nav){
  const f=Object.assign({spots:[],spawns:[]},def);
  if(!nav)return f;
  // Only place goals on the flag's own walkable floor. No spawns under a bridge.
  const cells=nav.nodes.filter(p=>Math.abs(p.y-f.y)<.24&&distance(p,f)<11);
  cells.sort((a,b)=>distance(a,f)-distance(b,f));
  for(const p of cells){
    const d=distance(p,f);
    if(d>1.1&&d<f.r-.5&&nav.line(f,p)&&f.spots.every(q=>distance(q,p)>1.43))f.spots.push(p);
    if(d>=f.r+.65&&d<=10.6&&f.spawns.every(q=>distance(q,p)>2.15)&&nav.line(f,p))f.spawns.push(p);
  }
  if(!f.spots.length)f.spots.push(f);
  return f;
}
class Match{
  constructor(nav,target=targetFor(3)){
    this.nav=nav;
    this.target=Number.isFinite(target)?Math.max(targets[2],Math.floor(target)):targets[3];
    this.flags=layout.map(def=>zone(def,nav));
    this.caps={red:0,blue:0};this.records=Object.create(null);
    this.rounds=[];this.elapsed=0;this.resetRound();
  }
  resetRound(){
    // Keep the navigation samples and flag objects already bound to the scene.
    for(const f of this.flags)Object.assign(f,{owner:null,value:0,red:0,blue:0,pressure:0,contested:false,change:0});
    this.score={red:0,blue:0};this.winner=null;this.overtime=false;
    this.clock=0;this.nextTick=1;this.nextPlan=0;this.events=[];this.preference='auto';
  }
  owned(team){return this.flags.filter(f=>f.owner===team).length;}
  secure(team,f){return f.owner===team&&!f[other(team)]&&Math.abs(f.value)>.999;}
  capture(f,actors,dt){
    f.red=f.blue=0;
    for(const a of actors)if(inside(f,a))f[a.team]++;
    f.contested=f.red>0&&f.blue>0;
    const lead=f.blue-f.red,prior=f.value;
    f.pressure=Math.sign(lead);
    if(lead){
      // Equal numbers lock progress. Extra occupants accelerate it up to 4.
      const rate=1+.38*Math.min(3,Math.abs(lead)-1);
      const dir=Math.sign(lead),side=lead>0?'blue':'red';
      let v=prior+dir*dt*rate/(f.owner&&f.owner!==side?5:7);
      if(f.owner&&f.owner!==side&&dir*v>=-1e-8){
        this.events.push({type:'neutral',id:f.id,team:side});
        f.owner=null;v=0;this.nextPlan=0;
      }else if(!f.owner&&dir*v>=1-1e-8){
        v=dir;f.owner=side;this.caps[side]++;this.nextPlan=0;
        for(const a of actors)if(a.team===side&&inside(f,a))this.records[a.id]=(this.records[a.id]||0)+1;
        this.events.push({type:'taken',id:f.id,team:side});
      }
      f.value=Math.max(-1,Math.min(1,v));
    }else if(!f.red&&!f.blue){
      const target=f.owner?sign(f.owner):0;
      f.value+=Math.max(-dt*.11,Math.min(dt*.11,target-f.value));
    }
    f.change=Math.sign(f.value-prior);
  }
  step(actors,dt){
    if(dt<=0||this.winner)return null;
    // A single match clock settles both teams together, even on a slow frame.
    const end=this.clock+dt;
    while(this.clock<end){
      const to=Math.min(end,this.nextTick),slice=to-this.clock;
      for(const f of this.flags)this.capture(f,actors,slice);
      this.clock=to;this.elapsed+=slice;
      if(to+1e-8<this.nextTick)break;
      this.nextTick++;
      const points=this.score;
      points.red+=this.owned('red');points.blue+=this.owned('blue');
      if(Math.max(points.red,points.blue)<this.target)continue;
      if(points.red===points.blue){
        if(!this.overtime){this.overtime=true;this.nextPlan=0;}
        continue;
      }
      this.winner=points.red>points.blue?'red':'blue';
      // Preserve the exact margin for simultaneous finishes and overtime.
      if(Math.min(points.red,points.blue)<this.target)points[this.winner]=this.target;
      this.rounds.push({...points,winner:this.winner,overtime:this.overtime});
      return this.winner;
    }
    return null;
  }
  // Tactical layer uses only public zone state and friendly positions. Sight,
  // reports, traversal, dodge and fire remain the responsibility of Tactics.
  plan(actors){
    if(this.clock<this.nextPlan)return;
    this.nextPlan=this.clock+1.25;
    for(const team of teams){
      const bots=actors.filter(a=>a.alive&&a.brain&&a.team===team);
      if(!bots.length)continue;
      const home=team==='red'?0:2,far=2-home;
      const order=[home,1,far],available=bots.slice();
      const used=new Set();
      const enemy=other(team),held=this.owned(team),opposing=this.owned(enemy);
      // Use the public score and current income to estimate who will finish first.
      const eta=(side,n)=>n?Math.max(0,this.target-this.score[side])/n:Infinity;
      const ours=eta(team,held),theirs=eta(enemy,opposing);
      const rush=this.overtime||(theirs<=25&&theirs<=ours);
      const hold=!rush&&ours<=25&&ours<theirs;
      const ratio=this.flags.map((f,i)=>{
        const own=f.owner===team,alert=own&&(f[enemy]>0||Math.abs(f.value)<.93);
        if(alert)return hold?8:5.3;
        if(own)return hold?4.6:rush?1.1:held>1?2:1.5;
        if(rush)return f.owner===enemy?6.5:3.4;
        if(hold)return f.owner?1.1:1.6;
        return i===home?3.8:i===1?4.5:held>=2?2.6:1.8;
      });
      const count=[0,0,0];
      // Fill the most urgent vacancy first. Diminishing returns spread the team
      // over multiple entrances, and existing assignments get a travel bonus.
      while(available.length){
        let index=order[0],priority=-Infinity;
        for(const i of order){
          const demand=ratio[i]/(1+count[i]);
          if(demand>priority){index=i;priority=demand;}
        }
        const f=this.flags[index],own=f.owner===team;
        const role=own?(f[other(team)]?'relieve':'defend'):index===far?'flank':f.owner?'retake':'capture';
        let best=-Infinity,pick=0;
        available.forEach((a,k)=>{
          const old=a.brain.order;
          const score=-distance(a.position,f)+(old&&old.index===index?17:0)+(inside(f,a)?7:0)+
            (a.primary==='sniper'&&role==='defend'?6:0);
          if(score>best){best=score;pick=k;}
        });
        const a=available.splice(pick,1)[0],b=a.brain,old=b.order;
        const ordinal=count[index]++;
        const same=old&&old.index===index&&old.role===role;
        // Prefer the existing post. A fixed stride can repeat on even-sized grids.
        let spot=same&&!used.has(old.spot)?old.spot:null;
        for(let k=0;!spot&&k<f.spots.length;k++){
          const p=f.spots[(ordinal*5+k+(team==='red'?1:4))%f.spots.length];
          if(!used.has(p))spot=p;
        }
        spot=spot||f;used.add(spot);
        if(!same||spot!==old.spot){
          b.order={index,role,spot,assigned:this.clock,push:role!=='defend'&&ordinal%3!==2};
          b.path=[];b.repath=0;
          // Split approaches to the elevated objective. The northern team's
          // shortest path has a two-step jump and cannot take the whole squad.
          if(index===1&&team==='blue'&&ordinal%3===1&&a.position.z<-33){
            const edge=this.nav.nearest({x:30,y:3.2,z:-14});
            if(edge>=0){b.order.via=this.nav.point(edge);b.order.east=true;}
          }
          if(role==='flank'&&distance(a.position,f)>50){
            const entry={x:-29,y:0,z:5},cell=this.nav.nearest(entry);
            if(cell>=0)b.order.via=this.nav.point(cell);
          }
        }
      }
    }
  }
  act(t,bot,actors,dt,engaged){
    const b=bot.brain,o=b.order;
    if(!o)return false;
    const f=this.flags[o.index],here=inside(f,bot);
    // A vanguard keeps making progress even when a distant target is visible.
    // Other members can stay in cover, or disengage at low health.
    if(engaged&&(bot.hp<32||!here&&!o.push&&distance(bot.position,f)>15))return false;
    if(o.via&&(distance(bot.position,o.via)<3||(!o.east&&distance(bot.position,f)<32)||this.clock-o.assigned>(o.east?39:17)))o.via=null;
    const goal=o.via||o.spot;
    if(!here||distance(bot.position,goal)>1.65&&!engaged){
      if(!engaged){t.cancelScope(bot);b.state='flag-'+o.role;}
      t.move(bot,goal,t.level.speed*(engaged?.78:1),dt,actors,!engaged,.86);
    }else if(!engaged){
      t.cancelScope(bot);
      b.state='flag-'+(f.owner===bot.team?'guard':'hold');
      const next=this.flags[o.index===1?(bot.team==='red'?2:0):1];
      const yaw=Math.atan2(next.x-bot.position.x,next.z-bot.position.z)+Math.sin(this.clock*.94+b.slot*1.61)*1.26;
      const da=yaw-b.yaw;
      b.yaw+=Math.min(1,dt*3.4)*Math.atan2(Math.sin(da),Math.cos(da));
    }
    return true;
  }
  deployment(team,slot,owner,actors,tactics){
    const human=owner.id==='player',wish=human?this.preference:'auto';
    if(wish==='base')return null;
    const options=this.flags.filter(f=>this.secure(team,f)&&(wish==='auto'||wish===f.id));
    const goal=owner.brain&&owner.brain.order?this.flags[owner.brain.order.index]:this.flags[1];
    let best=null,score=-Infinity;
    for(const f of options)for(const p of f.spawns){
      let s=-distance(goal,p)+Math.sin(slot*2+p.x*8+p.z)*4;
      for(const a of actors){
        if(!a.alive||a.id===owner.id)continue;
        const d=distance(p,a.position);
        if(d<1.85||(a.team!==team&&(d<10||d<30&&!tactics.occluded({x:p.x,y:p.y+1.4,z:p.z},tactics.actorEye(a))))){
          s=-Infinity;break;
        }
        if(a.team!==team)s-=Math.max(0,32-d)*.35;
      }
      if(s>score){score=s;best=p;}
    }
    return best;
  }
  snapshot(){
    return {flags:this.flags.map(({id,name,x,y,z,r,value,owner,red,blue,contested,spots,spawns})=>
      ({id,name,x,y,z,r,value,owner,red,blue,contested,spots:spots.length,spawns:spawns.length})),
      score:{...this.score},target:this.target,overtime:this.overtime,winner:this.winner,rounds:this.rounds.map(r=>({...r})),
      caps:{...this.caps},preference:this.preference,clock:this.clock,elapsed:this.elapsed,records:{...this.records}};
  }
}
const api={Match,targetFor,layout,inside,other};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.FishConquest=api;
})(typeof window==='undefined'?globalThis:window);
