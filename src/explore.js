/* ===== src/explore.js ===== */
// ===== 探索模組：地圖 / 洞窟移動與觸發 =====
// ===== 村長怪物懸賞（v1.4.3）：每日 2 則討伐／深入委託，與食堂熟客料理懸賞互補 =====
const CHIEF_MON_UNLOCK=[
 {key:'slime',minDepth:1},{key:'bat',minDepth:1},{key:'mushroom',minDepth:2},
 {key:'chili',minDepth:4},{key:'crab',minDepth:5},{key:'bear',minDepth:7},{key:'fox',minDepth:7},
 {key:'rabbit',minDepth:9},{key:'pearl',minDepth:10},{key:'cloud',minDepth:11},{key:'dragon',minDepth:12},
 {key:'panda',minDepth:13},{key:'grape',minDepth:14},{key:'tanuki',minDepth:15},{key:'mouse',minDepth:16},
];
function ensureChiefBounties(){
 if(!S)return null;
 if(S.chiefBounties&&S.chiefBounties.day===S.day&&Array.isArray(S.chiefBounties.list))return S.chiefBounties;
 const reach=Math.max(1,S.lastDepth||1,S.checkpointDepth||1);
 const pool=CHIEF_MON_UNLOCK.filter(m=>m.minDepth<=reach);
 const recent=pool.length>3?pool.slice(-Math.ceil(pool.length/2)):pool;
 const pick=recent[rnd(0,recent.length-1)]||CHIEF_MON_UNLOCK[0];
 const mon=MON_BASE[pick.key];
 const huntTarget=reach<=2?2:3;
 const huntBounty={
  id:'hunt',kind:'hunt',monKey:pick.key,monName:mon.name,sprite:mon.sprite,
  floorHint:pick.minDepth,target:huntTarget,progress:0,
  rewardGold:90+reach*20,rewardHerbs:1,rewardMat:pick.key,rewardMatCount:2,rewardExp:0,claimed:false,
 };
 let chalBounty;
 if(reach>=3){
  const bossFloor=Math.max(3,Math.floor(reach/3)*3);
  const boss=BOSS_ROTATION[(bossFloor/3-1)%BOSS_ROTATION.length];
  const base=MON_BASE[boss.key];
  chalBounty={
   id:'boss',kind:'boss',monKey:boss.key,monName:boss.name,sprite:base.sprite,
   floorHint:bossFloor,target:1,progress:0,
   rewardGold:160+bossFloor*25,rewardHerbs:0,rewardMat:boss.key,rewardMatCount:3,rewardExp:25+bossFloor*5,claimed:false,
  };
 }else{
  const targetDepth=reach+1;
  chalBounty={
   id:'depth',kind:'depth',monKey:'',monName:`B${targetDepth}`,sprite:'chest',
   floorHint:targetDepth,target:targetDepth,progress:0,
   rewardGold:120+targetDepth*25,rewardHerbs:2,rewardMat:'',rewardMatCount:0,rewardExp:20+targetDepth*5,claimed:false,
  };
 }
 S.chiefBounties={day:S.day,list:[huntBounty,chalBounty]};
 return S.chiefBounties;
}
function isChiefBountyDone(b){return b&&(b.kind==='depth'?b.progress>=b.target:b.progress>=b.target)}
function chiefClaimableCount(){
 const cb=ensureChiefBounties();if(!cb)return 0;
 return cb.list.filter(b=>isChiefBountyDone(b)&&!b.claimed).length;
}
function chiefBountyBannerEl(){
 const cb=ensureChiefBounties();if(!cb)return null;
 const active=cb.list.filter(b=>!b.claimed);
 if(!active.length)return tEl('div','bountyBanner chief done','chiefBannerAllDone');
 const parts=active.map(b=>{
  if(b.kind==='hunt')return T('chiefShortHunt',{name:b.monName,cur:b.progress,max:b.target,done:b.progress>=b.target});
  if(b.kind==='boss')return T('chiefShortBoss',{floor:b.floorHint,name:b.monName,done:b.progress>=b.target});
  return T('chiefShortDepth',{floor:b.target,done:b.progress>=b.target});
 });
 const ready=active.some(b=>isChiefBountyDone(b));
 return tEl('div','bountyBanner chief'+(ready?' ready':''),'chiefBannerLine',{items:parts.join('｜'),ready});
}
function recordChiefBountyKill(foes,depth,isBoss){
 const cb=ensureChiefBounties();if(!cb||!foes||!foes.length)return [];
 const notes=[];
 cb.list.forEach(b=>{
  if(b.claimed||b.progress>=b.target)return;
  if(b.kind==='hunt'){
   const hits=foes.filter(f=>f.mat===b.monKey).length;
   if(hits>0){
    b.progress=Math.min(b.target,b.progress+hits);
    notes.push(b.progress>=b.target
     ?T('chiefReady',{title:T('chiefTitleHunt',{name:b.monName,max:b.target})})
     :T('chiefProg',{name:b.monName,cur:b.progress,max:b.target}));
   }
  }else if(b.kind==='boss'&&isBoss&&foes.some(f=>f.mat===b.monKey)){
   b.progress=1;
   notes.push(T('chiefReady',{title:T('chiefTitleBoss',{floor:b.floorHint,name:b.monName})}));
  }
 });
 return notes;
}
function recordChiefBountyRetreat(deepest){
 const cb=ensureChiefBounties();if(!cb)return;
 cb.list.forEach(b=>{
  if(!b.claimed&&b.kind==='depth'&&deepest>=b.target)b.progress=b.target;
 });
}
function claimChiefBounty(b){
 if(!b||b.claimed||!isChiefBountyDone(b))return;
 b.claimed=true;
 S.gold+=b.rewardGold;
 if(b.rewardHerbs>0)S.herbs+=b.rewardHerbs;
 if(b.rewardMat&&b.rewardMatCount>0)addMaterial(b.rewardMat,b.rewardMatCount);
 const expR=b.rewardExp>0?gainExp(b.rewardExp):null;
 sfx('victory');renderParty();
 const parts=[`${b.rewardGold} G`];
 if(b.rewardHerbs>0)parts.push(`藥草 ×${b.rewardHerbs}`);
 if(b.rewardMat&&b.rewardMatCount>0&&MATERIALS[b.rewardMat])parts.push(`${MATERIALS[b.rewardMat].name} ×${b.rewardMatCount}`);
 if(expR)parts.push(`經驗 +${expR.gained}`);
 openChiefBoard(T('chiefClaimedToast',{rewards:parts.join('・')}));
 checkpoint({name:'map',objective:'點食堂、酒館、村長懸賞或地下城入口標籤直接進去'});
}
function openChiefBoard(notice){
 const cb=ensureChiefBounties();
 const panel=panelShell(T('chiefBoardTitle'));
 panel.classList.add('chiefBoardPanel');
 const headTitle=panel.querySelector('.panelHead h3, .panelHead strong, .panelHead span');
 if(headTitle){headTitle.dataset.tKey='chiefBoardTitle';headTitle.dataset.tVars='{}'}
 const closeBtn=panel.querySelector('.panelHead button');
 if(closeBtn)closeBtn.onclick=()=>{clearPanelOverlay();startMap()};
 const allClaimed=cb.list.every(b=>b.claimed);
 panel.append(tEl('div','bagMsg','chiefGreeting',{allDone:allClaimed}));
 if(notice)panel.append(el('div','bountyBanner done',notice));
 const list=el('div','chiefList');
 cb.list.forEach(b=>{
  const done=isChiefBountyDone(b);
  const card=el('div','chiefCard'+(b.claimed?' claimed':done?' ready':''));
  const head=el('div','chiefCardHead');
  head.append(img(b.sprite,'chiefIcon'));
  const info=el('div','chiefInfo');
  const titleKey=b.kind==='hunt'?'chiefTitleHunt':b.kind==='boss'?'chiefTitleBoss':'chiefTitleDepth';
  const titleVars=b.kind==='hunt'?{name:b.monName,max:b.target}:b.kind==='boss'?{floor:b.floorHint,name:b.monName}:{floor:b.target};
  info.append(tEl('strong','',titleKey,titleVars));
  const subKey=b.kind==='hunt'?'chiefSubHunt':b.kind==='boss'?'chiefSubBoss':'chiefSubDepth';
  const subVars=b.kind==='hunt'?{floor:b.floorHint,cur:b.progress,max:b.target}:b.kind==='boss'?{floor:b.floorHint,cur:b.progress,max:b.target}:{floor:b.target,done};
  info.append(tEl('div','chiefSub',subKey,subVars));
  head.append(info);
  const rew=el('div','chiefRewards');
  rew.append(el('span','chiefRewChip',`+${b.rewardGold} G`));
  if(b.rewardHerbs>0)rew.append(el('span','chiefRewChip',`藥草 ×${b.rewardHerbs}`));
  if(b.rewardMat&&b.rewardMatCount>0&&MATERIALS[b.rewardMat])rew.append(el('span','chiefRewChip',`${MATERIALS[b.rewardMat].name} ×${b.rewardMatCount}`));
  if(b.rewardExp>0)rew.append(el('span','chiefRewChip',`經驗 +${b.rewardExp}`));
  let btn;
  if(b.claimed){btn=tEl('button','secondary','chiefBtnClaimed');btn.disabled=true}
  else if(done){btn=tEl('button','','chiefBtnClaim');btn.onclick=()=>claimChiefBounty(b)}
  else{
   btn=b.kind==='depth'
    ?tEl('button','secondary','chiefBtnDepthTodo',{floor:b.target})
    :tEl('button','secondary','chiefBtnProg',{cur:b.progress,max:b.target});
   btn.disabled=true;
  }
  card.append(head,rew,btn);
  list.append(card);
 });
 panel.append(list);
 const btns=el('div','panelBtns');
 const back=el('button','secondary wide','返回城鎮');
 back.onclick=()=>{clearPanelOverlay();startMap()};
 btns.append(back);panel.append(btns);
}
function startMap(){clearPanelOverlay();S.scene='map';S.depth=1;S.inDungeon=false;S.pos={x:44,y:86};S.trail=[{x:44,y:86},{x:32,y:86},{x:32,y:86},{x:56,y:86},{x:56,y:86},{x:68,y:86},{x:68,y:86},{x:68,y:86}]; // v1.2.3 四人腳底同線
renderParty();drawExplore('點食堂、酒館、村長懸賞或地下城入口標籤直接進去'+(S.buffAtk>0?`（今日增益：全隊攻擊 +${S.buffAtk}，只限今天）`:S.foodBuff>0?`（食堂增益：明天全隊攻擊 +${S.foodBuff}，只限明天）`:''))}
function tryEnterDungeon(){
 if(S.returnedToday){S.pos={x:50,y:34};drawExplore('今天已經回來了，先去食堂結算休息，明天再深入。');return}
 if(S.party.length<4){S.pos={x:50,y:34};drawExplore('先去橡木酒館招募滿 4 人再深入！');return}
 const cp=S.checkpointDepth||1,last=S.lastDepth||1;
 const floors=[1];
 if(cp>1&&!floors.includes(cp))floors.push(cp);
 if(last>1&&!floors.includes(last))floors.push(last);
 const ord=typeof ensureDailyOrder==='function'?ensureDailyOrder():null;
 const wantIng=ord&&!ord.done?ord.mainIng:'';
 const panel=panelShell(T('floorPreviewTitle',{cp,last}));
 const bo=typeof dailyOrderBannerEl==='function'?dailyOrderBannerEl():null;
 if(bo)panel.append(bo);
 const cbo=chiefBountyBannerEl();
 if(cbo)panel.append(cbo);
 const cb=ensureChiefBounties();
 if(S.buffAtk>0)panel.append(el('div','bagMsg',`今日增益：全隊攻擊 +${S.buffAtk}（只限今天，不疊加）`));
 const list=el('div','floorPickList');
 floors.forEach(d=>{
  const card=el('div','floorPickCard');
  const fs=floorStrength(d),theme=floorTheme(d);
  const tag=d===1?'B1 起點':d===cp?`檢查點 B${d}`:`上次最深 B${d}`;
  const head=el('div','floorPickHead');
  head.append(el('strong','',`${tag}・${theme.name}`),el('span','floorRec',`推薦 Lv.${fs.recLv} ${fs.stars}`));
  const drops=el('div','floorDropRow');
  const seen=new Set();
  ingredientPool(d).forEach(ing=>{
   if(seen.has(ing.name))return;seen.add(ing.name);
   const match=wantIng&&ing.name===wantIng;
   const chip=el('span','floorDropChip'+(match?' match':''));
   chip.append(img(ing.icon),el('span','',ing.name+(match?' ★懸賞':'')));
   drops.append(chip);
  });
  if(cb){
   cb.list.forEach(b=>{
    if(b.claimed||isChiefBountyDone(b))return;
    const hit=(b.kind==='hunt'&&b.floorHint<=d)||(b.kind==='boss'&&isBossFloor(d)&&BOSS_ROTATION[(d/3-1)%BOSS_ROTATION.length].key===b.monKey);
    if(hit){
     const chip=el('span','floorDropChip chiefMatch');
     chip.append(img(b.sprite),el('span','',`${b.monName} ⚔️懸賞`));
     drops.append(chip);
    }
   });
  }
  const go=el('button','',`↓ 從 B${d} 開始探索`);
  go.onclick=()=>{clearPanelOverlay();S.depth=d;enterDungeon()};
  card.append(head,drops,go);list.append(card);
 });
 panel.append(list);
 const btns=el('div','panelBtns');
 const cancel=el('button','secondary wide','先不進去');
 cancel.onclick=()=>{clearPanelOverlay();startMap()};
 btns.append(cancel);panel.append(btns);
}
// ===== 本趟戰利品追蹤：全滅＝本趟帶不回任何東西；撤退＝全部保留 =====
// 出發前原有的金幣/背包物品/已裝備裝備/等級保留；已裝備裝備全滅不掉（只失本趟未裝備戰利品）
function startRunLoot(){
 S.runEventOffset=rnd(0,6);S.runTrapParity=rnd(0,1); // 本趟事件輪替起點隨機，同一趟每層事件不重複
 S.runLoot={goldStart:S.gold,goldGained:0,herbsStart:S.herbs,herbGained:0,herbUsed:0,
  ingStart:new Set(S.ingredients),matStart:{...S.materials},matGained:{},matConsumed:{},
  itemUids:new Set()};
}
function addRunGold(n){if(S.inDungeon&&S.runLoot)S.runLoot.goldGained+=n} // n 可為負：地下城裡花掉的錢，全滅時不重複扣
function trackRunItem(it){if(S.inDungeon&&S.runLoot&&it)S.runLoot.itemUids.add(it.uid)}
function isRunItem(it){return !!(S.runLoot&&it&&S.runLoot.itemUids.has(it.uid))}
function runMatLost(k){const L=S.runLoot;if(!L)return 0;
 const attributable=Math.max(0,(L.matGained[k]||0)-Math.max(0,(L.matConsumed[k]||0)-(L.matStart[k]||0)));
 const pending=S.pendingLoot.filter(x=>x.kind==='mat'&&x.key===k).reduce((a,x)=>a+x.count,0);
 return Math.min((S.materials[k]||0)+pending,attributable)}
