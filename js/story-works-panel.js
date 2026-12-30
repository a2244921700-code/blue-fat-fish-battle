/* Interactive factory terminals. Keyboard and pointer share the same actions.
 * Dialogue, the field map and machines run outside encounter time. */
(function(root){
'use strict';
function create({ui,state,opts}){
  const panel=ui.querySelector('#works-panel');
  let handle=null,elapsed=0,frame=null;
  const html=(title,heading,note,content,footer)=>{
    panel.innerHTML='<article><header><span>VII</span><small>'+heading+'</small><button data-code="Escape" aria-label="退出">×</button></header><h2>'+title+'</h2><p>'+note+'</p><div class="works-body">'+content+'</div><footer>'+footer+'</footer></article>';
  };
  const ok=k=>['Enter','Space','KeyF','KeyE'].includes(k);
  const dx=k=>({KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1}[k]||0);
  const dy=k=>({KeyW:-1,ArrowUp:-1,KeyS:1,ArrowDown:1}[k]||0);
  function begin(fn){
    state.modal='works';elapsed=0;frame=null;handle=fn;opts.release();opts.pointer(false);panel.hidden=false;
    panel.onclick=e=>{const el=e.target.closest('[data-code]');if(el)key(el.dataset.code);};
  }
  function end(dispose=false){
    if(!panel.hidden&&!dispose){
      opts.release();
      // A selection can synchronously open another terminal or start dialogue.
      // Let that action settle before asking the browser to lock the cursor.
      queueMicrotask(()=>{if(panel.hidden)opts.pointer(true);});
    }
    panel.hidden=true;panel.onclick=frame=handle=null;panel.replaceChildren();
    if(state.modal==='works')state.modal='';
  }
  function key(code){
    if(code==='Escape')end();
    else if(handle)handle(code);
    return true;
  }
  function choose(title,heading,note,items,cb){
    let index=0;
    function paint(){
      html(title,heading,note,'<div class="works-options">'+items.map(([main,sub],i)=>
        '<button data-code="pick'+i+'" class="'+(index===i?'select':'')+'"><span>0'+(i+1)+'</span><strong>'+main+'</strong><small>'+sub+'</small></button>').join('')+'</div>','方向键选择　·　F 确定　·　Esc 返回');
    }
    begin(code=>{
      if(code.startsWith('pick'))index=Number(code.slice(4));
      else if(!ok(code)){index=(index+items.length+dx(code)+dy(code))%items.length;paint();return;}
      end();cb(index);
    });paint();
  }
  // Cable tiles are bitmasks, clockwise starting at north. Power must actually
  // reach the output through facing contacts; branches needn't all be lit.
  function circuit(done){
    const board=[6,12,6,10,9,3,5,12,3,10,5,6];
    let cursor=4,turns=0;
    const dirs=[-4,1,4,-1];
    function paint(){
      const connected=new Set();
      function visit(i){
        if(connected.has(i))return;
        connected.add(i);
        dirs.forEach((d,k)=>{
          const j=i+d;
          if(j>=0&&j<12&&Math.abs(i%4-j%4)<2&&(board[i]&(1<<k))&&(board[j]&(1<<((k+2)%4))))visit(j);
        });
      }
      if(board[4]&8)visit(4);
      const live=connected.has(7)&&(board[7]&2);
      const layout=board.map((mask,i)=>{
        const paths=['50,0','100,50','50,100','0,50'].map((p,j)=>mask&(1<<j)?'<path d="M50 50L'+p+'"/>':'').join('');
        return '<button data-code="turn'+i+'" class="'+(i===cursor?'select ':'')+(connected.has(i)?'on':'')+'"><svg viewBox="0 0 100 100">'+paths+'<circle cx="50" cy="50" r="13"/></svg></button>';
      }).join('');
      html('接通夜班母线','北库  /  应急供电','转动接线片，让青色电流从左侧流到右侧。只需要接通一条路。',
        '<div class="works-power"><b>电源 →</b><div>'+layout+'</div><b>→  输出</b></div>',
        'WASD 选择　·　F 旋转　·　'+(turns>=5?'H 提示，试着经过下排':'Esc 暂离'));
      if(live){opts.sound('radioLock');end();done();}
    }
    begin(code=>{
      if(code.startsWith('turn'))cursor=Number(code.slice(4));
      else if(code==='KeyH'){board.splice(4,8,12,3,5,3,3,10,10,9);cursor=7;paint();return;}
      else if(!ok(code)){cursor=((cursor%4+dx(code)+4)%4)+4*((Math.floor(cursor/4)+dy(code)+3)%3);paint();return;}
      board[cursor]=(board[cursor]*2)%15;turns++;opts.sound('pickupAmmo');paint();
    });paint();
  }
  function crane(done){
    let x=0,y=0,carry=false,msg='移动吊钩至橙色货柜上方，按 F 抓取。';
    const blocked=[1,4,6,8,13,16];
    function paint(){
      let cells=Array.from({length:20},(_,i)=>'<button data-code="cell'+i+'" class="'+(i===x+5*y?'select ':'')+(blocked.includes(i)?'block':i===19?'on':i===10&&!carry?'load':'')+'">'+
        (i===x+y*5&&carry?'▣':i===10&&!carry?'货柜':i===19?'泊位':blocked.includes(i)?'╳':i===x+5*y?'⚓':'·')+'</button>').join('');
      html('给北库腾一条路','03  /  桥式吊车',msg,'<div class="works-crane">'+cells+'</div>',
        'WASD 移动　·　F 抓取或落柜　·　避开横梁 ╳　·　Esc 返回');
    }
    begin(code=>{
      let a=x+dx(code),b=y+dy(code);
      if(code.startsWith('cell')){let i=Number(code.slice(4));a=i%5;b=Math.floor(i/5);}
      if(ok(code)||(code.startsWith('cell')&&a===x&&b===y)){
        if(!carry&&x===0&&y===2){carry=true;msg='锁扣就绪。把货柜运到右下角的泊位。';opts.sound('reloadDone');}
        else if(carry&&x===4&&y===3){end();opts.sound('radioLock');done();return;}
        else msg=carry?'只有青色泊位可以落柜。':'吊钩要对准橙色货柜。';
      }else if(a<0||a>4||b<0||b>3||Math.abs(a-x)+Math.abs(b-y)>1||blocked.includes(a+5*b))msg='横梁挡住了，一次移动一格。';
      else{x=a;y=b;msg=carry?'轻一点。柜子里还有整整四十瓶汽水。':'找到写着「货柜」的那一格。';}
      paint();
    });paint();
  }
  function pulse(done){
    let count=0,miss=0,progress=0,at=.7,inBeat=false;
    function paint(msg){
      html('有人在另一侧敲玻璃','C-02  /  手动排液',msg,
        '<div class="works-pulse"><b style="left:'+100*at+'%"></b><i></i></div><button class="works-beat" data-code="KeyF">回应　 '+count+' / 3</button>',
        '光点进入金色区域时按 F　·　已回应的拍子会保留　·　Esc 返回');
      frame(0);
    }
    begin(code=>{
      if(!ok(code))return;
      if(Math.abs(progress-at)>.119){miss++;paint('慢一点。跟着舱里传来的节拍，等亮点移进金色区域。');return;}
      opts.sound('radioLock');
      if(++count===3){end();done();return;}
      at=count===1?.25:.8;paint(count===1?'第一声。液面下有一只手举了起来。':'第二声。她在玻璃上画了一截鱼尾巴。');
    });
    frame=dt=>{
      elapsed+=dt*(miss>1?.85:1.64);
      progress=.5-.486*Math.cos(elapsed);
      const on=Math.abs(progress-at)<.119;
      if(on&&!inBeat)opts.sound('glassTap');inBeat=on;
      if(miss>=4&&Math.abs(progress-at)<.09)elapsed-=dt*.85;
      panel.querySelector('i').style.left=progress*100+'%';
    };
    paint('按她的节奏敲回去。每次回应，舱压就会下降一级。');
  }
  function journal(view,routeChoice){
    let page=0;
    const tabs=['行动地图','货运记录','记忆档案','同行者'];
    function paint(){
      const data=view(page);
      html(data.title,'七号厂  /  随身记录',data.note,'<div class="works-tabs">'+tabs.map((s,i)=>'<button class="'+(i===page?'select':'')+'" data-code="tab'+i+'">'+s+'</button>').join('')+'</div>'+data.body,
        'A / D 翻页　·　M 或 Esc 返回');
    }
    begin(code=>{
      if(code==='KeyM'){end();return;}
      if(!page&&dy(code)){routeChoice(dy(code));paint();return;}
      page=code.startsWith('tab')?Number(code.slice(3)):(page+dx(code)+4)%4;paint();
    });paint();
  }
  return {circuit,choose,crane,pulse,journal,key,update(dt){if(frame)frame(dt);},dispose(){end(true);}};
}
root.FishWorksPanel={create};
})(window);
