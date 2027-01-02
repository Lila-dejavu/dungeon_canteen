const APP_VERSION='v1.4.1';
/* ===== v0.7.1 防雙擊/捏合放大（iOS Safari 不理 viewport user-scalable）===== */
['gesturestart','gesturechange','gestureend'].forEach(function(t){document.addEventListener(t,function(e){e.preventDefault()},{passive:false})});
document.addEventListener('dblclick',function(e){e.preventDefault()},{passive:false});
document.addEventListener('touchmove',function(e){if(e.touches.length>1)e.preventDefault()},{passive:false});
/* ===== src/data.js ===== */
// ===== 資料模組：夥伴 / 魔物 / 食材稀有度 / 裝備 / 食譜（只放資料，不放流程邏輯）=====
const LEADER={id:'liya',line:'地下城食堂的店長。劍與湯鍋，都是她的武器。',name:'梨亞',cls:'劍士',sprite:'hero1',hue:0,lv:5,hp:86,maxHp:86,mp:18,maxMp:18,atk:22,spd:12,skill:{name:'疾風斬',mp:6,type:'dmg',mult:1.7}};
const POOL=[
 {id:'noah',line:'愛讀書的法師，火球術之外最愛熱茶。',name:'諾亞',cls:'法師',sprite:'hero2',hue:0,lv:5,hp:58,maxHp:58,mp:42,maxMp:42,atk:14,spd:9,skill:{name:'火球術',mp:8,type:'dmg',mult:2.3}},
 {id:'mina',line:'鈴聲一響就讓人安心的治癒師。',name:'米娜',cls:'治癒師',sprite:'hero3',hue:0,lv:5,hp:64,maxHp:64,mp:38,maxMp:38,atk:12,spd:11,skill:{name:'治癒之鈴',mp:7,type:'heal',amount:36}},
 {id:'takumi',line:'看風向走路的弓手，箭比話多。',name:'拓真',cls:'弓手',sprite:'hero4',hue:0,lv:5,hp:72,maxHp:72,mp:24,maxMp:24,atk:19,spd:15,skill:{name:'穿心箭',mp:5,type:'dmg',mult:1.65}},
 {id:'aira',line:'冰法師。冰花在她手裡會變成漂亮的東西。',name:'艾拉',cls:'冰法師',sprite:'hero_aira',hue:0,lv:5,hp:60,maxHp:60,mp:40,maxMp:40,atk:15,spd:10,skill:{name:'冰錐術',mp:7,type:'dmg',mult:2.05}},
 {id:'sakura',line:'巫女。願食堂每天都有人笑著說好吃。',name:'櫻',cls:'巫女',sprite:'hero_sakura',hue:0,lv:5,hp:66,maxHp:66,mp:36,maxMp:36,atk:13,spd:11,skill:{name:'櫻花治癒',mp:7,type:'heal',amount:34}},
 {id:'ron',line:'遊俠。冒險的終點，是回來吃飯的地方。',name:'羅恩',cls:'遊俠',sprite:'hero_ron',hue:0,lv:5,hp:76,maxHp:76,mp:20,maxMp:20,atk:20,spd:14,skill:{name:'連射',mp:5,type:'dmg',mult:1.55}},
 {id:'vera',line:'劍士。守護別人，是她在食堂學會的事。',name:'薇拉',cls:'劍士',sprite:'hero_vera',hue:0,lv:5,hp:84,maxHp:84,mp:16,maxMp:16,atk:21,spd:13,skill:{name:'旋風斬',mp:6,type:'dmg',mult:1.65}},
 {id:'kain',line:'術士。黑暗不可怕，可怕的是沒人一起看星星。',name:'凱恩',cls:'術士',sprite:'hero_kain',hue:0,lv:5,hp:56,maxHp:56,mp:44,maxMp:44,atk:14,spd:9,skill:{name:'暗影彈',mp:8,type:'dmg',mult:2.35}},
];

// ===== v1.2.0 量產框架：職業夥伴結構（最終目標 10 職業 × 每職業 5 位 = 50 位夥伴）=====
// 新夥伴只要在 POOL 加一筆並指定 cls，成長/裝備群/治癒判定/詳情頁自動套用；
// 騎士、吟遊詩人先建定義（籌備中），夥伴圖與技能之後分批補上，不用改系統。
// v1.2.1 升級成長調高（Lila：加的是不是很少）：舊值攻+1~2/HP+4~10，
 // 相對怪物每層 HP/攻漲幅太無感。新值依職業定位拉開：
 // 騎士最肉、法師/術士 MP 與攻、治癒 MP 多攻少、弓手/遊俠每級加速度。
 // spdEvery=每幾級速度+1。升級/招募縮放/詳情頁/演出共用同一張表。
// v1.2.2 防禦成長（Lila：升級為什麼都不加防禦、B5 被打一下跳 20 多）：
// 以前防禦只來自防具/套裝（約 +2~8），傷害公式 40/(40+防禦) 幾乎吃不到減傷。
// 現在每職業有 Lv.5 基礎防禦 baseDef＋每級防禦成長 def：騎士最高、劍士次之、
// 弓手/遊俠中等、法師/術士/冰法師/治癒師/巫女/吟遊詩人較低但每級都加。
// 校準（合理等級＋當層防具）：B5 Lv.7 單次受傷約 16~18（舊 20 多）、脆皮約 4~5 下倒；
// B8 Lv.8 約 20~25、B12 Lv.10 約 21~28、B16 Lv.12 約 23~32，深層仍打得痛、不無敵。
const CLASS_DEFS={
 '劍士':{role:'攻堅',equipGroup:0,baseDef:12,growth:{hp:12,mp:3,atk:3,def:2,spdEvery:2},planned:5},
 '法師':{role:'爆發',equipGroup:1,baseDef:7,growth:{hp:7,mp:6,atk:3,def:1,spdEvery:3},planned:5},
 '治癒師':{role:'治療',equipGroup:3,baseDef:8,growth:{hp:9,mp:5,atk:2,def:1,spdEvery:2},planned:5,healer:true},
 '弓手':{role:'速攻',equipGroup:2,baseDef:9,growth:{hp:9,mp:3,atk:3,def:2,spdEvery:1},planned:5},
 '冰法師':{role:'控制',equipGroup:1,baseDef:7,growth:{hp:8,mp:6,atk:3,def:1,spdEvery:2},planned:5},
 '巫女':{role:'治療',equipGroup:3,baseDef:8,growth:{hp:9,mp:5,atk:2,def:1,spdEvery:2},planned:5,healer:true},
 '遊俠':{role:'速攻',equipGroup:2,baseDef:10,growth:{hp:11,mp:3,atk:3,def:2,spdEvery:1},planned:5},
 '術士':{role:'爆發',equipGroup:1,baseDef:7,growth:{hp:7,mp:7,atk:3,def:1,spdEvery:3},planned:5},
 '騎士':{role:'守護',equipGroup:0,baseDef:16,growth:{hp:15,mp:2,atk:3,def:3,spdEvery:3},planned:5,coming:true},
 '吟遊詩人':{role:'支援',equipGroup:3,baseDef:8,growth:{hp:9,mp:5,atk:2,def:1,spdEvery:2},planned:5,coming:true},
};
function classDefOf(h){return CLASS_DEFS[typeof h==='string'?h:h&&h.cls]||{role:'冒險者',equipGroup:0,baseDef:8,growth:{hp:9,mp:3,atk:3,def:1,spdEvery:2},planned:5}}
function baseDefOf(cls,lv){const d=classDefOf(cls);return (d.baseDef||0)+(d.growth.def||0)*Math.max(0,(lv||5)-5)} // 自身防禦（不含裝備/套裝）
function isHealerCls(cls){return !!classDefOf(cls).healer}
function partnersByClass(){const m={};[LEADER,...POOL].forEach(h=>{(m[h.cls]=m[h.cls]||[]).push(h)});return m}
function classFrameworkText(){
 const by=partnersByClass(),live=Object.keys(CLASS_DEFS).filter(c=>by[c]);
 const coming=Object.keys(CLASS_DEFS).filter(c=>CLASS_DEFS[c].coming);
 return `職業 ${live.length}/${Object.keys(CLASS_DEFS).length}・夥伴 ${1+POOL.length}/50（每職業目標 5 位）`+
  (coming.length?`・籌備中：${coming.join('、')}`:'');
}


