/* =========================================================================
 * 3D 射击 · 蓝色肥鱼大作战
 * 单文件游戏逻辑（Three.js r159，UMD 本地化，classic script）
 * 依赖：lib/three.min.js、assets/fish-texture.js、js/art.js（离线美术与资源管理）
 * ========================================================================= */
(function () {
'use strict';

// ---------------------------------------------------------------- 配置
var CFG = {
  walkSpeed: 6.0,          // 玩家移动速度 m/s
  jumpSpeed: 9.2,          // 跳跃初速（可跳上 1.65 米的双叠箱）
  gravity: -21,            // 重力
  eyeHeight: 1.7,          // 眼睛高度
  playerRadius: 0.45,      // 玩家碰撞半径
  shootInterval: 0.16,     // 射击间隔（射速）
  shootRange: 200,         // 最大射程
  fishCount: 6,            // 场上肥鱼数量（>=3）
  // ---- 波次与阶段系统 ----
  waveBaseCount: 6,        // 第 1 阶段每波敌人数量
  waveCountPerStage: 2,    // 每升一阶段，每波额外敌人数量
  wavePrepareTime: 2.2,    // 波次提示到出怪的时间（秒）
  waveRestTime: 4.5,       // 清波后的喘息时间（秒）
  // ---- 特殊敌人参数 ----
  bomberChargeSpeed: 7.2,    // 自爆鱼冲锋速度（m/s）
  bomberTriggerRange: 2.0,   // 启动自爆的距离（米，爬行者式：贴近后点火）
  bomberFuseTime: 3.0,       // 引信时长（秒）：点火后定身 3 秒再爆
  bomberDetectRange: 14.0,   // 索敌范围（米）：玩家在此范围内触发红屏警告
  bomberMinSpawnDist: 12,    // 自爆鱼出生时距玩家的最小距离（米）
  bomberFatalRange: 1.0,     // 自爆致命范围：1 米内
  bomberBlastRange: 5.0,     // 自爆波及范围：1~5 米
  shieldFishHp: 3,           // 护盾鱼：护盾可承受的子弹数（破盾后才受伤）
  healerInterval: 2.4,       // 治疗鱼：治疗间隔（秒）
  healerAmount: 1,           // 治疗鱼：每次回复的生命值下限
  healerHealPercent: 0.18,   // 治疗鱼：每次按目标生命上限的百分比回复（取两者较大值）
  healerRange: 2.4,          // 治疗鱼：治疗生效距离
  splitterJumpHeight: 1.7,   // 分裂鱼：跳跃高度（米）
  splitterJumpPeriod: 0.8,   // 分裂鱼：跳跃周期（秒）
  splitterSpawnCount: 2,     // 分裂鱼：死亡分裂出的小鱼数量
  bomberDamageClose: 100,    // 1 米内基础伤害
  bomberDamageFar: 50,       // 1~5 米基础伤害
  bossEveryWaves: 5,       // 每清理 N 波刷新一次 Boss
  bossesPerStage: 4,       // 每击杀 N 次 Boss 升一个阶段（阶段 5 在第 16 只 Boss 出现）
  rewardsPerBoss: 2,       // 每击败一只 Boss 获得的强化次数（两次三选一）
  maxStage: 5,             // 阶段上限（共 5 阶段）
  fishSize: 2.0,           // 肥鱼贴图平面宽度（米）
  fishHitRadius: 0.85,     // 命中判定球半径
  fishBaseY: 1.4,          // 肥鱼悬浮基准高度
  fishPatrolSpeed: 2.2,    // 巡逻速度
  fishChaseSpeed: 4.4,     // 追击基础速度
  fishChaseBonus: 2.0,     // 随击杀数增加的速度上限
  fishSpeedMul: 1.5,       // 近战怪速度倍率（远程射手鱼 = 1.0 保持原速）
  fishRangedChance: 0.5,   // 敌人生成时成为远程射手鱼的概率
  rangedFireInterval: 0.5, // 射手鱼射击间隔（每秒 2 发）
  rangedDamageMin: 7,      // 射手子弹伤害随机下限
  rangedDamageMax: 12,     // 射手子弹伤害随机上限
  rangedBulletSpeed: 9,    // 射手子弹飞行速度（m/s）
  fishDetectRange: 18,     // 发现玩家距离
  fishLoseRange: 30,       // 丢失玩家距离
  fishAttackRange: 2.1,    // 历史配置；当前近战伤害不读取它，改用真实刀刃接触。
  fishDamageMin: 15,       // 每次攻击伤害随机下限
  fishDamageMax: 25,       // 每次攻击伤害随机上限
  fishAttackInterval: 1.15,// 攻击间隔
  fishRespawnTime: 4.5,    // 死亡后重生时间
  graceTime: 3.0,          // 开局热身时间（秒），期间肥鱼不会主动发现玩家
  // 弹药：实际数值见 WEAPONS（每枪弹夹/备弹）与 MAG_TIERS（扩容档位），此处不再重复定义
  // 补给物品
  healthPack: 10,          // 血量补给量
  itemIntervalMin: 8,      // 物品生成间隔下限（秒）
  itemIntervalMax: 12,     // 物品生成间隔上限（秒）
  itemMax: 4,              // 场上物品数量上限
  // 弹药箱：拾取后两把枪各补「一个弹夹容量」
  // 出现概率见 ammoBoxChance()：满弹 0% / 剩余≥25% 最多 30% / 剩余<25% 必出
  itemAmmoChanceRange: 0.30,  // 剩余 ≥25% 时的概率上限
  // Boss（超级蓝色大肥鱼）
  bossInterval: 30,        // Boss 生成判定间隔（秒）
  bossChance: 0.5,         // 每次判定的生成概率
  bossMissGuarantee: 3,    // 连续 N 次未刷出后保底必定刷出
  bossHp: 15,              // Boss 需要被命中的子弹数
  bossSizeMul: 3,          // Boss 体型倍率
  bossSpeedMul: 1.2,       // Boss 速度倍率
  bossBallSpeed: 7.0,      // 火箭筒炮弹飞行速度（m/s）
  bossBallTurn: 0.6,       // 炮弹弱跟踪转向速率（rad/s，玩家移动可轻微偏转轨迹）
  bossBallGroundFalloff: 0.9, // 落地/撞墙爆炸威力系数（降低 10%）
  bossShellDestroyHits: 3, // 玩家击毁炮弹所需命中的子弹数
  bossShellRadius: 2.0,    // 炮弹爆炸半径（落地爆 / 空爆）
  bossShootInterval: 2.2,  // Boss 射击间隔（秒）
  bossBallDamage: 25,      // 小球命中伤害
  magDropChance: 0.32,     // 击杀特殊敌人时掉落扩容弹夹的概率
  // ---- Boss 变体参数（按阶段切换类型）----
  bossChargeSpeed: 15,       // 狂暴冲锋鱼：冲锋速度（米/秒）
  bossChargeDamage: 30,      // 狂暴冲锋鱼：冲撞伤害
  bossChargeInterval: 4.5,   // 狂暴冲锋鱼：两次冲锋的间隔
  bossChargeTime: 1.0,       // 狂暴冲锋鱼：单次冲锋持续
  bossSummonInterval: 6.0,   // 召唤祭司鱼：召唤间隔
  bossSummonCount: 3,        // 召唤祭司鱼：每次召唤数量
  bossBarrageInterval: 3.2,  // 重炮台鱼：齐射间隔
  bossBarrageSpread: 0.15,   // 重炮台鱼：三连炮角度偏移（弧度）
  bossSplitCount: 3,         // 分裂母鱼：半血分裂的小怪数量
  bossShootInterval: 2.2,  // Boss 射击间隔（秒）
  bossScore: 50,           // 击败 Boss 得分
  // 手榴弹
  nadeStartCount: 1,       // 开局手雷数量
  nadeRadius: 4.0,         // 爆炸伤害半径（米）
  nadeDamageMin: 5,        // 爆炸伤害随机下限
  nadeDamageMax: 10,       // 爆炸伤害随机上限
  nadeBossBonusMax: 3,     // 击败 Boss 奖励手雷上限（1~N 个）
  // 连杀评级
  comboDecayTime: 2.0,     // 无击杀的衰减时长（秒）：每过 2 秒连杀降一级，D 级再降即消失
  comboRanks: ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'], // 评级从低到高（索引 0~6）
  comboRankPoints: [1, 2, 3, 4, 5, 6, 7], // 各评级所需累计连杀点数（普通鱼 +1 / Boss +5）
  comboFishPoints: 1,      // 击杀普通鱼/射手鱼的连杀点数
  comboBossPoints: 5,      // 击败 Boss 的连杀点数（更快提升评级）
  // ===== 局内强化（无尽模式专属：击杀 Boss 后 3 选 1，独立不继承） =====
  upgradeMaxLevel: 8,         // 每种奖励技能最高等级
                              // 核心 5 项 = 40 次强化，配合每 Boss 2 次 ≈ 第 20 只 Boss 通关
                              // （原来 10 级 / 每 Boss 1 次 = 需要 50 只 Boss ≈ 250 波，实际不可达）
  upgradeDmgPerLevel: 1,      // （1）子弹伤害：每级 +L 点
  upgradeRefundChance: 0.10,  // （2）击杀后 10% 概率恢复子弹
  upgradeRefundPerLevel: 2,   // （2）每级恢复量 +2 颗（L 级回 2L 颗）
  upgradeHealChanceBase: 0.05,// （3）击杀后 5% 概率恢复 10 生命（每级 +1%）
  upgradeHealChanceInc: 0.01,
  upgradeHealAmount: 10,
  upgradeNadeChanceBase: 0.01,// （4）击杀后 1% 概率获得手雷（每级 +1%）
  upgradeNadeChanceInc: 0.01,
  upgradeSpeedPerLevel: 0.05, // （5）速度每级 +5%（L 级 +5L%）
  // ---- 扩展技能（V0.4.1 新增 6 项：让三选一真正有构筑感） ----
  upgradeMagPerLevel: 3,      // 扩容弹匣：弹匣容量每级 +3
  upgradeCritPerLevel: 0.05,  // 致命打击：暴击率每级 +5%（暴击伤害 ×2）
  upgradeCritMul: 2.0,        // 暴击伤害倍率
  upgradeNadeDmgPerLevel: 3,  // 高爆手雷：伤害每级 +3
  upgradeNadeRadiusPerLevel: 0.25, // 高爆手雷：半径每级 +0.25 米
  upgradeArmorPerLevel: 1,    // 护甲强化：护甲层数上限每级 +1
  upgradeVampirePerLevel: 0.5,// 杀戮汲取：每次击杀回血每级 +0.5
  // ===== 敌人成长（每击杀一次 Boss 后增强） =====
  enemyHpMax: 10,             // 小怪血量上限（初始 1，每 Boss +1）
  enemyAtkGrowAtHp: 10,       // 小怪血量达到 10 后，每 Boss 攻击力 +1
  meleeDmgMax: 50,            // 近战小怪攻击力上限（基础 15~25）
  rangedDmgMax: 30,           // 射手小怪子弹攻击力上限（基础 7~12）
  bossHpPerBoss: 5,           // 下个 Boss 血量 +5（上限 100）
  bossHpMax: 100,
  bossBallDmgPerBoss: 2,      // Boss 炮弹伤害 +2（上限 60）
  bossBallDmgMax: 60,
  fishCapGrowRate: 0.05,      // 小怪生成速率每 Boss +5%（场上数量上限）
  // ===== 护甲道具（防御） =====
  armorInterval: 10,          // 每 10 秒判定一次生成
  armorChance: 0.25,          // 25% 概率生成护甲道具
  armorPerPick: 2,            // 每层护甲防御力（每拾取一次护甲 = 1 层，每层减免 2 点伤害）
  armorMaxStacks: 15,         // 护甲层数上限（15 层 = 30 点减免，满层后不再生成）
  bgmVolume: 0.18,         // 背景音乐音量（小音量，避免盖过射击音效）
  bossMusicVolume: 0.12,   // Boss 战斗曲峰值音量（明显低于射击音效，不抢戏）
  bossMusicFadeIn: 1.2,    // Boss 战曲淡入时长（秒）：声音从小到大
  bossMusicFadeOut: 0.5,   // Boss 击杀后淡出时长（秒）：声音匀速降为 0
  menuMusicVolume: 0.18,   // 开始界面/选关界面音乐音量
  menuMusicFadeOut: 0.5,   // 进入游戏后菜单曲淡出时长（秒）
  pickupRadius: 1.4,       // 拾取距离（米）
  arena: 45,               // 活动区域半边长（沙漠城，约 90x90 米）
  spawnPoint: [0, 40],     // 玩家出生点（地图南侧）
  // Boss 固定出生点（四个空旷区域：A点广场 / B点广场 / 中央北空地 / 东南空地）
  bossSpawnPoints: [[-38, -30], [38, -30], [0, -22], [30, 30]],
  maxHp: 100,
};

// ---------------------------------------------------------------- 小工具
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

// ---------------------------------------------------------------- 全局状态
var scene, camera, renderer, clock;
var state = 'menu';            // menu | playing | paused | gameover
var time = 0;                  // 游戏累计时间（秒）
var score = 0, kills = 0;
var player = {
  pos: new THREE.Vector3(CFG.spawnPoint[0], 0, CFG.spawnPoint[1]),
  velY: 0, onGround: true,
  motion: new THREE.Vector3(), // collision-resolved movement, used by thrown items
  yaw: 0, pitch: 0,
  hp: CFG.maxHp,
};
// 摄像机打击反馈：受击抖动 / 跳跃摆动 / 落地回正 / 行走晃动
var camFx = { shake: 0, sway: 0, swayT: 0, land: 0, landT: 0, lastLandV: 0, walk: 0, walkT: 0, lastX: 0, lastZ: 0, fire: 0, fireT: 0 };
var keys = Object.create(null);
var fireHeld = false;
var shootCd = 0, hurtCd = 0, stepTimer = 0;
var weaponSwitch = null; // 收枪 / 换装 / 举枪共用一个攻击锁，暂停时冻结。
var killMedal = { chain: 0, streak: 0, window: 0, life: 0, serial: 0 };
// 受伤无敌帧按来源分组：近战 / 远程 / 爆炸各算各的 ——
// 否则 A 怪的伤害会屏蔽 B 怪（例如刚被咬过时，自爆鱼的 100 点核弹伤害会被整发吞掉）
var hurtCdByKind = { melee: 0, ranged: 0, blast: 0 };

/** 根据攻击方式判定伤害来源类型（用于分组无敌帧） */
function hurtKindOf(src) {
  var atk = (src && src.atk) ? String(src.atk) : '';
  if (atk.indexOf('爆炸') >= 0 || atk.indexOf('自爆') >= 0) return 'blast';
  if (atk.indexOf('子弹') >= 0 || atk.indexOf('射击') >= 0) return 'ranged';
  return 'melee';
}
var playingTime = 0;              // 本局游戏进行时长（秒）
var ammo = { mag: 0, reserve: 0, magSize: 7, reloading: false, reloadTimer: 0 };  // magSize 由 magSizeNow() 按武器与扩容等级维护
var items = [];                    // 补给物品 { mesh, type: 'ammo'|'health', phase }
var itemTimer = 0;
var boss = null;                   // Boss { mesh, hp, maxHp, baseY, phase, fireTimer, hurt }
var bossShots = [];                // Boss 黄色小球 { mesh, vel, life }
var bossTimer = CFG.bossInterval;
var bossMisses = 0;                // 连续未刷出计数（保底机制）
var firstBossPending = true;       // 首个 30 秒判定必定刷出
var grenades = [];                 // { mesh, pos, vel, fuse, sleeping, bounces }
var grenadeAction = null;          // cook / recover; shares the weapon action lock
var fishBullets = [];              // 射手鱼子弹 { mesh, vel, life }
var combo = { score: 0, rank: -1, timer: 0 };  // 连杀评级：score=连杀点数, rank=评级索引(-1 无), timer=衰减剩余秒
// ===== 局内强化与成长（无尽模式专属） =====
// 技能等级 0~10：5 项核心（通关判定只看核心）+ 6 项扩展（提供构筑多样性）
var upgrades = {
  dmg: 0, refund: 0, heal: 0, nade: 0, speed: 0,
  crit: 0, pierce: 0, nadedmg: 0, armorup: 0, vampire: 0,
}; // 旧注释：dmg=子弹伤害, refund=回弹, heal=回血, nade=掉雷, speed=速度）
var upgradesAllMax = false;      // 缓存：技能全部满级（仅在技能等级变化时检测一次，击杀 Boss 时直接读取，零帧开销）
var bossKillCount = 0;         // 本局已击杀 Boss 数（驱动敌人成长与阶段推进）

// ---- 波次系统状态 ----
var wave = {
  number: 0,           // 当前波次编号（1 起）
  state: 'prepare',    // prepare 准备 | fighting 战斗中 | cleared 已清空 | boss Boss 战
  timer: 0,
  total: 0,            // 本波敌人总数
};
var stageShown = 1;    // 已播报过的阶段（用于阶段提升提示）

// 各阶段解锁的特殊敌人（阶段 2 起每种 2 个，依次解锁）
var STAGE_ENEMIES = ['bomber', 'shield', 'healer', 'splitter'];
var ENEMY_LABEL = { bomber: '自爆鱼', shield: '护盾鱼', healer: '治疗鱼', splitter: '分裂鱼', normal: '常规鱼' };
var rewardOptions = null;
var rewardRoundsLeft = 0;   // 当前 Boss 剩余的强化选择次数（每只 Boss rewardsPerBoss 次）      // 当前奖励窗口可选项 [{id, name, ico, lv, desc, next}]

var enemyHpNow = 1;            // 当前小怪血量（随 Boss 击杀增长，≤10）
var meleeAtkBonus = 0;         // 近战小怪攻击加成（血量到 10 后增长）
var rangedAtkBonus = 0;        // 射手小怪子弹攻击加成
var bossHpNext = 15;           // 下一只 Boss 血量（15 起每 Boss +5）
var bossBallDmgNow = 25;       // Boss 炮弹伤害（25 起每 Boss +2）
var fishCapNow = 6;            // 小怪生成速率对应场上数量上限（6 起 ×1.05^Boss）
var armorStacks = 0;           // 护甲层数（每层减 2 所受伤，上限 15）
var armorTimer = CFG.armorInterval; // 护甲生成判定倒计时
// ===== 开发者模式 =====
var debugMode = false;           // 开发者模式开关（秘技 WWSSAADDBABA 切换）
var saveMaxHp = 100;             // 进入开发者模式前的生命上限备份
var debugHealTimer = 0;          // 每 5 秒回血计时
var debugLogs = [];              // Debug 消息 { el, born }
var DEBUG_SEQ = ['KeyW', 'KeyW', 'KeyS', 'KeyS', 'KeyA', 'KeyA', 'KeyD', 'KeyD', 'KeyB', 'KeyA', 'KeyB', 'KeyA'];
var debugKeyBuf = [];            // 秘技按键缓冲
var debugKeyFirst = 0;           // 秘技首键时间（真实时间）
var killSeq = ['KeyK', 'KeyI', 'KeyL', 'KeyL'];  // 开发者模式自毁秘技（4 秒内按完）
var killBuf = [];                // KILL 按键缓冲
var killFirst = 0;               // KILL 首键时间
var cheatMusicOn = false;        // 作弊被抓搞怪音乐循环开关
var cheatMusicTimer = 0;         // 音符节奏计时
var cheatMusicStep = 0;          // 循环音符步进
// ===== 触屏控制（手机版） =====
var isTouch = false;             // 触屏设备检测
var touchJoy = { f: 0, s: 0 };   // 虚拟摇杆向量（f=前后 -1~1, s=左右 -1~1）
var touchFiring = false;         // 开火按钮按住
var touchLastX = 0, touchLastY = 0, touchHasLast = false;
var dbgFireCount = 0;              // 调试：射手发射计数
var nadeCount = CFG.nadeStartCount;
var noticeTimer = null;
var bgmEl = null;                  // 背景音乐 Audio 元素（游戏中循环）
var overEl = null;                 // 战败曲 Audio 元素（GAME OVER 界面循环播放）
var pvpVictoryEl = null;            // 胜利时才按阵营加载，复用一个 Audio 元素
var pvpVictoryTeam = null, pvpVictoryReady = false, gameoverBgmHandler = null;
var PVP_VICTORY_MUSIC = {
  red: 'assets/music/pvp-victory-red.mp3',
  blue: 'assets/music/pvp-victory-blue.mp3'
};
var bossEl = null;                 // Boss 战斗曲 Audio 元素（Boss 出场时播放）
var bossMusicTempo = 0;            // 战斗曲状态：0=off, 1=淡入中, 2=正常播放, -1=淡出中
var bossMusicVol = 0;              // 战斗曲当前音量（淡入/淡出平滑控制）
var progressEl = null;             // "进步的小曲" Audio 元素（奖励窗口 / 技能查看界面）
var progressMusicOn = false;       // 进步的小曲播放标记（true=播放, false=完全关闭）
var menuEl = null;                 // "来去曼波" Audio 元素（开始界面/选关界面）
var menuMusicVol = 0;              // 菜单曲当前音量（进入游戏时 0.5s 淡出）
var menuMusicOn = false;           // 菜单曲播放标记
// ---------------------------------------------------------------- 本地存档（最高记录 / 设置 / 成就）
// 用 localStorage 持久化；隐私模式或存储被禁用时静默降级为「本局有效」
var sens = 0.0022;   // 鼠标灵敏度（设置面板会按倍数调整）
var SAVE_KEY = 'bff_save_v1';
var save = {
  bestScore: 0,      // 历史最高得分
  bestTime: 0,       // 最久存活（秒）
  bestCombo: -1,     // 最高连杀评级索引（-1 = 尚未获得）
  bestWave: 0,       // 最远波次
  bestStage: 1,      // 最远阶段
  bestBoss: 0,       // 单局最多击破 Boss
  unlockedLevel: false,                              // 闯关模式解锁（预留）
  tutorialShown: false,                              // 是否已弹过「三武器」新手提示
  story: { act1Complete:false, unlocked:1, completed:false, checkpoint:null, bestTime:null },
  stats: { totalKills: 0, totalBoss: 0, totalGames: 0 },  // 跨局累计统计（成就用）
  v: 4,                                              // 存档版本（用于一次性迁移）
  settings: {
    bgm: 1.0, boss: 1.0, menu: 1.0, sfx: 1.0,   // 音量倍数（0~1）
    sens: 1.0,                                   // 鼠标灵敏度倍数（0.25~3.0）
    particles: true, shadow: true, colorblind: false,  // 画质与无障碍
    renderStyle: 'western', volumetricFog: true,   // 正式画风固定；FPS 体积雾在大厅设置
    uiMotion:true, markerOpacity:1,
    difficulty: 'normal',                        // 难度分级（N12）：casual / normal / hard
  },
  achievements: {},                                  // 成就解锁状态（成就系统使用）
};

function loadSave() {
  try {
    var raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    var obj = JSON.parse(raw);
    if (obj && typeof obj === 'object') {
      for (var k in save) {
        if (k === 'settings') continue;
        if (obj[k] !== undefined && obj[k] !== null) save[k] = obj[k];
      }
      // settings 是嵌套对象：逐字段合并，兼容旧存档缺失的键
      if (obj.settings && typeof obj.settings === 'object') {
        for (var sk in save.settings) {
          if (obj.settings[sk] !== undefined) save.settings[sk] = obj.settings[sk];
        }
      }
      // Retire the anime choice without resetting existing records or options.
      save.settings.renderStyle='western';
      if(!save.story||typeof save.story!=='object')save.story={};
      if(window.FishStoryKit)save.story=FishStoryKit.normalize(save.story);
      if(typeof save.settings.volumetricFog!=='boolean')save.settings.volumetricFog=true;
      save.settings.uiMotion=save.settings.uiMotion!==false;
      if(!Number.isFinite(save.settings.markerOpacity))save.settings.markerOpacity=1;
      save.settings.markerOpacity=Math.max(.3,Math.min(1,save.settings.markerOpacity));
      // 存档迁移：v2 起重新记录成就 —— 清掉之前版本（含开发期测试）留下的成就数据。
      // 注意必须判断「旧存档里的 v」，不能用 save.v（它的默认值就是 2，会掩盖旧版本）
      if (!obj.v || obj.v < 2) {
        save.achievements = {};
        save.stats = { totalKills: 0, totalBoss: 0, totalGames: 0 };
      }
      // v3：清空成就、游玩统计与最佳记录（设置保留，玩家可手动清）
      if (!obj.v || obj.v < 3) {
        save.achievements = {};
        save.stats = { totalKills: 0, totalBoss: 0, totalGames: 0 };
        save.bestScore = 0; save.bestTime = 0; save.bestCombo = -1;
        save.bestWave = 0; save.bestStage = 1; save.bestBoss = 0;
      }
      // v4：正式发布版本 —— 再次清空成就 / 统计 / 最佳记录，
      // 保证玩家首次打开时是干净存档（不带任何开发期测试数据）
      if (!obj.v || obj.v < 4) {
        save.achievements = {};
        save.stats = { totalKills: 0, totalBoss: 0, totalGames: 0 };
        save.bestScore = 0; save.bestTime = 0; save.bestCombo = -1;
        save.bestWave = 0; save.bestStage = 1; save.bestBoss = 0;
      }
      save.v = 4;
      persistSave();
    }
  } catch (e) { /* 隐私模式 / 存储禁用：忽略 */ }
}

function persistSave() {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
}

// ---------------------------------------------------------------- 真实音效（assets/sfx/）
// 命名里带 1 / 2 的音效会在触发时随机播放其中一个（如 Boss 检测语音）
var SFX_FILES = {
  bossDetect:  ['sfx_boss_detect_1.mp3', 'sfx_boss_detect_2.mp3'],   // 随机二选一
  pistolShot:  'sfx_pistol_shot.mp3',
  rifleShot:   'sfx_rifle_shot.mp3',
  fishShoot:   'sfx_fish_shoot.mp3',
  meleeNear:   'sfx_melee_near.mp3',
  shieldNear:  'sfx_shield_near.mp3',
  bomberAlert: 'sfx_bomber_alert.mp3',
  heal:        'sfx_heal.mp3',
  split:       'sfx_split.mp3',
  grenade:     'sfx_grenade.mp3',
  grenadeVoice:['sfx_throw_voice_1.mp3','sfx_throw_voice_2.mp3'],
  boom:        'sfx_boom.mp3',
  swordHit:    'sfx_sword_hit.mp3',
  gameOver:    'sfx_gameover.mp3',
};

// 池化播放：每个音效准备若干 Audio 实例轮换，支持连发时重叠播放
var SFX_POOL_SIZE = 6;
var sfxPool = {};

function playSfx(key, volume) {
  if (typeof Audio === 'undefined') return;   // 无头测试环境没有 Audio，直接跳过
  var files = SFX_FILES[key];
  if (!files) return;
  var vol = (volume === undefined ? 1 : volume) * (save.settings ? save.settings.sfx : 1);
  vol = Math.max(0, Math.min(1, vol));
  if (vol <= 0) return;

  if (!sfxPool[key]) {
    var arr = [];
    for (var i = 0; i < SFX_POOL_SIZE; i++) {
      // 多文件音效把不同池位分到不同文件上，播放时随机取池位即等于随机文件
      var f = Array.isArray(files) ? files[i % files.length] : files;
      var encoded=(window.FISH_VOICE_BANK||{})[f];
      var a = new Audio(encoded?'data:audio/mpeg;base64,'+encoded:'assets/sfx/' + f);
      a.preload = 'auto';
      arr.push(a);
    }
    sfxPool[key] = { idx: Math.floor(Math.random() * SFX_POOL_SIZE), audios: arr };
  }
  var pool = sfxPool[key];
  var audio = pool.audios[Array.isArray(files)?Math.floor(Math.random()*pool.audios.length):pool.idx];
  pool.idx = (pool.idx + 1) % pool.audios.length;
  audio.volume = vol;
  try { audio.currentTime = 0; } catch (e) {}
  var pr = audio.play();
  if (pr && pr.catch) pr.catch(function () {});
  return audio;
}

// ---------------------------------------------------------------- 敌人语音绑定
// 敌人语音（台词 / 射手鱼 biu）与具体敌人绑定：该敌人死亡时立即掐断，
// 避免鱼已经消失但台词还在继续播放。
function stopEnemyVoice(e) {
  if (e && e.voiceAudio) {
    try { e.voiceAudio.pause(); e.voiceAudio.currentTime = 0; } catch (er) {}
    e.voiceAudio = null;
  }
}

function playEnemyVoice(e, key, volume) {
  stopEnemyVoice(e);                       // 同一敌人同一时刻只留一条语音
  var a = getVoices()?getVoices().play(SFX_FILES[key],function(){
    if(!e||!e.mesh||e.alive===false)return null;
    if(e.character&&e.character.bones.Head)return e.character.bones.Head.getWorldPosition(new THREE.Vector3());
    return e.mesh.position;
  },volume,false):playSfx(key,volume);
  if (a && e) e.voiceAudio = a;
  return a;
}
var voices=null,localVoice=null;
function getVoices(){
  if(!voices&&window.FishVoice)voices=FishVoice.create({
    context:function(){return Sfx.context();},volume:function(){return save.settings.sfx;},paused:function(){return state!=='playing';},
    active:function(){return !isUiOnlyState()&&state!=='gameover'&&state!=='victory';},
    listener:function(){if(!camera)return null;return {position:camera.getWorldPosition(new THREE.Vector3()),forward:camera.getWorldDirection(new THREE.Vector3()),up:new THREE.Vector3(0,1,0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()))};},
    occluded:function(a,b){var delta=new THREE.Vector3(b.x-a.x,b.y-a.y,b.z-a.z),distance=delta.length();return distance>.1&&FishHitboxes.wallDistance(a,delta.divideScalar(distance),gameMode==='story'?obstacles.filter(function(o){return o.kind!=='story-actor';}):obstacles,distance)<distance-.08;}
  });return voices;
}
function playGrenadeVoice(e){
  var rig=e?e.character:localCharacter;if(!rig||['deepseek','claude_fake'].indexOf(rig.characterId)<0)return;
  if(e)return playEnemyVoice(e,'grenadeVoice',.65);
  if(localVoice)localVoice.pause();
  localVoice=getVoices()?getVoices().play(SFX_FILES.grenadeVoice,function(){
    if(player.hp<=0)return null;var direction=camera.getWorldDirection(new THREE.Vector3());
    return camera.getWorldPosition(new THREE.Vector3()).addScaledVector(direction,.85).add(new THREE.Vector3(0,-.45,0));
  },.65,true):playSfx('grenadeVoice',.3);
}

// ---------------------------------------------------------------- 武器系统（双武器切换）
// 手枪：均衡（标准弹夹 7 发 / 0.16s / 1.0 倍伤害），点射
// 突击步枪：高射速大弹匣但单发偏低（标准弹夹 25 发 / 0.082s / 0.72 倍），全自动 + 轻微散布
// 两把武器弹药独立，备弹池各自累计
var WEAPONS = {
  lmg: {key:'1',name:'云鲸 LM60',magSize:60,shootInterval:.082/1.5,reloadTime:2/.8,damageMul:.64,recoil:.066,spread:.019,reserveStart:180,reserveMagMul:5,auto:true,moveMul:.9},
  sniper: {key:'1',name:'狙击步枪',magSize:5,shootInterval:1.35,reloadTime:2.8,damageMul:3,recoil:.15,spread:.045,reserveStart:20,reserveMagMul:4,auto:false},
  pistol: {
    key: '2', name: '手枪', magSize: 7, shootInterval: 0.16, reloadTime: 1.5,
    damageMul: 1.0, recoil: 0.13, spread: 0, reserveStart: 42,
    reserveMagMul: 8,            // 备弹上限 = 当前弹夹容量 × 8
    auto: false,                 // 点射：按一下打一发，按住不放不会连发
  },
  rifle: {
    key: '1', name: '突击步枪', magSize: 25, shootInterval: 0.082, reloadTime: 2.0,
    damageMul: 0.72, recoil: 0.075, spread: 0.014, reserveStart: 100,
    reserveMagMul: 6,            // 备弹上限 = 当前弹夹容量 × 6
    auto: true,                  // 全自动：按住持续射击
  },
  // 射手的鱼人手枪：弹匣更大、节奏稍慢、单发略低，与玩家手枪形成手感差异。
  // 鱼人手枪作为对战副武器选项，两个模式统一使用四个快捷槽。
  fishpistol: {
    key: '2', name: '鱼人手枪', magSize: 12, shootInterval: 0.20, reloadTime: 1.35,
    damageMul: 0.9, recoil: 0.10, spread: 0.006, reserveStart: 48,
    reserveMagMul: 7,
    auto: false,
    pvpOnly: true,
  },
  knife: {
    key: '3', name: '匕首', melee: true,
    magSize: 0, reserveStart: 0, reserveMagMul: 0,
    shootInterval: .6, heavyCd: 1.4, // v004 动作完整时长；命中窗口取自 manifest
    // 命中距离和伤害由实际刀刃尺寸计算，见 rigBlade / FishHitboxes.meleeDamage。
    auto: false,                 // 需要逐次点击
  },
};
WEAPONS.grenade={key:'4',name:'破片手雷',utility:true,magSize:0,reserveStart:0,auto:false};
var weaponSlots={primary:'rifle',secondary:'pistol'};
var grenadeReturnWeapon='pistol';
function slotWeapon(key){return key==='1'?weaponSlots.primary:key==='2'?weaponSlots.secondary:key==='3'?'knife':key==='4'?'grenade':null;}
function ownsWeapon(id){return id==='knife'||id==='grenade'?id==='knife'||nadeCount>0:!!FishWeapons.firearm(id)&&weaponSlots[FishWeapons.firearm(id).slot]===id;}
function fallbackWeapon(){return weaponSlots.primary||weaponSlots.secondary||'knife';}
var knifeCd = 0;                 // 匕首攻击冷却

// 扩容弹夹：靠击杀特殊敌人掉落，不叠加 —— 只有「更高级别」拾取后才会替换
var MAG_TIERS = {
  lmg: [{name:'标准弹盘',size:60}],
  sniper: [{name:'标准弹匣',size:5}],
  pistol: [
    { name: '标准弹夹',       size: 7 },
    { name: '手枪小扩容弹夹', size: 10 },
    { name: '手枪中扩容弹夹', size: 12 },
    { name: '手枪大扩容弹夹', size: 15 },
  ],
  fishpistol: [
    { name: '标准弹夹',       size: 12 },
  ],
  rifle: [
    { name: '标准弹夹',       size: 25 },
    { name: '步枪小扩容弹夹', size: 35 },
    { name: '步枪中扩容弹夹', size: 48 },
    { name: '步枪大扩容弹夹', size: 60 },
    { name: '步枪弹鼓',       size: 120 },
  ],
};
var magTier = { pistol: 0, rifle: 0, fishpistol: 0 };   // 每把枪当前装备的扩容等级（0 = 标准）

var currentWeapon = 'pistol';
var weaponAmmo = {
  lmg: {mag:60,reserve:180},
  sniper: {mag:5,reserve:20},
  pistol: { mag: 7, reserve: 42 },
  rifle: { mag: 25, reserve: 100 },
  fishpistol: { mag: 12, reserve: 48 },   // 对战模式专用（射手鱼的配枪）
};

/** 当前武器弹夹容量（按已装备的扩容等级） */
function magTierInfo(weapon, tier) {
  var list = MAG_TIERS[weapon];
  if (!list) return null;
  return list[clamp(tier === undefined ? (magTier[weapon] || 0) : tier, 0, list.length - 1)];
}

/** 读取指定武器的当前备弹（当前武器直接用 ammo，其余查武器池；近战无备弹） */
function reserveOf(weapon) {
  if (weapon === currentWeapon) {
    return weaponDef().melee ? 0 : ammo.reserve;
  }
  var w = weaponAmmo[weapon];
  return w ? w.reserve : 0;
}

/** 备弹紧张度：0 = 两把枪的备弹都满，1 = 全部打空
    =（手枪备弹 + 步枪备弹）/（手枪备弹上限 + 步枪备弹上限）的补数 */
function ammoTension() {
  var slots=[weaponSlots.primary,weaponSlots.secondary].filter(Boolean);
  var cur=slots.reduce(function(n,id){return n+reserveOf(id);},0);
  var cap=slots.reduce(function(n,id){return n+reserveMaxNow(id);},0);
  return cap > 0 ? clamp(1 - cur / cap, 0, 1) : 0;
}

/** 弹药箱出现概率（= 1 - 紧张度；紧张度见 ammoTension）
    规则：
      · 满备弹（紧张度 ≤ 0.001）→ 0%
      · 剩余 ≥ 25%（紧张度 < 0.75）→ 线性 0% ~ 30%，上限 30%
      · 剩余 < 25%（紧张度 ≥ 0.75）→ 100% 必出 */
function ammoBoxChance() {
  var tension = ammoTension();          // 0 = 两把枪都满，1 = 完全打空
  if (tension >= 0.75) return 1.0;      // 剩余不足 25%：必出
  if (tension <= 0.001) return 0;       // 满备弹：不出
  return CFG.itemAmmoChanceRange * (tension / 0.75);   // 上限 30%
}

/** 备弹上限（手枪 ×8 / 步枪 ×6，按当前弹夹容量计算） */
// ---------------------------------------------------------------- 歼灭战专用武器数据
// 常规枪械保留既有平衡值；狙击枪使用本作初版伤害、射速与开镜规则。
// 与无尽模式的 WEAPONS 完全独立 —— 无尽模式仍是「升级成长 + 弹夹扩容」那套。
var PVP_WEAPON_DEFS = {
  lmg: {key:'1',name:'云鲸 LM60',magSize:60,shootInterval:.1/1.5,reloadTime:2.43/.8,damage:32,damageMul:1,recoil:.019,spread:.017,reserveMagMul:3,auto:true,moveMul:.9},
  sniper: {key:'1',name:'狙击步枪',magSize:5,shootInterval:1.35,reloadTime:2.8,damage:82,damageMul:1,recoil:.15,spread:.045,reserveMagMul:4,auto:false,sniper:true},
  rifle: {
    key: '1', name: '突击步枪', csName: 'AK-47',
    magSize: 30, shootInterval: 0.100, reloadTime: 2.43,
    damage: 36, damageMul: 1, recoil: 0.020, spread: 0.012,
    reserveMagMul: 3, auto: true,
  },
  pistol: {
    key: '2', name: '手枪', csName: 'USP',
    magSize: 12, shootInterval: 0.170, reloadTime: 2.17,
    damage: 35, damageMul: 1, recoil: 0.015, spread: 0.004,
    reserveMagMul: 4, auto: false,
  },
  fishpistol: {
    key: '2', name: '鱼人手枪', csName: 'P250',
    magSize: 13, shootInterval: 0.150, reloadTime: 2.27,
    damage: 38, damageMul: 1, recoil: 0.018, spread: 0.008,
    reserveMagMul: 4, auto: false,
  },
};

/** 歼灭战里取武器定义（无尽模式返回 null，表示继续用 WEAPONS） */
function pvpWeaponDef(id) {
  var w = id || currentWeapon;
  return (gameMode === 'pvp' && PVP_WEAPON_DEFS[w]) ? PVP_WEAPON_DEFS[w] : null;
}

function playerReloadTime(){return FishEquipment.reloadSeconds(weaponDef(),player.chest,player.kitSkin);}
function reserveMaxNow(weapon,owner) {
  owner=owner||player;
  var firearm=FishWeapons.firearm(weapon||currentWeapon);
  var extra=FishEquipment.extraMags(owner.chest,owner.kitSkin,firearm&&firearm.slot);
  var w = weapon || currentWeapon;
  var pv = pvpWeaponDef(w);
  if (pv) return pv.magSize * ((pv.reserveMagMul || 3)+extra);
  var def = WEAPONS[w];
  if (!def) return 999;
  var mag = magTierInfo(w) ? magTierInfo(w).size : def.magSize;
  return mag * ((def.reserveMagMul || 6)+extra);
}
function weaponDef() {
  // 歼灭战使用独立的 FPS 武器数据；无尽模式沿用 WEAPONS（含升级/扩容）
  var pv = pvpWeaponDef(currentWeapon);
  return pv || WEAPONS[currentWeapon] || WEAPONS.pistol;
}

/** 模型完全收起后才提交装备和弹药；入口统一走 switchWeapon。 */
function equipWeapon(id) {
  cancelSniperCycle();
  closeScope();
  // 保存当前武器的弹药（近战武器没有弹药池）
  if (!WEAPONS[currentWeapon].melee && weaponAmmo[currentWeapon]) {
    weaponAmmo[currentWeapon].mag = ammo.mag;
    weaponAmmo[currentWeapon].reserve = ammo.reserve;
  }

  currentWeapon = id;
  var def = WEAPONS[id];
  if (def.melee || def.utility) {
    ammo.mag = 0; ammo.reserve = 0; ammo.magSize = 0;
  } else {
    ammo.mag = weaponAmmo[id].mag;
    ammo.reserve = weaponAmmo[id].reserve;
    ammo.magSize = magSizeNow();
  }
  ammo.reloading = false;
  ammo.reloadTimer = 0;
  if (dom.reloadWrap) dom.reloadWrap.style.display = 'none';

  applyWeaponVisual();
  updateAmmoHUD();
}

function switchWeapon(id) {
  if(gameMode==='story')return false;
  if (state !== 'playing' || player.hp <= 0 || weaponSwitch || grenadeAction || !WEAPONS[id] || id === currentWeapon) return false;
  if(!ownsWeapon(id)){showNotice(id==='grenade'?'手雷不足':'该武器槽为空');return false;}
  if(id==='grenade')grenadeReturnWeapon=currentWeapon;
  if (gameMode === 'pvp' && (!PVP.active || (PVP.roundState !== 'live' && PVP.roundState !== 'prepare'))) return false;
  cancelSniperCycle();
  closeScope();
  cancelPlayerMelee();
  weaponSwitch = { from: currentWeapon, to: id, t: 0, duration: id==='sniper'?.9:id==='lmg'?.82:id === 'rifle' ? .72 : id === 'knife' ? .48 : .56, swapped: false,
    position: gun.group.position.clone(), rotation: gun.group.rotation.clone() };
  ammo.reloading = false; ammo.reloadTimer = 0;
  if (dom.reloadWrap) dom.reloadWrap.style.display = 'none';
  gun.knifeAnim = null; gun.flashT = 0; gun.flashMesh.visible = false; gun.light.intensity = 0; gun.recoil = 0;
  gun.pistolGroup.slide.position.z = 0; gun.rifleGroup.magazine.position.y = -.06;
  updateWeaponSwitchHUD();
  Sfx.reloadStart();
  return true;
}

function raiseEquippedWeapon(id){
  equipWeapon(id);weaponSwitch={from:id,to:id,t:.252,duration:.6,swapped:true,position:gun.group.position.clone(),rotation:gun.group.rotation.clone()};
  gun.group.position.set(.42,-1.05,-.38);gun.group.rotation.set(.85,.2,-.32);updateWeaponSwitchHUD();
}

function updateWeaponSwitchHUD() {
  var el = document.getElementById('weapon-switch');
  if (el) {
    el.classList.toggle('hidden', !weaponSwitch);
    if (weaponSwitch) {
      document.getElementById('weapon-switch-name').textContent = '换装 · ' + WEAPONS[weaponSwitch.to].name;
      document.getElementById('weapon-switch-fill').style.width = (weaponSwitch.t / weaponSwitch.duration * 100) + '%';
    }
  }
  if (document.body) document.body.classList.toggle('weapon-switching', !!weaponSwitch);
}

function cancelWeaponSwitch() {
  cancelPlayerMelee();
  weaponSwitch = null;
  updateWeaponSwitchHUD();
}

function updateWeaponSwitch(dt) {
  if (!weaponSwitch) return false;
  var sw = weaponSwitch;
  sw.t = Math.min(sw.duration, sw.t + dt);
  var progress = sw.t / sw.duration, split = .42;
  if (progress >= split && !sw.swapped) { sw.swapped = true; equipWeapon(sw.to); }
  if (progress >= 1) { cancelWeaponSwitch(); Sfx.reloadDone(); return false; }
  // smoothstep 使两个阶段首尾速度归零，模型在画面下方交换，避免可见的瞬间跳变。
  var k = progress < split ? progress / split : (progress - split) / (1 - split);
  k = k * k * (3 - 2 * k);
  var down = progress < split ? k : 1 - k;
  var melee = !!weaponDef().melee, y = melee ? -.22 : -.27, z = melee ? -.48 : -.55;
  if (progress < split) {
    gun.group.position.set(sw.position.x + (.42 - sw.position.x) * k, sw.position.y + (-1.05 - sw.position.y) * k, sw.position.z + (-.38 - sw.position.z) * k);
    gun.group.rotation.set(sw.rotation.x + (.85 - sw.rotation.x) * k, sw.rotation.y + (.2 - sw.rotation.y) * k, sw.rotation.z + (-.32 - sw.rotation.z) * k);
  } else {
    gun.group.position.set(.28 + .14 * down, y + (-1.05 - y) * down, z + (-.38 - z) * down);
    gun.group.rotation.set(.85 * down, .2 * down, -.32 * down);
  }
  updateWeaponSwitchHUD();
  return true;
}

/** 切换模型并从 muzzleTip 锚点定位枪焰，恢复被打断的换弹/攻击姿势。 */
function applyWeaponVisual() {
  if (!gun.group) return;
  gun.pistolGroup.visible = currentWeapon === 'pistol';
  gun.fishpistolGroup.visible = currentWeapon === 'fishpistol';
  gun.rifleGroup.visible = currentWeapon === 'rifle';
  gun.lmgGroup.visible = currentWeapon === 'lmg';
  gun.sniperGroup.visible = currentWeapon === 'sniper';
  gun.knifeGroup.visible = currentWeapon === 'knife';
  gun.activeModel = gun[currentWeapon+'Group']||gun.pistolGroup;
  gun.muzzleTip = gun.activeModel.muzzleTip;
  gun.flashMesh.visible = false;
  gun.flashT = 0; gun.light.intensity = 0; gun.recoil = 0; gun.knifeAnim = null;
  gun.pistolGroup.slide.position.z = 0;
  gun.rifleGroup.magazine.position.y = -.06;
  gun.group.position.set(.28,-.27,-.55);gun.group.rotation.set(0,0,0);
  // 使用模型锚点，切换武器时不再维护另一套硬编码枪口坐标。
  gun.flashMesh.position.copy(gun.muzzleTip.position);
  gun.light.position.copy(gun.muzzleTip.position);
  if(viewCharacter){localCharacter.equip(currentWeapon);viewCharacter.equip(currentWeapon);gun.lmgGroup.visible=gun.fishpistolGroup.visible=gun.pistolGroup.visible=gun.rifleGroup.visible=gun.sniperGroup.visible=gun.knifeGroup.visible=false;gun.muzzleTip=viewCharacter.weapon.muzzleTip;gun.activeModel=viewCharacter.weapon;}
  if(document.body)document.body.classList.toggle('sniper-held',currentWeapon==='sniper');
}

// ---------------------------------------------------------------- 成就系统
// 解锁状态存在 save.achievements；同一成就只解锁一次，解锁时右上角弹出提示
var ACHIEVEMENTS = {
  firstBlood:  { ico: '🩸', name: '初次猎杀',   desc: '击杀第一条蓝色肥鱼' },
  firstBoss:   { ico: '👑', name: '巨兽猎人',   desc: '首次击破 Boss' },
  comboSSS:    { ico: '✨', name: '完美连击',   desc: '达成 SSS 连杀评级' },
  kills100:    { ico: '💯', name: '百鱼斩',     desc: '单局击杀 100 条肥鱼' },
  kills1000:   { ico: '🔥', name: '千鱼斩',     desc: '累计击杀 1000 条肥鱼' },
  stage5:      { ico: '🌊', name: '深海尽头',   desc: '推进到第 5 阶段' },
  wave20:      { ico: '🧱', name: '二十波老兵', desc: '单局清空 20 波' },
  boss10:      { ico: '⚔️', name: '十连巨兽',   desc: '单局击破 10 只 Boss' },
  survive10:   { ico: '⏳', name: '铁人',       desc: '单局存活 10 分钟' },
  flawless3:   { ico: '🛡️', name: '完美无瑕',   desc: '开局后 3 分钟内不受伤' },
  pierce3:     { ico: '➶', name: '一石三鸟',   desc: '一次射击穿透击杀 3 条肥鱼' },
  maxCore:     { ico: '🏆', name: '登峰造极',   desc: '把任意一项核心技能升到满级' },
  ghost:       { ico: '💀', name: '自爆旁观者', desc: '在自爆鱼引爆时保持 5 米以上距离，避开瞬间冲击伤害' },
  conqueror:   { ico: '🏅', name: '无尽征服者', desc: '通关无尽模式（核心技能全满后再击败一只 Boss）' },
};
var achTimer = null;
var runTookDamage = false;   // 本局是否受过伤（「完美无瑕」成就用）

function unlockAchievement(id) {
  if (debugMode) return false;          // 开发者模式不记录成就
  if (!id || !ACHIEVEMENTS[id] || save.achievements[id]) return false;
  save.achievements[id] = true;
  persistSave();
  showAchievementPop(ACHIEVEMENTS[id]);
  return true;
}

function showAchievementPop(def) {
  var el = document.getElementById('achievement-pop');
  if (!el) return;
  el.innerHTML =
    '<div class="ach-ico">' + def.ico + '</div>' +
    '<div class="ach-body">' +
    '<div class="ach-title">成就解锁</div>' +
    '<div class="ach-name">' + def.name + '</div>' +
    '<div class="ach-desc">' + def.desc + '</div>' +
    '</div>';
  el.classList.remove('hidden');
  // 强制回流后再加 show，保证过渡动画生效
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(achTimer);
  achTimer = setTimeout(function () {
    el.classList.remove('show');
    setTimeout(function () { el.classList.add('hidden'); }, 400);
  }, 3400);
}

// 周期性成就检查（每秒一次，成本可忽略）
var achCheckTimer = 0;
function checkAchievements(dt) {
  achCheckTimer -= dt;
  if (achCheckTimer > 0) return;
  achCheckTimer = 1.0;
  if (state !== 'playing') return;
  if (kills >= 100) unlockAchievement('kills100');
  if (save.stats && save.stats.totalKills >= 1000) unlockAchievement('kills1000');
  if (currentStage() >= 5) unlockAchievement('stage5');
  if (wave.number >= 20) unlockAchievement('wave20');
  if (bossKillCount >= 10) unlockAchievement('boss10');
  if (playingTime >= 600) unlockAchievement('survive10');
  if (combo.rank >= 6) unlockAchievement('comboSSS');
  for (var i = 0; i < CORE_UPGRADES.length; i++) {
    if (upgrades[CORE_UPGRADES[i]] >= CFG.upgradeMaxLevel) { unlockAchievement('maxCore'); break; }
  }
  if (!runTookDamage && playingTime >= 180) unlockAchievement('flawless3');
}

/** 累计统计（跨局）：击杀 / Boss / 局数 —— 存在 save.stats */
function bumpStat(key, delta) {
  if (!save.stats) save.stats = { totalKills: 0, totalBoss: 0, totalGames: 0 };
  save.stats[key] = (save.stats[key] || 0) + (delta || 1);
}

/** 音量目标值（基础值 × 玩家设置） */
// 无尽的关卡对象与随机掩体同寿命。切到剧情或对战时不分配导航网格。
var tideRun=null;
function clearTideRun(){
  if(tideRun)tideRun.dispose();
  tideRun=null;
}
function getTideRun(){
  if(!tideRun&&gameMode==='endless'&&activeWorldMode==='endless'&&window.FishTideRun){
    tideRun=FishTideRun.create(scene,obstacles,CFG.arena,player,segmentHitsObstacle,grantTide);
  }
  return tideRun;
}
function grantTide(reward,count,type){
  var restore=reward==='restore';
  printBurst(restore?'heal':'item',player.pos,restore?0x65ffae:0xffde57,.46);
  if(restore){
    player.hp=Math.min(CFG.maxHp,player.hp+22);
    armorStacks=Math.min(armorMaxNow(),armorStacks+1);updateArmorHUD();
  }else{
    [weaponSlots.secondary,weaponSlots.primary].filter(Boolean).forEach(function(w){
      var stock=w===currentWeapon?ammo:weaponAmmo[w],info=magTierInfo(w);
      if(stock)stock.reserve=Math.min(reserveMaxNow(w),stock.reserve+(info?info.size:WEAPONS[w].magSize));
    });
    nadeCount+=1;updateAmmoHUD();updateNadeHUD();
  }
  score+=type===1||type===3?90:60;updateHUD();
  showNotice((restore?'修复 · 生命 +22 / 护甲 +1':'补给 · 备弹补充 / 手雷 +1')+'　潮能 '+tideRun.status().bank+'/3');
}
function castTide(){
  if(!tideRun||player.hp<=0)return;
  var result=tideRun.pulse(enemies,boss);
  if(result){
    printBurst('tide',player.pos,0x49ffe6,.25);
    spawnBurst(player.pos.clone(),0x56ffe3,28,5.2);showNotice('退潮 · 打断 '+result+' 名敌人');
    if(boss&&boss.stunned>0)boss.castName='';
  }else{
    var stats=tideRun.status();
    showNotice(!stats.bank?'点亮航标可获得潮能':stats.cool>0?'退潮正在冷却':'16 米内没有可见敌人，未消耗潮能');
  }
  updateWaveDisplay();
}
function tideHud(){
  var hud=document.getElementById('tide-task');if(!hud)return;
  hud.hidden=!tideRun;if(!tideRun)return;
  var v=tideRun.hud(boss);
  function label(id,s){var el=document.getElementById(id);if(el&&el.textContent!==s)el.textContent=s;}
  label('tide-purpose',v.heading);label('tide-rule',v.hint);
  label('tide-charge','◆'.repeat(v.bank)+'◇'.repeat(3-v.bank));
  label('tide-action',v.cool>0?'冷却 '+v.cool.toFixed(1)+' 秒':v.bank?'打断周围敌人 · 16 m':'完成目标获得潮能');
  var meter=document.getElementById('tide-fill');if(meter)meter.style.transform='scaleX('+clamp(v.f,0,1)+')';
  hud.setAttribute('data-kind',String(v.kind));hud.setAttribute('data-ready',v.bank&&v.cool<=0?'1':'0');
}
function safeAddPosition(p){
  if(!tideRun)return p;
  var q=tideRun.normal.nearest(p);
  if(!q)return p;
  if(Math.hypot(q.x-player.pos.x,q.z-player.pos.z)<3){
    q=tideRun.normal.spawn(player.pos,4,8,enemies.length,[])||q;
  }
  return p.set(q.x,0,q.z);
}


// ---------------------------------------------------------------- 闯关模式骨架（B）
// 一关 = 波次脚本 + 敌人编排 + 目标条件 + 环境主题 + 出场台词。
// 剧情还没定，这里先只放「无剧情纯战斗」的骨架关，等文本定稿后直接填 intro / outro 即可。
var LEVELS = [
  {
    id: 'stage-1',
    name: '第一关 · 试炼',
    desc: '先清掉几波杂鱼，再面对一只 Boss。',
    env: 0,                                  // 环境主题索引（0 晴日 / 1 黄昏 / 2 沙尘暴 / 3 血月 / 4 深夜）
    waves: [
      { label: '热身',    enemies: ['melee'],                count: 6 },
      { label: '空袭',    enemies: ['melee', 'bomber'],      count: 8 },
      { label: '坚守',    enemies: ['melee', 'shield'],      count: 10 },
      { label: '讨伐',    bossVariant: 0 },    // 最后一步生成 Boss（variant 0 = 常规）
    ],
    goal: { type: 'killAll' },               // 目标类型见 OBJECTIVE_TYPES
    intro:  { speaker: '旁白', text: '（剧情待填：这一关的开场台词）' },
    outro:  { speaker: '旁白', text: '（剧情待填：通关后的台词）' },
  },
];

// 目标系统：闯关与无尽共用同一套判定
var OBJECTIVE_TYPES = {
  killAll: { name: '清场',   text: function (n) { return '清光本关所有敌人'; } },
  survive: { name: '坚守',   text: function (n) { return '坚守 ' + (n || 10) + ' 波'; } },
  kill:    { name: '猎杀',   text: function (n) { return '击杀 ' + (n || 30) + ' 只敌人'; } },
  boss:    { name: '讨伐',   text: function (n) { return '击败 ' + (n || 1) + ' 只 Boss'; } },
};

/** 取某一关的配置（越界或未定义时返回 null） */
function levelById(id) {
  for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i];
  return null;
}

/** 对话框：显示一句带说话人的台词（剧情/旁白/播报通用）
    duration 毫秒后自动淡出；再次调用会覆盖上一条 */
var dialogTimer = null;
function showDialog(speaker, text, duration) {
  var box = document.getElementById('dialog-box');
  // 兜底：无对话框元素、或运行在极简 DOM 环境（冒烟测试的 stub）时退化成普通提示
  if (!box || typeof box.querySelector !== 'function') {
    showNotice((speaker ? speaker + '：' : '') + text);
    return;
  }
  var sp = box.querySelector('.dialog-speaker');
  var tx = box.querySelector('.dialog-text');
  if (sp) sp.textContent = speaker || '';
  if (tx) tx.textContent = text || '';
  box.classList.add('show');
  clearTimeout(dialogTimer);
  dialogTimer = setTimeout(function () { box.classList.remove('show'); }, duration || 4200);
}

// ---------------------------------------------------------------- 难度分级（N12）
// 一张数值倍率表即可：只影响敌人伤害与补给频率，不改动敌人 AI 与波次编排
var DIFFICULTY = {
  casual: { name: '休闲', enemyDmg: 0.7, supplyMul: 1.3 },
  normal: { name: '标准', enemyDmg: 1.0, supplyMul: 1.0 },
  hard:   { name: '硬核', enemyDmg: 1.3, supplyMul: 0.7 },
};

/** 当前难度配置（存档缺失或值非法时回退到「标准」） */
function difficultyNow() {
  var key = (save.settings && save.settings.difficulty) || 'normal';
  return DIFFICULTY[key] || DIFFICULTY.normal;
}

function bossVolTarget() { return CFG.bossMusicVolume * save.settings.boss; }
function menuVolTarget() { return CFG.menuMusicVolume * save.settings.menu; }

/** 应用设置（启动、面板调整、读档后调用） */
function applySettings() {
  var s = save.settings;
  if (bgmEl) bgmEl.volume = Math.min(1, CFG.bgmVolume * s.bgm);
  if (pvpVictoryEl) pvpVictoryEl.volume = Math.min(1, 0.22 * s.bgm);
  if (renderer) renderer.shadowMap.enabled = !!s.shadow;
  s.renderStyle='western';
  if(document.body&&document.body.classList&&document.body.classList.toggle)document.body.classList.toggle('reduced-ui',!s.uiMotion);
  if(document.body&&document.body.style&&document.body.style.setProperty)document.body.style.setProperty('--marker-opacity',String(s.markerOpacity));
  if(window.FishRenderStyle&&!envBuilt)FishRenderStyle.setPreset('western');
  sens = 0.0022 * s.sens;                       // 鼠标灵敏度
  if (Sfx && Sfx.setMasterVolume) Sfx.setMasterVolume(0.5 * s.sfx);
}

/** 当前剑气颜色（色盲友好时改为金黄色） */
function swordWaveColor() { return save.settings.colorblind ? 0xffd24a : 0x3fb0ff; }

/** 秒 → mm:ss */
function formatTime(sec) {
  var s = Math.max(0, Math.floor(sec || 0));
  var m = Math.floor(s / 60);
  return m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
}

/** 一局结束时更新历史记录，返回本次打破的记录名（用于「新纪录」提示） */
function updateRecords() {
  var broken = [];
  if (score > save.bestScore) { save.bestScore = score; broken.push('最高得分'); }
  if (playingTime > save.bestTime) { save.bestTime = playingTime; broken.push('最久存活'); }
  if (combo.rank > save.bestCombo) { save.bestCombo = combo.rank; broken.push('最高连杀'); }
  if (wave.number > save.bestWave) { save.bestWave = wave.number; broken.push('最远波次'); }
  if (currentStage() > save.bestStage) { save.bestStage = currentStage(); broken.push('最高阶段'); }
  if (bossKillCount > save.bestBoss) { save.bestBoss = bossKillCount; broken.push('最多 Boss 击破'); }
  if (broken.length) persistSave();
  return broken;
}

/** 填充结算界面统计（suffix: '' = 失败界面，'-v' = 通关界面）并显示新纪录 */
function fillResultStats(suffix, broken) {
  function set(id, val) { var el = document.getElementById(id); if (el) el.textContent = val; }
  set('final-time' + suffix, formatTime(playingTime));
  set('final-combo' + suffix, combo.rank >= 0 ? CFG.comboRanks[combo.rank] : '—');
  set('final-stage' + suffix, String(currentStage()));
  set('final-wave' + suffix, String(wave.number));
  var rec = document.getElementById('final-record' + suffix);
  if (rec) {
    if (broken && broken.length) {
      rec.classList.remove('hidden');
      var list = document.getElementById('final-record-list' + suffix);
      if (list) list.textContent = broken.join(' · ');
    } else {
      rec.classList.add('hidden');
    }
  }
}

/** 刷新主菜单的「历史最佳」显示 */
function refreshBestRecords() {
  var wrap = document.getElementById('best-records');
  if (!wrap) return;
  if (save.bestScore <= 0 && save.bestWave <= 0) { wrap.classList.add('hidden'); return; }
  wrap.classList.remove('hidden');
  function set(id, val) { var el = document.getElementById(id); if (el) el.textContent = val; }
  set('best-score', String(save.bestScore));
  set('best-time', formatTime(save.bestTime));
  set('best-combo', save.bestCombo >= 0 ? CFG.comboRanks[save.bestCombo] : '—');
  set('best-stage', String(save.bestStage));
  set('best-wave', String(save.bestWave));
  set('best-boss', String(save.bestBoss));
}

var lockMode = 'locked';          // 'locked' | 'fallback'（玩家明确选择的自由鼠标模式）
var pendingLockTimer = null;
var hintTimer = null;
var fbLastX = 0, fbLastY = 0, fbHasLast = false;
var fishTex = null, fishTexReady = false, fishSpawned = false;
// 敌人专用贴图（Boss 少女形态 / Q版射手 / Q版近战），缺失时统一回退到 fishTex
var enemyTex = { boss: null, ranged: null, melee: null };
var enemyTexReady = false;

/** 取敌人贴图：优先专用图，未就绪时回退到原版大肥鱼 */
// 只替换这三类：Boss / 常规鱼的射手形态 / 常规鱼近战形态与护盾鱼。
// 自爆鱼、治疗鱼、分裂鱼保持原版大肥鱼立绘不变。
function enemyTexture(kind, ranged) {
  if (kind === 'boss') return (enemyTexReady && enemyTex.boss) || fishTex;
  if (kind === 'normal' && ranged) return (enemyTexReady && enemyTex.ranged) || fishTex;
  if (kind === 'normal' || kind === 'shield') return (enemyTexReady && enemyTex.melee) || fishTex;
  return fishTex;   // bomber / healer / splitter 沿用原图
}

/** 异步加载三张敌人贴图；全部完成后把场上已有敌人的材质替换掉 */
function loadEnemyTextures() {
  if (!window.ENEMY_TEXTURES) return;
  var keys = ['boss', 'ranged', 'melee'];
  var pending = keys.length;
  keys.forEach(function (k) {
    var img = new Image();
    img.onload = function () {
      var tex = new THREE.CanvasTexture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      // 敌人贴身时贴图会被放大，开启各向异性过滤让斜视角度也不糊
      if (renderer && renderer.capabilities) {
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      }
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      enemyTex[k] = tex;
      if (--pending === 0) {
        enemyTexReady = true;
        refreshEnemyTextures();
      }
    };
    img.onerror = function () { if (--pending === 0) enemyTexReady = true; };
    img.src = window.ENEMY_TEXTURES[k];
  });
}

/** 贴图就绪后替换场上敌人的贴图（不动几何与阴影） */
function refreshEnemyTextures() {
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (!e || !e.mesh || !e.mesh.material) continue;
    e.mesh.material.map = enemyTexture(e.kind, e.ranged);
    e.mesh.material.needsUpdate = true;
  }
  if (boss && boss.mesh && boss.mesh.material) {
    boss.mesh.material.map = enemyTexture('boss', false);
    boss.mesh.material.needsUpdate = true;
  }
}
var enemies = [];              // 肥鱼列表
var obstacles = [];            // 碰撞体 {mesh, min, max}（含墙）
var wallMeshes = [];           // 子弹遮挡检测用 mesh 列表
var combatFx = null;
var radiation = FishRadiation.create(), bomberFx = null, radiationScreen = null;
var renderPipeline = null;
var particles = null;          // 粒子系统 {parts, posAttr, colAttr, cursor}
var gun = { group: null, recoil: 0, flashT: 0, light: null, flashMesh: null };
var crosshairTimer = null;
var dom = Object.create(null);

// ---------------------------------------------------------------- 音效（WebAudio 程序合成，无音频文件）
var Sfx = (function () {
  var ctx = null, master = null, noiseBuf = null;
  // 总音量可调（设置面板「音效」滑块）
  function setMasterVolume(v) { if (master) master.gain.value = Math.max(0, Math.min(1, v)); }
  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      var len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { return false; }
  }
  function tone(type, f0, f1, dur, vol) {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noiseHit(dur, filterType, f0, f1, vol) {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.02);
  }
  return {
    init: ensure,
    context: function(){return ensure()?ctx:null;},
    setMasterVolume: setMasterVolume,
    shoot:    function () { noiseHit(0.13, 'bandpass', 900, 220, 0.5); tone('sine', 160, 55, 0.11, 0.35); },
    radioTune:function(n){tone('sine',280+n*45,282+n*45,.115,.117);noiseHit(.08,'bandpass',600,1600,.075);},
    radioLock:function(){tone('sine',610,1200,.35,.14);},
    // The sound of the three physical memories matches the archive puzzle.
    chinaClink:function(){tone('sine',1285,1120,.46,.067);tone('sine',1930,1970,.21,.035);},
    roomBell:function(){tone('sine',755,755,.63,.12);tone('sine',565,565,.79,.08);},
    glassTap:function(){noiseHit(.055,'bandpass',483,199,.29);tone('triangle',327,210,.21,.21);tone('sine',717,651,.16,.045);},
    steamValve:function(){noiseHit(.46,'highpass',810,3300,.13);tone('sine',91,55,.28,.063);},
    clockStrike:function(){tone('triangle',131,51,.86,.21);noiseHit(.22,'lowpass',620,135,.43);},
    dockSignal:function(){
      if(!ensure())return;
      [0,.34,.68].forEach(function(offset,i){
        var start=ctx.currentTime+offset,osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type=i===2?'triangle':'sine';osc.frequency.setValueAtTime(672,start);
        if(i===2)osc.frequency.exponentialRampToValueAtTime(100,start+.06);
        gain.gain.setValueAtTime(.14,start);gain.gain.exponentialRampToValueAtTime(.001,start+(i===2?.066:.22));
        osc.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+.24);
      });
    },
    pulseWarn:function(){tone('triangle',540,330,.32,.18);},
    tripAlarm:function(){tone('triangle',740,210,.59,.28);},
    motor:function(){
      if(!ensure())return null;
      var osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type='triangle';gain.gain.value=0;osc.connect(gain);gain.connect(master);osc.start();
      return {
        update:function(v){osc.frequency.setTargetAtTime(62+v*5.1,ctx.currentTime,.07);gain.gain.setTargetAtTime(v<0?0:.038+v*.004,ctx.currentTime,.035);},
        dispose:function(){osc.stop();osc.disconnect();gain.disconnect();}
      };
    },
    hitFish:  function () { noiseHit(0.07, 'highpass', 1800, 1200, 0.32); tone('sine', 950, 420, 0.08, 0.2); },
    helmet: function(){tone('triangle',2100,870,.16,.19);tone('sine',1380,620,.23,.12);},
    fishDie:  function () { tone('sine', 520, 140, 0.28, 0.45); noiseHit(0.22, 'lowpass', 700, 300, 0.3); },
    hurt:     function () { tone('triangle', 170, 90, 0.22, 0.45); noiseHit(0.12, 'lowpass', 400, 200, 0.25); },
    jump:     function () { tone('sine', 280, 560, 0.14, 0.16); },
    step:     function () { noiseHit(0.05, 'lowpass', 500, 300, 0.07); },
    gameover: function () { tone('sawtooth', 400, 70, 0.9, 0.3); },
    reloadStart: function () {
      noiseHit(0.05, 'highpass', 2600, 2000, 0.22);
      setTimeout(function () { noiseHit(0.05, 'highpass', 3300, 2500, 0.25); }, 130);
    },
    reloadDone: function () { noiseHit(0.06, 'bandpass', 1400, 800, 0.3); tone('square', 700, 350, 0.07, 0.12); },
    boltPull: function () { noiseHit(.08,'highpass',2400,1500,.16);tone('triangle',880,520,.045,.07); },
    boltClose: function () { noiseHit(.055,'bandpass',1200,750,.22);tone('square',360,180,.035,.08); },
    empty: function () { tone('square', 190, 120, 0.14, 0.2); },
    pickupAmmo: function () { tone('sine', 680, 1300, 0.13, 0.22); setTimeout(function () { tone('sine', 1040, 1500, 0.1, 0.18); }, 90); },
    bossAlarm: function () {
      tone('sawtooth', 90, 45, 0.7, 0.4);
      setTimeout(function () { tone('sawtooth', 90, 45, 0.7, 0.4); }, 750);
    },
    bossHit: function () { tone('sine', 260, 90, 0.16, 0.4); noiseHit(0.08, 'lowpass', 500, 200, 0.3); },
    bossShoot: function () { tone('triangle', 380, 240, 0.12, 0.2); },
    throwNade: function () { noiseHit(0.12, 'highpass', 800, 2400, 0.15); },
    nadeBounce: function (strength) { noiseHit(.055, 'lowpass', 1700, 340, Math.min(.13,.018+strength*.008)); },
    nadeLand: function () { tone('square', 300, 180, 0.06, 0.12); },
    fishShoot: function () { noiseHit(0.07, 'highpass', 1800, 900, 0.22); tone('square', 520, 220, 0.06, 0.12); },
    shellPing: function () { tone('square', 1250, 700, 0.05, 0.18); noiseHit(0.05, 'highpass', 3000, 2000, 0.15); },
    nadeBoom: function () {
      noiseHit(0.45, 'lowpass', 600, 80, 0.55);
      tone('sine', 110, 35, 0.5, 0.5);
      setTimeout(function () { tone('sine', 60, 30, 0.3, 0.3); }, 120);
    },
    bossDie: function () {
      tone('sawtooth', 200, 40, 1.0, 0.5);
      noiseHit(0.5, 'lowpass', 800, 150, 0.4);
      setTimeout(function () { tone('sine', 500, 900, 0.3, 0.3); }, 500);
    },
    pickupHealth: function () {
      tone('sine', 500, 760, 0.1, 0.2);
      setTimeout(function () { tone('sine', 760, 1080, 0.1, 0.2); }, 100);
      setTimeout(function () { tone('sine', 1080, 1400, 0.1, 0.2); }, 200);
    },
    // 作弊被抓：程序生成滑稽搞怪音符（歪斜下滑 + 偶尔滑稽高音与"啪"声）
    cheatNote: function (step) {
      var freqs = [392, 370, 349, 311, 349, 311, 294, 262];
      var f = freqs[step % freqs.length];
      tone('triangle', f, f * 0.8, 0.22, 0.38);
      if (step % 4 === 2) tone('square', f * 1.5, f * 1.15, 0.12, 0.12);
      if (step % 4 === 3) noiseHit(0.05, 'bandpass', 700, 320, 0.14);
    },
  };
})();

// ---------------------------------------------------------------- 背景音乐（游戏中循环 / 战败曲，低音量）
function initBgm() {
  try {
    if (typeof Audio === 'undefined') return;
    bgmEl = new Audio();
    bgmEl.src = 'assets/bgm.mp3';
    bgmEl.loop = true;
    bgmEl.volume = CFG.bgmVolume;
    bgmEl.preload = 'auto';
    overEl = new Audio();
    overEl.src = 'assets/gameover.mp3';
    overEl.loop = true;
    overEl.volume = 0.22;
    overEl.preload = 'auto';
    bossEl = new Audio();
    bossEl.src = 'assets/boss.mp3';
    bossEl.loop = true;
    bossEl.volume = 0;
    bossEl.preload = 'auto';
    progressEl = new Audio();
    progressEl.src = 'assets/progress.mp3';
    progressEl.loop = true;
    progressEl.volume = 0.16;
    progressEl.preload = 'auto';
    menuEl = new Audio();
    menuEl.src = 'assets/menu.mp3';
    menuEl.loop = true;
    menuEl.volume = menuVolTarget();
    menuEl.preload = 'auto';
  } catch (e) { bgmEl = null; overEl = null; bossEl = null; progressEl = null; menuEl = null; }
}

function safePlay(el) {
  if (!el) return;
  try {
    var pr = el.play();
    if (pr && pr.catch) pr.catch(function () {});
  } catch (e) {}
}

function gameoverMusic() {
  if(state!=='gameover'||gameMode==='story')return null;
  return gameMode==='pvp'&&PVP.over&&PVP.resultWin===true?pvpVictoryEl:overEl;
}
function playGameoverMusic() {
  var el=gameoverMusic();
  if(el&&el.paused&&(el!==pvpVictoryEl||pvpVictoryReady))safePlay(el);
}
function preparePvpVictoryMusic(team) {
  if(typeof Audio==='undefined')return;
  var track=PVP_VICTORY_MUSIC[team];if(!track)return;
  if(!pvpVictoryEl){
    pvpVictoryEl=new Audio();pvpVictoryEl.preload='none';pvpVictoryEl.loop=true;
    pvpVictoryEl.addEventListener('loadedmetadata',function(){
      pvpVictoryEl.currentTime=0;
      pvpVictoryReady=true;playGameoverMusic();
    });
  }
  pvpVictoryEl.pause();pvpVictoryEl.volume=Math.min(1,0.22*save.settings.bgm);
  if(pvpVictoryTeam!==team||pvpVictoryEl.readyState<1){
    pvpVictoryTeam=team;pvpVictoryReady=false;pvpVictoryEl.src=track;pvpVictoryEl.load();
  }else{pvpVictoryEl.currentTime=0;pvpVictoryReady=true;}
}
function clearGameoverBgmGesture() {
  if(!gameoverBgmHandler)return;
  document.removeEventListener('pointerdown',gameoverBgmHandler);
  document.removeEventListener('keydown',gameoverBgmHandler);gameoverBgmHandler=null;
}
function resetGameoverMusic() {
  clearGameoverBgmGesture();
  [overEl,pvpVictoryEl].forEach(function(el){if(el){el.pause();el.currentTime=0;}});
}

// 每帧同步音乐：战斗 / 菜单 / 失败，以及本方胜利的阵营结算曲
// Boss 战曲：生成后淡入（从小到大声）；Boss 死亡后 0.5s 匀速淡出，随后主 BGM 从暂停进度续播
function updateBgm(dt) {
  try {
    if(pvpVictoryEl&&gameoverMusic()!==pvpVictoryEl&&!pvpVictoryEl.paused)pvpVictoryEl.pause();
    if(gameMode==='story'&&state!=='menu'&&state!=='levelSelect'){[bgmEl,bossEl,menuEl,progressEl,overEl].forEach(function(a){if(a&&!a.paused)a.pause();});return;}
    // ---- 战斗曲音量包络 ----
    if (bossMusicTempo === 1) {                     // 淡入
      var bossTarget = bossVolTarget();
      bossMusicVol = Math.min(bossTarget, bossMusicVol + (bossTarget / CFG.bossMusicFadeIn) * dt);
      if (bossMusicVol >= bossTarget) bossMusicTempo = 2;
    } else if (bossMusicTempo === -1) {             // 淡出（匀速 0.5s → 0）
      bossMusicVol = Math.max(0, bossMusicVol - (bossVolTarget() / CFG.bossMusicFadeOut) * dt);
      if (bossMusicVol <= 0) {
        bossMusicTempo = 0;
        if (bossEl) {
          bossEl.pause();
          bossEl.currentTime = 0;                   // 完全关闭：进度归零，下次 Boss 生成从头播放（非暂停续播）
        }
      }
    }
    if (bossEl) bossEl.volume = bossMusicVol;
    var bossActive = bossMusicTempo !== 0;          // 淡入/播放/淡出期间战斗曲接管

    // ---- 菜单曲：开始/选关界面播放；进入游戏后 0.5 秒匀速淡出 ----
    if (state === 'menu' || state === 'levelSelect') {
      menuMusicOn = true;
      menuMusicVol = menuVolTarget();
      if (menuEl) {
        menuEl.volume = menuVolTarget();
        if (menuEl.paused) safePlay(menuEl);
      }
      if (bgmEl && !bgmEl.paused) bgmEl.pause();
      if (bossEl && !bossEl.paused) bossEl.pause();
      if (progressEl && !progressEl.paused) progressEl.pause();
      if (overEl && !overEl.paused) overEl.pause();
    } else if (state === 'playing' || state === 'reward' || state === 'skills') {
      // 从菜单进入游戏：来去曼波淡出收尾（音量包络独立于音频元素，元素存在时同步音量与停止）
      if (menuMusicOn) {
        menuMusicVol = Math.max(0, menuMusicVol - (menuVolTarget() / CFG.menuMusicFadeOut) * dt);
        if (menuEl) menuEl.volume = menuMusicVol;
        if (menuMusicVol <= 0.001) {
          menuMusicVol = 0;
          menuMusicOn = false;
          if (menuEl) { menuEl.pause(); menuEl.currentTime = 0; }
        }
      }
      // Boss 战：主 BGM 暂停（进度保留），战斗曲播放
      if (bossActive) {
        if (bgmEl && !bgmEl.paused) bgmEl.pause();
        if (bossEl && bossEl.paused) safePlay(bossEl);
        if (progressEl && !progressEl.paused) progressEl.pause();
      } else if (state === 'reward' || state === 'skills') {
        // 奖励窗口 / 技能查看界面：主 BGM 暂停，播放"进步的小曲"
        if (bgmEl && !bgmEl.paused) bgmEl.pause();
        if (progressEl) {
          if (progressMusicOn && progressEl.paused) safePlay(progressEl);
          else if (!progressMusicOn && !progressEl.paused) progressEl.pause();
        }
        if (bossEl && !bossEl.paused) bossEl.pause();
      } else {
        if (bgmEl && bgmEl.paused) safePlay(bgmEl);
        if (bossEl && !bossEl.paused) bossEl.pause();
        if (progressEl && !progressEl.paused) progressEl.pause();
      }
      if (overEl && !overEl.paused) overEl.pause();
    } else if (state === 'gameover') {
      if (bgmEl && !bgmEl.paused) bgmEl.pause();      // 战败：默认 BGM 停止
      if (bossEl && !bossEl.paused) bossEl.pause();   // 战斗曲停止
      if (progressEl && !progressEl.paused) progressEl.pause();
      if (menuEl && !menuEl.paused) menuEl.pause();
      if (overEl && gameoverMusic()!==overEl && !overEl.paused) overEl.pause();
      playGameoverMusic(); // 胜方按己方阵营选曲，败方仍播放原失败曲
    } else {
      if (bgmEl && !bgmEl.paused) bgmEl.pause();
      if (bossEl && !bossEl.paused) bossEl.pause();
      if (progressEl && !progressEl.paused) progressEl.pause();
      if (overEl && !overEl.paused) overEl.pause();
      if (menuEl && !menuEl.paused) menuEl.pause();
    }
  } catch (e) {}
}

// ---------------------------------------------------------------- 程序化贴图（canvas 生成）
function makeCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function toTex(c, repeatX, repeatY) {
  var t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1) : 1;
  if (repeatX) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeatX, repeatY); }
  return t;
}
function makeSkyTexture(theme) {
  var c = makeCanvas(4, 512);
  var x = c.getContext('2d');
  var g = x.createLinearGradient(0, 0, 0, 512);
  // 默认晴日天空；传主题时用主题的配色（血月/深夜等）
  var top = (theme && theme.skyTop) || '#2a63c8';
  var mid = (theme && theme.skyMid) || '#6ea9e8';
  var low = (theme && theme.skyLow) || '#cfe6f5';
  var bot = (theme && theme.skyBot) || '#dceef2';
  g.addColorStop(0.0, top);
  g.addColorStop(0.45, mid);
  g.addColorStop(0.78, low);
  g.addColorStop(1.0, bot);
  x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  return c;
}

/** 按主题生成天空背景贴图（缓存，避免重复绘制） */
var _skyTexCache = {};
function skyTextureFor(idx, theme) {
  if (!_skyTexCache[idx]) {
    var t = toTex(makeSkyTexture(theme));
    t.colorSpace = THREE.SRGBColorSpace;
    _skyTexCache[idx] = t;
  }
  return _skyTexCache[idx];
}
// 兜底：万一 base64 贴图加载失败，画一条卡通肥鱼
function makeFallbackFishTexture() {
  var c = makeCanvas(256, 256);
  var x = c.getContext('2d');
  x.clearRect(0, 0, 256, 256);
  x.fillStyle = '#2f7fd6';
  x.beginPath(); x.ellipse(128, 118, 78, 58, -0.12, 0, 6.283); x.fill();
  x.fillStyle = '#3f96ec';
  x.beginPath(); x.ellipse(112, 104, 46, 34, -0.12, 0, 6.283); x.fill();
  // 尾巴
  x.fillStyle = '#2568bd';
  x.beginPath(); x.moveTo(196, 118); x.lineTo(244, 92); x.lineTo(244, 144); x.closePath(); x.fill();
  // 背鳍
  x.beginPath(); x.moveTo(92, 62); x.lineTo(118, 34); x.lineTo(142, 62); x.closePath(); x.fill();
  // 眼睛
  x.fillStyle = '#fff'; x.beginPath(); x.arc(84, 100, 13, 0, 6.283); x.fill();
  x.fillStyle = '#123'; x.beginPath(); x.arc(80, 100, 6, 0, 6.283); x.fill();
  // 嘴
  x.strokeStyle = '#1c4d86'; x.lineWidth = 5; x.lineCap = 'round';
  x.beginPath(); x.moveTo(50, 122); x.quadraticCurveTo(58, 138, 74, 128); x.stroke();
  return c;
}
// 处理肥鱼贴图：若无透明通道则按四角颜色做色键抠图
function processFishImage(img) {
  try {
    var c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width || 1080;
    c.height = img.naturalHeight || img.height || 1080;
    var x = c.getContext('2d');
    if (!x) return null;
    x.drawImage(img, 0, 0);
    var idata = x.getImageData(0, 0, c.width, c.height);
    FishArt.removeBackground(idata.data, c.width, c.height);
    x.putImageData(idata, 0, 0);
    return c;
  } catch (e) { return null; }
}
function loadFishTexture() {
  if (fishTexReady) return;
  if (!window.FISH_TEXTURE_DATA) {
    fishTex = new THREE.CanvasTexture(makeFallbackFishTexture());
    fishTex.colorSpace = THREE.SRGBColorSpace;
    fishTexReady = true;
    ensureFishSpawned();
    return;
  }
  var img = new Image();
  img.onload = function () {
    var canvas = processFishImage(img) || makeFallbackFishTexture();
    fishTex = new THREE.CanvasTexture(canvas);
    fishTex.colorSpace = THREE.SRGBColorSpace;
    fishTexReady = true;
    ensureFishSpawned();
  };
  img.onerror = function () {
    fishTex = new THREE.CanvasTexture(makeFallbackFishTexture());
    fishTex.colorSpace = THREE.SRGBColorSpace;
    fishTexReady = true;
    ensureFishSpawned();
  };
  img.src = window.FISH_TEXTURE_DATA || '';
}

// ---------------------------------------------------------------- 场景搭建（沙漠城）
var _wallMat = null;
function addWallBox(cx, cz, sx, sz, h, noCollide) {
  if (!_wallMat) _wallMat = FishArt.material('wall');
  // 世界尺寸 UV：92m 城墙与 2m 矮墙的石块大小一致。
  var m = new THREE.Mesh(FishArt.boxGeometry(sx, h, sz), _wallMat);
  m.position.set(cx, h / 2, cz);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  if (!noCollide) {
    obstacles.push({ mesh: m, min: new THREE.Vector3(cx - sx / 2, 0, cz - sz / 2), max: new THREE.Vector3(cx + sx / 2, h, cz + sz / 2) });
    wallMeshes.push(m);
  }
  return m;
}
// ---------------------------------------------------------------- 每局随机掩体
// 每局在场地内随机散布若干箱子作为掩体；全部走 addWallBox，
// 因此自带碰撞体（obstacles）与射击遮挡（wallMeshes），玩家可跳上去、子弹会被挡住。
var randomCovers = [];

function clearRandomCovers() {
  clearTideRun();
  for (var i = 0; i < randomCovers.length; i++) {
    var m = randomCovers[i];
    scene.remove(m);
    for (var j = obstacles.length - 1; j >= 0; j--) if (obstacles[j].mesh === m) obstacles.splice(j, 1);
    for (var k = wallMeshes.length - 1; k >= 0; k--) if (wallMeshes[k] === m) wallMeshes.splice(k, 1);
    var ei = envObjects.indexOf(m);
    if (ei >= 0) envObjects.splice(ei, 1);
    FishArt.disposeTree(m);
  }
  randomCovers = [];
  if(ragdollSystem)ragdollSystem.syncObstacles(obstacles);
}

/** 无尽模式优先在五块开阔地各放一组补给，额外点位洗牌，一局仍是 5~9 个。 */
function spawnRandomCovers() {
  clearRandomCovers();
  var wanted = Math.floor(rand(5, 10));          // 5~9 个额外掩体
  var spX = CFG.spawnPoint[0], spZ = CFG.spawnPoint[1];
  // 中心、半宽与半深。让出四座门正前方，与首领入场区保持距离。
  var cells = [[-9,19,4,4],[10,25,5,5],[-30,2,4,5],[31,-5,5,6],[0,-34,5,3]];
  var extra = [[-20,-27,6,6],[21,-26,6,6],[-18,15.8,4,1.8],[28,20,3,3],[7,-17,2.7,3.4]];
  while (extra.length) cells.push(extra.splice(Math.floor(rand(0,extra.length)),1)[0]);
  var placed = 0, tries = 0;
  while (placed < wanted && tries < cells.length * 12) {
    var cell = cells[Math.floor(tries/12)];
    tries++;
    var sx = rand(1.1, 1.9), sz = rand(1.1, 1.9), h = rand(1.1, 1.9);
    var x = cell[0] + rand(-cell[2],cell[2]);
    var z = cell[1] + rand(-cell[3],cell[3]);

    // 保护①：不靠出生点太近（6 米内不放，避免开局被堵）
    if (Math.sqrt((x - spX) * (x - spX) + (z - spZ) * (z - spZ)) < 6) continue;
    if (CFG.bossSpawnPoints.some(function(p){ return Math.hypot(x-p[0],z-p[1]) < 6; })) continue;
    if (Math.abs(x)<3.2 || (Math.abs(z)<3.2 && Math.abs(x)<24)) continue;
    if (randomCovers.some(function(m){return Math.hypot(m.position.x-x,m.position.z-z)<7;})) continue;

    // 保护②：不与已有障碍重叠（留 1.3 米通行缓冲）
    var clear = true;
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (x + sx / 2 + 1.3 > o.min.x && x - sx / 2 - 1.3 < o.max.x &&
          z + sz / 2 + 1.3 > o.min.z && z - sz / 2 - 1.3 < o.max.z) { clear = false; break; }
    }
    if (!clear) continue;

    var m = addWallBox(x, z, sx, sz, h);         // 自带碰撞体 + 可被子弹击中
    m.geometry.dispose();
    m.geometry = new THREE.BoxGeometry(sx, h, sz);
    m.material = FishArt.material('crate');
    FishSceneDetail.dressCrate(m);
    randomCovers.push(m);
    tries = Math.ceil(tries/12) * 12;
    placed++;
  }
  debugLog('本局随机掩体：' + placed + ' 个（均带碰撞体积）', 'dbg-hit');
  if(ragdollSystem)ragdollSystem.syncObstacles(obstacles);
}

// 分段墙：沿 X 方向的墙，gaps = 开口区间 [[g0,g1],...]
function hWall(z, x0, x1, h, gaps) {
  var cur = Math.min(x0, x1), end = Math.max(x0, x1);
  var gl = (gaps || []).slice().sort(function (a, b) { return a[0] - b[0]; });
  gl.forEach(function (gp) {
    if (gp[0] > cur) addWallBox((cur + gp[0]) / 2, z, gp[0] - cur, 1, h);
    cur = Math.max(cur, gp[1]);
  });
  if (cur < end) addWallBox((cur + end) / 2, z, end - cur, 1, h);
}
// 沿 Z 方向的墙，gaps 同上
function vWall(x, z0, z1, h, gaps) {
  var cur = Math.min(z0, z1), end = Math.max(z0, z1);
  var gl = (gaps || []).slice().sort(function (a, b) { return a[0] - b[0]; });
  gl.forEach(function (gp) {
    if (gp[0] > cur) addWallBox(x, (cur + gp[0]) / 2, 1, gp[0] - cur, h);
    cur = Math.max(cur, gp[1]);
  });
  if (cur < end) addWallBox(x, (cur + end) / 2, 1, end - cur, h);
}

// 环境（地图/灯光/云等）在首次进入游戏时才构建；回主菜单时整体卸载，
// 这样主菜单不是"游戏场景已加载"的状态，也省下地图占用的内存与显存。
var envObjects = [];    // 本次构建出的环境对象
var envBuilt = false;   // 是否已构建（幂等保护）
var worldArt = null;
var activeWorldMode = null, fpsMap = null, storyHome = null;
var debugCameraOverride = null;   // 设置后 syncCamera 不再覆盖相机（调试截图用）
var storyStageId = null;          // 当前剧情关卡 id
var storyRuntime=null,storyAudioPending=null,storyViewMaterials=new Map();
function storyFirst(){return gameMode==='story'&&storyRuntime&&storyRuntime.firstPerson();}
function playerArenaLimit(){return storyRuntime&&storyRuntime.state.zone!=='home'?90:storyHome ? storyHome.half : fpsMap ? fpsMap.limit : CFG.arena + .2;}
var hemiLight = null, sunLight = null;   // 环境灯光（环境主题会调整它们）

// ---------------------------------------------------------------- 环境主题（每 10 波变化）
// 调整雾 / 两盏灯光 / 天空贴图（按主题程序化重绘并缓存），变化明显但成本极低
// 每种环境除了视觉，还挂一条「玩法修饰」（N5）——
// 让「环境剧变」是事件而不只是换皮。mod 缺省即基准值。
var ENV_MOD_DEFAULT = {
  supplyIntervalMul: 1,    // 补给刷新间隔倍率（越小刷得越勤）
  enemyDetectMul: 1,       // 敌人索敌距离倍率
  playerDmgMul: 1,         // 玩家伤害倍率
  enemyDmgMul: 1,          // 敌人伤害倍率
  nadeDmgMul: 1,           // 手雷伤害倍率
  nadeRadiusAdd: 0,        // 手雷半径附加（米）
};
var envMod = {};
for (var _emk in ENV_MOD_DEFAULT) envMod[_emk] = ENV_MOD_DEFAULT[_emk];

/** 读取环境修饰值（envMod 未就绪或字段异常时回退到默认值，避免 NaN/undefined 污染伤害计算） */
function envMul(key) {
  var fallback = (ENV_MOD_DEFAULT[key] !== undefined) ? ENV_MOD_DEFAULT[key] : 1;
  if (!envMod || typeof envMod[key] !== 'number' || !isFinite(envMod[key])) return fallback;
  return envMod[key];
}

var ENV_THEMES = [
  { name: '晴日沙漠', fog: 0xd9c8a8, fogNear: 42, fogFar: 150, hemiSky: 0xc8e0e0, hemiGnd: 0x9b815c, hemiInt: 0.72, sun: 0xffe4bb, sunInt: 2.2,
    skyTop: '#4b8da8', skyMid: '#a5c9cb', skyLow: '#dadbc5', skyBot: '#e5d8ba',
    mod: {}, rule: '基准环境' },
  { name: '黄昏',     fog: 0xd9a06a, fogNear: 32, fogFar: 130, hemiSky: 0xffd0a0, hemiGnd: 0x6a5038, hemiInt: 0.8, sun: 0xff9a50, sunInt: 1.35,
    skyTop: '#2c3f7a', skyMid: '#a86a9a', skyLow: '#f0a860', skyBot: '#ffd08a',
    mod: { supplyIntervalMul: 0.8 }, rule: '补给刷新间隔 -20%' },
  { name: '沙尘暴',   fog: 0xc8a860, fogNear: 14, fogFar: 72,  hemiSky: 0xe0c898, hemiGnd: 0x7a6844, hemiInt: 0.85, sun: 0xf0d090, sunInt: 1.05,
    skyTop: '#8a7038', skyMid: '#c8a860', skyLow: '#e0c890', skyBot: '#d8c088',
    mod: { enemyDetectMul: 0.7 }, rule: '视野骤降，但敌人索敌距离同步 -30%' },
  { name: '血月',     fog: 0x4a2030, fogNear: 26, fogFar: 105, hemiSky: 0xb07080, hemiGnd: 0x40202a, hemiInt: 0.6, sun: 0xff6070, sunInt: 0.85,
    skyTop: '#1a0c18', skyMid: '#4a1830', skyLow: '#8a2c38', skyBot: '#c04850',
    mod: { playerDmgMul: 1.1, enemyDmgMul: 1.1 }, rule: '敌我伤害双双 +10%（高风险高回报）' },
  { name: '深夜',     fog: 0x121c30, fogNear: 22, fogFar: 95,  hemiSky: 0x5070b0, hemiGnd: 0x202838, hemiInt: 0.55, sun: 0x90a0d0, sunInt: 0.7,
    skyTop: '#050a18', skyMid: '#0e1a34', skyLow: '#1c2c4c', skyBot: '#26385c',
    mod: { nadeDmgMul: 1.3, nadeRadiusAdd: 1.0 }, rule: '视野最差，但手雷伤害 +30%、半径 +1 米' },
];
var envIndex = 0;
var envTitleTimer = null;

/** 屏幕中央的半屏大字（渐显 → 停留 → 渐隐） */
function showEnvTitle(name) {
  var el = document.getElementById('env-title');
  if (!el) return;
  el.textContent = name;
  el.classList.add('show');
  clearTimeout(envTitleTimer);
  envTitleTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
}

/** 程序化环境贴图：全景渐变（天空 / 地平线 / 地面）+ 太阳亮斑。
    作为 scene.environment 为金属材质提供环境反射 ——
    否则枪械与火箭筒（金属度 0.65~0.8）在逆光下会退化成黑色剪影 */
function makeEnvMapTexture(theme) {
  var c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  var x = c.getContext('2d');
  var sky = x.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(0.55, theme.skyMid);
  sky.addColorStop(1, theme.skyLow);
  x.fillStyle = sky;
  x.fillRect(0, 0, 512, 128);
  var gnd = x.createLinearGradient(0, 128, 0, 256);
  gnd.addColorStop(0, theme.skyBot);
  gnd.addColorStop(1, '#' + new THREE.Color(theme.hemiGnd).getHexString());
  x.fillStyle = gnd;
  x.fillRect(0, 128, 512, 128);
  // 太阳亮斑（金属高光来源）
  var sun = x.createRadialGradient(140, 62, 0, 140, 62, 78);
  sun.addColorStop(0, '#' + new THREE.Color(theme.sun).getHexString());
  sun.addColorStop(0.35, 'rgba(255,248,220,0.15)');
  sun.addColorStop(1, 'rgba(255,245,210,0)');
  x.fillStyle = sun;
  x.fillRect(0, 0, 512, 200);
  var tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

var _envTexCache = {};
function envTextureFor(idx) {
  if (!_envTexCache[idx]) _envTexCache[idx] = makeEnvMapTexture(ENV_THEMES[idx]);
  return _envTexCache[idx];
}

/** 应用环境主题（idx 会自动取模）；announce = 是否播报 */
function applyEnvTheme(idx, announce) {
  if (!scene.fog || !hemiLight || !sunLight) return;
  envIndex = ((idx % ENV_THEMES.length) + ENV_THEMES.length) % ENV_THEMES.length;
  var t = ENV_THEMES[envIndex];
  scene.background = skyTextureFor(envIndex, t);   // 天空也跟随主题（血月/深夜等）
  // 天空变暗时，反射也必须变暗，否则夜间砂岩和水面仍被白天的 IBL 照亮。
  scene.environment = envTextureFor(envIndex);
  scene.fog.color.setHex(t.fog);
  scene.fog.near = t.fogNear;
  scene.fog.far = t.fogFar;
  hemiLight.color.setHex(t.hemiSky);
  hemiLight.groundColor.setHex(t.hemiGnd);
  hemiLight.intensity = t.hemiInt;
  sunLight.color.setHex(t.sun);
  sunLight.intensity = t.sunInt;
  FishArt.setTheme(worldArt, envIndex);
  if(fpsMap)FishFpsMap.applyLighting(scene,hemiLight,sunLight,renderer);
  else if(renderer)renderer.toneMappingExposure=1.12;
  if(window.FishRenderStyle){FishRenderStyle.applyTree(scene);FishRenderStyle.light(hemiLight,sunLight,renderer,!!fpsMap,envIndex);}

  // 玩法修饰：先复位默认值，再叠加本主题的 mod
  for (var mk in ENV_MOD_DEFAULT) envMod[mk] = ENV_MOD_DEFAULT[mk];
  if (t.mod) { for (var mk2 in t.mod) envMod[mk2] = t.mod[mk2]; }

  if (announce) {
    showNotice('环境变化 —— ' + t.name + (t.rule ? '（' + t.rule + '）' : ''));
    showEnvTitle(t.name);              // 屏幕中央半屏大字（渐显渐隐）
  }
}

/** 每 10 波推进一次环境（循环 5 种主题） */
function updateEnvByWave() {
  var want = Math.floor(wave.number / 10) % ENV_THEMES.length;
  if (want !== envIndex) applyEnvTheme(want, true);
}

function* buildEnvironmentSteps(mode) {
  mode = mode === 'pvp' ? 'pvp' : (mode === 'story' ? 'story' : 'endless');
  if (envBuilt && activeWorldMode === mode) return;
  if (envBuilt) unloadGameScene();
  activeWorldMode = mode;
  // 剧情模式第一幕：暖色室内「家」，不走体积雾与沙漠场景
  if (mode === 'story' && window.FishStoryHome) {
    fpsMap = null;
    var beforeStory = scene.children.slice();
    scene.background = new THREE.Color(0x21384c);
    scene.fog = null;
    var storyHelpers = {
      addWallBox: addWallBox,
      hWall: hWall,
      vWall: vWall,
    };
    storyHome = FishStoryHome.build(scene, obstacles, wallMeshes, storyHelpers);
    envObjects = scene.children.filter(function (o) { return beforeStory.indexOf(o) < 0; });
    envBuilt = true;
    hemiLight=storyHome.hemi;sunLight=storyHome.sun;
    scene.environment=null;renderer.toneMappingExposure=1.0;
    yield { progress: 70, label: '布置房间' };
    return;
  }
  storyHome = null;
  fpsMap = mode === 'pvp' ? FishFpsMap.createLayout() : null;
  var beforeChildren = scene.children.slice();
  scene.background = skyTextureFor(0, ENV_THEMES[0]);
  scene.fog = new THREE.Fog(0xd8c9a8, 45, 165);

  hemiLight = new THREE.HemisphereLight(0xc8e0e0, 0x9b815c, 0.72);
  scene.add(hemiLight);
  sunLight = new THREE.DirectionalLight(0xffe4bb, 2.2);
  sunLight.position.set(-40, 55, 30);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -55; sunLight.shadow.camera.right = 55;
  sunLight.shadow.camera.top = 55; sunLight.shadow.camera.bottom = -55;
  sunLight.shadow.camera.near = 4; sunLight.shadow.camera.far = 140;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);

  if (fpsMap) {
    // Independent FPS world: no endless props, random covers, water or waves.
    sunLight.position.set(-65,90,45);
    sunLight.shadow.camera.left=-100; sunLight.shadow.camera.right=100;
    sunLight.shadow.camera.top=100; sunLight.shadow.camera.bottom=-100;
    sunLight.shadow.camera.far=230;
    yield* FishFpsMap.buildSteps(scene,obstacles,wallMeshes,fpsMap);
    FishFpsMap.setDebugVisible(scene,debugMode);
    applyEnvTheme(0,false);
    envObjects=scene.children.filter(function(o){return beforeChildren.indexOf(o)<0;});
    envBuilt=true;
    return;
  }

  // 沙地
  var ground = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150),
    FishArt.material('sand')
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // ===== 四面边界城墙 =====
  addWallBox(0, -45.7, 92, 0.8, 5);
  addWallBox(0, 45.7, 92, 0.8, 5);
  addWallBox(-45.7, 0, 0.8, 92, 5);
  addWallBox(45.7, 0, 0.8, 92, 5);

  // ===== 中央建筑（四面墙 + 四门洞）=====
  hWall(-8.5, -11, 11, 3.4, [[-1.75, 1.75]]);
  hWall(8.5, -11, 11, 3.4, [[-1.75, 1.75]]);
  vWall(-10.5, -9, 9, 3.4, [[-1.75, 1.75]]);
  vWall(10.5, -9, 9, 3.4, [[-1.75, 1.75]]);

  // ===== 西走廊（A 长通道，x -22~-12, z -16~12）=====
  vWall(-22, -16, 12, 3.0);
  vWall(-12, -16, 12, 3.0);

  // ===== A 点围场（x -44~-33, z -42~-18）=====
  hWall(-42, -44, -33, 3.2);
  vWall(-44, -42, -18, 3.2);
  hWall(-18, -44, -33, 3.2, [[-35, -30]]);

  // ===== B 点围场（x 33~44, z -42~-18）=====
  hWall(-42, 33, 44, 3.2);
  vWall(44, -42, -18, 3.2);
  hWall(-18, 33, 44, 3.2, [[35, 40]]);

  // ===== 东走廊（B 洞，x 12~22, z -16~12）+ 顶棚与支柱 =====
  vWall(12, -16, 12, 3.0);
  vWall(22, -16, 12, 3.0);
  var roofM = new THREE.Mesh(FishArt.boxGeometry(10.4, 0.4, 10), _wallMat);
  roofM.position.set(17, 3.6, -11);
  roofM.castShadow = true; roofM.receiveShadow = true;
  scene.add(roofM);
  obstacles.push({ mesh: roofM, min: new THREE.Vector3(11.8, 3.4, -16), max: new THREE.Vector3(22.2, 3.8, -6) });
  wallMeshes.push(roofM);
  [[12.6, -14.8], [21.4, -14.8], [12.6, -7.2], [21.4, -7.2]].forEach(function (pp) {
    addWallBox(pp[0], pp[1], 0.6, 0.6, 3.4);
  });

  // ===== 南墙（玩家出生区分界，中央留 68m 大开口）+ 西南/东南延伸 =====
  hWall(20, -44, -34, 3.2);
  hWall(20, 34, 44, 3.2);
  vWall(-34, 20, 28, 3.0);
  vWall(34, 20, 28, 3.0);

  yield {progress:28,label:'搭建城墙与通道'};
  // ===== 木箱（沿用木箱纹理）=====
  var crateMat = FishArt.material('crate');
  function crate(cx, cz, stack) {
    var h = stack ? 1.65 : 0.95;
    var b = new THREE.Mesh(new THREE.BoxGeometry(1.9, h, 1.9), crateMat);
    b.position.set(cx, h / 2, cz);
    b.castShadow = true; b.receiveShadow = true;
    scene.add(b);
    obstacles.push({ mesh: b, min: new THREE.Vector3(cx - 1.0, 0, cz - 1.0), max: new THREE.Vector3(cx + 1.0, h, cz + 1.0) });
    wallMeshes.push(b);
    return b;
  }
  crate(-38.5, -21, true);  crate(-40, -36, false); crate(-35, -38, true);   // A 点
  crate(38.5, -21, true);   crate(40, -36, false); crate(35, -38, true);     // B 点
  crate(-17, -6, true);                                                       // 西走廊
  crate(5, 3, false);       crate(-5, -4, true);                              // 中央建筑
  crate(-12, 30, true);     crate(18, 34, false); crate(-25, 33, true);       // 南广场
  crate(27, 38, false);                                                        // 东南角

  // ===== 石头 =====
  var rockMat = FishArt.material('rock');
  [[-30, 12, 1.0], [28, 14, 0.9], [-8, -28, 1.1], [-38, 26, 0.85], [0, -16, 0.7]].forEach(function (pp) {
    var r = new THREE.Mesh(new THREE.DodecahedronGeometry(pp[2], 0), rockMat);
    r.position.set(pp[0], pp[2] * 0.5, pp[1]);
    r.scale.y = 0.55;
    r.castShadow = true; r.receiveShadow = true;
    scene.add(r);
    var rad = pp[2] + 0.5;
    obstacles.push({ mesh: r, min: new THREE.Vector3(pp[0] - rad, 0, pp[1] - rad), max: new THREE.Vector3(pp[0] + rad, pp[2] * 1.05, pp[1] + rad) });
    wallMeshes.push(r);
  });

  // ===== 干树（沙漠枯树 + 绿洲树）=====
  function tree(cx, cz, dry) {
    if (window.FishScenery && FishScenery.has('DatePalm') && (!dry || cx===42 || cx===-30)) {
      var palm = FishScenery.place(scene,'DatePalm',cx,0,cz,(cx+cz)*.84,1.08);
      obstacles.push({mesh:palm,min:new THREE.Vector3(cx-1.3,0,cz-1.3),max:new THREE.Vector3(cx+1.3,4.2,cz+1.3)});
      wallMeshes.push(palm);
      return;
    }
    var g = FishArt.palm(cx, cz, dry), trunk = g.userData.trunk;
    scene.add(g);
    obstacles.push({ mesh: trunk, min: new THREE.Vector3(cx - 1.3, 0, cz - 1.3), max: new THREE.Vector3(cx + 1.3, 4.2, cz + 1.3) });
    wallMeshes.push(trunk, g.userData.leaves);
  }
  tree(-42, 22, true);   tree(-24, 37, true);  tree(42, 24, true);  tree(-30, -6, true);
  tree(8, -29, true);    tree(-24, 26, false); tree(-32, 31, false);

  // ===== 绿洲水池（西南）=====
  var poolX = -28, poolZ = 28, poolR = 4;
  var poolWater = new THREE.Mesh(
    new THREE.CircleGeometry(poolR, 36),
    FishArt.material('water')
  );
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(poolX, 0.04, poolZ);
  poolWater.receiveShadow = true;
  scene.add(poolWater);
  var poolRim = new THREE.Mesh(
    new THREE.TorusGeometry(poolR + 0.3, 0.16, 8, 40),
    FishArt.material('base')
  );
  poolRim.rotation.x = -Math.PI / 2;
  poolRim.position.set(poolX, 0.16, poolZ);
  poolRim.castShadow = true; poolRim.receiveShadow = true;
  scene.add(poolRim);
  obstacles.push({ mesh: poolRim, min: new THREE.Vector3(poolX - poolR - 0.4, 0, poolZ - poolR - 0.4), max: new THREE.Vector3(poolX + poolR + 0.4, 0.5, poolZ + poolR + 0.4) });
  wallMeshes.push(poolWater, poolRim);

  // ===== 油桶 =====
  var barrelMat = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.7, metalness: 0.3 });
  [[-16, 22], [20, 24], [-6, -14]].forEach(function (bp) {
    var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.95, 12), barrelMat);
    bar.position.set(bp[0], 0.48, bp[1]);
    bar.castShadow = true; bar.receiveShadow = true;
    scene.add(bar);
    obstacles.push({ mesh: bar, min: new THREE.Vector3(bp[0] - 0.5, 0, bp[1] - 0.5), max: new THREE.Vector3(bp[0] + 0.5, 1, bp[1] + 0.5) });
    wallMeshes.push(bar);
  });

  yield {progress:46,label:'布置场景物件'};
  worldArt = FishArt.build(scene, obstacles, poolWater);
  // 原墙顶已由合并檐口接管；同步加入射线遮挡，保留从高处射击的阻挡行为。
  wallMeshes.push(worldArt.wallCaps);
  yield {progress:62,label:'生成建筑细节与纹理'};
  worldArt.detail = FishSceneDetail.build(scene, obstacles, wallMeshes);
  FishFpsMap.setDebugVisible(scene,debugMode);
  // 先登记固定陈设，再抽取掩体，防止随机箱子与新摊位、货车重叠。
  spawnRandomCovers();
  scene.children.forEach(function (o) { if (o.userData.leaves) worldArt.palms.push(o.userData.leaves); });
  applyEnvTheme(envIndex, false);

  // 记录本次新建的对象，供卸载时整体移除
  envObjects = scene.children.filter(function (o) { return beforeChildren.indexOf(o) < 0; });
  envBuilt = true;
  yield {progress:76,label:'整理碰撞与场景资源'};
}
function buildEnvironment(mode){var steps=buildEnvironmentSteps(mode);while(!steps.next().done){}}

/** 卸载游戏场景（回主菜单时调用）：移除地图 / 灯光 / 云等全部环境对象并释放几何 */
function unloadGameScene() {
  clearTideRun();
  if(storyRuntime){storyRuntime.dispose();storyRuntime=null;}
  storyViewMaterials.forEach(function(m){m.dispose();});storyViewMaterials.clear();
  storyHome=null;setStoryHud(false);debugCameraOverride=null;
  clearWeaponPickup();
  if(renderPipeline)renderPipeline.release();if(reconFx){reconFx.dispose();reconFx=null;}closeScope();
  disposeRagdolls();
  disposePlayerCharacter();
  clearRadiation(true);
  clearGrenadeAction();player.motion.set(0,0,0);
  clearRandomCovers();
  for (var i = 0; i < envObjects.length; i++) {
    var o = envObjects[i];
    FishArt.disposeTree(o);
  }
  scene.environment = null;   // 解除环境反射
  if(renderer)renderer.toneMappingExposure=1.12;
  envObjects = [];
  envBuilt = false;
  activeWorldMode = null;fpsMap = null;
  wallMeshes = [];        // 子弹遮挡列表
  obstacles = [];         // 碰撞体列表
  randomCovers = [];      // 每局随机掩体
  worldArt = null;
  hemiLight = sunLight = null;
  minimap.ready=false;minimap.off=null;minimap.fieldBase=null;
}

// ---------------------------------------------------------------- 小地图（左下角圆形、随视角旋转）
var minimap = { off: null, ready: false };

function buildMiniMap() {
  var pxPerM = 8, extent = fpsMap ? fpsMap.half + 3 : 48, HALF = extent * pxPerM;
  minimap.extent = extent;
  var off = document.createElement('canvas');
  off.width = HALF * 2; off.height = HALF * 2;
  var x = off.getContext('2d');
  if (!x) return;
  x.fillStyle = '#8a744f'; x.fillRect(0, 0, HALF * 2, HALF * 2);
  if(fpsMap&&fpsMap.surfaces){
    x.fillStyle='#403d36';x.fillRect(0,0,HALF*2,HALF*2);
    fpsMap.surfaces.slice().sort(function(a,b){return (a.y||0)-(b.y||0);}).forEach(function(s){
      var y=s.kind==='ramp'?Math.max(s.a,s.b):s.y;
      x.fillStyle=y>4?'#d4bd89':y>2?'#a99a76':y>0?'#8e876f':'#6b7168';
      x.fillRect((s.x0+extent)*pxPerM,(s.z0+extent)*pxPerM,(s.x1-s.x0)*pxPerM,(s.z1-s.z0)*pxPerM);
      if(s.kind==='ramp'){x.strokeStyle='rgba(242,223,167,.65)';x.lineWidth=2;for(var k=1;k<6;k++){var f=k/6;x.beginPath();if(s.axis==='x'){var xx=(s.x0+(s.x1-s.x0)*f+extent)*pxPerM;x.moveTo(xx,(s.z0+extent)*pxPerM);x.lineTo(xx,(s.z1+extent)*pxPerM);}else{var zz=(s.z0+(s.z1-s.z0)*f+extent)*pxPerM;x.moveTo((s.x0+extent)*pxPerM,zz);x.lineTo((s.x1+extent)*pxPerM,zz);}x.stroke();}}
    });
  }
  // 绿洲水池
  if (!fpsMap) {x.fillStyle = '#3f9ad6';
  x.beginPath(); x.arc((-28 + extent) * pxPerM, (28 + extent) * pxPerM, 4 * pxPerM, 0, 6.283); x.fill();}
  // 静态建筑/障碍
  for (var i = 0; i < obstacles.length; i++) {
    var o = obstacles[i];
    if(fpsMap&&(o.kind==='terrain'||o.kind==='roof'||o.kind==='arch'))continue;
    var x0 = (o.min.x + extent) * pxPerM, z0 = (o.min.z + extent) * pxPerM;
    var w = (o.max.x - o.min.x) * pxPerM, h = (o.max.z - o.min.z) * pxPerM;
    var col = '#b89a68';
    if (fpsMap&&o.kind==='landmark') col = '#e3b76e';
    else if (o.min.y > 2) col = fpsMap ? 'rgba(190,167,128,0.25)' : 'rgba(96,104,122,0.95)';
    else if (o.mesh && o.mesh.geometry && o.mesh.geometry.type === 'DodecahedronGeometry') col = '#9a8a70';
    else if (o.mesh && o.mesh.geometry && o.mesh.geometry.type === 'CylinderGeometry') col = '#7a6a48';
    x.fillStyle = col;
    x.fillRect(x0, z0, w, h);
  }
  if (fpsMap) {
    x.font='bold 28px sans-serif';x.textAlign='center';x.fillStyle='#fff0c6';
    if(!(gameMode==='pvp'&&PVP.rules==='conquest'))fpsMap.zones.forEach(function(p){x.fillText(p.short,(p.x+extent)*pxPerM,(p.z+extent)*pxPerM);});
    ['red','blue'].forEach(function(team){var z=fpsMap.baseZ*(team==='red'?1:-1);x.fillStyle=team==='red'?'#ff9282':'#80c8ff';x.fillRect((extent-14)*pxPerM,(extent+z-3)*pxPerM,28*pxPerM,6*pxPerM);});
  }
  minimap.off = off;
  minimap.fieldBase=null;
  minimap.ready = true;
}

function drawMiniMap() {
  if (!minimap.ready) return;
  var cv = dom.minimapCanvas;
  var x = cv && cv.getContext && cv.getContext('2d');
  if (!x) return;
  var W = 210, C = 105, R = 101;
  var scale = R / (fpsMap ? 62 : 48);
  var yaw = player.yaw, cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  var px = player.pos.x, pz = player.pos.z;
  x.clearRect(0, 0, W, W);
  x.fillStyle = 'rgba(14,20,30,0.82)';
  x.fillRect(0, 0, W, W);
  x.save();
  x.beginPath(); x.arc(C, C, R, 0, 6.283); x.clip();
  // 旋转的静态底图（小地图随玩家视角转动）
  x.save();
  x.translate(C, C);
  x.rotate(yaw);
  x.scale(scale / 8, scale / 8);
  x.translate(-(px + minimap.extent) * 8, -(pz + minimap.extent) * 8);
  x.drawImage(minimap.off, 0, 0);
  x.restore();
  function toScreen(wx, wz) {
    var dx = wx - px, dz = wz - pz;
    return [C + (dx * cosY - dz * sinY) * scale, C + (dx * sinY + dz * cosY) * scale];
  }
  // 敌人：红色小圆点；歼灭战里的队友：青蓝色（方便一眼分辨敌友）
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (!e.alive) continue;
    if(e.isBot){drawRadarActor(x,e,toScreen,3.2);continue;}
    var sp=toScreen(e.mesh.position.x,e.mesh.position.z);
    x.fillStyle='#ff5750';x.beginPath();x.arc(sp[0],sp[1],3.2,0,Math.PI*2);x.fill();
  }
  x.globalAlpha=1;
  if(tideRun&&gameMode==='endless')tideRun.radar(x,toScreen);
  if(flagView)flagView.map(x,toScreen,false,C,scale);
  // Boss：橙色描边的红色大圆点
  if (boss) {
    var bp = toScreen(boss.mesh.position.x, boss.mesh.position.z);
    x.beginPath(); x.arc(bp[0], bp[1], 5.6, 0, 6.283);
    x.fillStyle = '#ff3030'; x.fill();
    x.strokeStyle = '#ff8a00'; x.lineWidth = 2; x.stroke();
  }
  // 补给物品（弹药=黄方块、血=红十字、护甲=青色圆帽+淡蓝描边）
  for (var it = 0; it < items.length; it++) {
    var itm = items[it];
    var ip = toScreen(itm.mesh.position.x, itm.mesh.position.z);
    var s = 3.4;
    if (itm.type === 'armor') {
      x.beginPath(); x.arc(ip[0], ip[1], s + 1.2, 0, 6.283);   // 圆帽顶
      x.fillStyle = '#5fc8ff';
      x.fill();
      x.beginPath(); x.arc(ip[0], ip[1], s + 1.2, 0, 6.283);   // 淡蓝描边
      x.strokeStyle = '#b5ecff'; x.lineWidth = 2;
      x.stroke();
      x.beginPath(); x.arc(ip[0] - s * 0.32, ip[1] - s * 0.32, s * 0.3, 0, 6.283); // 高光点缀
      x.fillStyle = '#d8f6ff';
      x.fill();
    } else {
      x.fillStyle = itm.type === 'ammo' ? '#ffd54a' : '#ff5d5d';
      x.fillRect(ip[0] - s, ip[1] - s, s * 2, s * 2);
      if (itm.type === 'ammo') {
        x.strokeStyle = '#ffffff'; x.lineWidth = 1.6;
        x.strokeRect(ip[0] - s, ip[1] - s, s * 2, s * 2);
      } else {
        x.strokeStyle = '#ffffff'; x.lineWidth = 1.8;
        x.beginPath();
        x.moveTo(ip[0] - s * 0.6, ip[1]); x.lineTo(ip[0] + s * 0.6, ip[1]);
        x.moveTo(ip[0], ip[1] - s * 0.6); x.lineTo(ip[0], ip[1] + s * 0.6);
        x.stroke();
      }
    }
  }
  x.restore();
  // 玩家：绿色带白色描边的 V 箭头（始终居中、指向视野正前方）
  x.beginPath();
  x.moveTo(C, C - 9);
  x.lineTo(C - 7, C + 6);
  x.lineTo(C, C + 3);
  x.lineTo(C + 7, C + 6);
  x.closePath();
  x.lineJoin = 'round';
  x.strokeStyle = '#ffffff'; x.lineWidth = 3;
  x.stroke();
  x.fillStyle = gameMode==='pvp'?'#ffdb83':'#2eff6a'; x.fill();
}

function drawRadarActor(ctx,actor,project,r){
  var hostile=actor.team!==PVP.myTeam,point=actor.mesh.position,age=0;
  if(hostile){
    var report=pvpTactics&&pvpTactics.contacts[PVP.myTeam][actor.pvpId];
    if(!report||(age=pvpTactics.clock-report.time)>3)return;
    point=report.position;
  }
  var p=project(point.x,point.z),color=actor.team==='red'?'#ff9985':'#80cfff';
  ctx.globalAlpha=hostile?Math.max(.28,1-age/3):1;ctx.beginPath();
  if(hostile){ctx.moveTo(p[0],p[1]-r*1.45);ctx.lineTo(p[0]+r*1.24,p[1]);ctx.lineTo(p[0],p[1]+r*1.45);ctx.lineTo(p[0]-r*1.24,p[1]);ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=1.9;ctx.stroke();}
  else{ctx.arc(p[0],p[1],r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#182c36';ctx.lineWidth=1;ctx.stroke();}
  ctx.globalAlpha=1;
}
function setFieldMap(open){
  if(!dom.fieldMap)return;
  dom.fieldMap.hidden=!open;
  if(document.body)document.body.classList.toggle('field-map-open',!!open);
  if(open)drawFieldMap();
}
function fieldMapBase(side){
  if(minimap.fieldBase)return minimap.fieldBase;
  var cv=document.createElement('canvas');cv.width=cv.height=side;
  var ctx=cv.getContext('2d'),extent=minimap.extent,scale=side/(extent*2);
  function at(v){return (v+extent)*scale;}
  function rect(x,z,w,d){ctx.fillRect(at(x),at(z),w*scale,d*scale);}
  ctx.fillStyle='#152b34';ctx.fillRect(0,0,side,side);
  ctx.fillStyle='#40575a';rect(-fpsMap.half,-fpsMap.half,fpsMap.half*2,fpsMap.half*2);
  fpsMap.surfaces.slice().sort(function(a,b){return (a.y||0)-(b.y||0);}).forEach(function(s){
    var h=s.kind==='ramp'?Math.max(s.a,s.b):s.y;
    ctx.fillStyle=h>4?'#9e9975':h>2?'#849582':h>0?'#73897a':'#607e79';rect(s.x0,s.z0,s.x1-s.x0,s.z1-s.z0);
    if(s.kind==='ramp'){
      ctx.strokeStyle='#cbd0a9';ctx.lineWidth=1;ctx.beginPath();
      for(var i=1;i<6;i++){var f=i/6;if(s.axis==='x'){var x=at(s.x0+(s.x1-s.x0)*f);ctx.moveTo(x,at(s.z0));ctx.lineTo(x,at(s.z1));}
        else{var z=at(s.z0+(s.z1-s.z0)*f);ctx.moveTo(at(s.x0),z);ctx.lineTo(at(s.x1),z);}}
      ctx.stroke();
    }
  });
  ctx.lineWidth=1;ctx.strokeStyle='rgba(173,207,195,.12)';ctx.beginPath();
  for(var k=-70;k<=70;k+=10){ctx.moveTo(at(k),0);ctx.lineTo(at(k),side);ctx.moveTo(0,at(k));ctx.lineTo(side,at(k));}ctx.stroke();
  fpsMap.solids.forEach(function(s){
    if(s.kind==='terrain'||s.kind==='roof'||s.kind==='arch'||s.min.y>6)return;
    var x=at(s.min.x),z=at(s.min.z),w=s.w*scale,d=s.d*scale;
    ctx.fillStyle=s.kind==='landmark'?'#cc9955':s.kind==='crate'||s.kind==='prop'?'#a58966':'#243942';ctx.fillRect(x,z,w,d);
    if(w>6&&d>6){ctx.strokeStyle='#77908d';ctx.lineWidth=1;ctx.strokeRect(x+.5,z+.5,w-1,d-1);}
  });
  function label(x,z,text,ink,major){
    ctx.font=(major?'bold 18px':'600 15px')+' "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    var w=ctx.measureText(text).width+12,h=major?24:20;ctx.fillStyle='#17313bed';ctx.fillRect(at(x)-w/2,at(z)-h/2,w,h);
    ctx.fillStyle=ink;ctx.fillText(text,at(x),at(z)+1);
  }
  var names={A:'A 高台',MID:'中门',B:'B 城堡',SHORT:'短桥',UPPER:'上洞',LOWER:'下洞',LONG:'长街',PIT:'低坑'};
  if(conquest){names.A='高台';names.B='城堡';}
  fpsMap.zones.forEach(function(zone){if(conquest&&(zone.short==='POOL'||zone.short==='SHORT'))return;var major=zone.short==='A'||zone.short==='B';label(zone.x,zone.z,names[zone.short]||zone.name,major?'#ffde94':'#dae5d9',major);});
  ['red','blue'].forEach(function(team){
    var sign=team==='red'?1:-1,baseZ=fpsMap.baseZ*sign;ctx.fillStyle=team==='red'?'#b57868':'#6b9db2';
    rect(-13,baseZ-2,26,4);label(0,baseZ-sign*5.5,team==='red'?'红方基地':'蓝方基地',team==='red'?'#ffba9e':'#a8e2f7',false);
  });
  ctx.textAlign='left';ctx.fillStyle='#efddb7';ctx.font='bold 15px sans-serif';ctx.fillText('↑ 北',12,19);
  minimap.fieldBase=cv;return cv;
}
function drawFieldMap(){
  if(!fpsMap||!minimap.ready||!dom.fieldMap||dom.fieldMap.hidden)return;
  var cv=dom.fieldMapCanvas,ctx=cv.getContext('2d'),side=cv.width,extent=minimap.extent,scale=side/(extent*2);
  function project(x,z){return [(x+extent)*scale,(z+extent)*scale];}
  ctx.drawImage(fieldMapBase(side),0,0);
  if(flagView)flagView.map(ctx,project,true,side/2,scale);
  var px=player.pos.x,pz=player.pos.z,p=project(px,pz);
  var name=pz>53?'红方南区':pz< -57?'蓝方北区':'中路街区';
  if(pz<=53&&pz>=-57){
    var distance=23*23;
    fpsMap.zones.forEach(function(zone){var d=(zone.x-px)**2+(zone.z-pz)**2;if(d<distance){distance=d;name=conquest?({A:'东高台',B:'西城堡',SHORT:'天桥',LONG:'东长街',PIT:'低坑',POOL:'月池'}[zone.short]||zone.name):zone.name;}});
    if(conquest)conquest.flags.forEach(function(f){if(Math.hypot(f.x-px,f.z-pz)<f.r+2&&Math.abs(f.y-player.pos.y)<1.25)name=f.id+' · '+f.name;});
  }
  if(dom.fieldLocation.textContent!==name)dom.fieldLocation.textContent=name;
  enemies.forEach(function(actor){if(actor.isBot&&actor.alive)drawRadarActor(ctx,actor,project,4.1);});
  ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(-player.yaw);ctx.beginPath();ctx.moveTo(0,-10);
  ctx.lineTo(6.8,6);ctx.lineTo(0,3);ctx.lineTo(-6.8,6);ctx.closePath();ctx.fillStyle='#ffe29a';ctx.fill();
  ctx.strokeStyle='#1d2b34';ctx.lineWidth=2;ctx.stroke();ctx.restore();
}

// ---------------------------------------------------------------- 玩家
function buildPlayer() {
  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  syncCamera();
}

// ---------------------------------------------------------------- 散布与后坐力（FPS 手感）
// spreadBloom: 0 = 首发精准，1 = 连射到最散；开火累加、停火衰减
var spreadBloom = 0;
var recoilSeq = 0;
// 固定水平后坐力序列（左/右交替），比纯随机更可练、更可预测
var RECOIL_PATTERN = [0.45, -0.52, 0.62, -0.38, 0.5, -0.6, 0.4, -0.45];
var RECOIL_PITCH = 0.011;      // 每发抬枪幅度
var RECOIL_YAW = 0.0075;       // 每发水平偏转幅度
var BLOOM_PER_SHOT = 0.17;     // 每发增加的扩散
var BLOOM_DECAY = 2.4;         // 每秒衰减

/** 当前有效散布（基础散布 × 连射扩散） */
function spreadNow() {
  var w = weaponDef();
  var base = (w && w.spread) ? w.spread : 0;
  if(currentWeapon==='sniper'&&scopeBlend>.95){var speed=Math.hypot(player.motion.x,player.motion.z);base=.00045+Math.min(speed,8)*.0012+(player.onGround?0:.022);}
  return base * (1 + spreadBloom * 2.6);
}

// Scope state is local to this viewer. Recon timestamps belong to the match,
// never the character/respawn loadout, so dying cannot replenish the skill.
var scopeHeld=false,scopeInputHeld=false,scopeBlend=0,reconReadyAt=0,reconActiveUntil=0,reconFx=null,sniperCycle=null;
function scopeContext(){return state==='playing'&&player.hp>0&&gameMode!=='story'&&currentWeapon==='sniper'&&!weaponSwitch&&!ammo.reloading&&!grenadeAction&&!hasDeathView();}
function canScope(){return scopeContext()&&!sniperCycle;}
function closeScope(immediate,keepInput){scopeHeld=false;if(!keepInput)scopeInputHeld=false;if(immediate){scopeBlend=0;if(camera){camera.fov=72;camera.updateProjectionMatrix();}var el=document.getElementById('sniper-scope');if(el)el.classList.add('hidden');if(document.body)document.body.classList.remove('sniper-scoped');}}
function cancelSniperCycle(){sniperCycle=null;}
function beginSniperCycle(){sniperCycle={time:0,reloadQueued:false};closeScope(true,true);if(gun.group)gun.group.visible=true;updateGogglesHUD();}
function updateSniperCycle(dt){
  if(!sniperCycle)return;
  if(player.hp<=0||currentWeapon!=='sniper'||weaponSwitch||ammo.reloading||gameMode==='story'){cancelSniperCycle();return;}
  if(state!=='playing')return;
  var old=sniperCycle.time;sniperCycle.time+=dt;
  if(old<FishSniperCycle.ejectAt&&sniperCycle.time>=FishSniperCycle.ejectAt)Sfx.boltPull();
  if(old<FishSniperCycle.lockAt&&sniperCycle.time>=FishSniperCycle.lockAt)Sfx.boltClose();
  if(sniperCycle.time>=FishSniperCycle.duration){var reloadQueued=sniperCycle.reloadQueued;cancelSniperCycle();if(reloadQueued)requestReload();if(scopeInputHeld&&canScope())scopeHeld=true;}
}
function reconEligible(){return FishEquipment.canRecon({pvp:gameMode==='pvp'&&pvpCanAct(),alive:player.hp>0&&state==='playing',character:localCharacter&&localCharacter.characterId,goggles:player.goggles});}
function activateRecon(){
  if(!reconEligible())return false;
  if(PVP.clock<reconReadyAt){showNotice('侦察冷却 · '+Math.ceil(reconReadyAt-PVP.clock)+' 秒');return false;}
  reconReadyAt=PVP.clock+FishEquipment.reconCooldown;reconActiveUntil=PVP.clock+FishEquipment.reconDuration;updateGogglesHUD();return true;
}
function updateGogglesHUD(){
  var el=document.getElementById('goggles-status');if(!el)return;
  var g=player.goggles,on=!!g&&!!g.id&&player.hp>0&&gameMode!=='story';el.classList.toggle('hidden',!on);
  if(on){var text='战术护目镜  '+g.charges+' / 4'+(g.charges?' · 头部减伤 20%':' · 已损坏');
    if(reconEligible())text+='  |  '+(PVP.clock<reconActiveUntil?'侦察 '+(reconActiveUntil-PVP.clock).toFixed(1)+'s':PVP.clock<reconReadyAt?'冷却 '+Math.ceil(reconReadyAt-PVP.clock)+'s':'V · 侦察就绪');
    if(el.textContent!==text)el.textContent=text;
  }
}
function updateScope(dt){
  if(!scopeContext())closeScope();else if(sniperCycle)closeScope(false,true);
  scopeBlend=clamp(scopeBlend+(scopeHeld?1:-1)*dt/0.18,0,1);
  if(camera){var fov=72+(22-72)*scopeBlend;if(Math.abs(camera.fov-fov)>.001){camera.fov=fov;camera.updateProjectionMatrix();}}
  var scoped=scopeBlend>.95&&scopeHeld,el=document.getElementById('sniper-scope');if(el)el.classList.toggle('hidden',!scoped);
  if(document.body)document.body.classList.toggle('sniper-scoped',scoped);
  if(!reconEligible())reconActiveUntil=0;
  updateGogglesHUD();
}

/** 准星随扩散张开（只在数值变化时写 DOM） */
var lastCrossGap = -1;
function updateCrosshairBloom() {
  var gap = Math.round(spreadBloom * 14);
  if (gap === lastCrossGap) return;
  lastCrossGap = gap;
  var ch = document.getElementById('crosshair');
  if (!ch || typeof ch.querySelector !== 'function') return;
  var up = ch.querySelector('.up'), down = ch.querySelector('.down');
  var left = ch.querySelector('.left'), right = ch.querySelector('.right');
  if (up) up.style.top = (-19 - gap) + 'px';
  if (down) down.style.top = (8 + gap) + 'px';
  if (left) left.style.left = (-19 - gap) + 'px';
  if (right) right.style.left = (8 + gap) + 'px';
}

// ---------------------------------------------------------------- 蹲下（FPS 基础动作）
// crouchT: 0 = 站立，1 = 完全蹲下；用指数插值平滑过渡
var crouchT = 0;
var CROUCH_EYE_MUL = .21 / 1.7;     // 与 v004 蹲姿的骨盆降低 0.105m × 角色缩放 2 对齐。
var CROUCH_SPEED_MUL = 0.5;    // 蹲下移速减半

/** 当前视高（蹲下会降低，跳跃/落地判定与相机共用） */
function eyeHeightNow() {
  return CFG.eyeHeight * (1 - CROUCH_EYE_MUL * crouchT);
}

// Death keeps the local view until the player explicitly chooses a teammate.
var deathView=null;
function hasDeathView(){return !!deathView&&gameMode==='pvp'&&PVP.active&&player.hp<=0;}
function deathViewTarget(){return hasDeathView()&&deathView.mode==='spectate'?enemies.find(function(e){return e.isBot&&e.team===PVP.myTeam&&e.alive&&e.pvpId===deathView.targetId;}):null;}
function corpseCameraCenter(){
  var p=localCorpse&&localCorpse.bodies[0].position;
  return p?new THREE.Vector3(p.x,Math.max(.24,p.y+.12),p.z):player.pos.clone().add(new THREE.Vector3(0,.35,0));
}
function updateDeathViewUI(){
  var el=document.getElementById('pvp-death-view');if(!el)return;
  el.classList.toggle('hidden',!hasDeathView());if(!hasDeathView())return;
  var target=deathViewTarget(),available=enemies.some(function(e){return e.isBot&&e.team===PVP.myTeam&&e.alive;});
  var label=document.getElementById('death-view-label'),hint=document.getElementById('death-view-hint'),button=document.getElementById('btn-spectate-next');
  if(label)label.textContent=target?'观战 · '+target.pvpName:deathView.mode==='waiting'?'观战队友已阵亡':'自身倒地视角';
  if(hint)hint.textContent=deathView.mode==='orbit'?(available?(isTouch?'滑动环绕自身 · 点按按钮切换视角':'移动鼠标环绕自身 · 左键观战队友 · 右键返回自身'):'暂无存活队友 · 可以继续环绕自身，等待重新部署'):(available?(isTouch?'点按按钮切换队友或返回自身':'左键切换下一位队友 · 右键返回自身'):(isTouch?'暂无存活队友 · 点按返回自身':'暂无存活队友 · 右键返回自身'));
  if(button)button.disabled=!available;
}
function resetDeathView(){deathView=null;updateDeathViewUI();}
function beginDeathView(){
  deathView={mode:'orbit',targetId:null,center:corpseCameraCenter(),yaw:player.yaw,pitch:clamp(-player.pitch,.28,1.15),distance:3.2,age:0,
    startPosition:camera.position.clone(),startQuaternion:camera.quaternion.clone(),needsRelease:fireHeld||touchFiring};
  fbHasLast=false;updateDeathViewUI();
}
function returnToCorpseView(){
  if(!hasDeathView()||state!=='playing')return false;
  deathView.mode='orbit';deathView.targetId=null;deathView.center.copy(corpseCameraCenter());deathView.age=.4;
  syncDeathCamera(0);updateDeathViewUI();return true;
}
function nextSpectator(){
  if(!hasDeathView()||state!=='playing'||deathView.needsRelease)return false;
  var allies=enemies.filter(function(e){return e.isBot&&e.team===PVP.myTeam&&e.alive;});
  if(!allies.length){returnToCorpseView();return false;}
  var index=allies.findIndex(function(e){return e.pvpId===deathView.targetId;});
  deathView.mode='spectate';deathView.targetId=allies[(index+1)%allies.length].pvpId;
  fireHeld=touchFiring=false;syncDeathCamera(0);updateDeathViewUI();return true;
}
function turnDeathCamera(dx,dy,sensitivity){
  if(!hasDeathView())return false;
  if(deathView.mode==='orbit'){
    deathView.yaw-=dx*sensitivity;deathView.pitch=clamp(deathView.pitch+dy*sensitivity,-.08,1.25);
    syncDeathCamera(0);
  }
  return true;
}
function syncDeathCamera(dt){
  if(!hasDeathView())return;
  var view=deathView,target=deathViewTarget();
  if(view.mode==='spectate'){
    if(!target){view.mode='waiting';updateDeathViewUI();return;} // Never silently change to a different teammate.
    var head=target.character.capsules[0],eye=(head.a.y+head.b.y)*.5,aim=target.brain.aim;
    camera.position.set(target.mesh.position.x,eye,target.mesh.position.z);
    camera.rotation.set(clamp(Math.atan2(aim.y-eye,Math.hypot(aim.x-camera.position.x,aim.z-camera.position.z)),-1.35,1.35),target.brain.yaw+Math.PI,0,'YXZ');return;
  }
  if(view.mode==='waiting')return;
  view.age+=Math.max(0,dt);view.center.lerp(corpseCameraCenter(),1-Math.exp(-dt*14));
  var c=view.center,cos=Math.cos(view.pitch),position=new THREE.Vector3(Math.sin(view.yaw)*cos,Math.sin(view.pitch),Math.cos(view.yaw)*cos).multiplyScalar(view.distance).add(c);
  var blend=clamp(view.age/.4,0,1);blend=blend*blend*(3-2*blend);
  position.lerpVectors(view.startPosition,position,blend);position.y=Math.max(.18,position.y);
  // A padded camera boom retracts before walls/ceilings; never push it to the other side.
  var delta=position.clone().sub(c),length=delta.length();
  if(length>.0001){delta.divideScalar(length);var safe=FishHitboxes.wallDistance(c,delta,obstacles,length,.16);position.copy(c).addScaledVector(delta,safe<length?Math.max(0,safe-.025):length);}
  camera.position.copy(position);camera.lookAt(c);
  if(blend<1)camera.quaternion.slerpQuaternions(view.startQuaternion,camera.quaternion.clone(),blend);
}
function syncCamera() {
  if (debugCameraOverride) return;   // 调试：截图/俯瞰场景时不让相机跟随玩家
  if(gameMode==='story'&&storyHome){
    if(storyRuntime&&storyRuntime.driving()){storyRuntime.chase(camera);return;}
    if(storyRuntime&&storyRuntime.step==='host'&&storyRuntime.state.modal==='dialog'){
      camera.position.set(.92,1.29,.55);camera.lookAt(2.15,1,-.45);return;
    }
    if(!storyFirst()){syncStoryCamera();return;}
  }
  if(hasDeathView()){syncDeathCamera(0);return;}
  var offX = 0, offY = 0, roll = 0, pitchOff = 0;

  // ① 受击抖动：短促的高频位移（命中/被打时）
  if (camFx.shake > 0.001) {
    var s = camFx.shake * 0.11;   // 受击抖动幅度（v0.3.0 起为原来的 2 倍）
    offX += rand(-s, s);
    offY += rand(-s, s);
    roll += rand(-s, s) * 0.5;
  }

  // ② 跳跃摆动：起跳后轻微摆动几下（频率与幅度已在原基础上减半）
  if (camFx.sway > 0.001) {
    var w = Math.sin(camFx.swayT * 8.5) * camFx.sway * 0.025;
    roll += w;
    pitchOff += w * 0.6;
    offX += Math.cos(camFx.swayT * 5.5) * camFx.sway * 0.01;
  }

  // ⑤ 行走晃动：频率与幅度均为跳跃的 1/5（持续轻微摇晃，步伐感）
  if (camFx.walk > 0.002) {
    var ww = Math.sin(camFx.walkT * 1.7) * camFx.walk * 0.005;
    roll += ww;
    pitchOff += ww * 0.6;
    offX += Math.cos(camFx.walkT * 1.1) * camFx.walk * 0.002;
  }

  // ⑥ 射击后坐：每发一次短促抖动（幅度 = 走路的 1.5 倍，0.1 秒内回正）
  if (camFx.fire > 0.002) {
    var fw = Math.sin(camFx.fireT * 34) * camFx.fire * 0.0075;
    roll += fw;
    pitchOff += fw * 1.15;                                  // 偏俯仰：更像后坐
    offX += Math.cos(camFx.fireT * 22) * camFx.fire * 0.003;
    offY += camFx.fire * 0.0035;                            // 轻微上顶
  }

  // ③ 落地回正：着地瞬间相机下沉 + 轻微前倾回弹，随后归位
  if (camFx.land > 0.001) {
    offY -= camFx.land * 0.13;
    pitchOff += camFx.land * 0.055;
    roll += Math.sin(camFx.landT * 24) * camFx.land * 0.03;
  }

  // Keep camera feedback inside the physical head clearance.
  offY=Math.min(offY,.08);
  camera.position.set(player.pos.x + offX, player.pos.y + eyeHeightNow() + offY, player.pos.z);
  camera.rotation.set(player.pitch + pitchOff, player.yaw, roll);
  if(storyRuntime&&storyRuntime.step==='pod'&&storyRuntime.state.modal==='dialog')camera.lookAt(0,1.66,-35);
}

// 摄像机反馈衰减（每帧调用）
function updateCamFx(dt) {
  if (camFx.shake > 0) camFx.shake = Math.max(0, camFx.shake - dt * 3.2);
  if (camFx.sway > 0) {
    camFx.swayT += dt;
    camFx.sway = Math.max(0, camFx.sway - dt * 2.4);
  }
  if (camFx.land > 0) {
    camFx.landT += dt;
    camFx.land = Math.max(0, camFx.land - dt * 5.5);
  }

  if (camFx.fire > 0) {
    camFx.fireT += dt;
    camFx.fire = Math.max(0, camFx.fire - dt * 11);   // 约 0.09 秒回正
  }

  // 行走晃动：按实际水平位移判断是否在走动（无需改移动逻辑），走动时淡入、停下淡出
  var ddx = player.pos.x - camFx.lastX;
  var ddz = player.pos.z - camFx.lastZ;
  camFx.lastX = player.pos.x;
  camFx.lastZ = player.pos.z;
  var speed = dt > 0 ? Math.sqrt(ddx * ddx + ddz * ddz) / dt : 0;
  var moving = (speed > 0.4 && player.onGround) ? 1 : 0;
  camFx.walk += (moving - camFx.walk) * Math.min(1, dt * 9);
  if (camFx.walk > 0.002) {
    // 走得快摇晃略快（基准 6 米/秒）
    camFx.walkT += dt * (0.7 + Math.min(1.3, speed / 6));
  }
}

// ---------------------------------------------------------------- 枪
function buildGun() {
  gun.group = new THREE.Group();
  camera.add(gun.group);
  gun.group.position.set(.28,-.27,-.55);
  gun.pistolGroup = FishCombat.playerWeapon('pistol');
  gun.rifleGroup = FishCombat.playerWeapon('rifle');
  gun.sniperGroup = FishCombat.playerWeapon('sniper');
  gun.knifeGroup = FishCombat.playerWeapon('knife');
  gun.lmgGroup=FishCombat.playerWeapon('lmg');gun.fishpistolGroup=FishCombat.playerWeapon('fishpistol');
  gun.group.add(gun.pistolGroup,gun.fishpistolGroup,gun.rifleGroup,gun.lmgGroup,gun.sniperGroup,gun.knifeGroup);
  gun.flashMesh = FishCombat.flashMesh();
  gun.light = new THREE.PointLight(0xffc46e,0,5,2);
  gun.group.add(gun.flashMesh,gun.light);
  combatFx = FishCombat.effects(scene);
  if(window.FishArcadeFX)FishArcadeFX.attach(scene,function(){return save.settings.particles;});
  applyWeaponVisual();
}

// ---------------------------------------------------------------- 粒子
function buildParticles() {
  var MAX=360, geo=new THREE.BufferGeometry();
  var pos=new Float32Array(MAX*3), col=new Float32Array(MAX*3), alpha=new Float32Array(MAX), sizes=new Float32Array(MAX);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aColor',new THREE.BufferAttribute(col,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAlpha',new THREE.BufferAttribute(alpha,1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize',new THREE.BufferAttribute(sizes,1).setUsage(THREE.DynamicDrawUsage));
  var mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{pixelScale:{value:500},uWestern:window.FishRenderStyle?FishRenderStyle.fxUniforms.western:{value:0}},
    vertexShader:'attribute vec3 aColor; attribute float aAlpha; attribute float aSize; uniform float pixelScale; varying vec3 vColor; varying float vAlpha; void main(){vColor=aColor;vAlpha=aAlpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*pixelScale/max(.1,-mv.z),1.0,56.0);}',
    fragmentShader:window.FishShaders?FishShaders.burstFragment:'varying vec3 vColor; varying float vAlpha; void main(){float r=length(gl_PointCoord-vec2(.5))*2.0; if(r>=1.0||vAlpha<=.001)discard;float soft=1.0-smoothstep(.12,1.0,r);gl_FragColor=vec4(vColor,vAlpha*soft);\n#include <colorspace_fragment>\n}'
  });
  particles={mesh:new THREE.Points(geo,mat),pos:pos,col:col,alpha:alpha,sizes:sizes,data:[],cursor:0,max:MAX};
  particles.mesh.frustumCulled=false;scene.add(particles.mesh);
}

function printBurst(kind,p,tint,height){
  if(window.FishArcadeFX&&p&&save.settings.particles)FishArcadeFX.burst(kind,p.x,(p.y||0)+(height||0),p.z,tint);
}
function spawnBurst(pos,hex,count,power) {
  if(!particles || !save.settings.particles)return;
  if(count>=10&&count<=20&&power>=3)printBurst('impact',pos,hex);
  var c=new THREE.Color(hex);
  for(var i=0;i<count;i++) {
    var idx=particles.cursor;particles.cursor=(idx+1)%particles.max;
    var p=particles.data[idx] || (particles.data[idx]={life:0});
    var a=rand(0,Math.PI*2),b=rand(.15,Math.PI*.85),sp=rand(power*.35,power);
    p.x=pos.x;p.y=pos.y;p.z=pos.z;p.vx=Math.cos(a)*Math.sin(b)*sp;p.vy=Math.cos(b)*sp+1.2;p.vz=Math.sin(a)*Math.sin(b)*sp;
    p.life=p.maxLife=rand(.25,.70);p.size=rand(.06,.19);
    particles.pos[idx*3]=p.x;particles.pos[idx*3+1]=p.y;particles.pos[idx*3+2]=p.z;
    particles.col[idx*3]=c.r;particles.col[idx*3+1]=c.g;particles.col[idx*3+2]=c.b;
    particles.alpha[idx]=.95;particles.sizes[idx]=p.size;
  }
  var a2=particles.mesh.geometry.attributes;
  a2.position.needsUpdate=a2.aColor.needsUpdate=a2.aAlpha.needsUpdate=a2.aSize.needsUpdate=true;
}

function updateParticles(dt) {
  if(!particles)return;
  particles.mesh.visible=!!save.settings.particles;
  if(!save.settings.particles){for(var q=0;q<particles.data.length;q++){if(particles.data[q])particles.data[q].life=0;particles.alpha[q]=0;}particles.mesh.geometry.attributes.aAlpha.needsUpdate=true;return;}
  particles.mesh.material.uniforms.pixelScale.value=(renderer.domElement.height||720)*.5*camera.projectionMatrix.elements[5];
  if(dt<=0)return;
  for(var i=0;i<particles.max;i++){
    var p=particles.data[i];if(!p||p.life<=0)continue;
    p.life-=dt;
    if(p.life<=0){particles.alpha[i]=0;continue;}
    p.vy+=CFG.gravity*.35*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.y<.025){p.y=.025;p.vy=Math.abs(p.vy)*.25;p.vx*=.8;p.vz*=.8;}
    var k=p.life/p.maxLife;particles.alpha[i]=.95*k*k;particles.sizes[i]=p.size*(.5+.5*k);
    particles.pos[i*3]=p.x;particles.pos[i*3+1]=p.y;particles.pos[i*3+2]=p.z;
  }
  var a=particles.mesh.geometry.attributes;a.position.needsUpdate=a.aAlpha.needsUpdate=a.aSize.needsUpdate=true;
}

// ---------------------------------------------------------------- 敌人（蓝色大肥鱼）
function makeFishMaterial(tex) {
  var mat = new THREE.MeshBasicMaterial({
    map: tex || fishTex, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide,
    toneMapped: false,
  });
  return mat;
}

// ---------------------------------------------------------------- 骨骼角色 / 分部位受击 / 武器扫掠
var localCharacter=null,viewCharacter=null,lastPartHit=null,ragdollSystem=null,localCorpse=null;
function equipHeadgear(owner,rig,helmet,goggles,character,chest){
  owner.chest=chest===FishEquipment.chestId?chest:null;owner.kitSkin=character;
  if(window.FishChest)FishChest.equip(rig,owner.chest);
  var gear=FishEquipment.normalizeKit({helmet:helmet,goggles:goggles});equipHelmet(owner,rig,gear.helmet,character);owner.goggles=FishEquipment.createGoggles(gear.goggles);
  if(gear.goggles&&rig&&window.FishGoggles)owner.goggles.object=FishGoggles.attach(rig);if(owner===player)updateGogglesHUD();
}
function clearGogglesObject(owner){
  if(owner.goggles&&owner.goggles.object){FishArt.disposeTree(owner.goggles.object);owner.goggles.object=null;}
}
function equipHelmet(owner,rig,id,character){
  clearGogglesObject(owner);
  owner.goggles=FishEquipment.createGoggles(null);
  if(owner.helmet&&owner.helmet.object)FishArt.disposeTree(owner.helmet.object);
  owner.helmet=FishEquipment.createHelmet(id,character);
  if(id===FishEquipment.helmetId&&rig)owner.helmet.object=FishHelmet.attach(rig);
  if(owner===player)updateHelmetHUD();
}
function dropHelmet(owner,direction){
  var h=owner.helmet;if(!h||!h.object)return;
  var object=h.object;h.object=null;h.charges=0;scene.attach(object);
  var travel=Math.hypot(owner.charDX||0,owner.charDZ||0)||1,speed=Math.min(12,owner.charSpeed||0);
  var motion=owner===player?player.motion:owner.brain&&owner.brain.jump?owner.brain.motion.velocity:{x:(owner.charDX||0)/travel*speed,y:0,z:(owner.charDZ||0)/travel*speed};
  ensureRagdolls().addLoose(object,{height:IRON_BOWL_MANIFEST.dimensions_m.height,width:IRON_BOWL_MANIFEST.dimensions_m.width,velocity:motion,impulse:direction,ttl:10});
  if(owner===player)updateHelmetHUD();
}
function helmetDamage(owner,damage,source){
  damage=FishEquipment.bodyDamage(owner.chest,owner.kitSkin,damage,source);
  var result=FishEquipment.protect(owner.helmet,damage,source);
  if(result.protected){
    var rig=owner===player?localCharacter:owner.character,head=rig&&rig.bones.Head;
    if(head&&save.settings.particles)spawnBurst(head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.25,0)),0xc5ecff,8,2);
    if(owner===player||(owner.mesh&&owner.mesh.position.distanceTo(player.pos)<25))Sfx.helmet();
    if(result.broken)dropHelmet(owner,source.direction);
    if(owner===player){updateHelmetHUD();showNotice(result.broken?'铁饭碗防护耗尽 · 已脱落':'铁饭碗抵挡爆头 · 剩余 '+owner.helmet.charges+' 次');}
    else if(source.attacker===true)showNotice(result.broken?'击落头盔':'头盔抵挡 · 剩余 '+owner.helmet.charges+' 次');
  }
  var goggles=FishEquipment.protectGoggles(owner.goggles,result.damage,source);
  if(goggles.broken)clearGogglesObject(owner);
  if(source&&source.hit)recordPartHit(source.hit,goggles.damage,owner===player?'player':owner.pvpId);
  if(goggles.protected&&owner===player){updateGogglesHUD();if(goggles.broken){reconActiveUntil=0;showNotice('战术护目镜耐久耗尽');}}
  return goggles.damage;
}
function updateHelmetHUD(){
  var el=document.getElementById('helmet-status');if(!el)return;
  var h=player.helmet,on=!!h&&!!h.object&&h.charges>0&&player.hp>0;el.classList.toggle('hidden',!on);
  if(on)el.textContent='铁饭碗  '+h.charges+' / 3 · '+(h.character==='deepseek'||h.character==='claude_fake'?'爆头免疫':'爆头减伤 85%');
}
function ensureRagdolls(){if(!ragdollSystem)ragdollSystem=FishRagdolls.create(obstacles);return ragdollSystem;}
function clearEnemyRagdoll(e){if(e.ragdoll&&ragdollSystem)ragdollSystem.remove(e.ragdoll);e.ragdoll=null;}
function startEnemyRagdoll(e,killer,blast){
  if(!e.character||e.ragdoll)return;
  var source=killer&&killer!==true&&killer.mesh?killer.mesh.position:player.pos;
  var direction=e.mesh.position.clone().sub(source);direction.y=0;if(direction.lengthSq()<.01)direction.set(.5,0,1);direction.normalize();
  e.mesh.visible=true;e.dyingT=0;if(e.groundShadow)e.groundShadow.visible=false;
  if(e.teamRing)e.teamRing.visible=false;if(e.teamTag)e.teamTag.visible=false;
  if(e.fuseHalo){FishArt.disposeTree(e.fuseHalo);e.fuseHalo=null;}
  if(e.bombMesh&&blast)e.bombMesh.visible=false;
  if(e.character.weapon&&e.character.weapon.flash)e.character.weapon.flash.visible=false;
  if(e.isBot&&e.corpseWeaponHidden&&e.character.weapon)e.character.weapon.visible=false;
  var motion=e.isBot&&e.brain&&e.brain.jump&&e.brain.motion;
  dropHelmet(e,direction);
  e.ragdoll=ensureRagdolls().add(e.character,{owner:e,ttl:e.isBot?Infinity:5,impulse:direction,velocity:motion&&motion.velocity||{x:direction.x*.6,y:0,z:direction.z*.6},blast:!!blast});
  if(e.isBot)e.brain.jump=null;
}
function clearLocalCorpse(){if(!localCorpse)return;if(ragdollSystem)ragdollSystem.remove(localCorpse);localCorpse.rig.dispose();localCorpse=null;}
function startLocalCorpse(killer){
  cancelSniperCycle();
  closeScope(true);reconActiveUntil=0;
  if(!localCharacter||localCorpse)return;
  var corpse=FishCharacters.create({weapon:gameMode==='pvp'&&currentWeapon!=='knife'?'unarmed':currentWeapon,character:localCharacter.characterId});corpse.root.position.copy(localCharacter.root.position);corpse.root.quaternion.copy(localCharacter.root.quaternion);scene.add(corpse.root);corpse.copyPoseFrom(localCharacter);
  if(window.FishChest)FishChest.equip(corpse,player.chest);
  var direction=killer&&killer.mesh?player.pos.clone().sub(killer.mesh.position):new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));direction.y=0;direction.normalize();
  dropHelmet(player,direction);
  // The local corpse has a separate skeleton. Transfer the worn goggles in
  // Head-local space so they follow its ragdoll instead of the hidden live rig.
  if(player.goggles&&player.goggles.object){corpse.bones.Head.add(player.goggles.object);player.goggles.object=null;}
  localCorpse=ensureRagdolls().add(corpse,{owner:'player',ttl:gameMode==='pvp'?Infinity:5,impulse:direction,velocity:player.motion});localCharacter.root.visible=false;
}
function updateRagdolls(dt){
  if(!ragdollSystem||['playing','gameover','victory'].indexOf(state)<0)return;
  ragdollSystem.update(dt).forEach(function(rec){
    if(rec===localCorpse){clearLocalCorpse();return;}
    var e=rec.owner;clearEnemyRagdoll(e);removeEnemyVisual(e);var i=enemies.indexOf(e);if(i>=0)enemies.splice(i,1);
  });
}
function disposeRagdolls(){
  resetDeathView();
  clearLocalCorpse();if(ragdollSystem){ragdollSystem.records.forEach(function(rec){if(rec.owner&&rec.owner!=='player'){rec.owner.ragdoll=null;rec.owner.mesh.visible=rec.owner.alive;}});ragdollSystem.dispose();ragdollSystem=null;}
}
function attachCharacter(e,weapon){
  e.character=FishCharacters.create({weapon:weapon,character:e.pvpSkin||'deepseek'});e.character.root.position.y=-e.baseY;e.mesh.add(e.character.root);
  e.charLastPos=e.mesh.position.clone();e.charYaw=0;return e.character;
}
function ensurePlayerCharacter(){
  var character=gameMode==='story'?'deepseek':gameMode==='pvp'?PVP.mySkin:INVENTORY.loadout.skin;
  if(!FishCharacters.ready(character))return;
  if(localCharacter&&localCharacter.characterId!==character){clearGrenadeAction();disposePlayerCharacter();}
  if(!localCharacter){localCharacter=FishCharacters.create({weapon:currentWeapon,local:true,character:character});scene.add(localCharacter.root);}
  if(!viewCharacter){viewCharacter=FishCharacters.create({weapon:currentWeapon,view:true,character:character});gun.group.add(viewCharacter.root);}
  applyWeaponVisual();syncLocalCharacter(0);
}
function disposePlayerCharacter(){
  cancelSniperCycle();
  if(localCharacter)localCharacter.dispose();if(viewCharacter)viewCharacter.dispose();localCharacter=viewCharacter=null;
  player.chest=null;reconActiveUntil=0;player.helmet=null;player.goggles=null;closeScope();updateHelmetHUD();updateGogglesHUD();
}
function cancelPlayerMelee(){if(localCharacter)localCharacter.cancelAttack();if(viewCharacter)viewCharacter.cancelAttack();gun.knifeAnim=null;}
function syncLocalCharacter(dt){
  if(!localCharacter)return;
  localCharacter.root.position.copy(player.pos);localCharacter.root.rotation.y=player.yaw+Math.PI;
  localCharacter.root.visible=player.hp>0&&!(storyRuntime&&storyRuntime.driving());
  var speed=Math.hypot(player.motion.x,player.motion.z),yaw=player.yaw+Math.PI;
  var params={weapon:storyFirst()?storyRuntime.state.bag.held:gameMode==='story'?'unarmed':currentWeapon,speed:speed,forward:Math.sin(yaw)*player.motion.x+Math.cos(yaw)*player.motion.z,side:Math.cos(yaw)*player.motion.x-Math.sin(yaw)*player.motion.z,
    grounded:player.onGround,crouch:crouchT>.5,pitch:gameMode==='story'&&!storyFirst()?0:player.pitch,reload:gameMode!=='story'&&ammo.reloading,reloadDuration:playerReloadTime()};
  if(sniperCycle&&gameMode!=='story')params.boltTime=sniperCycle.time;
  if(gameMode!=='story'&&grenadeAction)params.grenadeTime=grenadeAction.animTime;
  else if(currentWeapon==='grenade')params.grenadeTime=FishCharacters.grenade.pin_pull_seconds;
  params.grenadeHeld=currentWeapon==='grenade'&&(grenadeAction?!grenadeAction.released:nadeCount>0);
  if(gameMode==='story'){
    params.grenadeTime=undefined;params.grenadeHeld=false;
    if(storyFirst()&&WEAPONS[params.weapon]){params.reload=storyRuntime.state.reload>0;params.reloadDuration=WEAPONS[params.weapon].reloadTime;}
  }
  localCharacter.update(dt,params);viewCharacter.root.visible=gameMode!=='story'||!!(storyFirst()&&params.weapon!=='unarmed');
  if(viewCharacter.root.visible)viewCharacter.update(dt,Object.assign({},params,{crouch:false}));
  if(gameMode==='story'){localCharacter.finishAttack();viewCharacter.finishAttack();}
  gun.lmgGroup.visible=gun.fishpistolGroup.visible=gun.pistolGroup.visible=gun.rifleGroup.visible=gun.sniperGroup.visible=gun.knifeGroup.visible=false;
  if(viewCharacter.weapon){gun.muzzleTip=viewCharacter.weapon.muzzleTip;var tip=gun.muzzleTip.getWorldPosition(new THREE.Vector3());gun.group.worldToLocal(tip);gun.flashMesh.position.copy(tip);gun.light.position.copy(tip);}
}
function enemyWeaponId(e){return e.isBot?e.brain.weapon:e.kind==='healer'||e.kind==='bomber'?'unarmed':e.ranged?'fishpistol':'sword';}
function syncEnemyCharacter(e,dt){
  if(!e.character||!e.alive)return;
  var p=e.mesh.position,dx=e.charDX||0,dz=e.charDZ||0,speed=e.charSpeed||0;
  var attack=e.character.attack,id=enemyWeaponId(e);
  if(e.isBot){e.charYaw=e.brain.yaw;}else if(e.state==='chase'||e.state==='attack'||attack){e.charYaw=Math.atan2(player.pos.x-p.x,player.pos.z-p.z);}else if(speed>.08)e.charYaw=Math.atan2(dx,dz);
  e.mesh.rotation.set(0,e.charYaw,0);e.mesh.scale.setScalar(e.isChild?.72:1);
  if(!e.isBot)e.mesh.position.y=e.baseY+(e.kind==='splitter'?Math.abs(Math.sin(e.jumpPhase||0))*CFG.splitterJumpHeight:0);
  var aim=e.isBot?e.brain.aim:{x:player.pos.x,y:player.pos.y+eyeHeightNow()*.7,z:player.pos.z};
  var pitch=Math.atan2(aim.y-(p.y-.45),Math.hypot(aim.x-p.x,aim.z-p.z));
  e.character.update(dt,{weapon:id,speed:attack?0:speed,forward:Math.sin(e.charYaw)*dx+Math.cos(e.charYaw)*dz,side:Math.cos(e.charYaw)*dx-Math.sin(e.charYaw)*dz,
    boltTime:e.isBot&&id==='sniper'?PVP.clock-e.brain.lastSniperShot:undefined,
    grenadeTime:e.grenadeAction?e.grenadeAction.t:undefined,grounded:e.isBot?e.brain.motion.onGround:e.kind!=='splitter'||Math.abs(Math.sin(e.jumpPhase||0))<.1,reload:e.isBot&&e.brain.reload>0,reloadDuration:PVP_WEAPON_DEFS[id]&&FishEquipment.reloadSeconds(PVP_WEAPON_DEFS[id],e.chest,e.pvpSkin),
    aim:id==='lmg'||id==='rifle'||id==='sniper'||id==='pistol'||id==='fishpistol'?aim:null,pitch:0});
  if(e.isBot){e.pvpWeapon=id;e.gunMesh=e.character.weapon;}else if(e.ranged){e.gunMesh=e.character.weapon;e.swordMesh=null;}else{e.swordMesh=e.character.weapon;e.gunMesh=null;}
  if(e.character.weapon&&e.character.weapon.flash)e.character.weapon.flash.visible=e.shotFlash>0;
  updateEnemyShadow(e,1.3*(e.isChild?.72:1));
}
function characterRay(e,o,d,max,pad){
  if(e.rig)return FishHitboxes.raycast(o,d,e.rig.capsules,max,pad);
  if(e.character){e.character.updateCapsules();return FishHitboxes.raycast(o,d,e.character.capsules,max,pad);}
  var t=raySphere(o,d,e.mesh.position,CFG.fishHitRadius*(e===boss?CFG.bossSizeMul:1));return t>=0&&t<=max?{distance:t,part:'chest',multiplier:1,point:o.clone().addScaledVector(d,t)}:null;
}
function playerRay(o,d,max,pad){if(!localCharacter)return null;localCharacter.updateCapsules();return FishHitboxes.raycast(o,d,localCharacter.capsules,max,pad);}
function recordPartHit(hit,damage,target){lastPartHit={part:hit.part,multiplier:hit.multiplier,damage:damage,target:target};}
function bodyCapsules(e){
  if(e==='player')return localCharacter?localCharacter.capsules:[];
  if(e.character)return e.character.capsules;
  if(e.rig)return e.rig.capsules;
  var p=e.mesh.position;return [{part:'chest',multiplier:1,a:{x:p.x,y:p.y-1.2,z:p.z},b:{x:p.x,y:p.y+1.2,z:p.z},radius:1.5}];
}
function resolveBlade(rig,owner,oldBodies){
  var atk=rig.attack;if(!atk)return;var blade=rig.readBlade(),previous=atk.previousBlade||blade;
  var from=atk.previousTime,to=atk.time,start=atk.events.active_start,end=atk.events.active_end;
  if(to>=start&&from<=end&&to>from){
    function at(t){var k=clamp((t-from)/(to-from),0,1);return {a:previous.a.clone().lerp(blade.a,k),b:previous.b.clone().lerp(blade.b,k),radius:blade.radius,length:blade.length};}
    var a=at(Math.max(from,start)),b=at(Math.min(to,end));
    var targets=owner==='player'?enemies.filter(function(e){return e.alive&&(!e.isBot||e.team!==PVP.myTeam&&e.protection<=0);}):enemies.filter(function(e){return e.alive&&e.isBot&&owner.isBot&&e.team!==owner.team&&e.protection<=0;});
    if(owner==='player'&&boss)targets.push(boss);
    if(owner!=='player'&&player.hp>0&&(!owner.isBot||owner.team!==PVP.myTeam)&&!(gameMode==='pvp'&&PVP.protection>0))targets.push('player');
    var origin=owner==='player'?player.pos.clone().add(new THREE.Vector3(0,1,0)):owner.mesh.position.clone();
    targets.forEach(function(target){
      if(atk.hit.has(target))return;
      var hit=FishHitboxes.sweep(a,b,bodyCapsules(target),oldBodies.get(target),obstacles,origin);if(!hit)return;
      atk.hit.add(target);
      var mode=gameMode==='pvp'?'pvp':owner==='player'?'endless':'enemy';
      var dmg=FishHitboxes.meleeDamage(blade.length,atk.heavy,mode,owner==='player'&&gameMode!=='pvp'?upgrades.dmg:owner!=='player'&&!owner.isBot?meleeAtkBonus:0)*hit.multiplier;
      if(owner==='player'&&gameMode!=='pvp')dmg*=1+comboBonus().damage;
      recordPartHit(hit,dmg,target==='player'?'player':enemyName(target));
      if(target==='player')damagePlayer(dmg,{name:enemyName(owner),atk:'刀刃接触 · '+hit.part,bot:owner.isBot?owner:null,damageType:'melee',hit:hit});
      else if(target===boss){boss.hp-=dmg;boss.hurt=.15;updateBossBar();if(boss.hp<=0)defeatBoss();}
      else if(target.kind==='shield'&&target.shieldHp>0){target.shieldHp--;if(target.shieldHp<=0&&target.shieldMesh)target.shieldMesh.visible=false;}
      else if(target.isBot){pvpDamageBot(target,dmg,owner==='player'?true:owner,{damageType:'melee',hit:hit});if(owner==='player'&&target.alive)showHitmarker(false);}
      else{target.hp-=dmg;if(target.hp<=0)killFish(target,new THREE.Vector3(hit.point.x,hit.point.y,hit.point.z));}
      printBurst('impact',hit.point,0x82edff);
      spawnBurst(new THREE.Vector3(hit.point.x,hit.point.y,hit.point.z),0xc8ecff,atk.heavy?16:8,3);
      playSfx('swordHit',owner==='player'?.65:.25);if(owner==='player')flashCrosshair();
    });
  }
  atk.previousBlade=blade;rig.finishAttack();
}
function updateCharacters(dt){
  if(!localCharacter)return;
  if(state!=='playing'){localCharacter.updateCapsules();return;}
  var attacking=!!viewCharacter.attack||enemies.some(function(e){return e.alive&&e.character&&e.character.attack;});
  var steps=attacking?Math.max(1,Math.ceil(dt/(1/60))):1,step=dt/steps;
  enemies.forEach(function(e){if(e.character&&e.alive){e.charDX=e.mesh.position.x-e.charLastPos.x;e.charDZ=e.mesh.position.z-e.charLastPos.z;e.charSpeed=dt>0?Math.hypot(e.charDX,e.charDZ)/dt:0;e.charLastPos.copy(e.mesh.position);}});
  for(var i=0;i<steps;i++){
    var old=new Map();if(attacking){old.set('player',FishHitboxes.copyCapsules(localCharacter.capsules));
    enemies.forEach(function(e){if(e.alive&&e.character)old.set(e,FishHitboxes.copyCapsules(e.character.capsules));});
    if(boss)old.set(boss,FishHitboxes.copyCapsules(bodyCapsules(boss)));}
    syncLocalCharacter(step);enemies.forEach(function(e){syncEnemyCharacter(e,step);});
    if(player.hp>0&&pvpCanAct()&&!weaponSwitch&&!grenadeAction)resolveBlade(viewCharacter,'player',old);else cancelPlayerMelee();
    localCharacter.finishAttack();
    enemies.forEach(function(e){if(e.alive&&e.character&&(!e.isBot||PVP.roundState==='live'))resolveBlade(e.character,e,old);else if(e.character)e.character.cancelAttack();});
  }
}


function removeEnemyVisual(e) {
  if(e.rig){e.rig.dispose();e.rig=null;}
  clearBotGrenade(e,false);
  clearEnemyRagdoll(e);
  stopEnemyVoice(e);
  if(e.character){e.character.dispose();e.character=null;}
  FishArt.disposeTree(e.mesh, fishTex);
  FishArt.disposeTree(e.groundShadow);
}

function updateEnemyShadow(e, size) {
  if (!e.groundShadow) return;
  e.groundShadow.visible = e.mesh.visible && e.alive !== false;
  var ground=0;
  if(e.isBot&&pvpTactics&&pvpTactics.nav.layered){var levels=pvpTactics.nav.levels(e.mesh.position.x,e.mesh.position.z),feet=e.mesh.position.y-e.baseY;levels.forEach(function(y){if(y<=feet+.03)ground=Math.max(ground,y);});}
  e.groundShadow.position.set(e.mesh.position.x, ground+0.035, e.mesh.position.z);
  // 跳起后投影扩大、变淡，提示实际落点；不新增战斗碰撞体。
  var lift = Math.max(0, e.mesh.position.y - e.baseY-ground);
  e.groundShadow.scale.set(size * (0.95 + lift * 0.12), size * (0.7 + lift * 0.1), 1);
  e.groundShadow.material.opacity = 0.65 / (1 + lift * 0.7);
}

function pointInObstacle(x, z, pad) {
  for (var i = 0; i < obstacles.length; i++) {
    var o = obstacles[i];
    if (x > o.min.x - pad && x < o.max.x + pad && z > o.min.z - pad && z < o.max.z + pad) return true;
  }
  return false;
}

function pickSpawnPos(minDistFromPlayer) {
  // 玩家身边 5 米内禁止生成敌人（Boss 使用固定区域，不经过这里）
  if (minDistFromPlayer < 5) minDistFromPlayer = 5;
  for (var i = 0; i < 14; i++) {
    var x = rand(-CFG.arena + 2, CFG.arena - 2);
    var z = rand(-CFG.arena + 2, CFG.arena - 2);
    var dx = x - player.pos.x, dz = z - player.pos.z;
    if (dx * dx + dz * dz < minDistFromPlayer * minDistFromPlayer) continue;
    if (pointInObstacle(x, z, 1.4)) continue;
    return new THREE.Vector3(x, 0, z);
  }
  return new THREE.Vector3(rand(-20, 20), 0, rand(-20, 20));
}

function spawnFish(pos, kind, shooter) {
  kind = kind || 'normal';
  // 特殊敌人一律为近战型（自爆/护盾/治疗/分裂），只有常规鱼会随机成射手
  var ranged = kind==='normal' && (shooter===undefined?Math.random()<CFG.fishRangedChance:shooter);
  var e = {
    kind: kind,
    mesh: new THREE.Group(),
    alive: true,
    state: 'patrol',
    ranged: ranged,
    speedMul: ranged ? 1.0 : CFG.fishSpeedMul,   // 近战 1.5 倍速，射手保持原速
    fireTimer: rand(0.2, 0.6),
    baseY: CFG.fishBaseY,
    phase: rand(0, Math.PI * 2),
    waypoint: new THREE.Vector3(rand(-43, 43), 0, rand(-43, 43)),
    waitTimer: 0,
    attackTimer: 0,
    seeCheckTimer: rand(0, 0.2),
    lostTimer: 0,
    respawnTimer: 0,
    pulse: 0,
    hitColor: new THREE.Color(0xffffff),
  };
  e.mesh.castShadow = true;
  e.groundShadow = FishArt.shadow(CFG.fishSize);
  scene.add(e.groundShadow);
  e.hp = enemyHpNow;              // 小怪血量（随 Boss 击杀成长，≤10）
  e.mesh.position.copy(pos);
  e.mesh.position.y = e.baseY;
  attachCharacter(e,kind==='bomber'||kind==='healer'?'unarmed':ranged?'pistol':'sword');
  function prop(node,bone,x,y,z,scale){node.position.set(x,y,z);node.scale.setScalar(scale||1);e.mesh.add(node);e.mesh.updateMatrixWorld(true);e.character.bones[bone].attach(node);return node;}
  if(kind==='bomber'){
    e.bombMesh=prop(makeBombMesh(),'Chest',0,-.55,.36,.62);e.fuseTimer=-1;equipHelmet(e,e.character,FishEquipment.helmetId,'deepseek');
  }else if(kind==='healer'){
    e.hatMesh=prop(makeNurseHatMesh(),'Head',0,.55,.03,.68);
    e.syringeMesh=prop(makeSyringeMesh(),'Hand_R',-.32,-.52,.28,.68);e.healTimer=CFG.healerInterval;
  }else{
    if(ranged)e.gunMesh=e.character.weapon;else e.swordMesh=e.character.weapon;
    if(kind==='shield'){e.shieldMesh=prop(makeShieldMesh(),'Forearm_L',.3,-.5,.3,.62);e.shieldHp=CFG.shieldFishHp;}
    if(kind==='splitter')e.jumpPhase=rand(0,Math.PI*2);
  }
  e.charLastPos.copy(e.mesh.position);
  e.swingT = -1;                           // 挥剑动画计时（-1 = 未在挥剑）
  scene.add(e.mesh);
  enemies.push(e);
  return e;
}

// 注：刷怪已由波次系统（startWave / updateWaves）接管；此函数保留仅作标记位设置
function ensureFishSpawned() {
  if (fishSpawned || !fishTexReady) return;
  fishSpawned = true;
}

// ---------------------------------------------------------------- 波次与阶段系统
// 说明：波次系统接管刷怪节奏（原来的"固定上限 + 自动补生"已停用），Boss 改为每 N 波出现一次。

/** 当前阶段（1~5）：每击杀 bossesPerStage 次 Boss 升一阶段 */
function currentStage() {
  return Math.min(CFG.maxStage, Math.floor(bossKillCount / CFG.bossesPerStage) + 1);
}

/** 生成本波敌人构成：基础数量 + 每阶段 +2，其中各阶段新解锁的特殊敌人每种 2 个 */
// B5：主题波 —— 每 10 波整波换成单一敌人类型，作为「闯关编排」能力的低成本演练
var waveTheme = null;                  // 当前波为主题波时的配置（否则 null）

var THEME_WAVES = [
  { key: 'shield', label: '铁壁波', tip: '整波都是护盾鱼，注意正面硬防' },
  { key: 'bomber', label: '爆破波', tip: '整波都是自爆鱼，别让它们贴身' },
  { key: 'splitter', label: '增殖波', tip: '整波都是分裂鱼，小心被包围' },
];

function buildWaveComposition(stage) {
  var total = CFG.waveBaseCount + (stage - 1) * CFG.waveCountPerStage;
  // 第 10 / 20 / 30… 波：整波单一类型（循环三种主题）
  if (wave.number > 0 && wave.number % 10 === 0) {
    var t = THEME_WAVES[(Math.floor(wave.number / 10) - 1) % THEME_WAVES.length];
    var themeList = [];
    var themeTotal = Math.max(4, Math.round(total * 0.7));   // 数量略减，避免整波同类过强
    for (var ti = 0; ti < themeTotal; ti++) themeList.push(t.key);
    waveTheme = t;                                          // 供 startWave 播报
    return themeList;
  }
  waveTheme = null;
  var list = [];
  var unlocked = Math.min(stage - 1, STAGE_ENEMIES.length);
  for (var i = 0; i < unlocked; i++) {
    list.push(STAGE_ENEMIES[i], STAGE_ENEMIES[i]);   // 每种 2 个
  }
  while (list.length < total) list.push('normal');
  return list;
}

/** 开启第 n 波 */
function startWave(n) {
  // 死亡对象此前永久留在 enemies 中；清波时回收，避免长局不断堆积模型与材质。
  for (var dead = enemies.length - 1; dead >= 0; dead--) {
    if (enemies[dead].isBot) continue;          // AI 玩家由对战模式自己管理重生
    if (!enemies[dead].alive&&!enemies[dead].ragdoll) { removeEnemyVisual(enemies[dead]); enemies.splice(dead, 1); }
  }
  wave.number = n;
  wave.state = 'fighting';
  wave.timer = 0;
  var comp=buildWaveComposition(currentStage()),run=getTideRun(),occupied=[],courier=null;
  wave.total=comp.length;
  var side=(n-1)%5;
  // Each chapter has a different formation. Stagger starting distances so arrival times differ.
  var shooters=Math.round(comp.length*[.32,.46,.28,.22,.41][side]);
  for(var i=0;i<comp.length;i++){
    var min=side===3?17:20,far=(i%3===2?13:5);
    var q=run&&run.normal.spawn(player.pos,min,min+far,n*3+i,occupied);
    var spawn=q?new THREE.Vector3(q.x,0,q.z):pickSpawnPos(min);
    var ranged=comp[i]==='normal'&&shooters>0&&i%2===1;
    if(ranged)shooters--;
    var e=spawnFish(spawn,comp[i],ranged);
    e.waveTag=n;occupied.push(e.mesh.position);
    if(!courier&&comp[i]==='normal')courier=e;
  }
  if(run)run.start(n,courier);
  if (waveTheme) {
    showDialog('主题波 · ' + waveTheme.label, waveTheme.tip, 4000);
  } else {
    showNotice('第 ' + n + ' 波来袭（' + comp.length + ' 只）');
  }
}

/** 本波仍存活的敌人数 */
function countWaveAlive() {
  var n = 0;
  for (var i = 0; i < enemies.length; i++) {
    if (enemies[i].alive && enemies[i].waveTag === wave.number) n += 1;
  }
  return n;
}

function canCallWave(){
  return gameMode==='endless'&&state==='playing'&&player.hp>0&&!boss&&
    (wave.state==='prepare'||(wave.state==='cleared'&&wave.number%CFG.bossEveryWaves!==0));
}
function updateWaveDisplay(){
  if(!dom.wavePanel)return;
  var visible=gameMode==='endless'&&activeWorldMode==='endless'&&state==='playing';
  dom.wavePanel.hidden=!visible;if(!visible)return;
  tideHud();
  var phase=wave.state,bossNext=phase==='cleared'&&wave.number%CFG.bossEveryWaves===0;
  var signal=bossNext?'boss':phase,title,count,fraction;
  if(worldArt&&worldArt.detail&&worldArt.detail.setSignal)worldArt.detail.setSignal(signal);
  if(phase==='fighting'){
    var alive=countWaveAlive();title='第 '+wave.number+' 波';count='剩余 '+alive+' 只';fraction=alive/Math.max(1,wave.total);
  }else if(phase==='boss'){
    title='首领战';count=boss?'交战中':'已击退';fraction=boss?boss.hp/Math.max(1,boss.maxHp):0;
  }else{
    var rest=phase==='cleared'?Math.max(0,CFG.waveRestTime-wave.timer):0;
    var remaining=phase==='prepare'?Math.max(0,CFG.wavePrepareTime-wave.timer):rest+(bossNext?0:CFG.wavePrepareTime);
    title=bossNext?'首领即将抵达':'第 '+(wave.number+1)+' 波准备';count=Math.ceil(remaining)+' 秒';
    var fullRest=wave.number>0&&wave.number%CFG.bossEveryWaves!==0;
    var duration=bossNext?CFG.waveRestTime:CFG.wavePrepareTime+(fullRest?CFG.waveRestTime:0);
    fraction=remaining/duration;
  }
  if(dom.wavePanel.getAttribute('data-signal')!==signal)dom.wavePanel.setAttribute('data-signal',signal);
  if(dom.waveTitle.textContent!==title)dom.waveTitle.textContent=title;
  if(dom.waveCount.textContent!==count)dom.waveCount.textContent=count;
  dom.waveFill.style.transform='scaleX('+clamp(fraction,0,1)+')';dom.waveAction.hidden=!canCallWave();
}

/** 阶段提升播报（在成长函数里调用） */
function checkStageUp() {
  var st = currentStage();
  if (st > stageShown) {
    stageShown = st;
    var newKind = STAGE_ENEMIES[st - 2];
    showNotice('★ 进入第 ' + st + ' 阶段！新敌人登场：' + (ENEMY_LABEL[newKind] || ''));
  }
}

/** 波次状态机（每帧） */
function updateWaves(dt) {
  if (state !== 'playing') return;
  if (gameMode === 'pvp') return;      // 对战模式没有波次与 Boss
  if (gameMode === 'story') return;    // 剧情模式不做波次刷新（敌人按目标触发布置）

  // Boss 存活期间：波次暂停，玩家专心 Boss 战
  if (boss) {
    if (wave.state !== 'boss') wave.state = 'boss';
    return;
  }

  switch (wave.state) {
    case 'prepare':
      wave.timer += dt;
      if (wave.timer >= CFG.wavePrepareTime) {
        startWave(wave.number + 1);
      }
      break;

    case 'fighting':
      if (countWaveAlive() <= 0) {
        wave.state = 'cleared';
        wave.timer = 0;
        var isBossWave = (wave.number % CFG.bossEveryWaves === 0);
        showNotice('第 ' + wave.number + ' 波已清空' + (isBossWave ? ' —— BOSS 来袭！' : ''));
        updateEnvByWave();   // 每 10 波切换一次环境主题（晴日/黄昏/沙尘暴/血月/深夜）
      }
      break;

    case 'cleared':
      wave.timer += dt;
      if (wave.timer >= CFG.waveRestTime) {
        if (wave.number % CFG.bossEveryWaves === 0) {
          spawnBoss();
          wave.state = 'boss';
        } else {
          wave.state = 'prepare';
          wave.timer = 0;
        }
      }
      break;

    case 'boss':
      if (!boss) {                 // Boss 被击败 → 继续下一波
        wave.state = 'prepare';
        wave.timer = 0;
      }
      break;
  }
}

// 线段-AABB 相交（用于肥鱼视线遮挡检测）
var _soMin = new THREE.Vector3(), _soMax = new THREE.Vector3(), _soDir = new THREE.Vector3(), _soOrg = new THREE.Vector3();
function segmentHitsObstacle(ax, ay, az, bx, by, bz) {
  _soOrg.set(ax, ay, az);
  _soDir.set(bx - ax, by - ay, bz - az);
  var len = _soDir.length();
  if (len < 1e-6) return false;
  _soDir.multiplyScalar(1 / len);
  for (var i = 0; i < obstacles.length; i++) {
    var o = obstacles[i];
    var tmin = 0, tmax = len;
    var ok = true;
    for (var axis = 0; axis < 3; axis++) {
      var oMin = axis === 0 ? o.min.x : axis === 1 ? o.min.y : o.min.z;
      var oMax = axis === 0 ? o.max.x : axis === 1 ? o.max.y : o.max.z;
      var org = axis === 0 ? ax : axis === 1 ? ay : az;
      var dir = axis === 0 ? _soDir.x : axis === 1 ? _soDir.y : _soDir.z;
      if (Math.abs(dir) < 1e-8) {
        if (org < oMin || org > oMax) { ok = false; break; }
      } else {
        var t1 = (oMin - org) / dir, t2 = (oMax - org) / dir;
        var tNear = Math.min(t1, t2), tFar = Math.max(t1, t2);
        tmin = Math.max(tmin, tNear);
        tmax = Math.min(tmax, tFar);
        if (tmin > tmax) { ok = false; break; }
      }
    }
    if (ok) return true;
  }
  return false;
}

function hasLineOfSight(fx,fy,fz){
  return !segmentHitsObstacle(fx,fy,fz,player.pos.x,player.pos.y+eyeHeightNow(),player.pos.z);
}
// ---------------------------------------------------------------- 存活角色实体碰撞
var actorFrame=[];
function livingBodies(){
 var actors=[];
 if(player.hp>0)actors.push({owner:player,pos:player.pos,radius:CFG.playerRadius,height:eyeHeightNow()+.16});
 enemies.forEach(function(e){if(!e.alive||!e.character)return;var scale=e.isChild?.72:1;
  actors.push({owner:e,pos:{x:e.mesh.position.x,y:e.mesh.position.y-e.baseY,z:e.mesh.position.z},radius:.46*scale,height:1.9*scale});
 });return actors;
}
function captureActorPositions(){actorFrame=livingBodies().map(function(a){return {owner:a.owner,pos:{x:a.pos.x,y:a.pos.y,z:a.pos.z}};});}
function separateEnemies(dt){
 var actors=livingBodies();actors.forEach(function(a){var previous=actorFrame.find(function(p){return p.owner===a.owner;});a.previous=previous?previous.pos:{x:a.pos.x,y:a.pos.y,z:a.pos.z};});
 FishActorCollision.solve(actors,{move:function(a,dx,dz){
  var body={pos:a.pos,velY:0,onGround:false};
  // Zero-time sweeps move only X/Z, preserving altitude and avoiding map penetration.
  var y=a.pos.y;FishPhysics.step(body,dx,dz,0,{obstacles:obstacles,radius:a.radius,height:a.height,gravity:0,limit:playerArenaLimit()});a.pos.y=y;
 }});
 actors.forEach(function(a){var o=a.owner;
  if(o===player){if(a.land){player.velY=0;player.onGround=true;}if(a.ceiling)player.velY=0;
   if(dt>0)player.motion.set((player.pos.x-a.previous.x)/dt,player.velY,(player.pos.z-a.previous.z)/dt);
  }else{o.mesh.position.set(a.pos.x,a.pos.y+o.baseY,a.pos.z);
   if(o.brain&&o.brain.motion){if(a.land){o.brain.motion.velY=0;o.brain.motion.onGround=true;}if(a.ceiling)o.brain.motion.velY=0;
    if(o.brain.jump){o.brain.jump.pos.x=a.pos.x;o.brain.jump.pos.y=a.pos.y;o.brain.jump.pos.z=a.pos.z;
     if(dt>0)o.brain.motion.velocity={x:(a.pos.x-a.previous.x)/dt,y:o.brain.motion.velY,z:(a.pos.z-a.previous.z)/dt};
    }
    if(a.blocked){o.brain.repath=Math.min(o.brain.repath,.15);o.brain.stuck+=dt;}
   }
   updateEnemyShadow(o,CFG.fishSize);
  }
 });syncCamera();actorFrame=[];
}

function updateEnemies(dt) {
  if(gameMode!=='endless')return;
  var run=getTideRun();if(!run)return;
  run.update(dt);
  var speed=CFG.fishChaseSpeed+Math.min(CFG.fishChaseBonus,kills*.15);
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];if(e.isBot||!e.alive)continue;
    if(e.state==='patrol'&&(e.seeCheckTimer>100||(e.waitTimer>100&&e.mesh.position.x===e.waypoint.x&&e.mesh.position.z===e.waypoint.z)))continue;
    var p=e.mesh.position;
    e.attackTimer=Math.max(0,e.attackTimer-dt);
    if(e.stunned>0){e.stunned-=dt;e.state='patrol';continue;}
    if(e.character&&e.character.attack)continue;
    if(e.kind==='bomber'&&e.fuseTimer>=0){
      e.fuseTimer-=dt;if(e.fuseTimer<=0)explodeBomber(e);continue;
    }
    var info=run.think(e,dt,(e.ranged?24:CFG.fishDetectRange)*envMul('enemyDetectMul'),playingTime>CFG.graceTime);
    var direct=info.direct,d=info.d,goal=info.goal;
    e.state=direct?'chase':'patrol';
    var sight=direct&&!segmentHitsObstacle(p.x,1.35,p.z,player.pos.x,player.pos.y+1,player.pos.z);
    if(e.kind==='healer'){
      e.healTimer-=dt;
      var ally=null,weight=Infinity;
      for(var j=0;j<enemies.length;j++){
        var other=enemies[j];if(other===e||!other.alive||other.kind==='healer')continue;
        var v=other.mesh.position,dist=Math.hypot(v.x-p.x,v.z-p.z);
        var priority=dist-(other.hp<(other.eliteHp||enemyHpNow)?60:0)-(other.kind==='shield'?4:0);
        if(priority<weight){weight=priority;ally=other;}
      }
      if(ally){
        var target=ally.mesh.position,cap=ally.eliteHp||enemyHpNow;
        var reachable=Math.hypot(p.x-target.x,p.z-target.z)<=CFG.healerRange&&!segmentHitsObstacle(p.x,1.1,p.z,target.x,1.1,target.z);
        if(!reachable)run.move(e,target,speed*.88,dt);
        else if(e.healTimer<=0&&ally.hp<cap){
          e.healTimer=CFG.healerInterval;
          ally.hp=Math.min(cap,ally.hp+Math.max(CFG.healerAmount,Math.ceil(cap*CFG.healerHealPercent)));
          printBurst('heal',target,0x60ff97);spawnBurst(target,0x7cf08a,16,3.4);playEnemyVoice(e,'heal',.5);
        }else if(direct&&d<6)run.move(e,run.flank(e,d,true),speed*.7,dt);
      }else run.move(e,goal,speed*.63,dt);
      continue;
    }
    if(e.kind==='bomber'){
      if(sight&&d<=CFG.bomberTriggerRange){
        e.fuseTimer=CFG.bomberFuseTime;startBomberFuse(e);playEnemyVoice(e,'bomberAlert',.7);
      }else run.move(e,goal,direct?CFG.bomberChargeSpeed*e.speedMul:speed*.95,dt);
      continue;
    }
    if(!direct){
      run.move(e,goal,speed*(e.memory&&e.memory.until>run.time() ? .95 : .68)*(e.isChild?1.22:1),dt);
      continue;
    }
    if(e.ranged){
      run.move(e,run.flank(e,d,true),speed*(d>14?.89:d<7?.84:.45),dt);
      e.fireTimer-=dt;
      if(sight&&e.fireTimer<=0){
        e.fireTimer=CFG.rangedFireInterval;
        fireFishBullet(e);
      }
    }else if(sight&&Math.hypot(d,player.pos.y+1-p.y)<1.38){
      e.state='attack';
      if(e.attackTimer<=0&&e.character){
        e.attackTimer=CFG.fishAttackInterval;e.pulse=.25;
        e.character.equip('sword');e.character.startAttack(false);
      }
    }else{
      var side=e.kind!=='shield'&&e.tideId%3!==0&&d>5&&d<14;
      run.move(e,side?run.flank(e,d,false):goal,speed*e.speedMul*(e.kind==='shield'?.78:1),dt);
    }
  }
}

function updateFishVisuals(dt) {
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];if(e.ragdoll)continue;
    if(!e.alive){if(e.groundShadow)e.groundShadow.visible=false;continue;}
    if(e.isBot)continue;
    if(e.kind==='splitter'&&state==='playing')e.jumpPhase=(e.jumpPhase||0)+dt*(Math.PI*2/CFG.splitterJumpPeriod);
    if(e.fuseHalo)e.fuseHalo.visible=e.fuseTimer>=0;
    if(e.kind==='bomber'&&e.fuseHalo&&e.fuseTimer>=0){var blink=.5+.5*Math.sin(time*16);e.fuseHalo.scale.setScalar(1+.12*blink);e.fuseHalo.children.forEach(function(p){p.material.opacity=.2+.7*blink;});}
    var distance=player.pos.distanceTo(e.mesh.position);
    if(!e.nearAnnounced&&distance<6){e.nearAnnounced=true;playEnemyVoice(e,e.kind==='bomber'?'bomberAlert':e.kind==='shield'?'shieldNear':'meleeNear',.4);}else if(distance>8)e.nearAnnounced=false;
  }
}

function killFish(e, hitPoint) {
  // 对战模式独立结算；视觉连杀徽章不参与无尽模式的评级增益。
  if (e && e.isBot) { pvpOnBotKilled(e); return; }
  e.alive = false;e.hp=0;
  // freezePose saves the current pose before stopping actions; stopping here would snap to rest.
  e.respawnTimer = 99999;   // 波次制：敌人不重生（下一波由波次系统补足）
  if (!e.isChild) rollKillRewards();   // 子鱼不掉战利品
  // 特殊敌人概率掉落扩容弹夹（手枪/步枪，级别随机）
  if (!e.isChild && (e.kind === 'bomber' || e.kind === 'shield' || e.kind === 'healer' || e.kind === 'splitter') &&
      Math.random() < CFG.magDropChance) {
    spawnMagItem(e.mesh.position.clone());
    debugLog(enemyName(e) + ' 掉落了扩容弹夹', 'dbg-hit');
  }
  stopEnemyVoice(e);              // 死亡立即掐断该敌人的语音（如射手鱼的 biu biu）
  startEnemyRagdoll(e);            // 冻结当前动作，骨骼交给刚体与关节系统；保留 5 秒。

  // 分裂鱼：死亡时分裂出数条小鱼（归入同一波，保证清波判定正确）
  if (e.kind === 'splitter') {
    for (var si = 0; si < CFG.splitterSpawnCount; si++) {
      var sang = rand(0, Math.PI * 2);
      var sp = spawnFish(safeAddPosition(new THREE.Vector3(
        e.mesh.position.x + Math.cos(sang) * 1.3, 0,
        e.mesh.position.z + Math.sin(sang) * 1.3)), 'normal');
      sp.waveTag = e.waveTag;
      sp.hp = 1;                      // 分裂出的小鱼只有 1 点生命
      sp.isChild = true;              // 子鱼：不计分、不计连杀、不掉战利品
      sp.ranged = false;              // 且禁止随机成远程射手（否则一条分裂鱼等于 3 次击杀还带枪）
      if (sp.gunMesh) sp.gunMesh.visible = false;
      if (sp.swordMesh) sp.swordMesh.visible = true;
      spawnBurst(sp.mesh.position, 0xa8f0c0, 10, 2.6);
    }
    playSfx('split', 0.7);   // 分裂鱼台词：「oh-no，我裂开了喵」
    showNotice('分裂鱼分裂成了 ' + CFG.splitterSpawnCount + ' 条小鱼！');
  }

  kills += 1;
  // 分裂子鱼：只计击杀数，不计分 / 不计连杀 / 不计成就与统计
  //（否则一条分裂鱼相当于 3 次击杀，成为刷分与刷评级的燃料）
  if (!e.isChild) {
    awardKillMedal(false);
    score += 10;
    unlockAchievement('firstBlood');     // 成就：初次猎杀
    bumpStat('totalKills', 1);           // 累计击杀（千鱼斩）
    addComboPoints(CFG.comboFishPoints); // 连杀 +1 点
  }
  // 回血来源①：连杀 SSS 增益（击杀回复 2% 最大生命）
  var lifeSteal = comboBonus().lifesteal;
  if (lifeSteal > 0 && player.hp < CFG.maxHp) {
    player.hp = Math.min(CFG.maxHp, player.hp + CFG.maxHp * lifeSteal);
    updateHUD();
  }
  // 回血来源②：杀戮汲取技能（每次击杀固定回血）
  var vampHeal = upgrades.vampire * CFG.upgradeVampirePerLevel;
  if (vampHeal > 0 && player.hp < CFG.maxHp) {
    player.hp = Math.min(CFG.maxHp, player.hp + vampHeal);
    updateHUD();
  }
  Sfx.fishDie();
  spawnBurst(hitPoint, 0x79c8ff, 26, 5.2);
  spawnBurst(hitPoint, 0xffffff, 10, 3);
  showKillFeed();
  updateHUD();
}

// ---------------------------------------------------------------- 射手鱼（手持枪械的远程敌人）
// 枪挂在贴图右手位置（图片中伸出的爪爪：贴图 x≈28%, y≈72% → 平面坐标 (-0.44,-0.44)）
function makeFishGun() {
  return FishCombat.fishGun();
}

// ---------------------------------------------------------------- 近战肥鱼（手持小剑）
// 剑同样挂在贴图右手位置（与射手鱼的枪一致：图片伸出的爪爪 x≈28%, y≈72% → 平面坐标 -0.44,-0.44）
function makeFishSword() {
  var sword=FishCombat.fishSword();
  sword.rotation.set(SWORD_REST_X,SWORD_REST_Y,SWORD_REST_Z);
  return sword;
}

// 剑的待机姿态（挥剑动画以此为基准）
var SWORD_REST_X = 0.55, SWORD_REST_Y = 0.28, SWORD_REST_Z = -0.95;

// ---------------------------------------------------------------- 自爆肥鱼（怀抱「大伊万」核弹）
// 核辐射警告标志贴图（程序化绘制：黄底 + 黑色三叶形 + 边框）
function makeRadiationTexture() {
  var c = makeCanvas(128, 128);
  var x = c.getContext('2d');
  x.fillStyle = '#f2d024'; x.fillRect(0, 0, 128, 128);          // 黄底
  x.strokeStyle = '#141414'; x.lineWidth = 9; x.strokeRect(4, 4, 120, 120);  // 黑边
  var cx = 64, cy = 64;
  x.fillStyle = '#141414';
  // 三叶形（环形扇区，彼此留缝）
  for (var i = 0; i < 3; i++) {
    var mid = -Math.PI / 2 + i * (Math.PI * 2 / 3);
    var half = 0.52;
    x.beginPath();
    x.arc(cx, cy, 46, mid - half, mid + half);
    x.arc(cx, cy, 19, mid + half, mid - half, true);
    x.closePath();
    x.fill();
  }
  // 中心圆
  x.beginPath(); x.arc(cx, cy, 11, 0, Math.PI * 2); x.fill();
  return c;
}

// 核弹模型（大伊万）：椭圆柱弹体 + 锥形头部 + 尾翼 + 白色头巾
function makeBombMesh() {
  var g = new THREE.Group();
  var bodyTex = new THREE.CanvasTexture(makeRadiationTexture());
  bodyTex.colorSpace = THREE.SRGBColorSpace;
  var bodyMat = new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.55, metalness: 0.2 });
  var metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.42, metalness: 0.45 });

  // 弹体（圆柱横放，朝前 +Z）
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.92, 14), bodyMat);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  // 锥形头部
  var nose = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.32, 14), metalMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.62;
  g.add(nose);

  // 尾部收口
  var tail = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.13, 0.22, 12), metalMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -0.55;
  g.add(tail);

  // 四片尾翼
  var finMat = new THREE.MeshStandardMaterial({ color: 0x6f7880, roughness: 0.5, metalness: 0.4 });
  for (var i = 0; i < 4; i++) {
    var fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.28, 0.3), finMat);
    var ang = i * Math.PI / 2 + Math.PI / 4;
    fin.position.set(Math.cos(ang) * 0.21, Math.sin(ang) * 0.21, -0.45);
    fin.rotation.z = ang;
    g.add(fin);
  }

  // 白色头巾：包裹弹体前段的布罩 + 打结 + 两条飘逸巾角（比环形更醒目）
  var clothMat = new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.95 });
  var hood = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), clothMat);
  hood.position.z = 0.34;
  hood.scale.set(1.06, 1.06, 1.2);
  g.add(hood);
  // 打结
  var knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), clothMat);
  knot.position.set(-0.26, 0.12, 0.3);
  g.add(knot);
  // 两条向后飘的巾角
  for (var k = 0; k < 2; k++) {
    var band = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.026), clothMat);
    band.position.set(-0.32 - k * 0.05, -0.08 - k * 0.06, 0.1 - k * 0.12);
    band.rotation.set(0.45, 0, 0.55 + k * 0.4);
    g.add(band);
  }

  // 辐射警告牌：用 Sprite（始终面向相机，标志不会被拉伸或遮挡）
  var warnTex = new THREE.CanvasTexture(makeRadiationTexture());
  warnTex.colorSpace = THREE.SRGBColorSpace;
  var warn = new THREE.Sprite(new THREE.SpriteMaterial({ map: warnTex, transparent: true, depthWrite: false }));
  warn.scale.set(0.4, 0.4, 1);
  warn.position.set(-0.28, 0.1, 0.12);
  g.add(warn);

  // 抱在身前（像抱着一颗炸弹）—— 尺寸贴近身体，不遮挡鱼脸
  g.position.set(-0.44, -0.5, 0.26);
  g.rotation.set(0.32, 0, -0.18);
  g.scale.set(0.82, 0.82, 0.82);
  return g;
}

// ---------------------------------------------------------------- 护盾肥鱼（身前举着能量盾）
function makeShieldMesh() {
  var g = new THREE.Group();
  // 主盾面：半透明圆形能量场
  var face = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 1.06, 24),
    new THREE.MeshBasicMaterial({
      color: 0x6fd0ff, transparent: true, opacity: 0.34,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.NormalBlending,
    }));
  g.add(face);
  // 外圈发光边
  var rim = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.13, 24),
    new THREE.MeshBasicMaterial({ color: 0xb0eaff, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }));
  g.add(rim);
  // 中心能量核心
  var core = new THREE.Mesh(
    new THREE.CircleGeometry(0.17, 14),
    new THREE.MeshBasicMaterial({ color: 0xe6faff, transparent: true, opacity: 0.9, depthWrite: false }));
  g.add(core);
  // 举在身前（约遮住鱼身下半部，露出头部便于辨认）
  g.position.set(0, -0.12, 0.6);
  g.scale.set(0.76, 0.76, 0.76);
  return g;
}

// ---------------------------------------------------------------- 治疗肥鱼（护士帽 + 大针筒）
function makeNurseHatMesh() {
  var g = new THREE.Group();
  var white = new THREE.MeshStandardMaterial({ color: 0xf7f9fb, roughness: 0.86 });
  var red = new THREE.MeshStandardMaterial({ color: 0xd83030, roughness: 0.7 });

  // 帽体（小圆盘，略微上窄下宽）
  var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.11, 14), white);
  g.add(cap);
  // 红十字（两片薄板交叉）
  var crossA = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.05), red);
  crossA.position.y = 0.062;
  var crossB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.16), red);
  crossB.position.y = 0.062;
  g.add(crossA, crossB);
  return g;
}

function makeSyringeMesh() {
  var g = new THREE.Group();
  // 针筒（半透明药剂管，横放）
  var barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.34, 10),
    new THREE.MeshStandardMaterial({ color: 0xd8f0ff, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.82 }));
  barrel.rotation.z = Math.PI / 2;
  g.add(barrel);
  // 药剂（浅绿，略细）
  var fluid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0x8ce6a0, roughness: 0.4, transparent: true, opacity: 0.75 }));
  fluid.rotation.z = Math.PI / 2;
  fluid.position.x = 0.03;
  g.add(fluid);
  // 活塞杆
  var rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.4, metalness: 0.5 }));
  rod.rotation.z = Math.PI / 2;
  rod.position.x = -0.25;
  g.add(rod);
  // 推板
  var plate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.13),
    new THREE.MeshStandardMaterial({ color: 0xc6d0d8, roughness: 0.45, metalness: 0.4 }));
  plate.position.x = -0.35;
  g.add(plate);
  // 针头
  var needle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.2, 6),
    new THREE.MeshStandardMaterial({ color: 0xe2e9ef, roughness: 0.2, metalness: 0.8 }));
  needle.rotation.z = Math.PI / 2;
  needle.position.x = 0.27;
  g.add(needle);

  // 手持（与剑/枪同锚点：贴图右手爪爪）
  g.position.set(-0.44, -0.42, 0.3);
  g.rotation.set(0.16, 0, -0.55);
  g.scale.set(1.55, 1.55, 1.55);
  return g;
}

// 自爆演出与辐射规则分离；关闭装饰粒子仍显示污染边界并继续造成伤害。
function spawnMushroomCloud(pos) {
  spawnBurst(pos,0xffc66d,30,8.5);
  if(combatFx && save.settings.particles)combatFx.explosion(pos,CFG.bomberBlastRange,0xffb766);
  if(!bomberFx)bomberFx=FishBomberFX.world(scene);
  if(save.settings.particles)bomberFx.burst(pos);
  radiation.add(pos);
}
function clearRadiation(dispose) {
  radiation.clear();
  if(bomberFx){if(dispose){bomberFx.dispose();bomberFx=null;}else bomberFx.clear();}
  if(radiationScreen){if(dispose){radiationScreen.dispose();radiationScreen=null;}else radiationScreen.clear();}
}
function updateRadiation(dt) {
  if(state!=='playing'||gameMode!=='endless'||player.hp<=0)return;
  var hit=radiation.step(dt,player.pos);
  if(hit.damage<=0)return;
  // 真实伤害：不经过护甲、难度/天气倍率，也不读写普通受击无敌帧。
  player.hp=Math.max(0,player.hp-hit.damage);runTookDamage=true;
  if(!radiationScreen)radiationScreen=FishBomberFX.screen(renderer);
  radiationScreen.pulse();Sfx.hurt();updateHUD();
  debugLog('辐射残留造成 '+hit.damage+' 点真实伤害', 'dbg-dmg');
  if(player.hp<=0)gameOver();
}
function updateBomberEffects(dt) {
  var playing=state==='playing'&&gameMode==='endless';
  if(bomberFx)bomberFx.update(playing?dt:0,radiation.zones,save.settings.particles);
  if(radiationScreen)radiationScreen.update(playing?dt:0,playing);
}

function updateBlastFx(dt) {
  if(!combatFx)return;
  if(!save.settings.particles){combatFx.clear();return;}
  combatFx.update(state === 'playing' ? dt : 0,camera);
}

// 自爆鱼索敌警告：玩家处在存活自爆鱼的索敌范围内时，持续闪烁红屏
var bomberWarnOn = false;
function updateBomberWarn() {
  if (!dom.bomberWarn) return;
  var danger = false;
  if (state === 'playing') {
    var r2 = CFG.bomberDetectRange * CFG.bomberDetectRange;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.alive || e.kind !== 'bomber') continue;
      var dx = e.mesh.position.x - player.pos.x;
      var dz = e.mesh.position.z - player.pos.z;
      if (dx * dx + dz * dz <= r2) { danger = true; break; }
    }
  }
  if (danger !== bomberWarnOn) {
    bomberWarnOn = danger;
    dom.bomberWarn.classList.toggle('on', danger);
  }
}

// 自爆鱼点火：挂上白色闪烁光环（爬行者式预警，给玩家 3 秒撤离时间）
function startBomberFuse(e) {
  if (e.fuseHalo) return;
  // 光圈：双层发光圆环环绕鱼身（鱼是 billboard，圆环自然面向相机）
  var halo = new THREE.Group();
  var ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.05, 8, 30),
    new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false,
      blending: THREE.NormalBlending,
    }));
  halo.add(ringOuter);
  var ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.03, 8, 26),
    new THREE.MeshBasicMaterial({
      color: 0xf2f8ff, transparent: true, opacity: 0.4, depthWrite: false,
      blending: THREE.NormalBlending,
    }));
  halo.add(ringInner);
  e.mesh.add(halo);
  e.fuseHalo = halo;
  debugLog('自爆鱼点燃引信：' + CFG.bomberFuseTime + ' 秒后爆炸，快撤！', 'dbg-hit');
}

// 瞬时自爆伤害维持原规则；随后留下 10 米半径、15 秒的辐射区。
function explodeBomber(e) {
  if(gameMode!=='endless'||state!=='playing'||!e||!e.alive)return;
  var pos = e.mesh.position.clone();
  var d = Math.sqrt(Math.pow(player.pos.x - pos.x, 2) + Math.pow(player.pos.z - pos.z, 2));
  e.alive=false;
  spawnMushroomCloud(pos);
  if (d <= CFG.bomberFatalRange) {
    damagePlayer(CFG.bomberDamageClose, { name: '自爆肥鱼', atk: '核弹自爆' });
  } else if (d <= CFG.bomberBlastRange) {
    damagePlayer(CFG.bomberDamageFar, { name: '自爆肥鱼', atk: '核弹冲击' });
  }
  stopEnemyVoice(e);         // 自爆鱼语音立即掐断
  if (d > CFG.bomberBlastRange) unlockAchievement('ghost');   // 成就只判断瞬间冲击；5～10 米仍有残留辐射
  playSfx('boom', 0.9);      // 自爆爆炸（比 Boss 炸弹更响）
  Sfx.fishDie();

  e.alive = false;
  e.respawnTimer = 99999;
  startEnemyRagdoll(e,null,true);
  // 自爆是敌人自身行为：不计入玩家击杀/得分/连杀（避免站着不动刷分）
  updateHUD();
  debugLog('自爆肥鱼引爆（距离 ' + d.toFixed(1) + ' 米，造成 ' +
    (d <= CFG.bomberFatalRange ? CFG.bomberDamageClose : d <= CFG.bomberBlastRange ? CFG.bomberDamageFar : 0) + ' 点伤害）', 'dbg-hit');
}

// ---------------------------------------------------------------- 剑气特效
// 近战攻击的"具象化"：挥剑瞬间从剑刃朝玩家方向冲出一道弧形剑气。
// 旧版剑气演出入口，仅供视觉使用；当前伤害由骨骼刀刃接触结算。
var _waveGeo = null;
var _waveGeoInner = null;
var swordWaves = [];
var _tmpSwordPos = new THREE.Vector3();
var _tmpWaveDir = new THREE.Vector3();

function spawnSwordWave(origin, dir, colorHex) {
  if (!_waveGeo) {
    // 弧形扇面（约 80° 弧）：像一道月牙剑气
    _waveGeo = new THREE.RingGeometry(0.30, 1.15, 20, 1, Math.PI * 0.30, Math.PI * 0.44);
  }
  // 用普通混合而不是加色混合：明亮沙漠背景下加色几乎看不见（实测踩坑）
  var mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  var group = new THREE.Group();
  var mesh = new THREE.Mesh(_waveGeo, mat);
  group.add(mesh);

  // 内层白色高亮（略小）：让剑气在亮背景上也有对比度
  if (!_waveGeoInner) {
    _waveGeoInner = new THREE.RingGeometry(0.38, 0.92, 20, 1, Math.PI * 0.32, Math.PI * 0.40);
  }
  var matInner = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.55,
    side: THREE.DoubleSide, blending: THREE.NormalBlending, depthWrite: false,
  });
  group.add(new THREE.Mesh(_waveGeoInner, matInner));

  group.position.copy(origin);
  group.lookAt(origin.x + dir.x, origin.y + dir.y, origin.z + dir.z);
  group.rotateZ(Math.PI * 0.5);          // 月牙立起来（弧口朝飞行方向）
  scene.add(group);
  swordWaves.push({
    mesh: group, mat: mat, matInner: matInner,
    dir: dir.clone(),
    life: 0.34, t: 0, speed: 7.2,
  });
}

function updateSwordWaves(dt) {
  for (var i = swordWaves.length - 1; i >= 0; i--) {
    var w = swordWaves[i];
    w.t += dt;
    var k = w.t / w.life;
    w.mesh.position.x += w.dir.x * w.speed * dt;
    w.mesh.position.y += w.dir.y * w.speed * dt;
    w.mesh.position.z += w.dir.z * w.speed * dt;
    var s = 0.72 + k * 0.9;             // 边飞边扩张
    w.mesh.scale.set(s, s, s);
    w.mat.opacity = 0.88 * (1 - k * k); // 快速淡出
    if (w.matInner) w.matInner.opacity = 0.55 * (1 - k * k);
    if (w.t >= w.life) {
      scene.remove(w.mesh);
      w.mat.dispose();
      if (w.matInner) w.matInner.dispose();
      swordWaves.splice(i, 1);
    }
  }
}

var _fbGeo = null, _fbMat = null;
function fireFishBullet(e) {
  if (!_fbGeo) {
    _fbGeo = new THREE.SphereGeometry(0.09, 8, 6);
    _fbMat = new THREE.MeshBasicMaterial({ color: 0xffc84d });
  }
  // 从枪口发射（贴图爪爪上的枪管口；无枪时兜底平面中心）
  var from = new THREE.Vector3();
  if (e.gunMesh && e.gunMesh.muzzleTip) {
    if(e.character){e.character.aimAt(_aimTarget.set(player.pos.x,player.pos.y+1,player.pos.z));}else FishCombat.aimWeapon(e.gunMesh,_aimTarget.set(player.pos.x,player.pos.y+1,player.pos.z),0);
    e.gunMesh.muzzleTip.getWorldPosition(from);
    if(segmentHitsObstacle(e.mesh.position.x,1.35,e.mesh.position.z,from.x,from.y,from.z)||segmentHitsObstacle(from.x,from.y,from.z,player.pos.x,player.pos.y+1,player.pos.z))return;
    if(e.character)e.character.fire();
  } else {
    from.copy(e.mesh.position);
  }
  var dir = new THREE.Vector3(
    player.pos.x - from.x,
    (player.pos.y + 1.0) - from.y,
    player.pos.z - from.z
  ).normalize();
  var b = new THREE.Mesh(_fbGeo, _fbMat);
  b.position.copy(from);
  if(combatFx && save.settings.particles)combatFx.muzzle(from,0xffd68c,.36);
  scene.add(b);
  fishBullets.push({ mesh: b, vel: dir.clone().multiplyScalar(CFG.rangedBulletSpeed), life: 6 });
  playEnemyVoice(e, 'fishShoot', 0.42);   // 射手鱼开火（绑定到该鱼，死亡即掐断）
  dbgFireCount += 1;
  Sfx.fishShoot();
}

function updateFishBullets(dt) {
  for (var i = fishBullets.length - 1; i >= 0; i--) {
    var s = fishBullets[i];
    var m = s.mesh;
    var from=m.position.clone(),distance=s.vel.length()*dt,dir=s.vel.clone().normalize();
    m.position.addScaledVector(s.vel, dt);
    s.life -= dt;
    var gone = s.life <= 0;
    var px = m.position.x, py = m.position.y, pz = m.position.z;
    // Sweep the travelled segment against walls and the animated player capsules.
    if(!gone){
      var wall=FishHitboxes.wallDistance(from,dir,obstacles,distance,.06),hit=playerRay(from,dir,wall,.06);
      if(hit){
        gone=true;m.position.copy(from).addScaledVector(dir,hit.distance);
        var dmg=Math.min(CFG.rangedDmgMax,Math.round(rand(CFG.rangedDamageMin,CFG.rangedDamageMax))+rangedAtkBonus)*hit.multiplier;
        recordPartHit(hit,dmg,'player');damagePlayer(dmg,{name:'射手肥鱼',atk:'子弹 · '+hit.part,damageType:'bullet',hit:hit,direction:dir});
      }else if(wall<distance){gone=true;m.position.copy(from).addScaledVector(dir,wall);}
      if(gone)spawnBurst(m.position,0xffc84d,6,2.2);
    }
    if (gone) { scene.remove(m); fishBullets.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- 弹药与换弹
var ammoHudKey = '';
function updateAmmoHUD() {
  if(!dom.ammoMag)return;
  var key=[ammo.mag,ammo.reserve,currentWeapon,nadeCount,weaponSlots.primary,weaponSlots.secondary].join('/');if(key===ammoHudKey)return;ammoHudKey=key;
  dom.ammoMag.textContent=currentWeapon==='grenade'?String(nadeCount):String(ammo.mag);dom.ammoMag.classList.toggle('low',!weaponDef().utility&&ammo.mag<=5);
  dom.ammoReserve.textContent=currentWeapon==='grenade'?'枚':String(ammo.reserve);
  var wbar=document.getElementById('weapon-bar');if(wbar&&typeof wbar.querySelectorAll==='function'){
    wbar.innerHTML=['1','2','3','4'].map(function(key){var id=slotWeapon(key),empty=!id||id==='grenade'&&nadeCount===0,label=id?WEAPONS[id].name:(key==='1'?'主武器':'副武器')+' · 空';
      return '<button type="button" class="wslot'+(id===currentWeapon?' active':'')+(empty?' empty':'')+'" data-wkey="'+key+'" aria-pressed="'+(id===currentWeapon)+'">'+key+' '+label+(id&&FishWeapons.firearm(id)?'<small>'+FishWeapons.ammoName(id)+'</small>':'')+'</button>';
    }).join('');
  }
  if(dom.ammoWrap)dom.ammoWrap.style.opacity=weaponDef().melee?'.35':'1';
}

// 换弹请求：R 键或弹夹打空时触发；备用为 0 时提示"弹药耗尽"且不换弹
function requestReload() {
  if(gameMode==='story')return;
  if(!pvpCanAct())return;
  if (state !== 'playing' || ammo.reloading || weaponSwitch || grenadeAction) return;
  if(sniperCycle){sniperCycle.reloadQueued=true;return;}
  if (weaponDef().melee || weaponDef().utility) return;
  if (ammo.mag >= magSizeNow()) return;
  if (ammo.reserve <= 0) {
    showNotice('弹药耗尽');
    Sfx.empty();
    return;
  }
  ammo.reloading = true;
  closeScope();
  ammo.reloadTimer = playerReloadTime();
  Sfx.reloadStart();
}

// 屏幕中央提示（弹药耗尽 / 拾取反馈等）
function showNotice(text) {
  if (!dom.noticePop) return;
  dom.noticePop.textContent = text;
  dom.noticePop.classList.remove('show');
  void dom.noticePop.offsetWidth;
  dom.noticePop.classList.add('show');
  if (noticeTimer) clearTimeout(noticeTimer);
  noticeTimer = setTimeout(function () { dom.noticePop.classList.remove('show'); }, 1300);
}

// ---------------------------------------------------------------- 连杀评级（D → C → B → A → S → SS → SSS）
// 连杀点数：普通鱼 +1 / Boss +5，达到阈值即评级（1=D, 2=C, 3=B, 4=A, 5=S, 6=SS, 7=SSS；点数可继续累加）。
// 评级字母获得后常驻显示；升级时抖动变化；2 秒无击杀则降一级（字母柔和切换到低一级）；
// 当前为 D 时再 2 秒无击杀，字母才消失。
function comboRankForScore(score) {
  var r = -1;
  for (var i = 0; i < CFG.comboRankPoints.length; i++) {
    if (score >= CFG.comboRankPoints[i]) r = i;
  }
  return r;
}

// 显示评级字母并常驻：anim = 'anim-d'(首次小弹出) | 'anim-up'(升级抖动) | 'anim-down'(降级柔和切换) | 'anim-keep'(SSS 后同级脉冲)
function showComboRank(rank, anim) {
  var el = dom.comboPop;
  if (!el) return;
  // N10：加「交战中」前缀，明确这是战斗状态增益而不是技巧评价（评级字母保留视觉爽感）
  el.textContent = '交战中 · ' + CFG.comboRanks[rank];
  el.className = 'rank-' + rank;          // 清空旧类（重置动画）
  void el.offsetWidth;                    // 强制重排，重启动画
  el.classList.add('show');
  el.classList.add(anim);
}

// 隐藏评级字母（D 级衰减到底）
function hideComboPop() {
  if (dom.comboPop) dom.comboPop.className = '';
}

// 增加连杀点数（击杀时调用）；重置衰减计时，按新旧评级关系选择动画
// ---------------------------------------------------------------- 连杀评级增益
// 让「维持连杀」有实际收益：B 移速+5% / A 伤害+10% / S +15% / SS +20% / SSS +25% 且击杀吸血 2%
function comboBonus() {
  var r = combo.rank;
  if (r >= 6) return { speed: 0.12, damage: 0.25, lifesteal: 0.02 };   // SSS
  if (r >= 5) return { speed: 0.10, damage: 0.20, lifesteal: 0 };      // SS
  if (r >= 4) return { speed: 0.08, damage: 0.15, lifesteal: 0 };      // S
  if (r >= 3) return { speed: 0.05, damage: 0.10, lifesteal: 0 };      // A
  if (r >= 2) return { speed: 0.05, damage: 0, lifesteal: 0 };         // B
  return { speed: 0, damage: 0, lifesteal: 0 };                        // D / C / 无
}

/** 当前子弹伤害（技能升级 × 连杀评级加成） */
function gunDamageNow() {
  // 环境修饰：血月时玩家伤害 +10%（N5）
  return (1 + upgrades.dmg) * (1 + comboBonus().damage) * envMul('playerDmgMul');
}

/** 结算一次子弹伤害：含暴击判定（致命打击） */
function rollGunDamage() {
  var base = gunDamageNow() * weaponDef().damageMul;   // 武器伤害倍率
  var critRate = upgrades.crit * CFG.upgradeCritPerLevel;
  var isCrit = critRate > 0 && Math.random() < critRate;
  return { damage: isCrit ? base * CFG.upgradeCritMul : base, isCrit: isCrit };
}

/** 当前弹匣容量（按武器已装备的扩容等级） */
function magSizeNow() {
  if (pvpWeaponDef(currentWeapon)) return weaponDef().magSize;   // 歼灭战：固定弹匣，无扩容
  var info = magTierInfo(currentWeapon);
  return info ? info.size : weaponDef().magSize;
}

/** 给指定武器加备弹（自动受备弹上限约束）；默认当前武器 */
function addReserve(n, weapon) {
  var w = weapon || currentWeapon;
  if (WEAPONS[w] && (WEAPONS[w].melee||WEAPONS[w].utility)) return 0;   // 近战武器没有备弹
  var cap = reserveMaxNow(w);
  if (w === currentWeapon) {
    ammo.reserve = Math.min(cap, ammo.reserve + n);
    return ammo.reserve;
  }
  weaponAmmo[w].reserve = Math.min(cap, weaponAmmo[w].reserve + n);
  return weaponAmmo[w].reserve;
}

/** 武器负重对移速的影响：
    步枪大扩容弹夹 -5% 基础移速；步枪弹鼓 -10% 当前移速 */
function weaponSpeedPenalty() {
  if (weaponDef().moveMul) return {base:weaponDef().moveMul,final:1};
  if (currentWeapon !== 'rifle') return { base: 1, final: 1 };
  var t = magTier.rifle || 0;
  return {
    base: t >= 3 ? 0.95 : 1,     // 在基础移速上扣
    final: t >= 4 ? 0.90 : 1,    // 在最终（含技能与连杀加成）移速上扣
  };
}

/** 当前手雷伤害区间（高爆手雷） */
function nadeDamageNow() {
  var bonus = upgrades.nadedmg * CFG.upgradeNadeDmgPerLevel;
  // 环境修饰：深夜时手雷伤害 +30%、半径 +1 米（N5）
  return {
    min: (CFG.nadeDamageMin + bonus) * envMul('nadeDmgMul'),
    max: (CFG.nadeDamageMax + bonus) * envMul('nadeDmgMul'),
    radius: (CFG.nadeRadius + upgrades.nadedmg * CFG.upgradeNadeRadiusPerLevel + envMul('nadeRadiusAdd')) * FishGrenadePhysics.blastScale,
  };
}

/** 当前护甲层数上限（护甲强化） */
function armorMaxNow() {
  return CFG.armorMaxStacks + upgrades.armorup * CFG.upgradeArmorPerLevel;
}

/** 连杀增益文案（用于提升时播报） */
function comboBonusText() {
  var b = comboBonus();
  var parts = [];
  if (b.damage > 0) parts.push('伤害 +' + Math.round(b.damage * 100) + '%');
  if (b.speed > 0) parts.push('移速 +' + Math.round(b.speed * 100) + '%');
  if (b.lifesteal > 0) parts.push('击杀吸血 ' + Math.round(b.lifesteal * 100) + '%');
  return parts.join(' · ');
}

function addComboPoints(points) {
  combo.score += points;
  combo.timer = CFG.comboDecayTime;
  var oldRank = combo.rank;
  var newRank = comboRankForScore(combo.score);
  combo.rank = newRank;
  if (oldRank < 0) {
    showComboRank(newRank, 'anim-d');            // 首次获得评级
  } else if (newRank > oldRank) {
    showComboRank(newRank, 'anim-up');           // 升级（含 Boss 跳级）：抖动登场
    var bonusText = comboBonusText();
    if (bonusText) showNotice('连杀增益：' + bonusText);
  } else {
    showComboRank(newRank, 'anim-keep');         // 同级（SSS 后继续击杀）：脉冲刷新，字母保持
  }
}

// 每帧：衰减倒计时；2 秒无击杀降一级，D 级再降即消失
function updateCombo(dt) {
  if (combo.rank < 0) return;
  combo.timer -= dt;
  if (combo.timer <= 0) {
    combo.score = Math.max(0, combo.score - 1);
    combo.timer = CFG.comboDecayTime;            // 继续倒计时：再 2 秒无击杀再降一级
    var newRank = comboRankForScore(combo.score);
    if (newRank >= 0) {
      combo.rank = newRank;
      showComboRank(newRank, 'anim-down');       // 降级：柔和切换到低一级
    } else {
      combo.rank = -1;
      hideComboPop();
    }
  }
}

// 重开一局时清空连杀状态
function resetCombo() {
  combo.score = 0;
  combo.rank = -1;
  combo.timer = 0;
  hideComboPop();
}

// 击杀徽章独立于无尽模式评级：5 秒内连续击杀升级；生存连杀在阵亡/换回合时归零。
// 同一帧爆炸击杀多名敌人也逐个计数，显示最高连杀，不堆叠遮挡准星。
function awardKillMedal(isBoss) {
  if (player.hp <= 0) return; // 阵亡后的延迟手雷仍记战绩，但不重启生存连杀。
  killMedal.chain = killMedal.window > 0 ? killMedal.chain + 1 : 1;
  killMedal.streak++; killMedal.window = 5; killMedal.life = 2.4; killMedal.serial++;
  var el = document.getElementById('kill-medal');
  if (!el) return;
  var n = killMedal.chain, names = ['', '击杀确认', '双杀', '三连杀', '四连杀', '五连杀'];
  var title = isBoss ? '巨兽击破' : (names[n] || n + ' 连杀');
  var milestone = killMedal.streak >= 10 ? '势不可挡' : killMedal.streak >= 5 ? '锋芒毕露' : '本次生存';
  el.setAttribute('data-tier', isBoss || n >= 5 ? 'legend' : n >= 3 ? 'hot' : n >= 2 ? 'multi' : 'single');
  el.classList.toggle('boss-kill', !!isBoss);
  document.getElementById('kill-medal-title').textContent = title;
  document.getElementById('kill-medal-count').textContent = n > 1 ? '×' + n : '✓';
  document.getElementById('kill-medal-detail').textContent = milestone + ' · ' + killMedal.streak + ' 击杀';
  document.getElementById('kill-medal-window').style.transform = 'scaleX(1)';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}

function resetKillMedal() {
  killMedal.chain = 0; killMedal.streak = 0; killMedal.window = 0; killMedal.life = 0;
  var el = document.getElementById('kill-medal'); if (el) el.classList.remove('show');
}

function updateKillMedal(dt) {
  if (killMedal.window > 0) {
    killMedal.window = Math.max(0, killMedal.window - dt);
    if (!killMedal.window) killMedal.chain = 0;
    var meter = document.getElementById('kill-medal-window');
    if (meter) meter.style.transform = 'scaleX(' + (killMedal.window / 5) + ')';
  }
  if (killMedal.life > 0) {
    killMedal.life = Math.max(0, killMedal.life - dt);
    if (!killMedal.life) { var el = document.getElementById('kill-medal'); if (el) el.classList.remove('show'); }
  }
}

// ---------------------------------------------------------------- 局内强化（无尽模式专属：击杀 Boss 3 选 1，不持久化）
var UPGRADE_DEFS = {
  dmg:    { ico: '💥', name: '子弹强化', short: '威力 +1' },
  refund: { ico: '🔁', name: '弹药回收', short: '概率回弹' },
  heal:   { ico: '❤️', name: '吸血再生', short: '概率回血' },
  nade:   { ico: '💣', name: '手雷补给', short: '概率掉雷' },
  speed:  { ico: '💨', name: '疾风步伐', short: '速度提升' },
  // ---- 扩展技能（V0.4.1 新增）----
  crit:    { ico: '🎯', name: '致命打击', short: '暴击率 +5%' },
  pierce:  { ico: '➶', name: '穿甲弹',   short: '子弹穿透 +1' },
  nadedmg: { ico: '🧨', name: '高爆手雷', short: '手雷更强' },
  armorup: { ico: '🛡️', name: '护甲强化', short: '护甲上限 +1' },
  vampire: { ico: '🩸', name: '杀戮汲取', short: '击杀回血' },
};
var UPGRADE_ORDER = ['dmg', 'refund', 'heal', 'nade', 'speed',
  'crit', 'pierce', 'nadedmg', 'armorup', 'vampire'];
// 注：「扩容弹夹」已从技能改为击杀特殊敌人掉落的道具（见 MAG_TIERS / magTier）
// 核心 5 项：通关判定只看它们（扩展技能不强制满级，避免通关周期被拉长到 110 次强化）
var CORE_UPGRADES = ['dmg', 'refund', 'heal', 'nade', 'speed'];

// 下一级效果描述（lv = 即将达到的等级 1~8）
function upgradeNextDesc(id, lv) {
  switch (id) {
    case 'dmg':    return '子弹伤害 +' + lv + ' 点';
    case 'refund': return '击杀后 10% 概率恢复 ' + (CFG.upgradeRefundPerLevel * lv) + ' 颗子弹';
    case 'heal':   return '击杀后 ' + Math.round((CFG.upgradeHealChanceBase + (lv - 1) * CFG.upgradeHealChanceInc) * 100) + '% 概率恢复 ' + CFG.upgradeHealAmount + ' 生命';
    case 'nade':   return '击杀后 ' + Math.round((CFG.upgradeNadeChanceBase + (lv - 1) * CFG.upgradeNadeChanceInc) * 100) + '% 概率获得 1 颗手雷';
    case 'speed':  return '移动速度 +' + Math.round(CFG.upgradeSpeedPerLevel * lv * 100) + '%';
    case 'crit':    return '暴击率 ' + Math.round(CFG.upgradeCritPerLevel * lv * 100) + '%（暴击伤害 ×' + CFG.upgradeCritMul + '）';
    case 'pierce':  return '子弹可额外穿透 ' + lv + ' 个敌人';
    case 'nadedmg': return '手雷伤害 +' + (CFG.upgradeNadeDmgPerLevel * lv) + '、半径 +' + (CFG.upgradeNadeRadiusPerLevel * lv).toFixed(1) + ' 米';
    case 'armorup': return '护甲层数上限 +' + (CFG.upgradeArmorPerLevel * lv) + '（每层仍减 2 伤）';
    case 'vampire': return '每次击杀回复 ' + (CFG.upgradeVampirePerLevel * lv).toFixed(1) + ' 点生命';
  }
  return '';
}

function isAllUpgradeMax() {
  // 通关判定只看核心 5 项（扩展技能是额外构筑选择，不强制满级）
  for (var i = 0; i < CORE_UPGRADES.length; i++) {
    if (upgrades[CORE_UPGRADES[i]] < CFG.upgradeMaxLevel) return false;
  }
  return true;
}

// 每次技能等级变化后调用一次：刷新"全部满级"缓存（通关判定零扫描）
function refreshUpgradesMaxFlag() {
  upgradesAllMax = isAllUpgradeMax();
}

// 从未满级技能中随机抽取（最多 3 个；不足 3 个有多少抽多少）
// ★ N1 修复：保证至少出现一张「核心技能」牌。
//   原来从全部未满级技能（核心 + 扩展）里直接抽 3 张 —— 核心只剩 1 项未满时，
//   有 C(5,3)/C(6,3) = 50% 的概率一张核心都不出，玩家会被迫连续点扩展技能，
//   实测通关被拉长到约 23 只 Boss（README 声称 20 只）。
function pickRewardOptions() {
  function shuffle(a) {
    for (var j = a.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var t = a[j]; a[j] = a[k]; a[k] = t;
    }
    return a;
  }
  var corePool = [], extPool = [];
  for (var i = 0; i < UPGRADE_ORDER.length; i++) {
    var id = UPGRADE_ORDER[i];
    if (upgrades[id] >= CFG.upgradeMaxLevel) continue;   // 已满级不参与
    if (CORE_UPGRADES.indexOf(id) >= 0) corePool.push(id);
    else extPool.push(id);
  }
  var picked = [];
  if (corePool.length > 0) {          // ① 核心未满：先固定塞一张核心牌
    shuffle(corePool);
    picked.push(corePool.pop());
  }
  var rest = shuffle(corePool.concat(extPool));   // ② 剩余名额从混合池抽
  while (picked.length < 3 && rest.length > 0) picked.push(rest.pop());
  shuffle(picked);                    // 打乱顺序，避免核心永远在第一张
  var opts = [];
  for (var m = 0; m < picked.length; m++) {
    opts.push({ id: picked[m], lv: upgrades[picked[m]], def: UPGRADE_DEFS[picked[m]] });
  }
  return opts;
}

// 渲染奖励卡片并暂停游戏（选择前世界冻结）
function showRewardWindow() {
  state = 'reward';                       // 先改状态，避免退出指针锁定时触发暂停
  rewardOptions = pickRewardOptions();
  if (dom.rewardCards) {
    var html = '';
    for (var i = 0; i < rewardOptions.length; i++) {
      var o = rewardOptions[i];
      html += '<div class="reward-card" data-idx="' + i + '">' +
        '<div class="rw-ico">' + o.def.ico + '</div>' +
        '<div class="rw-name">' + o.def.name + '</div>' +
        '<div class="rw-lv">' + (o.lv > 0 ? '当前 Lv.' + o.lv + ' / ' + CFG.upgradeMaxLevel : '新强化') + '</div>' +
        '<div class="rw-desc">' + upgradeNextDesc(o.id, o.lv + 1) + '</div>' +
        '<div class="rw-next">选择后立即生效 ▶</div>' +
        '</div>';
    }
    dom.rewardCards.innerHTML = html;
  }
  hideAllOverlays();
  if (dom.rewardOverlay) dom.rewardOverlay.classList.remove('hidden');
  if (document.exitPointerLock) document.exitPointerLock();
  progressMusicOn = true;                    // 奖励界面播放"进步的小曲"（Boss 战斗曲淡出结束后接管）
  if (progressEl) progressEl.currentTime = 0;
}

// 选择奖励：升级对应技能并继续游戏
function chooseReward(idx) {
  if (state !== 'reward' || !rewardOptions || !rewardOptions[idx]) return;
  var opt = rewardOptions[idx];
  upgrades[opt.id] = Math.min(CFG.upgradeMaxLevel, upgrades[opt.id] + 1);
  refreshUpgradesMaxFlag();                  // 升级时检测一次满级缓存
  rewardOptions = null;
  rewardRoundsLeft -= 1;
  // 每只 Boss 有多次强化机会：还有次数且仍有可升级技能时继续弹下一次
  if (rewardRoundsLeft > 0 && pickRewardOptions().length > 0) {
    showRewardWindow();
    return;
  }
  rewardRoundsLeft = 0;
  progressMusicOn = false;                   // 选择奖励后关闭"进步的小曲"
  if (progressEl) { progressEl.pause(); progressEl.currentTime = 0; }
  hideAllOverlays();
  state = 'playing';
  requestLockWithFallback();
}

// ---------------------------------------------------------------- 技能等级查看（按 I 打开 / 再按 I 或 Esc 关闭）
function renderSkillsPanel() {
  if (!dom.skillsList) return;
  var html = '';
  for (var i = 0; i < UPGRADE_ORDER.length; i++) {
    var id = UPGRADE_ORDER[i];
    var def = UPGRADE_DEFS[id];
    var lv = upgrades[id];
    var maxed = lv >= CFG.upgradeMaxLevel;
    var zero = lv <= 0;
    var dots = '';
    for (var d = 0; d < CFG.upgradeMaxLevel; d++) {
      dots += '<span class="' + (d < lv ? '' : 'off') + '">▮</span>';
    }
    // 开发者模式：技能行显示 -/+ 可编辑（0~10 级）
    var ctrl = '';
    if (debugMode) {
      ctrl = '<div class="sk-ctrl">' +
        '<button class="sk-btn sk-minus" data-id="' + id + '" data-act="minus" ' + (zero ? 'disabled' : '') + '>−</button>' +
        '<button class="sk-btn sk-plus" data-id="' + id + '" data-act="plus" ' + (maxed ? 'disabled' : '') + '>＋</button>' +
        '</div>';
    }
    html += '<div class="skill-row' + (maxed ? ' sk-max' : '') + '">' +
      '<div class="sk-ico">' + def.ico + '</div>' +
      '<div class="sk-body">' +
      '<div class="sk-name">' + def.name + (maxed ? '<span class="sk-lv">MAX 已满级</span>' : '<span class="sk-lv">Lv.' + lv + ' / ' + CFG.upgradeMaxLevel + '</span>') + '</div>' +
      '<div class="sk-desc">' + upgradeNextDesc(id, Math.max(1, lv + 1)) + '</div>' +
      '<div class="sk-dots">' + dots + '</div>' +
      '</div>' + ctrl + '</div>';
  }
  dom.skillsList.innerHTML = html;
}

// 开发者模式：调整技能等级（0 ~ 10，实时生效并刷新面板）
function adjustSkill(id, delta) {
  if (!upgrades.hasOwnProperty(id)) return;
  upgrades[id] = Math.max(0, Math.min(CFG.upgradeMaxLevel, upgrades[id] + delta));
  refreshUpgradesMaxFlag();                  // 编辑时检测一次满级缓存
  renderSkillsPanel();
  updateHUD();
}

// 打开技能等级查看面板：游戏暂停、默认 BGM 暂停、播放"进步的小曲"
function openSkills() {
  if(gameMode==='pvp')return;
  if (state !== 'playing') return;
  state = 'skills';
  renderSkillsPanel();
  hideAllOverlays();
  if (dom.skillsOverlay) dom.skillsOverlay.classList.remove('hidden');
  progressMusicOn = true;                    // 播放"进步的小曲"
  if (progressEl) progressEl.currentTime = 0;
  if (document.exitPointerLock) document.exitPointerLock();
}

// 关闭技能面板：恢复游戏、主 BGM 从暂停进度续播
function closeSkills() {
  if (state !== 'skills') return;
  progressMusicOn = false;                   // 关闭"进步的小曲"
  if (progressEl) { progressEl.pause(); progressEl.currentTime = 0; }
  hideAllOverlays();
  state = 'playing';
  requestLockWithFallback();
}

// ---------------------------------------------------------------- 开发者模式（秘技：5 秒内按 WWSSAADDBABA 切换）
function enterDebugMode() {
  debugMode = true;
  FishFpsMap.setDebugVisible(scene,true);
  saveMaxHp = CFG.maxHp;
  CFG.maxHp = 99999;                       // 生命上限 → 99999（仍会受伤害）
  player.hp = CFG.maxHp;
  debugHealTimer = 5;
  if (dom.debugLog) dom.debugLog.style.display = 'block';
  showNotice('开发者模式已开启：无限生命 + Debug 数据');
  updateHUD();
}

function exitDebugMode() {
  debugMode = false;
  FishFpsMap.setDebugVisible(scene,false);
  CFG.maxHp = saveMaxHp;
  player.hp = Math.min(player.hp, CFG.maxHp);
  debugLogs = [];
  if (dom.debugLog) { dom.debugLog.style.display = 'none'; dom.debugLog.innerHTML = ''; }
  showNotice('开发者模式已关闭');
  updateHUD();
}

// 秘技按键缓冲：匹配 DEBUG_SEQ 前缀，5 秒窗口超时重置
function handleDebugCheat(code) {
  var now = Date.now();
  if (now - debugKeyFirst > 5000) { debugKeyBuf = []; }
  if (debugKeyBuf.length === 0) debugKeyFirst = now;
  debugKeyBuf.push(code);
  while (debugKeyBuf.length && !debugSeqPrefix(debugKeyBuf)) debugKeyBuf.shift();
  if (debugKeyBuf.length === DEBUG_SEQ.length) {
    debugKeyBuf = []; debugKeyFirst = 0;
    if (debugMode) exitDebugMode();
    else enterDebugMode();
  }
}
function debugSeqPrefix(buf) {
  for (var i = 0; i < buf.length; i++) if (buf[i] !== DEBUG_SEQ[i]) return false;
  return true;
}

// KILL 自毁秘技（仅开发者模式：4 秒内按完 K→I→L→L 即退出开发者模式并自杀）
// 返回 true = 本次按键被 KILL 序列消费（避免同时触发技能面板等）
function handleKillCheat(code) {
  if (!debugMode) { killBuf = []; killFirst = 0; return false; }
  var now = Date.now();
  if (now - killFirst > 4000) killBuf = [];
  if (killBuf.length === 0 && code !== killSeq[0]) return false;   // 序列未开始：仅 K 起头
  if (killBuf.length === 0) killFirst = now;
  killBuf.push(code);
  while (killBuf.length && !killSeqPrefix(killBuf)) killBuf.shift();
  if (killBuf.length === killSeq.length) {
    killBuf = []; killFirst = 0;
    exitDebugMode();        // 退出开发者模式
    player.hp = 0;
    gameOver('suicide');    // 自杀
  }
  return true;              // 序列进行中的按键一律消费
}
function killSeqPrefix(buf) {
  for (var i = 0; i < buf.length; i++) if (buf[i] !== killSeq[i]) return false;
  return true;
}

// ---------------------------------------------------------------- 作弊被抓（开发者模式通关后回主菜单）
function triggerCheatCaught() {
  state = 'cheat';
  exitDebugMode();                       // 解除开发者模式
  if (dom.cheatOverlay) dom.cheatOverlay.classList.remove('hidden');
  if (document.exitPointerLock) document.exitPointerLock();
  cheatMusicOn = true;
  cheatMusicTimer = 0;
  cheatMusicStep = 0;
  Sfx.cheatNote(0);
}

// 任意键：关闭搞怪音乐 → 完整重置回主菜单（菜单音乐随之恢复）
function closeCheatCaught() {
  if (state !== 'cheat') return;
  cheatMusicOn = false;
  if (dom.cheatOverlay) dom.cheatOverlay.classList.add('hidden');
  restartGame(true);
}

// 搞怪音乐循环驱动（WebAudio 程序合成，0.26 秒一拍）
function updateCheatMusic(dt) {
  if (!cheatMusicOn) return;
  cheatMusicTimer -= dt;
  if (cheatMusicTimer <= 0) {
    cheatMusicTimer = 0.26;
    cheatMusicStep += 1;
    Sfx.cheatNote(cheatMusicStep);
  }
}

// Debug 消息：左侧列表从下缓慢上移，每条 5 秒后消失（仅开发者模式）
function debugLog(text, cls) {
  if (!debugMode || !dom.debugLog) return;
  var div = document.createElement('div');
  div.className = 'dbg-line' + (cls ? ' ' + cls : '');
  div.textContent = text;
  dom.debugLog.appendChild(div);
  debugLogs.push({ el: div, born: time });
  while (debugLogs.length > 14) {          // 最多保留 14 条
    var old = debugLogs.shift();
    if (old.el.parentNode) old.el.parentNode.removeChild(old.el);
  }
}

function updateDebugLog(dt) {
  for (var i = debugLogs.length - 1; i >= 0; i--) {
    var l = debugLogs[i];
    var age = time - l.born;
    if (age > 5.2) {
      if (l.el.parentNode) l.el.parentNode.removeChild(l.el);
      debugLogs.splice(i, 1);
      continue;
    }
    l.el.style.transform = 'translateY(-' + (age * 26) + 'px)';   // 缓慢上移（26px/s）
    l.el.style.opacity = age > 4 ? String(Math.max(0, 5.2 - age)) : '1';
  }
}

// 怪物显示名（Debug 消息用）
function enemyName(e) { return e.ranged ? '射手肥鱼' : '近战肥鱼'; }

// 击杀（含 Boss）后的概率收益（对应技能 1/2/3/4）
function rollKillRewards() {
  var msgs = [];
  if (upgrades.refund > 0 && Math.random() < CFG.upgradeRefundChance) {
    addReserve(CFG.upgradeRefundPerLevel * upgrades.refund);   // 弹药回收（受备弹上限约束）
    msgs.push('+' + (CFG.upgradeRefundPerLevel * upgrades.refund) + ' 子弹');
  }
  if (upgrades.heal > 0 && Math.random() < CFG.upgradeHealChanceBase + (upgrades.heal - 1) * CFG.upgradeHealChanceInc) {
    player.hp = Math.min(CFG.maxHp, player.hp + CFG.upgradeHealAmount);
    msgs.push('+' + CFG.upgradeHealAmount + ' 生命');
  }
  if (upgrades.nade > 0 && Math.random() < CFG.upgradeNadeChanceBase + (upgrades.nade - 1) * CFG.upgradeNadeChanceInc) {
    nadeCount += 1;
    msgs.push('+1 手雷');
  }
  if (msgs.length) {
    if (msgs.length > 1) showNotice('战利品：' + msgs.join(' · '));
    else showNotice('战利品：' + msgs[0]);
    Sfx.pickupAmmo();
    updateAmmoHUD();
    updateNadeHUD();
    updateHUD();
  }
}

// 敌人成长：每次击杀 Boss 后调用（小怪血量/攻击、Boss 血量/炮弹、生成速率）
function growEnemies() {
  bossKillCount += 1;
  // ★ N3：小怪生命成长放缓 —— 每 2 只 Boss +1（原来每只 +1，
  //   第 9 只 Boss 就涨到 10 血上限，与弹药压力叠加后波次 20~45 极易弹药荒）
  enemyHpNow = Math.min(CFG.enemyHpMax, 1 + Math.floor(bossKillCount / 2));
  if (enemyHpNow >= CFG.enemyAtkGrowAtHp) {                          // 血量到 10 后攻击 +1/次
    var atkSteps = bossKillCount - (CFG.enemyAtkGrowAtHp - 1);
    meleeAtkBonus = Math.min(CFG.meleeDmgMax - 25, atkSteps);        // 近战基数 15~25 → 上限 50
    rangedAtkBonus = Math.min(CFG.rangedDmgMax - 12, atkSteps);      // 射手基数 7~12 → 上限 30
  }
  bossHpNext = Math.min(CFG.bossHpMax, 15 + 5 * bossKillCount);      // 下只 Boss 血量（≤100）
  bossBallDmgNow = Math.min(CFG.bossBallDmgMax, 25 + 2 * bossKillCount); // Boss 炮弹伤害（≤60）
  fishCapNow = Math.round(CFG.fishCount * Math.pow(1 + CFG.fishCapGrowRate, bossKillCount)); // 生成速率 +5%
  checkStageUp();   // 阶段推进播报（每 bossesPerStage 次 Boss 升一阶段，解锁新敌人）
}

// 护甲层数校验与 HUD
function updateArmorHUD() {
  if (dom.armorValue) dom.armorValue.textContent = String(armorStacks);
  if (dom.armorDots) {
    var dots = '';
    for (var i = 0; i < armorStacks; i++) dots += '▮';
    dom.armorDots.textContent = dots;
  }
}

// 无尽模式通关：全部技能满级后再次击杀 Boss
function victory() {
  clearRadiation(false);
  state = 'victory';
  unlockAchievement('conqueror');     // 成就：无尽征服者（通关）
  // B4：通关无尽模式 → 解锁闯关模式（选关页那句「完成无尽模式试炼后解锁」不再是空头承诺）
  if (save) {
    save.unlockedLevel = true;
    if (save.bestStage) save.bestStage = Math.max(save.bestStage, currentStage());
    persistSave();
  }
  Sfx.bossDie();
  if (document.exitPointerLock) document.exitPointerLock();
  if (dom.finalScoreV) dom.finalScoreV.textContent = String(score);
  if (dom.finalKillsV) dom.finalKillsV.textContent = String(kills);
  if (dom.finalBossKillsV) dom.finalBossKillsV.textContent = String(bossKillCount);
  // 通关同样计入历史记录
  fillResultStats('-v', updateRecords());
  refreshBestRecords();
  showOverlay('victory');
}

// ---------------------------------------------------------------- 补给物品
function buildItem(type, pos) {
  var g = new THREE.Group();
  var ringMat = new THREE.MeshBasicMaterial({
    color: type === 'ammo' ? 0xffc84d : (type === 'armor' ? 0x8fd8ff : 0xff5d5d),
    transparent: true, opacity: 0.55, side: THREE.DoubleSide,
  });
  var ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  if (type === 'ammo') {
    var body = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.28, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x8a6d2b, roughness: 0.6, emissive: 0x2a1f0a }));
    body.position.y = 0.0; body.castShadow = true;
    var lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.06, 0.64),
      new THREE.MeshStandardMaterial({ color: 0xcfa14a, roughness: 0.5, emissive: 0x3a2c10 }));
    lid.position.y = 0.17;
    var b1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd76e, roughness: 0.3, metalness: 0.8 }));
    b1.position.set(0.1, 0.31, 0.15); b1.rotation.x = Math.PI / 2;
    var b2 = b1.clone(); b2.position.set(-0.1, 0.31, -0.15);
    g.add(body, lid, b1, b2);
  } else if (type === 'armor') {
    // 护甲道具：青色盾牌 + 立架
    var matArmor = new THREE.MeshStandardMaterial({ color: 0xb8e6ff, roughness: 0.3, metalness: 0.6, emissive: 0x14446e });
    var shield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20), matArmor);
    shield.rotation.x = Math.PI / 2; shield.position.y = 0.42;
    shield.castShadow = true;
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x4aa8ff, roughness: 0.35, metalness: 0.7 }));
    rim.position.y = 0.42;
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x2f7fd6, roughness: 0.4, metalness: 0.5 }));
    knob.position.y = 0.42; knob.position.z = 0.06;
    g.add(shield, rim, knob);
  } else {
    var matW = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.4, emissive: 0x551010 });
    var c1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.17), matW);
    var c2 = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.5), matW);
    c1.castShadow = true; c2.castShadow = true;
    g.add(c1, c2);
  }
  g.position.copy(pos);
  g.position.y = 0.55;
  return g;
}

function pickItemPos() {
  for (var i = 0; i < 20; i++) {
    var x = rand(-(CFG.arena - 2), CFG.arena - 2), z = rand(-(CFG.arena - 2), CFG.arena - 2);
    if (pointInObstacle(x, z, 1.0)) continue;
    var dx = x - player.pos.x, dz = z - player.pos.z;
    if (dx * dx + dz * dz < 36) continue;   // 距玩家至少 6 米
    return new THREE.Vector3(x, 0, z);
  }
  return null;
}

/** 扩容弹夹道具的外观：弹夹本体 + 子弹头，颜色按级别区分 */
function buildMagItem(weapon, tier, pos) {
  var g = new THREE.Group();
  var isRifle = weapon === 'rifle';
  var colors = isRifle ? [0x8ad8b0, 0x6ec8ff, 0xc8a0ff, 0xffb060, 0xff7a7a]
                       : [0x8ad8b0, 0x6ec8ff, 0xc8a0ff, 0xffb060];
  var col = colors[clamp(tier, 0, colors.length - 1)];
  var isDrum = (isRifle && tier >= 4);
  // 底座光环（区分道具类型）
  var ringMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  var ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 8, 26), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  var matBody = new THREE.MeshStandardMaterial({ color: 0x3a4250, roughness: 0.45, metalness: 0.7 });
  var matAcc = new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.55, emissive: col, emissiveIntensity: 0.18 });
  if (isDrum) {
    // 弹鼓：圆柱形大弹鼓
    var drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 22), matBody);
    drum.rotation.x = Math.PI / 2;
    drum.position.y = 0.42;
    var drumFace = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.28, 18), matAcc);
    drumFace.rotation.x = Math.PI / 2;
    drumFace.position.y = 0.42;
    g.add(drum, drumFace);
  } else {
    // 弹夹：长方体 + 顶部子弹头
    var body = new THREE.Mesh(new THREE.BoxGeometry(isRifle ? 0.26 : 0.2, 0.5, isRifle ? 0.5 : 0.34), matBody);
    body.position.y = 0.32;
    body.castShadow = true;
    g.add(body);
    var band = new THREE.Mesh(new THREE.BoxGeometry(isRifle ? 0.29 : 0.23, 0.1, isRifle ? 0.53 : 0.37), matAcc);
    band.position.y = 0.46;
    g.add(band);
    for (var bi = 0; bi < 3; bi++) {
      var bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), matAcc);
      bullet.position.set((bi - 1) * 0.08, 0.62, 0);
      g.add(bullet);
    }
  }
  g.position.set(pos.x, 0, pos.z);
  return g;
}

/** 击杀特殊敌人时按概率掉落扩容弹夹 */
function spawnMagItem(pos) {
  // 枪种：优先当前武器；级别偏向“略高于当前”，保证大多数掉落有效
  var eligible=[weaponSlots.primary,weaponSlots.secondary].filter(function(id){return id&&MAG_TIERS[id]&&MAG_TIERS[id].length>1;});
  if(!eligible.length)return;
  var weapon=eligible.length===1?eligible[0]:(Math.random()<(currentWeapon==='rifle'?.6:.4)?'rifle':'pistol');
  var list = MAG_TIERS[weapon];
  var maxT = list.length - 1;
  var cur = magTier[weapon] || 0;
  // ★ N2 修复：所有掉落都保证有效。
  //   原来是 45% +1 / 27% +2 / 16% 同级 / 12% 低级 —— 后两档共 28% 捡了不生效。
  //   现在 45% +1 / 27% +2 / 28% 也是 +1；该枪已满档时干脆不掉落。
  if (cur >= maxT) return;             // 满档：不再掉落这把枪的弹夹
  var roll = Math.random();
  var tier;
  if (roll < 0.45)      tier = Math.min(maxT, cur + 1);
  else if (roll < 0.72) tier = Math.min(maxT, cur + 2);
  else                  tier = Math.min(maxT, cur + 1);
  if (tier <= 0) tier = 1;
  var mesh = buildMagItem(weapon, tier, pos);
  scene.add(mesh);
  items.push({ mesh: mesh, type: 'mag', weapon: weapon, tier: tier, phase: rand(0, Math.PI * 2) });
}

function spawnItem() {
  if (items.length >= CFG.itemMax) return;
  var pos = pickItemPos();
  if (!pos) return;
  // 弹药箱出现概率（按需求重新设计）：
  //   · 满备弹                    → 0%（完全不刷）
  //   · 剩余备弹 ≥ 25%            → 线性 0% ~ 30%（上限 30%）
  //   · 剩余备弹 < 25%            → 100%（必出）
  var type = Math.random() < ammoBoxChance() ? 'ammo' : 'health';
  var mesh = buildItem(type, pos);
  scene.add(mesh);
  items.push({ mesh: mesh, type: type, phase: rand(0, Math.PI * 2) });
}

function pickupItem(it, index) {
  if (it.type === 'mag') {
    // 扩容弹夹：只有更高级别才会替换；同级或更低不生效，也不消耗道具（留在原地）
    var cur = magTier[it.weapon] || 0;
    var info = MAG_TIERS[it.weapon][it.tier];
    var curInfo = MAG_TIERS[it.weapon][cur];
    var wname = it.weapon === 'rifle' ? '步枪' : '手枪';
    if (it.tier <= cur) {
      showNotice(info.name + ' 不低于当前装备（' + curInfo.name + '），已忽略');
      return;                          // 不拾取：不播放音效、不移除道具
    }
    magTier[it.weapon] = it.tier;
    if (it.weapon === currentWeapon) {
      ammo.magSize = magSizeNow();
      ammo.mag = ammo.magSize;         // 换上新弹夹：直接装满
    } else {
      weaponAmmo[it.weapon].mag = info.size;
    }
    showNotice('装备 ' + info.name + ' —— ' + wname + '弹夹容量 ' + info.size +
      (it.weapon === 'rifle' && it.tier >= 4 ? '（移速 -10%）' : (it.weapon === 'rifle' && it.tier === 3 ? '（移速 -5%）' : '')));
    Sfx.pickupAmmo();
  } else if (it.type === 'ammo') {
    // ★ N3 改版：两把枪各补「一个弹夹容量」的备弹（各自受上限约束）
    var gained = [];
    [weaponSlots.secondary,weaponSlots.primary].filter(Boolean).forEach(function (w) {
      var info = magTierInfo(w);
      var size = info ? info.size : WEAPONS[w].magSize;
      var cap = reserveMaxNow(w);
      var cur = reserveOf(w);
      var add = Math.min(size, cap - cur);
      if (add <= 0) return;
      if (w === currentWeapon && !weaponDef().melee) ammo.reserve += add;
      else weaponAmmo[w].reserve += add;
      gained.push(WEAPONS[w].name + ' +' + add);
    });
    if (gained.length === 0) {
      showNotice('两把枪的备弹都已满');
      return;
    }
    showNotice('弹药补给 —— ' + gained.join(' · '));
    Sfx.pickupAmmo();
  } else if (it.type === 'armor') {
    // 每拾取一个护甲道具 = +1 层护盾（每层防御力 = CFG.armorPerPick 点）
    armorStacks = Math.min(armorMaxNow(), armorStacks + 1);
    showNotice('护甲 +1 层（防御 +' + CFG.armorPerPick + ' · 当前 ' + armorStacks + ' 层）');
    Sfx.pickupHealth();
    updateArmorHUD();
  } else {
    var before = player.hp;
    player.hp = Math.min(CFG.maxHp, player.hp + CFG.healthPack);
    var gained = Math.round(player.hp - before);
    showNotice(gained > 0 ? '+' + gained + ' 生命' : '生命已满');
    Sfx.pickupHealth();
    updateHUD();
  }
  updateAmmoHUD();
  printBurst(it.type==='health'?'heal':'item',it.mesh.position,it.type==='health'?0x51ffaf:0xffd74b);
  FishArt.disposeTree(it.mesh);
  items.splice(index, 1);
}

function spawnArmorItem() {
  if (armorStacks >= armorMaxNow()) return;   // 满层后不再生成
  var pos = pickItemPos();
  if (!pos) return;
  var mesh = buildItem('armor', pos);
  scene.add(mesh);
  items.push({ mesh: mesh, type: 'armor', phase: rand(0, Math.PI * 2) });
  if (state === 'playing') {
    showNotice('场地出现护甲，快去拾取！');
    Sfx.pickupHealth();
  }
}

function updateItems(dt) {
  if (gameMode === 'pvp') return;    // 对战模式不刷补给
  if (state === 'playing') {
    itemTimer -= dt;
    if (itemTimer <= 0) {
      spawnItem();
      // 环境修饰：黄昏时补给刷新间隔 -20%（N5）
      itemTimer = rand(CFG.itemIntervalMin, CFG.itemIntervalMax)
        * envMul('supplyIntervalMul') * difficultyNow().supplyMul;   // 环境 + 难度
    }
    armorTimer -= dt;                  // 护甲生成判定：每 10 秒 25% 概率
    if (armorTimer <= 0) {
      armorTimer = CFG.armorInterval;
      if (armorStacks < armorMaxNow() && Math.random() < CFG.armorChance) spawnArmorItem();
    }
  }
  for (var i = items.length - 1; i >= 0; i--) {
    var it = items[i];
    var m = it.mesh;
    m.rotation.y += dt * 1.6;
    m.position.y = 0.55 + Math.sin(time * 2.6 + it.phase) * 0.12;
    if (state === 'playing') {
      var dx = player.pos.x - m.position.x;
      var dz = player.pos.z - m.position.z;
      if (dx * dx + dz * dz < CFG.pickupRadius * CFG.pickupRadius) pickupItem(it, i);
    }
  }
}

// ---------------------------------------------------------------- Boss（超级蓝色大肥鱼）
// Boss 火箭筒：挂在贴图爪爪位置（同射手鱼手位，3 倍比例随体型放大），炮口沿法线指向玩家
function makeBossLauncher() {
  return FishCombat.bossWeapon('rocket');
}

// ---------------------------------------------------------------- Boss 变体
// 每五波切换一件潮汐圣物。阶段独立控制成长、解锁和色调。
var BOSS_VARIANTS = [
  { name: '潮汐领主 · 逐浪', mode: 'rocket',  hpMul: 1.0,  speedMul: 1.0,  tint: 0xffffff, tip: '半跟踪火箭弹' },
  { name: '潮汐领主 · 破浪',     mode: 'charge',  hpMul: 1.15, speedMul: 1.75, tint: 0xffd8d8, tip: '高速冲撞' },
  { name: '潮汐领主 · 唤潮',     mode: 'summon',  hpMul: 0.9,  speedMul: 0.85, tint: 0xd8c8ff, tip: '召唤鱼群' },
  { name: '潮汐领主 · 铁壁',       mode: 'barrage', hpMul: 1.25, speedMul: 0.55, tint: 0xc8d8ff, tip: '三连扇形炮' },
  { name: '潮汐领主 · 分潮',       mode: 'split',   hpMul: 1.2,  speedMul: 1.0,  tint: 0xc8ffd8, tip: '半血分裂' },
];

/** 每次击败后轮换形态，五种一轮。 */
function bossVariantNow() {
  var idx = bossKillCount % BOSS_VARIANTS.length;
  return BOSS_VARIANTS[idx];
}

/** 大剑（狂暴冲锋鱼） */
/** 匕首模型（刀刃 + 护手 + 握柄 + 柄尾） */
function makeKnifeModel() {
  return FishCombat.playerWeapon('knife');
}

function makeBossSword() {
  return FishCombat.bossWeapon('charge');
}

/** 法杖（召唤祭司鱼） */
function makeBossStaff() {
  return FishCombat.bossWeapon('summon');
}

/** 三管重炮（重炮台鱼） */
function makeBossCannon() {
  return FishCombat.bossWeapon('barrage');
}

/** 按变体造武器 */
function makeBossWeapon(variant) {
  if (variant.mode === 'charge') return makeBossSword();
  if (variant.mode === 'summon') return makeBossStaff();
  if (variant.mode === 'barrage') return makeBossCannon();
  return makeBossLauncher();     // rocket / split 用火箭筒
}

/** 生成 Boss；forceVariant 可强制指定变体索引（开发者模式 / 测试用），不传则按本局击败顺序轮换 */
function spawnBoss(forceVariant) {
  if (boss) return;
  // 从四个固定空旷区域中随机选一个，区域内随机偏移（距离玩家至少 12 米避免贴脸）
  var pts = CFG.bossSpawnPoints;
  var pick = null;
  for (var i = 0; i < pts.length; i++) {
    var cand = pts[Math.floor(Math.random() * pts.length)];
    var bx = cand[0] + rand(-5, 5), bz = cand[1] + rand(-5, 5);
    var ddx = bx - player.pos.x, ddz = bz - player.pos.z;
    if (ddx * ddx + ddz * ddz >= 144) { pick = new THREE.Vector3(bx, 0, bz); break; }
  }
  if (!pick) pick = new THREE.Vector3(pts[0][0], 0, pts[0][1]);
  var pos = pick;
  var variant = (forceVariant === undefined || forceVariant === null)
    ? bossVariantNow()                                   // 默认：按本局顺序
    : BOSS_VARIANTS[clamp(forceVariant, 0, BOSS_VARIANTS.length - 1)];   // 指定变体
  var run=getTideRun(),rig=window.FishTideBoss&&FishTideBoss.create(variant.mode,currentStage());
  if(run){
    var stand=run.big.nearest(pos);
    if(!stand||Math.hypot(stand.x-player.pos.x,stand.z-player.pos.z)<12)stand=run.big.spawn(player.pos,15,24,wave.number,[]);
    if(stand)pos.set(stand.x,0,stand.z);
    run.clearGoals();
  }
  var mesh,weapon;
  if(rig){mesh=rig.mesh;weapon=rig.weapon;}
  else{
    mesh=new THREE.Mesh(FishArt.fishGeometry(CFG.fishSize*CFG.bossSizeMul),makeFishMaterial(enemyTexture('boss',false)));
    mesh.castShadow=true;FishArt.fishDetails(mesh,CFG.fishSize*CFG.bossSizeMul,fishTex);
    weapon=makeBossWeapon(variant);mesh.add(weapon);
  }
  var castMark=new THREE.Mesh(new THREE.RingGeometry(1.39,1.49,60),
    new THREE.MeshBasicMaterial({color:0xffab34,side:THREE.DoubleSide,transparent:true,opacity:.91,depthWrite:false}));
  castMark.rotation.x=-Math.PI/2;castMark.visible=false;mesh.add(castMark);
  mesh.position.set(pos.x,3,pos.z);
  scene.add(mesh);
  var bossHpNow = Math.round(bossHpNext * variant.hpMul);
  boss = {
    rig:rig,castMark:castMark,telegraph:0,stunned:0,motionT:0,releaseTime:0,
    variant: variant,
    mode: variant.mode,
    tint: variant.tint,
    weapon: weapon,
    launcher: weapon,                    // 兼容既有引用（炮弹从 weapon.muzzleTip 发射）
    mesh: mesh,
    hp: bossHpNow, maxHp: bossHpNow,     // BOSS 血量：成长曲线 × 变体系数
    baseY: 3.0,
    phase: rand(0, Math.PI * 2),
    fireTimer: CFG.bossShootInterval,
    hurt: 0,
    chargeCd: 1.5,                       // 冲锋鱼：下一次冲锋冷却
    chargeT: 0,                          // 冲锋进行中计时
    chargeDir: null,
    summonTimer: 4.5,                    // 祭司鱼：首次召唤倒计时
    splitDone: false,                    // 分裂母鱼：是否已分裂
  };
  updateBossWeaponAim();
  boss.groundShadow = FishArt.shadow(CFG.fishSize * CFG.bossSizeMul);
  scene.add(boss.groundShadow);
  spawnBossEntranceFx(pos);              // 出场演出：地面扩散光圈 + 光柱
  showNotice('BOSS 出现！' + variant.name + ' · ' + variant.tip);
  Sfx.bossAlarm();
  playEnemyVoice(boss,'bossDetect',0.72);
  updateBossBar();
  // Boss 战曲：从 0 音量淡入（主 BGM 由 updateBgm 暂停，进度保留）
  bossMusicVol = 0;
  bossMusicTempo = 1;
  if (bossEl) bossEl.currentTime = 0;
}

// ---------------------------------------------------------------- Boss 出场演出（地面光圈）
var bossFx = [];

/** Boss 登场：三层地面扩散光环 + 中心上升光柱 */
function spawnBossEntranceFx(pos) {
  printBurst('boss',pos,0xffae41);
  for (var i = 0; i < 3; i++) {
    var mat = new THREE.MeshBasicMaterial({
      color: i === 0 ? 0xff6a6a : (i === 1 ? 0xffa050 : 0xffd890),
      transparent: true, opacity: 0.85, side: THREE.DoubleSide,
      depthWrite: false, blending: THREE.NormalBlending,
    });
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 56), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.09 + i * 0.02, pos.z);
    ring.scale.set(1.5, 1.5, 1.5);
    scene.add(ring);
    ring.visible = i === 0;
    bossFx.push({ mesh: ring, mat: mat, t: -i * 0.16, life: 1.15, from: 1.5, to: 5.5 + i * 1.4, pillar: false });
  }
  // 低透明度的暖色光柱，避免白天出现覆盖建筑的大块白色。
  var colMat = new THREE.MeshBasicMaterial({
    color: 0xffcc8a, transparent: true, opacity: 0.12, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.NormalBlending,
  });
  var col = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.8, 8, 20, 1, true), colMat);
  col.position.set(pos.x, 4.0, pos.z);
  scene.add(col);
  bossFx.push({ mesh: col, mat: colMat, t: 0, life: 0.8, pillar: true });
}

function updateBossFx(dt) {
  for (var i = bossFx.length - 1; i >= 0; i--) {
    var f = bossFx[i];
    f.t += dt;
    if (f.t < 0) continue;                      // 延迟启动
    f.mesh.visible = true;
    var k = f.t / f.life;
    if (k >= 1) {
      scene.remove(f.mesh);
      if (f.mesh.geometry) f.mesh.geometry.dispose();
      f.mat.dispose();
      bossFx.splice(i, 1);
      continue;
    }
    if (f.pillar) {
      f.mat.opacity = 0.12 * (1 - k) * (1 - k);
      f.mesh.rotation.y += dt * 2.4;
    } else {
      var sc = f.from + (f.to - f.from) * (1 - Math.pow(1 - k, 2.2));
      f.mesh.scale.set(sc, sc, sc);
      f.mat.opacity = 0.85 * (1 - k);
    }
  }
}

function clearBossFx() {
  for (var i = 0; i < bossFx.length; i++) {
    scene.remove(bossFx[i].mesh);
    if (bossFx[i].mesh.geometry) bossFx[i].mesh.geometry.dispose();
    bossFx[i].mat.dispose();
  }
  bossFx = [];
}

var _aimTarget = new THREE.Vector3();
function updateBossWeaponAim(posed) {
  if(!boss || !boss.weapon)return;
  var m=boss.mesh;
  if(boss.rig){if(!posed)boss.rig.pose(boss,0,player.pos,boss.motionT||0);}
  else{
  m.position.y=boss.baseY+Math.sin(time*2+boss.phase)*.5;
  m.rotation.set(0,player.yaw,Math.sin(time*2.6+boss.phase)*.045,'YXZ');
  }
  m.updateWorldMatrix(true,true);
  _aimTarget.set(player.pos.x,player.pos.y+CFG.eyeHeight,player.pos.z);
  if(boss.mode==='summon'){
    // 法杖向前上方举起，保留面部和召唤水晶的辨识度。
    _aimTarget.y=m.position.y+9;
  } else if(boss.mode==='charge'){
    if(boss.chargeT>0 && boss.chargeDir){
      var reach=boss.rig?3.45:15;
      _aimTarget.set(m.position.x+boss.chargeDir.x*reach,player.pos.y+1.03,m.position.z+boss.chargeDir.z*reach);
    } else {
      // 待机时举剑，冲锋时剑锋沿实际冲刺方向前指。
      if(boss.rig){
        _aimTarget.set(-3,1.36,2).applyMatrix4(m.matrixWorld);
      }else _aimTarget.y=m.position.y+7;
    }
  }
  FishCombat.aimWeapon(boss.weapon,_aimTarget,CFG.bossBarrageSpread);
}
function fireBossBall(angleOffset) {
  updateBossWeaponAim();
  var index=angleOffset>0?1:angleOffset<0?2:0;
  var tip=boss.weapon.muzzles ? boss.weapon.muzzles[index] : boss.weapon.muzzleTip;
  var from=tip.getWorldPosition(new THREE.Vector3());
  var dir=FishCombat.muzzleDirection(tip,new THREE.Vector3());
  var ball=FishCombat.projectile();ball.position.copy(from);
  ball.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);
  scene.add(ball);bossShots.push({mesh:ball,vel:dir.multiplyScalar(CFG.bossBallSpeed),life:12,trailT:0,muzzleIndex:index});
  if(combatFx && save.settings.particles)combatFx.muzzle(from,0xffc779,.8);
  Sfx.bossShoot();
}

var _qIdentity = new THREE.Quaternion();
var _qTurn = new THREE.Quaternion();
var _vDes = new THREE.Vector3();
var _vOldDir = new THREE.Vector3();
var _vNewDir = new THREE.Vector3();

// 炮弹爆炸：落地/撞墙爆（仅玩家，伤害 -10%）或玩家击毁空爆（敌我通吃）
function explodeShell(s, index, byPlayer) {
  var center = s.mesh.position.clone();
  FishArt.disposeTree(s.mesh);
  bossShots.splice(index, 1);
  if(combatFx && save.settings.particles)combatFx.explosion(center,CFG.bossShellRadius,0xffb46b);
  spawnBurst(center, 0xffb060, 24, 5.5);
  spawnBurst(center, 0xfff2d0, 10, 3.2);
  playSfx('boom', byPlayer ? 0.5 : 0.38);   // Boss 炸弹爆炸（音量偏小于自爆）
  var dmg = byPlayer ? bossBallDmgNow : Math.round(bossBallDmgNow * CFG.bossBallGroundFalloff);
  var R = CFG.bossShellRadius;
  // 玩家（所有爆炸类型都伤）
  var pdx = center.x - player.pos.x, pdy = center.y - (player.pos.y + 1.0), pdz = center.z - player.pos.z;
  if (pdx * pdx + pdy * pdy + pdz * pdz <= R * R) {
    damagePlayer(dmg, { name: boss?boss.variant.name:'潮汐领主', atk: '火箭弹爆炸' });
  }
  // 敌人：仅玩家击毁的空爆才会波及
  if (byPlayer) {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.alive) continue;
      if (e.mesh.position.distanceTo(center) <= R) {
        e.hp -= dmg;                        // 空爆伤害同样按小怪血量扣除
        if (e.hp <= 0) killFish(e, e.mesh.position.clone());
      }
    }
    if (boss && boss.mesh.position.distanceTo(center) <= R) {
      boss.hp -= dmg;
      boss.hurt = 0.2;
      updateBossBar();
      if (boss.hp <= 0) defeatBoss();
    }
  }
}

function updateBossShots(dt) {
  for (var i = bossShots.length - 1; i >= 0; i--) {
    var s = bossShots[i];
    var m = s.mesh;
    // 弱跟踪：每帧以有限转向速率朝玩家方向轻微偏转
    if (state === 'playing' && s.vel.lengthSq() > 0.01) {
      _vDes.set(player.pos.x, player.pos.y + 1.0, player.pos.z).sub(m.position);
      _vOldDir.copy(s.vel).normalize();
      var dLen = _vDes.length();
      if (dLen > 0.5) {
        _vDes.normalize();
        var dot = Math.max(-1, Math.min(1, _vOldDir.dot(_vDes)));
        var ang = Math.acos(dot);
        if (ang > 1e-4) {
          _qTurn.setFromUnitVectors(_vOldDir, _vDes);
          var frac = Math.min(1, (CFG.bossBallTurn * dt) / ang);
          _qTurn.slerp(_qIdentity, 1 - frac);   // 只转 ang*frac 的部分
          _vNewDir.copy(_vOldDir).applyQuaternion(_qTurn);
          s.vel.copy(_vNewDir.normalize().multiplyScalar(CFG.bossBallSpeed));
        }
      }
    }
    m.position.addScaledVector(s.vel,dt);
    if(s.vel.lengthSq()>.001)m.quaternion.setFromUnitVectors(_vOldDir.set(0,0,1),_vNewDir.copy(s.vel).normalize());
    s.trailT=(s.trailT||0)+dt;
    if(combatFx && save.settings.particles && s.trailT>=.045){
      s.trailT%=.045;_vNewDir.copy(m.position).addScaledVector(s.vel,-.04);
      combatFx.trail(_vNewDir,0xffb55f,.35);
    }
    s.life -= dt;
    var gone = s.life <= 0;
    var px = m.position.x, py = m.position.y, pz = m.position.z;
    // 落弹爆炸：落地或撞上障碍物（仅玩家、威力 -10%）
    if (!gone) {
      if (py <= 0.15) { explodeShell(s, i, false); continue; }
      for (var j = 0; j < obstacles.length; j++) {
        var o = obstacles[j];
        if (px > o.min.x - 0.3 && px < o.max.x + 0.3 &&
            py > o.min.y - 0.3 && py < o.max.y + 0.3 &&
            pz > o.min.z - 0.3 && pz < o.max.z + 0.3) {
          explodeShell(s, i, false);
          gone = true;
          break;
        }
      }
      if (gone) continue;
    }
    // 命中玩家（直击 25 伤）
    if (!gone) {
      var dx = px - player.pos.x, dy = py - (player.pos.y + 1.0), dz = pz - player.pos.z;
      if (dx * dx + dy * dy + dz * dz < 0.65 * 0.65) {
        gone = true;
        damagePlayer(bossBallDmgNow, { name: boss?boss.variant.name:'潮汐领主', atk: '火箭弹' });   // 炮弹直击伤害（随成长，≤60）
        spawnBurst(m.position, 0xffd54a, 8, 2.5);
      }
    }
    if (gone) {
      FishArt.disposeTree(m); bossShots.splice(i, 1);
    }
  }
}

function bossBladeVolume(){
  if(!boss||boss.mode!=='charge')return null;
  boss.mesh.updateWorldMatrix(true,true);var w=boss.weapon,s=w.getWorldScale(new THREE.Vector3());
  var a=new THREE.Vector3(0,0,.02).applyMatrix4(w.matrixWorld),b=new THREE.Vector3(0,0,2.17).applyMatrix4(w.matrixWorld);
  return {a:a,b:b,radius:.195*Math.max(s.x,s.y,s.z),length:a.distanceTo(b)};
}
function updateBoss(dt) {
  if (gameMode === 'pvp') return;    // 对战模式没有 Boss
  // Boss 刷新已改由波次系统驱动（每清理 bossEveryWaves 波出现一次）
  if (!boss) return;
  if(boss.frozen||state!=='playing')return; // Pause the clip, target direction and attachments together.
  var m = boss.mesh,previousBlade=bossBladeVolume(),wasCharging=boss.chargeT>0;
  if (state === 'playing') {
    var dx = player.pos.x - m.position.x;
    var dz = player.pos.z - m.position.z;
    var dist = Math.sqrt(dx * dx + dz * dz);
    var mode = boss.mode || 'rocket';
    var spd = CFG.fishChaseSpeed * CFG.bossSpeedMul * (boss.variant ? boss.variant.speedMul : 1);

    var run=getTideRun(),p=m.position;
    var sight=hasLineOfSight(p.x,2.8,p.z);
    var pressure=boss.hp<=boss.maxHp*.5?1.21:1;
    boss.releaseTime=Math.max(0,boss.releaseTime-dt);
    var tick=dt*pressure,castAt=mode==='charge'?.91:mode==='summon'?1.2:mode==='barrage'?1.08:.74;
    boss.warnTime=castAt;
    boss.telegraph=0;
    if(boss.rushLane)boss.rushLane.visible=false;
    function warn(timer,name){
      if(timer>0&&timer<=castAt){boss.telegraph=timer;boss.castName=name;return true;}
      return false;
    }
    function advance(goal,factor){
      if(run&&(!boss.rig||boss.motionT>1.02)&&boss.releaseTime<.23)run.move(boss,goal,spd*factor,dt,true);
    }
    function reinforcements(count,split){
      var occupied=enemies.filter(function(e){return e.alive;}).map(function(e){return e.mesh.position;});
      var added=0;
      for(var j=0;j<count&&occupied.length<12;j++){
        var spot=run&&run.normal.spawn(p,3,7,j+wave.number,occupied.concat([player.pos]));
        if(!spot)break;
        var fish=spawnFish(new THREE.Vector3(spot.x,0,spot.z),'normal',j%3===2);
        fish.waveTag=wave.number;fish.tideMinion=true;
        if(split)fish.hp=Math.ceil(enemyHpNow*.5)+1;
        occupied.push(fish.mesh.position);added++;
        spawnBurst(fish.mesh.position,split?0x8cffb0:0xb08cff,12,3.2);
      }
      if(added)showNotice((split?'怒潮分裂':'潮汐召唤')+' · '+added+' 名增援');
    }
    if(boss.stunned>0){
      boss.stunned=Math.max(0,boss.stunned-dt);
    }else if(mode==='charge'){
      boss.chargeHitCd=Math.max(0,(boss.chargeHitCd||0)-dt);
      if(boss.chargeT>0){
        var next={x:p.x+boss.chargeDir.x*CFG.bossChargeSpeed*dt,z:p.z+boss.chargeDir.z*CFG.bossChargeSpeed*dt};
        if(run&&run.big.clear(p,next)){
          p.x=next.x;p.z=next.z;boss.chargeT-=dt;
          if(Math.random()<.44)spawnBurst(new THREE.Vector3(p.x,.22,p.z),0xff8a5a,2,2);
        }else{boss.chargeT=0;boss.stunned=.85;}
        if(boss.chargeT<=0)boss.chargeCd=CFG.bossChargeInterval;
      }else if(!boss.rushLock&&(!sight||dist>CFG.bossChargeTime*CFG.bossChargeSpeed+2)){
        boss.chargeCd=Math.max(castAt,boss.chargeCd-tick);
        advance(player.pos,.78);
      }else{
        boss.chargeCd-=tick;
        var facing={x:dx/(dist||1),z:dz/(dist||1)};
        if(warn(boss.chargeCd,boss.rushLock?'路线锁定 · 向两侧闪避':'突进蓄力')){
          if(boss.chargeCd<=.49&&!boss.rushLock)boss.rushLock=facing;
        }else if(boss.chargeCd>0&&dist>5)advance(player.pos,.6);
        if(boss.chargeCd<=0){
          boss.chargeT=CFG.bossChargeTime;boss.chargeHitCd=0;
          boss.chargeDir=boss.rushLock||facing;boss.rushLock=null;
          spawnBurst(p.clone(),0xff6a3a,20,4.5);Sfx.bossShoot();
        }
      }
    }else if(mode==='summon'){
      boss.summonTimer-=tick;
      if(!warn(boss.summonTimer,'召唤 · 增援将至')){
        if(!sight||dist>19)advance(player.pos,.62);
        else if(dist<11)advance({x:p.x-dx,z:p.z-dz},.66);
      }
      if(boss.summonTimer<=0){
        boss.summonTimer=CFG.bossSummonInterval;boss.releaseTime=.58;
        reinforcements(CFG.bossSummonCount,false);
        playEnemyVoice(boss,'bossDetect',.55);
      }
    }else{
      var heavy=mode==='barrage';
      if(!sight){
        boss.fireTimer=Math.max(castAt,boss.fireTimer-tick);
        advance(player.pos,1);
      }else{
        boss.fireTimer-=tick;
        if(!warn(boss.fireTimer,heavy?'扇形齐射':'潮弹蓄力')&&dist>(heavy?16:9))advance(player.pos,1);
        if(boss.fireTimer<=0){
          boss.fireTimer=heavy?CFG.bossBarrageInterval:CFG.bossShootInterval;boss.releaseTime=.58;
          fireBossBall(0);
          if(heavy){fireBossBall(-CFG.bossBarrageSpread);fireBossBall(CFG.bossBarrageSpread);}
        }
      }
      if(mode==='split'&&!boss.splitDone&&boss.hp<=boss.maxHp*.5){
        boss.splitDone=true;
        reinforcements(CFG.bossSplitCount,true);
        spawnBurst(p.clone(),0x8cffb0,34,6.5);playEnemyVoice(boss,'split',.85);
      }
    }
  }
  if(boss.rig)boss.rig.pose(boss,state==='playing'?dt:0,player.pos,boss.motionT||0);
  updateBossWeaponAim(true);
  if(run&&mode==='charge'&&boss.telegraph>0&&facing)run.markRush(boss,boss.rushLock||facing,CFG.bossChargeTime*CFG.bossChargeSpeed);
  if(boss.castMark){
    boss.castMark.visible=boss.telegraph>0||boss.stunned>0;
    boss.castMark.position.y=.125-m.position.y;
    boss.castMark.material.color.set(boss.stunned>0?0x54ffe2:0xff813c);
    boss.castMark.scale.setScalar(boss.stunned>0?1:1+.64*boss.telegraph/boss.warnTime);
  }
  if(state==='playing'&&wasCharging&&previousBlade&&localCharacter&&boss.chargeHitCd<=0){
    var blade=bossBladeVolume(),hit=FishHitboxes.sweep(previousBlade,blade,localCharacter.capsules,null,obstacles,m.position);
    if(hit){var damage=FishHitboxes.meleeDamage(blade.length,false,'enemy')*hit.multiplier;recordPartHit(hit,damage,'player');damagePlayer(damage,{name:boss.variant.name,atk:'冲锋刀刃 · '+hit.part});boss.chargeHitCd=1;camFx.shake=1;}
  }
  if(boss.weapon.orbit && state==='playing')boss.weapon.orbit.rotation.z+=dt*.8;
  if(state==='playing')boss.hurt=Math.max(0,boss.hurt-dt);
  if(m.material)m.material.color.set(boss.hurt > 0 ? 0xff8d8d : 0xffffff);
  // 血条（宽度 + 数值：当前/上限，直观看到成长后的上限变化）
  if (dom.bossFill) dom.bossFill.style.width = (boss.hp / boss.maxHp * 100) + '%';
  if (dom.bossHpCur) dom.bossHpCur.textContent = String(Math.max(0,Math.ceil(boss.hp)));
  if (dom.bossHpMax) dom.bossHpMax.textContent = String(boss.maxHp);
}

function updateBossBar() {
  if (dom.bossBarWrap) dom.bossBarWrap.style.display = 'block';
  if (boss) {
    // Boss 名称按变体显示（名称是 #boss-name 的第一个文本节点，其后跟着血量 span）
    if (dom.bossName && boss.variant && dom.bossName.firstChild &&
        dom.bossName.firstChild.nodeType === 3) {
      dom.bossName.firstChild.nodeValue = boss.variant.name;
    }
    if (dom.bossHpCur) dom.bossHpCur.textContent = String(Math.max(0,Math.ceil(boss.hp)));
    if (dom.bossHpMax) dom.bossHpMax.textContent = String(boss.maxHp);
  }
}
function hideBossBar() {
  if (dom.bossBarWrap) dom.bossBarWrap.style.display = 'none';
}

function defeatBoss() {
  var pos = boss.mesh.position.clone();
  // End the encounter cleanly. Unclaimed summons give no extra loot or combo.
  for(var i=enemies.length-1;i>=0;i--){
    var add=enemies[i];
    if(add.tideMinion&&add.alive){
      spawnBurst(add.mesh.position,0x84d5fb,7,2);
      removeEnemyVisual(add);enemies.splice(i,1);
    }
  }
  for(var j=0;j<bossShots.length;j++)FishArt.disposeTree(bossShots[j].mesh);
  bossShots.length=0;
  removeEnemyVisual(boss);
  boss = null;
  printBurst('boss',pos,0x77eaff);
  spawnBurst(pos, 0xffd54a, 40, 6.5);
  spawnBurst(pos, 0xffffff, 20, 4);
  score += CFG.bossScore;
  unlockAchievement('firstBoss');      // 成就：巨兽猎人
  bumpStat('totalBoss', 1);
  addComboPoints(CFG.comboBossPoints); // 击败 Boss：连杀 +5 点，快速提升评级
  awardKillMedal(true);
  rollKillRewards();              // Boss 击杀同样触发概率战利品
  player.hp = CFG.maxHp;          // 击败 Boss：生命回满
  // Boss 弹药奖励：两把枪都补满当前弹夹，并各获得「相当于一个弹夹容量」的备弹（受上限约束）
  for (var bwk in WEAPONS) {
    if (WEAPONS[bwk].melee || !weaponAmmo[bwk]) continue;   // 近战武器没有弹药
    var binfo = magTierInfo(bwk);
    var bsize = binfo ? binfo.size : WEAPONS[bwk].magSize;
    var bcap = reserveMaxNow(bwk);
    if (bwk === currentWeapon) {
      ammo.mag = bsize;
      ammo.reserve = Math.min(bcap, ammo.reserve + bsize);
    } else {
      weaponAmmo[bwk].mag = bsize;
      weaponAmmo[bwk].reserve = Math.min(bcap, weaponAmmo[bwk].reserve + bsize);
    }
  }
  updateAmmoHUD();
  var nadeBonus = 1 + Math.floor(Math.random() * CFG.nadeBossBonusMax); // 随机 1~3 颗手雷
  nadeCount += nadeBonus;
  showNotice('BOSS 击破！生命回满 · 两把枪弹夹补满 + 各一弹夹备弹 · +' + nadeBonus + ' 手雷');
  Sfx.bossDie();
  hideBossBar();
  updateHUD();
  updateAmmoHUD();
  if (bossMusicTempo !== 0) bossMusicTempo = -1;   // 战斗曲开始匀速淡出（结束后主 BGM 续播）
  growEnemies();                  // 敌人成长：小怪变强、Boss 变硬、生成提速
  if (upgradesAllMax) {
    victory();                    // 通关判定：读取升级时的满级缓存（全部技能满级后击杀 Boss 即通关）
  } else {
    rewardRoundsLeft = CFG.rewardsPerBoss;   // 每只 Boss 两次三选一
    showRewardWindow();           // 弹出 3 选 1 奖励窗口（选择前游戏暂停）
  }
}

// ---------------------------------------------------------------- FPS loose weapons and cartridge-aware interactions
var weaponPickupTarget=null,weaponLootClock=0;
function droppedWeapons(){return ragdollSystem?Array.from(ragdollSystem.weapons):[];}
function playerWeaponStock(){var stock={};Object.keys(weaponAmmo).forEach(function(id){stock[id]=id===currentWeapon?{mag:ammo.mag,reserve:ammo.reserve}:weaponAmmo[id];});return stock;}
function botWeaponStock(e){var b=e.brain,stock={};if(e.pvpPrimary)stock[e.pvpPrimary]={mag:b.magazines.rifle,reserve:b.reserves.rifle};if(e.pvpSidearm)stock[e.pvpSidearm]={mag:b.magazines.sidearm,reserve:b.reserves.sidearm};return stock;}
function spawnDroppedWeapon(id,stock,rig,owner,thrown){
  if(!FishWeapons.firearm(id)||!rig)return null;
  var object=FishPvpArt.weapon(id);object.name='Dropped/'+id;
  if(object.flash)object.remove(object.flash);var bounds=new THREE.Box3().setFromObject(object);
  var held=rig.weapon||rig.bones.Socket_Weapon;held.updateWorldMatrix(true,true);
  object.position.copy(held.getWorldPosition(new THREE.Vector3()));object.quaternion.copy(held.getWorldQuaternion(new THREE.Quaternion()));object.scale.copy(held.getWorldScale(new THREE.Vector3()));
  var isPlayer=owner===player,yaw=isPlayer?player.yaw+Math.PI:owner.brain.yaw,forward=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  var origin=isPlayer?player.pos.clone().add(new THREE.Vector3(0,1.1,0)):owner.mesh.position.clone();
  var localCenter=bounds.getCenter(new THREE.Vector3()).multiply(object.scale).applyQuaternion(object.quaternion),center=object.position.clone().add(localCenter);
  if(thrown)center.addScaledVector(forward,.25);var delta=center.clone().sub(origin),hit=FishGrenadePhysics.sweep(origin,delta,obstacles,.25);
  if(hit)center.copy(origin).addScaledVector(delta,Math.max(0,hit.t-.02));object.position.copy(center).sub(localCenter);
  var velocity=isPlayer?player.motion.clone():new THREE.Vector3((owner.charDX||0)*20,owner.brain.motion.velY||0,(owner.charDZ||0)*20);
  velocity.clampLength(0,10);velocity.addScaledVector(forward,thrown?3.6:.7);velocity.y+=(thrown?2:.3);
  scene.add(object);return ensureRagdolls().addWeapon(object,{id:id,mag:Math.max(0,stock.mag||0),reserve:Math.max(0,stock.reserve||0),bounds:bounds,velocity:velocity});
}
function dropPlayerWeapon(death){
  if(gameMode!=='pvp'||!FishWeapons.firearm(currentWeapon)||!ownsWeapon(currentWeapon))return false;
  if(!death&&(state!=='playing'||!pvpCanAct()||weaponSwitch||grenadeAction))return false;
  var id=currentWeapon,record=spawnDroppedWeapon(id,{mag:ammo.mag,reserve:ammo.reserve},localCharacter,player,!death);if(!record)return false;
  if(id==='sniper'){cancelSniperCycle();closeScope();}
  weaponSlots[FishWeapons.firearm(id).slot]=null;weaponAmmo[id]={mag:0,reserve:0};ammo.mag=ammo.reserve=0;ammo.reloading=false;ammo.reloadTimer=0;
  if(dom.reloadWrap)dom.reloadWrap.style.display='none';
  // The death camera must first capture whether fire was already being held.
  if(!death){fireHeld=touchFiring=false;raiseEquippedWeapon(fallbackWeapon());showNotice('已丢弃 '+WEAPONS[id].name);}updateAmmoHUD();return record;
}
function dropBotWeapon(e,id){
  if(!FishWeapons.firearm(id))return null;var slot=FishWeapons.firearm(id).slot,stock=botWeaponStock(e)[id];if(!stock)return null;
  var record=spawnDroppedWeapon(id,stock,e.character,e,false),key=slot==='primary'?'rifle':'sidearm';
  if(slot==='primary')e.pvpPrimary=null;else e.pvpSidearm=null;e.brain.magazines[key]=e.brain.reserves[key]=0;
  if(e.brain.weapon===id)e.brain.weapon=e.pvpPrimary||e.pvpSidearm||'knife';return record;
}
function aimedDroppedWeapon(){
  if(gameMode!=='pvp'||!pvpCanAct()||state!=='playing')return null;
  var origin=camera.getWorldPosition(new THREE.Vector3()),direction=camera.getWorldDirection(new THREE.Vector3()),ray=new THREE.Ray(origin,direction),point=new THREE.Vector3(),best=null,nearest=3;
  droppedWeapons().forEach(function(rec){if(rec.object.position.distanceToSquared(origin)>20)return;var bounds=new THREE.Box3().setFromObject(rec.object).expandByScalar(.12);if(!ray.intersectBox(bounds,point))return;var d=point.distanceTo(origin);
    if(d<nearest&&FishHitboxes.wallDistance(origin,direction,obstacles,d+.05)>=d-.04){nearest=d;best=rec;}
  });return best;
}
function pickupDecision(rec,ai){return FishWeapons.decide(ai?{primary:ai.pvpPrimary,secondary:ai.pvpSidearm}:weaponSlots,ai?botWeaponStock(ai):playerWeaponStock(),rec,function(id){return reserveMaxNow(id,ai);},ai?{ai:true,favorite:ai.favoriteWeapon,sniperRole:ai.spawnPrimary==='sniper'}:{});}
function clearWeaponPickup(){
  weaponPickupTarget=null;var hint=document.getElementById('weapon-pickup');if(!hint)return;
  hint.hidden=true;hint.classList.add('hidden');if(hint.textContent)hint.textContent='';
}
function updateWeaponPickup(){
  var hint=document.getElementById('weapon-pickup');if(!hint)return;
  var rec=weaponSwitch||grenadeAction?null:aimedDroppedWeapon(),choice=rec?pickupDecision(rec):null;
  if(!choice||choice.action==='none'){clearWeaponPickup();return;}
  weaponPickupTarget=rec;
  var text=WEAPONS[rec.id].name+' · '+FishWeapons.ammoName(rec.id)+' · 弹匣 '+rec.mag+' / 备弹 '+rec.reserve+' — '+(choice.action==='pickup'?'F 拾取':'F 补充 '+choice.amount+' 发');
  if(hint.textContent!==text)hint.textContent=text;
  hint.hidden=false;hint.classList.remove('hidden');
}
function pickupWeapon(){
  if(gameMode!=='pvp'||state!=='playing'||!pvpCanAct()||weaponSwitch||grenadeAction)return false;
  syncCamera();var rec=aimedDroppedWeapon();if(!rec)return false;var choice=pickupDecision(rec);
  if(choice.action==='none'){showNotice(choice.reason);return false;}
  if(choice.action==='ammo'){
    if(choice.id===currentWeapon)ammo.reserve+=choice.amount;else weaponAmmo[choice.id].reserve+=choice.amount;
    showNotice(FishWeapons.ammoName(rec.id)+' +'+choice.amount+' 发');
  }else{
    weaponSlots[choice.slot]=rec.id;weaponAmmo[rec.id]={mag:rec.mag,reserve:rec.reserve};raiseEquippedWeapon(rec.id);showNotice('拾取 '+WEAPONS[rec.id].name);
  }
  ragdollSystem.removeWeapon(rec);weaponPickupTarget=null;Sfx.pickupAmmo();ammoHudKey='';updateAmmoHUD();updateWeaponPickup();return true;
}
function botTakeWeapon(e,rec,choice){
  if(!ragdollSystem||!ragdollSystem.weapons.has(rec)||!choice||choice.action==='none')return false;
  if(choice.action==='ammo'){
    var key=choice.id===e.pvpPrimary?'rifle':'sidearm';e.brain.reserves[key]+=choice.amount;
    if(e.brain.weapon==='knife')e.brain.weapon=choice.id;
  }else{
    if(choice.action==='swap'){e.character.equip(choice.old);dropBotWeapon(e,choice.old);}
    var slot=FishWeapons.firearm(rec.id).slot,key=slot==='primary'?'rifle':'sidearm';
    if(slot==='primary')e.pvpPrimary=rec.id;else e.pvpSidearm=rec.id;
    e.brain.magazines[key]=rec.mag;e.brain.reserves[key]=rec.reserve;e.brain.weapon=rec.id;e.character.equip(rec.id);
  }
  ragdollSystem.removeWeapon(rec);e.brain.reload=0;e.brain.shotWait=.45;e.lootWait=.45;e.lootTarget=null;e.lootCheckAt=PVP.clock+1.3;
  pvpTactics.stats.pickups=(pvpTactics.stats.pickups||0)+1;return true;
}
function pvpScavenge(actor,seen,actors,dt){
  var e=actor.source,b=e.brain;if(!e||!e.alive||PVP.roundState!=='live'||e.grenadeAction||e.character.attack||b.jump)return false;
  if(e.lootWait>0){e.lootWait=Math.max(0,e.lootWait-dt);b.state='pickup';return true;}
  // Fire/cover takes priority. A remembered nearby threat also prevents a loot detour.
  if(seen||(b.memory&&pvpTactics.clock-b.memory.time<2&&Math.hypot(b.memory.position.x-actor.position.x,b.memory.position.z-actor.position.z)<14)){e.lootTarget=null;return false;}
  var rec=e.lootTarget;
  if(rec&&(!ragdollSystem.weapons.has(rec)||pickupDecision(rec,e).action==='none'||PVP.clock>e.lootUntil)){rec=e.lootTarget=null;}
  if(!rec&&PVP.clock>=(e.lootCheckAt||0)&&PVP.clock>=weaponLootClock){
    e.lootCheckAt=PVP.clock+.7+(e.pvpSlot%4)*.09;weaponLootClock=PVP.clock+.04;var best=-Infinity;
    droppedWeapons().forEach(function(item){
      if(!item.settled||(item.claim&&item.claim.until>PVP.clock&&item.claim.owner!==e.pvpId))return;
      var p=item.object.getWorldPosition(new THREE.Vector3()),dx=p.x-actor.position.x,dz=p.z-actor.position.z,d=Math.hypot(dx,dz);if(d>14||Math.abs(p.y-(actor.position.y-actor.baseY))>2.1)return;
      if(d>1&&(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw))/d<Math.cos(55*Math.PI/180))return;
      var center=new THREE.Box3().setFromObject(item.object).getCenter(new THREE.Vector3());if(pvpTactics.occluded(pvpTactics.actorEye(actor),center))return;
      var choice=pickupDecision(item,e);if(choice.action==='none'||choice.action==='ammo'&&choice.score<.45)return;
      var score=choice.score-d*.045;if(score>best){best=score;rec=item;}
    });
    if(rec){e.lootTarget=rec;e.lootUntil=PVP.clock+7;rec.claim={owner:e.pvpId,until:e.lootUntil};b.path=[];b.goal=null;b.repath=0;}
  }
  if(!rec)return false;
  var center=new THREE.Box3().setFromObject(rec.object).getCenter(new THREE.Vector3()),distance=Math.hypot(center.x-actor.position.x,center.z-actor.position.z);
  if(distance<2&&Math.abs(center.y-actor.position.y)<2&&!pvpTactics.occluded(pvpTactics.actorEye(actor),center)){botTakeWeapon(e,rec,pickupDecision(rec,e));b.state='pickup';return true;}
  var goal=pvpTactics.floorGoal({x:center.x,y:center.y,z:center.z});
  if(!pvpTactics.nav.clear(goal.x,goal.z,pvpTactics.nav.layered?goal.y:undefined)){
    var choices=[];for(var i=0;i<8;i++){var a=i*Math.PI/4,q=pvpTactics.floorGoal({x:center.x+Math.cos(a)*1.5,y:center.y,z:center.z+Math.sin(a)*1.5});if(pvpTactics.nav.clear(q.x,q.z,pvpTactics.nav.layered?q.y:undefined))choices.push(q);}
    choices.sort(function(a,b){return Math.hypot(a.x-actor.position.x,a.z-actor.position.z)-Math.hypot(b.x-actor.position.x,b.z-actor.position.z);});if(!choices.length){e.lootTarget=null;return false;}goal=choices[0];
  }
  b.reload=0;b.state='scavenge';pvpTactics.move(actor,goal,pvpTactics.level.speed,dt,actors,true);return true;
}

// ---------------------------------------------------------------- 手榴弹
function makeGrenadeMesh() {
  return FishCombat.grenade();
}

function updateNadeHUD() {
  if (dom.nadeCount) dom.nadeCount.textContent = String(nadeCount);
  ammoHudKey='';updateAmmoHUD();
}

function clearGrenadeAction() {
  grenadeAction=null;
  [localCharacter,viewCharacter].forEach(function(rig){if(rig&&rig.weapon)rig.weapon.visible=currentWeapon!=='grenade'||nadeCount>0;});
}
function beginGrenade() {
  if(currentWeapon!=='grenade'||!pvpCanAct()||state!=='playing'||player.hp<=0||weaponSwitch||grenadeAction||!viewCharacter)return false;
  if(nadeCount<=0){showNotice('手雷不足');return false;}
  cancelPlayerMelee();nadeCount--;updateNadeHUD();if(gameMode==='pvp')PVP.protection=0;
  ammo.reloading=false;ammo.reloadTimer=0;gun.flashT=0;gun.flashMesh.visible=false;gun.light.intensity=0;
  grenadeAction={phase:'cook',fuse:FishGrenadePhysics.fuse,t:0,animTime:FishCharacters.grenade.pin_pull_seconds,armed:true,released:false,releasePending:false};
  syncLocalCharacter(0);Sfx.reloadStart();return true;
}
function launchGrenade(fuse,drop) {
  camera.getWorldDirection(_rayDir);
  var origin=new THREE.Vector3(player.pos.x,player.pos.y+eyeHeightNow()-.1,player.pos.z);
  var hand=localCharacter&&localCharacter.bones.Socket_Throwable;
  var offset=hand?hand.getWorldPosition(new THREE.Vector3()).sub(origin):_rayDir.clone().multiplyScalar(.55);
  if(offset.length()>1.8)offset.setLength(1.8);
  var hit=FishGrenadePhysics.sweep(origin,offset,obstacles);
  origin.addScaledVector(offset,hit?Math.max(0,hit.t-.015):1);
  var motion={x:player.motion.x,y:player.velY,z:player.motion.z};
  var velocity=drop?motion:FishGrenadePhysics.launchVelocity(_rayDir,motion);
  var gr={owner:'player',team:gameMode==='pvp'?PVP.myTeam:null,mesh:makeGrenadeMesh(),pos:origin,vel:new THREE.Vector3(velocity.x,velocity.y,velocity.z),fuse:Math.max(0,fuse),age:0,bounces:0,bornAt:time};
  gr.mesh.position.copy(origin);scene.add(gr.mesh);grenades.push(gr);return gr;
}
function releaseGrenade() {
  var a=grenadeAction;if(!a||a.released)return false;
  a.releasePending=true;if(state!=='playing'||!pvpCanAct())return false;
  // The input releases the projectile now; the remaining animation is follow-through.
  a.animTime=FishCharacters.grenade.release_seconds;syncCamera();syncLocalCharacter(0);
  launchGrenade(a.fuse,false);a.released=true;a.releasePending=false;a.phase='recover';syncLocalCharacter(0);
  gun.recoil=.09;Sfx.throwNade();playGrenadeVoice();return true;
}
function throwGrenade() {if(beginGrenade())return releaseGrenade();return false;}
function dropHeldGrenade() {
  if(grenadeAction&&grenadeAction.armed&&!grenadeAction.released)launchGrenade(grenadeAction.fuse,true);
  clearGrenadeAction();
}
function updateGrenadeAction(dt) {
  var a=grenadeAction;if(!a)return;
  if(!pvpCanAct()||player.hp<=0){dropHeldGrenade();return;}
  if(a.releasePending&&!a.released)releaseGrenade();a.t+=dt;
  if(!a.released){
    a.fuse=Math.max(0,a.fuse-dt);
    if(a.fuse<=0){syncLocalCharacter(0);var live=launchGrenade(0,true);grenades.pop();clearGrenadeAction();explodeGrenade(live);if(player.hp>0)raiseEquippedWeapon(ownsWeapon(grenadeReturnWeapon)?grenadeReturnWeapon:fallbackWeapon());}
  }else{
    a.animTime=Math.min(FishCharacters.grenade.ready_seconds,a.animTime+dt);
    if(a.animTime>=FishCharacters.grenade.ready_seconds){clearGrenadeAction();if(nadeCount===0)raiseEquippedWeapon(ownsWeapon(grenadeReturnWeapon)?grenadeReturnWeapon:fallbackWeapon());}
  }
}
function updateGrenades(dt) {
  for(var i=grenades.length-1;i>=0;i--){
    var gr=grenades[i],result=FishGrenadePhysics.step(gr,gr.bornAt===time?0:dt,obstacles);
    gr.mesh.position.copy(gr.pos);
    if(result.expired){grenades.splice(i,1);explodeGrenade(gr);continue;}
    if(!gr.sleeping){var spin=Math.min(1,gr.vel.length()/6);gr.mesh.rotation.y+=dt*7*spin;gr.mesh.rotation.x+=dt*4.6*spin;}
    if(result.bounces&&gr.pos.distanceToSquared(player.pos)<35*35)Sfx.nadeBounce(result.impact);
    if(result.bounces&&result.impact>1.7)printBurst('impact',gr.pos,0xffc885);
  }
}

function explodeGrenade(gr) {
  var center = gr.mesh.position.clone();
  FishArt.disposeTree(gr.mesh);
  var visualRadius=nadeDamageNow().radius,blastRadius=gameMode==='pvp'?FishGrenadePhysics.blastRadius:visualRadius;
  var deck=0;
  if(gameMode==='pvp'&&pvpTactics&&pvpTactics.nav.levels){
    pvpTactics.nav.levels(center.x,center.z).forEach(function(h){if(h<=center.y+.1)deck=Math.max(deck,h);});
  }
  if(combatFx&&save.settings.particles)combatFx.explosion(center,visualRadius,0xffc17a,deck);
  spawnBurst(center, 0xffa040, 26, 5.5*FishGrenadePhysics.blastScale);
  spawnBurst(center, 0xffe0a0, 10, 3*FishGrenadePhysics.blastScale);
  spawnBurst(new THREE.Vector3(center.x, deck+.15, center.z), 0xa08a6a, 12, 2.5*FishGrenadePhysics.blastScale);
  playSfx('grenade', 0.72);   // 真实手雷爆炸声
  // 手雷数值（高爆手雷技能会提升伤害与半径）
  if(gameMode==='pvp'){
    if(PVP.roundState!=='live')return;
    var owner=gr.owner||'player',team=gr.team||PVP.myTeam,killer=owner==='player'?true:owner;
    pvpTactics.noise(team,center,38);
    enemies.forEach(function(e){var d=e.mesh.position.distanceTo(center);if(e.isBot&&e.alive&&(e.team!==team||e===owner)&&d<blastRadius&&!pvpTactics.occluded(center,e.mesh.position))pvpDamageBot(e,90*(1-d/blastRadius),e===owner?null:killer,{damageType:'blast'});});
    var pc=player.pos.clone();pc.y+=1;var pd=pc.distanceTo(center);if((owner==='player'||team!==PVP.myTeam)&&pd<blastRadius&&!pvpTactics.occluded(center,pc))damagePlayer(90*(1-pd/blastRadius),{name:owner==='player'?'自己':owner.pvpName,atk:'手雷',damageType:'blast',bot:owner==='player'?null:owner});return;
  }
  var nade = nadeDamageNow();
  var nadeRadius = nade.radius;
  // 鱼：爆炸范围内按小怪血量扣伤
  var nadeDmg = Math.round(rand(nade.min, nade.max));
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (!e.alive) continue;
    if (e.mesh.position.distanceTo(center) <= nadeRadius) {
      e.hp -= nadeDmg;
      if (e.hp <= 0) killFish(e, e.mesh.position.clone());
    }
  }
  // Boss：同样按当前手雷数值扣血
  if (boss && boss.mesh.position.distanceTo(center) <= nadeRadius) {
    boss.hp -= Math.round(rand(nade.min, nade.max));
    boss.hurt = 0.2;
    updateBossBar();
    if (boss.hp <= 0) defeatBoss();
  }
  // 玩家：与敌人使用同一个升级后的爆炸半径。
  var pdx = center.x - player.pos.x;
  var pdy = center.y - (player.pos.y + 1.0);
  var pdz = center.z - player.pos.z;
  if (pdx * pdx + pdy * pdy + pdz * pdz <= nadeRadius * nadeRadius) {
    damagePlayer(Math.round(rand(nade.min, nade.max)), { name: '自己', atk: '手雷爆炸' });
  }
}

// ---------------------------------------------------------------- 射击
var _rayOrigin = new THREE.Vector3();
var _rayDir = new THREE.Vector3();
var _tmpVec = new THREE.Vector3(), _tmpVec2 = new THREE.Vector3();   // 近战判定用临时向量
var _raycaster = new THREE.Raycaster();
var _hitPoint = new THREE.Vector3();
var _tmpV = new THREE.Vector3();

function raySphere(o, d, c, r) {
  var ocx = o.x - c.x, ocy = o.y - c.y, ocz = o.z - c.z;
  var b = 2 * (ocx * d.x + ocy * d.y + ocz * d.z);
  var a = d.x * d.x + d.y * d.y + d.z * d.z;
  var cc = ocx * ocx + ocy * ocy + ocz * ocz - r * r;
  var disc = b * b - 4 * a * cc;
  if (disc < 0) return -1;
  var sq = Math.sqrt(disc);
  var t1 = (-b - sq) / (2 * a);
  var t2 = (-b + sq) / (2 * a);
  return t1 > 0 ? t1 : (t2 > 0 ? t2 : -1);
}

// ---------------------------------------------------------------- 近战武器（实际刀刃接触）
function knifeAttack(heavy) {
  if(!pvpCanAct()||state!=='playing'||knifeCd>0||weaponSwitch||grenadeAction||!viewCharacter||viewCharacter.attack)return false;
  if(currentWeapon!=='knife')return false;
  var action=viewCharacter.startAttack(heavy);if(!action)return false;
  localCharacter.startAttack(heavy);knifeCd=action.duration;
  if(gameMode==='pvp')PVP.protection=0;
  camFx.fire=heavy?.65:.3;camFx.fireT=0;return true;
}

function shootOnce() {
  if(gameMode==='story')return;
  if(!pvpCanAct())return;
  if (state !== 'playing' || shootCd > 0 || weaponSwitch || grenadeAction || sniperCycle) return;
  if (weaponDef().utility) { beginGrenade(); return; }
  if (weaponDef().melee) { knifeAttack(false); return; }   // 近战武器：左键轻击
  if (ammo.reloading) return;               // 换弹期间不能射击
  if (ammo.mag <= 0) { requestReload(); return; }          // 弹夹打空：自动换弹（或提示弹药耗尽）
  var wdef = weaponDef();
  shootCd = wdef.shootInterval + (wdef.auto?Math.min(0,shootCd):0);
  ammo.mag -= 1;
  if(gameMode==='pvp'){PVP.protection=0;pvpTactics.noise(PVP.myTeam,player.pos,30);}
  // 真实枪声：每发子弹播放一次（连发与点射都一样）
  playSfx(wdef.key==='1'?'rifleShot':'pistolShot',currentWeapon==='sniper'?.8:wdef.key==='1'?.5:.6);
  updateAmmoHUD();
  gun.recoil = wdef.recoil;
  if(viewCharacter){viewCharacter.fire();localCharacter.fire();}
  camFx.fire = 1; camFx.fireT = 0;     // 相机后坐：每发一次短促抖动（幅度约为走路的 1.5 倍）
  gun.flashT = 0.055;
  gun.light.intensity = 6;
  gun.flashMesh.visible = true;
  gun.flashMesh.material.opacity = .95;
  gun.flashMesh.rotation.z=rand(0,Math.PI*2);
  gun.flashMesh.scale.setScalar(wdef.key==='1'?1.15:.8);

  camera.getWorldPosition(_rayOrigin);
  camera.getWorldDirection(_rayDir);
  // 散布：首发精准，连射逐渐扩散（FPS 标准 bloom）；蹲下显著收敛
  var sp = spreadNow() * (1 - 0.55 * crouchT);
  if (sp > 0) {
    _rayDir.x += rand(-1, 1) * sp;
    _rayDir.y += rand(-1, 1) * sp;
    _rayDir.z += rand(-1, 1) * sp * 0.5;
    _rayDir.normalize();
  }
  // Resolve this shot with its pre-shot ADS accuracy before lowering the scope.
  if(currentWeapon==='sniper')beginSniperCycle();
  // 后坐力：抬枪 + 固定水平序列（可练的弹道，而不是纯随机）
  if (gameMode === 'pvp') {
    player.pitch = Math.min(1.35, player.pitch + RECOIL_PITCH * (1 + spreadBloom * 0.8) * (1 - 0.3 * crouchT));
    player.yaw += RECOIL_PATTERN[recoilSeq % RECOIL_PATTERN.length] * RECOIL_YAW * (1 - 0.35 * crouchT);
    recoilSeq++;
    spreadBloom = Math.min(1, spreadBloom + BLOOM_PER_SHOT);
  }
  _raycaster.set(_rayOrigin, _rayDir);
  _raycaster.far = CFG.shootRange;
  var hits = _raycaster.intersectObjects(wallMeshes, false);
  var wallDist = hits.length ? hits[0].distance : Infinity;

  // 普通角色按最近的骨骼胶囊受击；保留图片的 Boss 使用原有体积。
  var best = null, bestT = Infinity, hitBoss = false, bestPart=null;
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (!e.alive) continue;
    if (e.isBot && (e.team === PVP.myTeam || e.protection > 0)) continue;    // 歼灭战：不打自家队友
    var partHit=characterRay(e,_rayOrigin,_rayDir,Math.min(wallDist,CFG.shootRange));
    if(partHit&&partHit.distance<bestT){bestT=partHit.distance;best=e;bestPart=partHit;hitBoss=false;}
  }
  if (boss) {
    var bossHit=characterRay(boss,_rayOrigin,_rayDir,Math.min(wallDist,CFG.shootRange));
    if(bossHit&&bossHit.distance<bestT){bestT=bossHit.distance;best=null;hitBoss=true;bestPart=bossHit;}
  }
  // 炮弹可被射击（累计 3 发击中触发空爆）
  var hitShell = null;
  for (var sh = 0; sh < bossShots.length; sh++) {
    var st = raySphere(_rayOrigin, _rayDir, bossShots[sh].mesh.position, 0.35);
    if (st > 0 && st < wallDist && st < bestT) { bestT = st; best = null; hitBoss = false; hitShell = bossShots[sh]; }
  }

  if(combatFx && save.settings.particles){
    var visualT=Math.min(bestT,wallDist,CFG.shootRange);
    _hitPoint.copy(_rayOrigin).addScaledVector(_rayDir,visualT);
    var muzzlePos=gun.muzzleTip.getWorldPosition(new THREE.Vector3());
    combatFx.tracer(muzzlePos,_hitPoint,currentWeapon==='lmg'||currentWeapon==='rifle'?0xffe4af:0xc3f7f0,.012);
    if(visualT<CFG.shootRange)combatFx.impact(_hitPoint,hitBoss||best?0xb5eeff:0xffdb9e);
  }
  if (hitShell) {
    _hitPoint.copy(_rayOrigin).addScaledVector(_rayDir, bestT);
    hitShell.hits = (hitShell.hits || 0) + 1;
    spawnBurst(_hitPoint, 0xffc84d, 5, 2.2);
    Sfx.shellPing();
    flashCrosshair();
    if (hitShell.hits >= CFG.bossShellDestroyHits) {
      explodeShell(hitShell, bossShots.indexOf(hitShell), true);
      showNotice('炮弹已击毁！');
    }
  } else if (hitBoss) {
    _hitPoint.copy(_rayOrigin).addScaledVector(_rayDir, bestT);
    var rollB = rollGunDamage();       // 子弹伤害：技能升级 × 连杀评级 ×（暴击判定）
    var bossDamage=rollB.damage*(bestPart?bestPart.multiplier:1);
    boss.hp-=bossDamage;
    if(bestPart)recordPartHit(bestPart,bossDamage,'boss');
    if (rollB.isCrit) {
      spawnBurst(_hitPoint, 0xffe066, 14, 4.5);   // 暴击金色火花
      showCritFeed(bossDamage);
      debugLog('暴击！对 Boss 造成 ' + bossDamage.toFixed(1) + ' 点伤害', 'dbg-hit');
    }
    debugLog('你对 '+boss.variant.name+' 造成了 ' + bossDamage.toFixed(1) + ' 点伤害（剩余 ' + Math.max(0, boss.hp).toFixed(1) + '）', 'dbg-hit');
    boss.hurt = 0.15;
    spawnBurst(_hitPoint, 0xffd54a, 10, 3.5);
    Sfx.bossHit();
    flashCrosshair();
    updateBossBar();
    if (boss.hp <= 0) defeatBoss();
  } else if (best) {
    _hitPoint.copy(_rayOrigin).addScaledVector(_rayDir, bestT);
    // 护盾鱼：护盾未破时吸收子弹（每发 -1 耐久），破盾后才真正受伤
    if (best.kind === 'shield' && best.shieldHp > 0) {
      best.shieldHp -= 1;
      spawnBurst(_hitPoint, 0x9fe4ff, 14, 4.0);       // 格挡火花
      Sfx.hitFish();
      flashCrosshair();
      if (best.shieldHp <= 0) {
        if (best.shieldMesh) best.shieldMesh.visible = false;
        printBurst('shield',best.mesh.position,0x89dfff);
        spawnBurst(best.mesh.position, 0xb0eaff, 26, 5.5);   // 破盾碎裂
        showNotice('护盾已击破！');
      }
      debugLog('护盾抵挡了子弹（剩余耐久 ' + Math.max(0, best.shieldHp) + '）', 'dbg-hit');
      updateHUD();
      return;
    }
    var rollF = rollGunDamage();                    // 小怪扣血（含暴击判定）
    if (gameMode === 'pvp' && best.isBot) {
      // 歼灭战：用 CS 口径的伤害（基础 × 距离衰减 × 爆头倍率），不吃无尽模式的升级与暴击
      var pvpHit = pvpHitDamage(best, bestT, bestPart);
      rollF = { damage: pvpHit.damage, isCrit: pvpHit.isHead };
      if (pvpHit.isHead && !(best.helmet&&best.helmet.charges>0)) {
        spawnBurst(_hitPoint, 0xff8a4a, 16, 4.6);
        showCritFeed(Math.round(pvpHit.damage));
      }
    }
    if(!best.isBot)rollF.damage*=bestPart.multiplier;recordPartHit(bestPart,rollF.damage,enemyName(best));
    if(best.isBot){pvpDamageBot(best,rollF.damage,true,{damageType:'bullet',hit:bestPart,direction:_rayDir,attacker:true});if(best.alive)showHitmarker(false);Sfx.hitFish();return;}
    rollF.damage=helmetDamage(best,rollF.damage,{damageType:'bullet',hit:bestPart,direction:_rayDir,attacker:true});recordPartHit(bestPart,rollF.damage,enemyName(best));
    if(rollF.damage<=0){Sfx.hitFish();flashCrosshair();return;}
    best.hp = (best.hp || 1) - rollF.damage;
    if (rollF.isCrit) {
      spawnBurst(_hitPoint, 0xffe066, 12, 4.0);     // 暴击金色火花
      flashCrosshair();
      showCritFeed(rollF.damage);
      debugLog('暴击！造成 ' + rollF.damage.toFixed(1) + ' 点伤害', 'dbg-hit');
    }
    debugLog('你对 ' + enemyName(best) + ' 造成了 ' + gunDamageNow().toFixed(1) + ' 点伤害' + (best.hp > 0 ? '（剩余 ' + best.hp.toFixed(1) + ' 血）' : '（击败！）'), 'dbg-hit');
    Sfx.hitFish();
    spawnBurst(_hitPoint, 0x9fd8ff, best.hp > 0 ? 6 : 12, best.hp > 0 ? 2.2 : 3.5);
    flashCrosshair();
    if (gameMode === 'pvp' && best.hp > 0) showHitmarker(false);   // 普通命中：白色小叉
    if (best.hp <= 0) killFish(best, _hitPoint);

    // 穿甲弹：沿射线继续伤害主目标之后的敌人（每级 +1 个）
    if (upgrades.pierce > 0) {
      var pierceLeft = upgrades.pierce;
      var pierceKills = 0;                 // 本次射击的穿透击杀数（「一石三鸟」成就）
      var fromT = bestT + 0.25;
      while (pierceLeft > 0) {
        var nextE = null, nextT = Infinity, nextPart=null;
        for (var pi = 0; pi < enemies.length; pi++) {
          var pe = enemies[pi];
          if (!pe.alive || pe === best) continue;
          var ph=characterRay(pe,_rayOrigin,_rayDir,Math.min(wallDist,CFG.shootRange));
          if(ph&&ph.distance>fromT&&ph.distance<nextT){nextT=ph.distance;nextE=pe;nextPart=ph;}
        }
        if (!nextE) break;
        var piercePoint = _rayOrigin.clone().addScaledVector(_rayDir, nextT);
        var rollP = rollGunDamage();rollP.damage*=nextPart.multiplier;
        rollP.damage=helmetDamage(nextE,rollP.damage,{damageType:'bullet',hit:nextPart,direction:_rayDir,attacker:true});
        nextE.hp = (nextE.hp || 1) - rollP.damage;
        spawnBurst(piercePoint, 0xb0e8ff, 8, 3.0);       // 穿透命中特效
        debugLog('穿甲弹命中 ' + enemyName(nextE) + '，造成 ' + rollP.damage.toFixed(1) + ' 点伤害', 'dbg-hit');
        if (nextE.hp <= 0) { killFish(nextE, piercePoint); pierceKills += 1; }
        pierceLeft -= 1;
        fromT = nextT + 0.25;
      }
      if (pierceKills >= 3) unlockAchievement('pierce3');   // 成就：一石三鸟
    }
  } else if (hits.length) {
    _hitPoint.copy(_rayOrigin).addScaledVector(_rayDir, hits[0].distance);
    spawnBurst(_hitPoint, 0xcfc4ae, 7, 2.6);
    flashCrosshair();
  }
}

// ---------------------------------------------------------------- 伤害 / 结算
// src = { name: 怪物名, atk: 攻击方式 }（Debug 日志用，可缺省）
// 两种对战共用七局四胜、部署与复活。只有歼灭战消耗复活额度。
var gameMode = 'endless';                  // 'endless' | 'pvp'
var PVP = {
  active:false,over:false,resultWin:null,roundNum:1,myRounds:0,botRounds:0,maxRounds:7,winRounds:4,
  roundState:'idle',prepareT:0,overT:0,myTeam:'blue',teamSkins:FishEquipment.normalize().skins,mySkin:FishEquipment.validSkin(null,'blue'),myHelmet:null,myChest:null,myGoggles:null,myPrimary:'rifle',helmetPlan:null,myWeapon:'pistol',teamSize:8,
  myKills:0,myDeaths:0,tickets:{red:24,blue:24},ticketLimit:24,respawnT:0,protection:0,
  difficulty:'normal',clock:0,hudT:0,roundTime:0,ticketMultiplier:3,lastGunSound:-1
};
var PVP_SKIN_LIST=FishEquipment.characters.filter(function(c){return c.available;});
var PVP_SIDEARM_LIST=[{id:'pistol',name:'手枪',desc:'35 伤害 / 12 发 / 稳定点射'},{id:'fishpistol',name:'鱼人手枪',desc:'38 伤害 / 13 发 / 快速点射'}];
var PVP_TEAM_OPTIONS=[6,8,12,16];
var PVP_BOT_HP=100,PVP_PREPARE=3,PVP_VIEW_RANGE=48,PVP_RESPAWN=4;
var pvpTactics=null,pvpActors=[],pvpBaseArt=null;
var conquest=null,flagView=null,quickRules='elimination';
var PVP_TEAM_NAMES=['蓝莓','小鲸','阿肥','海盐','浪花','小鱼干','珊瑚','泡泡','星砂','海螺','银鳍','浅滩','水母','潮汐','海风','灯塔'];
var PVP_ENEMY_NAMES=['赤潮','暗流','深海','漩涡','礁石','寒潮','逆浪','沉船','潜流','白鲨','冰洋','浪涌','海啸','黑帆','鲸落','远洋'];
function pvpSkinTex(id){return id==='melee'?enemyTexture('shield',false):id==='ranged'?enemyTexture('normal',true):fishTex;}
var hitmarkerTimer=null;
function showHitmarker(kill){var el=document.getElementById('hitmarker');if(!el)return;el.classList.remove('show','kill');void el.offsetWidth;el.classList.add('show');if(kill)el.classList.add('kill');clearTimeout(hitmarkerTimer);hitmarkerTimer=setTimeout(function(){el.classList.remove('show','kill');},kill?260:180);}
function makeTeamTag(name,team){
  var cv=document.createElement('canvas');cv.width=256;cv.height=64;var ctx=cv.getContext('2d');if(!ctx)return null;
  var tone=team==='blue'?'#80d5ff':'#ff9786';
  ctx.fillStyle='#08162bd9';ctx.fillRect(0,0,256,64);
  ctx.fillStyle=tone;ctx.fillRect(0,0,9,64);ctx.fillRect(247,0,9,64);
  ctx.font='bold 34px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.fillText(name,128,44,216);
  var tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:true,depthWrite:false,toneMapped:false}));
  sp.position.set(0,.88,0);sp.visible=false;return sp;
}
// Bound the on-screen footprint independently of FOV and distance. Nearer
// allies own overlapping rectangles, with stable slot order for equal depths.
var tagPoint=new THREE.Vector3(),tagCandidates=[];
function layoutAllyTags(cam){
  cam.updateMatrixWorld();tagCandidates.length=0;
  var pixels=innerHeight*.5*cam.projectionMatrix.elements[5],watch=deathViewTarget();
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i],tag=e.teamTag;if(!tag)continue;
    tag.visible=false;if(!e.alive||e===watch)continue;
    tagPoint.copy(e.mesh.position);tagPoint.y+=tag.position.y;tagPoint.applyMatrix4(cam.matrixWorldInverse);
    var depth=-tagPoint.z;if(depth<1.5||depth>32)continue;
    tagPoint.applyMatrix4(cam.projectionMatrix);
    if(Math.abs(tagPoint.x)>1||Math.abs(tagPoint.y)>1)continue;
    var u=tag.userData;
    u.cx=tagPoint.x*innerWidth*.5;u.cy=tagPoint.y*innerHeight*.5;u.depth=depth;
    if(Math.abs(u.cx)<66&&Math.abs(u.cy)<28)continue;
    u.width=clamp(1.7*pixels/depth,58,96);
    tagCandidates.push(tag);
  }
  tagCandidates.sort(function(a,b){return a.userData.depth-b.userData.depth;});
  for(var k=0;k<tagCandidates.length;k++){
    var t=tagCandidates[k],a=t.userData,hidden=false;
    for(var j=0;j<k;j++){
      var old=tagCandidates[j],b=old.userData;
      if(old.visible&&Math.abs(a.cx-b.cx)<(a.width+b.width)*.5+3&&Math.abs(a.cy-b.cy)<(a.width+b.width)*.125+3){hidden=true;break;}
    }
    if(hidden)continue;
    var w=a.width*a.depth/pixels;t.scale.set(w,w*.25,1);
    t.material.opacity=save.settings.markerOpacity*clamp(Math.min((a.depth-1.5)*1.25,(32-a.depth)*.2),0,1);t.visible=true;
  }
}
function pvpCanAct(){return gameMode!=='pvp'||(PVP.active&&PVP.roundState==='live'&&player.hp>0&&PVP.respawnT<=0);}
function pvpPlayerActor(){return {id:'player',team:PVP.myTeam,alive:player.hp>0&&PVP.respawnT<=0,position:player.pos,eyeY:player.pos.y+eyeHeightNow(),aimY:localCharacter?localCharacter.capsules[1].a.y:player.pos.y+.9,lowY:player.pos.y+.35,yaw:player.yaw+Math.PI,hp:player.hp};}
function pvpActor(e){var c=e.character&&e.character.capsules,head=c&&c[0],chest=c&&c[1];return {id:e.pvpId,team:e.team,alive:e.alive,position:e.mesh.position,baseY:e.baseY,eyeY:head?(head.a.y+head.b.y)*.5:e.mesh.position.y,aimY:chest?(chest.a.y+chest.b.y)*.5:e.mesh.position.y-.5,lowY:e.mesh.position.y-1,hp:e.hp,primary:e.pvpPrimary,sidearm:e.pvpSidearm,brain:e.brain,source:e,characterId:e.pvpSkin,chest:e.chest,goggles:e.goggles,recon:e.recon,attacking:!!(e.character&&e.character.attack),throwing:!!e.grenadeAction};}
function pvpBuildActors(){pvpActors=enemies.filter(function(e){return e.isBot;}).map(pvpActor);pvpActors.push(pvpPlayerActor());return pvpActors;}
function pvpSpawnPos(team,slot,owner){
  if(conquest&&PVP.roundState==='live'){
    var roster=enemies.filter(function(e){return e.isBot;}).map(pvpActor).concat(pvpPlayerActor());
    var spot=conquest.deployment(team,slot,{id:owner===player?'player':owner.pvpId,brain:owner.brain},roster,pvpTactics);
    if(spot)return spot;
  }
  // 三排固定部署位。占用是硬约束，不能被敌方视线等评分抵消。
  var flip=team==='red'?1:-1,points=[];
  var columns=[0,-1,1,-2,2,-3,3,-4,4];
  // Spawn points describe feet on the base floor. Only bot mesh origins need a height offset.
  for(var row=0;row<3;row++)for(var col=0;col<9;col++)points.push({x:columns[col]*2.7,y:0,z:((fpsMap?fpsMap.spawnZ:41.5)-row*2.1)*flip});
  var best=null,score=-Infinity;
  points.forEach(function(p,i){if(!pvpTactics.nav.clear(p.x,p.z,0))return;
    if(owner!==player&&player.hp>0&&player.pos.y<1.9&&Math.hypot(p.x-player.pos.x,p.z-player.pos.z)<1.6)return;
    if(enemies.some(function(e){return e!==owner&&e.isBot&&e.alive&&e.mesh.position.y-e.baseY<1.9&&Math.hypot(p.x-e.mesh.position.x,p.z-e.mesh.position.z)<1.6;}))return;
    var s=20-Math.abs(i-(slot%points.length))*.03;
    enemies.forEach(function(e){if(!e.isBot||!e.alive)return;var d=Math.hypot(p.x-e.mesh.position.x,p.z-e.mesh.position.z);
      if(e.team!==team){s+=Math.min(35,d)*.1;if(!pvpTactics.occluded({x:p.x,y:1.5,z:p.z},{x:e.mesh.position.x,y:1.6,z:e.mesh.position.z}))s-=25;}
    });if(s>score){score=s;best=p;}
  });
  return best?new THREE.Vector3(best.x,best.y,best.z):null;
}
function pvpResetLoadout(){
  resetDeathView();
  clearLocalCorpse();
  cancelSniperCycle();closeScope();reconActiveUntil=0;equipHeadgear(player,localCharacter,PVP.myHelmet,PVP.myGoggles,PVP.mySkin,PVP.myChest);
  cancelPlayerMelee();if(localCharacter)localCharacter.reset();if(viewCharacter)viewCharacter.reset();
  clearGrenadeAction();player.motion.set(0,0,0);
  cancelWeaponSwitch();resetKillMedal();
  ammo.reloading=false;ammo.reloadTimer=0;shootCd=0;knifeCd=0;spreadBloom=0;recoilSeq=0;lastCrossGap=-1;
  Object.keys(PVP_WEAPON_DEFS).forEach(function(id){var w=PVP_WEAPON_DEFS[id];if(!w.magSize)return;weaponAmmo[id]={mag:w.magSize,reserve:reserveMaxNow(id)};});
  currentWeapon=PVP.myPrimary;ammo.mag=weaponAmmo[currentWeapon].mag;ammo.reserve=weaponAmmo[currentWeapon].reserve;ammo.magSize=PVP_WEAPON_DEFS[currentWeapon].magSize;
  weaponSlots={primary:PVP.myPrimary,secondary:PVP.myWeapon};nadeCount=1;armorStacks=0;applyWeaponVisual();updateAmmoHUD();updateNadeHUD();updateArmorHUD();updateCrosshairBloom();
  if(dom.reloadWrap)dom.reloadWrap.style.display='none';
}
function deploymentYaw(point,team){
  var center=team==='red'?0:Math.PI,best=center,score=-Infinity;
  var eye=new THREE.Vector3(point.x,point.y+1.25,point.z),direction=new THREE.Vector3();
  [0,-.30,.30,-.64,.64,-.91,.91].forEach(function(offset){
    var yaw=center+offset;direction.set(-Math.sin(yaw),0,-Math.cos(yaw));
    var clearance=FishHitboxes.wallDistance(eye,direction,obstacles,23,.32)-Math.abs(offset)*3;
    if(clearance>score){best=yaw;score=clearance;}
  });
  return best;
}
function pvpRespawnPlayer(){
  var p=pvpSpawnPos(PVP.myTeam,0,player);if(!p){PVP.respawnT=.25;PVP.spawnBlocked=true;updatePvpScore();return false;}PVP.spawnBlocked=false;
  player.pos.set(p.x,p.y,p.z);actorFrame=actorFrame.filter(function(a){return a.owner!==player;});player.yaw=deploymentYaw(p,PVP.myTeam);player.pitch=0;player.hp=100;player.velY=0;player.onGround=true;crouchT=0;
  PVP.respawnT=0;PVP.protection=1.5;fireHeld=false;touchFiring=false;pvpResetLoadout();syncCamera();updateHUD();
  document.body.classList.remove('pvp-dead');
  updatePvpScore();
}
function pvpRespawnBot(e){
  e.alive=false;var p=pvpSpawnPos(e.team,e.pvpSlot,e);if(!p){e.respawnTimer=.25;e.spawnBlocked=true;return false;}e.spawnBlocked=false;
  e.pvpPrimary=e.spawnPrimary||'rifle';e.pvpSidearm=e.spawnSidearm||e.pvpSidearm||'pistol';e.corpseWeaponHidden=false;e.lootTarget=null;e.lootWait=0;e.lootCheckAt=PVP.clock+2;e.grenadeSight=[];e.grenadeDodge=null;e.grenadeScanAt=0;
  clearBotGrenade(e,false);e.grenadeCount=1;e.grenadeCheckAt=PVP.clock+2+e.pvpSlot*.18;
  clearEnemyRagdoll(e);
  e.mesh.position.set(p.x,p.y+e.baseY,p.z);actorFrame=actorFrame.filter(function(a){return a.owner!==e;});e.alive=true;e.hp=100;e.dyingT=0;e.respawnTimer=0;e.protection=1.5;e.hurt=0;
  e.mesh.scale.setScalar(1);e.mesh.visible=true;e.character.reset();e.charLastPos.copy(e.mesh.position);e.mesh.rotation.set(0,e.team==='red'?Math.PI:0,0);
  var kit=PVP.botLoadouts.teams[e.team][e.pvpSlot];equipHeadgear(e,e.character,kit.helmet,kit.goggles,e.pvpSkin,kit.chest);
  e.shotFlash=0;
  if(e.groundShadow)e.groundShadow.visible=true;e.brain=pvpTactics.reset(pvpActor(e),e.pvpSlot);e.aiState='advance';updateEnemyShadow(e,CFG.fishSize);
}
function pvpSpawnBot(team,slot){
  var kit=PVP.botLoadouts.teams[team][slot],skin=FishEquipment.characters.find(function(c){return c.id===kit.skin;}),pool=team===PVP.myTeam?PVP_TEAM_NAMES:PVP_ENEMY_NAMES;
  var rosterName=PVP.roster&&PVP.roster[team]&&PVP.roster[team][slot];
  var e={kind:'pvpbot',isBot:true,team:team,alive:false,pvpId:team+'-'+slot,pvpSlot:slot,pvpName:pool[slot%pool.length],pvpSkin:skin.id,
    pvpPrimary:kit.primary,pvpSidearm:kit.secondary,pvpWeapon:kit.primary,mesh:new THREE.Group(),recon:{readyAt:0,activeUntil:0,contacts:[]},
    hp:100,maxHp:100,kills:0,deaths:0,baseY:CFG.fishBaseY,phase:slot*.7,hurt:0,ranged:true,state:'pvp',respawnTimer:0,dyingT:0};
  e.spawnPrimary=e.pvpPrimary;e.spawnSidearm=e.pvpSidearm;e.favoriteWeapon=kit.primary==='lmg'||kit.primary==='sniper'||kit.preferred?kit.primary:e.pvpSidearm;
  if(typeof rosterName==='string')e.pvpName=rosterName.slice(0,24);
  e.mesh.castShadow=true;attachCharacter(e,e.pvpPrimary);FishPvpArt.equip(e);e.groundShadow=FishArt.shadow(CFG.fishSize);scene.add(e.groundShadow);scene.add(e.mesh);
  if(team===PVP.myTeam){e.teamTag=makeTeamTag(e.pvpName,team);if(e.teamTag)e.mesh.add(e.teamTag);}
  enemies.push(e);pvpRespawnBot(e);return e;
}
function pvpClearBots(){for(var i=enemies.length-1;i>=0;i--){if(enemies[i].isBot){removeEnemyVisual(enemies[i]);enemies.splice(i,1);}}pvpActors=[];}
function clearPvpMessages(){
  clearTimeout(noticeTimer);clearTimeout(dialogTimer);
  if(dom.noticePop)dom.noticePop.classList.remove('show');
  var dialogue=document.getElementById('dialog-box');
  if(dialogue)dialogue.classList.remove('show');
}
function pvpCleanup(){
  if(conquest)clearPvpMessages();
  if(window.FishArcadeFX)FishArcadeFX.clear();
  if(ragdollSystem)ragdollSystem.clearWeapons();resetDeathView();clearGrenadeAction();cancelWeaponSwitch();resetKillMedal();pvpClearBots();pvpTactics=null;
  if(flagView)flagView.dispose();
  flagView=null;conquest=null;
  tagCandidates.length=0;
  if(pvpBaseArt)FishArt.disposeTree(pvpBaseArt);pvpBaseArt=null;document.body.classList.remove('pvp-mode','pvp-dead');var r=document.getElementById('pvp-respawn');if(r)r.classList.add('hidden');}
function pvpAliveBots(team){return enemies.filter(function(e){return e.isBot&&e.alive&&(!team||e.team===team);}).length;}
function pvpSpendTicket(team){
  if(PVP.roundState!=='live'||PVP.rules==='conquest')return;
  PVP.tickets[team]=Math.max(0,PVP.tickets[team]-1);
  if(PVP.tickets[team]===0)pvpEndRound(team!==PVP.myTeam);
  updatePvpScore();
}
function teamWins(team){return team===PVP.myTeam?PVP.myRounds:PVP.botRounds;}
function seriesOver(){return PVP.myRounds>=PVP.winRounds||PVP.botRounds>=PVP.winRounds||PVP.roundNum>=PVP.maxRounds;}
function pvpDamageBot(e,dmg,killer,source){
  if(!PVP.active||PVP.roundState!=='live'||!e||!e.alive||e.protection>0)return false;
  dmg=helmetDamage(e,dmg,source);
  e.hp=Math.max(0,e.hp-dmg);if(dmg>0)e.hurt=.15;if(killer)pvpTactics.hit(pvpActor(e),killer===true?player.pos:killer.mesh.position);
  if(e.hp<=0)pvpKillBotEntity(e,killer);return true;
}
function pvpKillBotEntity(e,killer){
  if(!e.alive||PVP.roundState!=='live')return;
  e.corpseWeaponHidden=!!e.grenadeAction||!!FishWeapons.firearm(e.brain.weapon);
  if(!e.grenadeAction)dropBotWeapon(e,e.brain.weapon);
  e.alive=false;e.hp=0;e.dyingT=0;e.respawnTimer=PVP_RESPAWN;e.deaths++;e.groundShadow.visible=false;clearBotGrenade(e,true);startEnemyRagdoll(e,killer);
  if(e.recon){e.recon.activeUntil=0;e.recon.contacts=[];}if(e.brain)e.brain.scoped=false;
  pvpActors.forEach(function(a){if(a.id===e.pvpId)a.alive=false;});
  if(killer===true){PVP.myKills++;showHitmarker(true);awardKillMedal(false);pushKillFeed('你',e.pvpName);}else if(killer){killer.kills++;pushKillFeed(killer.pvpName,e.pvpName);}
  pvpSpendTicket(e.team);refreshScoreboard();
}
function updatePvpScore(){
  var el=document.getElementById('pvp-score');if(!el||!el.querySelector)return;
  var seconds=Math.floor(PVP.roundTime+1e-8);
  var phase=PVP.roundState==='prepare'?'部署 '+Math.ceil(PVP.prepareT)+'s':PVP.roundState==='over'?'回合结束':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  function set(cls,v){var n=el.querySelector(cls);if(n)n.textContent=v;}
  var points=conquest?conquest.score:PVP.tickets,limit=conquest?conquest.target:PVP.ticketLimit;
  set('.ps-round',conquest?'夺旗 · 第 '+PVP.roundNum+' 局':'ROUND '+String(PVP.roundNum).padStart(2,'0')+' / '+PVP.maxRounds);
  set('.ps-mine',points.red);set('.ps-bots',points.blue);
  set('.ps-goal',teamWins('red')+' : '+teamWins('blue'));set('.ps-live',phase);
  ['red','blue'].forEach(function(team){set('.ps-'+team+'-alive',(team==='red'?'红队':'蓝队')+' · '+(team===PVP.myTeam?'我方':'敌方')+'  '+(pvpAliveBots(team)+(team===PVP.myTeam&&player.hp>0?1:0))+'/'+PVP.teamSize+' 存活');});
  ['red','blue'].forEach(function(team){
    var meter=el.querySelector('.ps-'+team+'-fill');
    if(meter)meter.style.width=(limit?Math.min(1,points[team]/limit)*100:0)+'%';
  });
  var resp=document.getElementById('pvp-respawn');if(resp){if(PVP.active&&player.hp<=0&&PVP.roundState==='live'){resp.classList.remove('hidden');resp.querySelector('b').textContent=PVP.spawnBlocked?'等待空位':Math.ceil(PVP.respawnT);resp.querySelectorAll('span')[1].textContent=PVP.spawnBlocked?'':'秒';resp.querySelector('small').textContent=PVP.spawnBlocked?'部署区被占用，空出位置后自动复活':conquest?'选择部署位置':'4 秒后返回'+(PVP.myTeam==='red'?'红':'蓝')+'队基地 · 剩余 '+PVP.tickets[PVP.myTeam]+' 额度';}else resp.classList.add('hidden');}
  var status=document.getElementById('pvp-status');if(status)status.textContent=PVP.protection>0&&player.hp>0?'出生保护 '+PVP.protection.toFixed(1)+'s · 开火即解除':conquest?'':'阵亡扣 1 额度 · 归零换回合 · Tab 计分板';
  updateDeathViewUI();
  if(flagView)flagView.hud(PVP,pvpPlayerActor());
}
function pvpStartRound(){
  clearWeaponPickup();
  if(ragdollSystem)ragdollSystem.clearWeapons();
  if(!PVP.active)return;PVP.roundState='prepare';PVP.prepareT=PVP_PREPARE;PVP.roundTime=0;PVP.tickets={red:PVP.ticketLimit,blue:PVP.ticketLimit};
  if(PVP.rules==='conquest'){
    if(conquest)conquest.resetRound();
    else{
      conquest=new FishConquest.Match(pvpTactics.nav,FishConquest.targetFor(PVP.ticketMultiplier));
      pvpTactics.objectives=conquest;
      flagView=FishFlagView.create(scene,conquest,PVP.myTeam);
    }
  }
  if(ragdollSystem)ragdollSystem.clearLoose();
  if(!PVP.botLoadouts)PVP.botLoadouts=FishEquipment.roster(PVP.teamSize,PVP.myTeam,{skin:PVP.mySkin,primary:PVP.myPrimary,secondary:PVP.myWeapon,helmet:PVP.myHelmet,goggles:PVP.myGoggles,chest:PVP.myChest});PVP.helmetPlan=PVP.botLoadouts.helmets;
  pvpTactics.contacts={red:{},blue:{}};pvpTactics.noises=[];pvpActors=[];
  grenades.forEach(function(g){FishArt.disposeTree(g.mesh);});grenades=[];
  enemies.forEach(function(e){if(e.isBot)e.alive=false;});pvpRespawnPlayer();
  if(!enemies.some(function(e){return e.isBot;})){['red','blue'].forEach(function(team){for(var slot=team===PVP.myTeam?1:0;slot<PVP.teamSize;slot++)pvpSpawnBot(team,slot);});}else enemies.forEach(function(e){if(e.isBot)pvpRespawnBot(e);});
  updatePvpScore();refreshScoreboard();
  if(conquest)showDialog('夺旗战 · 第 '+PVP.roundNum+' 局','每面旗每秒 1 分 · 本局目标 '+conquest.target+' 分 · 七局四胜',2500);
  else showDialog('第 '+PVP.roundNum+' 回合 · 双方部署','每队 '+PVP.teamSize+' 人 / '+PVP.ticketLimit+' 共享额度 · 阵亡后 4 秒复活，任一队额度归零结束回合',2500);
}
function pvpBeginLive(){
  PVP.roundState='live';
  if(conquest)clearPvpMessages();
  showNotice(conquest?'争夺 A、B、C · 按住 M 查看旗点':'开始！消耗'+(PVP.myTeam==='red'?'蓝':'红')+'队复活额度');
}
function pvpEndRound(win){
  if(!PVP.active||PVP.roundState==='over')return;PVP.roundState='over';PVP.overT=3;fireHeld=false;touchFiring=false;ammo.reloading=false;
  clearGrenadeAction();player.motion.set(0,0,0);
  enemies.forEach(function(e){clearBotGrenade(e,false);if(e.recon){e.recon.activeUntil=0;e.recon.contacts=[];}if(e.brain)e.brain.scoped=false;});
  cancelWeaponSwitch();applyWeaponVisual();
  if(win)PVP.myRounds++;else PVP.botRounds++;updatePvpScore();
  if(conquest){
    clearPvpMessages();
    var victor=win?PVP.myTeam:FishConquest.other(PVP.myTeam);
    showDialog((victor==='red'?'红队':'蓝队')+(conquest.overtime?'加时':'')+'赢下第 '+PVP.roundNum+' 局',
      '本局积分 '+conquest.score.red+' : '+conquest.score.blue+'  ·  红蓝局分 '+teamWins('red')+' : '+teamWins('blue')+'  ·  '+(seriesOver()?'比赛结束':'3 秒后重新部署'),3000);
    refreshScoreboard();
  }
  else showDialog((win?PVP.myTeam==='red':PVP.myTeam!=='red')?'红队赢下本回合':'蓝队赢下本回合','回合比分 '+PVP.myRounds+' : '+PVP.botRounds+' · 3 秒后重新部署',3000);
}
function pvpBotShoot(actor,aim,wdef,error){
  var e=actor.source;if(!e.alive||PVP.roundState!=='live')return false;
  if(e.brain.jump||e.brain.jumpRecovery>0||e.grenadeAction)return false;
  var target=new THREE.Vector3(aim.x,aim.y,aim.z),origin=new THREE.Vector3(actor.position.x,actor.eyeY,actor.position.z);
  e.character.equip(e.brain.weapon);e.gunMesh=e.character.weapon;
  if(pvpTactics.occluded(origin,target))return false;
  if(wdef.melee){if(e.character.attack)return false;e.protection=0;return !!e.character.startAttack(false);}
  e.character.aimAt(target);var muzzle=e.gunMesh.muzzleTip.getWorldPosition(new THREE.Vector3());if(pvpTactics.occluded(muzzle,target))return false;
  e.protection=0;e.character.fire();var dir=target.clone().sub(muzzle).normalize();dir.x+=rand(-error,error);dir.y+=rand(-error,error);dir.z+=rand(-error,error);dir.normalize();
  var nearest=FishHitboxes.wallDistance(muzzle,dir,obstacles,wdef.sniper?CFG.shootRange:58),victim=null,hit=null;
  pvpActors.forEach(function(a){if(a.id===actor.id||!a.alive)return;var h=a.id==='player'?playerRay(muzzle,dir,nearest):characterRay(a.source,muzzle,dir,nearest);if(h&&h.distance<nearest){nearest=h.distance;victim=a;hit=h;}});
  if(combatFx&&save.settings.particles)combatFx.tracer(muzzle,muzzle.clone().addScaledVector(dir,nearest),e.team==='red'?0xffb7a5:0x9ddaff,.012);
  e.shotFlash=.08;var damage=wdef.damage*(wdef.sniper?1:1-.5*clamp((nearest-20)/40,0,1))*(hit?hit.multiplier:1);
  if(e.mesh.position.distanceTo(player.pos)<38&&PVP.clock-PVP.lastGunSound>.1){PVP.lastGunSound=PVP.clock;playSfx(e.brain.weapon==='lmg'||e.brain.weapon==='rifle'||e.brain.weapon==='sniper'?'rifleShot':'pistolShot',.14);}
  if(victim&&victim.team!==e.team){recordPartHit(hit,damage,victim.id);var source={name:e.pvpName,atk:hit.part,bot:e,damageType:'bullet',hit:hit,direction:dir};if(victim.id==='player')damagePlayer(damage,source);else pvpDamageBot(victim.source,damage,e,source);}
  return true;
}

function spawnBotGrenade(e,action,drop){
  var hand=e.character.bones.Socket_Throwable.getWorldPosition(new THREE.Vector3());
  var eye=new THREE.Vector3(e.mesh.position.x,e.mesh.position.y+.25,e.mesh.position.z),delta=hand.clone().sub(eye),hit=FishGrenadePhysics.sweep(eye,delta,obstacles);
  var origin=eye.addScaledVector(delta,hit?Math.max(0,hit.t-.015):1),v=drop?{x:0,y:0,z:0}:action.plan.velocity;
  var fuse=FishGrenadePhysics.fuse-Math.max(0,action.t-FishCharacters.grenade.pin_pull_seconds);
  var gr={owner:e,team:e.team,mesh:makeGrenadeMesh(),pos:origin,vel:new THREE.Vector3(v.x,v.y,v.z),fuse:Math.max(0,fuse),age:0,bounces:0,bornAt:time};
  gr.mesh.position.copy(origin);scene.add(gr.mesh);grenades.push(gr);return gr;
}
function clearBotGrenade(e,drop){
  var a=e&&e.grenadeAction;if(!a)return;
  if(drop&&!a.released&&a.t>=FishCharacters.grenade.pin_pull_seconds)spawnBotGrenade(e,a,true);
  FishArt.disposeTree(a.mesh);e.grenadeAction=null;if(e.character&&e.character.weapon)e.character.weapon.visible=true;
}
function pvpTryGrenade(actor,target,actors){
  var e=actor.source,b=e.brain;if(PVP.roundState!=='live'||!e.alive||!e.grenadeCount||e.grenadeAction||b.jump||b.jumpRecovery>0||b.reload>0||e.character.attack||e.protection>0)return false;
  if(PVP.clock<(e.grenadeCheckAt||0)||PVP.clock<(PVP.grenadePlanAt||0))return false;
  e.grenadeCheckAt=PVP.clock+1.4+pvpTactics.random()*1.3;
  if(!pvpTactics.visible(actor,target))return false;
  var distance=Math.hypot(actor.position.x-target.position.x,actor.position.z-target.position.z);if(distance<11||distance>29)return false;
  var clustered=actors.filter(function(a){return a.alive&&a.team!==actor.team&&Math.hypot(a.position.x-target.position.x,a.position.z-target.position.z)<6&&pvpTactics.visible(actor,a);}).length>=2;
  if(!clustered&&pvpTactics.random()>.24)return false;
  if(grenades.some(function(g){return g.team===e.team&&g.pos.distanceTo(target.position)<14;}))return false;
  PVP.grenadePlanAt=PVP.clock+.18;
  var dx=(target.position.x-e.mesh.position.x)/distance,dz=(target.position.z-e.mesh.position.z)/distance;
  var origin={x:e.mesh.position.x+dx*.4,y:e.mesh.position.y+.1,z:e.mesh.position.z+dz*.4};
  var allies=actors.filter(function(a){return a.alive&&a.team===e.team&&a.id!==actor.id;}).map(function(a){return a.position;});
  var plan=FishTacticalGrenades.plan(origin,target.position,obstacles,allies,FishGrenadePhysics.fuse-(FishCharacters.grenade.release_seconds-FishCharacters.grenade.pin_pull_seconds),e.mesh.position);
  if(!plan)return false;
  e.grenadeCount--;e.protection=0;e.character.cancelAttack();b.burst=0;b.shotWait=FishCharacters.grenade.ready_seconds;b.yaw=Math.atan2(dx,dz);e.mesh.rotation.y=b.yaw;
  var mesh=makeGrenadeMesh();mesh.scale.setScalar(.5);e.character.bones.Socket_Throwable.add(mesh);e.grenadeAction={t:0,released:false,plan:plan,mesh:mesh};return true;
}
function pvpAvoidGrenades(actor,actors,dt){
  var e=actor.source,b=actor.brain;if(!e||!e.alive||PVP.roundState!=='live'||b.jump)return false;
  var now=PVP.clock;
  if(now>=(e.grenadeScanAt||0)){
    e.grenadeScanAt=now+.12+(e.pvpSlot%3)*.015;
    e.grenadeSight=FishTacticalGrenades.observe(actor,grenades,pvpTactics,e.grenadeSight,now);
  }
  var memory=(e.grenadeSight||[]).filter(function(m){return m.expires>now;});
  var point={x:actor.position.x,y:actor.position.y-b.baseY+1,z:actor.position.z};
  if(!memory.length||!FishTacticalGrenades.risk(point,memory,pvpTactics)){
    if(e.grenadeDodge){b.path=[];b.goal=null;b.repath=0;e.grenadeDodge=null;}return false;
  }
  if(e.grenadeAction||e.character.attack)return false;
  e.lootTarget=null;e.lootWait=0;b.burst=0;b.reload=0;b.shotWait=Math.max(b.shotWait,.18);
  var first=Math.min.apply(null,memory.map(function(m){return m.firstSeen;}));
  if(now-first<Math.min(.24,pvpTactics.level.react*.65)){b.state='grenade-alert';return true;}
  if(!e.grenadeDodge||now>=e.grenadeDodge.recheck){
    var goal=FishTacticalGrenades.escape(actor,memory,pvpTactics,now);
    if(goal){if(!e.grenadeDodge)pvpTactics.stats.grenadeEvades=(pvpTactics.stats.grenadeEvades||0)+1;e.grenadeDodge={goal:goal,recheck:now+.35};b.path=[];b.goal=null;b.repath=0;}
  }
  if(e.grenadeDodge){b.state='grenade-evade';pvpTactics.move(actor,e.grenadeDodge.goal,pvpTactics.level.speed*1.15,dt,actors,true);}
  else b.state='grenade-alert';return true;
}
function updateBotGrenade(e,dt){
  var a=e.grenadeAction;if(!a)return;var events=FishCharacters.grenade;a.t=Math.min(events.ready_seconds,a.t+dt);
  if(!a.released&&a.t>=events.release_seconds){
    var elapsed=a.t;a.t=events.release_seconds;e.character.update(0,{weapon:e.brain.weapon,grenadeTime:a.t});spawnBotGrenade(e,a,false);a.t=elapsed;a.released=true;a.mesh.visible=false;playGrenadeVoice(e);
  }
  if(a.t>=events.ready_seconds)clearBotGrenade(e,false);
}

function updatePvpBots(dt){
  if(!PVP.active)return;PVP.clock+=dt;PVP.hudT-=dt;
  if(PVP.roundState==='prepare'){PVP.prepareT=Math.max(0,PVP.prepareT-dt);if(PVP.prepareT===0)pvpBeginLive();}
  else if(PVP.roundState==='over'){
    PVP.overT-=dt;
    if(PVP.overT<=0){
      if(seriesOver()){pvpEnd(PVP.myRounds>PVP.botRounds);return;}
      PVP.roundNum++;pvpStartRound();
    }
  }else if(PVP.roundState==='live'){
    PVP.roundTime+=dt;
    if(player.hp<=0){PVP.respawnT=Math.max(0,PVP.respawnT-dt);if(PVP.respawnT===0)pvpRespawnPlayer();}else PVP.protection=Math.max(0,PVP.protection-dt);
    enemies.forEach(function(e){if(!e.isBot)return;if(!e.alive){e.respawnTimer=Math.max(0,e.respawnTimer-dt);if(e.respawnTimer===0)pvpRespawnBot(e);}else e.protection=Math.max(0,e.protection-dt);});
    pvpBuildActors();pvpTactics.step(pvpActors,dt,PVP.clock);
    if(conquest&&PVP.roundState==='live'){
      var winner=conquest.step(pvpActors,dt);
      conquest.events.splice(0).forEach(function(event){
        showNotice((event.team===PVP.myTeam?'我方':'敌方')+(event.type==='taken'?'占领 ':'解除控制 ')+event.id);
        flagView.pulse(event);
      });
      if(winner)pvpEndRound(winner===PVP.myTeam);
    }
    enemies.forEach(function(e){if(e.isBot&&e.alive)updateBotGrenade(e,dt);});
    // 玩家的直接目击也进入队伍雷达；没有观测到的敌人不会持续更新坐标。
    var pa=pvpActors[pvpActors.length-1];if(pa.alive)pvpActors.forEach(function(a){var seen=pvpTactics.visible(pa,a);if(seen)pvpTactics.report(pa,a,seen);});
  }
  // Finish a jump during the round-end display, without allowing further combat.
  if(PVP.roundState==='over'&&pvpTactics)pvpBuildActors().forEach(function(a){if(a.alive&&a.brain&&a.brain.jump)pvpTactics.updateJump(a,Math.min(.1,dt));});
  enemies.forEach(function(e){if(!e.isBot||!e.alive)return;
    e.aiState=e.brain.state;e.hurt=Math.max(0,e.hurt-dt);updateEnemyShadow(e,CFG.fishSize);e.teamRing.position.y=(e.groundShadow?e.groundShadow.position.y-.035:e.mesh.position.y-e.baseY)+.055-e.mesh.position.y;
    e.teamRing.visible=true;
    e.shotFlash=Math.max(0,(e.shotFlash||0)-dt);
  });
  if(PVP.hudT<=0){PVP.hudT=.1;updatePvpScore();var sb=document.getElementById('scoreboard');if(sb&&!sb.classList.contains('hidden'))refreshScoreboard();}
}



// Both teams use the same anatomical capsules and multipliers.
var PVP_HEADSHOT_MUL=1.75,PVP_FALLOFF_NEAR=20,PVP_FALLOFF_FAR=60,PVP_FALLOFF_MIN=.5;
function pvpHitDamage(e,dist,hit){
  var falloff=currentWeapon==='sniper'?1:1-(1-PVP_FALLOFF_MIN)*clamp((dist-PVP_FALLOFF_NEAR)/(PVP_FALLOFF_FAR-PVP_FALLOFF_NEAR),0,1);
  return {damage:weaponDef().damage*falloff*(hit?hit.multiplier:1),isHead:!!hit&&hit.part==='head',part:hit&&hit.part};
}


/** 击杀信息流：右下角滚动显示「击杀者 → 被击杀者」 */
function pushKillFeed(killerName, victimName) {
  var host = document.getElementById('killfeed');
  if (!host || typeof host.appendChild !== 'function') return;
  var row = document.createElement('div');
  row.className = 'kf-row';
  row.innerHTML = '<span class="kf-k">' + escapeUiText(killerName) + '</span>' +
    '<span class="kf-arrow">→</span>' +
    '<span class="kf-v">' + escapeUiText(victimName) + '</span>';
  host.appendChild(row);
  setTimeout(function () {
    if (row.parentNode) row.parentNode.removeChild(row);
  }, 3400);
  while (host.children.length > 5) host.removeChild(host.firstChild);
}

/** 计分板渲染（按住 Tab 显示） */
function refreshScoreboard() {
  if (gameMode !== 'pvp') return;
  var sb = document.getElementById('scoreboard');
  if (!sb) return;
  var rd = document.getElementById('sb-round');
  var rs = document.getElementById('sb-red-score');
  var bs = document.getElementById('sb-blue-score');
  if (rd) rd.textContent = String(PVP.roundNum);
  if(conquest){
    var title=sb.querySelector('.flag-title');
    if(title)title.textContent='夺旗战 · 第 '+PVP.roundNum+' / '+PVP.maxRounds+' 局   ·   '+(conquest.overtime?'加时':'目标 '+conquest.target+' 分')+'   ·   先赢 4 局';
  }
  function teamResult(team){
    return conquest?teamWins(team)+' 胜　'+conquest.score[team]+' 分':String(teamWins(team));
  }
  if(rs)rs.textContent=teamResult('red');
  if(bs)bs.textContent=teamResult('blue');
  function flags(id){return conquest?' · ⚑ '+(conquest.records[id]||0):'';}
  function rowsFor(team, hostId, includePlayer) {
    var host = document.getElementById(hostId);
    if (!host) return;
    var html = '';
    if (includePlayer) {
      html += '<div class="sb-row' + (player.hp>0?'':' dead') + '"><span>你' + flags('player') + (player.hp>0?'':PVP.spawnBlocked?' · 等待空位':' · 复活 '+Math.ceil(PVP.respawnT)+'s') + '</span><span>' + (PVP.myKills || 0) + ' / ' + (PVP.myDeaths || 0) + '</span></div>';
    }
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || !e.isBot || e.team !== team) continue;
      html += '<div class="sb-row' + (e.alive ? '' : ' dead') + '"><span>' + escapeUiText(e.pvpName || 'AI') + flags(e.pvpId) + (e.alive?'':e.spawnBlocked?' · 等待空位':' · 复活 '+Math.ceil(e.respawnTimer)+'s') +
        '</span><span>' + (e.kills || 0) + ' / ' + (e.deaths || 0) + '</span></div>';
    }
    host.innerHTML = html;
  }
  rowsFor('red', 'sb-red-rows', PVP.myTeam==='red');
  rowsFor('blue', 'sb-blue-rows', PVP.myTeam==='blue');
}

/** 显示/隐藏计分板 */
function setScoreboardVisible(v) {
  if(v)setFieldMap(false);
  if(document.body)document.body.classList.toggle('pvp-scoreboard',!!v&&gameMode==='pvp');
  var sb = document.getElementById('scoreboard');
  if (!sb) return;
  if (v) { refreshScoreboard(); sb.classList.remove('hidden'); }
  else sb.classList.add('hidden');
}


/** 阵亡和击杀统计走同一个入口。 */
function pvpOnBotKilled(e){if(PVP.active&&PVP.roundState==='live')pvpKillBotEntity(e,true);}
function pvpPlayerDied(killer){
  if(conquest)conquest.preference='auto';
  setFieldMap(false);
  if(!PVP.active||PVP.roundState!=='live'||PVP.respawnT>0)return;
  clearWeaponPickup();
  dropPlayerWeapon(true);startLocalCorpse(killer);
  beginDeathView();
  dropHeldGrenade();player.motion.set(0,0,0);
  cancelWeaponSwitch();resetKillMedal();
  PVP.myDeaths++;player.hp=0;PVP.respawnT=PVP_RESPAWN;PVP.spawnBlocked=false;PVP.protection=0;ammo.reloading=false;fireHeld=false;touchFiring=false;
  if(dom.reloadWrap)dom.reloadWrap.style.display='none';
  pvpActors.forEach(function(a){if(a.id==='player')a.alive=false;});
  if(killer){killer.kills++;pushKillFeed(killer.pvpName,'你');}else pushKillFeed('阵亡','你');
  document.body.classList.add('pvp-dead');if(gun.group)gun.group.visible=false;pvpSpendTicket(PVP.myTeam);updateHUD();refreshScoreboard();
}

/** 结束整场比赛 */
function pvpEnd(win) {
  var summary=conquest&&conquest.snapshot();
  if (PVP.over) return;
  PVP.over = true;
  PVP.resultWin = !!win;
  PVP.active = false;
  PVP.roundState = 'idle';
  pvpCleanup();
  state = 'gameover';
  resetGameoverMusic();
  if(PVP.resultWin)preparePvpVictoryMusic(PVP.myTeam);
  armGameoverBgm();updateBgm(0);
  if (document.exitPointerLock) document.exitPointerLock();
  if (dom.finalScoreV) dom.finalScoreV.textContent = PVP.myRounds + ' : ' + PVP.botRounds;
  var titleEl = document.querySelector('#gameover-overlay h1');
  if (titleEl) titleEl.textContent = win ? '歼灭战胜利！' : '歼灭战失败';
  var modeEl=document.querySelector('#gameover-overlay .sub-title');
  if(modeEl)modeEl.textContent=(PVP.myTeam==='red'?'红方':'蓝方')+'  /  '+PVP.teamSize+' v '+PVP.teamSize+'  ·  '+(summary?'CONQUEST':'ELIMINATION');
  // 局分和击杀跨局累计，夺旗战另列每局积分。
  var sl = document.querySelector('#gameover-overlay .stat-line');
  var sd = document.querySelector('#gameover-overlay .stat-detail');
  if (!summary&&sl) sl.innerHTML = '回合比分 <b>' + PVP.myRounds + ' : ' + PVP.botRounds + '</b><br>本场击杀 <b>' +
    (PVP.myKills || 0) + '</b> 个 AI · 阵亡 <b>' + (PVP.myDeaths || 0) + '</b> 次';
  if (!summary&&sd) sd.innerHTML = '共进行 <b>' + PVP.roundNum + '</b> 回合（先拿 ' + PVP.winRounds +
    ' 回合获胜 · 最多 ' + PVP.maxRounds + ' 回合）<br>每回合耗尽对手共享复活额度即得 1 分';
  if(summary){
    var us=PVP.myTeam,them=FishConquest.other(us),elapsed=Math.round(summary.elapsed);
    if(titleEl)titleEl.textContent=win?'夺旗战胜利！':'夺旗战失败';
    if(sl)sl.innerHTML='我方 <b>'+PVP.myRounds+' : '+PVP.botRounds+'</b> 敌方<br>参与占领 <b>'+(summary.records.player||0)+'</b>  ·  击杀 <b>'+PVP.myKills+'</b>  ·  阵亡 <b>'+PVP.myDeaths+'</b>';
    if(sd)sd.innerHTML='共 '+summary.rounds.length+' 局 · 全队占领 '+summary.caps[us]+' 次 · 对战用时 '+Math.floor(elapsed/60)+' 分 '+elapsed%60+' 秒'+
      '<div class="final-rounds" aria-label="各局积分，我方在前">'+summary.rounds.map(function(r,i){
        var won=r.winner===us;
        return '<span class="'+(won?'won':'lost')+'"><small>'+(i+1)+' 局'+(r.overtime?' 加时':'')+'</small><strong>'+(won?'胜':'负')+'</strong>'+r[us]+' : '+r[them]+'</span>';
      }).join('')+'</div>';
  }
  var recEl = document.querySelector('#final-record');
  if (recEl) { recEl.classList.add('hidden'); recEl.style.display = 'none'; }
  var pscEl = document.getElementById('pvp-score');
  if (pscEl) pscEl.classList.remove('show');
  setScoreboardVisible(false);
  try { showOverlay('gameover'); } catch (e) { /* 极端 DOM 环境下静默 */ }
}


/** 载入场景后部署一场本地队伍对战。 */
function startPvp(opts){
  resetGameoverMusic();PVP.resultWin=null;
  clearRadiation(true);if(voices)voices.clear();
  opts=opts||{};pvpCleanup();
  PVP.roster=opts.roster||null;
  PVP.myTeam=opts.team==='red'?'red':opts.team==='blue'?'blue':INVENTORY.loadout.team;PVP.teamSkins=FishEquipment.normalize({skins:opts.skins||INVENTORY.loadout.skins}).skins;PVP.mySkin=PVP.teamSkins[PVP.myTeam];
  var kit=FishEquipment.forTeam(INVENTORY.loadout,PVP.myTeam);
  PVP.myWeapon=(opts.weapon||kit.secondary)==='fishpistol'?'fishpistol':'pistol';
  var headgear=FishEquipment.normalizeKit({helmet:opts.helmet===undefined?(opts.goggles?null:kit.helmet):opts.helmet,goggles:opts.goggles===undefined?(opts.helmet?null:kit.goggles):opts.goggles});PVP.myHelmet=headgear.helmet;PVP.myGoggles=headgear.goggles;
  PVP.myPrimary=FishEquipment.normalizeKit({primary:opts.primary||kit.primary}).primary;
  PVP.myChest=opts.chest===undefined?kit.chest:FishEquipment.normalizeKit(opts).chest;
  PVP.botLoadouts=null;closeScope();reconReadyAt=0;reconActiveUntil=0;
  PVP.teamSize=PVP_TEAM_OPTIONS.indexOf(+opts.teamSize)>=0?+opts.teamSize:8;
  PVP.ticketMultiplier=[2,3,5].indexOf(+opts.ticketMultiplier)>=0?+opts.ticketMultiplier:3;
  PVP.rules=opts.rules==='conquest'?'conquest':'elimination';
  PVP.ticketLimit=PVP.rules==='conquest'?0:PVP.teamSize*PVP.ticketMultiplier;
  PVP.difficulty=FishTactics.levels[opts.difficulty]?opts.difficulty:'normal';
  PVP.grenadePlanAt=0;weaponLootClock=0;
  var radarKey=document.getElementById('pvp-radar-key');if(radarKey)radarKey.textContent='● '+(PVP.myTeam==='blue'?'蓝':'红')+'方队友　◇ 目击　按住 M 全图';
  PVP.myKills=0;PVP.myDeaths=0;PVP.myRounds=0;PVP.botRounds=0;PVP.roundNum=1;PVP.over=false;PVP.active=true;PVP.clock=0;PVP.lastGunSound=-1;PVP.hudT=0;PVP.roundState='idle';gameMode='pvp';
  enemies.forEach(removeEnemyVisual);enemies=[];if(boss){removeEnemyVisual(boss);boss=null;hideBossBar();}clearBossFx();
  items.forEach(function(i){FishArt.disposeTree(i.mesh);});items=[];
  // All entry points, including rematches/debug, select the FPS world explicitly.
  buildEnvironment('pvp');
  // 隔离无尽成长、天气加成和随机掩体，给双方相同的固定竞技场。
  clearRandomCovers();buildMiniMap();Object.keys(upgrades).forEach(function(k){upgrades[k]=0;});magTier={pistol:0,rifle:0,fishpistol:0};resetCombo();
  pvpTactics=new FishTactics.Tactics({obstacles:obstacles,limit:fpsMap.limit,routes:fpsMap.routes,surfaces:fpsMap.surfaces,jumpAnchors:fpsMap.jumpAnchors,cell:1,weapons:PVP_WEAPON_DEFS,difficulty:PVP.difficulty,motion:{gravity:CFG.gravity,jumpSpeed:CFG.jumpSpeed,height:CFG.eyeHeight+.2},fire:pvpBotShoot,grenade:pvpTryGrenade,loot:pvpScavenge,danger:pvpAvoidGrenades});
  ensurePlayerCharacter();
  pvpBaseArt=FishPvpArt.bases(scene,fpsMap);FishFpsMap.setDebugVisible(scene,debugMode);document.body.classList.add('pvp-mode');
  hideAllOverlays();state='playing';setWeaponBarMode('pvp');var sc=document.getElementById('pvp-score');if(sc)sc.classList.add('show');
  pvpStartRound();if(!sceneLoadPending)requestLockWithFallback();
}

// ---------------- 对战模式：武器栏与键位 ----------------
var weaponBarOriginalHTML = null;

/** 记录无尽模式的武器栏原始结构（init 时调用一次） */
function captureWeaponBar() {
  var wb = document.getElementById('weapon-bar');
  if (wb && weaponBarOriginalHTML === null) weaponBarOriginalHTML = wb.innerHTML;
}

// 结算界面的字段：无尽模式与歼灭战共用同一个 overlay，进入对战前备份原始结构
var gameoverStatHTML = null;
function captureGameoverStats() {
  if (gameoverStatHTML !== null) return;
  // 冒烟测试的极简 DOM 桩没有 querySelector —— 直接跳过并留空，避免初始化崩溃
  if (typeof document.querySelector !== 'function') {
    gameoverStatHTML = { line: null, detail: null };
    return;
  }
  var sl = document.querySelector('#gameover-overlay .stat-line');
  var sd = document.querySelector('#gameover-overlay .stat-detail');
  gameoverStatHTML = {
    line: sl ? Array.from(sl.childNodes) : null,
    detail: sd ? Array.from(sd.childNodes) : null,
  };
}

/** 两种模式统一四槽；具体主副武器取当前配装。 */
function setWeaponBarMode() {
  ammoHudKey='';updateAmmoHUD();
}

// ================================================================ 游戏大厅 · 房间系统
// 本地模拟，online 仅保留为旧数据兼容键，界面必须明确标成“编队演示”。
var LOBBY = { rooms: [], current: null, myName: '你' };
var ROOM_SEQ = 1;
var SIM_PLAYERS = ['海豹', '鳗鱼', '章鱼', '水獭', '企鹅', '河豚'];

function escapeUiText(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

function makeRoom(opts) {
  opts = opts || {};
  return {
    id: 'room-' + (ROOM_SEQ++),
    rules: opts.rules==='conquest'?'conquest':'elimination',
    name: String(opts.name || '我的房间').trim().slice(0,16) || '我的房间',
    mode: opts.mode === 'online' ? 'online' : 'bot',
    teamSize: PVP_TEAM_OPTIONS.indexOf(+opts.teamSize)>=0?+opts.teamSize:8,
    difficulty: ['easy','normal','hard'].indexOf(opts.difficulty)>=0?opts.difficulty:'normal',
    ticketMultiplier: [2,3,5].indexOf(+opts.ticketMultiplier)>=0?+opts.ticketMultiplier:3,
    fillAI: opts.mode !== 'online' || opts.fillAI !== false,
    host: !!opts.host,
    humans: Array.isArray(opts.humans)?opts.humans.filter(function(n){return typeof n==='string';}).slice(0,31):[],
    simIndex: 0,
  };
}

/** Room rosters follow the selected human faction; slot zero is reserved there. */
function roomSlots(room) {
  var slots={red:[],blue:[]},humans=room.humans.filter(function(h){return h!==LOBBY.myName;}),hi=0;
  ['red','blue'].forEach(function(team){for(var i=0;i<room.teamSize;i++){
    if(team===INVENTORY.loadout.team&&i===0)slots[team].push({kind:'me',name:LOBBY.myName});
    else if(hi<humans.length)slots[team].push({kind:'human',name:humans[hi++]});
    else slots[team].push(room.fillAI?{kind:'bot',name:'AI-'+team+'-'+(i+1)}:{kind:'empty'});
  }});return slots;
}

function roomHumanCount(room) {
  return 1 + room.humans.filter(function (h) { return h !== LOBBY.myName; }).length;
}
function roomCapacity(room) { return room.teamSize * 2; }
function roomIsFull(room) { return roomHumanCount(room) >= roomCapacity(room); }

/** 渲染房间列表 */
/** 房间列表筛选状态 */
var roomFilter = { rules: 'all', mode: 'all', size: 'all', keyword: '' };
var roomFiltersBound = false;

/** 渲染房间列表（含筛选与搜索） */
function renderRoomList() {
  var host = document.getElementById('room-list');
  if (!host) return;
  var list = LOBBY.rooms.filter(function (room) {
    if (roomFilter.mode !== 'all' && room.mode !== roomFilter.mode) return false;
    if (roomFilter.rules !== 'all' && room.rules !== roomFilter.rules) return false;
    if (roomFilter.size !== 'all') {
      var t = room.teamSize;
      if (roomFilter.size === 'small' && t !== 6) return false;
      if (roomFilter.size === 'mid' && t !== 8) return false;
      if (roomFilter.size === 'big' && t < 12) return false;
    }
    if (roomFilter.keyword && (room.name+(room.rules==='conquest'?'夺旗战':'歼灭战')).toLocaleLowerCase().indexOf(roomFilter.keyword.toLocaleLowerCase()) < 0) return false;
    return true;
  });
  var count=document.getElementById('room-result-count');if(count)count.textContent=list.length+' 个房间';
  if (!list.length) {
    host.innerHTML = '<div class="rl-empty">没有找到符合条件的房间<br>换个关键词，或清除筛选再试试。<button class="outline-btn" id="btn-room-clear">清除筛选</button></div>';
    host.querySelector('#btn-room-clear').addEventListener('click',resetRoomFilters);
    return;
  }
  host.innerHTML = '';
  list.forEach(function (room) {
    var row = document.createElement('div');
    row.className = 'rl-row';
    row.dataset.ruleset=room.rules;
    var modeTag = room.mode === 'online'
      ? '<span class="rl-mode-tag online">编队演示</span>'
      : '<span class="rl-mode-tag bot">AI 对战</span>';
    var full = roomIsFull(room);
    row.innerHTML =
      '<span class="c-name" title="' + escapeUiText(room.name) + '">' + escapeUiText(room.name) + '</span>' +
      '<span class="c-map"><b class="map-rule">'+(room.rules==='conquest'?'夺旗战':'歼灭战')+'</b> 双城</span>' +
      '<span class="c-mode">' + modeTag + '</span>' +
      '<span class="c-size">' + room.teamSize + ' v ' + room.teamSize + '</span>' +
      '<span class="c-ping">本地</span>' +
      '<span class="c-act"><button class="rl-join"' + (full ? ' disabled' : '') + '>' +
        (full ? '已满' : '进入') + '</button></span>';
    var btn = row.querySelector('.rl-join');
    if (btn && !full) btn.addEventListener('click', function () { joinRoom(room.id); });
    host.appendChild(row);
  });
}

/** 绑定筛选芯片 */
function bindRoomFilters() {
  if(roomFiltersBound)return;
  roomFiltersBound=true;
  var chips = document.querySelectorAll('.rf-chip');
  for (var i = 0; i < chips.length; i++) {
    (function (chip) {
      chip.addEventListener('click', function () {
        var group = chip.getAttribute('data-filter');
        var val = chip.getAttribute('data-value');
        roomFilter[group] = val;
        var siblings = document.querySelectorAll('.rf-chip[data-filter="' + group + '"]');
        for (var k = 0; k < siblings.length; k++){siblings[k].classList.remove('active');siblings[k].setAttribute('aria-pressed','false');}
        chip.classList.add('active');
        chip.setAttribute('aria-pressed','true');
        renderRoomList();
      });
    })(chips[i]);
    chips[i].setAttribute('aria-pressed',chips[i].classList.contains('active')?'true':'false');
  }
  var search = document.getElementById('room-search');
  if (search) {
    search.addEventListener('input', function () {
      roomFilter.keyword = search.value.trim();
      renderRoomList();
    });
  }
}

function resetRoomFilters(){
  roomFilter={rules:'all',mode:'all',size:'all',keyword:''};
  var search=document.getElementById('room-search');if(search)search.value='';
  document.querySelectorAll('.rf-chip').forEach(function(chip){var selected=chip.getAttribute('data-value')==='all';chip.classList.toggle('active',selected);chip.setAttribute('aria-pressed',String(selected));});
  renderRoomList();if(search)search.focus();
}

/** 打开房间列表（首次进入时铺几个示例房间） */
function showRoomList() {
  if (!LOBBY.rooms.length) {
    LOBBY.rooms.push(makeRoom({ name: '双城 · 新兵训练', mode: 'bot', teamSize: 6, difficulty: 'easy' }));
    LOBBY.rooms.push(makeRoom({ name: '双城 · 标准对抗', mode: 'bot', teamSize: 8, difficulty: 'normal' }));
    LOBBY.rooms.push(makeRoom({ name: '双城 · 大规模交锋', mode: 'bot', rules: 'conquest', teamSize: 16, difficulty: 'normal' }));
    LOBBY.rooms.push(makeRoom({ name: '编队演示 · AI 接管', mode: 'online', rules: 'conquest', teamSize: 12, difficulty: 'normal' }));
  }
  bindRoomFilters();
  renderRoomList();
  showOverlay('roomlist');
}

function joinRoom(id) {
  var room = null;
  for (var i = 0; i < LOBBY.rooms.length; i++) {
    if (LOBBY.rooms[i].id === id) { room = LOBBY.rooms[i]; break; }
  }
  if (!room || roomIsFull(room)) return;
  LOBBY.current = room;
  renderRoom();
  showOverlay('room');
}

function syncRoomRules(){
  var rules=document.getElementById('cr-rules'),tickets=document.getElementById('cr-tickets');
  if(!rules||!tickets||!tickets.options)return;
  var flag=rules.value==='conquest';
  document.getElementById('cr-ticket-label').textContent=flag?'每局目标积分':'每队复活额度';
  Array.from(tickets.options).forEach(function(option){
    option.textContent=flag?FishConquest.targetFor(+option.value)+' 分':'人数 × '+option.value;
  });
}
function showCreateRoom() {
  var rules=document.getElementById('cr-rules');
  if(rules){rules.value=quickRules;syncRoomRules();}
  var size=document.getElementById('cr-teamsize');
  if(size)size.value=String(quickSize());
  var nameEl = document.getElementById('cr-name');
  if (nameEl) nameEl.value = '我的房间';
  var fill = document.getElementById('cr-fillai');
  if (fill) fill.checked = true;
  var mode = document.getElementById('cr-mode');
  if (mode) mode.value = 'bot';
  updateCreateRoomFillRow();
  showOverlay('createroom');
}

/** 人机模式本来就全是 AI，隐藏「AI 补位」勾选项 */
function updateCreateRoomFillRow() {
  var mode = document.getElementById('cr-mode');
  var row = document.getElementById('cr-fill-row');
  if (!mode || !row) return;
  row.classList.toggle('disabled', mode.value === 'bot');
  var fill=document.getElementById('cr-fillai');if(fill){fill.disabled=mode.value==='bot';if(fill.disabled)fill.checked=true;}
}

function doCreateRoom() {
  var nameEl = document.getElementById('cr-name');
  var modeEl = document.getElementById('cr-mode');
  var sizeEl = document.getElementById('cr-teamsize');
  var diffEl = document.getElementById('cr-difficulty');
  var fillEl = document.getElementById('cr-fillai');
  var mode = modeEl ? modeEl.value : 'bot';
  var tickets=document.getElementById('cr-tickets');
  var room = makeRoom({
    rules:document.getElementById('cr-rules').value,
    name: ((nameEl && nameEl.value) || '我的房间').slice(0, 16),
    mode: mode,
    teamSize: parseInt(sizeEl ? sizeEl.value : 8, 10) || 8,
    difficulty: diffEl ? diffEl.value : 'normal',
    ticketMultiplier: tickets ? +tickets.value : 3,
    fillAI: mode === 'bot' ? true : !!(fillEl && fillEl.checked),
    host: true,
  });
  LOBBY.rooms.unshift(room);
  LOBBY.current = room;
  renderRoom();
  showOverlay('room');
}

/** 渲染房间等待界面 */
function renderRoom() {
  ['red','blue'].forEach(function(team){var title=document.querySelector('.room-team.'+team+' .rt-head>span');if(title)title.textContent=(team==='red'?'红队':'蓝队')+' / '+(team===INVENTORY.loadout.team?'我方':'对方');});
  document.querySelectorAll('[data-deploy-team]').forEach(function(el){el.value=INVENTORY.loadout.team;});
  var room = LOBBY.current;
  if (!room) return;
  var slots = roomSlots(room);
  var title = document.getElementById('room-title');
  var sub = document.getElementById('room-sub');
  var note = document.getElementById('room-note');
  if (title) title.textContent = room.name;
  if (sub) {
    sub.textContent = (room.mode === 'online' ? '编队演示 · 未联网' : '本地 AI 对战') +
      ' · ' + room.teamSize + ' v ' + room.teamSize +
      ' · AI ' + (room.difficulty === 'easy' ? '轻松' : room.difficulty === 'hard' ? '困难' : '普通') +
      (room.host ? ' · 你是房主' : '');
  }
  var fillText = document.getElementById('room-fill-text');
  if (fillText) fillText.textContent = room.fillAI ? '补满双方队伍' : '关闭 · 仅预览';
  var flag=room.rules==='conquest',ruleEl=document.getElementById('room-rule-text');
  if(ruleEl)ruleEl.textContent=flag?'夺旗战 · 据点积分':'歼灭战 · 回合制';
  var ticketText=document.getElementById('room-ticket-text');
  if(ticketText)ticketText.textContent=flag?'每局 '+FishConquest.targetFor(room.ticketMultiplier)+' 分 · 七局四胜':'每队 '+room.teamSize*room.ticketMultiplier+' 额度 · 先赢 4 回合';
  var start=document.getElementById('btn-room-start');if(start){start.disabled=!room.fillAI;start.textContent=room.fillAI?(room.mode==='online'?'以 AI 接管出战':'开始对战'):'仅供编队预览';}
  var sim=document.getElementById('btn-room-simjoin');if(sim){sim.classList.toggle('hidden',room.mode!=='online');sim.disabled=roomIsFull(room);}
  if (note) {
    note.textContent = room.mode === 'online'
      ? (room.fillAI ? '编队为本地演示，未连接其他玩家。开始后，所有模拟队员均由 AI 接管。' : 'AI 补位已关闭：仅可预览编队。当前未开放网络联机，无法启动此配置。')
      : (INVENTORY.loadout.team==='red'?'你在红方，':'你在蓝方，')+'阵亡后 4 秒复活。'+(flag?'每面旗每秒 1 分，可在安全的己方旗点部署。':'耗尽对手复活额度赢下回合。');
  }
  function fill(hostId, list, countId) {
    var host = document.getElementById(hostId);
    var cnt = document.getElementById(countId);
    if (!host) return;
    host.innerHTML = '';
    var used = 0;
    list.forEach(function (s) {
      var d = document.createElement('div');
      d.className = 'rt-slot' + (s.kind === 'me' ? ' me' : s.kind === 'bot' ? ' bot' : s.kind === 'empty' ? ' empty' : '');
      if (s.kind === 'empty') d.innerHTML = '<span>空闲位置</span><span class="rt-tag">等待中</span>';
      else {
        var tag = s.kind === 'me' ? '你' : s.kind === 'bot' ? 'AI' : '模拟 · AI';
        d.innerHTML = '<span>' + escapeUiText(s.name) + '</span><span class="rt-tag">' + tag + '</span>';
        used++;
      }
      host.appendChild(d);
    });
    if (cnt) cnt.textContent = used + ' / ' + list.length;
  }
  fill('room-red-slots', slots.red, 'room-red-count');
  fill('room-blue-slots', slots.blue, 'room-blue-count');
}

function leaveRoom() {
  // 保留本次页面会话创建的房间，重新进入时不丢配置或房主身份。
  LOBBY.current = null;
  showRoomList();
}

/**
 * 模拟一个真人玩家加入：
 * 联机模式下 AI 名额让位给真人，总人数不变。
 */
function simulateHumanJoin() {
  var room = LOBBY.current;
  if (!room || room.mode !== 'online' || roomIsFull(room)) return false;
  var name = SIM_PLAYERS[room.simIndex % SIM_PLAYERS.length] +
    (room.simIndex >= SIM_PLAYERS.length ? String(room.simIndex) : '');
  room.simIndex++;
  if (room.humans.indexOf(name) >= 0) return false;
  room.humans.push(name);
  renderRoom();
  if (typeof showNotice === 'function') showNotice('已添加模拟队员：'+name+(room.fillAI?'（由 AI 接管）':'（仅预览）'));
  return true;
}

/** 从房间开始对战 */
function startFromRoom() {
  var room = LOBBY.current;
  if (!room || !room.fillAI || sceneLoadPending) return;
  var slots = roomSlots(room);
  function names(list){return list.map(function(s){return s.name+(s.kind==='human'?' · AI':'');});}
  // 必须走 loadGameWorld：它负责「载入场景」的进度条动画与场景构建，
  // 直接调 enterGameWorld 会跳过整个加载流程。
  var pvpSeed = {
    rules:room.rules,
    team: INVENTORY.loadout.team, skins: INVENTORY.loadout.skins,
    teamSize: room.teamSize,
    difficulty: room.difficulty,
    ticketMultiplier: room.ticketMultiplier,
    roster: {red:names(slots.red),blue:names(slots.blue)},
  };
  loadGameWorld(function () { startPvp(pvpSeed); },'pvp',pvpSeed.rules);
}

/** 无尽模式 · 地图选择 */
function showMapSelect() {
  state = 'levelSelect';
  hideAllOverlays();
  showOverlay('map');
}

// Preserve live score node references when returning from a PvP result.
function restoreEndlessResult(){
  if(!gameoverStatHTML||!gameoverStatHTML.line)return;
  var panel=document.getElementById('gameover-overlay');
  panel.querySelector('.stat-line').replaceChildren(...gameoverStatHTML.line);
  panel.querySelector('.stat-detail').replaceChildren(...gameoverStatHTML.detail);
  panel.querySelector('.sub-title').textContent='ENDLESS  /  生存记录';
  panel.querySelector('h1').textContent='你被肥鱼吃掉了！';
  document.getElementById('final-record').style.display='';
}
/** 进入无尽模式（沙漠城） */
function startEndlessDesert() {
  if (state === 'playing') return;
  gameMode = 'endless';
  PVP.active = false;
  var psc = document.getElementById('pvp-score');
  if (psc) psc.classList.remove('show');
  setWeaponBarMode('endless');
  restoreEndlessResult();
  loadGameWorld(function () { enterGameWorld(); hideAllOverlays(); });
}

/** Quick deploy uses the warehouse loadout; advanced rules live in room creation. */
function quickSize(){
  var size=document.getElementById('lobby-size');
  return size&&PVP_TEAM_OPTIONS.indexOf(+size.value)>=0?+size.value:8;
}
function refreshQuickRules(){
  var isFlag=quickRules==='conquest',size=quickSize();
  document.querySelectorAll('[data-rules]').forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.rules===quickRules));});
  document.getElementById('deploy-title').textContent=isFlag?'夺旗战 · 据点积分':'红蓝歼灭战';
  document.getElementById('deploy-goal').textContent=isFlag?'每面旗每秒 1 分，七局四胜。':'耗尽对手复活额度，先赢 4 回合获胜。';
  document.getElementById('deploy-specs').textContent=size+'v'+size+' · 标准难度 · '+(isFlag?'每局 '+FishConquest.targetFor(3)+' 分':'每队 '+size*3+' 额度');
  var summary=document.querySelector('.deploy-summary');
  if(summary&&summary.animate&&save.settings.uiMotion&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)summary.animate([{opacity:.25,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
}
function startQuickPvp() {
  if(sceneLoadPending)return;
  var opts={team:INVENTORY.loadout.team,skins:INVENTORY.loadout.skins,teamSize:quickSize(),rules:quickRules,difficulty:'normal',ticketMultiplier:3};
  loadGameWorld(function(){startPvp(opts);},'pvp',opts.rules);
}

/** 开始一局对战 */
function damagePlayer(d, src) {
  if(gameMode==='pvp'){
    if(state!=='playing'||!pvpCanAct()||PVP.protection>0)return;
    d=helmetDamage(player,d,src);if(d<=0)return;
    player.hp=Math.max(0,player.hp-Math.max(0,d));camFx.shake=Math.min(.65,camFx.shake+.2);Sfx.hurt();
    if(dom.damageFlash)dom.damageFlash.style.opacity='.65';updateHUD();
    if(player.hp<=0)pvpPlayerDied(src&&src.bot);return;
  }
  var hurtKind = hurtKindOf(src);
  if (state !== 'playing' || hurtCdByKind[hurtKind] > 0) return;
  var raw = d;
  d = d * envMul('enemyDmgMul');                          // 环境修饰：血月时敌人伤害 +10%
  d = d * difficultyNow().enemyDmg;                       // 难度分级：休闲 ×0.7 / 硬核 ×1.3
  d = helmetDamage(player,d,src);
  d = Math.max(0, d - armorStacks * CFG.armorPerPick);   // 护甲：每层减免 2 点伤害
  if (d <= 0) {
    if (src) debugLog('受到' + src.name + '的' + src.atk + '攻击（' + raw + '点伤害），经 ' + armorStacks + ' 层护盾完全吸收', 'dbg-dmg');
    return;                                              // 护甲完全吸收（不触发受击反馈）
  }
  if (src) debugLog('受到' + src.name + '的' + src.atk + '攻击的 ' + raw + ' 点伤害，经过 ' + armorStacks + ' 层护盾减免，最终受到 ' + d + ' 点伤害', 'dbg-dmg');
  hurtCd = 0.5;
  hurtCdByKind[hurtKind] = 0.5;
  runTookDamage = true;                 // 「完美无瑕」成就：本局已受伤
  player.hp = Math.max(0, player.hp - d);
  // 受击摄像机抖动（伤害越高抖得越明显）
  camFx.shake = Math.min(1, camFx.shake + 0.45 + Math.min(0.45, d / 120));
  Sfx.hurt();
  if (dom.damageFlash) dom.damageFlash.style.opacity = '0.85';
  updateHUD();
  if (player.hp <= 0) {
    if (gameMode === 'pvp' && PVP.active) { pvpPlayerDied(); return; }
    gameOver();
  }
}

// 浏览器拒绝自动播放时，使用下一次真实点击 / 按键重试当前结算曲。
function armGameoverBgm() {
  clearGameoverBgmGesture();
  gameoverBgmHandler = function () {
    playGameoverMusic();clearGameoverBgmGesture();
  };
  document.addEventListener('pointerdown', gameoverBgmHandler);
  document.addEventListener('keydown', gameoverBgmHandler);
}

// reason: 缺省=被肥鱼吃掉；'suicide' = 开发者模式 KILL 秘技自杀
function gameOver(reason) {
  restoreEndlessResult();
  startLocalCorpse();
  clearRadiation(false);
  clearGrenadeAction();player.motion.set(0,0,0);
  cancelWeaponSwitch();resetKillMedal();
  state = 'gameover';
  if (bgmEl && !bgmEl.paused) bgmEl.pause();   // 战败：默认 BGM 立刻停止
  resetGameoverMusic();                       // 战败曲从头播（autoplay 限制下由首次点击触发）
  armGameoverBgm();
  playSfx('gameOver', 0.85);   // 真实失败语音：「你被大肥鱼吃掉了喵！」
  if (document.exitPointerLock) document.exitPointerLock();
  if (reason === 'suicide' && dom.gameoverTitle) dom.gameoverTitle.textContent = '你选择了自我了断…';
  dom.finalScore.textContent = String(score);
  dom.finalKills.textContent = String(kills);
  if (dom.finalBossKills) dom.finalBossKills.textContent = String(bossKillCount);
  bumpStat('totalGames', 1);            // 累计对局数
  // 结算统计 + 历史记录更新（打破记录时显示「新纪录」）
  fillResultStats('', updateRecords());
  refreshBestRecords();
  showOverlay('gameover');
}

// toMenu = true：通关/结算后回到主菜单（完整重置世界，不直接进入游戏）
function deployEndlessKit(kit){
  currentWeapon=kit.secondary;weaponSlots={primary:kit.primary,secondary:kit.secondary};
  magTier={pistol:0,rifle:0,fishpistol:0};weaponAmmo={};
  Object.keys(FishWeapons.weapons).forEach(function(id){
    var def=WEAPONS[id],slot=FishWeapons.firearm(id).slot;
    weaponAmmo[id]={mag:def.magSize,reserve:def.reserveStart+def.magSize*FishEquipment.extraMags(kit.chest,kit.skin,slot)};
  });
  ammo.mag=ammo.magSize=weaponAmmo[currentWeapon].mag;ammo.reserve=weaponAmmo[currentWeapon].reserve;
  ammo.reloading=false;ammo.reloadTimer=0;applyWeaponVisual();updateAmmoHUD();
}
function restartGame(toMenu) {
  if(window.FishArcadeFX)FishArcadeFX.clear();
  clearTideRun();
  resetGameoverMusic();PVP.resultWin=null;
  if(storyRuntime){storyRuntime.dispose();storyRuntime=null;}
  setStoryHud(false);debugCameraOverride=null;storyStageId=null;
  clearTimeout(dialogTimer);
  var dialogue=document.getElementById('dialog-box');
  if(dialogue)dialogue.classList.remove('show');
  if(gameMode==='story')gameMode='endless';
  if(voices)voices.clear();
  disposeRagdolls();cancelPlayerMelee();
  if(localCharacter)localCharacter.reset();if(viewCharacter)viewCharacter.reset();
  clearRadiation(false);
  clearGrenadeAction();player.motion.set(0,0,0);
  cancelWeaponSwitch();resetKillMedal();releaseGameplayInput();
  // 离开对局时清掉歼灭战状态，避免 gameMode 残留影响无尽模式的死亡判定
  if (gameMode === 'pvp' || PVP.active) {
    gameMode = 'endless';
    PVP.active = false;
    PVP.over = false;
    PVP.roundState = 'idle';
    pvpCleanup();
    setScoreboardVisible(false);
    var pscEl = document.getElementById('pvp-score');
    if (pscEl) pscEl.classList.remove('show');
    setWeaponBarMode('endless');
  }
  if (bgmEl) bgmEl.currentTime = 0;                          // 默认 BGM 从头（播放在手势内由 requestLock/updateBgm 触发）
  if (bossEl) { bossEl.pause(); bossEl.currentTime = 0; }    // 战斗曲关闭
  bossMusicTempo = 0;
  bossMusicVol = 0;
  if (progressEl) { progressEl.pause(); progressEl.currentTime = 0; } // 进步曲关闭
  progressMusicOn = false;
  if (menuEl) { menuEl.pause(); menuEl.currentTime = 0; }   // 菜单曲复位
  menuMusicOn = false;
  menuMusicVol = 0;
  cheatMusicOn = false;                 // 作弊搞怪音乐复位
  cheatMusicTimer = 0;
  cheatMusicStep = 0;
  score = 0; kills = 0; playingTime = 0;
  if(document.body)document.body.classList.remove('combat-tips-read');
  runTookDamage = false;                // 新一局重置「完美无瑕」标志
  var endlessKit=FishEquipment.forTeam(INVENTORY.loadout,'red');
  deployEndlessKit(endlessKit);
  nadeCount = CFG.nadeStartCount;
  for (var gni = 0; gni < grenades.length; gni++) FishArt.disposeTree(grenades[gni].mesh);
  grenades = [];
  updateNadeHUD();
  for (var iti = 0; iti < items.length; iti++) FishArt.disposeTree(items[iti].mesh);
  items = [];
  itemTimer = rand(CFG.itemIntervalMin, CFG.itemIntervalMax) * envMul('supplyIntervalMul');
  resetCombo();   // 新一局连杀评级清零
  // 重置局内强化与成长（无尽模式技能独立：死亡重来/退出重进均不继承）
  upgrades = {
    dmg: 0, refund: 0, heal: 0, nade: 0, speed: 0,
    crit: 0, pierce: 0, nadedmg: 0, armorup: 0, vampire: 0,
  };
  upgradesAllMax = false;
  bossKillCount = 0;
  rewardOptions = null;
  rewardRoundsLeft = 0;
  enemyHpNow = 1;
  meleeAtkBonus = 0;
  rangedAtkBonus = 0;
  bossHpNext = CFG.bossHp;
  bossBallDmgNow = CFG.bossBallDamage;
  fishCapNow = CFG.fishCount;
  armorStacks = 0;
  armorTimer = CFG.armorInterval;
  updateArmorHUD();
  clearBossFx();                             // 清掉 Boss 出场演出特效
  if (boss) { removeEnemyVisual(boss); boss = null; }
  for (var bsi = 0; bsi < bossShots.length; bsi++) FishArt.disposeTree(bossShots[bsi].mesh);
  bossShots = [];
  bossTimer = CFG.bossInterval;
  bossMisses = 0;
  firstBossPending = true;   // 新一局首刷必出
  hideBossBar();
  updateAmmoHUD();
  player.hp = CFG.maxHp;
  player.pos.set(CFG.spawnPoint[0], 0, CFG.spawnPoint[1]);
  player.velY = 0; player.onGround = true;
  crouchT = 0;
  player.yaw = 0; player.pitch = 0;
  hurtCd = 0; shootCd = 0; fireHeld = false;cancelSniperCycle();
  // 清空上一局全部怪（不继承成长状态）；波次系统会重新开始第 1 波
  for (var i = 0; i < enemies.length; i++) removeEnemyVisual(enemies[i]);
  enemies = [];
  wave = { number: 0, state: 'prepare', timer: 0, total: 0 };
  stageShown = 1;
  fishSpawned = false;
  if (!toMenu && activeWorldMode === 'pvp') buildEnvironment('endless');
  applyEnvTheme(0, false);             // 环境复位到晴日沙漠
  if (!toMenu && envBuilt) { spawnRandomCovers(); buildMiniMap(); }
  if (!toMenu) {ensurePlayerCharacter();equipHeadgear(player,localCharacter,endlessKit.helmet,endlessKit.goggles,endlessKit.skin,endlessKit.chest);}
  if (!toMenu) ensureFishSpawned();      // 回主菜单时不生成敌人（世界随后即被卸载）
  // 清空上一局遗留的投射物与特效 —— 否则新一局开局会被上一局的子弹打中（看起来像"敌人没消失"）
  for (var k = 0; k < fishBullets.length; k++) scene.remove(fishBullets[k].mesh);
  fishBullets = [];
  for (var w = 0; w < swordWaves.length; w++) {
    scene.remove(swordWaves[w].mesh);
    swordWaves[w].mat.dispose();
    if (swordWaves[w].matInner) swordWaves[w].matInner.dispose();
  }
  swordWaves = [];
  if(combatFx)combatFx.clear();
  // 关闭自爆鱼红屏警告 + 收起成就弹窗
  bomberWarnOn = false;
  if (dom.bomberWarn) dom.bomberWarn.style.opacity = '0';
  var achPopEl = document.getElementById('achievement-pop');
  if (achPopEl) { achPopEl.classList.remove('show'); achPopEl.classList.add('hidden'); }
  if (dom.damageFlash) dom.damageFlash.style.opacity = '0';
  if (particles && particles.data) {
    for (var pi = 0; pi < particles.data.length; pi++) {
      if (particles.data[pi]) particles.data[pi].life = 0;
      particles.alpha[pi] = 0;   // 残留粒子立即清空
    }
  }
  if(particles)particles.mesh.geometry.attributes.aAlpha.needsUpdate=true;
  syncCamera();
  updateHUD();
  hideAllOverlays();
  if (toMenu) {
    state = 'menu';
    unloadGameScene();                   // 回主菜单：卸载整个游戏场景（真正释放，不是只隐藏）
    showOverlay('menu');
    if (document.exitPointerLock) document.exitPointerLock();
    return;
  }
  if (lockMode === 'fallback') {
    state = 'playing';
    showFallbackHint();
  } else {
    requestLockWithFallback();
  }
}

// ---------------------------------------------------------------- HUD / 覆盖层
var hudKey = '';
function updateHUD() {
  updateHelmetHUD();
  if (!dom.healthFill) return;
  var key = [player.hp, CFG.maxHp, score, kills, ammo.mag, ammo.reserve, currentWeapon, nadeCount].join('/');
  if (key === hudKey) return;
  hudKey = key;
  dom.healthFill.style.width = (player.hp / (gameMode==='pvp'?100:CFG.maxHp) * 100) + '%';
  dom.healthText.textContent = String(Math.ceil(player.hp));
  dom.healthFill.classList.toggle('low', player.hp <= 30);
  dom.scoreValue.textContent = String(score);
  dom.killsValue.textContent = String(kills);
  updateAmmoHUD();
  updateNadeHUD();
}

function showKillFeed() {
  if (!dom.killfeed) return;
  var div = document.createElement('div');
  div.className = 'kill-pop';
  div.textContent = '+10';
  dom.killfeed.appendChild(div);
  setTimeout(function () { if (div.parentNode) div.parentNode.removeChild(div); }, 1000);
}

/** 暴击飘字（比普通击杀飘字更醒目，快速缩放） */
function showCritFeed(dmg) {
  if (!dom.killfeed) return;
  var div = document.createElement('div');
  div.className = 'crit-pop';
  div.textContent = '暴击 ' + dmg.toFixed(1);
  dom.killfeed.appendChild(div);
  setTimeout(function () { if (div.parentNode) div.parentNode.removeChild(div); }, 850);
}

function flashCrosshair() {
  if (!dom.crosshair) return;
  dom.crosshair.classList.add('hit-hit');
  if (crosshairTimer) clearTimeout(crosshairTimer);
  crosshairTimer = setTimeout(function () { dom.crosshair.classList.remove('hit-hit'); }, 90);
}

function showOverlay(which) {
  pointerGateActive=false;var pointerOverlay=document.getElementById('pointer-overlay');if(pointerOverlay)pointerOverlay.classList.add('hidden');
  clearWeaponPickup();
  releaseGameplayInput();
  if(which==='menu')state='menu';
  if(['level','map','story','roomlist','createroom','room','inventory'].indexOf(which)>=0)state='levelSelect';
  if(document.body)document.body.classList.add('combat-suspended');
  if (which === 'menu') refreshBestRecords();   // 每次回到主菜单都刷新「历史最佳」
  dom.menuOverlay.classList.toggle('hidden', which !== 'menu');
  dom.pauseOverlay.classList.toggle('hidden', which !== 'pause');
  dom.gameoverOverlay.classList.toggle('hidden', which !== 'gameover');
  dom.levelOverlay.classList.toggle('hidden', which !== 'level');
  if (dom.rewardOverlay) dom.rewardOverlay.classList.toggle('hidden', which !== 'reward');
  if (dom.victoryOverlay) dom.victoryOverlay.classList.toggle('hidden', which !== 'victory');
  if (dom.skillsOverlay) dom.skillsOverlay.classList.toggle('hidden', which !== 'skills');
  if (dom.settingsOverlay) dom.settingsOverlay.classList.toggle('hidden', which !== 'settings');
  if (dom.achievementsOverlay) dom.achievementsOverlay.classList.toggle('hidden', which !== 'achievements');
  if (dom.quitOverlay) dom.quitOverlay.classList.toggle('hidden', which !== 'quit');
  // 大厅新增界面：地图选择 / 房间列表 / 创建房间 / 房间等待
  [['map', 'map-overlay'], ['roomlist', 'roomlist-overlay'],
   ['createroom', 'createroom-overlay'], ['room', 'room-overlay'],
   ['inventory', 'inventory-overlay'],['story','story-overlay']].forEach(function (pair) {
    var el = document.getElementById(pair[1]);
    if (el) el.classList.toggle('hidden', which !== pair[0]);
  });
  if(window.FishUI)FishUI.show(which);
}
function hideAllOverlays() {
  var picker=document.getElementById('inv-slot-dialog');if(picker&&picker.open)picker.close();
  pointerGateActive=false;
  if(window.FishUI)FishUI.dismiss();
  if(document.body)document.body.classList.remove('combat-suspended');
  ['map-overlay', 'roomlist-overlay', 'createroom-overlay', 'room-overlay', 'inventory-overlay', 'story-overlay', 'story-result', 'pointer-overlay'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  dom.menuOverlay.classList.add('hidden');
  dom.pauseOverlay.classList.add('hidden');
  dom.gameoverOverlay.classList.add('hidden');
  dom.levelOverlay.classList.add('hidden');
  if (dom.rewardOverlay) dom.rewardOverlay.classList.add('hidden');
  if (dom.victoryOverlay) dom.victoryOverlay.classList.add('hidden');
  if (dom.skillsOverlay) dom.skillsOverlay.classList.add('hidden');
  if (dom.settingsOverlay) dom.settingsOverlay.classList.add('hidden');
  if (dom.achievementsOverlay) dom.achievementsOverlay.classList.add('hidden');
  if (dom.quitOverlay) dom.quitOverlay.classList.add('hidden');
}

// ---------------------------------------------------------------- 成就一览界面
function renderAchievements() {
  var grid = document.getElementById('ach-grid');
  if (!grid) return;
  var html = '', unlocked = 0, total = 0;
  for (var id in ACHIEVEMENTS) {
    if (!ACHIEVEMENTS.hasOwnProperty(id)) continue;
    total++;
    var def = ACHIEVEMENTS[id];
    var got = !!save.achievements[id];
    if (got) unlocked++;
    html += '<div class="ach-card ' + (got ? 'unlocked' : 'locked') + '">' +
      '<div class="ach-ico">' + def.ico + '</div>' +
      '<div class="ach-body">' +
        '<div class="ach-name">' + def.name + '</div>' +
        '<div class="ach-desc">' + def.desc + '</div>' +
      '</div>' +
      '<div class="ach-state">' + (got ? '✓' : '🔒') + '</div>' +
    '</div>';
  }
  grid.innerHTML = html;
  var prog = document.getElementById('ach-progress');
  if (prog) prog.textContent = '已解锁 ' + unlocked + ' / ' + total;
}

// 记录打开成就前所在的界面，关闭时原路返回（大厅 → 大厅，主菜单 → 主菜单）
var achievementsReturnState = 'menu';

function openAchievements() {
  if (state !== 'achievements') achievementsReturnState = state;
  renderAchievements();
  state = 'achievements';
  hideAllOverlays();
  showOverlay('achievements');
  if (document.exitPointerLock) document.exitPointerLock();
}

function closeAchievements() {
  if (achievementsReturnState === 'levelSelect') {
    state = 'levelSelect';
    showLevelSelect();
  } else {
    state = 'menu';
    showOverlay('menu');
  }
}

/** 清空全部本地数据：成就 / 跨局统计 / 最佳记录（设置与解锁标志保留） */
function wipeLocalData() {
  if (!window.confirm('确定清空成就、游玩记录与最佳成绩吗？此操作不可撤销（设置会保留）。')) return;
  save.achievements = {};
  save.stats = { totalKills: 0, totalBoss: 0, totalGames: 0 };
  save.bestScore = 0; save.bestTime = 0; save.bestCombo = -1;
  save.bestWave = 0; save.bestStage = 1; save.bestBoss = 0;
  persistSave();
  refreshBestRecords();
  if (dom.achievementsOverlay && !dom.achievementsOverlay.classList.contains('hidden')) renderAchievements();
  showNotice('本地数据已清空');
}

function resetAchievements() {
  if (!window.confirm('确定要清空全部成就记录吗？此操作不可撤销。')) return;
  save.achievements = {};
  persistSave();
  renderAchievements();
}

// ---------------------------------------------------------------- 退出游戏
function quitGame() {
  resetGameoverMusic();PVP.resultWin=null;
  hideAllOverlays();
  state = 'quit';
  showOverlay('quit');
  if (bgmEl) bgmEl.pause();
  if (bossEl) bossEl.pause();
  if (menuEl) menuEl.pause();
  if (progressEl) progressEl.pause();
  // 浏览器一般只允许关闭脚本打开的窗口；失败时停留在告别画面，玩家可自行关闭标签页
  try { window.close(); } catch (e) {}
  setTimeout(function () { try { window.close(); } catch (e) {} }, 350);
}

// ---------------------------------------------------------------- 设置面板
var settingsReturnState = 'menu';    // 关闭设置后回到哪个界面
function canChangeAtmosphere(){return state==='settings'&&settingsReturnState==='levelSelect'&&!envBuilt&&!PVP.active&&!sceneLoadPending;}
function changeAtmosphere(fog){
  if(!canChangeAtmosphere()){renderSettingsUI();return false;}
  save.settings.volumetricFog=!!fog;
  persistSave();applySettings();renderSettingsUI();return true;
}

function openSettings() {
  if (state !== 'settings') settingsReturnState = state;
  state = 'settings';
  renderSettingsUI();
  hideAllOverlays();
  showOverlay('settings');
  if (document.exitPointerLock) document.exitPointerLock();
}

function closeSettings() {
  hideAllOverlays();
  if (settingsReturnState === 'playing') {
    state = 'playing';
    requestLockWithFallback();
  } else if (settingsReturnState === 'paused') {
    state = 'paused';
    showOverlay('pause');
  } else if (settingsReturnState === 'gameover') {
    state = 'gameover';
    showOverlay('gameover');
  } else if (settingsReturnState === 'levelSelect') {
    // 从游戏大厅打开的设置，关闭后回到大厅而不是主菜单
    state = 'levelSelect';
    showLevelSelect();
  } else {
    state = 'menu';
    showOverlay('menu');
  }
}

/** 把当前设置填回面板控件 */
function renderSettingsUI() {
  var s = save.settings;
  function setRange(id, val) {
    var el = document.getElementById(id);
    if (el) el.value = String(Math.round(val * 100));
    var lab = document.getElementById(id + '-val');
    if (lab) lab.textContent = Math.round(val * 100) + '%';
  }
  setRange('set-bgm', s.bgm);
  setRange('set-boss', s.boss);
  setRange('set-menu', s.menu);
  setRange('set-sfx', s.sfx);
  setRange('set-sens', s.sens);
  setRange('set-markers',s.markerOpacity);
  var motion=document.getElementById('set-motion');if(motion)motion.checked=s.uiMotion;
  var p = document.getElementById('set-particles'); if (p) p.checked = !!s.particles;
  var sh = document.getElementById('set-shadow'); if (sh) sh.checked = !!s.shadow;
  var cb = document.getElementById('set-colorblind'); if (cb) cb.checked = !!s.colorblind;
  var df = document.getElementById('set-difficulty');
  if (df) df.value = (s.difficulty && DIFFICULTY[s.difficulty]) ? s.difficulty : 'normal';
  var editable=canChangeAtmosphere(),group=document.getElementById('set-visual-group');if(group)group.disabled=!editable;
  var fog=document.getElementById('set-volume-fog');if(fog){fog.checked=!!s.volumetricFog;fog.disabled=!editable;}
  var hint=document.getElementById('set-visual-hint');if(hint)hint.textContent=editable?'体积雾设置自动保存，进入场景后生效。':envBuilt||PVP.active?'对局中体积雾设置已锁定，请返回大厅调整。':'体积雾可在游戏大厅的设置中调整。';
}

/** 绑定设置控件（实时生效 + 自动保存） */
function bindSettingsInputs() {
  function bindRange(id, key) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', function () {
      save.settings[key] = Number(el.value) / 100;
      var lab = document.getElementById(id + '-val');
      if (lab) lab.textContent = el.value + '%';
      persistSave();
      applySettings();
    });
  }
  bindRange('set-bgm', 'bgm');
  bindRange('set-boss', 'boss');
  bindRange('set-menu', 'menu');
  bindRange('set-sfx', 'sfx');
  bindRange('set-sens', 'sens');
  bindRange('set-markers','markerOpacity');
  function bindCheck(id, key) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', function () {
      save.settings[key] = !!el.checked;
      persistSave();
      applySettings();
    });
  }
  bindCheck('set-particles', 'particles');
  bindCheck('set-motion','uiMotion');
  bindCheck('set-shadow', 'shadow');
  bindCheck('set-colorblind', 'colorblind');
  var fogInput=document.getElementById('set-volume-fog');if(fogInput)fogInput.addEventListener('change',function(){changeAtmosphere(fogInput.checked);});
  // 难度分级（N12）：切换立即保存，下一局生效（敌人伤害与补给频率）
  var dfEl = document.getElementById('set-difficulty');
  if (dfEl) {
    dfEl.addEventListener('change', function () {
      save.settings.difficulty = DIFFICULTY[dfEl.value] ? dfEl.value : 'normal';
      persistSave();
      var d = difficultyNow();
      showNotice('难度：' + d.name + '（敌人伤害 ×' + d.enemyDmg + ' · 补给 ×' + d.supplyMul + '）');
    });
  }
}

// ---------------------------------------------------------------- 玩家仓库
// Each faction owns an independent kit; endless uses the red kit.
var INVENTORY={tab:'weapon',category:'all',selected:null,editTeam:'blue',loadout:FishEquipment.normalize()};
var INV_STORE_KEY='bff_loadout_v1';
function invLoad(){try{if(typeof localStorage!=='undefined'){var raw=localStorage.getItem(INV_STORE_KEY);INVENTORY.loadout=FishEquipment.normalize(raw?JSON.parse(raw):{});if(raw&&raw!==JSON.stringify(INVENTORY.loadout))invSave();}}catch(e){INVENTORY.loadout=FishEquipment.normalize();}}
function invSave(){INVENTORY.loadout=FishEquipment.normalize(INVENTORY.loadout);try{localStorage.setItem(INV_STORE_KEY,JSON.stringify(INVENTORY.loadout));}catch(e){}}
function showInventory(slotId){
  state='levelSelect';hideAllOverlays();INVENTORY.selected=null;INVENTORY.editTeam=INVENTORY.loadout.team;
  var status=document.getElementById('inv-save-status');if(status)status.textContent='';
  var slot=FishEquipment.slots.find(function(it){return it.id===slotId;});
  if(slot){
    INVENTORY.tab=slot.id==='skin'?'skin':'weapon';INVENTORY.category=slot.id==='head'?'helmet':slot.id==='skin'?'all':slot.id;
    INVENTORY.selected=invSlotItem(INVENTORY.editTeam,slot.id);
  }
  renderInventory();showOverlay('inventory');
  if(slot)openInvSlot(INVENTORY.editTeam,slot);
}
function invSkinImage(id){
 if(id==='deepseek')return 'assets/ui-art/equipment/deepseek.png';
 if(id==='claude_fake')return 'assets/ui-art/equipment/claude_fake.png';
 if(id==='claude_true')return 'assets/ui-art/equipment/claude_true.png';
 if(id==='gpt')return 'assets/ui-art/equipment/gpt.png';
 var previews={kimi:'kimi.jpg',grok:'grok.jpg',gemini:'gemini.jpg',qwen:'qwen.jpg'};
 return previews[id]?'assets/ui-art/character-previews/'+previews[id]:'';
}
function invWeaponImage(id){return ['rifle','lmg','sniper','pistol','fishpistol','knife','grenade'].indexOf(id)>=0?'assets/ui-art/weapons/'+id+'.png':['iron-rice-bowl','tactical-goggles','white-dragon'].indexOf(id)>=0?'assets/ui-art/equipment/'+id+'.png':'';}
function invItems(){return INVENTORY.tab==='skin'?FishEquipment.characters:FishEquipment.list(INVENTORY.category).map(function(it){return Object.assign({},it,{def:PVP_WEAPON_DEFS[it.id]&&!PVP_WEAPON_DEFS[it.id].melee?PVP_WEAPON_DEFS[it.id]:null});});}
function invEquipped(it,team){return !it.readOnly&&(it.slot==='skin'?INVENTORY.loadout.skins[it.team]===it.id:FishEquipment.forTeam(INVENTORY.loadout,team||INVENTORY.editTeam)[it.slot]===it.id);}
function invTeamName(team){return team==='red'?'红方':'蓝方';}
function invSlotItem(team,slot){var kit=FishEquipment.forTeam(INVENTORY.loadout,team);return slot==='skin'?kit.skin:slot==='head'?(kit.goggles||kit.helmet):kit[slot];}
function invApply(team,slot,id){
  INVENTORY.loadout=FishEquipment.equip(INVENTORY.loadout,team,slot,id);invSave();
  if(id&&invItems().some(function(item){return item.id===id;}))INVENTORY.selected=id;
  renderInventory();refreshLobbyInfo();
  var item=(slot==='skin'?FishEquipment.characters:FishEquipment.items).find(function(it){return it.id===id;});
  var status=document.getElementById('inv-save-status');
  if(status)status.textContent=invTeamName(team)+'已保存 · '+(item?item.name:slot==='chest'?'已卸下胸部装备':'已卸下头部装备');
}
function renderInvTeamLoadouts(){
 var host=document.getElementById('inv-team-loadouts');if(!host)return;host.innerHTML='';
 var heading=document.createElement('div');heading.className='inv-kits-heading';heading.innerHTML='<div><small>LOADOUTS</small><h2>出战配置</h2></div><span>点击槽位更换 · 自动保存</span>';host.appendChild(heading);
 ['red','blue'].forEach(function(team){
  var column=document.createElement('section');column.className='inv-team-column inv-team-'+team;column.setAttribute('aria-labelledby','inv-kit-title-'+team);
  column.innerHTML='<header><span class="inv-team-dot"></span><h3 id="inv-kit-title-'+team+'">作为'+invTeamName(team)+'时</h3><small>'+(team===INVENTORY.loadout.team?'当前出战阵营':'独立配置')+'</small></header>';
  FishEquipment.slots.forEach(function(slot){
   var id=invSlotItem(team,slot.id),it=(slot.id==='skin'?FishEquipment.characters:FishEquipment.items).find(function(it){return it.id===id;});
   var img=slot.id==='skin'?invSkinImage(id):invWeaponImage(id),button=document.createElement('button');button.id='inv-slot-'+team+'-'+slot.id;button.className='inv-loadout-slot'+(slot.id==='skin'?' inv-character-slot':'');button.disabled=!!slot.readOnly;
   var name=it?it.name:slot.id==='head'||slot.id==='chest'?'未佩戴':'局内拾取';
   button.setAttribute('aria-label',invTeamName(team)+' · '+slot.name+' · '+name+(slot.readOnly?'':' · 点击更换'));
   if(!slot.readOnly){button.setAttribute('aria-haspopup','dialog');button.onclick=function(){openInvSlot(team,slot);};}
   var hint=slot.readOnly?(slot.id==='grenade'?'对战每次部署 1 枚':'无尽模式局内拾取'):slot.id==='chest'?(id?(INVENTORY.loadout.skins[team]==='gpt'?'白龙专属加成':'主武器 +1 匣 · 副武器 +3 匣'):'点击选择弹挂'):slot.id==='head'?'头盔 / 护目镜二选一':slot.id==='skin'?'点击切换角色':FishWeapons.ammoName(id)||'刀刃接触判定';
   button.innerHTML='<span class="inv-slot-label">'+(slot.key?'<kbd>'+slot.key+'</kbd>':'')+slot.name+'</span><div class="inv-slot-value">'+(img?'<img src="'+img+'" alt="" loading="lazy">':'<span class="inv-slot-placeholder" aria-hidden="true">'+(slot.id==='head'||slot.id==='chest'?'+':slot.id==='grenade'?'◉':'◇')+'</span>')+'<b>'+name+'</b>'+(slot.readOnly?'':'<span class="inv-slot-chevron" aria-hidden="true">›</span>')+'</div><small>'+hint+'</small>';
   column.appendChild(button);
  });host.appendChild(column);
 });
}
function openInvSlot(team,slot){
 if(slot.readOnly)return;INVENTORY.editTeam=team;
 var dialog=document.getElementById('inv-slot-dialog'),choices=document.getElementById('inv-slot-choices'),current=invSlotItem(team,slot.id),origin='inv-slot-'+team+'-'+slot.id;
 dialog.dataset.team=team;document.getElementById('inv-slot-team').textContent='作为'+invTeamName(team)+'时的配置';document.getElementById('inv-slot-title').textContent='选择'+slot.name;
 document.getElementById('inv-slot-note').textContent=slot.id==='head'?'头盔与护目镜共用一个位置，选择后自动替换。':slot.id==='skin'?'仅显示该阵营已开放的角色。':'仅显示当前仓库中适用于此位置的装备。';
 var fitting=FishEquipment.forTeam(INVENTORY.loadout,team);
 if(slot.id==='chest')document.getElementById('inv-slot-note').textContent='独立胸部装备 · 可与头盔或护目镜同时佩戴';
 choices.innerHTML='';var available=FishEquipment.choices(slot.id,team).slice();if(slot.id==='chest')available.unshift({id:null,name:'不佩戴',desc:'卸下弹挂，恢复基础备弹与换弹速度。'});if(slot.id==='head')available.unshift({id:null,name:'不佩戴',desc:'清空此阵营的头部装备位。'});
 available.forEach(function(it){
  var button=document.createElement('button'),img=slot.id==='skin'?invSkinImage(it.id):invWeaponImage(it.id),selected=current===it.id,def=PVP_WEAPON_DEFS[it.id];
  button.className='inv-choice'+(selected?' is-equipped':'');button.dataset.item=it.id||'none';button.setAttribute('aria-pressed',String(selected));
  button.innerHTML=(img?'<img src="'+img+'" alt="">':'<div class="inv-choice-empty" aria-hidden="true">—</div>')+'<h3>'+it.name+'</h3>'+(def&&!def.melee?'<div class="inv-choice-ammo">'+FishWeapons.ammoName(it.id)+' · 弹匣 '+def.magSize+' 发</div>':'')+'<p>'+(it.id===FishEquipment.chestId?chestSummary(fitting):it.desc)+'</p><span class="inv-choice-action">'+(selected?'当前已装配':'选择并装配')+'</span>';
  if(def&&!def.melee){
    var specs=document.createElement('div');specs.className='inv-choice-specs';
    [['单发伤害',def.damage],['射速 / 分',Math.round(60/def.shootInterval)],['换弹 / 秒',+FishEquipment.reloadSeconds(def,fitting.chest,fitting.skin).toFixed(2)]].forEach(function(pair){
      var stat=document.createElement('span'),value=document.createElement('b');stat.textContent=pair[0];value.textContent=pair[1];stat.appendChild(value);specs.appendChild(stat);
    });
    button.insertBefore(specs,button.querySelector('p'));
  }
  button.onclick=function(){dialog.close();invApply(team,slot.id,it.id);var target=document.getElementById(origin);if(target)target.focus({preventScroll:true});};choices.appendChild(button);
 });
 document.getElementById('inv-slot-close').onclick=function(){dialog.close();};
 dialog.onclick=function(ev){if(ev.target===dialog){var r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();}};
 dialog.onclose=function(){var target=document.getElementById(origin);if(target)target.focus({preventScroll:true});};
 dialog.showModal();var selected=choices.querySelector('.is-equipped');if(selected)selected.focus({preventScroll:true});
}
function chestSummary(kit){
  var a=FishEquipment.extraMags(FishEquipment.chestId,kit.skin,'primary'),b=FishEquipment.extraMags(FishEquipment.chestId,kit.skin,'secondary');
  return '主武器 +'+a+' 匣（'+(PVP_WEAPON_DEFS[kit.primary].magSize*a)+' 发），副武器 +'+b+' 匣（'+(PVP_WEAPON_DEFS[kit.secondary].magSize*b)+' 发）。'+(kit.skin==='gpt'?'白龙专属 · 换弹速度 +60%，胸腹和骨盆减伤 30%。':'当前角色只增加备弹。');
}
function invCategoryName(it){if(it.slot==='skin')return '角色形象';var c=FishEquipment.categories.filter(function(c){return c[0]===(it.slot==='goggles'?'helmet':it.slot);})[0];return c?c[1]:'';}
function renderInventory(){
 var focusId=document.activeElement&&document.activeElement.id,lo=INVENTORY.loadout,bar=document.getElementById('inv-loadout');
 var teamSummary=FishEquipment.characterPreviewGroups.map(function(group){var character=FishEquipment.characters.find(function(c){return c.id===lo.skins[group.id];});return '<span class="lo-tag">'+(group.id==='red'?'红方':'蓝方')+'</span><b>'+escapeUiText(character.name)+'</b>';}).join('');
 if(bar)bar.innerHTML=teamSummary;
 document.querySelectorAll('.inv-tab').forEach(function(tab){var active=tab.getAttribute('data-tab')===INVENTORY.tab;tab.classList.toggle('active',active);tab.setAttribute('aria-pressed',String(active));});
 var filters=document.getElementById('inv-filters');
 if(filters){filters.classList.toggle('hidden',INVENTORY.tab==='skin');filters.innerHTML='';FishEquipment.categories.forEach(function(c){
  var button=document.createElement('button');button.id='inv-filter-'+c[0];button.className='inv-filter'+(INVENTORY.category===c[0]?' active':'');button.textContent=c[1];button.setAttribute('aria-pressed',String(INVENTORY.category===c[0]));
  button.onclick=function(){INVENTORY.category=c[0];INVENTORY.selected=null;renderInventory();};filters.appendChild(button);
 });}
 var grid=document.getElementById('inv-grid');if(!grid)return;var items=invItems();
 var catalogKey=INVENTORY.tab+'/'+INVENTORY.category,scroll=grid.dataset.catalog===catalogKey?grid.scrollTop:0;grid.dataset.catalog=catalogKey;
 if(!items.some(function(it){return it.id===INVENTORY.selected&&it.available!==false;}))INVENTORY.selected=items.length?items[0].id:null;
 grid.innerHTML='';grid.classList.toggle('character-grid',INVENTORY.tab==='skin');
 var cardHosts={};
 if(INVENTORY.tab==='skin'){
  var note=document.createElement('p');note.className='inv-faction-note';note.textContent='红蓝角色分别装配 · 对战随出战阵营使用 · 无尽使用红方角色';grid.appendChild(note);
  FishEquipment.characterPreviewGroups.forEach(function(group){
   var section=document.createElement('section');section.className='inv-faction inv-faction-'+group.id;section.id='inv-faction-'+group.id;
   section.setAttribute('aria-labelledby','inv-faction-title-'+group.id);
   section.innerHTML='<div class="inv-faction-heading"><h3 id="inv-faction-title-'+group.id+'">'+group.name+'</h3><span>'+group.characters.length+' 位角色</span></div>';
   var cards=document.createElement('div');cards.className='inv-faction-cards';section.appendChild(cards);grid.appendChild(section);
   group.characters.forEach(function(id){cardHosts[id]=cards;});
  });
  var catalog=items;items=[];FishEquipment.characterPreviewGroups.forEach(function(group){group.characters.forEach(function(id){var item=catalog.find(function(it){return it.id===id;});if(item)items.push(item);});});
 }
 items.forEach(function(it){
  var eq=invEquipped(it),future=it.available===false,d=document.createElement('button');d.id='inv-item-'+it.id;
  d.className='inv-item'+(eq?' equipped':'')+(INVENTORY.selected===it.id?' selected':'')+(future?' coming-soon':'');d.disabled=future;d.setAttribute('aria-pressed',String(INVENTORY.selected===it.id));
  var img=it.slot==='skin'?invSkinImage(it.id):invWeaponImage(it.id),preview;
  if(future)preview='<div class="ii-thumb ii-future"><img src="'+img+'" alt="'+it.name+' · 敬请期待" loading="lazy"><span>敬请期待</span></div>';
  else if(img)preview='<div class="ii-thumb"><img src="'+img+'" alt="'+it.name+'" loading="lazy"></div>';
  else preview='<div class="ii-thumb ii-symbol" aria-hidden="true">'+(it.slot==='grenade'?'◉':'⬡')+'</div>';
  var stats=it.def?'<span class="ii-cartridge">'+FishWeapons.ammoName(it.id)+'</span><span>伤害 <b>'+it.def.damage+'</b></span><span>弹匣 <b>'+it.def.magSize+'</b></span>':it.slot==='chest'?'<span>主副备弹 <b>增加</b></span><span>专属 <b>GPT娘</b></span>':it.slot==='goggles'?'<span>头部减伤 <b>20%</b></span><span>耐久 <b>4 次</b></span>':it.slot==='helmet'?'<span>防护 <b>3 次</b></span><span>deepseek娘 <b>爆头免疫</b></span>':it.slot==='melee'?'<span>刃长 <b>49 cm</b></span>':it.readOnly?'<span>'+it.label+'</span>':'';
  var teams=it.readOnly?[]:it.slot==='skin'?(eq?[it.team]:[]):['red','blue'].filter(function(team){return invEquipped(it,team);});
  d.innerHTML=preview+'<div class="ii-name">'+it.name+'</div><div class="ii-badge">'+(future?'尚未开放':invCategoryName(it))+'</div>'+(stats?'<div class="ii-stats">'+stats+'</div>':'')+(teams.length?'<div class="ii-eq">'+teams.map(invTeamName).join(' / ')+'已装配</div>':'');
  if(!future)d.onclick=function(){INVENTORY.selected=it.id;renderInventory();};(cardHosts[it.id]||grid).appendChild(d);
 });
 renderInvDetail();renderInvTeamLoadouts();grid.scrollTop=scroll;var focused=focusId&&document.getElementById(focusId);if(focused&&focused.focus)focused.focus({preventScroll:true});
}
function renderInvDetail(){
 var host=document.getElementById('inv-detail');if(!host)return;var it=invItems().filter(function(x){return x.id===INVENTORY.selected;})[0];
 if(!it){host.innerHTML='<div class="inv-detail-empty">选择左侧物品查看详情</div>';return;}
 var rows='';function row(label,value){rows+='<div class="id-row"><span>'+label+'</span><b>'+value+'</b></div>';}
 if(it.def){row('弹药型号',FishWeapons.ammoName(it.id));row('伤害',it.def.damage);row('射速',Math.round(60/it.def.shootInterval)+' RPM');row('弹匣',it.def.magSize+' 发');row('基础换弹',+it.def.reloadTime.toFixed(2)+' 秒');if(it.id==='lmg')row('手持移速','90%');}
 if(it.slot==='chest'){row('GPT娘 · 主 / 副','+4 匣 / +4 匣');row('专属换弹速度','+60%');row('专属躯干减伤','30% · 胸腹和骨盆');row('其他角色 · 主 / 副','+1 匣 / +3 匣');}
 if(it.slot==='helmet'){row('标准防护','子弹爆头减伤 85%');row('专属加成','deepseek娘 / 伪·Claude娘免疫');row('耐久','3 次 · 第三次抵挡后脱落');row('补充','复活 / 新部署恢复');}
 if(it.slot==='goggles'){row('头部减伤','20%');row('耐久','4 次 · 复活恢复');row('侦察','真·Claude · 任意武器按 V');row('持续 / 冷却','3 秒 / 60 秒');row('装备位置','头部 · 与头盔互斥');}
 host.innerHTML='<div class="inv-detail-title"><div class="id-name">'+it.name+'</div><div class="id-type">'+invCategoryName(it)+'</div></div><p class="id-description">'+it.desc+'</p><div class="inv-stat-list">'+rows+'</div><div class="inv-equip-actions"></div>';
 var teams=it.slot==='skin'?[it.team]:[INVENTORY.editTeam,INVENTORY.editTeam==='red'?'blue':'red'];
 if(it.readOnly){host.querySelector('.inv-equip-actions').textContent=it.label;return;}
 teams.forEach(function(team,i){
  var eq=invEquipped(it,team),removable=it.slot==='helmet'||it.slot==='goggles'||it.slot==='chest',button=document.createElement('button');button.className='id-equip';button.id=i===0?'btn-inv-equip':'btn-inv-equip-other';button.dataset.team=team;button.disabled=it.available===false||(eq&&!removable);
  button.textContent=invTeamName(team)+' · '+(eq?(removable?'卸下装备':'已装配'):'装配');button.onclick=function(){invApply(team,removable&&it.slot!=='chest'?'head':it.slot,eq&&removable?null:it.id);var selected=document.getElementById('inv-item-'+it.id);if(selected)selected.focus({preventScroll:true});};host.querySelector('.inv-equip-actions').appendChild(button);
 });
}

/** 刷新大厅顶栏与右侧面板数据 */
function refreshLobbyInfo() {
  var avatar = document.getElementById('lobby-avatar');
  var shownSkin=INVENTORY.loadout.skins[INVENTORY.loadout.team],portrait=invSkinImage(shownSkin);
  if (avatar && portrait) {
    avatar.style.backgroundImage = 'url("' + portrait + '")';
  }
  var hero=document.getElementById('lobby-hero-img');if(hero&&portrait)hero.src=portrait;
  var skinName=document.getElementById('lobby-skin-name');if(skinName)PVP_SKIN_LIST.forEach(function(s){if(s.id===shownSkin)skinName.textContent=s.name;});
  document.querySelectorAll('[data-deploy-team]').forEach(function(el){el.value=INVENTORY.loadout.team;el.onchange=function(){INVENTORY.loadout.team=el.value==='red'?'red':'blue';invSave();refreshLobbyInfo();if(LOBBY.current)renderRoom();};});
  var kit=FishEquipment.forTeam(INVENTORY.loadout,INVENTORY.loadout.team);
  var teamTag=document.getElementById('lobby-kit-team');if(teamTag){teamTag.textContent=invTeamName(INVENTORY.loadout.team);teamTag.setAttribute('data-team',INVENTORY.loadout.team);}
  var head=document.getElementById('lobby-head'),gear=FishEquipment.items.find(function(it){return it.id===(kit.helmet||kit.goggles);});if(head)head.textContent=gear?gear.name:'未佩戴';
  var chest=document.getElementById('lobby-chest');if(chest)chest.textContent=kit.chest?'白龙·战术弹挂':'未佩戴';
  var progress=document.getElementById('lobby-story-progress');if(progress)progress.textContent=storyCaption();
  var primary=document.getElementById('lobby-primary');if(primary)primary.textContent=PVP_WEAPON_DEFS[kit.primary].name;
  var sidearm=document.getElementById('lobby-sidearm');if(sidearm)sidearm.textContent=(PVP_WEAPON_DEFS[kit.secondary]||PVP_WEAPON_DEFS.pistol).name;
  var nameEl = document.getElementById('lobby-name');
  if (nameEl) nameEl.textContent = '指挥官';
  var score = save.bestScore || 0, timeSec = save.bestTime || 0, combo = save.bestCombo;
  function fmt(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  var lvEl = document.getElementById('lobby-lv');
  if (lvEl) lvEl.textContent = String(1 + Math.floor(score / 5000));
  var bestEl = document.getElementById('lobby-best');
  if (bestEl) bestEl.textContent = String(score);
  var sb = document.getElementById('side-best-score');
  if (sb) sb.textContent = String(score);
  var st = document.getElementById('side-best-time');
  if (st) st.textContent = fmt(timeSec);
  var scEl = document.getElementById('side-best-combo');
  if (scEl) scEl.textContent = combo >= 0 ? (CFG.comboRanks[combo]||'—') : '—';
}

// 游戏大厅（模式选择）
function showLevelSelect() {
  state = 'levelSelect';
  hideAllOverlays();
  refreshLobbyInfo();
  showOverlay('level');
}

/** 剧情模式 HUD：隐藏战斗 HUD，显示叙事界面 */
function setStoryHud(on) {
  if (document.body) document.body.classList.toggle('story-mode', !!on);
  var ui=document.getElementById('story-hud');if(ui)ui.hidden=!on;
}

/** Shoulder boom uses the same solid geometry as movement; no camera through walls. */
var storyShoulder=1,storyShoulderTarget=1;
var shoulderFocus=new THREE.Vector3(),shoulderBoom=new THREE.Vector3(),shoulderForward=new THREE.Vector3();
function syncStoryCamera(){
  var focus=shoulderFocus.copy(player.pos);focus.y+=1.25-crouchT*.28;
  var pitch=clamp(player.pitch,-.85,.55),yaw=player.yaw;
  var lateral=storyShoulder*.9,offset=shoulderBoom.set(Math.sin(yaw)*Math.cos(pitch)*3.5+Math.cos(yaw)*lateral,-Math.sin(pitch)*3.5+.4,Math.cos(yaw)*Math.cos(pitch)*3.5-Math.sin(yaw)*lateral);
  var length=offset.length(),direction=offset.normalize();
  var safe=FishHitboxes.wallDistance(focus,direction,storyHome.cameraSolids,length,.18);
  camera.position.copy(focus).addScaledVector(direction,Math.max(.02,Math.min(length,safe-.035)));
  var forward=shoulderForward.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  focus.addScaledVector(forward,3);focus.x+=Math.cos(yaw)*storyShoulder*.65;focus.z-=Math.sin(yaw)*storyShoulder*.65;camera.lookAt(focus);
}
function loadStoryAudio(){
  if(storyAudioPending)return storyAudioPending;
  storyAudioPending=new Promise(function(resolve){var script=document.createElement('script');script.src='assets/sfx/story-act1-bank.js';script.onload=function(){script.remove();resolve();};script.onerror=function(){script.remove();storyAudioPending=null;resolve();};document.head.appendChild(script);});
  return storyAudioPending;
}

function storyCaption(){
  var s=save.story,info=s.checkpoint&&FishStoryKit.info(s.checkpoint.step);
  return info?'第'+['一','二','三'][info[1]-1]+'幕 · 继续 '+info[2]:s.completed?'第一章已完成 · 可重玩':'第一幕 · 失真的求救';
}
function showStorySelect(){
  setStoryHud(false);state='levelSelect';hideAllOverlays();showOverlay('story');
  var saved=save.story,info=saved.checkpoint&&FishStoryKit.info(saved.checkpoint.step);
  for(var i=1;i<=3;i++){
    var button=document.getElementById('btn-story-'+i),resume=!!info&&info[1]===i;
    button.disabled=i>saved.unlocked;
    button.classList.toggle('resume',resume);
    button.querySelector('.map-play').textContent=button.disabled?'完成第'+['一','二'][i-2]+'幕后解锁':resume?'继续 · '+info[2]+' →':(i<saved.unlocked||saved.completed?'重玩':'进入')+'第'+['一','二','三'][i-1]+'幕 →';
  }
  document.getElementById('btn-story-reset').hidden=!info;
}
function startStoryStage(stageId,replay){
  if(sceneLoadPending)return;
  var act=Number(stageId.slice(-1)),saved=save.story.checkpoint;
  if(!(act>=1&&act<=save.story.unlocked))return;
  var resume=!replay&&saved&&FishStoryKit.info(saved.step)[1]===act?saved:null;
  restartGame(true);storyStageId=stageId;storyShoulder=storyShoulderTarget=1;gameMode='story';
  loadGameWorld(function(){
    enterGameWorld();hideAllOverlays();gun.group.visible=false;player.hp=CFG.maxHp;
    setStoryHud(true);
    storyRuntime=FishStoryAct1.create({
      home:storyHome,scene:scene,obstacles:obstacles,player:player,camera:camera,ui:document.getElementById('story-hud'),
      act:act,resume:resume,defs:WEAPONS,crouched:function(){return crouchT>.5;},keys:function(){return keys;},
      resetMotion:function(){releaseGameplayInput();crouchT=0;player.motion.set(0,0,0);if(localCharacter)localCharacter.reset();},
      release:releaseGameplayInput,
      pointer:function(lock){
        if(!lock){if(isPointerLocked()&&document.exitPointerLock)document.exitPointerLock();}
        else if(state==='playing')requestLockWithFallback();
      },
      voice:function(key,position){var voice=getVoices();if(voice)voice.play([key],position,1,false);},
      clearVoice:function(){if(voices)voices.clear();},
      sound:function(id,arg){if(Sfx[id])return Sfx[id](arg);},
      gear:function(h,c){equipHeadgear(player,localCharacter,h===FishEquipment.helmetId?h:null,h===FishEquipment.gogglesId?h:null,'deepseek',c);},
      stopAttack:cancelPlayerMelee,
      attack:function(id){
        if(id==='knife'){viewCharacter.startAttack(false);localCharacter.startAttack(false);return;}
        playSfx(WEAPONS[id].key==='1'?'rifleShot':'pistolShot',.5);
        viewCharacter.fire();localCharacter.fire();
      },
      checkpoint:function(snapshot){
        var s=save.story;s.checkpoint=snapshot;s.unlocked=Math.max(s.unlocked,FishStoryKit.info(snapshot.step)[1]);s.act1Complete=s.unlocked>=2;persistSave();
      },
      complete:function(result){
        var s=save.story;s.completed=true;s.checkpoint=null;s.bestTime=s.bestTime?Math.min(s.bestTime,result.seconds):result.seconds;persistSave();
        releaseGameplayInput();if(voices)voices.clear();state='storyComplete';storyRuntime.motor(false);setStoryHud(false);
        document.getElementById('works-ending').textContent=result.ending;
        document.getElementById('story-result-detail').textContent='行动用时 '+Math.floor(result.seconds/60)+' 分 '+result.seconds%60+' 秒　 /　 警报 '+result.alarms+' 次　 /　 回收 '+result.items+' 类物资';
        document.getElementById('story-result').classList.remove('hidden');if(document.exitPointerLock&&isPointerLocked())document.exitPointerLock();
      }
    });
    syncLocalCharacter(0);syncCamera();storyRuntime.project();
  },'story');
}

function updateStoryView(){
  var s=storyRuntime.state,w=s.bag.held,show=storyFirst()&&s.modal!=='dialog'&&w!=='unarmed';
  gun.group.visible=show;
  if(!show)return;
  var reload=s.reload?Math.sin(Math.PI*s.reload/WEAPONS[w].reloadTime):0;
  var bob=player.onGround?Math.min(1,Math.hypot(player.motion.x,player.motion.z)/3):0;
  gun.group.position.set(.28+reload*.08,(w==='knife'?-.22:-.27)+Math.sin(time*9)*.009*bob-reload*.11-s.swapping*.74,(w==='knife'?-.48:-.55)+s.recoil+reload*.08);
  gun.group.rotation.set(s.recoil*.65-reload*.25,reload*.28,-reload*.45-s.swapping*.93);
  gun.flashMesh.visible=s.flash>0;gun.light.intensity=s.flash*55;
}

// 真实锁定状态（不能用 state 判定：state 要等 pointerlockchange 事件才更新，
// 而事件到达时机不确定，早期版本因此把"其实能锁定"的情况误判为不支持）
function isPointerLocked() {
  return document.pointerLockElement === dom.canvas;
}

// Fullscreen 必须在点击进入/继续的用户手势内发起，不能等异步地图载入结束再请求。
// 只捕获游戏用键，不额外锁定 Esc / Alt / Meta / 功能键；系统保留组合键由平台决定。
var fullscreenPending = null, hadFullscreen = false, pauseAfterLoad = false;
var keyboardLockState = 'idle', keyboardLockEpoch = 0, pointerRequestPending = false, pointerRequestEpoch=0, pointerGateActive=false;
var GAME_KEYS = ['KeyW','KeyA','KeyS','KeyD','KeyR','KeyG','KeyI','KeyF','KeyV','KeyE','KeyM','KeyN','KeyQ','Enter','KeyC','ShiftLeft','ShiftRight','ControlLeft','ControlRight','Digit1','Digit2','Digit3','Digit4',
  'Numpad1','Numpad2','Numpad3','Numpad4','Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];

function updateFullscreenButton() {
  var b = document.getElementById('btn-fullscreen');
  if(b)b.classList.toggle('hidden',!!document.fullscreenElement || state !== 'playing');
}

function requestGameKeyboardLock() {
  if(!document.fullscreenElement || (state !== 'playing' && state !== 'loading') || keyboardLockState !== 'idle')return;
  if(!navigator.keyboard || !navigator.keyboard.lock)return;
  var epoch = ++keyboardLockEpoch;
  keyboardLockState = 'pending';
  try {
    Promise.resolve(navigator.keyboard.lock(GAME_KEYS)).then(function(){
      if(epoch !== keyboardLockEpoch){
        if(!document.fullscreenElement || (state !== 'playing' && state !== 'loading')){
          if(navigator.keyboard.unlock)navigator.keyboard.unlock();
        }
        return; // 暂停期间释放的请求不得重启捕获。
      }
      keyboardLockState = 'locked';
    }).catch(function(){if(epoch === keyboardLockEpoch)keyboardLockState = 'denied';});
  } catch(e) { keyboardLockState = 'denied'; }
}

function requestGameFullscreen() {
  if(document.fullscreenElement){requestGameKeyboardLock();updateFullscreenButton();return Promise.resolve(true);}
  if(fullscreenPending)return fullscreenPending;
  var root = document.documentElement;
  if(!root || !root.requestFullscreen){updateFullscreenButton();return Promise.resolve(false);}
  try {
    fullscreenPending = Promise.resolve(root.requestFullscreen({navigationUI:'hide'})).then(function(){
      requestGameKeyboardLock();return true;
    }).catch(function(){return false;}).then(function(ok){
      fullscreenPending = null;updateFullscreenButton();return ok;
    });
  } catch(e) { fullscreenPending = null;updateFullscreenButton();return Promise.resolve(false); }
  return fullscreenPending;
}

function releaseGameplayInput() {
  if(storyRuntime)storyRuntime.mouse(false);
  setFieldMap(false);closeScope(true);
  player.motion.set(0,0,0);
  if(deathView)deathView.needsRelease=false;
  if(grenadeAction&&!grenadeAction.released)grenadeAction.releasePending=true;
  keys = Object.create(null);fireHeld = false;touchFiring = false;touchJoy.f = 0;touchJoy.s = 0;fbHasLast = false;
  pointerRequestPending = false;pointerRequestEpoch++;clearTimeout(pendingLockTimer);
  if(pointerGateActive){var pointerButton=document.getElementById('btn-pointer-enter');if(pointerButton){pointerButton.disabled=false;pointerButton.textContent='点击进入游戏';}}
  keyboardLockEpoch++;keyboardLockState = 'idle';
  if(navigator.keyboard && navigator.keyboard.unlock){try{navigator.keyboard.unlock();}catch(e){}}
  setScoreboardVisible(false);
  updateFullscreenButton();
}

function pauseGameplay() {
  if(state !== 'playing')return;
  state = 'paused';showOverlay('pause');
  if(isPointerLocked() && document.exitPointerLock)document.exitPointerLock();
}

function onFullscreenChange() {
  var active = !!document.fullscreenElement;
  if(!active && hadFullscreen){
    if(sceneLoadPending)pauseAfterLoad = true;
    pauseGameplay();releaseGameplayInput();
  }
  hadFullscreen = active;
  updateFullscreenButton();
  if(active)requestGameKeyboardLock();
}

function showPointerGate(message){
  releaseGameplayInput();hideAllOverlays();hideFallbackHint();state='paused';pointerGateActive=true;lockMode='locked';
  var overlay=document.getElementById('pointer-overlay');if(overlay)overlay.classList.remove('hidden');
  var label=document.getElementById('pointer-message');if(label)label.textContent=message||'场景已准备好。点击后锁定鼠标，开始控制角色。';
  var button=document.getElementById('btn-pointer-enter');if(button){button.disabled=false;button.textContent='点击进入游戏';}
}
function pointerFailed(epoch){
  if(epoch!==pointerRequestEpoch||!pointerGateActive||isPointerLocked())return;
  clearTimeout(pendingLockTimer);pointerRequestPending=false;
  var label=document.getElementById('pointer-message');if(label)label.textContent='这次未能锁定鼠标。请点击重试；若浏览器弹出权限提示，请允许。';
  var button=document.getElementById('btn-pointer-enter');if(button){button.disabled=false;button.textContent='重试进入游戏';}
}
// Pointer lock must precede fullscreen: fullscreen consumes the click activation.
// Start the request in the original launch click, before asynchronous asset loading.
function primePointerLockForLoad(){
  Sfx.init();
  lockMode='locked';hideFallbackHint();
  if(!dom.canvas.requestPointerLock||isPointerLocked())return;
  if(navigator.userActivation&&!navigator.userActivation.isActive)return;
  pointerRequestPending=true;var epoch=++pointerRequestEpoch;
  try{var result=dom.canvas.requestPointerLock();if(result&&result.catch)result.catch(function(){if(epoch===pointerRequestEpoch)pointerRequestPending=false;});}catch(e){pointerRequestPending=false;}
}
function requestLockWithFallback(fullscreen){
  if(sceneLoadPending)return;
  if(lockMode==='fallback'&&!fullscreen){enterFallbackMode();return;}
  if(isPointerLocked()){lockMode='locked';hideFallbackHint();requestGameKeyboardLock();return;}
  showPointerGate();Sfx.init();
  if(!dom.canvas.requestPointerLock){document.getElementById('pointer-message').textContent='当前浏览器没有鼠标锁定功能，可选择自由鼠标模式。';return;}
  if(navigator.userActivation&&!navigator.userActivation.isActive)return;
  pointerRequestPending=true;var epoch=++pointerRequestEpoch;
  var button=document.getElementById('btn-pointer-enter');if(button){button.disabled=true;button.textContent='正在进入…';}
  try{var result=dom.canvas.requestPointerLock();if(result&&result.catch)result.catch(function(){pointerFailed(epoch);});}catch(e){pointerFailed(epoch);}
  // Keep both calls inside this same real click; never retry from a timer.
  if(fullscreen)requestGameFullscreen();
  pendingLockTimer=setTimeout(function(){pointerFailed(epoch);},1800);
}

// 隐藏降级提示条（恢复锁定模式时调用）
function hideFallbackHint() {
  if (!dom.fallbackHint) return;
  clearTimeout(hintTimer);
  dom.fallbackHint.hidden=true;dom.fallbackHint.style.display='none';
}

// 降级模式：不依赖指针锁定，移动鼠标转向、点击画面射击、Esc 暂停
function enterFallbackMode() {
  pointerGateActive=false;pointerRequestPending=false;pointerRequestEpoch++;
  lockMode = 'fallback';
  clearTimeout(pendingLockTimer);
  fbHasLast = false;
  state = 'playing';
  hideAllOverlays();
  updateFullscreenButton();
  hideFallbackHint();
}

function showFallbackHint() {
  hideFallbackHint();
}

function showFatalError(msg) {
  if (!dom.errorBar) return;
  dom.errorBar.textContent = msg;
  dom.errorBar.style.display = 'block';
}

// ---------------------------------------------------------------- 输入
function onKeyDown(ev) {
  var picker=document.getElementById('inv-slot-dialog');if(picker&&picker.open)return;
  var target = ev.target;
  if(target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)))return;
  if(ev.code==='Escape'&&pointerGateActive){showOverlay('pause');return;}
  // 蹲下时 Ctrl+W / Ctrl+R 等仍作游戏输入，捕获失败的浏览器则尽力阻止默认行为。
  if(state === 'playing' && GAME_KEYS.indexOf(ev.code) >= 0 && ev.preventDefault)ev.preventDefault();
  if(state==='playing'&&conquest&&PVP.roundState==='live'&&player.hp<=0&&/^(Digit|Numpad)[0-4]$/.test(ev.code)){
    var index=+ev.code.slice(-1),flag=conquest.flags[index-1];
    if(!flag||conquest.secure(PVP.myTeam,flag))conquest.preference=flag?flag.id:index===0?'base':'auto';
    else showNotice(flag.id+' 暂不可部署');
    updatePvpScore();return;
  }
  if(state==='playing'&&ev.code==='KeyM'&&gameMode==='pvp'){
    if(!ev.repeat&&!keys.Tab&&player.hp>0&&PVP.active&&(PVP.roundState==='live'||PVP.roundState==='prepare'))setFieldMap(true);
    return;
  }
  if(state==='playing'&&ev.code==='KeyN'&&gameMode==='endless'){
    if(!ev.repeat&&canCallWave()){startWave(wave.number+1);updateWaveDisplay();}
    return;
  }
  if(state==='playing'&&ev.code==='KeyQ'&&gameMode==='endless'){if(!ev.repeat)castTide();return;}
  if(state === 'playing' && ev.code === 'KeyV'){if(!ev.repeat)activateRecon();return;}
  if(state === 'playing' && ev.code === 'Enter'&&ev.altKey){ev.preventDefault();requestGameFullscreen();return;}
  if(gameMode==='story'&&ev.code==='Escape'&&state==='playing'&&storyRuntime&&['bag','tune','waybill','works'].includes(storyRuntime.state.modal)){
    ev.preventDefault();if(!ev.repeat)storyRuntime.key(ev.code);return;
  }
  if(gameMode==='story'&&ev.code!=='Escape'){
    if(state!=='playing'||!storyRuntime)return;
    keys[ev.code]=true;
    if(!ev.repeat){
      if(storyRuntime.key(ev.code))return;
      if(ev.code==='KeyQ'&&!storyFirst())storyShoulderTarget*=-1;
      else if(ev.code==='Space'&&storyRuntime.canMove()&&player.onGround){player.velY=CFG.jumpSpeed;player.onGround=false;Sfx.jump();}
    }
    return;
  }
  if(state === 'playing' && ev.code === 'KeyF'){if(!ev.repeat)pickupWeapon();return;}
  keys[ev.code] = true;
  if (state === 'cheat') { closeCheatCaught(); return; }   // 作弊被抓：任意键回主菜单
  if (handleKillCheat(ev.code)) return;   // 开发者模式 KILL 自毁序列（消费按键）
  handleDebugCheat(ev.code);          // 开发者模式秘技检测（任意状态下）
  // Tab：按住查看计分板（歼灭战）
  if (ev.code === 'Tab' && gameMode === 'pvp' && state === 'playing') {
    ev.preventDefault();
    if (state === 'playing') setScoreboardVisible(true);
    return;
  }
  if (ev.code === 'KeyR' && state === 'playing') { requestReload(); }
  if (ev.code === 'KeyG' && state === 'playing' && !ev.repeat) { if(!dropPlayerWeapon(false))showNotice(gameMode==='pvp'?'只能丢弃手持的主武器或副武器':'对战模式可丢弃武器'); }
  // 两种模式统一 1～4；开发者模式保留小键盘刷怪快捷键。
  if (state === 'playing') {
    var digit=/^(?:Digit|Numpad)([1-4])$/.exec(ev.code),wKey=digit?slotWeapon(digit[1]):null;
    var isNumpad=ev.code.indexOf('Numpad')===0;
    if(digit&&!(debugMode&&isNumpad)){
      if(!ev.repeat){if(wKey)switchWeapon(wKey);else showNotice('该武器槽为空');}return;
    }

  }
  // 开发者模式：小键盘 1~4 快速刷出四种特殊敌人（便于测试）
  if (debugMode && state === 'playing') {
    var _devSpawnMap = { Numpad1: 'bomber', Numpad2: 'shield', Numpad3: 'healer', Numpad4: 'splitter' };
    var _devKind = _devSpawnMap[ev.code];
    if (_devKind) {
      // 自爆鱼同样保持安全距离（12 米），其他敌人在前方 6 米
      var _dist = (_devKind === 'bomber') ? CFG.bomberMinSpawnDist : 6;
      var _dx = player.pos.x - Math.sin(player.yaw) * _dist;
      var _dz = player.pos.z - Math.cos(player.yaw) * _dist;
      var _ne = spawnFish(new THREE.Vector3(_dx, 0, _dz), _devKind);
      _ne.waveTag = wave.number;              // 归入本波，避免干扰清波判定
      showNotice('开发者：刷出 ' + (ENEMY_LABEL[_devKind] || _devKind));
      debugLog('开发者快捷键刷出 ' + (ENEMY_LABEL[_devKind] || _devKind), 'dbg-hit');
      ev.preventDefault();
      return;
    }
    // ★ 开发者模式：小键盘 0 / 5~8 召唤 Boss 变体并同步切换环境主题（录视频用）
    //   0 = 常规 Boss（晴日沙漠）
    //   5 = 狂暴冲锋鱼（黄昏）  6 = 召唤祭司鱼（沙尘暴）
    //   7 = 重炮台鱼（血月）    8 = 分裂母鱼（深夜）
    var _devBossMap = { Numpad0: 0, Numpad5: 1, Numpad6: 2, Numpad7: 3, Numpad8: 4 };
    if (_devBossMap[ev.code] !== undefined) {
      var _vIdx = _devBossMap[ev.code];
      var _vDef = BOSS_VARIANTS[_vIdx];
      // 先清掉场上的旧 Boss 与残留特效，方便连续切换录制
      if (boss) { removeEnemyVisual(boss); boss = null; hideBossBar(); }
      clearBossFx();
      applyEnvTheme(_vIdx, true);        // 切到对应环境（带大字播报）
      spawnBoss(_vIdx);                  // 强制指定 Boss 变体
      showNotice('开发者：召唤 ' + _vDef.name + ' —— ' + _vDef.tip);
      debugLog('开发者快捷键召唤 ' + _vDef.name + '（环境：' + ENV_THEMES[_vIdx].name + '）', 'dbg-hit');
      ev.preventDefault();
      return;
    }
  }
  if (ev.code === 'KeyI' && gameMode !== 'pvp') {
    if (state === 'playing') openSkills();        // 打开技能等级面板
    else if (state === 'skills') closeSkills();   // 再按 I 关闭
    return;
  }
  if (ev.code === 'Escape') {
    if (state === 'skills') { closeSkills(); return; }  // Esc 关闭技能面板
    pauseGameplay(); // 不 preventDefault：保留浏览器 Esc 退出全屏。
    return;
  }
  if (ev.code === 'Space' && state === 'playing' && pvpCanAct()) {
    if (player.onGround) {
      player.velY = CFG.jumpSpeed;
      player.onGround = false;
      printBurst('jump',player.pos,0xffdc9c,.08);
      camFx.sway = 1; camFx.swayT = 0;   // 起跳摄像机轻微摆动
      Sfx.jump();
    }
  }
}
function onKeyUp(ev) {
  keys[ev.code] = false;
  if(ev.code==='KeyM')setFieldMap(false);
  // Grenades are released by the primary fire button, not G.
  if (ev.code === 'Tab') setScoreboardVisible(false);   // 松开 Tab 收起计分板
}

// ---------------------------------------------------------------- 触屏控制（手机/平板）
function initTouchControls() {
  isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  var ui = dom.touchUI;
  if (!isTouch || !ui) return;
  ui.classList.add('touch-on');
  if (document.body) document.body.classList.add('touch-mode');

  // 虚拟摇杆（左下）：移动向量
  var pad = dom.joyPad, stick = dom.joyStick;
  function joyUpdate(tx, ty) {
    window.__joyCalls = (window.__joyCalls || 0) + 1;
    var r = pad.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var dx = tx - cx, dy = ty - cy;
    var max = r.width / 2;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    touchJoy.s = dx / max;            // 左右（右为正）
    touchJoy.f = -dy / max;           // 前后（上为正=前进）
    if (stick) { stick.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
  }
  function joyEnd() {
    touchJoy.f = 0; touchJoy.s = 0;
    if (stick) stick.style.transform = '';
  }
  if (pad) {
    pad.addEventListener('touchstart', function (e) {
      e.preventDefault();
      var t = e.changedTouches[0];
      joyUpdate(t.clientX, t.clientY);
    }, { passive: false });
    pad.addEventListener('touchmove', function (e) {
      e.preventDefault();
      var t = e.changedTouches[0];
      joyUpdate(t.clientX, t.clientY);
    }, { passive: false });
    ['touchend', 'touchcancel'].forEach(function (ev) {
      pad.addEventListener(ev, function (e) { e.preventDefault(); joyEnd(); }, { passive: false });
    });
  }

  // 开火按钮（按住连发）
  function bindFire(el, on, off) {
    if (!el) return;
    el.addEventListener('touchstart', function (e) { e.preventDefault(); on(); }, { passive: false });
    ['touchend', 'touchcancel'].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.preventDefault(); off(); }, { passive: false });
    });
  }
  bindFire(dom.btnTchFire, function () { if(hasDeathView()){nextSpectator();return;}touchFiring = true;shootOnce(); }, function () { touchFiring = false;releaseGrenade();if(deathView)deathView.needsRelease=false; });
  bindFire(dom.btnTchJump, function () {
    if (state === 'playing' && pvpCanAct() && player.onGround) {
      player.velY = CFG.jumpSpeed; player.onGround = false;
      camFx.sway = 1; camFx.swayT = 0;   // 起跳摄像机轻微摆动
      Sfx.jump();
    }
  }, function () {});
  bindFire(dom.btnTchReload, function () { requestReload(); }, function () {});
  bindFire(dom.btnTchNade,function(){switchWeapon('grenade');},function(){});
  bindFire(document.getElementById('btn-tch-pickup'),pickupWeapon,function(){});
  bindFire(document.getElementById('btn-tch-drop'),function(){dropPlayerWeapon(false);},function(){});
  var bar=document.getElementById('weapon-bar');
  if(bar)bar.addEventListener('touchstart',function(ev){var target=ev.target.closest('[data-wkey]');if(!target)return;ev.preventDefault();ev.stopPropagation();var id=slotWeapon(target.getAttribute('data-wkey'));if(id)switchWeapon(id);else showNotice('该武器槽为空');},{passive:false});
  bindFire(dom.btnTchSkill, function () { if (state === 'playing') openSkills(); }, function () {});
  bindFire(dom.touchPause, function () {
    if (state === 'playing') { state = 'paused'; showOverlay('pause'); }
  }, function () {});

  // 多指操控：左 38% 屏第一指 = 摇杆；其余手指 = 视角（按 identifier 独立跟踪，互不干扰）
  var TOUCH_SENS = 0.006;   // 触屏转视角灵敏度（约为鼠标的 2.7 倍）
  var joyTouchId = null, lookTouchId = null;
  // 仅游戏进行中拦截触摸（preventDefault 会阻止合成 click，菜单/奖励/暂停等界面必须放行才能正常点击按钮）
  document.addEventListener('touchstart', function (e) {
    if (state !== 'playing') return;
    if(e.target&&e.target.closest&&e.target.closest('#pvp-death-view'))return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.target && t.target.closest && t.target.closest('#touch-ui')) continue;  // 按钮/摇杆自身处理
      if (!hasDeathView() && joyTouchId === null && t.clientX < window.innerWidth * 0.38) {
        joyTouchId = t.identifier;                 // 左侧空白：担任摇杆
        joyUpdate(t.clientX, t.clientY);
      } else if (lookTouchId === null) {
        lookTouchId = t.identifier;                // 其余：担任视角
        touchLastX = t.clientX; touchLastY = t.clientY; touchHasLast = true;
      }
    }
    e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', function (e) {
    if (state !== 'playing') return;
    if(e.target&&e.target.closest&&e.target.closest('#pvp-death-view'))return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === joyTouchId) {
        joyUpdate(t.clientX, t.clientY);
      } else if (t.identifier === lookTouchId) {
        var dx = t.clientX - touchLastX, dy = t.clientY - touchLastY;
        touchLastX = t.clientX; touchLastY = t.clientY;
        if(turnDeathCamera(dx,dy,TOUCH_SENS))continue;
        player.yaw -= dx * TOUCH_SENS;
        player.pitch = clamp(player.pitch - dy * TOUCH_SENS, -1.55, 1.55);
      }
    }
    e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchend', function (e) {
    if (state !== 'playing') return;
    if(e.target&&e.target.closest&&e.target.closest('#pvp-death-view'))return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === joyTouchId) { joyTouchId = null; joyEnd(); }
      else if (t.identifier === lookTouchId) { lookTouchId = null; }
    }
    e.preventDefault();
  }, { passive: false });

  // 触屏调试（联调用）
  window.__touchDebug = function () {
    return { isTouch: isTouch, joy: { f: touchJoy.f, s: touchJoy.s }, joyId: joyTouchId, lookId: lookTouchId };
  };
}

function onMouseDown(ev) {
  if (state !== 'playing') return;
  if(!isPointerLocked()&&lockMode==='locked'&&(ev.target===dom.canvas||ev.target===document.body)){requestLockWithFallback(true);return;}
  if(gameMode==='story'){if(storyRuntime&&ev.button===0)storyRuntime.mouse(true);return;}
  if(hasDeathView()){
    if(ev.target&&ev.target!==dom.canvas&&ev.target!==document.body)return;
    if(ev.button===0)nextSpectator();else if(ev.button===2)returnToCorpseView();
    ev.preventDefault();return;
  }
  // 右键：近战武器触发重击
  if (ev.button === 2) {
    if(ev.target&&ev.target!==dom.canvas&&ev.target!==document.body)return;
    if(currentWeapon==='sniper'){scopeInputHeld=true;if(canScope())scopeHeld=true;ev.preventDefault();return;}
    if (weaponDef().melee) knifeAttack(true);
    return;
  }
  if (ev.button !== 0) return;
  if (lockMode === 'locked' && document.pointerLockElement !== dom.canvas) return;
  // 覆盖层/按钮上的点击不射击（HUD 默认 pointer-events:none）
  if (ev.target && ev.target !== dom.canvas && ev.target !== document.body) return;
  fireHeld = true;
  shootOnce();   // 按下即发射第一发（手枪点射完全靠这里；步枪之后由主循环连发）
}
function onMouseUp(ev) {
  if(gameMode==='story'&&storyRuntime&&ev.button===0){storyRuntime.mouse(false);return;}
  if(ev.button===2)closeScope();
  if (ev.button === 0) { fireHeld = false;releaseGrenade(); }
  if(ev.button===0&&deathView)deathView.needsRelease=false;
}
function onMouseMove(ev) {
  if (state !== 'playing') return;
  if(gameMode==='story'&&storyRuntime&&!storyRuntime.canMove())return;
  var dx, dy;
  if (lockMode === 'locked') {
    if (document.pointerLockElement !== dom.canvas) return;
    dx = ev.movementX; dy = ev.movementY;
  } else {
    // 拖动瞄准：用鼠标位移增量转向
    if (!fbHasLast) { fbLastX = ev.clientX; fbLastY = ev.clientY; fbHasLast = true; return; }
    dx = ev.clientX - fbLastX;
    dy = ev.clientY - fbLastY;
    fbLastX = ev.clientX; fbLastY = ev.clientY;
  }
  if(turnDeathCamera(dx,dy,sens))return;
  var aimSens=sens*(1-scopeBlend*.70);
  player.yaw -= dx * aimSens;
  player.pitch -= dy * aimSens;
  player.pitch = gameMode==='story'&&!storyFirst()?clamp(player.pitch,-.85,.55):clamp(player.pitch,-1.55,1.55);
}
function onPointerLockChange() {
  var locked = isPointerLocked();
  if (locked) {
    // 已取消/离开对局的异步请求不得把暂停或菜单重新推入战斗。
    if((lockMode==='fallback'&&!pointerRequestPending)||(!pointerRequestPending&&state!=='playing'&&state!=='loading')) { if(document.exitPointerLock)document.exitPointerLock();return; }
    pointerRequestPending = false;
    clearTimeout(pendingLockTimer);
    // ★ 关键修复：之前降级为拖动瞄准后，只要本次锁定成功就恢复锁定模式
    //（旧实现里 fallback 是不可逆的：一旦降级，后续即使锁定成功也永久停留在拖动模式）
    lockMode='locked';hideFallbackHint();
    if (state === 'paused'&&pointerGateActive) {
      state = 'playing';
      hideAllOverlays();
    }
    pointerGateActive=false;requestGameKeyboardLock();updateFullscreenButton();
    return;
  }
  // 失去锁定：拖动瞄准模式本就不依赖锁定，无需暂停
  if(storyRuntime&&['bag','works'].includes(storyRuntime.state.modal))return;
  if (lockMode === 'fallback'||pointerGateActive) return;
  pauseGameplay();
}
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ---------------------------------------------------------------- 玩家更新
function updatePlayer(dt) {
  if(gameMode==='pvp'&&!pvpCanAct()){player.motion.set(0,0,0);syncCamera();return;}
  if (state !== 'playing') return;
  if(gameMode==='story'&&(!storyRuntime||!storyRuntime.canMove())){player.motion.set(0,0,0);syncCamera();return;}

  var f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  var s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (isTouch) { f += touchJoy.f; s += touchJoy.s; }   // 虚拟摇杆叠加
  var sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  var mx = -sin * f + cos * s;
  var mz = -cos * f - sin * s;
  // 蹲下：按住 Ctrl（或 C）平滑压低头部，移速减半
  var wantCrouch = !!(keys.ControlLeft || keys.ControlRight || keys.KeyC);
  var crouchTarget = wantCrouch ? 1 : 0;
  var nextCrouch=crouchT+(crouchTarget-crouchT)*Math.min(1,dt*12);
  if(Math.abs(nextCrouch-crouchTarget)<.002)nextCrouch=crouchTarget;
  var headroom=FishPhysics.heightLimit(player.pos,obstacles,CFG.playerRadius,CFG.eyeHeight+.16);
  var minCrouch=clamp((CFG.eyeHeight+.16-headroom)/(CFG.eyeHeight*CROUCH_EYE_MUL),0,1);
  crouchT=Math.max(nextCrouch,minCrouch);

  var len = Math.sqrt(mx * mx + mz * mz);
  var moving = len > 0.01, moveX=0, moveZ=0;
  if (moving) {
    mx /= len; mz /= len;
    // 移速：基础 ×（技能 + 连杀加成）；步枪大扩容弹夹在基础移速上扣 5%，弹鼓在最终移速上再扣 10%
    var wpen = weaponSpeedPenalty();
    var spdNow = CFG.walkSpeed * wpen.base * (1 + upgrades.speed * CFG.upgradeSpeedPerLevel + comboBonus().speed) * wpen.final;
    if(gameMode==='story')spdNow=storyRuntime.speed(keys.ShiftLeft||keys.ShiftRight);
    if(viewCharacter&&viewCharacter.attack)spdNow*=.35;
    spdNow *= (1 - CROUCH_SPEED_MUL * crouchT);   // 蹲下移速减半
    if(gameMode==='endless')spdNow*=radiation.speedAt(player.pos);
    moveX=mx*spdNow*dt;moveZ=mz*spdNow*dt;
    if(gameMode!=='story'||player.onGround)stepTimer += spdNow * dt;
    if (stepTimer > (gameMode==='story'?.65:2.6)) { stepTimer = 0; Sfx.step(); }
  } else {
    stepTimer = 0;
  }

  var oldX=player.pos.x,oldZ=player.pos.z;
  var impact=FishPhysics.step(player,moveX,moveZ,dt,{obstacles:obstacles,radius:CFG.playerRadius,height:eyeHeightNow()+.16,gravity:CFG.gravity,limit:playerArenaLimit(),stepHeight:gameMode==='pvp'?.26:storyRuntime&&storyRuntime.state.zone==='pump'?.21:0});
  if(dt>0)player.motion.set((player.pos.x-oldX)/dt,player.velY,(player.pos.z-oldZ)/dt);
  if(impact.landSpeed>0){
    camFx.land=Math.min(1,.35+impact.landSpeed/(CFG.jumpSpeed*1.6));
    camFx.landT=0;camFx.sway=0;
  }

  // 散布衰减与后坐序列复位
  if (spreadBloom > 0) {
    spreadBloom = Math.max(0, spreadBloom - dt * BLOOM_DECAY);
    if (spreadBloom <= 0) recoilSeq = 0;
  }
  updateCrosshairBloom();

  updateCamFx(dt);
  syncCamera();
}

function updateGun(dt) {
  if(state!=='playing')return;
  if(updateWeaponSwitch(dt))return;
  if(grenadeAction||currentWeapon==='grenade'){
    gun.group.position.set(.08,-.18,-.48);gun.group.rotation.set(0,0,0);return;
  }
  if(gun.flashT>0){gun.flashT-=dt;gun.light.intensity=Math.max(0,gun.light.intensity-dt*130);if(gun.flashT<=0){gun.flashMesh.visible=false;gun.light.intensity=0;}}
  gun.recoil = Math.max(0, gun.recoil - dt * 1.1);
  if (knifeCd > 0) knifeCd = Math.max(0, knifeCd - dt);

  var isMelee = !!weaponDef().melee;
  var baseZ = isMelee ? -.48 : -.55;
  var baseY = isMelee ? -.22 : -.27;
  gun.group.position.x=.28;
  gun.group.rotation.y=0;
  gun.pistolGroup.slide.position.z=gun.recoil*.42;
  var reloadK=ammo.reloading ? 1-ammo.reloadTimer/playerReloadTime() : 0;
  var reloadPose=ammo.reloading ? Math.sin(Math.PI*Math.max(0,Math.min(1,reloadK))) : 0;
  gun.rifleGroup.magazine.position.y=-.06-reloadPose*.12;

  // 近战由 v004 骨骼动作驱动；禁止再叠加旧的整组位移动画。
  gun.group.rotation.z=-reloadPose*.45;
  gun.group.rotation.y=reloadPose*.28;
  gun.group.position.x=.28+reloadPose*.08;
  gun.group.position.z=baseZ+gun.recoil*.65+reloadPose*.08;
  var moving = (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD) && player.onGround && state === 'playing';
  var sway = moving ? 1 : 0;
  gun.group.position.y=baseY+Math.sin(time*9)*.009*sway-reloadPose*.11;
  gun.group.rotation.x=Math.sin(time*9+1)*.009*sway+gun.recoil*.6-reloadPose*.25;
  if(sniperCycle){var handling=FishSniperCycle.pose(sniperCycle.time).hand;gun.group.rotation.z+=handling*.24;gun.group.rotation.y-=handling*.08;gun.group.position.y-=handling*.045;gun.group.position.z+=handling*.025;}

}

// ---------------------------------------------------------------- 主循环
var miniMapTimer = 0,fieldHudTimer=0;
function update(dt) {
  if(window.FishArcadeFX)FishArcadeFX.update(state==='playing'?dt:0);
  updateSniperCycle(dt);
  updateScope(dt);
  if(gameMode==='story'){
    if(storyRuntime)storyRuntime.motor(state==='playing');
    if(state==='playing'&&storyRuntime){
      time+=dt;storyShoulder+=(storyShoulderTarget-storyShoulder)*(1-Math.exp(-12*dt));updatePlayer(dt);
      storyRuntime.update(dt);syncLocalCharacter(storyRuntime.state.modal?0:dt);syncCamera();updateStoryView();storyRuntime.project();
    }
    updateBgm(dt);return;
  }
  time += dt;
  if (state === 'playing') playingTime += dt;
  shootCd = shootCd>0&&(fireHeld||touchFiring)&&weaponDef().auto&&!ammo.reloading&&!weaponSwitch?shootCd-dt:Math.max(0,shootCd-dt);
  hurtCd = Math.max(0, hurtCd - dt);
  for (var hk in hurtCdByKind) { if (hurtCdByKind[hk] > 0) hurtCdByKind[hk] = Math.max(0, hurtCdByKind[hk] - dt); }
  if (dom.damageFlash && dom.damageFlash.style.opacity !== '0') {
    var op = parseFloat(dom.damageFlash.style.opacity || '0') - dt * 3;
    dom.damageFlash.style.opacity = op > 0 ? String(op) : '0';
  }
  if(state==='playing')captureActorPositions();
  updatePlayer(dt);
  updateRadiation(dt);
  if(state==='playing')updateGrenadeAction(dt);
  updateGun(dt);
  if(gun.group)gun.group.visible=gameMode!=='story'&&player.hp>0&&scopeBlend<=.95;
  if (state === 'playing') {
    // 手枪为点射（只有按下瞬间发射，见 onMouseDown），步枪为按住连发
    if ((fireHeld || touchFiring) && weaponDef().auto) shootOnce();
    updateEnemies(dt);
    updatePvpBots(dt);          // 对战模式：AI 玩家移动与射击
    separateEnemies(dt);
    updateCharacters(dt);        // 碰撞位置修正后同步骨骼与受击胶囊
    updateItems(dt);
    updateBoss(dt);
    updateBossShots(dt);
    updateGrenades(dt);
    updateFishBullets(dt);
    updateCombo(dt);   // 连杀窗口倒计时（暂停时冻结）
    updateKillMedal(dt);
    if (debugMode && gameMode !== 'pvp') {
      debugHealTimer -= dt;                       // 开发者模式：每 5 秒恢复 100 生命
      if (debugHealTimer <= 0) {
        debugHealTimer = 5;
        player.hp = Math.min(CFG.maxHp, player.hp + 100);
        updateHUD();
      }
    }
  }
  // 换弹进程（1.5 秒后扣备弹补弹夹）
  if (ammo.reloading && state === 'playing') {
    ammo.reloadTimer -= dt;
    if (dom.reloadWrap) {
      dom.reloadWrap.style.display = 'block';
      dom.reloadFill.style.width = Math.max(0, Math.min(100, (1 - ammo.reloadTimer / playerReloadTime()) * 100)) + '%';
    }
    if (ammo.reloadTimer <= 0) {
      var need = magSizeNow() - ammo.mag;
      var take = Math.min(need, ammo.reserve);
      ammo.mag += take;
      ammo.reserve -= take;
      ammo.reloading = false;
      if (dom.reloadWrap) dom.reloadWrap.style.display = 'none';
      Sfx.reloadDone();
      updateAmmoHUD();
    }
  }
  updateFishVisuals(dt);
  updateRagdolls(dt);
  updateWeaponPickup();
  if(state==='playing'&&hasDeathView())syncDeathCamera(dt);
  for(var ai=0;ai<enemies.length;ai++){var ae=enemies[ai];if(ae.alive && !ae.character && !ae.isBot && ae.ranged && ae.gunMesh)FishCombat.aimWeapon(ae.gunMesh,_aimTarget.set(player.pos.x,player.pos.y+1,player.pos.z),0); }
  if (boss) updateEnemyShadow(boss, CFG.fishSize * CFG.bossSizeMul);
  FishArt.update(worldArt, time);
  updateSwordWaves(dt);   // 剑气特效（弧形能量波飞行与淡出）
  updateBlastFx(dt);      // 自爆特效（火球/冲击环/蘑菇云烟团）
  updateBomberEffects(dt);
  updateBossFx(state==='playing'?dt:0); // 出场演出跟随战斗暂停
  updateBomberWarn();     // 自爆鱼索敌警告（红屏脉冲）
  checkAchievements(dt);  // 成就条件检查（每秒一次）
  updateParticles(state==='playing'?dt:0);
  updateHUD();
  miniMapTimer += dt;
  if (miniMapTimer >= 1 / 30) { drawMiniMap(); miniMapTimer %= 1 / 30; }
  updateBgm(dt);
  if (debugMode) updateDebugLog(dt);   // Debug 消息上移/淡出/清理
  updateCheatMusic(dt);                // 作弊被抓搞怪音乐循环
  updateWaves(dt);    // 波次系统：刷怪节奏与 Boss 刷新（每 bossEveryWaves 波一只）
  fieldHudTimer+=dt;
  if(fieldHudTimer>=.1){
    fieldHudTimer%=.1;updateWaveDisplay();
    if(document.body)document.body.classList.toggle('combat-tips-read',playingTime>=10);
    if(dom.fieldMap&&!dom.fieldMap.hidden){
      if(gameMode==='pvp'&&state==='playing'&&(PVP.roundState==='live'||PVP.roundState==='prepare'))drawFieldMap();else setFieldMap(false);
    }
  }
}


var sceneLoadPending=false;
function loadGameWorld(ready,mode,rules){
  if(sceneLoadPending)return;sceneLoadPending=true;state='loading';hideAllOverlays();
  pauseAfterLoad=false;primePointerLockForLoad();requestGameFullscreen();
  var overlay=document.getElementById('loading-overlay'),fill=document.getElementById('loading-fill'),label=document.getElementById('loading-label'),pct=document.getElementById('loading-percent'),track=document.getElementById('loading-track');
  overlay.classList.remove('hidden');document.getElementById('loading-back').classList.add('hidden');
  if(window.FishUI)FishUI.beginLoading(mode||'endless',rules,mode==='story'?Number(storyStageId.slice(-1)):0);
  function progress(n,text){fill.style.width=n+'%';pct.textContent=n+'%';label.textContent=text;track.setAttribute('aria-valuenow',n);}
  function paint(){return new Promise(function(resolve){requestAnimationFrame(function(){requestAnimationFrame(resolve);});});}
  (async function(){
    try{
      progress(4,mode==='story'?'第一章 · 潮汐以北':mode==='pvp'?'准备载入沙海双城':'准备载入沙海哨站');await paint();
      progress(8,'载入战斗角色');await paint();await FishCharacters.load(function(text){progress(16,text);},mode==='story'?['deepseek','claude_fake','claude_true']:mode==='pvp'?FishEquipment.characters.filter(function(c){return c.available;}).map(function(c){return c.id;}):Array.from(new Set(['deepseek',INVENTORY.loadout.skin])));
      if(window.FishScenery){
        progress(18,mode==='story'?'布置月光小屋':'装配沙海建筑与街景');
        await FishScenery.load(mode);
      }
      if((!mode||mode==='endless')&&window.FishTideBoss){progress(19,'唤醒潮汐领主');await paint();await FishTideBoss.load();}
      if(mode==='story')await Promise.all([loadStoryAudio(),FishNight.load()]);
      var steps=buildEnvironmentSteps(mode),step;while(!(step=steps.next()).done){progress(step.value.progress,step.value.label);await paint();}
      if(!mode||mode==='endless')buildMiniMap();progress(84,mode==='story'?'布置夜街与实验室':'初始化地图与战斗');await paint();
      // ready 创建模式需要的实体；加载状态锁住模拟直到资源准备完成。
      ready();ensureRagdolls();state='loading';progress(92,'预热材质与着色器');await paint();
      // Warm the actual linear/offscreen and output variants behind the loading
      // screen; compiling only to the default framebuffer misses these shaders.
      if(renderPipeline)renderGameView();else renderer.compile(scene,camera);
      progress(100,'准备完成');await paint();
      sceneLoadPending=false;overlay.classList.add('hidden');state='playing';
      if(mode!=='story')drawMiniMap();updateWaveDisplay();
      if(window.FishUI)FishUI.endLoading();
      if(pauseAfterLoad)pauseGameplay();else{
        requestLockWithFallback();
      }
    }catch(err){sceneLoadPending=false;state='loading';if(window.FishUI)FishUI.endLoading();label.textContent='载入失败：'+err.message;document.getElementById('loading-back').classList.remove('hidden');console.error(err);}
  })();
}

/** 进入游戏世界：按需构建场景（只构建一次，之后复用到卸载为止） */
function enterGameWorld() {
  var entryKit=FishEquipment.forTeam(INVENTORY.loadout,gameMode==='pvp'?PVP.myTeam:'red');
  if(gameMode==='endless'&&playingTime===0&&kills===0)deployEndlessKit(entryKit);
  // 剧情模式（story）：场景已由 loadGameWorld('story') 建好，不要再覆盖成无尽沙漠
  if (activeWorldMode === 'story') {
    if (!envBuilt) { buildEnvironment('story'); }
  } else if (!envBuilt || activeWorldMode !== 'endless') {
    buildEnvironment('endless');
    buildMiniMap();
  }
  ensurePlayerCharacter();
  if(gameMode!=='story')equipHeadgear(player,localCharacter,entryKit.helmet,entryKit.goggles,entryKit.skin,entryKit.chest);
  // ★ N6 修复：首次进入游戏时提示三武器切换（V0.5.0 的核心操作，
  //   原来在任何教学文本里都没有出现，不看 README 的玩家根本不知道有步枪和匕首）
  if (!save.tutorialShown&&gameMode!=='story') {
    save.tutorialShown = true;
    persistSave();
    setTimeout(function () {
      // 延时回调里再判一次：玩家点「歼灭战」时 enterGameWorld 先于 startPvp 执行
      if (gameMode === 'pvp'||gameMode==='story') return;
      showNotice('【1 主 / 2 副 / 3 近战 / 4 手雷】手持手雷：左键按住预热、松开立即投出');
    }, 1100);
  }
}

/** 纯 UI 界面：主菜单 / 选关 / 成就 / 退出画面 —— 不显示 3D 场景，也不推进游戏逻辑 */
function isUiOnlyState() {
  return state === 'loading' || state === 'menu' || state === 'levelSelect' || state === 'achievements' || state === 'quit';
}

/** The owner's world body casts its full shadow but writes no camera color or
 * depth. Other cameras, hitboxes and death poses keep the complete rig. */
function renderGameView(viewCamera) {
  var activeCamera=viewCamera||camera,hidden=[],restoreBodies=[];
  if(gameMode==='pvp'&&PVP.active)layoutAllyTags(activeCamera);
  if(flagView&&state==='playing')flagView.render(activeCamera);
  function hide(object){if(object){hidden.push([object,object.visible]);object.visible=false;}}
  function shadowOnly(object){if(window.FishRenderStyle)restoreBodies.push(FishRenderStyle.shadowOnly(object));else hide(object);}
  if(activeCamera===camera){
    if(localCharacter&&(gameMode!=='story'||storyFirst()))shadowOnly(localCharacter.root);
    if(localCharacter&&gameMode==='story'&&!storyFirst()){
      var distance=Math.hypot(camera.position.x-player.pos.x,camera.position.z-player.pos.z);
      if(distance<2.05){var originals=[];localCharacter.meshes.forEach(function(mesh){var source=mesh.material,fade=storyViewMaterials.get(source);if(!fade){fade=source.clone();fade.userData=Object.assign({},source.userData,{artShared:false});fade.transparent=true;fade.alphaTest=.01;fade.depthWrite=true;fade.side=THREE.FrontSide;FishRenderStyle.material(fade,'character');storyViewMaterials.set(source,fade);}fade.opacity=clamp((distance-.45)/1.6,.12,1);originals.push([mesh,source]);mesh.material=fade;});restoreBodies.push(function(){originals.forEach(function(p){p[0].material=p[1];});});}
    }
    var watched=deathViewTarget();if(watched)shadowOnly(watched.mesh);
    if(localCorpse&&hasDeathView()&&deathView.mode==='orbit'){
      // The camera begins inside the newly created rig before the boom pulls back.
      var skull=localCorpse.rig.capsules[0];
      if(deathView.age<.18||camera.position.distanceToSquared(skull.a)<.64)shadowOnly(localCorpse.rig.root);
    }
  }else{
    hide(gun.group);hide(camera.getObjectByName('手雷/第一人称'));
  }
  try{
    if(renderPipeline){
      var pulse=radiationScreen&&activeCamera===camera?radiationScreen.frame():null;
      renderPipeline.render(scene,activeCamera,pulse,{mode:activeWorldMode,enabled:!!save.settings.volumetricFog,sun:sunLight,time:PVP.clock||0});
      if(pulse)radiationScreen.rendered(renderPipeline.stats());
    }
    else if(radiationScreen&&activeCamera===camera)radiationScreen.render(scene,activeCamera);
    else renderer.render(scene,activeCamera);
    if(activeCamera===camera&&reconEligible()&&PVP.clock<reconActiveUntil&&window.FishReconFX){
      if(!reconFx)reconFx=FishReconFX.create(renderer);
      reconFx.render(enemies.filter(function(e){return e.isBot&&e.alive&&e.team!==PVP.myTeam;}).map(function(e){return e.character;}),camera,PVP.clock);
    }else if(reconFx)reconFx.clear();
  }finally{restoreBodies.forEach(function(restore){restore();});hidden.forEach(function(entry){entry[0].visible=entry[1];});}
}
function animate() {
  requestAnimationFrame(animate);
  var dt = Math.min(0.05, clock.getDelta());
  if (isUiOnlyState()) {
    if(voices)voices.clear();
    updateBgm(dt);        // 菜单音乐仍需继续推进
    return;               // 不渲染 3D 场景（菜单使用独立的 CSS 背景），也不跑敌人 AI
  }
  update(dt);
  if(voices)voices.update();
  renderGameView();
}

// ---------------------------------------------------------------- 初始化
function init() {
  if (renderer !== undefined) return; // 防重入
  loadSave();                         // 读取本地存档（最高记录 / 设置 / 成就）
  // 启动时主菜单是 HTML 默认显示的，不会经过 showOverlay('menu')，因此这里主动刷新一次
  try { refreshBestRecords(); } catch (e) {}
  window.__stage = ['init-start'];
  function mark(s) { try { window.__stage.push(s); } catch (e) {} }
  var canvas = document.getElementById('game-canvas');
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  } catch (e) {
    showFatalError('无法初始化 WebGL：' + (e && e.message ? e.message : e) + '（请确认浏览器开启了硬件加速/WebGL）');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  mark('renderer');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  FishArt.configure(renderer);
  if(window.FishRenderPipeline&&renderer.isWebGLRenderer)renderPipeline=FishRenderPipeline.create(renderer);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mark('shadow');

  scene = new THREE.Scene();
  clock = new THREE.Clock();
  mark('scene/clock');

  dom.canvas = canvas;
  var idMap = {
    healthFill: 'health-fill', healthText: 'health-text',
    scoreValue: 'score-value', killsValue: 'kills-value',
    damageFlash: 'damage-flash', crosshair: 'crosshair', killfeed: 'killfeed',
    bomberWarn: 'bomber-warn', settingsOverlay: 'settings-overlay',
    achievementsOverlay: 'achievements-overlay', quitOverlay: 'quit-overlay',
    menuOverlay: 'menu-overlay', pauseOverlay: 'pause-overlay',
    gameoverOverlay: 'gameover-overlay', finalScore: 'final-score', finalKills: 'final-kills',
    gameoverTitle: 'gameover-title',
    fallbackHint: 'fallback-hint', errorBar: 'error-bar',
    ammoMag: 'ammo-mag', ammoReserve: 'ammo-reserve', ammoWrap: 'ammo-wrap',
    reloadWrap: 'reload-wrap', reloadFill: 'reload-fill', noticePop: 'notice-pop',
    bossBarWrap: 'boss-bar-wrap', bossName: 'boss-name', bossFill: 'boss-fill',
    bossHpCur: 'boss-hp-cur', bossHpMax: 'boss-hp-max',
    nadeCount: 'nade-count', comboPop: 'combo-pop',
    armorValue: 'armor-value', armorDots: 'armor-dots',
    rewardOverlay: 'reward-overlay', rewardCards: 'reward-cards',
    victoryOverlay: 'victory-overlay', finalScoreV: 'final-score-v',
    finalKillsV: 'final-kills-v', finalBossKillsV: 'final-bosskills-v',
    finalBossKills: 'final-bosskills',
    skillsOverlay: 'skills-overlay', skillsList: 'skills-list',
    debugLog: 'debug-log', cheatOverlay: 'cheat-overlay',
    touchUI: 'touch-ui', joyPad: 'joy-pad', joyStick: 'joy-stick',
    btnTchFire: 'btn-tch-fire', btnTchJump: 'btn-tch-jump',
    btnTchReload: 'btn-tch-reload', btnTchNade: 'btn-tch-nade',
    btnTchSkill: 'btn-tch-skill', touchPause: 'touch-pause',
    minimapCanvas: 'minimap-canvas',
    fieldMap:'field-map',fieldMapCanvas:'field-map-canvas',fieldLocation:'field-location',
    wavePanel:'endless-wave',waveTitle:'endless-wave-title',waveCount:'endless-wave-count',waveFill:'endless-wave-fill',waveAction:'endless-wave-action',
    levelOverlay: 'level-overlay',
  };
  Object.keys(idMap).forEach(function (key) { dom[key] = document.getElementById(idMap[key]); });
  initTouchControls();   // 触屏控件初始化（需在 dom 映射建立后）

  invLoad();                     // 读取玩家仓库的装备（武器 + 形象）
  var preview = document.getElementById('fish-preview');
  if (preview && window.FISH_TEXTURE_DATA) preview.src = window.FISH_TEXTURE_DATA;
  // 游戏大厅也展示同一个蓝发女仆形象
  var lobbyHero = document.getElementById('lobby-hero-img');
  if (lobbyHero && window.FISH_TEXTURE_DATA) lobbyHero.src = window.FISH_TEXTURE_DATA;

  // 注意：环境与小地图改为「首次进入游戏时」构建（见 btn-level-desert 处理），
  // 主菜单不再是已经加载了游戏场景的状态。
  initBgm();
  buildPlayer();
  mark('player');
  buildGun();
  mark('gun');
  buildParticles();
  mark('particles');
  loadFishTexture();
  loadEnemyTextures();          // 三种敌人专用贴图（Boss 少女 / Q版射手 / Q版近战）
  captureWeaponBar();           // 记录无尽模式的武器栏结构，供对战模式切回时还原
  captureGameoverStats();       // 记录无尽模式的结算字段，供对战模式切换
  mark('texture');
  // 开局弹药：手枪 7/42（扩容弹夹靠掉落，不继承）
  magTier = { pistol: 0, rifle: 0 };
  ammo.magSize = magSizeNow();
  ammo.mag = magSizeNow();
  ammo.reserve = WEAPONS.pistol.reserveStart;
  weaponAmmo = {
    lmg: {mag:60,reserve:180},
    sniper: {mag:5,reserve:20},
    pistol: { mag: WEAPONS.pistol.magSize, reserve: WEAPONS.pistol.reserveStart },
    rifle:  { mag: WEAPONS.rifle.magSize,  reserve: WEAPONS.rifle.reserveStart },
    fishpistol: { mag: WEAPONS.fishpistol.magSize, reserve: WEAPONS.fishpistol.reserveStart },
  };
  itemTimer = rand(CFG.itemIntervalMin, CFG.itemIntervalMax);
  // 血条数值由 HTML 静态 span 承载；仅在无子元素时兜底设置名字（避免 textContent 覆盖清除数字子元素）
  if (dom.bossName && dom.bossName.children.length === 0) dom.bossName.textContent = '潮汐领主 · 逐浪';
  if (dom.bossHpCur) dom.bossHpCur.textContent = '15';
  if (dom.bossHpMax) dom.bossHpMax.textContent = '15';
  updateHUD();
  updateArmorHUD();

  mark('events-before');
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  document.addEventListener('mousedown', onMouseDown);
  document.getElementById('weapon-bar').addEventListener('click',function(ev){var target=ev.target.closest('[data-wkey]');if(!target)return;var id=slotWeapon(target.getAttribute('data-wkey'));if(id)switchWeapon(id);else if(state==='playing')showNotice('该武器槽为空');});
  // 彻底屏蔽右键菜单与浏览器手势（右键未来会承载更多操作）
  // 1) window + 捕获阶段拦截 contextmenu —— 比 document 冒泡更早，
  //    即使某个子元素 stopPropagation 也无法让浏览器弹出菜单
  window.addEventListener('contextmenu', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    return false;
  }, true);
  // 1b) document 级兜底（覆盖 shadow DOM / iframe 外层的常规区域）
  document.addEventListener('contextmenu', function (ev) { ev.preventDefault(); return false; });
  // 1c) 非左键的 click/auxclick 也一并吞掉（中键、侧键不触发浏览器默认行为）
  window.addEventListener('auxclick', function (ev) {
    if (ev.button !== 0) { ev.preventDefault(); ev.stopPropagation(); }
  }, true);
  // 1d) 右键 pointerup 阻止
  window.addEventListener('pointerup', function (ev) {
    if (ev.button === 2) { ev.preventDefault(); }
  }, true);
  // 1e) 关键：Edge/Chrome 的「鼠标手势」是浏览器在 pointerdown + 拖动时自行识别的，
  //     只有 contextmenu 的 preventDefault 拦不住。这里在捕获阶段对右键 pointerdown
  //     调用 preventDefault —— 它只阻止浏览器默认行为，不会影响游戏自己的 mousedown 监听，
  //     所以右键重击依然有效。
  window.addEventListener('pointerdown', function (ev) {
    if (ev.button === 2) { ev.preventDefault(); }
  }, true);
  // 1f) mousedown 同级别兜底（部分 Chromium 版本手势识别走 mousedown 路径）
  window.addEventListener('mousedown', function (ev) {
    if (ev.button === 2) { ev.preventDefault(); }
  }, true);
  // 1g) 禁掉指针手势与拖拽选区，避免浏览器把右键拖动当成手势输入
  if (document.body) {
    document.body.style.setProperty('touch-action', 'none');
    document.body.style.setProperty('-ms-touch-action', 'none');
  }
  // 2) 屏蔽鼠标侧键（浏览器前进/后退）
  document.addEventListener('mousedown', function (ev) {
    if (ev.button === 3 || ev.button === 4) ev.preventDefault();
  });
  // 3) 屏蔽长按菜单与拖拽选择（触屏/触控板）
  document.addEventListener('dragstart', function (ev) { ev.preventDefault(); });
  document.addEventListener('selectstart', function (ev) { if(state==='playing')ev.preventDefault(); });
  document.addEventListener('mouseup', onMouseUp);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('pointerlockchange', onPointerLockChange);
  document.addEventListener('pointerlockerror', function(){pointerFailed(pointerRequestEpoch);});
  document.addEventListener('fullscreenchange', onFullscreenChange);
  window.addEventListener('blur',function(){pauseGameplay();releaseGameplayInput();});
  document.addEventListener('visibilitychange',function(){if(document.hidden){if(sceneLoadPending)pauseAfterLoad=true;pauseGameplay();releaseGameplayInput();}});
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', onResize);
  // 点击画面重新请求指针锁定（全屏后手势失效的兜底路径）
  document.addEventListener('click', function (ev) {
    if (state !== 'playing' || lockMode !== 'locked') return;
    if (isPointerLocked()) return;
    if(gameMode==='story'&&ev.composedPath().includes(document.getElementById('story-hud')))return;
    var t = ev.target;
    if (t && t.closest && t.closest('.overlay')) return;   // 不抢 UI 的点击
    requestLockWithFallback(true);
  }, false);

  mark('buttons-about-to-bind');
  var btnStart = document.getElementById('btn-start');
  var btnResume = document.getElementById('btn-resume');
  var btnRestart = document.getElementById('btn-restart');
  if (btnStart) btnStart.addEventListener('click', function () { showLevelSelect(); });
  if (btnResume) btnResume.addEventListener('click', function () {
    state = 'playing';hideAllOverlays();requestLockWithFallback(true);
  });
  var btnFullscreen=document.getElementById('btn-fullscreen');
  if(btnFullscreen)btnFullscreen.addEventListener('click',function(){requestGameFullscreen();});
  // ---- 游戏大厅：模式 / 地图 / 房间 ----
  function bind(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }
  bind('btn-spectate-next', nextSpectator);
  bind('btn-spectate-self', returnToCorpseView);
  bind('btn-spectate-pause', pauseGameplay);
  bind('btn-inventory', function () { showInventory(); });
  FishEquipment.slots.forEach(function(slot){bind('lobby-edit-'+slot.id,function(){showInventory(slot.id);});});
  bind('btn-inv-back', function () { showLevelSelect(); });
  // 仓库分类切换（事件委托，按钮是静态的）
  // 注意：冒烟测试的极简 DOM 桩只有 getElementById，没有 querySelectorAll
  var invTabs = (typeof document.querySelectorAll === 'function')
    ? document.querySelectorAll('.inv-tab') : [];
  for (var iti = 0; iti < invTabs.length; iti++) {
    (function (tab) {
      tab.addEventListener('click', function () {
        INVENTORY.tab = tab.getAttribute('data-tab');
        INVENTORY.selected = null;
        renderInventory();
      });
    })(invTabs[iti]);
  }
  bind('btn-lobby-ach', function () { openAchievements(); });
  bind('btn-lobby-settings', function () { openSettings(); });
  bind('btn-pointer-enter', function () { requestLockWithFallback(true); });
  bind('btn-pointer-free', function () { enterFallbackMode(); });
  bind('btn-pointer-back', function () { restartGame(true);showLevelSelect(); });
  bind('btn-lobby-quit', function () { showOverlay('menu'); });
  bind('btn-mode-endless', function () { showMapSelect(); });
  bind('btn-mode-campaign', function () { showStorySelect(); });
  bind('btn-story-1', function () { startStoryStage('story-1-1'); });
  bind('btn-story-2',function(){startStoryStage('story-1-2');});
  bind('btn-story-3',function(){startStoryStage('story-1-3');});
  bind('btn-story-back', function () { showLevelSelect(); });
  bind('btn-story-reset',function(){if(save.story.checkpoint)startStoryStage('story-1-'+FishStoryKit.info(save.story.checkpoint.step)[1],true);});
  bind('btn-story-replay', function () { startStoryStage('story-1-1',true); });
  bind('btn-story-finish', function () { restartGame(true);showStorySelect(); });
  bind('btn-mode-pvp', function () { showRoomList(); });
  bind('btn-map-desert', function () { startEndlessDesert(); });
  bind('btn-map-back', function () { showLevelSelect(); });
  bind('btn-room-create', function () { showCreateRoom(); });
  bind('btn-room-refresh', function () { renderRoomList();showNotice('本地房间列表已刷新'); });
  bind('btn-roomlist-back', function () { showLevelSelect(); });
  bind('btn-cr-create', function () { doCreateRoom(); });
  bind('btn-cr-back', function () { showRoomList(); });
  bind('btn-room-start', function () { startFromRoom(); });
  bind('btn-room-leave', function () { leaveRoom(); });
  bind('btn-room-simjoin', function () { simulateHumanJoin(); });
  var crRules=document.getElementById('cr-rules');
  if(crRules)crRules.addEventListener('change',syncRoomRules);
  if(document.querySelectorAll)document.querySelectorAll('[data-rules]').forEach(function(btn){
    btn.addEventListener('click',function(){quickRules=btn.dataset.rules;refreshQuickRules();});
  });
  var sizeSelect=document.getElementById('lobby-size');
  if(sizeSelect)sizeSelect.addEventListener('change',refreshQuickRules);
  var crModeEl = document.getElementById('cr-mode');
  if (crModeEl) crModeEl.addEventListener('change', updateCreateRoomFillRow);

  bind('btn-result-lobby',function(){restartGame(true);showLevelSelect();});
  if (btnRestart) btnRestart.addEventListener('click', function () {
    // 歼灭战结束后「再来一局」直接载入新的 FPS 对局
    var wasPvp = (gameMode === 'pvp') || PVP.over;
    var rematch=wasPvp?{rules:PVP.rules,team:PVP.myTeam,skins:INVENTORY.loadout.skins,teamSize:PVP.teamSize,difficulty:PVP.difficulty,ticketMultiplier:PVP.ticketMultiplier,roster:PVP.roster}:null;
    restartGame(true);                 // 先完整重置世界，回到主菜单态
    if (wasPvp) {
      PVP.over = false;
      loadGameWorld(function(){startPvp(rematch);},'pvp',rematch.rules); // 保留上一场的人数、难度和额度
    }
  });
  var btnVictoryRestart = document.getElementById('btn-victory-restart');
  if (btnVictoryRestart) btnVictoryRestart.addEventListener('click', function () {
    if (debugMode) { triggerCheatCaught(); return; }    // 开发者模式通关 → 抓到你作弊咯！
    restartGame(true);                                   // 先完整重置世界
    showLevelSelect();                                   // 再回到游戏大厅
  });
  // 奖励卡片：点击选择对应技能（事件委托，卡片动态重建）
  if (dom.rewardCards) {
    dom.rewardCards.addEventListener('click', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.reward-card') : null;
      if (card && card.getAttribute('data-idx') !== null) chooseReward(parseInt(card.getAttribute('data-idx'), 10));
    });
  }
  // 技能面板 -/+ 按钮（仅开发者模式，事件委托）
  if (dom.skillsList) {
    dom.skillsList.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.sk-btn') : null;
      if (!btn || btn.disabled) return;
      var id = btn.getAttribute('data-id');
      var act = btn.getAttribute('data-act');
      if (id) adjustSkill(id, act === 'plus' ? 1 : -1);
    });
  }
  // 技能面板"关闭并继续游戏"按钮（触屏设备无键盘时必需）
  var btnSkillsClose = document.getElementById('btn-skills-close');
  if (btnSkillsClose) btnSkillsClose.addEventListener('click', function () { closeSkills(); });
  // 设置面板：主菜单 / 暂停界面入口 + 关闭按钮 + 控件绑定
  var btnSetMenu = document.getElementById('btn-settings-menu');
  if (btnSetMenu) btnSetMenu.addEventListener('click', function () { openSettings(); });
  var btnSetPause = document.getElementById('btn-settings-pause');
  if (btnSetPause) btnSetPause.addEventListener('click', function () { openSettings(); });
  var btnSetClose = document.getElementById('btn-settings-close');
  if (btnSetClose) btnSetClose.addEventListener('click', function () { closeSettings(); });
  // 暂停界面：回到主菜单（restartGame(true) 会完整清场：敌人/子弹/特效/波次全部重置）
  var btnPauseMenu = document.getElementById('btn-pause-menu');
  if (btnPauseMenu) btnPauseMenu.addEventListener('click', function () {
    if (state !== 'paused' && state !== 'gameover' && state !== 'playing') return;
    restartGame(true);          // 完整重置世界
    showLevelSelect();          // 回到游戏大厅（而不是主菜单）
  });
  // 主菜单：成就一览 / 退出游戏
  var btnAch = document.getElementById('btn-achievements');
  if (btnAch) btnAch.addEventListener('click', function () { openAchievements(); });
  var btnAchClose = document.getElementById('btn-ach-close');
  if (btnAchClose) btnAchClose.addEventListener('click', function () { closeAchievements(); });
  var btnAchReset = document.getElementById('btn-ach-reset');
  if (btnAchReset) btnAchReset.addEventListener('click', function () { resetAchievements(); });
  var btnQuit = document.getElementById('btn-quit');
  if (btnQuit) btnQuit.addEventListener('click', function () { quitGame(); });
  // 设置面板：一键清空本地数据（成就 / 游玩记录 / 最佳记录，设置保留）
  var btnWipe = document.getElementById('btn-wipe-data');
  if (btnWipe) btnWipe.addEventListener('click', function () { wipeLocalData(); });
  bindSettingsInputs();
  applySettings();          // 读档后立即应用音量 / 灵敏度 / 画质
  var btnLevelDesert = document.getElementById('btn-level-desert');
  var btnLevelBack = document.getElementById('btn-level-back');
  if (btnLevelDesert) btnLevelDesert.addEventListener('click', function () {
    if (state !== 'levelSelect') return;
    startEndlessDesert();
  });
  if (btnLevelBack) btnLevelBack.addEventListener('click', function () {
    state = 'menu';
    showOverlay('menu');
  });
  // ---- 射击对战：入口 / 开始 / 返回 ----
  var btnPvpMode = document.getElementById('btn-pvp-mode');
  if (btnPvpMode) btnPvpMode.addEventListener('click', function () {
    if (state !== 'levelSelect') return;
    startQuickPvp();
  });
  document.getElementById('loading-back').addEventListener('click',function(){document.getElementById('loading-overlay').classList.add('hidden');restartGame(true);});
  mark('buttons-bound');
  animate();
  mark('animate-called');
}

// 供无头冒烟测试与调试使用
window.FishGame = {
  init: init,
  __debug: {
    getVoiceStats:function(){return voices?voices.stats():{played:0,voices:[]};},
    updateVoices:function(){if(voices)voices.update();},
    playGrenadeVoice:playGrenadeVoice,
    explodeGrenade:explodeGrenade,
    getGun: function(){return gun;},
    getWeaponSlots:function(){return Object.assign({},weaponSlots);},getWeaponStock:playerWeaponStock,
    getDroppedWeapons:droppedWeapons,dropWeapon:function(){return dropPlayerWeapon(false);},pickupWeapon:pickupWeapon,aimedDroppedWeapon:aimedDroppedWeapon,
    spawnDroppedWeapon:spawnDroppedWeapon,botTakeWeapon:botTakeWeapon,pvpScavenge:pvpScavenge,pvpAvoidGrenades:pvpAvoidGrenades,

    getCombatFxStats: function(){return combatFx.stats();},
    getRadiation: function(){return radiation.snapshot();},
    getBomberFxStats: function(){return {world:bomberFx?bomberFx.stats():null,screen:radiationScreen?radiationScreen.stats():null};},
    explodeBomber: explodeBomber,
    clearRadiation: function(){clearRadiation(false);},
    renderFrame: renderGameView,
    setRenderStyle:function(name){FishRenderStyle.setPreset(name);applyEnvTheme(envIndex,false);return this.getRenderStyle();},
    getRenderStyle:function(){return {materials:window.FishRenderStyle?FishRenderStyle.stats():null,pipeline:renderPipeline?renderPipeline.stats():null};},
    getVisualPreferences:function(){return {style:'western',styleEditable:false,volumetricFog:save.settings.volumetricFog,editable:canChangeAtmosphere()};},
    getParticles: function(){return particles;},
    fireBossBall: fireBossBall,
    updateBossWeaponAim: updateBossWeaponAim,
    setParticles: function(on){save.settings.particles=!!on;if(!on&&window.FishArcadeFX)FishArcadeFX.clear();if(!on && combatFx)combatFx.clear();},
    previewExplosion: function(x,y,z,r){if(save.settings.particles){var p=new THREE.Vector3(x,y,z);combatFx.explosion(p,r||4);spawnBurst(p,0xffce83,28,5);}},
    getState: function () { return state; },
    getCamFx: function () { return camFx; },
    getWave: function () { return wave; },
    getTide: function(){return tideRun&&tideRun.status();},
    startWave: startWave,
    getComboBonus: function () { return comboBonus(); },
    getAchievements: function () { return JSON.parse(JSON.stringify(save.achievements)); },
    killNearest: function () {
      var best = null, bd = Infinity;
      for (var i = 0; i < enemies.length; i++) {
        var en = enemies[i];
        if (!en.alive) continue;
        var dx = en.mesh.position.x - player.pos.x, dz = en.mesh.position.z - player.pos.z;
        var d = dx * dx + dz * dz;
        if (d < bd) { bd = d; best = en; }
      }
      if (best) { killFish(best, best.mesh.position.clone()); return true; }
      return false;
    },
    getVoiceState: function (idx) {
      var list = [];
      for (var i = 0; i < enemies.length; i++) {
        var en = enemies[i];
        list.push({ i: i, alive: en.alive, hasVoice: !!en.voiceAudio, paused: en.voiceAudio ? en.voiceAudio.paused : null });
      }
      return list;
    },
    enterGameWorld: enterGameWorld,       // 测试用：构建游戏世界
    unloadGameScene: unloadGameScene,     // 测试用：卸载游戏世界
    showMuzzleFlash: function (on) {   // 测试/截图用：强制显示枪口火焰
      if (!gun.flashMesh) return null;
      gun.flashMesh.visible = !!on;
      if (gun.light) gun.light.intensity = on ? 6 : 0;
      return {
        weapon: currentWeapon,
        flashZ: +gun.flashMesh.position.z.toFixed(3),
        lightZ: gun.light ? +gun.light.position.z.toFixed(3) : null,
      };
    },
    getBloom: function () { return { bloom: +spreadBloom.toFixed(3), spread: +spreadNow().toFixed(5), recoilSeq: recoilSeq }; },
    testShoot: function (n) { for (var i = 0; i < (n || 1); i++) shootOnce(); return spreadBloom; },
    getLobby: function () {
      return {
        rooms: LOBBY.rooms.length,
        current: LOBBY.current ? LOBBY.current.name : null,
        mode: LOBBY.current ? LOBBY.current.mode : null,
        fillAI: LOBBY.current ? LOBBY.current.fillAI : null,
        humans: LOBBY.current ? roomHumanCount(LOBBY.current) : 0,
        capacity: LOBBY.current ? roomCapacity(LOBBY.current) : 0,
        slots: LOBBY.current ? roomSlots(LOBBY.current) : null,
      };
    },
    simJoin: function () { return simulateHumanJoin(); },
    getCrouch: function () { return { t: +crouchT.toFixed(3), eye: +eyeHeightNow().toFixed(3), base: CFG.eyeHeight }; },
    setCrouch: function (v) { crouchT = Math.max(0, Math.min(1, v)); syncCamera(); },
    pvpHitTest: function (dist, atHead) {
      var bot = enemies.filter(function (e) { return e.isBot && e.alive; })[0];
      if (!bot) return null;
      var r=pvpHitDamage(bot,dist,{part:atHead?'head':'chest',multiplier:atHead?1.75:1});
      return { damage: +r.damage.toFixed(2), isHead: r.isHead };
    },
    startPvp: startPvp,
    getPvpTactics: function(){return pvpTactics;},
    getConquest: function(){return conquest;},
    getPvpActors: function(){return pvpBuildActors();},
    getDeathView: function(){return deathView?{mode:deathView.mode,targetId:deathView.targetId,yaw:deathView.yaw,pitch:deathView.pitch,distance:deathView.distance,age:deathView.age,center:deathView.center.clone(),needsRelease:deathView.needsRelease}:null;},
    pvpSnapshot: function(){return {tickets:Object.assign({},PVP.tickets),limit:PVP.ticketLimit,teamSize:PVP.teamSize,respawn:PVP.respawnT,protection:PVP.protection,roundTime:PVP.roundTime,clock:PVP.clock,actors:enemies.filter(function(e){return e.isBot;}).map(function(e){return {id:e.pvpId,team:e.team,x:e.mesh.position.x,z:e.mesh.position.z,alive:e.alive,hp:e.hp,state:e.aiState,respawn:e.respawnTimer,kills:e.kills,deaths:e.deaths,shots:e.brain.shots,mag:e.brain.magazines.rifle,memory:e.brain.memory};})};},
    pvpSetTickets: function(red,blue){PVP.tickets.red=Math.max(1,red|0);PVP.tickets.blue=Math.max(1,blue|0);updatePvpScore();},
    pvpDamageBot: function(index,damage){var e=enemies.filter(function(e){return e.isBot;})[index];if(e){e.protection=0;pvpDamageBot(e,damage,true);}},
    getPvp: function () {
      return {
        mode: gameMode, active: PVP.active, over: PVP.over, resultWin:PVP.resultWin,
        rules:PVP.rules,tickets:Object.assign({},PVP.tickets),ticketLimit:PVP.ticketLimit,conquest:conquest&&conquest.snapshot(),
        roundState: PVP.roundState, prepareT: +(PVP.prepareT || 0).toFixed(2),
        roundNum: PVP.roundNum, myRounds: PVP.myRounds, botRounds: PVP.botRounds,
        winRounds: PVP.winRounds, maxRounds: PVP.maxRounds,
        bots: pvpAliveBots(),
        botTotal: enemies.filter(function (e) { return e.isBot; }).length,
        weapon: currentWeapon,
        mySkin: PVP.mySkin, myTeam:PVP.myTeam,teamSkins:PVP.teamSkins, myWeapon: PVP.myWeapon,myPrimary:PVP.myPrimary,myChest:PVP.myChest,myGoggles:PVP.myGoggles,
      };
    },
    pvpSetRound: function (mine, bots, round) {
      PVP.myRounds = mine | 0; PVP.botRounds = bots | 0;
      if (round) PVP.roundNum = round | 0;
      updatePvpScore();
      updatePvpScore();
    },
    pvpKillBot: function () {
      if (PVP.roundState !== 'live') return false;      // 准备/结算阶段不计击杀
      // Resolve the enemy relative to the player's selected faction.
      var bot = enemies.filter(function (e) { return e.isBot && e.alive && e.team !== PVP.myTeam; })[0];
      if (!bot) return false;
      bot.hp = 0;
      killFish(bot, bot.mesh.position.clone());
      return true;
    },
    pvpHurtPlayer: function (d) {
      PVP.protection=0;player.hp = 1; hurtCd = 0; hurtCdByKind = { melee: 0, ranged: 0, blast: 0 };
      damagePlayer(d || 50, { name: '测试', atk: '射击' });
      return player.hp;
    },
    setDifficulty: function (k) { save.settings.difficulty = DIFFICULTY[k] ? k : 'normal'; },
    getDifficulty: function () { return { key: save.settings.difficulty || 'normal', name: difficultyNow().name, enemyDmg: difficultyNow().enemyDmg, supplyMul: difficultyNow().supplyMul }; },
    getEnvMod: function () { return JSON.parse(JSON.stringify(envMod)); },
    getAmmoTension: ammoTension,
    getAmmoBoxChance: function () { return { tension: ammoTension(), chance: ammoBoxChance() }; },
    getEnvRule: function () { return ENV_THEMES[envIndex].rule || ''; },
    getRewardOptionsPreview: pickRewardOptions,          // 测试用：预览三选一
    getAchievementCount: function () { return Object.keys(ACHIEVEMENTS).length; },
    getKnifeRange: function () { return viewCharacter&&viewCharacter.readBlade()?viewCharacter.readBlade().length:0; },
    getCharacters: function(){return {stats:FishCharacters.stats(),local:localCharacter,view:viewCharacter,lastHit:lastPartHit};},
    getRagdolls:function(){return {stats:ragdollSystem?ragdollSystem.stats():null,records:ragdollSystem?Array.from(ragdollSystem.records):[],local:localCorpse};},
    getScope:function(){return {held:scopeHeld,inputHeld:scopeInputHeld,cycle:sniperCycle&&{time:sniperCycle.time,duration:FishSniperCycle.duration,reloadQueued:sniperCycle.reloadQueued},blend:scopeBlend,fov:camera.fov,spread:spreadNow(),eligible:reconEligible(),readyAt:reconReadyAt,activeUntil:reconActiveUntil,clock:PVP.clock,fx:reconFx&&reconFx.stats()};},
    getEquipment:function(){return {chest:player.chest,reloadSeconds:playerReloadTime(),player:player.helmet,goggles:player.goggles,plan:PVP.helmetPlan,loose:ragdollSystem?Array.from(ragdollSystem.loose):[]};},
    equipHelmet:function(owner,id,character){equipHelmet(owner,owner===player?localCharacter:owner.character,id,character||'deepseek');},
    damageBot:pvpDamageBot,
    collideActors:function(dt){separateEnemies(dt||0);},
    killEnemy:function(e){if(e&&e.alive)killFish(e,e.mesh.position.clone());},
    syncCharacters: function(dt){updateCharacters(dt||0);},
    characterRay:characterRay,
    playerRay:playerRay,
    botFire:pvpBotShoot,
    knifeAttack: knifeAttack,                            // 测试用：匕首攻击（true = 重击）
    getKnifeCd: function () { return knifeCd; },
    getWeapon: function () { return currentWeapon; },
    getWeaponSwitch: function () { return weaponSwitch ? { from: weaponSwitch.from, to: weaponSwitch.to, t: weaponSwitch.t, duration: weaponSwitch.duration, swapped: weaponSwitch.swapped } : null; },
    getKillMedal: function () { return Object.assign({},killMedal); },
    getImmersiveState: function () { return { fullscreen: !!document.fullscreenElement, keyboard: keyboardLockState, pointerPending: pointerRequestPending }; },
    getMoveSpeedNow: function () {                       // 测试用：当前有效移速
      var wpen = weaponSpeedPenalty();
      return CFG.walkSpeed * wpen.base * (1 + upgrades.speed * CFG.upgradeSpeedPerLevel + comboBonus().speed) * wpen.final;
    },
    getAmmoLimits: function () {
      var def = weaponDef();
      var info = magTierInfo(currentWeapon);
      return {
        weapon: currentWeapon,
        magSize: magSizeNow(),
        reserveMax: reserveMaxNow(currentWeapon),
        reserveStart: def.reserveStart,
        tier: magTier[currentWeapon] || 0,
        tierName: info ? info.name : '标准弹夹',
        magTiers: (MAG_TIERS[currentWeapon]||[]).map(function (x) { return { name: x.name, size: x.size }; }),
      };
    },
    giveMagTier: function (weapon, tier) {              // 测试用：直接设置扩容等级
      magTier[weapon] = tier;
      if (weapon === currentWeapon) ammo.magSize = magSizeNow();
      return magSizeNow();
    },
    spawnMagAt: function (weapon, tier, x, z) {         // 测试用：在指定坐标生成扩容弹夹道具
      var p = new THREE.Vector3(x, 0, z);
      var mesh = buildMagItem(weapon, tier, p);
      scene.add(mesh);
      items.push({ mesh: mesh, type: 'mag', weapon: weapon, tier: tier, phase: 0 });
      return { weapon: weapon, tier: tier };
    },
    spawnMagDrop: function (weapon, tier) {             // 测试用：在玩家附近生成一个扩容弹夹道具
      var p = player.pos.clone();
      p.x += 1.2;
      spawnMagItem(p);
      var last = items[items.length - 1];
      if (last && last.type === 'mag' && weapon) { last.weapon = weapon; last.tier = tier; }
      return last ? { weapon: last.weapon, tier: last.tier } : null;
    },
    setEnvTheme: applyEnvTheme,                          // 测试用：切换环境主题
    getEnvTheme: function () { return { index: envIndex, name: ENV_THEMES[envIndex].name }; },
    bossFxAt: function (x, z) {                          // 测试用：在指定位置播出场光圈
      spawnBossEntranceFx(new THREE.Vector3(x, 0, z));
    },
    spawnBossNow: spawnBoss,                             // 测试用：立即生成一只 Boss
    clearBossNow: function () {                          // 测试用：移除当前 Boss
      if (boss) { removeEnemyVisual(boss); boss = null; hideBossBar(); }
    },
    getBossVariant: function () {
      return boss ? { name: boss.variant.name, mode: boss.mode, hp: boss.hp, maxHp: boss.maxHp } : null;
    },
    setEnemyHpMax: function (v) { enemyHpNow = v; },     // 测试用
    getEnemyHpMax: function () { return enemyHpNow; },
    killKindForTest: function (kind) {                   // 测试用：击杀指定种类的敌人
      for (var i = 0; i < enemies.length; i++) {
        if (enemies[i].alive && enemies[i].kind === kind) {
          killFish(enemies[i], enemies[i].mesh.position.clone());
          return true;
        }
      }
      return false;
    },
    getSceneStats: function () {
      var meshes = 0;
      scene.traverse(function (o) { if (o.isMesh || o.isSprite || o.isPoints) meshes++; });
      return {
        children: scene.children.length, meshes: meshes,
        envBuilt: envBuilt, envObjects: envObjects.length,
        worldMode: activeWorldMode, mapName: storyRuntime?FishStoryKit.info(storyRuntime.step)[2]:storyHome?storyHome.name:fpsMap ? fpsMap.name : '沙海哨站', arena: storyHome?playerArenaLimit():fpsMap ? fpsMap.half : CFG.arena, modelParts: fpsMap ? fpsMap.modelParts : null,
        obstacles: obstacles.length, wallMeshes: wallMeshes.length,
        enemies: enemies.filter(function (e) { return e.alive; }).length,
        trackedEnemies: enemies.length,
        renderCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      };
    },
    getRandomCovers: function () { return randomCovers.map(function (m) { return { x: +m.position.x.toFixed(2), z: +m.position.z.toFixed(2) }; }); },
    respawnCovers: spawnRandomCovers,
    clearCovers: clearRandomCovers,     // 测试用：清空随机掩体，验证固定地图行为
    getStats: function () { return JSON.parse(JSON.stringify(save.stats || {})); },
    getUpgradeEffects: function () {
      return {
        magSize: magSizeNow(), nade: nadeDamageNow(), armorMax: armorMaxNow(),
        gunDamage: gunDamageNow() * weaponDef().damageMul,
        weapon: currentWeapon,
        upgrades: JSON.parse(JSON.stringify(upgrades)),
      };
    },
    setUpgrade: function (id, lv) { upgrades[id] = lv; refreshUpgradesMaxFlag(); },
    rollDamageSample: function (n) {
      var crit = 0, total = 0;
      for (var i = 0; i < (n || 100); i++) { var r = rollGunDamage(); if (r.isCrit) crit++; total += r.damage; }
      return { crit: crit, avg: total / (n || 100) };
    },
    getGunDamage: function () { return gunDamageNow(); },
    setComboRank: function (r) { combo.rank = r; combo.score = Math.max(1, (CFG.comboRankPoints[r] || 1)); },
    getStage: function () { return currentStage(); },
    getBossKillCount: function () { return bossKillCount; },
    setBossKillCount: function (n) { bossKillCount = n; checkStageUp(); },
    getWaveComposition: function (st) {
      return buildWaveComposition(st || currentStage());
    },
    killAllEnemies: function () {
      // 测试用：清空当前波次全部敌人（模拟玩家清波）
      for (var i = 0; i < enemies.length; i++) {
        if (enemies[i].alive) { enemies[i].alive = false; enemies[i].respawnTimer = 99999; enemies[i].mesh.visible = false; }
      }
    },
    getScore: function () { return score; },
    getKills: function () { return kills; },
    getPlayer: function () { return player; },
    updatePlayer: updatePlayer,
    getMap: function(){return fpsMap;},
    getCamera: function(){return camera;},
    getEnemies: function () { return enemies; },
    getObstacles: function () { return obstacles; },
    getWallMeshes: function(){return wallMeshes;},
    isFishReady: function () { return fishTexReady; },
    shootOnce: shootOnce,
    nadeThrow: throwGrenade,
    nadeBegin: beginGrenade,
    nadeRelease: releaseGrenade,
    getGrenadeAction: function(){return grenadeAction?{phase:grenadeAction.phase,fuse:grenadeAction.fuse,t:grenadeAction.t,animTime:grenadeAction.animTime,armed:grenadeAction.armed,released:grenadeAction.released,releasePending:grenadeAction.releasePending}:null;},
    switchWeapon: switchWeapon,
    damagePlayer: damagePlayer,
    update: update,
    restart: restartGame,
    pressKey: function (code, down) { keys[code] = down; },
    releaseKeys: function () { keys = Object.create(null); },
    getLockMode: function () { return lockMode; },
    isPointerLocked: isPointerLocked,
    forceFallback: enterFallbackMode,      // 测试用：强制进入拖动瞄准模式
    notifyLockChange: onPointerLockChange, // 测试用：手动触发锁定变化处理
    getAmmo: function () { return ammo; },
    setAmmo: function (mag, reserve) {
      ammo.mag = mag; ammo.reserve = reserve;
      ammo.reloading = false; ammo.reloadTimer = 0;
      updateAmmoHUD();
      updateHUD();
    },
    getItems: function () { return items; },
    getBoss: function () { return boss; },
    /** 冻结/解冻 Boss（截图摆拍用，防止 updateBoss 每帧覆盖位置） */
    freezeBoss: function (v) { if (boss) boss.frozen = !!v; return !!boss; },
    /** 调试：锁定/解锁相机（传 {x,y,z,tx,ty,tz} 锁定到指定位置与朝向，传 null 解锁） */
    setDebugCamera: function (v) {
      if (!v) { debugCameraOverride = null; return true; }
      camera.position.set(v.x, v.y, v.z);
      camera.lookAt(v.tx, v.ty, v.tz);
      debugCameraOverride = v;
      return true;
    },
    /** 调试：剧情模式里隐藏/显示第一人称武器与战斗 HUD */
    setWeaponVisible: function (v) {
      var g = window.FishCharacters && FishCharacters.armsGroup ? FishCharacters.armsGroup : null;
      if (g) g.visible = !!v;
      document.body.classList.toggle('story-no-weapon', !v);
      return true;
    },
    /** 预览剧情第一幕「家」场景（开发用） */
    previewStoryHome: function () {
      startStoryStage('story-1-1',true);
      return true;
    },
    getStory: function(){return {runtime:storyRuntime,home:storyHome,saved:save.story};},
    /** 截图摆拍：把目标摆到玩家正前方，其余敌人移出视野。
     *  kind 为 'boss' 时摆 Boss，否则按 kind 匹配普通敌人。 */
    poseForShot: function (kind, dist) {
      dist = dist || 11;
      player.pos.set(0, 0, 18); player.yaw = 0; player.pitch = 0.05;
      var target = null, i;
      if (kind === 'boss') {
        target = boss;
      } else {
        for (i = 0; i < enemies.length; i++) {
          if (enemies[i] && enemies[i].alive && enemies[i].kind === kind) { target = enemies[i]; break; }
        }
      }
      if (!target || !target.mesh) return false;
      target.mesh.position.set(0, target.baseY || CFG.fishBaseY, 18 - dist);
      target.mesh.rotation.y = Math.PI;
      if (target.hp !== undefined && target.maxHp) target.hp = target.maxHp;
      for (i = 0; i < enemies.length; i++) {
        var o = enemies[i];
        if (o && o !== target && o.mesh) {
          o.mesh.position.set(o.mesh.position.x + 90, o.baseY, o.mesh.position.z + 90);
        }
      }
      return true;
    },
    getBossShots: function () { return bossShots; },
    setBossTimer: function (v) { bossTimer = v; },
    getBossMisses: function () { return bossMisses; },
    getBgmInfo: function () {
      return {
        exists: !!bgmEl,
        loop: bgmEl ? bgmEl.loop : false,
        volume: bgmEl ? bgmEl.volume : 0,
        paused: bgmEl ? bgmEl.paused : true,
        overExists: !!overEl,                                    // 战败曲资源
        overPaused: overEl ? overEl.paused : true,
        overVolume: overEl ? overEl.volume : 0,
        result: {win:PVP.resultWin,team:pvpVictoryTeam,src:pvpVictoryEl?pvpVictoryEl.getAttribute('src'):null,
          selected:state==='gameover'?(gameMode==='pvp'&&PVP.over&&PVP.resultWin===true?'victory-'+PVP.myTeam:'defeat'):null,
          start:0,loop:pvpVictoryEl?pvpVictoryEl.loop:false,ready:pvpVictoryReady,
          time:pvpVictoryEl?pvpVictoryEl.currentTime:0,paused:pvpVictoryEl?pvpVictoryEl.paused:true,
          volume:pvpVictoryEl?pvpVictoryEl.volume:0,duration:pvpVictoryEl&&isFinite(pvpVictoryEl.duration)?pvpVictoryEl.duration:0},
        bossExists: !!bossEl,                                    // Boss 战斗曲资源
        bossTempo: bossMusicTempo,
        bossVol: bossMusicVol,
        progressExists: !!progressEl,                                // "进步的小曲"资源
        progressOn: progressMusicOn,
        menuExists: !!menuEl,                                        // "来去曼波"资源
        menuOn: menuMusicOn,
        menuVol: menuMusicVol,
      };
    },
    openSkills: openSkills,
    closeSkills: closeSkills,
    isSkillsOpen: function () { return state === 'skills'; },
    adjustSkill: adjustSkill,
    triggerCheatCaught: triggerCheatCaught,
    closeCheatCaught: closeCheatCaught,
    // ---- 开发者模式 ----
    isDebugMode: function () { return debugMode; },
    enterDebug: enterDebugMode,
    exitDebug: exitDebugMode,
    getDebugLogs: function () { return debugLogs.map(function (l) { return l.el.textContent; }); },
    setBossMisses: function (v) { bossMisses = v; },
    inertEnemies: function () {
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (e.alive) {
          e.state = 'patrol';
          e.seeCheckTimer = 9999;       // 冻结发现检测
          e.lostTimer = 0;
          e.waypoint.set(e.mesh.position.x, 0, e.mesh.position.z);
          e.waitTimer = 9999;
        }
      }
    },
    spawnTestShell: function (x, y, z, vx, vy, vz) {
      var ball = new THREE.Group();
      var body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x444a52, roughness: 0.4, metalness: 0.65 }));
      ball.add(body);
      ball.position.set(x, y, z);
      scene.add(ball);
      var sh = { mesh: ball, vel: new THREE.Vector3(typeof vx === 'number' ? vx : 0, typeof vy === 'number' ? vy : 0, typeof vz === 'number' ? vz : 7), life: 30, hits: 0 };
      bossShots.push(sh);
      return sh;
    },
    spawnBoss: function () { spawnBoss(); },
    getNadeCount: function () { return nadeCount; },
    setNadeCount: function (v) { nadeCount = v; updateNadeHUD(); },
    getGrenades: function () { return grenades; },
    getFishBullets: function () { return fishBullets; },
    clearProjectiles: function () {
      clearGrenadeAction();
      for (var i = 0; i < fishBullets.length; i++) scene.remove(fishBullets[i].mesh);
      fishBullets = [];
      for (var j = 0; j < bossShots.length; j++) FishArt.disposeTree(bossShots[j].mesh);
      bossShots = [];
      for (var k = 0; k < grenades.length; k++) FishArt.disposeTree(grenades[k].mesh);
      grenades = [];
    },
    getFireCount: function () { return dbgFireCount; },
    // ---- 连杀评级调试接口 ----
    comboAdd: function (points) { addComboPoints(points); },
    comboGet: function () { return { score: combo.score, rank: combo.rank, timer: combo.timer, rankName: combo.rank >= 0 ? CFG.comboRanks[combo.rank] : null }; },
    comboReset: resetCombo,
    comboRankPoints: function () { return CFG.comboRankPoints; },
    // ---- 局内强化调试接口（无尽模式） ----
    getUpgrades: function () { return upgrades; },
    setUpgradeLevel: function (id, lv) { upgrades[id] = lv; refreshUpgradesMaxFlag(); },
    getRewardOptions: function () { return rewardOptions; },
    chooseReward: chooseReward,
    getGrowth: function () {
      return { bossKillCount: bossKillCount, enemyHpNow: enemyHpNow, meleeAtkBonus: meleeAtkBonus,
        rangedAtkBonus: rangedAtkBonus, bossHpNext: bossHpNext, bossBallDmgNow: bossBallDmgNow, fishCapNow: fishCapNow };
    },
    getArmor: function () { return armorStacks; },
    setArmor: function (v) { armorStacks = v; updateArmorHUD(); },
    spawnArmorItem: spawnArmorItem,
    isRewardOpen: function () { return state === 'reward'; },
    isMaxAll: function () { return upgradesAllMax; },
    setBossHp: function (v) { if (boss) { boss.hp = v; } },
    simulateGrowth: function () { growEnemies(); },
    resetProgression: function () {
      upgrades = {
    dmg: 0, refund: 0, heal: 0, nade: 0, speed: 0,
    crit: 0, pierce: 0, nadedmg: 0, armorup: 0, vampire: 0,
  };
      upgradesAllMax = false;
      bossKillCount = 0;
      rewardOptions = null;
      enemyHpNow = 1;
      meleeAtkBonus = 0;
      rangedAtkBonus = 0;
      bossHpNext = CFG.bossHp;
      bossBallDmgNow = CFG.bossBallDamage;
      fishCapNow = CFG.fishCount;
      armorStacks = 0;
      armorTimer = CFG.armorInterval;
      updateArmorHUD();
    },
    spawnEnemy: function (kind, x, z) {
      return spawnFish(new THREE.Vector3(x, 0, z), kind || 'normal');
    },
    spawnShooter: function (x, z) {
      var e = spawnFish(new THREE.Vector3(x, 0, z));
      e.ranged = true;
      e.speedMul = 1.0;
      if (e.gunMesh) e.gunMesh.visible = true;
      if (e.swordMesh) e.swordMesh.visible = false;   // 射手不持剑（保持互斥）
      return e;
    },
    removeBoss: function () {
      if (boss) { removeEnemyVisual(boss); boss = null; }
      for (var i = 0; i < bossShots.length; i++) FishArt.disposeTree(bossShots[i].mesh);
      bossShots = [];
      hideBossBar();
    },
    spawnTestItem: function (type, x, z) {
      var mesh = buildItem(type, new THREE.Vector3(x, 0, z));
      scene.add(mesh);
      items.push({ mesh: mesh, type: type, phase: 0 });
      return items[items.length - 1];
    },
    reload: requestReload,
    setHp: function (v) { player.hp = v; updateHUD(); },
    resetHurt: function () { hurtCd = 0; hurtCdByKind = { melee: 0, ranged: 0, blast: 0 }; },
    setState: function (s) { state = s; },
    enterFallback: enterFallbackMode,
    requestLock: requestLockWithFallback,
    CFG: CFG,
  },
};

// 自动启动：脚本位于 body 末尾，DOM 已就绪，直接初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { init(); });
} else {
  init();
}

})();