function runHerbLost(){const L=S.runLoot;if(!L)return 0;
 return Math.min(S.herbs,Math.max(0,L.herbGained-Math.max(0,L.herbUsed-L.herbsStart)))}
function runLootSummary(){const L=S.runLoot;
 if(!L)return {gold:0,ing:0,mat:0,items:0,herbs:0};
 return {gold:Math.max(0,L.goldGained),
  ing:S.ingredients.filter(i=>!L.ingStart.has(i)).length,
  mat:Object.keys(L.matGained).reduce((a,k)=>a+runMatLost(k),0),
  items:S.backpack.filter(it=>L.itemUids.has(it.uid)).length
   +S.pendingLoot.filter(x=>x.kind==='item'&&L.itemUids.has(x.item.uid)).length,
  herbs:runHerbLost()}}
function runLootSummaryText(){const t=runLootSummary();
 return `金幣 +${t.gold} G・食材 ${t.ing} 份・素材 ${t.mat} 個・未裝備新裝備 ${t.items} 件${t.herbs?`・藥草 ${t.herbs} 份`:''}`}
function groupIngText(list){const m=new Map();
 list.forEach(i=>{const k=`【${i.rarity}】${i.name}`;m.set(k,(m.get(k)||0)+1)});
 return [...m.entries()].map(([k,v])=>v>1?`${k}×${v}`:k).join('、')}