// ===== v1.3.0 主角外觀＋職業（Lila：主角可以選喜歡的角色圖素當外觀，再選10種職業，舊存檔城鎮花金幣換）=====
// 外觀用現有 9 位角色圖素；職業 10 種（含騎士/吟遊詩人，夥伴還沒出但主角先能選），
// Lv.5 基準數值/技能與該職業夥伴模板一致，成長/防禦/可裝裝備走 CLASS_DEFS。
const LEADER_LOOKS=[
 {sprite:'hero1',name:'梨亞'},{sprite:'hero2',name:'諾亞'},{sprite:'hero3',name:'米娜'},
 {sprite:'hero4',name:'拓真'},{sprite:'hero_aira',name:'艾拉'},{sprite:'hero_sakura',name:'櫻'},
 {sprite:'hero_ron',name:'羅恩'},{sprite:'hero_vera',name:'薇拉'},{sprite:'hero_kain',name:'凱恩'}];
const CLASS_BASE={
 '劍士':{hp:86,mp:18,atk:22,spd:12,skill:{name:'疾風斬',mp:6,type:'dmg',mult:1.7}},
 '法師':{hp:58,mp:42,atk:14,spd:9,skill:{name:'火球術',mp:8,type:'dmg',mult:2.3}},
 '治癒師':{hp:64,mp:38,atk:12,spd:11,skill:{name:'治癒之鈴',mp:7,type:'heal',amount:36}},
 '弓手':{hp:72,mp:24,atk:19,spd:15,skill:{name:'穿心箭',mp:5,type:'dmg',mult:1.65}},
 '冰法師':{hp:60,mp:40,atk:15,spd:10,skill:{name:'冰錐術',mp:7,type:'dmg',mult:2.05}},
 '巫女':{hp:66,mp:36,atk:13,spd:11,skill:{name:'櫻花治癒',mp:7,type:'heal',amount:34}},
 '遊俠':{hp:76,mp:20,atk:20,spd:14,skill:{name:'連射',mp:5,type:'dmg',mult:1.55}},
 '術士':{hp:56,mp:44,atk:14,spd:9,skill:{name:'暗影彈',mp:8,type:'dmg',mult:2.35}},
 '騎士':{hp:96,mp:14,atk:19,spd:9,skill:{name:'守護重擊',mp:6,type:'dmg',mult:1.55}},
 '吟遊詩人':{hp:68,mp:34,atk:13,spd:12,skill:{name:'療癒旋律',mp:7,type:'heal',amount:32}},
};
const LEADER_CHANGE_COST={look:100,cls:200}; // 城鎮換外觀 100 G、轉職 200 G（支出選擇，不是稅）
const EQUIP_GROUP_LABEL=['劍系裝備','杖系裝備','弓系裝備','鈴系裝備'];
function classBaseAt(cls,lv){
 const b=CLASS_BASE[cls]||CLASS_BASE['劍士'],g=growthOf(cls),k=Math.max(0,(lv||5)-5);
 return {maxHp:b.hp+g.hp*k,maxMp:b.mp+g.mp*k,atk:b.atk+g.atk*k,
  spd:b.spd+Math.floor(k/(g.spdEvery||2)),def:baseDefOf(cls,lv||5),skill:b.skill};
}
// 套用外觀＋職業到主角：先卸下裝備/套裝加成再重算，HP/MP 依比例保留（開局全滿），
// 不符新職業的身上裝備自動回背包（不消失），回傳被卸下的裝備名。
function applyLeaderBuild(hero,sprite,cls,opts){
 opts=opts||{};ensureGear(hero);
 gearItems(hero).forEach(it=>applyItemStats(hero,it,-1));
 for(const k of Object.keys(hero.setBonus||{}))applyStatDelta(hero,k,-hero.setBonus[k]);
 hero.setBonus={};
 const hpRatio=opts.full?1:(hero.maxHp>0?Math.min(1,Math.max(0,hero.hp/hero.maxHp)):1);
 const mpRatio=opts.full?1:(hero.maxMp>0?Math.min(1,Math.max(0,hero.mp/hero.maxMp)):1);
 const base=classBaseAt(cls,hero.lv);
 hero.cls=cls;hero.sprite=sprite;hero.hue=0;hero.skill=structuredClone(base.skill);
 hero.maxHp=base.maxHp;hero.maxMp=base.maxMp;hero.atk=base.atk;hero.spd=base.spd;hero.def=base.def;
 hero.hp=Math.max(1,Math.min(hero.maxHp,Math.round(hero.maxHp*hpRatio)));
 hero.mp=Math.max(0,Math.min(hero.maxMp,Math.round(hero.maxMp*mpRatio)));
 const unequipped=[];
 for(const slot of SLOT_KEYS){
  const it=hero.gear[slot];
  if(it&&!canEquip(it,hero)){hero.gear[slot]=null;addItemToBag(it);unequipped.push(itemDisplayName(it))}
 }
 gearItems(hero).forEach(it=>applyItemStats(hero,it,1));
 refreshSetBonus(hero);syncWorn(hero);
 if(hero.id==='liya'&&typeof S!=='undefined'&&S){S.leaderLook=sprite;S.leaderCls=cls}
 return unequipped;
}
let leaderPick={look:'hero1',cls:'劍士'};
function leaderPickCost(mode){
 if(mode!=='town')return 0;
 const h=S.party[0];
 return (leaderPick.look!==h.sprite?LEADER_CHANGE_COST.look:0)
  +(leaderPick.cls!==h.cls?LEADER_CHANGE_COST.cls:0);
}
function leaderSelect(mode){
 const h=S.party[0];
 leaderPick={look:h.sprite,cls:h.cls};
 if(mode==='new'){$('bottom').replaceChildren();$('stage').replaceChildren()}
 renderLeaderSelect(mode);
 if(mode==='new')saveGame({name:'leaderSelect'},{quiet:true}); // 不跳已儲存提示蓋標題
}
function renderLeaderSelect(mode){
 const h=S.party[0];
 const panel=panelShell(mode==='new'?'選擇主角外觀與職業':'轉職・換外觀');
 panel.classList.add('leaderPanel');
 const headClose=panel.querySelector('.panelHead button');
 const confirm=()=>{
  const cost=leaderPickCost(mode);
  if(cost>S.gold)return;
  S.gold-=cost;
  const unequipped=applyLeaderBuild(h,leaderPick.look,leaderPick.cls,{full:mode==='new'});
  renderParty();clearPanelOverlay();
  if(mode==='new')intro(0);
  else drawExplore(`梨亞換好了！現在是${h.cls}，新外觀在城鎮、戰鬥、餐廳都會同步。`
   +(cost?`花了 ${cost} G，還剩 ${S.gold} G。`:'')
   +(unequipped.length?`不符${h.cls}的裝備「${unequipped.join('、')}」已自動回背包，沒有消失。`:''));
 };
 if(headClose){
  if(mode==='new'){headClose.textContent='用預設出發';headClose.onclick=confirm}
  else headClose.onclick=()=>clearPanelOverlay();
 }
 const scroll=el('div','leaderScroll');panel.append(scroll);
 const prev=el('div','leaderPickPreview');
 const prevImg=img(leaderPick.look,'');prevImg.id='leaderPickImg';
 const prevInfo=el('div');
 const prevName=el('div','leaderPickName','梨亞');
 const prevStats=el('div','leaderPickStats','');
 prevInfo.append(prevName,prevStats);prev.append(prevImg,prevInfo);scroll.append(prev);
 scroll.append(el('div','bagSection','外觀（點圖選喜歡的角色圖素）'));
 const lookGrid=el('div','lookGrid');
 LEADER_LOOKS.forEach(l=>{
  const b=el('button','lookBtn'+(leaderPick.look===l.sprite?'':' off'));
  b.dataset.look=l.sprite;b.setAttribute('aria-label','外觀 '+l.name);
  b.append(img(l.sprite,''),el('span','',l.name));
  b.onclick=()=>{leaderPick.look=l.sprite;update()};
  lookGrid.append(b);
 });
 scroll.append(lookGrid);
 scroll.append(el('div','bagSection','職業（10 種，數值・技能・可裝裝備依職業）'));
 const clsGrid=el('div','clsGrid');
 Object.keys(CLASS_DEFS).forEach(cls=>{
  const b=el('button','clsBtn'+(leaderPick.cls===cls?'':' off'));
  b.dataset.cls=cls;b.setAttribute('aria-label','職業 '+cls);
  b.append(document.createTextNode(cls),el('small','',CLASS_DEFS[cls].role));
  b.onclick=()=>{leaderPick.cls=cls;update()};
  clsGrid.append(b);
 });
 scroll.append(clsGrid);
 scroll.append(el('div','bagMsg',mode==='new'
  ?'選好按出發，之後在城鎮地圖「轉職・換外觀」也能花金幣再換（外觀 100 G、轉職 200 G）。'
  :`城鎮換裝服務：換外觀 ${LEADER_CHANGE_COST.look} G、轉職 ${LEADER_CHANGE_COST.cls} G（目前 ${S.gold} G）。轉職後不符職業的身上裝備會自動回背包，不會消失；HP/MP 依比例保留。`));
 const btns=el('div','panelBtns');
 const go=el('button','wide','');go.id='leaderPickGo';go.onclick=confirm;
 btns.append(go);panel.append(btns);
 function update(){
  const base=classBaseAt(leaderPick.cls,h.lv),def=classDefOf(leaderPick.cls);
  prevImg.src=DATA[leaderPick.look];prevImg.dataset.sprite=leaderPick.look;
  prevName.textContent=`梨亞・${leaderPick.cls}`;
  prevStats.textContent=`Lv.${h.lv} ${def.role}・HP ${base.maxHp}・MP ${base.maxMp}・攻 ${base.atk}・防 ${base.def}・速 ${base.spd}\n`
   +`技能「${base.skill.name}」${base.skill.type==='heal'?`單體回復 +${base.skill.amount} HP`:`傷害倍率 ×${base.skill.mult}`}（MP ${base.skill.mp}）\n`
   +`可裝：${EQUIP_GROUP_LABEL[def.equipGroup]}・每級成長 ${growthText(leaderPick.cls)}`;
  panel.querySelectorAll('.lookBtn').forEach(b=>b.classList.toggle('off',b.dataset.look!==leaderPick.look));
  panel.querySelectorAll('.clsBtn').forEach(b=>b.classList.toggle('off',b.dataset.cls!==leaderPick.cls));
  const cost=leaderPickCost(mode);
  go.textContent=mode==='new'?'就用這個外觀與職業出發！'
   :cost===0?'跟現在一樣，不用花錢'
   :S.gold<cost?`金幣不足（需要 ${cost} G，目前 ${S.gold} G）`
   :`確認更換（${cost} G）`;
  go.disabled=mode==='town'&&(cost===0||cost>S.gold);
 }
 update();
}

