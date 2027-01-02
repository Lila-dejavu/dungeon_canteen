/* ===== src/backpack.js ===== */
// ===== 背包模組：裝備/素材/食材三頁籤、容量、比較換裝、賣掉、分解 =====
// 容量 30 格 = 裝備件數 + 素材種類數（同種素材疊一格）；食材當日新鮮、不佔格。
// 滿了不吃寶物：進「戰利品袋」暫存，整理出空間後自動收進背包。
const BAG_CAP=30;
const TIER_META=[
 {rarity:'普通',color:'#f2f2f2',label:'白'},{rarity:'魔法',color:'#4da3ff',label:'藍'},
 {rarity:'稀有',color:'#ffe14d',label:'黃'},{rarity:'套裝',color:'#3ddc68',label:'綠'},
 {rarity:'傳奇',color:'#ffb020',label:'金'},
];
const ITEM_CATALOG=[
 [{name:'鐵劍',icon:'item_sword',forCls:['劍士'],stats:{atk:4,maxHp:6},desc:'樸實可靠的鐵劍。',gold:50},
  {name:'木杖',icon:'item_staff',forCls:['法師','冰法師','術士'],stats:{atk:3,maxMp:8},desc:'木頭削成的法杖，輕巧順手。',gold:40},
  {name:'短弓',icon:'item_bow',forCls:['弓手','遊俠'],stats:{atk:4,maxHp:4},desc:'打獵用的短弓。',gold:40},
  {name:'小鈴鐺',icon:'item_bell',forCls:['治癒師','巫女'],stats:{atk:2,maxHp:10,maxMp:6},desc:'搖起來聲音清脆的小鈴鐺。',gold:40}],
 [{name:'流水劍',icon:'item_sword',forCls:['劍士'],stats:{atk:7,maxHp:10},desc:'劍身泛著流水般的光。',gold:90},
  {name:'湛藍之杖',icon:'item_staff',forCls:['法師','冰法師','術士'],stats:{atk:7,maxMp:10},desc:'杖頂的藍水晶微微發光。',gold:90},
  {name:'夜鷹弓',icon:'item_bow',forCls:['弓手','遊俠'],stats:{atk:7,maxHp:8},desc:'夜裡拉弓，箭像鷹一樣快。',gold:90},
  {name:'月光鈴',icon:'item_bell',forCls:['治癒師','巫女'],stats:{atk:5,maxHp:14,maxMp:10},desc:'月光下鈴聲特別溫柔。',gold:90}],
 [{name:'烈焰劍',icon:'item_sword',forCls:['劍士'],stats:{atk:10,maxHp:14},desc:'揮動時帶著熾心的熱氣。',gold:140},
  {name:'星紋杖',icon:'item_staff',forCls:['法師','冰法師','術士'],stats:{atk:10,maxMp:14},desc:'杖身刻著星星的紋路。',gold:140},
  {name:'獵手長弓',icon:'item_bow',forCls:['弓手','遊俠'],stats:{atk:9,maxHp:12},desc:'弓身刻著獵手的記號。',gold:140},
  {name:'晨露鈴',icon:'item_bell',forCls:['治癒師','巫女'],stats:{atk:7,maxHp:20,maxMp:14},desc:'清晨露珠般清新的鈴聲。',gold:140}],
 [{name:'春芽劍',icon:'item_sword',forCls:['劍士'],stats:{atk:12,maxHp:20,maxMp:6},desc:'春芽套裝：新芽破土的力量。',gold:200},
  {name:'春芽杖',icon:'item_staff',forCls:['法師','冰法師','術士'],stats:{atk:12,maxHp:12,maxMp:18},desc:'春芽套裝：嫩葉般的魔力。',gold:200},
  {name:'春芽弓',icon:'item_bow',forCls:['弓手','遊俠'],stats:{atk:12,maxHp:18},desc:'春芽套裝：春風裡的箭。',gold:200},
  {name:'春芽鈴鐺',icon:'item_bell',forCls:['治癒師','巫女'],stats:{atk:9,maxHp:22,maxMp:16},desc:'春芽套裝：集齊三件有套裝效果。',gold:200}],
 [{name:'星塵劍',icon:'item_starsword',forCls:['劍士'],stats:{atk:14,maxHp:20,maxMp:10},desc:'傳說中的星塵劍，攻擊時回復 2 MP。',gold:300,starSword:true},
  {name:'星塵杖',icon:'item_staff',forCls:['法師','冰法師','術士'],stats:{atk:15,maxHp:10,maxMp:22},desc:'星塵凝成的法杖，魔力滿溢。',gold:300},
  {name:'星塵弓',icon:'item_bow',forCls:['弓手','遊俠'],stats:{atk:15,maxHp:24},desc:'箭矢劃過像流星一樣。',gold:300},
  {name:'星塵鈴',icon:'item_bell',forCls:['治癒師','巫女'],stats:{atk:11,maxHp:30,maxMp:20},desc:'鈴聲像星星在唱歌。',gold:300}],
];