function applyWipeLoss(){ // 全滅結算：扣掉本趟所得，回傳失去清單（原有財產不動）
 const L=S.runLoot;if(!L)return {lines:[],goldStart:S.gold};
 const lines=[];
 const goldLost=Math.min(Math.max(0,L.goldGained),S.gold);
 if(goldLost>0){S.gold-=goldLost;lines.push(`本趟賺的金幣 ${goldLost} G`)}
 const lostIng=S.ingredients.filter(i=>!L.ingStart.has(i));
 if(lostIng.length){S.ingredients=S.ingredients.filter(i=>L.ingStart.has(i));
  lines.push(`本趟食材 ${lostIng.length} 份：${groupIngText(lostIng)}`)}
 const lostMats=[];
 Object.keys(L.matGained).forEach(k=>{let lost=runMatLost(k);if(lost<=0)return;
  lostMats.push(`${MATERIALS[k].name} ×${lost}`);
  for(let i=S.pendingLoot.length-1;i>=0&&lost>0;i--){const x=S.pendingLoot[i];
   if(x.kind==='mat'&&x.key===k){const take=Math.min(lost,x.count);x.count-=take;lost-=take;
    if(x.count<=0)S.pendingLoot.splice(i,1)}}
  if(lost>0){S.materials[k]-=lost;if(S.materials[k]<=0)delete S.materials[k]}});
 if(lostMats.length)lines.push(`本趟素材：${lostMats.join('、')}`);
 const lostItems=[];
 S.backpack=S.backpack.filter(it=>{if(L.itemUids.has(it.uid)){lostItems.push(it);return false}return true});
 S.pendingLoot=S.pendingLoot.filter(x=>{if(x.kind==='item'&&L.itemUids.has(x.item.uid)){lostItems.push(x.item);return false}return true});
 if(lostItems.length)lines.push(`本趟未裝備的新裝備：${lostItems.map(it=>`「${itemDisplayName(it)}」`).join('、')}`);
 const herbLost=runHerbLost();
 if(herbLost>0){S.herbs-=herbLost;lines.push(`本趟撿的藥草 ${herbLost} 份`)}
 const goldStart=L.goldStart;S.runLoot=null;
 return {lines,goldStart};
}
function enterDungeon(){
 if(!S.inDungeon)startRunLoot();
 S.scene='dungeon';S.inDungeon=true;
 // v1.1.3：料理增益是當日 buff（S.buffAtk），不再永久加到 h.atk 疊加
 const buffNote=S.buffAtk>0?`（今日增益：全隊攻擊 +${S.buffAtk}，只限今天）`:'';
 S.lastDepth=Math.max(S.lastDepth||1,S.depth);
 let cpNote='';
 if(S.depth>1&&(S.depth-1)%5===0&&S.depth>(S.checkpointDepth||1)){
  S.checkpointDepth=S.depth;
  cpNote=`\n 檢查點解鎖 B${S.depth}！以後進地下城可以直接從 B${S.depth} 開始。`;
 }
 S.floor=makeFloor(S.depth);renderParty();
 drawFloorMap(`↓ B${S.depth} 探索開始！打贏守樓梯的小Boss才能下樓，留意牆壁裂縫。${buffNote}${cpNote}`);
}
function descend(){sfx('descend');S.depth++;enterDungeon()}
function retreat(){sfx('retreat');recordChiefBountyRetreat(Math.max(S.depth||1,S.maxDepth||1));S.lastRunLootText=runLootSummaryText();S.runLoot=null;
 S.inDungeon=false;S.returnedToday=true;S.floor=null;renderParty();returnTown('retreat')}