// 深度縮放：B1-B2 輕鬆、B3 骷髏廚師、B4 辣椒小鬼三隻有壓力、B5 螃蟹起明顯吃力
// v0.5.3 斷崖修正：B1-B7 數值完全不變（淺層手感不變）；B8 起怪物成長斜率逐層遞減
// （一般怪 HP 增量 +0.16→+0.13→+0.10→+0.06→+0.04…，攻 +0.13→+0.10→+0.07→+0.05→+0.03…；
// Boss HP +0.24→+0.18→+0.12→+0.08→+0.05…，攻 +0.18→+0.13→+0.09→+0.06→+0.04…），
// 存活率每層慢慢掉、不再 B7→B8 撞牆、深層尾巴不歸零；越深獎勵照舊越好（金幣/經驗/稀有度未動）
// 怪物種類隨深度增加：B2 紫晶菇怪、B3 骷髏廚師、B4 辣椒小鬼、B5 洞窟螃蟹、B6 石像守護者、B7 蜂蜜熊＋冰晶狐
// 每 3 層一隻 Boss 守寶箱（骷髏廚師→石像守護者→蜂蜜熊王→冰晶狐王輪替），每種怪掉落對應食材
const MON_BASE={
 slime:{name:'睏睏史萊姆',sprite:'slime',mat:'slime',exp:6,hp:58,atk:9,spd:6,drop:{name:'史萊姆果凍',icon:'ing_jelly'}},
 bat:{name:'紫翼蝙蝠',sprite:'bat',mat:'bat',exp:7,hp:44,atk:11,spd:16,drop:{name:'夜翼莓果',icon:'ing_berry'}},
 mushroom:{name:'紫晶菇怪',sprite:'mon_mushroom',mat:'mushroom',exp:7,hp:60,atk:10,spd:7,drop:{name:'紫晶菇',icon:'ing_crystal'}},
 skeleton:{name:'骷髏廚師',sprite:'mon_skeleton',mat:'skeleton',hp:165,atk:14,spd:9,boss:true,drop:{name:'秘製香料',icon:'ing_spice'}},
 chili:{name:'辣椒小鬼',sprite:'mon_chili',mat:'chili',exp:8,hp:46,atk:13,spd:14,drop:{name:'熾心辣椒',icon:'ing_chili'}},
 crab:{name:'洞窟螃蟹',sprite:'mon_crab',mat:'crab',exp:9,hp:62,atk:11,spd:5,drop:{name:'洞窟蟹肉',icon:'ing_crab'}},
 golem:{name:'石像守護者',sprite:'golem',mat:'golem',hp:165,atk:14,spd:9,boss:true,drop:{name:'熾心晶鹽',icon:'ing_salt'}},
 bear:{name:'蜂蜜熊',sprite:'mon_bear',mat:'bear',exp:10,hp:64,atk:14,spd:8,drop:{name:'星光蜂蜜',icon:'ing_honey'}},
 fox:{name:'冰晶狐',sprite:'mon_fox',mat:'fox',exp:11,hp:46,atk:15,spd:18,drop:{name:'冰晶薄荷',icon:'ing_mint'}},
 // v1.1.0 B9-B12 新物種：櫻糰兔→珍珠貝精→雲朵綿羊→小火龍廚師，各掉新食材
 rabbit:{name:'櫻糰兔',sprite:'mon_rabbit',mat:'rabbit',exp:12,hp:52,atk:15,spd:15,drop:{name:'櫻花蜜桃',icon:'ing_peach'}},
 pearl:{name:'珍珠貝精',sprite:'mon_pearl',mat:'pearl',exp:13,hp:68,atk:13,spd:6,drop:{name:'星砂珍珠貝',icon:'ing_pearl'}},
 cloud:{name:'雲朵綿羊',sprite:'mon_cloud',mat:'cloud',exp:14,hp:58,atk:13,spd:12,drop:{name:'天空茶葉',icon:'ing_tea'}},
 dragon:{name:'小火龍廚師',sprite:'mon_dragon',mat:'dragon',exp:16,hp:72,atk:16,spd:10,drop:{name:'龍焰番茄',icon:'ing_tomato'}},
 // v1.1.2 B13-B16 新物種：竹筍貓熊→葡萄小精靈→抹茶狸貓→起司小鼠，各掉新食材
 panda:{name:'竹筍貓熊',sprite:'mon_panda',mat:'panda',exp:17,hp:76,atk:16,spd:8,drop:{name:'翡翠竹筍',icon:'ing_bamboo'}},
 grape:{name:'葡萄小精靈',sprite:'mon_grape',mat:'grape',exp:18,hp:60,atk:17,spd:16,drop:{name:'星夜葡萄',icon:'ing_grape'}},
 tanuki:{name:'抹茶狸貓',sprite:'mon_tanuki',mat:'tanuki',exp:19,hp:80,atk:17,spd:11,drop:{name:'宇治抹茶',icon:'ing_matcha'}},
 mouse:{name:'起司小鼠',sprite:'mon_mouse',mat:'mouse',exp:20,hp:64,atk:18,spd:17,drop:{name:'熔岩起司',icon:'ing_cheese'}},
};
const BOSS_ROTATION=[
 {key:'skeleton',name:'骷髏廚師'},{key:'golem',name:'石像守護者'},
 {key:'rabbit',name:'櫻糰兔女王'},{key:'dragon',name:'龍焰主廚'}, // v1.1.0 B9/B12 守護者換新物種（B3 骷髏、B6 石像不變）
 {key:'tanuki',name:'抹茶狸貓大師'},{key:'mouse',name:'起司鼠王'}, // v1.1.2 B15/B18 守護者
];
const FLOOR_COMP={1:['slime','bat'],2:['mushroom','bat'],4:['chili','slime','bat'],
 5:['crab','bat','chili'],7:['bear','fox','mushroom'],8:['fox','crab','bear'],
 10:['pearl','crab','fox'],11:['cloud','pearl','bear'],
 13:['panda','rabbit','cloud'],14:['grape','pearl','fox'],16:['mouse','dragon','bear']}; // v1.1.2 B13/B14/B16 新物種當家