// ===== v1.0.0 裝備三格：武器 / 防具 / 飾品 + 四套套裝（湊 2 件、3 件效果）=====
const SLOT_KEYS=['weapon','armor','accessory'];
const SLOT_META={weapon:{label:'武器',icon:'武'},armor:{label:'防具',icon:'防'},accessory:{label:'飾品',icon:'飾'}};
const SETS={
 spring:{name:'春芽套裝',prefix:'春芽',icon:'芽',color:'#3ddc68',b2:{maxHp:18,maxMp:8},b3:{atk:4,def:3}},
 ember:{name:'熾心套裝',prefix:'熾心',icon:'焰',color:'#ff7a3c',b2:{atk:4},b3:{atk:4,maxHp:15}},
 frost:{name:'冰晶套裝',prefix:'冰晶',icon:'冰',color:'#62d6ff',b2:{def:4,maxMp:10},b3:{def:4,maxHp:20}},
 star:{name:'星塵套裝',prefix:'星塵',icon:'星',color:'#ffb020',b2:{atk:5,maxMp:12},b3:{atk:5,def:4,maxHp:20}},
 deep:{name:'深廚套裝',prefix:'深廚',icon:'廚',color:'#ff5f8f',b2:{atk:5,maxHp:15},b3:{atk:5,def:4,maxMp:15}}, // v1.1.0 B9 以後深層限定套裝
 moon:{name:'月廚套裝',prefix:'月廚',icon:'月',color:'#ffe9a8',b2:{atk:6,maxMp:15},b3:{atk:6,def:5,maxHp:20}}, // v1.1.2 B13 以後深層限定套裝
};
const CLS_GROUPS=[['劍士'],['法師','冰法師','術士'],['弓手','遊俠'],['治癒師','巫女']];
const SLOT_NOUNS={weapon:['劍','杖','弓','鈴鐺'],armor:['鎧甲','法袍','輕甲','聖袍'],accessory:['徽章','水晶墜','羽飾','護符']};
// 防具：主 HP＋防禦（防禦減傷，戰鬥訊息明示）；飾品：小攻擊＋MP＋速度
const ARMOR_CATALOG=[0,1,2,3,4].map(t=>{
 const adj=['粗布','鐵鱗','精工','春芽','星塵'][t],def=[2,3,5,6,8][t],hp=[6,9,13,17,22][t];
 const mods=[{maxHp:4},{maxHp:-3,maxMp:7},{spd:1},{maxHp:2,maxMp:5}];
 return CLS_GROUPS.map((forCls,g)=>({name:adj+SLOT_NOUNS.armor[g],icon:'item_armor',forCls,
  stats:{def,maxHp:hp+(mods[g].maxHp||0),...(mods[g].maxMp?{maxMp:mods[g].maxMp}:{}),...(mods[g].spd?{spd:mods[g].spd}:{})},
  desc:'穿上後受傷變輕，防禦越高減傷越多。',gold:[45,85,135,195,290][t]}));
});
const ACC_CATALOG=[0,1,2,3,4].map(t=>{
 const adj=['小','月光','精工','春芽','星塵'][t];
 const mods=[{maxHp:4},{maxMp:3},{spd:1},{maxHp:3,maxMp:3}];
 return CLS_GROUPS.map((forCls,g)=>({name:adj+SLOT_NOUNS.accessory[g],icon:'item_pendant',forCls,
  stats:{atk:[1,2,3,4,5][t],maxMp:[3,5,7,9,12][t]+(mods[g].maxMp||0),
   ...([0,1,1,2,2][t]+(mods[g].spd||0)?{spd:[0,1,1,2,2][t]+(mods[g].spd||0)}:{}),
   ...(mods[g].maxHp?{maxHp:mods[g].maxHp}:{})},
  desc:'小小的飾品，帶來魔力與好運。',gold:[40,80,130,190,280][t]}));
});
function catalogFor(slot){return slot==='armor'?ARMOR_CATALOG:slot==='accessory'?ACC_CATALOG:ITEM_CATALOG}
function groupOfItem(it){const g=CLS_GROUPS.findIndex(cs=>it.forCls&&cs.some(c=>it.forCls.includes(c)));return g<0?0:g}
// 舊存檔裝備分類遷移：依圖示分部位、依名字前綴認套裝，數值不動
function classifyItem(it){
 if(!it||typeof it!=='object')return it;
 if(!SLOT_KEYS.includes(it.slot))
  it.slot=it.icon==='item_armor'?'armor':it.icon==='item_pendant'?'accessory':'weapon';
 if(it.setId===undefined){
  const hit=Object.entries(SETS).find(([,v])=>it.name&&it.name.startsWith(v.prefix));
  it.setId=hit?hit[0]:null;
 }
 if(it.plus==null)it.plus=0;
 return it;
}
function ensureGear(hero){
 if(!hero)return hero;
 if(!hero.gear)hero.gear={weapon:hero.equipment||null,armor:null,accessory:null};
 for(const k of SLOT_KEYS)if(hero.gear[k]===undefined)hero.gear[k]=null;
 if('equipment' in hero)delete hero.equipment;
 if(hero.def==null)hero.def=0;
 if(!hero.setBonus)hero.setBonus={};
 SLOT_KEYS.forEach(k=>classifyItem(hero.gear[k]));
 return hero;
}
function gearItems(hero){ensureGear(hero);return SLOT_KEYS.map(k=>hero.gear[k]).filter(Boolean)}
function normalizeWorn(v){ // 舊存檔 wornGear 是一件裝備；新版是三格物件
 if(!v)return null;
 if(v.uid!=null||v.name)return {weapon:classifyItem(v),armor:null,accessory:null};
 const g={weapon:null,armor:null,accessory:null};
 for(const k of SLOT_KEYS)g[k]=classifyItem(v[k]||null);
 return g;
}
function setCountsOfGear(gear){
 const counts={};
 for(const k of SLOT_KEYS){const it=gear&&gear[k];if(it&&it.setId)counts[it.setId]=(counts[it.setId]||0)+1}
 return counts;
}
function bonusForGear(gear){ // 湊 2 件給 b2、湊 3 件再加 b3（累計，畫面明示）
 const out={},counts=setCountsOfGear(gear);
 for(const [id,n] of Object.entries(counts)){
  const set=SETS[id];if(!set)continue;
  if(n>=2)for(const [k,v] of Object.entries(set.b2))out[k]=(out[k]||0)+v;
  if(n>=3)for(const [k,v] of Object.entries(set.b3))out[k]=(out[k]||0)+v;
 }
 return out;
}
function applyStatDelta(hero,k,delta){
 if(!delta)return;
 if(k==='maxHp'){hero.maxHp+=delta;hero.hp=delta>0?hero.hp+delta:Math.min(hero.hp,hero.maxHp)}
 else if(k==='maxMp'){hero.maxMp+=delta;hero.mp=delta>0?hero.mp+delta:Math.min(hero.mp,hero.maxMp)}
 else hero[k]=(hero[k]||0)+delta;
}
function refreshSetBonus(hero){ // 換裝後重算套裝加成，只補差額，不重複疊
 ensureGear(hero);
 const old=hero.setBonus||{},neu=bonusForGear(hero.gear);
 for(const k of new Set([...Object.keys(old),...Object.keys(neu)]))
  applyStatDelta(hero,k,(neu[k]||0)-(old[k]||0));
 hero.setBonus=neu;return neu;
}
function setBadgeText(hero){
 const counts=setCountsOfGear(hero.gear);
 const hit=Object.entries(counts).filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1])[0];
 return hit?`${SETS[hit[0]].name}×${hit[1]}`:'';
}
function statObjText(obj){
 return Object.entries(obj||{}).filter(([,v])=>v)
  .map(([k,v])=>`${{atk:'攻擊',maxHp:'HP',maxMp:'MP',def:'防禦',spd:'速度'}[k]||k} +${v}`).join('　');
}
function setLineText(it){ // 部位＋套裝一行，圖示為主
 return `${SLOT_META[it.slot].label}`+
  (it.setId&&SETS[it.setId]?`・${SETS[it.setId].name}`:'');
}
const MATERIALS={
 slime:{name:'史萊姆膠',icon:'mat_gel'},bat:{name:'蝙蝠翼',icon:'mat_wing'},
 mushroom:{name:'菇傘',icon:'mat_mushcap'},skeleton:{name:'骷髏骨粉',icon:'mat_bone'},
 chili:{name:'辣椒籽',icon:'mat_seed'},crab:{name:'蟹殼',icon:'mat_shell'},
 golem:{name:'石像碎片',icon:'mat_stone'},bear:{name:'蜂蜜蠟',icon:'mat_wax'},
 fox:{name:'冰晶片',icon:'mat_ice'},
 rabbit:{name:'櫻花瓣',icon:'mat_petal'},pearl:{name:'珍珠粉',icon:'mat_pearl'},
 cloud:{name:'雲朵羊毛',icon:'mat_cloud'},dragon:{name:'龍鱗片',icon:'mat_scale'},
 panda:{name:'竹葉片',icon:'mat_bamboo'},grape:{name:'葡萄藤蔓',icon:'mat_vine'},
 tanuki:{name:'抹茶茶芽',icon:'mat_teabud'},mouse:{name:'起司蠟封',icon:'mat_waxseal'},
};
const DECOMPOSE_MAT={item_sword:'golem',item_starsword:'golem',item_staff:'fox',item_bow:'bat',item_bell:'bear',item_armor:'golem',item_pendant:'fox',item_deep_sword:'dragon',item_deep_staff:'pearl',item_deep_bow:'cloud',item_deep_bell:'rabbit',item_deep_armor:'pearl',item_deep_pendant:'cloud',item_moon_sword:'panda',item_moon_staff:'grape',item_moon_bow:'panda',item_moon_bell:'mouse',item_moon_armor:'tanuki',item_moon_pendant:'grape'};
let itemUid=1;
function rollSetId(tier){ // 稀有以上開始有套裝件，綠色套裝階必出、金色多為星塵
 if(tier<2)return null;
 if(tier===2&&Math.random()>=.75)return null;
 const deepFloor=typeof S!=='undefined'&&S&&S.inDungeon&&S.depth>=9; // 深廚套裝只在 B9 以後深層掉
 const moonFloor=typeof S!=='undefined'&&S&&S.inDungeon&&S.depth>=13; // 月廚套裝只在 B13 以後深層掉
 const weights=moonFloor?(tier>=4?{moon:50,deep:20,star:20,spring:5,ember:5}:{moon:45,deep:20,spring:12,ember:12,frost:6,star:5})
  :deepFloor?(tier>=4?{deep:45,star:35,spring:7,ember:7,frost:6}:{deep:40,spring:18,ember:18,frost:14,star:10})
  :(tier>=4?{spring:10,ember:10,frost:10,star:70}:{spring:30,ember:30,frost:25,star:15});
 let r=Math.random()*100;
 for(const [id,w] of Object.entries(weights)){if(r<w)return id;r-=w}
 return 'spring';
}
function makeItem(tier,idx,slot){
 if(!slot){const r=Math.random();slot=r<.4?'weapon':r<.7?'armor':'accessory'} // 寶箱分部位掉落
 const pool=catalogFor(slot)[tier];
 let g=idx;
 if(g==null){ // v1.2.3 掉落 70% 偏向目前隊伍職業群，30% 隨機
  const groups=[...new Set((typeof S!=='undefined'&&S&&S.party?S.party:[]).map(h=>classDefOf(h).equipGroup))];
  g=groups.length&&Math.random()<.7?groups[rnd(0,groups.length-1)]:rnd(0,pool.length-1);
 }
 const it={...structuredClone(pool[g]),uid:itemUid++,tier,rarity:TIER_META[tier].rarity,
  color:TIER_META[tier].color,plus:0,slot,setId:rollSetId(tier)};
 recordGearSeen(it);
 if(it.setId){const set=SETS[it.setId];
  it.name=set.prefix+SLOT_NOUNS[slot][g];
  if(it.setId==='deep'){it.icon=slot==='armor'?'item_deep_armor':slot==='accessory'?'item_deep_pendant':
    ['item_deep_sword','item_deep_staff','item_deep_bow','item_deep_bell'][g];
   it.stats.atk=(it.stats.atk||0)+2;it.stats.maxHp=(it.stats.maxHp||0)+8;it.gold+=80}
  if(it.setId==='moon'){it.icon=slot==='armor'?'item_moon_armor':slot==='accessory'?'item_moon_pendant':
    ['item_moon_sword','item_moon_staff','item_moon_bow','item_moon_bell'][g];
   it.stats.atk=(it.stats.atk||0)+3;it.stats.maxHp=(it.stats.maxHp||0)+10;it.gold+=120}
  it.desc=`${set.name}・${SLOT_META[slot].label}：同套裝湊 2 件、3 件有效果（背包詳情看）。`;
  if(!(slot==='weapon'&&g===0&&it.setId==='star'))delete it.starSword;
 }
 return it;
}
function itemDisplayName(it){return it.name+(it.plus>0?' +'+it.plus:'')}
function effStats(it){ // 強化每級：攻擊+2、HP+6、MP+3、防禦+1、速度每2級+1（只加裝備有的數值）
 const out={};
 for(const [k,v] of Object.entries(it.stats))
  out[k]=v+(k==='atk'?it.plus*2:k==='maxHp'?it.plus*6:k==='maxMp'?it.plus*3:k==='def'?it.plus:Math.floor(it.plus/2));
 return out;
}
function statText(it){return statObjText(effStats(it))}
function sellValue(it){return Math.max(1,Math.round(it.gold*(1+it.plus*0.5)/2))} // v1.2.3 賣裝半價
function bagUsed(){return S.backpack.length+Object.values(S.materials).filter(n=>n>0).length}
function bagFull(){return bagUsed()>=BAG_CAP}
function totalMaterials(){return Object.values(S.materials).reduce((a,n)=>a+n,0)}
function addItemToBag(it){ // 回傳 true=進背包，false=背包滿進戰利品袋（不消失）
 if(!bagFull()){S.backpack.push(it);return true}
 S.pendingLoot.push({kind:'item',item:it});return false;
}
function addMaterial(key,count,preExisting){
 count=count||1;
 if(S.inDungeon&&S.runLoot&&!preExisting)S.runLoot.matGained[key]=(S.runLoot.matGained[key]||0)+count;
 if(S.materials[key]>0||!bagFull()){S.materials[key]=(S.materials[key]||0)+count;return true}
 S.pendingLoot.push({kind:'mat',key,count});return false;
}
function collectPending(){ // 整理出空間後自動收戰利品袋，回傳收到的名稱
 const got=[];
 for(let i=S.pendingLoot.length-1;i>=0;i--){
  const p=S.pendingLoot[i];
  if(p.kind==='mat'&&(S.materials[p.key]>0||!bagFull())){
   S.materials[p.key]=(S.materials[p.key]||0)+p.count;
   got.push(`${MATERIALS[p.key].name} ×${p.count}`);S.pendingLoot.splice(i,1);
  }else if(p.kind==='item'&&!bagFull()){
   S.backpack.push(p.item);got.push(itemDisplayName(p.item));S.pendingLoot.splice(i,1);
  }
 }
 return got;
}
function pendingNote(){
 if(!S.pendingLoot.length)return '';
 const names=S.pendingLoot.map(p=>p.kind==='item'?itemDisplayName(p.item)
  :`${MATERIALS[p.key].name} ×${p.count}`).join('、');
 return `\n 背包滿！${names} 暫放戰利品袋，騰出空間自動收進，不會消失。`;
}
function applyItemStats(hero,it,sign){
 ensureGear(hero);classifyItem(it);
 for(const [k,v] of Object.entries(effStats(it)))applyStatDelta(hero,k,sign*v);
 hero.starSword=!!(hero.gear.weapon&&hero.gear.weapon.starSword);
}
function canEquip(it,hero){return !!(it&&hero&&it.forCls&&(it.forCls.includes(hero.cls)||classDefOf(hero).equipGroup===groupOfItem(it)))}
function equipToHero(it,hero){ // it 不在背包裡（寶箱或已從背包取出）；同部位舊裝備回背包
 ensureGear(hero);classifyItem(it);
 if(!canEquip(it,hero))return null; // v1.1.3 職業限制：不符職業不能裝
 const old=hero.gear[it.slot]||null;
 if(old)applyItemStats(hero,old,-1);
 hero.gear[it.slot]=it;applyItemStats(hero,it,1);refreshSetBonus(hero);syncWorn(hero);
 if(old)addItemToBag(old);
 renderParty();checkAchievements();return old;
}
function unequipHero(hero,slot){
 ensureGear(hero);
 const old=slot?hero.gear[slot]:gearItems(hero)[0];
 if(!old)return null;
 hero.gear[old.slot]=null;applyItemStats(hero,old,-1);refreshSetBonus(hero);syncWorn(hero);
 addItemToBag(old);renderParty();return old;
}
// ===== 背包畫面（覆蓋層，關閉後回到原本場景，不打斷流程）=====
let BAG={tab:'equip',detailUid:null,target:0,msg:'',warn:false,returnToChest:false,filter:'all',foodFilter:'all'};
function inBattle(){return S.scene==='battle'}
function openBackpack(tab){
 BAG.tab=tab||'equip';BAG.detailUid=null;BAG.msg='';BAG.warn=false;
 renderBackpack();
}
function clearPanelOverlay(){const ov=$('panelOverlay');if(ov)ov.remove()}
function closePanel(){
 clearPanelOverlay();
 if(BAG.returnToChest){BAG.returnToChest=false;
  if(S.scene==='chest'&&S.item&&S.chestCallback){openChest(S.chestCallback,S.item);return}}
 if(currentView&&currentView.name==='panel')checkpoint(currentView.under);
}
function panelShell(title){
 let ov=$('panelOverlay');
 if(!ov){ov=el('div','panelOverlay');ov.id='panelOverlay';$('app').append(ov)}
 ov.replaceChildren();
 const panel=el('div','panel');ov.append(panel);
 const head=el('div','panelHead');
 head.append(el('div','panelTitle',title));
 const close=el('button','secondary','✕ 關閉');close.onclick=closePanel;
 head.append(close);panel.append(head);
 return panel;
}
function bagHeader(panel){
 panel.append(el('div','bagCap',
  `背包 ${bagUsed()}/${BAG_CAP} 格・裝備 ${S.backpack.length}・素材 ${totalMaterials()}・食材 ${S.ingredients.length}（不佔格）`));
 const bar=el('div','capBar');const fill=el('i');
 fill.style.width=Math.min(100,bagUsed()/BAG_CAP*100)+'%';bar.append(fill);panel.append(bar);
 if(inBattle())panel.append(el('div','bagMsg warn',' 戰鬥中只能查看背包，不能換裝、出售、分解或合成。打完再整理吧！'));
 if(S.pendingLoot.length)panel.append(el('div','bagMsg warn',pendingNote().trim()));
 if(BAG.msg)panel.append(el('div','bagMsg'+(BAG.warn?' warn':''),BAG.msg));
}
function itemCard(it,sub,onclick,opts){
 opts=opts||{};
 const card=el('button','bagCard'+(opts.selected?' selected':'')+(opts.dim?' dim':''));
 card.style.borderColor=it.color;
 const icon=img(it.icon,'tierTint'+(it.tier||0));
 if(it.starSword)icon.style.filter='drop-shadow(0 0 8px #ffb020) saturate(1.5)';
 const nm=el('div','bName',itemDisplayName(it));nm.style.color=it.color;
 classifyItem(it);card.append(icon,nm,el('div','bSub',sub||`${setLineText(it)}・${it.rarity}\n${statText(it)}\n限${it.forCls.join('、')}`));
 if(opts.disabled)card.disabled=true;
 if(onclick)card.onclick=onclick;
 return card;
}
function findItem(uid){ // 背包或身上三格裝備
 const inBag=S.backpack.find(x=>x.uid===uid);
 if(inBag)return {item:classifyItem(inBag),hero:null,slot:inBag.slot};
 for(const h of S.party){ensureGear(h);
  for(const k of SLOT_KEYS)if(h.gear[k]&&h.gear[k].uid===uid)return {item:h.gear[k],hero:h,slot:k}}
 return {item:null,hero:null,slot:null};
}
function renderBackpack(){
 const panel=panelShell(' 背包');
 bagHeader(panel);
 if(BAG.detailUid!=null){renderItemDetail(panel);checkpoint(panelView('backpack'));return}
 const tabs=el('div','tabs');
 [['equip',`裝備（${S.backpack.length}）`],['mat',`素材（${totalMaterials()}）`],
  ['food',`食材（${S.ingredients.length}）`]].forEach(([key,label])=>{
  const b=el('button',BAG.tab===key?'':'off',label);
  b.onclick=()=>{BAG.tab=key;BAG.msg='';renderBackpack()};tabs.append(b);
 });
 panel.append(tabs);
 const grid=el('div','bagGrid');panel.append(grid);
 if(BAG.tab==='equip'){
  panel.insertBefore(el('div','bagSection','夥伴三格裝備 武器 防具 飾品（點裝備看詳情）'),grid);
  const gearWrap=el('div');panel.insertBefore(gearWrap,grid);
  S.party.forEach((h,hi)=>{ensureGear(h);
   const row=el('div','gearRow');
   const who=el('div','gWho');who.append(img(h.sprite,'',h.hue),el('div','gName',h.name));
   if(setBadgeText(h))who.append(el('span','setBadge',setBadgeText(h)+' 生效中'));
   const slots=el('div','gearSlots');
   SLOT_KEYS.forEach(k=>{const it=h.gear[k];
    const b=el('button','gearSlot'+(it?' filled':''));
    if(it)b.style.borderColor=it.color;
    if(it)b.append(img(it.icon));
    b.append(el('div','gsLabel',SLOT_META[k].label),
     el('div','gsName',it?itemDisplayName(it):'空'));
    b.onclick=()=>{
     if(it){BAG.detailUid=it.uid;BAG.target=hi;BAG.msg=''}
     else{BAG.msg=`${h.name} 的${SLOT_META[k].label}格是空的。寶箱會分部位掉落，背包裡的${SLOT_META[k].label}點下去就能換上。`;BAG.warn=false}
     renderBackpack()};
    slots.append(b)});
   row.append(who,slots);gearWrap.append(row)});
  const absentWorn=Object.entries(S.wornGear).filter(([id])=>!S.party.some(h=>h.id===id));
  const absentItems=absentWorn.flatMap(([id,v])=>{
   const g=normalizeWorn(v);return SLOT_KEYS.map(k=>g[k]).filter(Boolean).map(it=>({id,it}))});
  if(absentItems.length){
   panel.insertBefore(el('div','bagSection','不在隊伍的夥伴身上裝備（跟著人走）'),grid);
   const ag=el('div','bagGrid');panel.insertBefore(ag,grid);
   absentItems.forEach(({id,it})=>ag.append(itemCard(it,
    `${wornOwnerName(id)}・${setLineText(it)}\n${statText(it)}`,
    ()=>{BAG.msg=`「${itemDisplayName(it)}」穿在${wornOwnerName(id)}身上，裝備跟著人走：下次招募${wornOwnerName(id)}進隊還穿著，不會空空的。要換裝或卸下，先招募進隊再處理。`;BAG.warn=false;renderBackpack()})));
  }
  const allEq=[...S.backpack].map(classifyItem)
   .sort((a,b)=>SLOT_KEYS.indexOf(a.slot)-SLOT_KEYS.indexOf(b.slot)||b.tier-a.tier||b.plus-a.plus);
  const eqFilters=[['all','全部'],['weapon','武器'],['armor','防具'],['accessory','飾品'],
   ['set','套裝'],['usable','隊伍可裝']];
  const matchEq=it=>BAG.filter==='all'||it.slot===BAG.filter||
   (BAG.filter==='set'&&!!it.setId)||
   (BAG.filter==='usable'&&S.party.some(h=>canEquip(it,h)));
  const shownEq=allEq.filter(matchEq);
  panel.insertBefore(el('div','bagSection',`背包裝備 ${shownEq.length}/${allEq.length} 件（點看詳情）`),grid);
  const frow=el('div','filterRow');
  eqFilters.forEach(([key,label])=>{
   const n=key==='all'?allEq.length:allEq.filter(it=>key==='set'?!!it.setId:
    key==='usable'?S.party.some(h=>canEquip(it,h)):it.slot===key).length;
   const b=el('button',BAG.filter===key?'':'off',`${label} ${n}`);
   b.onclick=()=>{BAG.filter=key;renderBackpack()};frow.append(b)});
  panel.insertBefore(frow,grid);
  if(!allEq.length)
   grid.append(el('div','bagEmpty','背包裡還沒有裝備。\n去地下城開寶箱，裝備先進背包，再慢慢比較換裝！'));
  else if(!shownEq.length)
   grid.append(el('div','bagEmpty','這個篩選下沒有裝備，換一個看看。'));
  shownEq.forEach(it=>
   grid.append(itemCard(it,null,()=>{
    BAG.detailUid=it.uid;
    const t=S.party.findIndex(h=>canEquip(it,h));
    BAG.target=t>=0?t:0;BAG.msg='';renderBackpack();
   })));
 }else if(BAG.tab==='mat'){
  const keys=Object.keys(MATERIALS).filter(k=>S.materials[k]>0);
  if(!keys.length)
   grid.append(el('div','bagEmpty','還沒有素材。\n打倒魔物會掉素材：史萊姆膠、蝙蝠翼、菇傘……拿去合成台強化裝備！'));
  keys.forEach(k=>{
   const card=el('button','bagCard');card.style.borderColor='#c9a24b';
   card.append(img(MATERIALS[k].icon),el('div','bName',MATERIALS[k].name),
    el('div','bSub',`× ${S.materials[k]}\n合成／強化用`));
   card.onclick=()=>{BAG.msg=`${MATERIALS[k].name} ×${S.materials[k]}：在餐廳後院合成台或營火，消耗素材強化裝備（失敗裝備消失，要小心！）。`;BAG.warn=false;renderBackpack()};
   grid.append(card);
  });
 }else{
  if(!S.ingredients.length)
   grid.append(el('div','bagEmpty','還沒有食材。\n打倒魔物、採集點都能拿到食材，帶回食堂做菜賣錢！'));
  const groups=new Map();
  S.ingredients.forEach(i=>{const k=`${i.rarity}|${i.name}`;
   if(!groups.has(k))groups.set(k,{...i,count:0});groups.get(k).count++});
  const frow=el('div','filterRow');
  ['all','普通','魔法','稀有','珍稀','傳奇'].forEach(key=>{
   const n=key==='all'?S.ingredients.length:S.ingredients.filter(i=>i.rarity===key).length;
   const b=el('button',BAG.foodFilter===key?'':'off',`${key==='all'?'全部':key} ${n}`);
   b.onclick=()=>{BAG.foodFilter=key;renderBackpack()};frow.append(b)});
  panel.insertBefore(frow,grid);
  [...groups.values()].filter(g=>BAG.foodFilter==='all'||g.rarity===BAG.foodFilter).forEach(g=>{
   const card=el('button','bagCard');card.style.borderColor=g.color;
   const nm=el('div','bName',g.name);nm.style.color=g.color;
   card.append(img(g.icon),nm,el('div','bSub',`【${g.rarity}】× ${g.count}${g.preserved?'・醃漬保存中':g.premium?'・高級保留':''}\n營火／餐廳用`));
   card.onclick=()=>{BAG.msg=`【${g.rarity}】${g.name} ×${g.count}：食材不佔背包格。一般食材隔天會壞掉，打烊時可以醃漬保存（最多 6 份）或賣掉換金幣；高級/醃漬食材會保留。`;BAG.warn=false;renderBackpack()};
   grid.append(card);
  });
 }
 const btns=el('div','panelBtns');
 const dex=el('button','secondary wide',' 圖鑑・成就稱號');
 dex.onclick=()=>openCollection();
 btns.append(dex);
 const hint=el('button','secondary wide',S.inDungeon?'合成台在餐廳後院與營火（失敗裝備消失！）':'前往後院合成台（失敗裝備消失！）');
 hint.onclick=()=>{if(!S.inDungeon){openSynthesis('yard');return}BAG.msg='合成台位置：地圖進地下城食堂 → 後院合成台；地下城營火節點也能簡單合成。\n三件同稀有度合成高一階，或用素材強化 +1～+5，失敗裝備消失！';BAG.warn=false;renderBackpack()};
 btns.append(hint);panel.append(btns);
 checkpoint(panelView('backpack'));
}
function renderItemDetail(panel){
 const {item:it,hero:owner}=findItem(BAG.detailUid);
 if(!it){BAG.detailUid=null;renderBackpack();return}
 const back=el('button','secondary','↩ 回背包列表');
 back.onclick=()=>{BAG.detailUid=null;BAG.msg='';renderBackpack()};
 panel.append(back);
 const card=el('div','detailCard');card.style.borderColor=it.color;
 card.style.boxShadow=`0 0 18px ${it.color}88`;
 const icon=img(it.icon);
 if(it.starSword)icon.style.filter='drop-shadow(0 0 10px #ffb020) saturate(1.5)';
 const rar=el('div','rarity',`◆ ${it.rarity} ◆`);rar.style.color=it.color;
 const nm=el('div','itemName',itemDisplayName(it));nm.style.color=it.color;
 const tags=el('div');
 tags.append(el('span','slotTag',`${SLOT_META[it.slot].icon} ${SLOT_META[it.slot].label}格`));
 if(it.setId&&SETS[it.setId]){const st=el('span','slotTag',SETS[it.setId].name);
  st.style.borderColor=SETS[it.setId].color;st.style.color=SETS[it.setId].color;tags.append(st)}
 card.append(icon,rar,nm,tags,el('div','itemStats',statText(it)),
  el('div','',it.desc),
  el('div','bSub',`限職業：${it.forCls.join('、')}（其他職業不能裝）・賣價 ${sellValue(it)} G${owner?`・${owner.name} 裝備中`:''}`));
 panel.append(card);
 // 比較對象：選夥伴，看跟他身上裝備的差異
 panel.append(el('div','bagSection','跟誰身上的裝備比較？'));
 const chips=el('div','heroChips');
 S.party.forEach((h,i)=>{ensureGear(h);
  const b=el('button',BAG.target===i?'':'off',
   `${h.name}${canEquip(it,h)?' ★可裝':' 職業不符'}\n${SLOT_META[it.slot].icon}${h.gear[it.slot]?itemDisplayName(h.gear[it.slot]):'空'}`);
  b.onclick=()=>{BAG.target=i;renderBackpack()};chips.append(b);
 });
 panel.append(chips);
 const target=S.party[BAG.target]||S.party[0];ensureGear(target);
 const wornByTarget=owner===target;
 const nextGear={...target.gear,[it.slot]:it};
 const sumGear=gear=>{const o={...bonusForGear(gear)};
  for(const k of SLOT_KEYS)if(gear[k])for(const [kk,v] of Object.entries(effStats(gear[k])))o[kk]=(o[kk]||0)+v;
  return o};
 const cur=sumGear(target.gear),next=sumGear(nextGear);
 const diff=el('div','diffTable');
 diff.append(el('div','',wornByTarget?`${target.name} 正穿著這件（${SLOT_META[it.slot].label}格）`
  :`換上後 ${target.name} 的變化（${SLOT_META[it.slot].label}格現在：${target.gear[it.slot]?itemDisplayName(target.gear[it.slot]):'空'}，含套裝效果）`));
 const heroNow={atk:target.atk,def:target.def||0,maxHp:target.maxHp,maxMp:target.maxMp,spd:target.spd};
 [['atk','攻擊'],['def','防禦'],['maxHp','HP上限'],['maxMp','MP上限'],['spd','速度']].forEach(([k,label])=>{
  const d=(next[k]||0)-(cur[k]||0);
  const line=el('div',d>0?'diffUp':d<0?'diffDown':'diffSame',
   `${label} ${heroNow[k]} → ${heroNow[k]+d}　${d>0?'▲ +'+d:d<0?'▼ '+d:'— 不變'}`);
  diff.append(line);
 });
 panel.append(diff);
 if(it.setId&&SETS[it.setId]){ // 套裝明示：目前件數、2/3 件效果、換上後是否生效
  const set=SETS[it.setId];
  const curN=setCountsOfGear(target.gear)[it.setId]||0;
  const nextN=setCountsOfGear(nextGear)[it.setId]||0;
  const box=el('div','setBox');box.style.borderColor=set.color;
  box.append(el('div','',`${set.name}（${target.name} 現在 ${curN}/3 件${wornByTarget?'':`，換上後 ${nextN}/3 件`}）`));
  const l2=el('div',nextN>=2?'':'off',`${nextN>=2?'✓':'○'} 湊 2 件：${statObjText(set.b2)}${nextN>=2?'（生效中）':''}`);
  const l3=el('div',nextN>=3?'':'off',`${nextN>=3?'✓':'○'} 湊 3 件：再加 ${statObjText(set.b3)}${nextN>=3?'（生效中）':''}`);
  box.append(l2,l3);panel.append(box);
 }
 const btns=el('div','panelBtns');
 const locked=inBattle();
 if(!owner){
  const clsOK=canEquip(it,target);
  const eq=el('button','wide',locked?' 戰鬥中不能換裝':!clsOK?`${target.name}（${target.cls}）不能裝，限 ${it.forCls.join('、')}`:`${SLOT_META[it.slot].icon} 裝備給 ${target.name}${target.gear[it.slot]?`（${itemDisplayName(target.gear[it.slot])} 回背包）`:''}`);
  eq.disabled=locked||!clsOK;
  eq.onclick=()=>{
   S.backpack=S.backpack.filter(x=>x.uid!==it.uid);
   const old=equipToHero(it,target);
   BAG.detailUid=null;
   BAG.msg=`${target.name} 換上「${itemDisplayName(it)}」了！${old?`舊裝備「${itemDisplayName(old)}」回到背包。`:''}${setBadgeText(target)?`${setBadgeText(target)} 效果生效中！`:''}`;
   BAG.warn=false;renderBackpack();
  };
  btns.append(eq);
  const sell=el('button','secondary',`賣掉（+${sellValue(it)} G）`);
  sell.disabled=locked;
  sell.onclick=()=>{
   S.backpack=S.backpack.filter(x=>x.uid!==it.uid);
   S.gold+=sellValue(it);if(isRunItem(it))addRunGold(sellValue(it));BAG.detailUid=null;
   const got=collectPending();renderParty();
   BAG.msg=`賣掉「${itemDisplayName(it)}」，獲得 ${sellValue(it)} G。${got.length?`戰利品袋的 ${got.join('、')} 已收進背包。`:''}`;
   BAG.warn=false;renderBackpack();
  };
  const dec=el('button','secondary',' 分解成素材');
  dec.disabled=locked;
  dec.onclick=()=>{
   const key=DECOMPOSE_MAT[it.icon]||'slime',count=it.tier+2+it.plus;
   S.backpack=S.backpack.filter(x=>x.uid!==it.uid);
   addMaterial(key,count,!isRunItem(it));BAG.detailUid=null;
   const got=collectPending();renderParty();
   BAG.msg=`分解「${itemDisplayName(it)}」，得到 ${MATERIALS[key].name} ×${count}。${got.length?`戰利品袋的 ${got.join('、')} 已收進背包。`:''}`;
   BAG.warn=false;renderBackpack();
  };
  btns.append(sell,dec);
 }else{
  const un=el('button','wide',locked?' 戰鬥中不能換裝':
   bagFull()?' 背包滿了，先整理才能卸下':`卸下${SLOT_META[it.slot].label}放回背包（${owner.name}）`);
  un.disabled=locked||bagFull();
  un.onclick=()=>{
   unequipHero(owner,it.slot);BAG.detailUid=null;
   BAG.msg=`「${itemDisplayName(it)}」從 ${owner.name} 身上卸下，放回背包。`;
   BAG.warn=false;renderBackpack();
  };
  btns.append(un);
 }
 panel.append(btns);
}