// ===== 每層探索地圖（v0.8.0 階段2）：9 個節點，兩條分岔路在營火匯合，小Boss 守往下樓梯 =====
// 分佈：樓梯口・戰鬥・（採集/隨機事件）・（陷阱或謎題/寶箱）・營火・小Boss（每3層為守護者）・下樓梯
// 隱藏房間是第 10 個節點：小機率存在（B1 必有，讓玩家先認識），戰鬥或採集後牆壁裂縫才露出
const NODE_META={
 start:{icon:'',label:'樓梯口'},battle:{icon:'',label:'戰鬥'},boss:{icon:'',label:'守護者'},
 mini:{icon:'',label:'小Boss'},gather:{icon:'',label:'採集'},chest:{icon:'',label:'寶箱'},
 camp:{icon:'',label:'營火'},small:{icon:'',label:'小事件'},stairs:{icon:'↓',label:'下樓梯'},
 event:{icon:'',label:'隨機事件'},trap:{icon:'',label:'陷阱'},puzzle:{icon:'',label:'謎題'},
 hidden:{icon:'',label:'隱藏房間'},
};
function nodeMeta(node){
 if(node.type==='event'&&typeof EVENT_META!=='undefined'&&EVENT_META[node.eventKind])
  return EVENT_META[node.eventKind];
 return NODE_META[node.type]||NODE_META.small;
}
// v1.1.2 節點真圖：每種節點用對應像素圖，不用 emoji icon 圓點
function nodeArt(node){
 const d=S.depth;
 switch(node.type){
  case 'start':return floorBg(d);
  case 'stairs':return floorBg(Math.min(d+1,16));
  case 'battle':{const f=battleNodeFoes(node)[0];return f?f.sprite:'slime'}
  case 'boss':return floorMonsters(d)[0].sprite;
  case 'mini':return miniBossFoe(d).sprite;
  case 'gather':{const pool=ingredientPool(d);return pool[pool.length-1].icon}
  case 'chest':return d>=13?'chest_moon':d>=9?'chest_deep':'chest';
  case 'camp':return 'cook_camp';
  case 'trap':return {arrow:'item_bow',poison:'ing_chili',stone:'mat_stone',spores:'mon_mushroom'}[node.trapKind||'arrow'];
  case 'puzzle':return 'menu_book';
  case 'hidden':return d>=13?'chest_moon':'chest_deep';
  case 'event':return {merchant:'guest_merchant',injured:'guest_knight',fountain:'gather_jelly',
   chef:'prof_badge',cat:'cat_lost',shrine:'bg_b6_temple',mushroom:'gather_mushroom',
   bard:'guest_bard',hotspring:'bg_b9_sakura',tablet:'menu_book',dice:'item_moon_pendant',
   garden:'guest_herbalist'}[node.eventKind]||'dish_star';
  default:return 'dish_star';
 }
}
const FLOOR_POS=[[50,95],[50,81],[20,68],[80,65],[20,54],[80,51],[50,38],[50,24],[50,10]]; // v1.3.0 分支左右拉開、上下錯半列不擠，配合彎曲小徑不再連成三角形
function makeFloor(depth){
 const swap=depth%2===0,boss=isBossFloor(depth);
 if(S.runEventOffset==null)S.runEventOffset=rnd(0,6);
 const eventKind=EVENT_KINDS[(S.runEventOffset+depth-1)%EVENT_KINDS.length];
 const trapOrPuzzle=((depth+(S.runTrapParity||0))%2===0)?'trap':'puzzle';
 // 一側採集→陷阱/謎題，另一側隨機事件→寶箱；偶數層左右互換；營火在小Boss前匯合
 const types=['start','battle',
  swap?'event':'gather',swap?'gather':'event',
  swap?'chest':trapOrPuzzle,swap?trapOrPuzzle:'chest',
  'camp',boss?'boss':'mini','stairs'];
 const nodes=types.map((type,id)=>({id,type,x:FLOOR_POS[id][0],y:FLOOR_POS[id][1],
  visited:id===0,cleared:id===0,rested:false}));
 const ev=nodes.find(n=>n.type==='event');ev.eventKind=eventKind;
 const tp=nodes.find(n=>n.type==='trap'||n.type==='puzzle');
 if(tp.type==='trap')tp.trapKind=TRAP_KINDS[(depth-1)%TRAP_KINDS.length];
 else{tp.puzzleIdx=(depth*3+(S.runEventOffset||0))%PUZZLES.length;
  tp.puzzleOrder=[0,1,2].sort(()=>Math.random()-.5)}
 const edges=[[0,1],[1,2],[1,3],[2,3],[2,4],[3,5],[4,5],[4,6],[5,6],[6,7],[7,8]];
 // 隱藏房間：B1 必有，之後每層 35%；裂縫藏在戰鬥或採集節點旁，清理後才露出
 const gatherNode=nodes.find(n=>n.type==='gather');
 const anchorId=Math.random()<.5?1:gatherNode.id;
 const hidden={exists:depth===1||Math.random()<.35,anchorId,
  kind:Math.random()<.55?'chest':'rare',revealed:false};
 return {depth,current:0,nodes,edges,locked:false,moving:false,msg:'',hidden};
}
function gateNodeOf(F){return F?F.nodes.find(n=>n.type==='mini'||n.type==='boss'):null}
function stairsLocked(F){
 if(!F)return false;
 const gate=gateNodeOf(F)||F.nodes[F.nodes.length-2]; // 舊存檔 8 節點：樓梯前是戰鬥/守護者
 return !!(gate&&!gate.cleared);
}
function adjacentIds(id){
 if(!S.floor||!Array.isArray(S.floor.edges))return [];
 return S.floor.edges.filter(e=>Array.isArray(e)&&e.includes(id)).map(e=>e[0]===id?e[1]:e[0]);
}
function repairHiddenFloor(F){ // v1.2.3 隱藏房防呆：舊存檔/異常狀態也補節點與連線，保證走得進去
 if(!F||!Array.isArray(F.nodes))return;
 if(!Array.isArray(F.edges))F.edges=[];
 const byId=new Map(F.nodes.map(n=>[n.id,n]));
 F.edges=F.edges.filter(e=>Array.isArray(e)&&byId.has(e[0])&&byId.has(e[1])&&e[0]!==e[1]);
 if(F.hidden&&F.hidden.exists){
  let anchor=byId.get(F.hidden.anchorId);
  if(!anchor){
   anchor=F.nodes.find(n=>n.type==='battle')||F.nodes.find(n=>n.type==='gather')||F.nodes[1]||F.nodes[0];
   if(anchor)F.hidden.anchorId=anchor.id;
  }
  let hid=F.nodes.find(n=>n.type==='hidden');
  if(anchor&&anchor.cleared&&!F.hidden.revealed)F.hidden.revealed=true;
  if(F.hidden.revealed&&anchor&&!hid){
   const id=Math.max(...F.nodes.map(n=>n.id))+1;
   const hp=typeof hiddenPos==='function'?hiddenPos(anchor):[88,87];
   hid={id,type:'hidden',x:hp[0],y:hp[1],visited:false,cleared:false,hiddenKind:F.hidden.kind||'chest'};
   F.nodes.push(hid);byId.set(id,hid);
  }
  if(hid&&anchor){
   F.hidden.revealed=true;
   const hasEdge=F.edges.some(e=>(e[0]===anchor.id&&e[1]===hid.id)||(e[0]===hid.id&&e[1]===anchor.id));
   if(!hasEdge)F.edges.push([anchor.id,hid.id]);
   // 再連最近的非守門/非樓梯節點，站在周圍也走得進去
   const near=F.nodes.filter(n=>n.id!==hid.id&&n.id!==anchor.id&&!['mini','boss','stairs'].includes(n.type))
    .sort((a,b)=>Math.hypot(a.x-hid.x,a.y-hid.y)-Math.hypot(b.x-hid.x,b.y-hid.y))[0];
   if(near&&!F.edges.some(e=>(e[0]===near.id&&e[1]===hid.id)||(e[0]===hid.id&&e[1]===near.id)))
    F.edges.push([near.id,hid.id]);
  }
 }
}
function drawFloorMap(msg){
 if(!S.floor)return;
 repairHiddenFloor(S.floor);
 S.scene='dungeon';
 if(msg!=null)S.floor.msg=msg;
 const F=S.floor,st=setStage(floorBg(F.depth));addDepthTint(st);
 if(F.nodes.length>=9)F.nodes.forEach(n=>{const fp=FLOOR_POS[n.id];if(fp&&n.type!=='hidden'){n.x=fp[0];n.y=fp[1]}}); // 新版 9 節點對齊版面；舊存檔 8 節點保留原座標
 const hid=F.nodes.find(n=>n.type==='hidden'); // 隱藏房間貼邊緣放，不擠鄰居（舊存檔也跟著新版面走）
 if(hid&&F.hidden){const hp=hiddenPos(F.nodes[F.hidden.anchorId]);hid.x=hp[0];hid.y=hp[1]}
 const explored=F.nodes.filter(n=>n.visited).length;
 const ob=el('div','objective floorObjective',`↓ B${F.depth} ${floorTheme(F.depth).name}・探索 ${explored}/${F.nodes.length}`);
 st.append(ob);
 const map=el('div','floorMap');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('class','floorPaths');svg.setAttribute('viewBox','0 0 100 100');
 svg.setAttribute('preserveAspectRatio','none');
 const nodeById=new Map(F.nodes.map(n=>[n.id,n]));
 // v1.3.0 彎曲石板小徑：二次貝茲曲線（分支往外彎、橫向連接往下垂成小徑），
 // 端點收在節點邊緣不穿圖；深色路基＋石板光點兩層，已走/可走/未開顏色區分。
 const pathD=(na,nb,seed)=>{
  const dx=nb.x-na.x,dy=nb.y-na.y,dist=Math.hypot(dx,dy)||1;
  const trim=Math.min(.3,4.4/dist);
  const x1=na.x+dx*trim,y1=na.y+dy*trim,x2=nb.x-dx*trim,y2=nb.y-dy*trim;
  const mx=(x1+x2)/2,my=(y1+y2)/2;
  let px=-dy/dist,py=dx/dist;
  if(Math.abs(dx)>Math.abs(dy)*1.6){px=0;py=1} // 橫向小徑往下垂，不拉直線
  else if(px*(mx-50)<0){px=-px;py=-py} // 分支往外彎，岔路方向看得出來
  else if(mx===50&&(seed%2)){px=-px;py=-py} // 中央直線左右交錯彎
  const bow=Math.min(6.5,dist*.15);
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${(mx+px*bow).toFixed(1)} ${(my+py*bow).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
 };
 F.edges.forEach(([a,b],ei)=>{
  const na=nodeById.get(a),nb=nodeById.get(b);if(!na||!nb)return;
  const state=(na.visited&&nb.visited)?'walked'
   :(a===F.current||b===F.current)?'next':'';
  const hiddenCls=(na.type==='hidden'||nb.type==='hidden')?' hiddenPath':'';
  for(const layer of ['pathUnder','pathDots']){
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   path.setAttribute('d',pathD(na,nb,ei));
   path.dataset.a=a;path.dataset.b=b;
   path.setAttribute('class',layer+(layer==='pathDots'&&state?' '+state:'')+(layer==='pathDots'?hiddenCls:''));
   svg.append(path);
  }
 });
 map.append(svg);
 const adj=adjacentIds(F.current);
 const locked=stairsLocked(F);
 for(const node of F.nodes){
  const meta=nodeMeta(node);
  const isAdj=adj.includes(node.id),isCur=node.id===F.current;
  const btn=el('button','floorNode'+(isAdj&&!F.locked?' adjacent':'')+
   (node.cleared&&!isCur?' cleared':'')+(isCur?' current':'')+
   (node.type==='stairs'?' stairsNode':'')+
   (node.type==='mini'||node.type==='boss'?' miniNode':'')+
   (node.type==='hidden'?' hiddenNode':'')+
   (node.type==='event'?' eventNode':'')+
   (node.type==='trap'?' trapNode':'')+
   (node.type==='puzzle'?' puzzleNode':'')+
   (node.type==='stairs'&&locked?' lockedStairs':''));
  btn.style.left=node.x+'%';btn.style.top=node.y+'%';
  btn.dataset.node=node.id;
  btn.setAttribute('aria-label',meta.label+'節點');
  if(!isAdj&&!isCur)btn.style.opacity='.78';
  const done=node.cleared&&!['start','camp','stairs'].includes(node.type);
  const labelCls='nodeLabel'+(['start','stairs'].includes(node.type)?' labelSide':'');
  btn.append(img(nodeArt(node),'nodeArt'));
  if(node.type==='stairs'&&locked)btn.append(el('span','nodeBadge lock','鎖'));
  else if(done)btn.append(el('span','nodeBadge','✓'));
  btn.append(el('span',labelCls,meta.label+(node.type==='stairs'&&locked?'・鎖著':node.visited&&!isCur?' ✓':'')));
  btn.disabled=F.locked||F.moving;
  btn.onclick=()=>{
   if(isCur)triggerNode(node.id,true);
   else if(isAdj)moveToNode(node.id);
   else if(node.type==='hidden'&&F.hidden){const anchor=F.nodes.find(n=>n.id===F.hidden.anchorId);drawFloorMap(`隱藏房間入口連到「${anchor?nodeMeta(anchor).label:'相鄰節點'}」，先走到綠色虛線另一端再進來。`)}else drawFloorMap('只能走到相鄰的發亮節點喔。');
  };
  map.append(btn);
 }
 // 隊伍小人：梨亞在前、夥伴跟在身後，站在目前節點上
 const cur=F.nodes[F.current];
 const party=el('div','floorParty');party.dataset.node=cur.id;
 party.style.left=cur.x+'%';party.style.top=cur.y+'%';
 S.party.forEach((h,i)=>{
  const im=img(h.sprite,i===0?'fpLeader':'fpMate m'+i,h.hue);
  if(h.hp<=0)im.style.opacity=.3;
  party.append(im);
 });
 map.append(party);st.append(map);renderParty();
 const b=$('bottom');b.replaceChildren();b.className='floorBottom';
 // v0.9.2 地下城不放方向鍵：點發亮的相鄰節點直接走，說明全寬幾行看完
 const hint=F.msg.includes('相鄰節點')?F.msg:F.msg+'\n點發亮的相鄰節點前進。';
 b.append(el('div','floorHint',hint));
 checkpoint({name:'floor',msg:F.msg});
}
async function moveToNode(id){
 const F=S.floor;
 if(!F||F.locked||F.moving||!adjacentIds(F.current).includes(id))return;
 if(F.nodes[id].type==='stairs'&&stairsLocked(F)){
  const gate=gateNodeOf(F);
  drawFloorMap(`樓梯鎖著：先打倒守樓梯的${gate&&gate.type==='boss'?'守護者':'小Boss'}才能下樓。`);
  return;
 }
 F.moving=true;sfx('step');
 const st=$('stage');
 st.querySelectorAll('.floorNode').forEach(x=>x.disabled=true);
 const party=st.querySelector('.floorParty'),target=F.nodes[id];
 st.querySelectorAll(`.floorPaths path.pathDots[data-a="${F.current}"][data-b="${id}"],.floorPaths path.pathDots[data-a="${id}"][data-b="${F.current}"]`)
  .forEach(edge=>{edge.classList.remove('next');edge.classList.add('walking')}); // 走的那條小徑光點往前流
 if(party){party.classList.add('walking');party.style.left=target.x+'%';party.style.top=target.y+'%'}
 await sleep(540);
 F.current=id;target.visited=true;F.moving=false;
 triggerNode(id,false);
}
function returnFloor(msg){
 if(!S.floor){depthChoice(msg);return}
 S.floor.locked=false;S.floor.moving=false;drawFloorMap(msg);
 if(S.pendingBondScenes&&S.pendingBondScenes.length)
  showBondScenes(()=>{drawFloorMap(msg)});
}
// 戰鬥節點的怪物：種類隨深度解鎖、依節點輪替，同層每場不完全一樣；強度縮放與樓層相同
function battleNodeFoes(node){
 if(node.type==='boss')return floorMonsters(S.depth);
 if(node.type==='mini')return [miniBossFoe(S.depth)];
 const d=S.depth,unlocked=['slime','bat'];
 if(d>=2)unlocked.push('mushroom');
 if(d>=4)unlocked.push('chili');
 if(d>=5)unlocked.push('crab');
 if(d>=7)unlocked.push('bear','fox');
 if(d>=9)unlocked.push('rabbit');if(d>=10)unlocked.push('pearl');
 if(d>=11)unlocked.push('cloud');if(d>=12)unlocked.push('dragon');
 if(d>=13)unlocked.push('panda');if(d>=14)unlocked.push('grape');
 if(d>=15)unlocked.push('tanuki');if(d>=16)unlocked.push('mouse');
 const count=d>=4?3:2,{hs,as}=normalScale(d),spd=Math.floor((d-1)/3);
 // 當層最新物種必出場（B9 櫻糰兔、B10 珍珠貝精…），其餘依深度輪替
 const keys=[unlocked[unlocked.length-1]],start=(d+node.id)%unlocked.length;
 for(let i=0;keys.length<count;i++){const k=unlocked[(start+i)%unlocked.length];
  if(!keys.includes(k))keys.push(k)}
 const stars=d>=4?'★'.repeat(Math.min(3,Math.floor((d-1)/3))):'';
 return keys.map(k=>{const b=MON_BASE[k],hp=Math.round(b.hp*hs);
  return {name:b.name+stars,sprite:b.sprite,mat:b.mat,exp:(b.exp||7)+(d-1),hp,maxHp:hp,atk:Math.round(b.atk*as),spd:b.spd+spd,drop:{...b.drop}}});
}
function gatherIngredients(){
 const d=S.depth,pool=[{name:'史萊姆果凍',icon:'ing_jelly'},{name:'夜翼莓果',icon:'ing_berry'}];
 if(d>=2)pool.push({name:'紫晶菇',icon:'ing_crystal'});
 if(d>=3)pool.push({name:'秘製香料',icon:'ing_spice'});
 if(d>=4)pool.push({name:'熾心辣椒',icon:'ing_chili'});
 if(d>=5)pool.push({name:'洞窟蟹肉',icon:'ing_crab'});
 if(d>=6)pool.push({name:'熾心晶鹽',icon:'ing_salt'});
 if(d>=7)pool.push({name:'星光蜂蜜',icon:'ing_honey'},{name:'冰晶薄荷',icon:'ing_mint'});
 if(d>=9)pool.push({name:'櫻花蜜桃',icon:'ing_peach'});if(d>=10)pool.push({name:'星砂珍珠貝',icon:'ing_pearl'});
 if(d>=11)pool.push({name:'天空茶葉',icon:'ing_tea'});if(d>=12)pool.push({name:'龍焰番茄',icon:'ing_tomato'});
 if(d>=13)pool.push({name:'翡翠竹筍',icon:'ing_bamboo'});if(d>=14)pool.push({name:'星夜葡萄',icon:'ing_grape'});
 if(d>=15)pool.push({name:'宇治抹茶',icon:'ing_matcha'});if(d>=16)pool.push({name:'熔岩起司',icon:'ing_cheese'});
 const shuffled=pool.sort(()=>Math.random()-.5);
 return shuffled.slice(0,d>=9?3:2).map(base=>rollIngredient(base,d)); // B9 起採集 3 份，越深獎勵越好
}
function compactBottom(){
 const d=$('bottom').querySelector('.dialogue');
 if(d){d.style.fontSize='14px';d.style.lineHeight='1.4';d.style.minHeight='0'}
 $('bottom').querySelectorAll('button').forEach(b=>{b.style.padding='8px 11px';b.style.minHeight='40px'});
}
function floorEventDialogue(speaker,text,buttonLabel,msg){
 S.floor.locked=true;drawFloorMap(msg||text);
 dialogue(speaker,text,[[buttonLabel,()=>returnFloor(msg||'繼續探索，點相鄰節點前進。')]]);compactBottom();
}
function triggerNode(id,revisit){
 const F=S.floor,node=F.nodes[id];
 if(F.locked)return;
 if(node.type==='battle'){
  if(node.cleared){drawFloorMap('這裡的魔物已經打倒了，繼續探索吧。');return}
  F.locked=true;startBattle(battleNodeFoes(node),false,node.id);return;
 }
 if(node.type==='mini'||node.type==='boss'){
  if(node.cleared){drawFloorMap('守樓梯的敵人已經打倒了，往下樓梯開著，繼續前進吧。');return}
  gateScene(node);return;
 }
 if(node.type==='event'){
  if(node.cleared){drawFloorMap('這裡的隨機事件已經結束了，繼續探索吧。');return}
  eventScene(node);return;
 }
 if(node.type==='trap'){
  if(node.cleared){drawFloorMap('陷阱已經處理完了，繼續探索吧。');return}
  trapScene(node);return;
 }
 if(node.type==='puzzle'){
  if(node.cleared){drawFloorMap('謎題已經解開了，繼續探索吧。');return}
  puzzleScene(node);return;
 }
 if(node.type==='hidden'){
  if(node.cleared){drawFloorMap('隱藏房間已經搜刮完了，繼續探索吧。');return}
  hiddenScene(node);return;
 }
 if(node.type==='gather'){
  if(node.cleared){drawFloorMap('這裡已經採集過了，繼續探索吧。');return}
  gatherScene(node);return;
 }
 if(node.type==='chest'){
  if(node.cleared){drawFloorMap('寶箱已經開過了，繼續探索吧。');return}
  F.locked=true;
  chestScene(()=>{node.cleared=true;returnFloor('寶箱開完了，回到探索地圖繼續前進。')});
  return;
 }
 if(node.type==='small'){
  if(node.cleared){drawFloorMap('這裡已經探索過了，繼續前進吧。');return}
  node.cleared=true;S.herbs++;if(S.runLoot)S.runLoot.herbGained++;const gold=8+S.depth*2;S.gold+=gold;addRunGold(gold);
  const expR=gainExp(4);renderParty();
  floorEventDialogue('小事件',
   `石縫裡長著藥草，旁邊還掉著 ${gold} G！\n治療藥草 +1（共 ${S.herbs} 份），金幣 +${gold} G。\n${expText(expR)}`,
   ' 收下，繼續探索','小事件結束，繼續探索。');
  return;
 }
 if(node.type==='camp'){node.cleared=true;campNode(node);return}
 if(node.type==='stairs'){
  if(stairsLocked(F)){drawFloorMap(' 往下樓梯鎖著：先打倒守樓梯的小Boss才能下樓。可以先撤退回營火準備，或回食堂保留戰利品。');return}
  depthChoice('走到往下樓梯了！');return}
 drawFloorMap(revisit?'這裡是樓梯口，點相鄰節點開始探索。':'從樓梯口出發，點相鄰節點前進。');
}
// 採集場景：依主食材切專屬場景圖，夥伴彎腰採集，點採集後食材卡彈出＋飛進背包
const GATHER_BG={'史萊姆果凍':'gather_jelly','夜翼莓果':'gather_berry','紫晶菇':'gather_mushroom',
 '秘製香料':'gather_spice','熾心辣椒':'gather_chili','洞窟蟹肉':'gather_crab',
 '熾心晶鹽':'gather_salt','星光蜂蜜':'gather_honey','冰晶薄荷':'gather_ice',
 '櫻花蜜桃':'bg_b9_sakura','星砂珍珠貝':'bg_b10_pearl','天空茶葉':'bg_b11_cloud','龍焰番茄':'bg_b12_dragon',
 '翡翠竹筍':'bg_b13_bamboo','星夜葡萄':'bg_b14_grape','宇治抹茶':'bg_b15_matcha','熔岩起司':'bg_b16_cheese'};
function gatherScene(node){
 const F=S.floor;F.locked=true;S.scene='dungeon';
 const got=gatherIngredients();
 const main=got[0];
 const st=setStage(GATHER_BG[main.name]||floorBg(S.depth));addDepthTint(st);
 st.append(el('div','tavernSign',`B${S.depth} 採集點・${main.name}`));
 const spots=[{l:'6%',b:'8%',s:78},{r:'6%',b:'8%',s:78},{l:'24%',b:'2%',s:88},{r:'24%',b:'2%',s:88}];
 S.party.forEach((h,i)=>{
  const p=spots[i%4];const im=img(h.sprite,'sceneHero gathering',h.hue);
  im.style.width=p.s+'px';im.style.height=Math.round(p.s*1.28)+'px';
  im.style.bottom=p.b;if(p.l)im.style.left=p.l;else{im.style.right=p.r;im.style.scale='-1 1'}
  im.style.animationDelay=(i*.18)+'s';st.append(im);
 });
 renderParty();
 dialogue('採集點',`發現了${main.name}！大家拿著籃子採集吧。`,[
  ['採集！',async()=>{
   node.cleared=true;S.ingredients.push(...got);
   const collectNotes=[];
   S.party.slice(1).forEach(h=>{attachBond(h);
    if(h.trait==='collector'&&Math.random()<.3){
     const extra=rollIngredient({name:main.name,icon:main.icon},S.depth);
     got.push(extra);S.ingredients.push(extra);
     collectNotes.push(`愛收集的${h.name}多採了1份【${extra.rarity}】${extra.name}！`);
    }});
   const bondNote=gainAffinity(1,'一起冒險');
   const crackNote=revealHidden(node.id);
   const expR=gainExp(4+S.depth);sfx('gather');renderParty();
   const reveal=el('div','gatherReveal');
   got.forEach(ing=>{
    const card=el('div','ingCard');card.style.borderColor=ing.color;
    card.style.boxShadow=`0 0 14px ${ing.color}`;
    const rn=el('div','ingRarity','◆ '+ing.rarity+' ◆');rn.style.color=ing.color;
    card.append(img(ing.icon),el('div','ingName',ing.name),rn);reveal.append(card);
   });
   st.append(reveal);
   got.forEach((ing,i)=>{
    const fly=img(ing.icon,'flyIng');
    fly.style.left=(38+i*16)+'%';fly.style.top='34%';fly.style.borderColor=ing.color;
    st.append(fly);
    requestAnimationFrame(()=>{fly.style.transform='translateY(-46dvh) scale(.3)';fly.style.opacity='0'});
    setTimeout(()=>fly.remove(),700);
   });
   dialogue('採集完成',
    `採集到 ${got.map(x=>`【${x.rarity}】${x.name}`).join('、')}！${collectNotes.length?'\n'+collectNotes.join('\n'):''}\n${expText(expR)}${bondNote?'\n'+bondNote:''}${crackNote?'\n'+crackNote:''}\n食材共 ${S.ingredients.length} 份，帶回食堂做菜吧。`,
    [['收下，繼續探索',()=>returnFloor('採集完成，繼續探索。')]]);
   compactBottom();checkpoint({name:'floor',msg:'採集完成，繼續探索。'});
  }],
  ['先不採集',()=>returnFloor('先不採集，繼續探索。'),true],
 ]);compactBottom();
 checkpoint({name:'gather',nodeId:node.id});
}
// 營火特效：暖光暈＋火星，圍著畫面中央偏下的篝火（背景圖火焰在中央，裁切位置固定對準它）
function addCampFireFx(st){
 st.append(el('div','campGlow'));
 for(let i=0;i<11;i++){const e=el('span','campEmber');
  e.style.left=(44+Math.random()*12)+'%';e.style.bottom=(30+Math.random()*7)+'%';
  e.style.animationDelay=(Math.random()*2.2)+'s';e.style.animationDuration=(1.7+Math.random()*1.1)+'s';
  st.append(e)}
}
function campNode(node,msg){
 const F=S.floor;F.locked=true;S.scene='cook';
 const st=setStage('bg_camp');st.style.backgroundPosition='center 56%';addDepthTint(st);
 addCampFireFx(st);
 st.append(el('div','tavernSign',`B${S.depth} ${floorTheme(S.depth).name}・營火`));
 // 四位夥伴圍著篝火坐（火在畫面中央偏下，左右各兩人，不擋火；矮舞台自動縮小）
 const spots=[{l:'3%',b:'30%',s:62},{r:'3%',b:'30%',s:62},{l:'10%',b:'2%',s:74},{r:'10%',b:'2%',s:74}];
 S.party.forEach((h,i)=>{
  const p=spots[i%4];const im=img(h.sprite,'sceneHero',h.hue);
  im.style.width=`min(${p.s}px,21cqh)`;im.style.height=`min(${Math.round(p.s*1.28)}px,27cqh)`;
  im.style.bottom=p.b;if(p.l)im.style.left=p.l;else{im.style.right=p.r;im.style.scale='-1 1'}
  st.append(im);
 });
 renderParty();
 const hp=S.party.reduce((a,h)=>a+h.hp,0),mhp=S.party.reduce((a,h)=>a+h.maxHp,0);
 dialogue('營火',`${msg||'大家圍著營火坐下休息。'}\n全隊 HP ${hp}/${mhp}・藥草 ×${S.herbs}・食材 ${S.ingredients.length} 份。`,[
  [`營火料理回復（食材 ${S.ingredients.length} 份）`,
   ()=>cookScene(()=>campNode(node,'營火料理吃飽了，狀態回復！'),'吃飽了，回到營火'),
   true,S.ingredients.length<1],
  [node.chatted?' 營火聊天（這一層聊過了）':' 營火聊天（好感+8，怕黑額外+4）',
   ()=>{node.chatted=true;
    const note=gainAffinity(8,'營火聊天',h=>h.trait==='dark'?4:0);
    const darkNames=S.party.slice(1).filter(h=>h.trait==='dark').map(h=>h.name);
    const chatMsg='大家圍著營火聊天，火光暖暖的。'
     +(darkNames.length?`\n 怕黑的${darkNames.join('、')}靠近火光，心裡踏實多了（好感額外+4）。`:'')
     +(note?'\n'+note:'');
    renderParty();showBondScenes(()=>campNode(node,chatMsg));},
   true,node.chatted],
  [node.rested?' 小休息（這一層已休息過）':' 小休息（全員回復 12 HP・6 MP，怕黑額外+6 HP・3 MP）',
   ()=>{node.rested=true;
    const darkNames=[];
    S.party.forEach(h=>{attachBond(h);if(h.hp>0){
     const dark=h.trait==='dark';if(dark)darkNames.push(h.name);
     h.hp=Math.min(h.maxHp,h.hp+12+(dark?6:0));h.mp=Math.min(h.maxMp,h.mp+6+(dark?3:0))}});
    renderParty();campNode(node,'小休息了一下，精神好多了。'
     +(darkNames.length?`\n 怕黑的${darkNames.join('、')}靠近火光，額外回復6 HP・3 MP。`:''));},
   true,node.rested],
  ['營火合成（失敗裝備消失）',()=>openSynthesis('camp'),true],
  ['先回食堂（保留戰利品）',retreat,true],
  ['↓ 繼續探索',()=>returnFloor('離開營火，繼續探索。點相鄰節點前進。')],
 ]);compactBottom();$('bottom').classList.add('campBottom');
 checkpoint({name:'camp',nodeId:node.id,msg:msg||''});
 if(S.pendingBondScenes&&S.pendingBondScenes.length)showBondScenes(()=>campNode(node,msg));
}
// 越深畫面越暗紫，營造深入感
function addDepthTint(st){const cyc=Math.floor((S.depth-1)/16);if(!cyc)return;const t=el('div','depthTint');t.style.opacity=Math.min(.4,cyc*.14);st.append(t)}
// 深入前判斷資訊：下一層強度 + 全隊狀態 + 戰利品
function depthInfoText(){
 const n=S.depth+1,fs=floorStrength(n);
 const hp=S.party.reduce((a,h)=>a+h.hp,0),mhp=S.party.reduce((a,h)=>a+h.maxHp,0);
 const mp=S.party.reduce((a,h)=>a+h.mp,0),mmp=S.party.reduce((a,h)=>a+h.maxMp,0);
 const rare=S.ingredients.filter(i=>i.value>=55).length;
 const low=S.party.filter(h=>h.hp>0).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
 const gate=gatePreview(n);
 return `下一層 B${n}「${floorTheme(n).name}」${n>1&&(n-1)%5===0?'・ 這層是檢查點，到了以後可直接從這裡開始':''}${fs.stars}・推薦 Lv.${fs.recLv}（全隊目前 Lv.${S.party[0].lv}，經驗 ${S.exp}/${expNeed(S.party[0].lv)}）・${fs.boss?'守護者＋寶箱':'小Boss守樓梯'}「${gate.name}」HP ${gate.hp}・攻擊 ${gate.atk}・防禦 ${gate.def||0}・弱點${gate.weakLabel}・專屬掉落「${gate.dropName}」\n${nextSpeciesText(n)}\n全隊 HP ${hp}/${mhp}・MP ${mp}/${mmp}・藥草 ×${S.herbs}・食材 ${S.ingredients.length} 份（稀有以上 ${rare} 份）・背包 ${bagUsed()}/${BAG_CAP} 格${low&&low.hp/low.maxHp<.35?`\n ${low.name} HP 偏低（${low.hp}/${low.maxHp}），小心被打倒！`:''}\n越深金幣、稀有食材與寶箱裝備越好，但怪物也越強。\n 全滅＝本趟戰利品全部失去（目前本趟：${runLootSummaryText()}）；主動撤退＝全部保留。身上已裝備的裝備和等級不會掉。覺得打不贏就先回食堂！`;
}
// 走到往下樓梯才出現深入/撤退選擇（判斷資訊照舊）；也可回頭繼續探索這一層
function depthChoice(msg){
 S.scene='depth';S.active=-1;renderParty();
 const n=S.depth+1,fs=floorStrength(n),gate=gatePreview(n);
 if(S.floor){S.floor.locked=true;drawFloorMap(msg)}
 else{const st=setStage(floorBg(S.depth));addDepthTint(st);
  st.append(el('div','tavernSign',`↓ 地下城 B${S.depth} 探索完成`));
  const hw=el('div','heroes');hw.style.bottom='16%';
  S.party.forEach(h=>{const im=img(h.sprite,'',h.hue);if(h.hp<=0)im.style.opacity=.25;hw.append(im)});
  st.append(hw)}
 // v1.3.0 Lila：字太多，能用圖就用圖——戰利品/狀態全用現有圖示＋短數字，不再文字牆
 const b=$('bottom');b.className='';b.replaceChildren();
 const panel=el('div','depthPanel');
 panel.append(el('div','depthTitle',`往下樓梯 ↓ B${n}「${floorTheme(n).name}」${fs.stars}・推薦 Lv.${fs.recLv}（隊伍 Lv.${S.party[0].lv}）${n>1&&(n-1)%5===0?'・檢查點':''}`));
 const chip=(icon,text,title)=>{const c=el('span','depthChip');if(icon)c.append(img(icon));c.append(el('span','',text));if(title)c.title=title;return c};
 // 守門者：圖＋短標
 const grow=el('div','depthRow depthGate');
 const foeIm=img(gate.sprite,'foe');grow.append(foeIm,
  chip(null,`${fs.boss?'守護者':'小Boss'} ${gate.name}`),
  chip(null,`HP ${gate.hp}・攻 ${gate.atk}・防 ${gate.def||0}`),
  chip(null,`弱點 ${gate.weakLabel}`),
  chip(gate.dropIcon,`掉落 ${gate.dropName}`,gate.dropName));
 panel.append(grow);
 // 隊伍狀態：HP/MP 條＋藥草/食材/背包圖示
 const hp=S.party.reduce((a,h)=>a+h.hp,0),mhp=S.party.reduce((a,h)=>a+h.maxHp,0);
 const mp=S.party.reduce((a,h)=>a+h.mp,0),mmp=S.party.reduce((a,h)=>a+h.maxMp,0);
 const rare=S.ingredients.filter(i=>i.value>=55).length;
 const srow=el('div','depthRow');
 const hpChip=el('span','depthChip');hpChip.append(el('span','','HP'));
 const hb=el('span','bar');const hbi=el('i');hbi.style.width=Math.round(hp/mhp*100)+'%';hbi.style.background=hp/mhp<.35?'#e5484d':'#46c46a';hb.append(hbi);
 hpChip.append(hb,el('span','',`${hp}/${mhp}`));
 const mpChip=el('span','depthChip');mpChip.append(el('span','','MP'));
 const mb=el('span','bar');const mbi=el('i');mbi.style.width=Math.round(mp/mmp*100)+'%';mbi.style.background='#4da3ff';mb.append(mbi);
 mpChip.append(mb,el('span','',`${mp}/${mmp}`));
 srow.append(hpChip,mpChip,
  chip('ing_mint',`藥草 ×${S.herbs}`,'藥草'),
  chip(S.ingredients[0]?S.ingredients[0].icon:'ing_jelly',`食材 ${S.ingredients.length} 份${rare?`（稀有 ${rare}）`:''}`,'食材'),
  chip('item_sword',`背包 ${bagUsed()}/${BAG_CAP}`,'背包'));
 const low=S.party.filter(h=>h.hp>0).sort((a,b2)=>a.hp/a.maxHp-b2.hp/b2.maxHp)[0];
 if(low&&low.hp/low.maxHp<.35)srow.append(chip(low.sprite,`${low.name} HP ${low.hp}/${low.maxHp}！`,low.name));
 panel.append(srow);
 // 本趟戰利品：實際拿到的食材/素材/裝備圖示＋金幣
 const L=S.runLoot,t=runLootSummary();
 const lrow=el('div','depthRow');
 lrow.append(el('span','depthLootLabel','本趟戰利品'));
 lrow.append(chip('chest',`+${t.gold} G`,'金幣'));
 if(L){
  const ingCount={};S.ingredients.filter(i=>!L.ingStart.has(i)).forEach(i=>{ingCount[i.icon]=(ingCount[i.icon]||{name:i.name,n:0});ingCount[i.icon].n++});
  Object.entries(ingCount).forEach(([icon,v])=>lrow.append(chip(icon,`×${v.n}`,v.name)));
  Object.keys(L.matGained).forEach(k=>{const c=runMatLost(k);if(c>0)lrow.append(chip(MATERIALS[k].icon,`×${c}`,MATERIALS[k].name))});
  S.backpack.filter(it=>L.itemUids.has(it.uid)).forEach(it=>lrow.append(chip(it.icon,itemDisplayName(it),itemDisplayName(it))));
  if(t.herbs)lrow.append(chip('ing_mint',`藥草 ×${t.herbs}`,'藥草'));
 }
 panel.append(lrow);
 panel.append(el('div','depthNote','全滅＝上面戰利品全失去・撤退＝全保留・身上裝備和等級不掉。打不贏就先回食堂！'));
 b.append(panel);
 const row=el('div','btnrow');
 [[`↓ 繼續深入 B${n}（${fs.stars}）`,descend],
  ['先回食堂（保留戰利品）',retreat,true],
  ['繼續探索這一層',()=>returnFloor('先不下去，繼續探索這一層。點相鄰節點前進。'),true,!S.floor]
 ].forEach(([label,fn,sec,dis])=>{const btn=el('button',sec?'secondary':'',label);btn.disabled=!!dis;btn.onclick=fn;row.append(btn)});
 b.append(row);compactBottom();
 checkpoint({name:'depth',msg});
}
function drawExplore(objective){
 const st=setStage(S.scene==='map'?'overworld':floorBg(S.depth));
 let field=st;
 if(S.scene==='map'){
  // v0.8.7 電腦寬版用橫版城鎮圖、手機用直版圖，地圖填滿舞台不裁房子；
  // 標籤座標依各自圖的屋頂位置，永遠貼在房子正上方，不指池塘空地
  const wide=window.matchMedia('(min-width:900px)').matches;
  const townImg=wide?DATA.town_wide:DATA.overworld;
  st.style.backgroundImage=`url(${townImg})`;st.style.backgroundPosition='center';
  field=el('div','mapWrap');field.style.backgroundImage=`url(${townImg})`;st.append(field);
  const place=(label,x,y,fn,cls)=>{const b=el('button','mapPlace'+(cls?' '+cls:''),label);b.style.left=x+'%';b.style.top=y+'%';
   b.onclick=ev=>{ev.stopPropagation();fn()};field.append(b)};
  const chiefReady=chiefClaimableCount();
  const chiefLabel=chiefReady>0?`⚔️ 村長懸賞 !${chiefReady}`:'⚔️ 村長懸賞';
  if(wide){ // 橫版圖：左食堂屋頂 (19.5,64.5)、右酒館屋頂 (77.5,70.5)、洞口下方小路 (50,23.5)、廣場中央村長懸賞 (50,52)
   place(' 地下城食堂',19.5,64.5,restaurantVisit);
   place(' 橡木酒館',77.5,70.5,()=>tavern('老闆娘：歡迎光臨橡木酒館！今天有幾位冒險者在找隊伍喔。'));
   place('↓ 地下城入口',50,23.5,tryEnterDungeon);
   place(chiefLabel,50,52,()=>openChiefBoard(),chiefReady>0?'hasAlert':'');
   place('轉職',50,93,()=>leaderSelect('town'));
  }else{ // 直版圖：左食堂 (20,70)、右酒館 (79,72.5)、洞口下方 (50,27)、廣場中央村長懸賞 (50,52)
   place(' 地下城食堂',20,70,restaurantVisit);
   place(' 橡木酒館',79,72.5,()=>tavern('老闆娘：歡迎光臨橡木酒館！今天有幾位冒險者在找隊伍喔。'));
   place('↓ 地下城入口',50,27,tryEnterDungeon);
   place(chiefLabel,50,52,()=>openChiefBoard(),chiefReady>0?'hasAlert':'');
   place('轉職',50,94,()=>leaderSelect('town'));
  }
 }else{st.style.backgroundPosition='center';addDepthTint(st)}
 const ob=el('div','objective'+(S.scene==='map'?' mapObjective':''),objective);ob.id='objective';st.append(ob);
 // followers then leader
 const positions=[S.pos,...S.trail];
 for(let i=S.party.length-1;i>=0;i--){
  const h=S.party[i];const p=positions[Math.min(i*2,positions.length-1)]||S.pos;
  const im=img(h.sprite,i===0?'sprite leader':'sprite follower',h.hue);
  im.style.left=p.x+'%';im.style.top=p.y+'%';field.append(im); // CSS translate(-50%,-100%) 以腳底為錨點，大小跟地圖縮放
 }
 field.onclick=e=>{const r=field.getBoundingClientRect();moveTo((e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100)};
 const b=$('bottom');b.replaceChildren();
 if(S.scene==='map'){b.className='mapBottom';checkpoint({name:'map',objective});return} // 城鎮不放方向鍵/說明塊，點標籤直接進去，空間全給地圖
 b.className='floorBottom';
 b.append(el('div','floorHint','點地圖移動。\n石台那邊好像有什麼在動……'));
}
/* v0.8.7 視窗跨過電腦/手機寬度時，城鎮地圖換橫/直版圖並重貼標籤 */
let townWideNow=window.matchMedia('(min-width:900px)').matches;
window.addEventListener('resize',()=>{const w=window.matchMedia('(min-width:900px)').matches;
 if(w!==townWideNow){townWideNow=w;
  if(typeof S!=='undefined'&&S&&S.scene==='map')drawExplore($('objective')?$('objective').textContent:'')}});
let moving=false;
async function moveTo(x,y){
 if(moving||!['map','dungeon'].includes(S.scene))return;
 const scene0=S.scene;
 x=Math.max(8,Math.min(92,x));y=Math.max(12,Math.min(94,y));moving=true;
 while(Math.hypot(x-S.pos.x,y-S.pos.y)>2){
  if(S.scene!==scene0){moving=false;return} // 走路中點房子進了別的場景，別再把地圖畫回來蓋住
  const dx=x-S.pos.x,dy=y-S.pos.y,len=Math.hypot(dx,dy),step=Math.min(4,len);
  S.trail.unshift({...S.pos});S.trail=S.trail.slice(0,8);
  S.pos.x+=dx/len*step;S.pos.y+=dy/len*step;
  drawExplore($('objective')?$('objective').textContent:'');
  await sleep(90);
  if(checkZone()){moving=false;return}
 }
 moving=false;checkZone();
}
function checkZone(){
 if(S.scene==='map'&&S.pos.y<=20&&S.pos.x>=32&&S.pos.x<=68){tryEnterDungeon();return true}
 if(S.scene==='map'&&S.pos.x<=34&&S.pos.y>=66){restaurantVisit();return true}
 if(S.scene==='map'&&S.pos.x>=66&&S.pos.y>=66){tavern('老闆娘：歡迎光臨橡木酒館！今天有幾位冒險者在找隊伍喔。');return true}
 if(S.scene==='dungeon'&&S.pos.y<=64){startBattle();return true}
 return false;
}