const DEBUT={2:'紫晶菇怪',3:'骷髏廚師',4:'辣椒小鬼',5:'洞窟螃蟹',6:'石像守護者',7:'蜂蜜熊、冰晶狐',9:'櫻糰兔（櫻糰兔女王守護）',10:'珍珠貝精',11:'雲朵綿羊',12:'小火龍廚師（龍焰主廚守護）',13:'竹筍貓熊',14:'葡萄小精靈',15:'抹茶狸貓（抹茶狸貓大師守護）',16:'起司小鼠'};
function isBossFloor(d){return d%3===0}
function taperInc(table,steps){let sum=0;
 for(let i=0;i<steps;i++)sum+=table[Math.min(i,table.length-1)];return sum}
function normalScale(d){ // B8 起斜率逐層遞減（斷崖修正），B7 以前與舊版完全相同
 if(d<=7)return {hs:1+(d-1)*0.24,as:1+(d-1)*0.20};
 return {hs:2.44+taperInc([0.16,0.13,0.10,0.06,0.04],d-7),
         as:2.20+taperInc([0.13,0.10,0.07,0.05,0.03],d-7)};
}
function bossScale(d){ // Boss B9 起斜率逐層遞減，B6 以前與舊版完全相同
 if(d<=6)return {hp:1.15+(d-3)*0.35,atk:1.15+(d-3)*0.28};
 return {hp:2.20+taperInc([0.24,0.18,0.12,0.08,0.05],d-6),
         atk:1.99+taperInc([0.18,0.13,0.09,0.06,0.04],d-6)};
}
function floorMonsters(d){
 const stars=d>=4?'★'.repeat(Math.min(3,Math.floor((d-1)/3))):'';
 if(isBossFloor(d)){
  const boss=BOSS_ROTATION[(d/3-1)%BOSS_ROTATION.length],base=MON_BASE[boss.key];
  const bs=bossScale(d),hp=Math.round(165*bs.hp*1.5),atk=Math.round(14*bs.atk); // v1.2.3 守護者有效血量約兩倍，目標 3-4 回合
  return [{name:boss.name+stars,sprite:base.sprite,mat:base.mat,exp:30+5*d,hp,maxHp:hp,atk,def:6+d,spd:base.spd,boss:true,drop:{...base.drop}}];
 }
 const {hs,as}=normalScale(d), spd=Math.floor((d-1)/3);
 let keys=FLOOR_COMP[d];
 if(!keys){const pool=['slime','bat','mushroom','chili','crab','bear','fox','rabbit','pearl','cloud','dragon','panda','grape','tanuki','mouse'];
  keys=[0,1,2].map(i=>pool[(d*2+i*3)%pool.length])}
 return keys.map(k=>{const b=MON_BASE[k];const hp=Math.round(b.hp*hs);
  return {name:b.name+stars,sprite:b.sprite,mat:b.mat,exp:(b.exp||7)+(d-1),hp,maxHp:hp,atk:Math.round(b.atk*as),spd:b.spd+spd,drop:{...b.drop}}});
}
function floorStrength(d){ // 深入前判斷資訊：星級 + 推薦等級 + 敵方每回合總攻擊
 // 推薦等級與全探索經驗曲線同步（模擬：進 B8 約 Lv.8、B9 Lv.9、B11 Lv.10、B13 Lv.11）
 const foes=floorMonsters(d);
 return {stars:'★'.repeat(Math.min(5,Math.ceil(d/2)))+'☆'.repeat(5-Math.min(5,Math.ceil(d/2))),
  recLv:4+Math.ceil(d/2),count:foes.length,totalAtk:foes.reduce((a,f)=>a+f.atk,0),boss:isBossFloor(d)};
}
function nextSpeciesText(n){ // 下一層預告：新怪物給期待感＋守樓梯的小Boss/守護者
 const gate=typeof gatePreview==='function'?gatePreview(n):null;
 if(DEBUT[n])return `下一層可能出現：${DEBUT[n]}（新怪物！）${gate?`・守樓梯：${gate.name}（弱點${gate.weakLabel}）`:''}`;
 const names=[...new Set(floorMonsters(n).map(f=>f.name.replace(/★+$/,'')))];
 return `下一層敵人：${names.join('、')}${gate?`・守樓梯：${gate.name}（弱點${gate.weakLabel}）`:''}`;
}
function floorDrops(d,foes){ // 每隻怪掉對應食材；Boss 額外掉紫晶菇＋熾心晶鹽，B9 起再加一份深層食材（越深獎勵越好）
 if(!isBossFloor(d))return foes.map(f=>({...f.drop}));
 const drops=[{...foes[0].drop},{name:'紫晶菇',icon:'ing_crystal'},{name:'熾心晶鹽',icon:'ing_salt'}];
 if(d>=9){const deep=[{name:'櫻花蜜桃',icon:'ing_peach'},{name:'星砂珍珠貝',icon:'ing_pearl'},
  {name:'天空茶葉',icon:'ing_tea'},{name:'龍焰番茄',icon:'ing_tomato'},
  {name:'翡翠竹筍',icon:'ing_bamboo'},{name:'星夜葡萄',icon:'ing_grape'},
  {name:'宇治抹茶',icon:'ing_matcha'},{name:'熔岩起司',icon:'ing_cheese'}];
  drops.push(deep[(Math.floor((d-9)/3)+1)%deep.length])} // 額外深層食材與守護者自身掉落不同種，不被去重吃掉
 return drops.filter((x,i)=>drops.findIndex(y=>y.name===x.name)===i)
  .concat(drops.length>new Set(drops.map(x=>x.name)).size?[{name:'史萊姆果凍',icon:'ing_jelly'}]:[]);
}
// 每道料理專屬精緻像素圖（貓咪咖啡廳式詳細美術）；main = 指定主食材，客人會點對應菜色
const RECIPES=[
 {name:'果凍紫晶湯',img:'dish_stew',base:45,needsRare:false,desc:'入門招牌湯（任意 2 份食材）'},
 {name:'夜翼莓果派',img:'dish_berry',base:55,main:'夜翼莓果',desc:'需要夜翼莓果＋任意 1 份'},
 {name:'香煎紫晶菇排',img:'dish_mushroom',base:60,main:'紫晶菇',desc:'需要紫晶菇＋任意 1 份'},
 {name:'熾心辣椒燉鍋',img:'dish_chili',base:65,main:'熾心辣椒',desc:'需要熾心辣椒＋任意 1 份'},
 {name:'洞窟蟹肉燉飯',img:'dish_crab',base:70,main:'洞窟蟹肉',desc:'需要洞窟蟹肉＋任意 1 份'},
 {name:'星光蜂蜜布丁',img:'dish_honey',base:70,main:'星光蜂蜜',desc:'需要星光蜂蜜＋任意 1 份'},
 {name:'冰晶薄荷聖代',img:'dish_mint',base:70,main:'冰晶薄荷',desc:'需要冰晶薄荷＋任意 1 份'},
 {name:'櫻花蜜桃塔',img:'dish_peach',base:80,main:'櫻花蜜桃',desc:'B9 深層料理：需要櫻花蜜桃＋任意 1 份'},
 {name:'星砂珍珠貝湯',img:'dish_pearl',base:85,main:'星砂珍珠貝',desc:'B10 深層料理：需要星砂珍珠貝＋任意 1 份'},
 {name:'雲朵茶香蛋糕',img:'dish_tea',base:90,main:'天空茶葉',desc:'B11 深層料理：需要天空茶葉＋任意 1 份'},
 {name:'龍焰番茄燉鍋',img:'dish_tomato',base:100,main:'龍焰番茄',desc:'B12 深層料理：需要龍焰番茄＋任意 1 份'},
 {name:'星塵燉鍋',img:'dish_star',base:90,needsRare:true,desc:'需稀有以上食材 1 份＋任意 1 份，售價更高'},
 // v1.1.2 B13-B16 深層料理（有深層食材就能上菜單）
 {name:'竹筒貓熊飯',img:'dish_bamboo',base:105,main:'翡翠竹筍',desc:'B13 深層料理：需要翡翠竹筍＋任意 1 份'},
 {name:'星夜葡萄塔',img:'dish_grape',base:110,main:'星夜葡萄',desc:'B14 深層料理：需要星夜葡萄＋任意 1 份'},
 {name:'抹茶千層蛋糕',img:'dish_matcha',base:118,main:'宇治抹茶',desc:'B15 深層料理：需要宇治抹茶＋任意 1 份'},
 {name:'熔岩起司焗飯',img:'dish_cheese',base:125,main:'熔岩起司',desc:'B16 深層料理：需要熔岩起司＋任意 1 份'},
 // v1.1.2 熟練度食譜：prof=解鎖門檻，接待客人/全隊料理/流浪廚師進修都會累積
 {name:'夜翼菇香燉飯',img:'dish_prof_risotto',base:85,prof:8,needs:['夜翼莓果','紫晶菇'],desc:'熟練度 8 解鎖：需要夜翼莓果＋紫晶菇'},
 {name:'熾心蟹肉煲',img:'dish_prof_crab',base:100,prof:16,needs:['熾心辣椒','洞窟蟹肉'],desc:'熟練度 16 解鎖：需要熾心辣椒＋洞窟蟹肉'},
 {name:'星蜜冰晶塔',img:'dish_prof_parfait',base:110,prof:28,needs:['星光蜂蜜','冰晶薄荷'],desc:'熟練度 28 解鎖：需要星光蜂蜜＋冰晶薄荷'},
 {name:'櫻花珍珠貝凍',img:'dish_prof_jelly',base:125,prof:42,needs:['櫻花蜜桃','星砂珍珠貝'],desc:'熟練度 42 解鎖：需要櫻花蜜桃＋星砂珍珠貝'},
 {name:'龍焰茶香燉鍋',img:'dish_prof_dragon',base:135,prof:60,needs:['天空茶葉','龍焰番茄'],desc:'熟練度 60 解鎖：需要天空茶葉＋龍焰番茄'},
 {name:'翡翠葡萄竹筒沙拉',img:'dish_prof_bamboosalad',base:145,prof:82,needs:['翡翠竹筍','星夜葡萄'],desc:'熟練度 82 解鎖：需要翡翠竹筍＋星夜葡萄'},
 {name:'抹茶起司蛋糕',img:'dish_prof_matchacake',base:160,prof:108,needs:['宇治抹茶','熔岩起司'],desc:'熟練度 108 解鎖：需要宇治抹茶＋熔岩起司'},
 {name:'流浪廚師的星辰宴',img:'dish_prof_banquet',base:175,prof:140,needsRare:true,desc:'熟練度 140 解鎖：需稀有以上食材 1 份＋任意 1 份，流浪廚師的壓箱寶'},
];
const DISH_IMG={};RECIPES.forEach(r=>DISH_IMG[r.name]=r.img);
DISH_IMG['村莊蔬菜湯']='dish_village';
DISH_IMG['豐收祭菇莓派']='dish_harvest';
DISH_IMG['雪祭蜂蜜冰晶聖代']='dish_snow';
// ===== v1.1.2 料理熟練度：累積解鎖新食譜＋售價加成（每 10 點 +2%，上限 +20%）=====
// 來源：接待客人 +1/位、全隊料理 +1、流浪廚師給食材換心得 +3、花 40 G 進修 +5。
// 以前熟練度只在解鎖星塵燉鍋時用一次，之後累積了也沒效果、顯示又不清楚，看起來像永遠是 1。
const PROF_RECIPES=RECIPES.filter(r=>r.prof);
function profTotal(){return Math.max(0,Math.floor(Number(typeof S!=='undefined'&&S?S.proficiency:0)||0))}
function profPriceBonus(){return Math.min(20,Math.floor(profTotal()/10)*2)}
function nextProfRecipe(){return PROF_RECIPES.find(r=>!(S.recipes||[]).includes(r.name))||null}
function profLineText(){
 const nx=nextProfRecipe();
 return `熟練度 ${profTotal()}・售價加成 +${profPriceBonus()}%（每 10 點 +2%，上限 +20%）`+
  (nx?`・下一道「${nx.name}」熟練度 ${nx.prof} 解鎖（還差 ${Math.max(0,nx.prof-profTotal())}）`:'・熟練度食譜全解鎖！');
}
function ensureProficiencyUnlocks(){ // 舊存檔熟練度已達標：直接補解鎖，回傳新解鎖名單
 if(!S)return [];
 S.proficiency=profTotal();S.recipes=S.recipes||[];
 const unlocked=[];
 PROF_RECIPES.forEach(r=>{if(profTotal()>=r.prof&&!S.recipes.includes(r.name)){S.recipes.push(r.name);unlocked.push(r.name)}});
 return unlocked;
}
function gainProficiency(n){
 S.proficiency=profTotal()+n;
 const unlocked=ensureProficiencyUnlocks();
 return {total:profTotal(),unlocked,
  note:unlocked.length?`\n 熟練度達標，新食譜解鎖：${unlocked.map(x=>`「${x}」`).join('、')}！去菜單看看，設定今日菜單就能上桌。`:''};
}
// 用掉的食材決定成品菜色：有主食材就做對應料理（營火/全隊吃掉揭曉用）
function dishForIngredients(ings){
 if(!ings.length)return '村莊蔬菜湯';
 const mains=RECIPES.filter(r=>r.main&&ings.some(i=>i.name===r.main));
 if(mains.length)return mains.sort((a,b)=>b.base-a.base)[0].name;
 return '果凍紫晶湯';
}
const GUEST_NAMES=['旅人','商人','吟遊詩人','農夫','騎士','學者','獵人','老奶奶','鐵匠','藥草師','郵差','畫家'];
const GUEST_SPRITES=['hero1','hero2','hero3','hero4'];
const GUEST_HUES=[90,150,210,270,330,60,180,300];
// 夥伴等級永遠等於主角梨亞：依職業模板（Lv.5 基準）按職業成長縮放 HP/MP/攻/速
// 成長表與升級共用同一套：新招募夥伴同級數值 = 一路升級上來的數值，不會分家
const GROWTH=Object.fromEntries(Object.entries(CLASS_DEFS).map(([k,v])=>[k,v.growth]));
function growthOf(cls){return classDefOf(cls).growth}
function growthText(cls){const g=growthOf(cls);
 return `HP+${g.hp}・MP+${g.mp}・攻+${g.atk}・防+${g.def||0}・速${g.spdEvery===1?'每級+1':`每${g.spdEvery}級+1`}`}
