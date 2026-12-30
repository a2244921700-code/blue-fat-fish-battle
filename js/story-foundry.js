/* 七号厂 / playable chapter three. Keep keys stable for saves from the short
 * chapter. Transient hazards, voice bubbles and agent paths are never saved. */
(function(root){
'use strict';
const zones={
  port:{title:'夜班货运港',chapters:[['power','夜班交接'],['manifest','哪一辆车'],['diner','第十三份饭'],['line','停电的七分钟'],['gantry','跨过北库'],['transfer','生物样本通道']],
    drops:[[-4,43,'rifle'],[4,43,'med'],[-32,30,'soda'],[32,31,'iron-rice-bowl'],[-36,5,'med'],[-16,-6,'fishpistol'],[30,3,'med'],[17,-10,'tactical-goggles'],[-28,-30,'lmg'],[25,-26,'med'],[-5,-36,'soda']],
    routes:[[-27,32,-15,32],[17,36,32,36],[6,22,-6,22],[-18,6,-18,-9],[22,6,30,6],[-7,-3,7,-3],[23,-21,23,-37],[-26,-34,-26,-21],[-5,-31,5,-31],[-5,-19,5,-19]]},
  vault:{title:'记忆保育所',chapters:[['archive','鲸落中庭'],['trace','两间实验室'],['mix','听错的那一声'],['echo','第 382 次排练'],['pod','玻璃的另一边'],['relay','第一个指令'],['haul','离开保育所']],
    drops:[[-8,42,'med'],[7,32,'soda'],[-17,32,'lmg'],[25,34,'med'],[-28,12,'med'],[36,4,'med'],[4,-10,'rifle'],[21,-27,'soda'],[-20,-32,'med'],[8,-43,'med']],
    routes:[[-17,27,-17,40],[18,35,31,35],[-6,10,6,10],[30,13,30,4],[17,-8,22,-8],[4,-15,-4,-15],[7,-28,22,-28],[-23,-25,-23,-39],[19,-36,31,-36]]},
  pump:{title:'排潮泵站',chapters:[['vent','潮水倒灌'],['clerk','无人缺勤'],['wave','注销工号'],['escape','末班车']],
    drops:[[-6,45,'med'],[6,44,'lmg'],[19,42,'soda'],[36,22,'med'],[21,7,'iron-rice-bowl'],[-29,-3,'med'],[29,-6,'med'],[3,12,'soda'],[-19,-14,'med'],[15,-32,'med']],
    routes:[[12,46,27,46],[-8,23,6,23],[14,21,28,21],[28,11,28,-12],[-28,14,-28,0],[-19,6,-4,6],[4,-1,21,-1],[-19,-5,1,-5],[27,-28,27,-41]]}
};
const steps=Object.values(zones).flatMap(s=>s.chapters.map(([k,v])=>[k,3,v]));
const zone=key=>Object.keys(zones).find(k=>zones[k].chapters.some(c=>c[0]===key));
const pos={power:[0,47],manifest:[-31,39,-1.42],diner:[23,29],line:[-29,-6,-1.47],gantry:[0,-7],transfer:[26,-30,1.24],
  archive:[0,47],trace:[0,26],mix:[0,0],echo:[0,24],pod:[0,-22],relay:[0,-31],haul:[23,-41,1.2],
  vent:[0,47],clerk:[26,22],wave:[26,3,1.2],escape:[0,-21]};
const seq=k=>steps.findIndex(c=>c[0]===k);
const track=[[2.3,21],[1.6,9],[-1.45,.2],[0,-14]];
const intake=[[15,1,'根'],[35,-7,'叶'],[21,-13,'花']];
const cards=[16,-16];
const outlets=[[0,7,'潮头'],[-12,-12,'西堤'],[12,-12,'东堤']];
const sound=[[-14,11,'饭桌'],[-35,1,'门铃'],[-23,-13,'窗台']];
const clips=[
  ['饭桌　 /　 童年备份','小女孩说「我不要香菜」。瓷碗碰了两下，远处的门铃才响。'],
  ['门铃　 /　 匿名访客','有人进屋，摘下围巾。「把你画的鲸鱼借给我。」窗外的车刚刚打火。'],
  ['窗台　 /　 港口底噪','两声倒车蜂鸣，第三声哑了。接着是玻璃上传来的三声敲击。']
];
function restore(s){
  const old=s.factory||{},k=seq(s.step);
  const f={};
  for(let id of ['cell','workers','tape','supper','letter','broadcast','drawing','staffNote','assisted'])f[id]=!!old[id];
  for(let id of ['memory','valves','flow','radio'])f[id]=Math.max(0,Math.min(id==='flow'?3:id==='radio'?65535:7,old[id]|0));
  for(let [id,key] of Object.entries({shipment:'diner',grid:'gantry',lift:'transfer',index:'trace',lab:'pod',freed:'relay',paired:'haul',vent:'clerk',quiet:'escape'}))
    f[id]=k>=seq(key)||s.step==='road';
  f.echo=Math.min(2,Math.max(0,old.echo|0));
  if(f.lab){f.memory=7;f.flow=3;}
  f.stamps=k>=seq('wave')||s.step==='road'?3:Math.max(0,Math.min(3,old.stamps|0));
  if(f.quiet)f.valves=7;
  if(f.grid&&!f.workers&&!f.tape)f.workers=true;
  if(Array.isArray(old.spawn)&&old.spawn.length===3&&old.spawn.every(Number.isFinite)&&Math.abs(old.spawn[0])<39&&Math.abs(old.spawn[1])<51)f.spawn=old.spawn.slice();
  return f;
}
function epilogue(f){
  return [f.workers?'夜班十二人赶上了末班车':'临时供电恢复，夜班十二人步行离厂',f.tape?'Claude 的录音已保全':'原声带已消磁',f.broadcast?'C-02 留下了自己的声音':'C-02 带走了工牌',
    '同行者　伪·Claude　 /　'+(f.supper?'第三副碗筷已预留':'新呼号「子代理」')+(f.letter&&f.drawing?'　 /　找到白塔北门暗号':f.letter?'　 /　找到第 382 张画':'')].reduce((a,b,i)=>a+(i===3?'\n':'　·　')+b);
}
function create(ctx){
  const {ui,player,run,state,opts,change,travel,talk,say,save,hurt,refresh}=ctx;
  const panel=FishWorksPanel.create(ctx),radio=ui.querySelector('#works-radio'),danger=ui.querySelector('#works-danger');
  const p=player.pos,S=()=>run.step,F=()=>run.factory;
  let command=null,ready=false,guide=null,cool=0,delay=0,elapsed=0,spoken=[],timer=0,lastGoal='',shock=false;
  let fx,guideX,guideZ,pin='';
  const active=()=>!!zones[state.zone],zInfo=()=>zones[state.zone];
  const dist=(x,z)=>Math.hypot(x-p.x,z-p.z);
  const workers=()=>F().workers;
  function status(){
    return {...F(),...fx};
  }
  function init(){
    command=null;ready=false;guide=null;spoken=[];elapsed=cool=delay=timer=0;shock=false;lastGoal='';
    pin='';
    fx={strike:-1,fall:0,radius:0,warning:false,steam:[0,0,0],scanZ:-14};
    radio.hidden=danger.hidden=true;
    return F().spawn||pos[S()];
  }
  function place(){
    if(active()&&player.onGround&&p.y<1&&player.hp>0)F().spawn=[p.x,p.z,player.yaw];
  }
  function checkpoint(){refresh();save();guide=null;cool=0;}
  function next(key){
    if(key!=='clerk')fx.strike=-1;
    pin='';
    spoken.length=0;timer=0;radio.hidden=true;
    command=null;ready=false;cool=0;guide=null;
    run.factory=restore({step:key,factory:F()});
    if(key==='escape')ctx.patrol.sleep();
    change(key);
  }
  function leave(step,label){
    travel(step,label,()=>{
      run.loot=run.defeated=0;
      delete F().spawn;run.factory=restore({step,factory:F()});
    });
  }
  function speak(who,line,seconds=4.3){spoken.push([who,line,seconds]);}
  function once(id,test,...lines){
    if(!test||(F().radio&(1<<id)))return;
    F().radio|=1<<id;for(let l of lines)speak(...l);
  }
  function prompt(){
    const f=F(),k=S();
    switch(k){
      case 'power':return '用出发前的派车单核对夜班交接。去西侧交班钟打卡。M 查看地图和线索。';
      case 'manifest':return '23:18 的冷链车停在哪一口？检查货柜。车尾那条鲸鱼少画了一笔。';
      case 'diner':return '穿过装卸口，去西侧食堂接起一直响的内线。';
      case 'line':return '中间配电台仅能保住一路供电。'+(f.cell?'已取得备用电芯，可以同时保住两路。':'可选　到东侧变电所找备用电芯。');
      case 'gantry':return '北库的路被货柜堵住了。去输送带东侧，用吊车移开货柜。';
      case 'transfer':return '从吊起的货柜下面穿过北门，进入生物样本通道。';
      case 'archive':return '抬头看看那条鲸。读取鲸落中庭的访客索引。';
      case 'trace':return '两翼顺序不限。西侧找声音 '+bits(f.memory)+'/3，东侧调冷凝液 '+f.flow+'/3。'+(f.flow<3?'沿根 → 叶 → 花，按 C 蹲下避开红线。':'回声公寓里有你家的饭桌。');
      case 'mix':return '在中央索引台按发生顺序拼回三段声音。M 可回看每段的细节。';
      case 'echo':return '跟随 Claude 的影像。靠近后按 F 取回回忆 '+F().echo+'/3。走得太远，她会停下等你。';
      case 'pod':return '北侧静养室已解锁。找到橙发女孩，回应她的敲击。';
      case 'relay':case 'vent':return (k==='relay'?'双人认证':'跨过检修桥，避开橙色喷口')+'。'+(!command?'按 Q 让子代理前往西侧，你去东侧。':ready?'子代理就位。到东侧控制台按 F。':'子代理正赶往西侧，去东侧会合。');
      case 'clerk':return f.stamps===3?'两张出厂卡都盖好了！在东侧电机组按 F 交卡。':'出厂卡 '+bits(f.stamps)+'/2。踩进地上的金圈，变红后马上离开，让点名员替你们盖章。';
      case 'haul':return '绕过舱后的冷却管，从北门带子代理撤离。';
      case 'wave':return '关闭三处排潮阀 '+bits(f.valves)+'/3，切断点名员供能。空格跳过红圈，按 Q 让子代理代关一阀。';
      case 'escape':return '去车库登车，准备过桥。'+(f.broadcast?'留言已送出。':'可选　西侧的末班车电台还能播一次。');
    }
  }
  function bits(m){return (m&1)+((m>>1)&1)+((m>>2)&1);}
  function dispatch(){
    talk([['夜班交接钟','工号？'],['大肥鱼','……临时送餐。'],
      ['夜班交接钟','迟到二十七分钟。扣款四元。你上次提出的申诉，已在十年前驳回。'],
      ['大肥鱼','我十年前还踩着凳子洗碗呢。'],
      ['派车簿　 /　 23:18','七号口。两台低温舱卸下一台，另一台随车北上。备注栏画着一条尾巴缺了一笔的蓝鲸。']
    ],()=>next('manifest'));
  }
  function inspect(i){
    if(i!==2){
      if(i===0)F().drawing=true;
      talk(i===0?[['04  /  膳食箱','十二份工餐。夹层里藏着一张写着「第十三份，不要香菜」的纸。'],['大肥鱼','背面画着一条蓝鲸，编号 381。我先收起来。要是能找到下一张……']]:
        [['09  /  返空单','退件理由写着「收件人拒绝成为空箱」。签名是 C-02。'],['大肥鱼','挺好，至少她还会写投诉信。再看七号口。']],checkpoint);return;
    }
    opts.sound('dockSignal');
    talk([['七号冷柜','咚。咚咚。箱子里只有一部缠着餐巾的对讲机。'],
      ['陌生的声音','喂？喂！外面那位，能不能别敲了？你敲一下，楼里就有个人跟着敲一下。'],
      ['大肥鱼','我没敲。'],
      ['陌生的声音','……那她醒了。去食堂，接红色内线。别让值班钟听见我的工号。']
    ],()=>next('diner'));
  }
  function phone(){
    talk([['许棠  /  夜班厨师','我叫许棠。今晚十二个人打了下班卡，钟说少了一个人。现在我们全锁在更衣室里。'],
      ['大肥鱼','第十三个人，橙色头发？'],
      ['许棠','她从来没下过楼，每晚在传菜机里塞进一张画。昨天她画了桌子，说想知道坐着吃饭是什么感觉。'],
      ['许棠','她让我把一段留言留给送饭的人。现在停了电，开门就保不住录音。'],
      ['大肥鱼','电工把备用电芯放哪儿了？'],
      ['许棠','东边变电所。那边的巡逻机可不认厨师证，我试过。']
    ],()=>next('line'));
  }
  function power(){
    const items=[['开更衣室的门','十二个人立刻脱困，许棠能关掉部分巡逻机。录音盘将断电。'],
      ['保住最后一盘录音','恢复 Claude 的留言。更衣室要等到泵站复电才会解锁。']];
    if(F().cell)items.unshift(['接上备用电芯','开门并保存留言，让许棠带夜班工人撤离。']);
    panel.circuit(()=>panel.choose('七分钟的余电','配电室  /  应急分流','去哪一路，另一侧就会断电。接通后无法撤销。',items,i=>{
      const f=F();f.workers=i!==items.length-1;f.tape=f.cell?i!==1:i===1;
      const reply=[];
      if(f.workers){ctx.patrol.sleep();reply.push(['许棠','数清了，十二个！我把饭车推到北库去了，那两台巡逻机会围着它验票。']);}
      else reply.push(['许棠','我们等你复电。反正锅里的汤还没凉。记得把她的话带出去。']);
      if(f.tape)reply.push(['Claude  /  未发送','他们教你在镜子前练习我的笑。你一笑我就知道你在骂人。很好，千万别改。'],
        ['Claude  /  未发送','如果我没赶回来，就把那天晚上真正发生的事放给送饭的人听。她能听出第三声。']);
      else reply.push(['录音盘','磁头停了。标签上写着「不要教她笑」。']);
      talk(reply,()=>next('gantry'));
    }));
  }
  function lift(){
    panel.crane(()=>talk([['货柜底部','大片的蓝鲸涂鸦从底板一直游到北门。每一条都少了半边尾巴。'],
      ['大肥鱼','小时候我把鲸鱼画在两张纸上，一张给我，一张给朋友。合起来，尾巴才是完整的。'],
      [workers()?'许棠':'更衣室内线',workers()?'那就快去。她攒了一整墙的半条鱼。':'喂？能听见吗？里面的敲击停了。']
    ],()=>next('transfer')));
  }
  function index(){
    talk([['访客索引','欢迎回家。请在左侧重演最快乐的一餐，在右侧为本次记忆降温。'],
      ['大肥鱼','为什么这张家谱上，Claude 是访客，我反倒成了……原件？'],
      ['一行小字','请勿向原件展示副本。请勿让副本看见窗外。'],
      ['玻璃后的女孩','先管哪边都行。记住，水往上走，从根到叶，再到花。别站着碰红光。']
    ],()=>next('trace'));
  }
  function progress(){
    if(F().memory===7&&F().flow===3){next('mix');speak('女孩','把那一晚按顺序放一遍。拜托，这次别让机器替我选。');}
    else checkpoint();
  }
  function collect(i){
    opts.sound(['chinaClink','roomBell','dockSignal'][i]);
    talk([clips[i],[
      ['大肥鱼','碗底有块胶布。小时候我摔坏了它，怕被发现，就贴上了一条鱼。连胶布上的气泡都一样。'],
      ['门铃背面','第 381 次训练。副本调换了访客和主人的拖鞋，拒绝扮演访客。'],
      ['大肥鱼','只有这一段是真的。老爸认得这辆车，我认得第三声没响起来的那一下。']
    ][i]],()=>{F().memory|=1<<i;progress();});
  }
  function valve(i){
    const f=F();
    if(i!==f.flow){opts.sound('pulseWarn');say('下一道是「'+intake[f.flow][2]+'」　 /　管路从根到花');return;}
    opts.sound('reloadDone');f.flow++;
    speak('冷凝花园',['根部复水。休眠者体温正在回升。','叶片展开。休眠者开始做梦。','花冠开放。梦境里出现了两个相同的人。'][i]);progress();
  }
  function tape(){
    let order=[2,0,1],picked=[];
    function choose(){
      panel.choose('那天晚上的声音','回声公寓  /  第 '+(picked.length+1)+' 段',picked.length?'已排好　'+picked.map(i=>sound[i][2]).join(' → '):'从最早的声音开始。桌上只有一只碗，门外的人还没进屋。',
        order.map(i=>[sound[i][2],clips[i][1]]),j=>{
          let i=order[j];
          if(i!==picked.length){opts.sound('pulseWarn');say(i===2?'车打火以后才开始倒车。':'门铃响之前，屋里已经有人。');return;}
          opts.sound(['chinaClink','roomBell','dockSignal'][i]);picked.push(i);order.splice(j,1);
          if(picked.length<3){choose();return;}
          opts.sound('dockSignal');
          next('echo');speak('访客索引','23:18。回放已恢复。跟着访客走，距离过远投影会等你。');
        });
    }
    choose();
  }
  function readEcho(){
    const f=F();
    const frames=[
      [['Claude  /  23:18','我有一支红笔，偷偷把轮班表改了。要是有人问起，我来这儿干什么？'],
        ['C-02  /  舱内收音','探监。'],
        ['Claude','……是教你签字。左边这行，写你自己的名字。'],
        ['C-02','我只会签她的。'],
        ['大肥鱼','实验表上我的签名，原来是她在练字。']],
      [['C-02','我要是坐上那辆车，他们就不会带你走了。反正我长得像你。'],
        ['Claude','你连我都骗不过。看到传菜口有新画，你的嘴角就会往上翘。'],
        ['Claude','我跟他们去白塔。只要他们一路盯着我，你就有时间发信。'],
        f.tape?['被保留的声音','纸张被撕成了两半。Claude 轻声说「留一半给你。出门以后的事，自己画。」']:['磁带空白','这一段随着夜班断电消失了。只看得见她把工牌翻到了背面。']],
      [['Claude','门锁上以后，把我留在电台里的两句话发出去。'],
        ['C-02','可我只记得一个号码。'],
        ['Claude','那就打那一个。她一定没睡。'],
        ['C-02','你怎么知道？'],
        ['Claude','因为每次我半夜说我饿，她都回我「巧了」。'],
        ['大肥鱼','……巧了。']]
    ];
    const lines=frames[f.echo];
    talk(lines,()=>{
      if(f.echo===2){ctx.patrol.replay(0,0,null);next('pod');opts.sound('glassTap');return;}
      f.echo++;checkpoint();
    });
  }
  function free(){
    panel.pulse(()=>talk([
      ['大肥鱼','Claude？我带你回家。'],
      ['橙发女孩','……不吃香菜。'],
      ['大肥鱼','什么？'],
      ['橙发女孩','对不起，这是我记得最清楚的一句话。你小时候也是每次一紧张，就只会说这个吗？'],
      ['大肥鱼','你怎么知道？'],
      ['伪·Claude','因为我是你的克隆体。头发染成她的颜色，声音练得像她，做梦却总回你家的厨房。'],
      ['伪·Claude','家族要拿真的 Claude 做覆写实验。你听到的是她的留言，按下发送键的是我。'],
      ['大肥鱼','那她现在在哪？'],
      ['伪·Claude','跨海桥北岸，白塔试验站。第一班渡轮靠岸前他们就会动手。'],
      ['伪·Claude','所以……知道我是假货了，还带我走吗？']
    ],()=>{next('relay');speak('伪·Claude','你还没回答我。');}));
  }
  function invite(){
    panel.choose('她在等你的回答','双人认证  /  新队员','她攥着那张空白工牌，站在离门最远的地方。',
      [['「想知道坐着吃饭是什么感觉吗？」','邀请她来家里吃一顿饭。'],['「愿意接下第一份带薪工作吗？」','给她自己的工号和一份正式的委托。']],i=>{
        F().supper=!i;
        talk(i===0?[['大肥鱼','我家饭桌不大，坐三个人刚刚好。你和 Claude 一人一边。'],
          ['伪·Claude','如果我真的去了……我想试试香菜。万一其实我喜欢呢？'],
          ['大肥鱼','成交。现在，欢迎入队，子代理。左边那台就拜托你了。']]:
          [['大肥鱼','从现在起，你是我的子代理。第一份工作，和我一起把 Claude 带回来。报酬你自己写。'],
          ['伪·Claude','四块钱。'],
          ['大肥鱼','怎么这么便宜？'],
          ['伪·Claude','这是替你讨回迟到扣款的手续费。救人的账，回来再算。']],()=>{F().staffNote=true;dispatchAlly();checkpoint();});
      });
  }
  function dispatchAlly(){
    const task={relay:[-23,-42.4],vent:[-25,32.7],clerk:[-26,2.62]}[S()];
    if(task){
      if(S()==='relay'&&!F().staffNote){invite();return;}
      if(command){say(ready?'副席已接入，到东侧按 F 确认。':'子代理正在前往副席。');return;}
      command=task;ready=false;refresh();speak('子代理',['我去西侧，别忘了你的那一半。','我接通风口，你走右边的楼梯。','我去西边接电机，你去引它盖章！'][['relay','vent','clerk'].indexOf(S())]);
    }else if(S()==='wave'){
      if(command){say('子代理正在关阀');return;}
      const id=[0,1,2].filter(i=>!(F().valves&(1<<i))).sort((a,b)=>dist(...outlets[b])-dist(...outlets[a]))[0];
      if(id===undefined)return;
      if(F().assisted){say('子代理正在干扰点名员。剩下的阀门交给你。');return;}
      const [x,z,name]=outlets[id];command=[x,z+1.8,id];ready=false;speak('子代理','我去关「'+name+'」，你盯住剩下的阀。');
    }else say('子代理正在跟随');
  }
  function sync(){
    if(!command){dispatchAlly();return;}
    if(!ready){say('副席正在接入……');return;}
    opts.sound('radioLock');
    if(S()==='relay'){
      talk([['系统','相同身份不允许同时出厂。请注销一人。'],
        ['子代理','两个「你」当然不行。我把自己填在了「随身行李」那一栏。'],
        ['大肥鱼','你最好没选易碎品。'],
        ['子代理','选了。走吧，麻烦轻拿轻放。']],()=>next('haul'));
    }else if(S()==='vent'){
      talk([['点名员','正在复核离厂人数。C-02，请回到你的容器。'],
        ['子代理','我讨厌它。每天它都说「今日无人缺勤」。其实从来没有人问我来没来。'],
        ['大肥鱼','它认得出厂卡吗？'],
        ['子代理','它总对着逃班的人盖章。你站到大厅的考勤卡上，等它抬手，赶紧让开。'],
        ['大肥鱼','让它亲手批准我们下班。行，我来。']],()=>next('clerk'));
    }else{
      talk([['子代理','它认了两张卡，却反锁了三个排潮阀。能用我的工号骗开一次，剩下的交给你。'],
        ['点名员','考勤异常。启用清场波。'],
        ['子代理','红圈贴地过来时跳起来。按 Q，我去关离你最远的一个。']
      ],()=>{elapsed=0;next('wave');});
    }
  }
  function outlet(i,agent=false){
    let f=F();
    if(f.valves&(1<<i))return;
    if(command&&command[2]===i){command=null;ready=false;}
    if(agent)f.assisted=true;
    f.valves|=1<<i;opts.sound('reloadDone');
    if(f.valves!==7){speak(agent?'子代理':'大肥鱼',outlets[i][2]+'停了。还有 '+(3-bits(f.valves))+' 个！',2.8);checkpoint();return;}
    fx.radius=0;fx.warning=false;danger.hidden=true;
    talk([['点名员','未响应……C-02……最后一次……'],
      ['子代理','到。'],
      ['点名员','……今日全员到齐。辛苦了，明天见。'],
      ['子代理','不会再见了。'],
      [workers()?'许棠':'更衣室内线',workers()?'十二个人都上车了。车库西边的电台还能播最后一次，要不要给她留句话？':'门开了！我们得走回去。别等我们，车库还有一部能发信的电台。']
    ],()=>next('escape'));
  }
  function send(){
    talk([['子代理','喂，Claude。今天我第一次上班，第一次下班，第一次听到他们喊我的名字。'],
      ['子代理',F().supper?'她说饭桌能坐三个人。你得回来，我不想第一天就吃两份。':'我赚了四块钱。等你出来，一人一半。'],
      ...(F().letter&&F().drawing?[['子代理','等一下，画背面这个号码……她留了另一条线。试试敲三下。'],['白塔  /  洗衣房','烘干机转了三圈。有人在等它停。']]:[]),
      ['远处的电台','……咚。咚咚。'],
      ['大肥鱼','你听见了吧。她还在等我们。']
    ],()=>{F().broadcast=true;checkpoint();});
  }
  function drive(){
    const f=F();
    talk([['子代理','我负责认路。你……有驾照吧？'],
      ['大肥鱼','你要不要先系一下安全带？'],
      [f.tape?'Claude  /  录音尾声':'子代理',f.tape?'还有，我也不喜欢香菜。那是她们教我说的。':'离开这里，我就可以自己挑喜欢的东西了，对吧？'],
      ['梁文峰  /  电台','大肥鱼，听得见吗？别急着回话。你们两个，都要平安回来。','night-safe'],
      ['大肥鱼',f.supper?'爸，给我们留三双筷子。香菜单放。':'爸，我雇了个子代理。你那张迟到罚单，找她报销。']
    ],()=>leave('road','北上　 /　 白塔试验站'));
  }
  function tasks(){
    const f=F(),out=[],add=(x,z,name,action,r=2.53,extra=false)=>out.push({x,z,name,action,r,extra,dist:dist(x,z)});
    switch(S()){
      case 'power':add(-31,37,'夜班交接钟',dispatch);break;
      case 'manifest':
        [23,-23,0].forEach((x,i)=>add(x,26.3,['07 冷链','04 膳食','09 返空'][i],()=>inspect([2,0,1][i]),3.15,i>0));break;
      case 'diner':add(-30,-8,'接听内线',phone);break;
      case 'line':
        add(0,-9,'分配电力',power);
        if(!f.cell)add(33,-10,'取备用电芯',()=>{f.cell=true;opts.sound('pickupAmmo');checkpoint();speak('许棠','电芯还亮着？那就两个都选！我去叫醒大伙儿。');},2.55,true);
        break;
      case 'gantry':add(27,-32,'操作吊车',lift);break;
      case 'transfer':add(0,-48,'前往保育所',()=>leave('archive','七号厂　 /　 回声公寓'));break;
      case 'archive':add(0,23,'访问索引',index);break;
      case 'trace':
        sound.forEach(([x,z,s],i)=>{if(!(f.memory&1<<i))add(x,z,'采集 · '+s,()=>collect(i));});
        intake.forEach(([x,z,s],i)=>{if(i>=f.flow)add(x,z,'冷凝 · '+s,()=>valve(i),2.56,i!==f.flow);});break;
      case 'mix':add(0,23,'重排声音',tape);break;
      case 'echo':{
        const e=ctx.patrol.echo;
        const a=e?e.rig.root.position:{x:track[f.echo][0],z:track[f.echo][1]};
        const [x,z]=track[f.echo+1];
        if(Math.hypot(x-a.x,z-a.z)<.07)add(x,z,'听回忆',readEcho,3.4);
        else if(dist(a.x,a.z)>7.6&&dist(x,z)>6)add(a.x,a.z,'靠近影像',null,0);
        else add(x,z,'跟随影像',null,0);
        break;
      }
      case 'pod':add(0,-35,'回应敲击',free,4.03);break;
      case 'relay':add(23,-44,'双人认证',sync);break;
      case 'haul':add(0,-49,'穿过气闸',()=>leave('vent','七号厂　 /　 最后一次点名'));break;
      case 'vent':add(29,31,'接通引潮机',sync);break;
      case 'clerk':
        if(f.stamps===3)add(26,1,'提交出厂卡',sync);
        else cards.forEach((x,i)=>{if(!(f.stamps&(1<<i)))add(x,2,'踩入考勤卡',null,0);});
        break;
      case 'wave':
        outlets.forEach(([x,z,s],i)=>{if(!(f.valves&1<<i))add(x,z,'关闭 · '+s,()=>outlet(i),2.57,command&&command[2]===i);});break;
      case 'escape':
        add(0,-45,'登上接应车',drive,3.62);
        if(!f.broadcast)add(-29,-33,'发一条留言',send,2.67,true);
        break;
    }
    if(state.zone==='port'&&f.shipment&&!f.drawing)add(-23,26.3,'第 381 张画',()=>inspect(0),3.15,true);
    if(state.zone==='vault'&&f.index&&!f.letter)
      add(-32,-39,'空舱的便签',()=>talk([['Claude 留下的字条','第 382 次，今天她在鲸鱼尾巴上多画了一笔。问她为什么，她说想给鱼做一把椅子。'],
        ['背面','如果有人想带她走，千万别替她决定她喜欢什么。哪怕只是一棵香菜。'],
        ...(f.drawing?[['两张画叠在一起','半边尾鳍和小椅子的靠背拼出一个门牌号。下方是一行歪歪扭扭的字。「白塔北门，洗衣房，三下。」']]:[])],()=>{f.letter=true;checkpoint();}),3.7,true);
    return out;
  }
  function near(){
    let task=tasks().filter(t=>t.action&&t.dist<=t.r).sort((a,b)=>a.dist-b.dist)[0];
    if(task)task.label='F　'+task.name;
    return task;
  }
  const goal=()=>{
    const list=tasks(),chosen=list.find(t=>t.name===pin);
    if(chosen)return chosen;
    pin='';
    return list.filter(t=>!t.extra).sort((a,b)=>a.dist-b.dist)[0]||list[0];
  };
  function routeChoice(dir){
    const list=tasks(),current=goal();
    if(!list.length||!current)return;
    const i=list.findIndex(t=>t.name===current.name);
    pin=list[(i+dir+list.length)%list.length].name;
    guide=null;
  }
  function target(){
    let t=goal();
    if(!t)return [p.x,p.z,'等待子代理'];
    if(t.dist<5.86)return [t.x,t.z,t.name,t.z===31?2.8:2];
    if(!guide||dist(guideX,guideZ)>2.25||cool<=0||lastGoal!==t.name||Math.hypot(guide[0]-p.x,guide[1]-p.z)<1.45){
      let path=ctx.world.props.factory.nav.path(p,t);
      const a=path.find(v=>dist(v.x,v.z)>1.55);
      lastGoal=t.name;cool=.38;
      guide=a&&Math.hypot(t.x-a.x,t.z-a.z)>t.r+.55?[a.x,a.z,'前往 '+t.name,1.46+floor(a.z)]:[t.x,t.z,t.name,2+floor(t.z)];
      guideX=p.x;guideZ=p.z;
    }
    return guide;
  }
  function floor(z){return state.zone==='pump'?deck(z):0;}
  function book(page){
    let f=F(),log=[],title=['行动地图','第十三份饭','被借走的一晚','随身行李'][page];
    const add=(a,b)=>log.push('<div><b>'+a+'</b>'+b+'</div>');
    let drawing='';
    if(!page){
      const nav=ctx.world.props.factory.nav,t=goal(),path=t?nav.path(p,t):[];
      drawing='<div class="works-map"><svg viewBox="-41 -53 82 106">'+
        opts.obstacles.filter(b=>b.kind==='chapter'&&b.min.y<1.72&&b.max.y>.21&&(b.max.x-b.min.x<79||b.max.y>1)).map(b=>'<rect fill="#35516b" x="'+b.min.x+'" y="'+b.min.z+'" width="'+(b.max.x-b.min.x)+'" height="'+(b.max.z-b.min.z)+'"/>').join('')+
        '<polyline points="'+[[p,...path].map(v=>v.x+','+v.z).join(' ')]+'" stroke="#8affeb" stroke-width=".61" fill="none" stroke-dasharray="1.7,1.2"/>'+
        tasks().map(a=>'<circle r="1.62" fill="'+(a.extra?'#b2a2ff':'#ffce73')+'" cx="'+a.x+'" cy="'+a.z+'"/>').join('')+
        (command?'<circle r="2.1" stroke="#71ddf6" fill="none" cx="'+command[0]+'" cy="'+command[1]+'"/>':'')+
        '<path fill="#52f2eb" transform="translate('+p.x+' '+p.z+') rotate('+(-player.yaw*180/Math.PI)+')" d="M0 -3L2 2L0 1L-2 2Z"/></svg>';
      add(zInfo().title,prompt());add('标记','青色箭头是你，金色圆点是目标，紫色圆点可调查。虚线跟随当前路线。');
      if(t)add((pin?'已标记':'下一站')+(t.extra?'　 /　调查':''),t.name+'　约 '+Math.ceil(path.reduce((n,v,i)=>n+Math.hypot(v.x-(path[i-1]||p).x,v.z-(path[i-1]||p).z),0))+' 米');
      if(tasks().length>1)add('切换目标','<button data-code="KeyW">W 上一个</button>　<button data-code="KeyS">S 下一个</button>');
    }else if(page===1){
      add('23:18  /  冷链车','两台舱，七号口。抵达后只卸了一台。');
      if(f.shipment)add('七号口','蓝鲸印记缺了半边尾巴。空舱里藏了一部对讲机。');
      if(f.drawing)add('第 381 张画','膳食箱里的半条鲸鱼。角落上有压痕，像是什么东西叠在上面写过字。');
      if(seq(S())>=seq('line'))add('许棠','夜班十二人，第十三份饭是给一个从没下楼的女孩。备用电芯在东边。');
      if(f.grid)add('停电的七分钟',(f.workers?'更衣室已开，许棠调走了巡逻机。':f.quiet?'泵站已复电，夜班人员获救。':'更衣室等泵站复电。')+(f.tape?'录音已保存。':'只剩下磁带的标签。'));
    }else if(page===2){
      clips.forEach(([s,line],i)=>{if(f.memory&(1<<i))add(s,line);});
      if(f.lab)add('回放','真正的 Claude 随车去了白塔，她留下两句录音，女孩用电台把它们送到你家。');
      if(f.letter)add('第 382 次',f.drawing?'两张画合在一起，读出「白塔北门，洗衣房，三下」。':'她想给鲸鱼做一把椅子。');
    }else{
      if(f.freed)add('伪·Claude','大肥鱼的克隆体。求救信号是她发的，Claude 替她留了电台。');
      if(f.staffNote)add('入队条件',f.supper?'一张空椅子，外加一碟香菜。':'讨回四块钱的迟到罚款。');
      if(f.quiet)add('最后一次点名','C-02 亲口答了「到」。所有人都可以下班了。');
      if(f.stamps)add('夜班出厂卡','已盖章 '+bits(f.stamps)+' / 2。夜班钟承认两个人都来过。');
      if(f.broadcast)add('跨海桥北岸','咚。咚咚。有人在等我们。');
    }
    return {title,note:'第三幕　 /　'+zInfo().title+'　·　'+steps[seq(S())][2],body:drawing+'<div class="works-log">'+(log.join('')||'还没有找到相关记录。')+'</div>'+(drawing?'</div>':'')};
  }
  function audit(dt){
    const f=F();
    if(!command)dispatchAlly();
    if(fx.strike<0){
      for(let i=0;i<2;i++)if(!(f.stamps&(1<<i))&&dist(cards[i],2)<1.94){
        fx.strike=i;fx.fall=1.67;opts.sound('pulseWarn');
        break;
      }
    }
    const i=fx.strike;
    if(i<0)return '';
    fx.fall-=dt;
    if(fx.fall>0)return dist(cards[i],2)<2.47?'落章倒计时  '+fx.fall.toFixed(1)+' s　 /　离开红圈！':'已锁定　 /　保持距离';
    if(!(f.stamps&(1<<i))){
      opts.sound('clockStrike');
      if(dist(cards[i],2)<2.47)hurt(21);
      if(state.modal)return '';
      f.stamps|=1<<i;
      speak('子代理',f.stamps===3?'两张都盖好了！用东边的电机把卡送进去。':i?'我的出厂卡！再去东边帮你盖一张。':'工号 001，准予下班。轮到我啦。');
      checkpoint();
    }
    if(fx.fall<-.95)fx.strike=-1;
    return '';
  }
  function update(dt){
    if(!active())return;
    panel.update(dt);
    if(state.modal){radio.hidden=danger.hidden=true;return;}
    const f=F(),k=S();
    elapsed+=dt;cool-=dt;delay-=dt;timer-=dt;
    if(!radio.hidden&&timer<=0)radio.hidden=true;
    if(spoken.length&&timer<=0){
      const [who,line,duration]=spoken.shift();
      radio.innerHTML='<b>'+who+'</b>'+line;timer=duration;radio.hidden=false;
    }
    let warn='';
    if(state.zone==='port'){
      once(0,k==='power'&&elapsed>1,['夜班广播','别忘了打下班卡。没有打卡的人将继续上班，直到被证明不存在。']);
      once(1,k==='diner'&&p.z<16,['更衣室内线','嘟——嘟——喂？食堂电话旁有人吗？']);
      once(2,k==='line'&&p.x>13,['许棠','变电所在东边，找最里面那台还亮着的小机器。']);
      once(3,k==='gantry'&&p.z< -16,['大肥鱼','这么多空箱子，他们到底试过多少次？']);
    }else if(state.zone==='vault'){
      if(k==='echo')ctx.patrol.replay(dt,elapsed,track,f.echo);
      once(4,k==='archive'&&p.z<40,['访客索引','玻璃缸里禁止投食。尤其禁止投喂晚饭。']);
      once(5,k==='trace'&&p.x< -11&&p.z<15,['大肥鱼','厨房是我家的。可我家窗户外面……没有这堵墙。']);
      once(6,k==='trace'&&p.x>11&&p.z<15,['女孩','蹲下！跟在红光后面。']);
      once(7,k==='pod'&&p.z< -20,['C-02','咚。咚咚。']);
      fx.scanZ=Math.sin(elapsed*.61)*14;
      if(f.index&&f.flow!==3&&p.x>10&&p.z<15&&p.z>-16){
        const d=Math.abs(p.z-fx.scanZ);
        if(!opts.crouched()&&d<4.5)warn='扫描临近　 /　C 蹲下';
        if(!opts.crouched()&&d<.48&&delay<=0){delay=1.6;hurt(12);}
      }
    }else{
      once(8,k==='vent'&&elapsed>1,['子代理','中间那排橙灯一亮就要喷蒸汽，走外沿。']);
      if(!f.vent){
        for(let i=0;i<3;i++){
          const a=(elapsed+i*1.39)%4.66;
          if(a>=1&&a<1+dt&&dist(14+i*7,35)<9)opts.sound('steamValve');
          fx.steam[i]=a<1?1:a<2.24?2:0;
          const d=dist(14+i*7,35);
          if(d<5&&a<2.24)warn='蒸汽喷口　 /　绕开亮圈';
          if(d<1.59&&a>=1&&a<2.24&&delay<=0){delay=1;hurt(15);}
        }
      }else fx.steam.fill(0);
      if(k==='clerk')warn=audit(dt);
      if(k==='wave'){
        const period=(f.workers?7.4:6.5)-bits(f.valves)*.33,a=elapsed%period;
        if(a>=1.62&&a<1.62+dt)opts.sound('clockStrike');
        fx.warning=a<1.62;
        if(fx.warning){warn='清场波蓄力　 /　跳过红圈';shock=false;}
        fx.radius=fx.warning?0:(a-1.62)*10.4;
        const d=dist(0,-7)-fx.radius;
        if(!fx.warning&&!shock&&Math.abs(d)<3.5)warn='空格　 /　起跳';
        if(!fx.warning&&!shock&&d<.47&&d>-.75){
          if(p.y<.39)hurt(17);shock=true;
        }
      }
    }
    danger.hidden=!warn||!!state.modal;if(warn)danger.textContent=warn;
    if(state.modal)return;
    const reached=ctx.patrol.companion(dt,elapsed,f.freed,command);
    if(command&&reached&&!ready){
      if(k==='wave'){outlet(command[2],true);return;}
      ready=true;refresh();if(k!=='clerk')speak('子代理','西侧就位，轮到你了。',2.7);
    }
  }
  function key(code){
    if(state.modal==='works')return panel.key(code);
    if(code==='KeyM'){panel.journal(book,routeChoice);return true;}
    if(code==='KeyQ'&&F().freed){dispatchAlly();return true;}
    return false;
  }
  return {active,init,status,place,prompt,near,target,update,key,dispose(){panel.dispose();radio.hidden=danger.hidden=true;}};
}
function deck(z){
  const a=Math.abs(z-32);
  return a<=6.01?.826:Math.max(0,.1652*(4-Math.floor((a-6.01)/.64)));
}
root.FishFoundry={zones,steps,zone,restore,epilogue,create,deck};
})(window);
