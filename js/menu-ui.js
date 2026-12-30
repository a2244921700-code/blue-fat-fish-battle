/* Local menu presentation. No game simulation or networking lives in this file. */
(function(root){
  'use strict';
  var art = [
    {id:'crossfire',src:'assets/ui-art/loading-crossfire-cast.webp',title:'拱门交火'},
    {id:'rooftops',src:'assets/ui-art/loading-rooftops-cast.webp',title:'屋顶侧翼'},
    {id:'courtyard',src:'assets/ui-art/loading-courtyard-cast.webp',title:'庭院推进'}
  ];
  var tips = {
    conquest:['每面旗每秒 1 分，两队独立得分。每局达到目标并领先即获胜，先赢 4 局。','A 南市、B 天桥、C 月池。必须进入同一高度的旗圈才能占领。','按住 M 查看旗点。人数相同时占领暂停，支援队友可以打破平衡。','阵亡后按 1 / 2 / 3 选择安全据点，0 返回基地，4 自动部署。'],
    pvp:['A 高台、长 A、短道桥、中门、B 洞上下层可互相转点。','AI 看见敌方手雷后会尝试撤离；隔墙和背后不会直接识别。','按 4 手持手雷；左键按住预热，松开立即出手。','瞄准近处掉落武器按 F 拾取或补弹；按 G 丢弃主副武器。','地面枪械保留弹匣与备弹；只有相同型号的弹药才能补充。','出战阵营可在大厅选择，角色使用仓库中该阵营的装配。','双方在地图两端部署。阵亡消耗本队 1 次额度，4 秒后返回基地。','墙体会遮挡视线与子弹。AI 会寻找安全投雷机会，别在狭窄处扎堆。','切换武器需要完成收枪、举枪动作；利用掩体掩护这个空隙。','先赢 4 回合即可取胜。共享复活额度归零时，本回合立即结束。','按住 Tab 查看对战计分板；短点射有助于控制步枪散布。'],
    endless:['1 主武器、2 副武器、3 近战、4 手雷。','手持手雷时左键按住预热，松开立即投出；久握会自伤。','光圈是可选目标。靠近航标蓄能，金标信使倒下后别忘了回收核心。','击败 Boss 后选择强化。按 I 查看本局的技能等级。','完成目标后按 Q 释放退潮。留一格给领主，可打断蓄力。','注意补给位置，换弹和切枪时先寻找掩护。']
  };
  var bag=[],last=-1,activeArt=null,artEpoch=0,cache=Object.create(null),rotateTimer=null,navEpoch=0,focusMemory=Object.create(null);
  function nextArt(){
    if(!bag.length){
      bag=art.map(function(_,i){return i;});
      for(var i=bag.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=bag[i];bag[i]=bag[j];bag[j]=t;}
      if(bag.length>1&&bag[bag.length-1]===last){var swap=bag[0];bag[0]=bag[bag.length-1];bag[bag.length-1]=swap;}
    }
    last=bag.pop();return art[last];
  }
  // An image failure or stalled request must never block a match. One decoded copy per URL.
  function preload(src){
    if(cache[src])return cache[src];
    cache[src]=new Promise(function(resolve){
      var img=new Image(),done=false;
      var timer=setTimeout(function(){finish(false);},2200);
      function finish(ok){if(done)return;done=true;clearTimeout(timer);resolve(ok?img:null);}
      img.onload=function(){if(img.decode)img.decode().then(function(){finish(true);},function(){finish(true);});else finish(true);};
      img.onerror=function(){finish(false);};img.src=src;
    });
    return cache[src];
  }
  function text(id,value){var el=document.getElementById(id);if(el)el.textContent=value;}
  function chooseArt(mode,storyAct){
    if(mode==='story'){
      artEpoch++;
      var act=storyAct||1,h=document.getElementById('loading-art');
      activeArt=['act1-night.webp','act2-drive.jpg','act3-lab.jpg'][act-1];
      if(h){
        h.style.backgroundImage='linear-gradient(100deg,#0c163b8a,transparent),url("assets/ui-art/'+activeArt+'")';
        h.classList.add('ready');
      }
      text('loading-scene','潮汐以北 / '+FishStoryKit.acts[act-1]);
      text('loading-art-count','0'+act+' / 03');
      text('loading-tip',['靠近菱形标记按 F 互动。用 A、D 调频，Q 切换肩位。','驾驶时按 S 减速或倒车。下车后，货箱可以挡住巡逻机的视线。','按 B 更换沿途拾取的装备。H 治疗，T 加速，脱战 6 秒后开始恢复生命。'][act-1]);
      return Promise.resolve(true);
    }
    var selected=nextArt(),epoch=++artEpoch,host=document.getElementById('loading-art');
    activeArt=selected.id;
    if(host){host.classList.remove('ready');host.style.backgroundImage='none';}
    text('loading-scene',(mode==='pvp'||mode==='conquest'?'沙海双城':'沙海哨站')+' / '+selected.title);
    text('loading-art-count',String(art.indexOf(selected)+1).padStart(2,'0')+' / 03');
    var pool=tips[mode]||tips.endless;
    text('loading-tip',pool[Math.floor(Math.random()*pool.length)]);
    return preload(selected.src).then(function(img){
      if(img&&epoch===artEpoch&&host){host.style.backgroundImage='url("'+selected.src+'")';host.classList.add('ready');}
      return !!img;
    });
  }
  function beginLoading(mode,rules,storyAct){
    if(mode==='pvp'&&rules==='conquest')mode='conquest';
    clearTimeout(rotateTimer);document.body.removeAttribute('data-ui');
    text('loading-mode',mode==='story'?'剧情模式 / 营救克劳德':mode==='conquest'?'夺旗战 / CONQUEST':mode==='pvp'?'红蓝歼灭战 / TEAM BATTLE':'无尽生存 / ENDLESS');
    var ready=chooseArt(mode,storyAct);
    function rotate(){
      var overlay=document.getElementById('loading-overlay');
      if(!overlay||overlay.classList.contains('hidden'))return;
      chooseArt(mode,storyAct);rotateTimer=setTimeout(rotate,9000);
    }
    rotateTimer=setTimeout(rotate,9000);
    return ready;
  }
  function endLoading(){clearTimeout(rotateTimer);rotateTimer=null;artEpoch++;}
  function warmLoading(){
    // Stagger tiny local WebPs; keep menu opening independent from network/image latency.
    var run=function(){art.forEach(function(a){preload(a.src);});};
    if(root.requestIdleCallback)root.requestIdleCallback(run,{timeout:1500});else setTimeout(run,300);
  }
  function visibleOverlay(){
    return document.querySelector('.overlay:not(.hidden)');
  }
  function focusables(host){
    return Array.prototype.filter.call(host.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]'),function(el){return el.getClientRects().length>0;});
  }
  function motionAllowed(){
    return !document.body.classList.contains('reduced-ui')&&(!window.matchMedia||!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function decorate(css,e){
    if(!motionAllowed())return;
    var effect=document.createElement('div');effect.className=css;effect.setAttribute('aria-hidden','true');
    if(e){effect.style.left=e.clientX+'px';effect.style.top=e.clientY+'px';}
    document.body.appendChild(effect);
    effect.addEventListener('animationend',function(){effect.remove();},{once:true});
    setTimeout(function(){effect.remove();},600);
  }
  function syncRange(input){
    var v=100*(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min)||1);
    input.style.setProperty('--level',v+'%');
  }
  function show(which){
    var prev=document.body.getAttribute('data-ui'),el=document.activeElement;
    if(prev&&el&&el.id&&el.closest&&el.closest('.overlay'))focusMemory[prev]=el.id;
    document.body.setAttribute('data-ui',which);
    if(prev&&prev!==which&&['menu','level','roomlist','room','map','inventory','story'].includes(which))decorate('ui-swipe');
    if(which==='settings')requestAnimationFrame(function(){document.querySelectorAll('.set-row input[type=range]').forEach(syncRange);});
    var epoch=++navEpoch;
    if(which==='level')warmLoading();
    requestAnimationFrame(function(){
      if(epoch!==navEpoch||document.querySelector('dialog[open]'))return;
      var host=visibleOverlay();if(!host)return;
      host.setAttribute('aria-modal','true');host.setAttribute('role','dialog');
      var previous=focusMemory[which]&&document.getElementById(focusMemory[which]);
      var defaults={menu:'btn-start',level:'btn-pvp-mode',story:'btn-story-1',pause:'btn-resume',createroom:'cr-name',room:'btn-room-start',roomlist:'room-search'};
      var preferred=previous&&host.contains(previous)&&!previous.disabled?previous:document.getElementById(defaults[which]);
      var candidates=focusables(host);if(!preferred||!host.contains(preferred)||preferred.disabled)preferred=candidates[0];
      if(preferred)preferred.focus({preventScroll:true});
    });
  }
  function dismiss(){
    var prev=document.body.getAttribute('data-ui'),el=document.activeElement;
    if(prev&&el&&el.id&&el.closest&&el.closest('.overlay'))focusMemory[prev]=el.id;
    navEpoch++;document.body.removeAttribute('data-ui');
  }
  var backIds={level:'btn-level-back',map:'btn-map-back',story:'btn-story-back',inventory:'btn-inv-back',roomlist:'btn-roomlist-back',createroom:'btn-cr-back',room:'btn-room-leave',achievements:'btn-ach-close',settings:'btn-settings-close'};
  function bind(){
    document.addEventListener('pointerdown',function(e){
      if(e.button!==0||!e.target.closest)return;
      var button=e.target.closest('.overlay button:not([disabled]),dialog button:not([disabled])');
      if(!button)return;
      document.body.classList.add('pointer-ui');
      if(!button.closest('dialog'))decorate('ui-splash',e);
    },true);
    document.addEventListener('keydown',function(){document.body.classList.remove('pointer-ui');},true);
    document.querySelectorAll('.set-row input,.set-row select').forEach(function(input){
      var label=input.closest('.set-row').querySelector('label');
      if(label&&input.id)label.htmlFor=input.id;
      if(input.type==='range'){syncRange(input);input.addEventListener('input',function(){syncRange(input);});}
    });
    document.querySelectorAll('[data-rules]').forEach(function(btn){
      btn.addEventListener('keydown',function(e){
        if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
        var next=btn.previousElementSibling||btn.nextElementSibling;
        if(next){e.preventDefault();next.focus();next.click();}
      });
    });
    var help=document.getElementById('controls-dialog');
    document.querySelectorAll('[data-open-help]').forEach(function(button){button.addEventListener('click',function(){if(help&&!help.open)help.showModal();});});
    var close=document.getElementById('btn-help-close');if(close)close.addEventListener('click',function(){help.close();});
    if(help)help.addEventListener('click',function(e){if(e.target===help){var r=help.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)help.close();}});
    document.addEventListener('keydown',function(e){
      // Let native modal dialogs own Escape and their focus trap. The parent
      // inventory must not navigate away while its equipment picker is open.
      if(document.querySelector('dialog[open]')){e.stopPropagation();return;}
      var host=visibleOverlay();if(!host)return;
      if(e.code==='Escape'){
        var which=host.id.replace('-overlay',''),button=document.getElementById(backIds[which]);
        if(button){e.preventDefault();e.stopImmediatePropagation();button.click();return;}
      }
      if(e.code==='Tab'){
        var list=focusables(host);if(!list.length)return;
        var first=list[0],end=list[list.length-1],current=document.activeElement;
        if(!host.contains(current)||(e.shiftKey&&current===first)||(!e.shiftKey&&current===end)){
          e.preventDefault();(e.shiftKey?end:first).focus();
        }
      }
      if(host.id==='createroom-overlay'&&e.code==='Enter'&&e.target.id==='cr-name'&&!e.isComposing){
        e.preventDefault();document.getElementById('btn-cr-create').click();
      }
    },true);
    show('menu');
  }
  root.FishUI={show:show,dismiss:dismiss,beginLoading:beginLoading,endLoading:endLoading,warmLoading:warmLoading,
    getArtState:function(){return {id:activeArt,last:last,remaining:bag.slice(),count:art.length};}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})(window);