function makeCandidate(tpl,lv){
 const c=structuredClone(tpl),k=Math.max(0,lv-5),g=growthOf(tpl.cls);
 c.lv=lv;c.maxHp=tpl.maxHp+g.hp*k;c.hp=c.maxHp;
 c.maxMp=tpl.maxMp+g.mp*k;c.mp=c.maxMp;
 c.atk=tpl.atk+g.atk*k;c.spd=tpl.spd+Math.floor(k/(g.spdEvery||2));c.def=baseDefOf(tpl.cls,lv); // 自身防禦與一路升級者一致，裝備另外疊
 return c;
}
function pickCandidates(lv,excludeIds){ // v1.1.4 招募隨機池：換人優先，刷新全換；治癒盡量帶一位、不保底
 const joined=new Set((S.party||[]).map(h=>h.id));
 const avail=POOL.filter(c=>!joined.has(c.id)&&!(excludeIds||[]).includes(c.id)).sort(()=>Math.random()-.5);
 const picked=avail.slice(0,3);
 const healer=avail.find(c=>isHealerCls(c.cls));
 if(healer&&picked.length===3&&!picked.some(c=>isHealerCls(c.cls)))picked[2]=healer;
 return picked.map(c=>attachBond(attachWorn(makeCandidate(c,lv))));
}
function freshCandidates(lv){return pickCandidates(lv)}
// ===== 裝備跟著人走：主角與每位夥伴身上裝備永久保留（隔天招募同一位還穿著、全滅不掉）=====
// 只有玩家主動換裝/卸下/分解/合成用掉，裝備才離開身上；換下來的回背包
function syncWorn(hero){if(!hero)return;ensureGear(hero);
 if(gearItems(hero).length)S.wornGear[hero.id]=hero.gear;else delete S.wornGear[hero.id]}
function attachWorn(hero){ensureGear(hero);
 const worn=normalizeWorn(S.wornGear[hero.id]);
 if(worn){for(const slot of SLOT_KEYS){const it=worn[slot];
   if(it&&hero.gear[slot]!==it){hero.gear[slot]=it;applyItemStats(hero,it,1)}}
  S.wornGear[hero.id]=hero.gear;refreshSetBonus(hero)}
 return hero}
function wornOwnerName(id){const t=id==='liya'?LEADER:POOL.find(c=>c.id===id);return t?t.name:id}
// ===== v0.7.0 階段1 夥伴豐富：專屬技能成長 / 好感 / 隨機個性 =====
// 個性在第一次見到這位夥伴時隨機決定，之後跟著人走：隔天招回同一位，個性與好感都保留。
// 所有加成都寫在候選卡與觸發訊息裡，明算帳、不暗改數值。
const TRAITS={
 spicy:{icon:'辣',name:'愛吃辣',rule:'營火或全隊料理用到熾心辣椒時好感額外+5；餐廳賣出辣椒料理時額外+2'},
 dark:{icon:'夜',name:'怕黑',rule:'營火聊天好感額外+4；營火小休息額外回復6 HP・3 MP'},
 collector:{icon:'集',name:'愛收集',rule:'採集時有30%機率多採1份'},
 early:{icon:'早',name:'早起鳥',rule:'餐廳每接待1位客人，好感額外+1'},
 sweet:{icon:'甜',name:'愛吃甜',rule:'營火或全隊料理用到星光蜂蜜或夜翼莓果時好感額外+5；餐廳賣出蜂蜜或莓果料理時額外+2'},
 herb:{icon:'草',name:'懂藥草',rule:'使用治療藥草時回復量+8 HP'},
};
const TRAIT_KEYS=Object.keys(TRAITS);
// 專屬技能隨等級成長：每升1級強化數值，Lv.8 與 Lv.11 追加效果（說明顯示成長後數值）
const SKILL_GROWTH={liya:{per:.07},noah:{per:.09},mina:{per:5},takumi:{per:.07},
 aira:{per:.08},sakura:{per:5},ron:{per:.06},vera:{per:.07},kain:{per:.09}};
function skillOf(h){
 const base=h.skill,k=Math.max(0,h.lv-5),rawPer=(SKILL_GROWTH[h.id]||{per:base.type==='heal'?4:.07}).per;
 const per=base.type==='heal'?(rawPer>=1?rawPer:4):(rawPer<1?rawPer:.07); // v1.3.0 主角轉治療職業時技能成長跟著換算
 const extraMp=h.lv>=11?(base.type==='heal'?10:4):h.lv>=8?(base.type==='heal'?6:2):0;
 const mp=base.mp+(base.type==='heal'?k:Math.floor(k*.7));
 if(base.type==='heal')return {...base,mp,amount:base.amount+per*k,per,extraMp};
 return {...base,mp,mult:Math.round((base.mult+per*k)*100)/100,per,extraMp};
}
function skillGrowthText(h){
 const sk=skillOf(h);
 const main=sk.type==='heal'?`單體回復 +${sk.amount} HP`:`傷害倍率 ×${sk.mult.toFixed(2)}`;
 const perText=(sk.type==='heal'?`每升1級回復+${sk.per}、MP+1`:`每升1級倍率+${sk.per.toFixed(2)}、MP約每級+0.7`);
 const mile=h.lv>=11
  ?(sk.type==='heal'?'Lv.11追加：目標額外回復10 MP':'Lv.11追加：施放後回復4 MP')
  :h.lv>=8
  ?(sk.type==='heal'?'Lv.8追加：目標額外回復6 MP':'Lv.8追加：施放後回復2 MP')
  :(sk.type==='heal'?'Lv.8追加：目標額外回復6 MP':'Lv.8追加：施放後回復2 MP');
 return `${main}（${perText}；${mile}）`;
}
function skillLabelHero(h){return `${h.skill.name}・${skillGrowthText(h)}（MP ${skillOf(h).mp}）`}
function attachBond(h){
 if(!h||!S)return h;
 S.affinity=S.affinity||{};S.traits=S.traits||{};S.bondSeen=S.bondSeen||{};S.pendingBondScenes=S.pendingBondScenes||[];
 if(h.id==='liya'){h.trait=null;h.affinity=0;return h}
 if(!S.traits[h.id])S.traits[h.id]=TRAIT_KEYS[Math.floor(Math.random()*TRAIT_KEYS.length)];
 h.trait=S.traits[h.id];h.affinity=S.affinity[h.id]||0;
 return h;
}
function ensureCompanionData(){
 if(!S)return;
 S.affinity=S.affinity||{};S.traits=S.traits||{};S.bondSeen=S.bondSeen||{};S.pendingBondScenes=S.pendingBondScenes||[];
 [...(S.party||[]),...(S.candidates||[])].forEach(h=>h&&attachBond(h));
}
function traitOf(h){return h&&h.trait?TRAITS[h.trait]:null}
function heartsCount(points){return [10,25,45,70,100].filter(t=>points>=t).length}
function heartsText(h){const n=heartsCount((S.affinity&&S.affinity[h.id])||h.affinity||0);
 return '♥'.repeat(n)+'♡'.repeat(5-n)}
function affinityBonus(h){ // v1.1.3 好感里程碑用途：70 攻擊+2、100 攻擊+4（戰鬥即時計算）
 if(!h||h.id==='liya')return 0;
 const pts=(S.affinity&&S.affinity[h.id])||h.affinity||0;
 return pts>=100?4:pts>=70?2:0;
}
// 好感里程碑小劇情：好感達10（♥）與45（♥♥♥）各一段，每位夥伴2段，溫馨短句
const BOND_SCENES={
 noah:['諾亞把火球收成一朵小小的火花，照亮營火旁的書頁。「跟妳一起冒險，連地下城都像圖書館一樣安心。」「那下次我帶熱茶，妳負責念故事。」梨亞笑著說。',
  '諾亞在筆記本最後一頁畫了四個小人，旁邊寫著「食堂的大家」。「以前我只記錄魔法，現在想記錄的人變多了。」'],
 mina:['米娜輕輕搖了搖鈴鐺，聲音像星星落在水面上。「梨亞，謝謝妳每次都先問大家累不累。」「因為妳的鈴聲一響，大家就安心了呀。」',
  '米娜把一朵小白花別在梨亞的圍裙上。「這是謝謝妳的。食堂的湯和妳的笑容，都是治癒魔法喔。」'],
 takumi:['拓真把箭頭擦得亮亮的，望著遠處的風。「風向對了，路就對了。跟妳們走，風一直都很好。」「那就繼續順風前進吧！」梨亞說。',
  '拓真默默把最完整的莓果留給梨亞。「獵人的規矩：最好的，要給帶路的人。」'],
 aira:['艾拉在指尖凝出一朵小冰花，遞到梨亞面前。「冰不只是冷的。跟妳們在一起，它會變成漂亮的東西。」',
  '艾拉把冰鎮過的布巾敷在梨亞額頭上。「店長也要休息。妳倒下了，誰來煮湯給我們喝？」'],
 sakura:['櫻在營火旁輕輕哼著歌，櫻花瓣落在湯鍋邊。「願我們的食堂，每天都有人笑著說好吃。」「一定會的。」梨亞點頭。',
  '櫻泡了一壺花茶，先倒給梨亞。「神社的規矩：先謝謝照顧大家的人。今天，謝謝妳。」'],
 ron:['羅恩攤開手繪地圖，上面標滿了食堂和營火的位置。「冒險的終點不是寶藏，是回來吃飯的地方。」「那你可要每次都回來。」梨亞說。',
  '羅恩把一枚舊銅幣放進梨亞手心。「幸運幣。連射會失手，但跟妳們的緣分不會。」'],
 vera:['薇拉收劍入鞘，難得露出笑容。「妳的湯比任何訓練都更能讓人站起來。」「那明天也來喝，管飽！」梨亞拍胸脯。',
  '薇拉把披風披到睡著的夥伴身上，輕聲說：「守護別人原來是這種感覺。梨亞，是妳教我的。」'],
 kain:['凱恩望著星星，暗影在指尖安靜地跳舞。「黑暗不可怕，可怕的是沒人一起看星星。謝謝妳在。」',
  '凱恩把一顆發光的小石子放在食堂櫃檯。「夜裡的燈。客人迷路時，就看著它走回來。」'],
};
// v1.2.3 每日經濟狀態：刷新/重新選隊遞增收費、好感每日上限、訓練每日一次
const AFFINITY_DAILY_CAP=12;
function ensureDailyEconomy(){
 if(!S)return;
 if(S.economyDay!==S.day){
  S.economyDay=S.day;S.tavernRefreshCount=0;S.reselectCount=0;
  S.affinityDaily={};S.trainingDay=0;
 }
 if(S.tavernRefreshCount==null)S.tavernRefreshCount=0;
 if(S.reselectCount==null)S.reselectCount=0;
 if(!S.affinityDaily||typeof S.affinityDaily!=='object')S.affinityDaily={};
 if(S.trainingDay==null)S.trainingDay=0;
}
function escalatingCost(count){return [50,100,200][Math.min(2,Math.max(0,count||0))]}
function tavernRefreshCost(){ensureDailyEconomy();return escalatingCost(S.tavernRefreshCount)}
function reselectCost(){ensureDailyEconomy();return escalatingCost(S.reselectCount)}
function affinityToday(id){ensureDailyEconomy();return Math.max(0,Number(S.affinityDaily[id])||0)}
// 加好感：amount 為全體夥伴基本值，extraFn(h) 回傳個性額外值；跨過里程碑排入小劇情
// v1.2.3：每位夥伴每日最多 +12，文案顯示實際增加量，達上限不假裝增加
function gainAffinity(amount,reason,extraFn,onlyHero){
 ensureCompanionData();ensureDailyEconomy();
 const targets=(onlyHero?[onlyHero]:S.party.slice(1)).filter(h=>h&&h.id!=='liya');
 const notes=[];let capped=false;
 for(const h of targets){
  attachBond(h);
  const add=amount+(extraFn?extraFn(h)||0:0);
  if(add<=0)continue;
  const before=S.affinity[h.id]||0;
  const room=Math.max(0,AFFINITY_DAILY_CAP-affinityToday(h.id));
  const actual=Math.min(add,room,Math.max(0,100-before));
  if(actual<=0){capped=true;continue}
  if(actual<add)capped=true;
  const after=before+actual;
  S.affinity[h.id]=after;h.affinity=after;
  S.affinityDaily[h.id]=affinityToday(h.id)+actual;
  notes.push(`${h.name} +${actual} ${heartsText(h)}${before<70&&after>=70?'（♥♥♥♥ 攻擊 +2！）':before<100&&after>=100?'（♥♥♥♥♥ 攻擊 +4！）':''}`);
  [10,45].forEach((mile,stage)=>{
   const seen=S.bondSeen[h.id]||[];
   if(before<mile&&after>=mile&&!seen.includes(stage)
    &&!S.pendingBondScenes.some(x=>x.id===h.id&&x.stage===stage))
    S.pendingBondScenes.push({id:h.id,stage});
  });
 }
 renderParty();
 if(notes.length)return `♥ 夥伴好感上升（${reason}）：${notes.join('、')}${capped?'（今日上限 +12）':''}`;
 return capped?'♥ 今日好感已達上限（每位 +12），明天再一起冒險。':'';
}
function showBondScenes(done){
 ensureCompanionData();
 const next=S.pendingBondScenes[0];
 if(!next){if(done)done();return}
 const tpl=POOL.find(p=>p.id===next.id);
 const hero=S.party.find(h=>h.id===next.id)||tpl;
 const scene=(BOND_SCENES[next.id]||[])[next.stage]||'';
 sfx('happy');
 dialogue(`${tpl?tpl.name:next.id}・好感小劇情 ${hero?heartsText(hero):''}`,
  scene+'\n（好感里程碑達成，個性與好感會保留，隔天招回同一位還在。）',
  [['♥ 繼續',()=>{
    S.pendingBondScenes.shift();
    S.bondSeen[next.id]=[...(S.bondSeen[next.id]||[]),next.stage];
    renderParty();showBondScenes(done);
  }]]);
 compactBottom();
}
function cookingTraitExtra(ings){
 const names=(ings||[]).map(i=>i.name);
 return h=>{
  if(h.trait==='spicy'&&names.includes('熾心辣椒'))return 5;
  if(h.trait==='sweet'&&(names.includes('星光蜂蜜')||names.includes('夜翼莓果')))return 5;
  return 0;
 };
}
const ING_RARITY=[
 {rarity:'普通',color:'#f2f2f2',weight:70,value:15},
 {rarity:'魔法',color:'#4da3ff',weight:20,value:30},
 {rarity:'稀有',color:'#ffe14d',weight:8,value:55},
 {rarity:'珍稀',color:'#3ddc68',weight:1.8,value:90},
 {rarity:'傳奇',color:'#ffb020',weight:0.2,value:150},
];
const ITEMS=[
 {rarity:'普通',color:'#f2f2f2',weight:30,name:'鐵劍',icon:'item_sword',forCls:['劍士'],stats:{atk:4},desc:'樸實可靠的鐵劍。',gold:50},
 {rarity:'魔法',color:'#4da3ff',weight:35,name:'湛藍之杖',icon:'item_staff',forCls:['法師','冰法師','術士'],stats:{atk:7,maxMp:10},desc:'杖頂的藍水晶微微發光。',gold:90},
 {rarity:'稀有',color:'#ffe14d',weight:20,name:'獵手長弓',icon:'item_bow',forCls:['弓手','遊俠'],stats:{atk:9,maxHp:12},desc:'弓身刻著獵手的記號。',gold:140},
 {rarity:'套裝',color:'#3ddc68',weight:10,name:'春芽鈴鐺',icon:'item_bell',forCls:['治癒師','巫女'],stats:{atk:6,maxHp:18,maxMp:12},desc:'春芽套裝（1/3）：集齊三件有套裝效果。',gold:200},
 {rarity:'傳奇',color:'#ffb020',weight:5,name:'星塵劍',icon:'item_starsword',forCls:['劍士'],stats:{atk:14,maxHp:20,maxMp:10},desc:'傳說中的星塵劍，攻擊時回復 2 MP。',gold:300,starSword:true},
];

