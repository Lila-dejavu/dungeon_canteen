/* ===== src/collection.js ===== */
// ===== v1.0.0 階段4 收集：怪物圖鑑 / 料理圖鑑 / 完成度獎勵 / 成就稱號 =====
// 圖示為主、少字：圖鑑卡只放圖＋名字＋次數，成就一行圖示＋進度＋獎勵。
function ensureCollection(){
 if(!S)return null;
 if(!S.collection)S.collection={};
 const c=S.collection;
 c.monsters=c.monsters||{};c.dishes=c.dishes||{};c.achievements=c.achievements||{};c.gearSeen=c.gearSeen||{};
 c.claimed=c.claimed||{};c.title=c.title||'';
 for(const k of ['chests','synthOk','synthFail','enhOk','served','specialServed','battlesWon','bossWon','deepest'])
  if(c[k]==null)c[k]=0;
 return c;
}
const MON_DEX=['slime','bat','mushroom','skeleton','chili','crab','golem','bear','fox','rabbit','pearl','cloud','dragon','panda','grape','tanuki','mouse'];
const MON_HINT={slime:'B1',bat:'B1',mushroom:'B2',skeleton:'B3 守護者',chili:'B4',crab:'B5',
 golem:'B6 守護者',bear:'B7',fox:'B7',rabbit:'B9',pearl:'B10',cloud:'B11',dragon:'B12',
 panda:'B13',grape:'B14',tanuki:'B15',mouse:'B16'};
const DISH_DEX=[...RECIPES.map(r=>r.name),'村莊蔬菜湯','豐收祭菇莓派','雪祭蜂蜜冰晶聖代'];
function monSeen(){const c=ensureCollection();return MON_DEX.filter(k=>c.monsters[k]>0).length}
function dishSeen(){const c=ensureCollection();return DISH_DEX.filter(n=>c.dishes[n]>0).length}
function recordGearSeen(it){const c=S&&ensureCollection();
 if(c&&it&&it.name)c.gearSeen[it.name]=(c.gearSeen[it.name]||0)+1}
function gearDexEntries(){
 const out=[];
 for(const slot of SLOT_KEYS)for(let tier=0;tier<5;tier++)
  catalogFor(slot)[tier].forEach(base=>out.push({...base,slot,tier,
   rarity:TIER_META[tier].rarity,color:TIER_META[tier].color}));
 return out;
}
function gearSeenCount(){const c=ensureCollection();
 return gearDexEntries().filter(e=>c.gearSeen[e.name]>0).length}
function recordDish(name,quiet){
 const c=ensureCollection();if(!c||!DISH_DEX.includes(name))return;
 c.dishes[name]=(c.dishes[name]||0)+1;checkAchievements(quiet);
}
function maxSetCount(){
 let best=0;
 const gears=[...(S.party||[]).map(h=>{ensureGear(h);return h.gear}),
  ...Object.values(S.wornGear||{}).map(normalizeWorn).filter(Boolean)];
 for(const g of gears)for(const n of Object.values(setCountsOfGear(g)))best=Math.max(best,n);
 return best;
}
function anyPlus5(){
 const items=[...(S.backpack||[]),
  ...(S.party||[]).flatMap(h=>gearItems(h)),
  ...Object.values(S.wornGear||{}).flatMap(v=>{const g=normalizeWorn(v);
   return g?SLOT_KEYS.map(k=>g[k]).filter(Boolean):[]})];
 return items.some(it=>it&&it.plus>=5)?1:0;
}
const ACHIEVEMENTS=[
 {id:'chest1',icon:'★',name:'開箱新手',title:'寶箱朋友',goal:1,reward:50,get:c=>c.chests,unit:'箱'},
 {id:'chest10',icon:'★',name:'寶箱獵人',title:'寶箱獵人',goal:10,reward:150,get:c=>c.chests,unit:'箱'},
 {id:'chest30',icon:'★',name:'寶箱收藏家',title:'寶箱收藏家',goal:30,reward:400,get:c=>c.chests,unit:'箱'},
 {id:'win10',icon:'★',name:'初露鋒芒',title:'地下城新星',goal:10,reward:100,get:c=>c.battlesWon,unit:'勝'},
 {id:'win50',icon:'★',name:'百戰磨練',title:'百戰廚師',goal:50,reward:350,get:c=>c.battlesWon,unit:'勝'},
 {id:'boss5',icon:'★',name:'守護者剋星',title:'守護者剋星',goal:5,reward:300,get:c=>c.bossWon,unit:'隻'},
 {id:'deep5',icon:'★',name:'深入 B5',title:'深層探險家',goal:5,reward:150,get:c=>Math.max(c.deepest,S.maxDepth||0),unit:'層'},
 {id:'deep8',icon:'★',name:'深入 B8',title:'深淵食堂長',goal:8,reward:400,get:c=>Math.max(c.deepest,S.maxDepth||0),unit:'層'},
 {id:'deep9',icon:'★',name:'深入 B9 櫻花溫泉洞',title:'櫻花溫泉客',goal:9,reward:500,get:c=>Math.max(c.deepest,S.maxDepth||0),unit:'層'},
 {id:'deep12',icon:'★',name:'深入 B12 龍焰寶庫',title:'龍焰主廚',goal:12,reward:800,get:c=>Math.max(c.deepest,S.maxDepth||0),unit:'層'},
 {id:'deep16',icon:'★',name:'深入 B16 熔岩起司洞',title:'月廚大師',goal:16,reward:1200,get:c=>Math.max(c.deepest,S.maxDepth||0),unit:'層'},
 {id:'mon5',icon:'★',name:'怪物圖鑑 5 種',title:'魔物觀察家',goal:5,reward:150,get:()=>monSeen(),unit:'種'},
 {id:'mon9',icon:'★',name:'怪物圖鑑 9 種',title:'魔物博士',goal:9,reward:600,get:()=>monSeen(),unit:'種'},
 {id:'mon13',icon:'★',name:'怪物圖鑑全收集 17 種',title:'深層魔物博士',goal:17,reward:1000,get:()=>monSeen(),unit:'種'},
 {id:'dish5',icon:'★',name:'料理圖鑑 5 道',title:'小廚師',goal:5,reward:150,get:()=>dishSeen(),unit:'道'},
 {id:'dish11',icon:'★',name:'料理圖鑑 11 道',title:'地下城主廚',goal:11,reward:600,get:()=>dishSeen(),unit:'道'},
 {id:'dish15',icon:'★',name:'料理圖鑑全收集 27 道',title:'深層主廚',goal:27,reward:1000,get:()=>dishSeen(),unit:'道'},
 {id:'serve30',icon:'★',name:'接待 30 位客人',title:'人氣店長',goal:30,reward:150,get:c=>c.served,unit:'位'},
 {id:'serve100',icon:'★',name:'接待 100 位客人',title:'傳說店長',goal:100,reward:500,get:c=>c.served,unit:'位'},
 {id:'special10',icon:'★',name:'特製餐點 10 份',title:'特製大師',goal:10,reward:250,get:c=>c.specialServed,unit:'份'},
 {id:'rep45',icon:'★',name:'聲望 4.5',title:'五星食堂',goal:45,reward:400,get:()=>Math.floor((S.reputation||0)*10),unit:'',fmt:v=>(v/10).toFixed(1)},
 {id:'set2',icon:'★',name:'套裝湊 2 件',title:'套裝新手',goal:2,reward:150,get:()=>maxSetCount(),unit:'件'},
 {id:'set3',icon:'★',name:'套裝湊滿 3 件',title:'套裝收藏家',goal:3,reward:400,get:()=>maxSetCount(),unit:'件'},
 {id:'synth1',icon:'★',name:'合成／強化成功 1 次',title:'合成學徒',goal:1,reward:100,get:c=>(c.synthOk||0)+(c.enhOk||0),unit:'次'},
 {id:'plus5',icon:'★',name:'強化出 +5 裝備',title:'鍛造大師',goal:1,reward:400,get:()=>anyPlus5(),unit:'件'},
 {id:'day7',icon:'★',name:'經營到第 7 天',title:'老字號食堂',goal:7,reward:300,get:()=>S.day||1,unit:'天'},
];
function currentTitle(){
 const c=S&&ensureCollection();if(!c||!c.title)return '';
 const a=ACHIEVEMENTS.find(x=>x.id===c.title);
 return a&&c.achievements[a.id]?a.title:'';
}
function showAchToast(notes){
 if(!notes.length||!$('app'))return;
 const old=document.querySelector('.achToast');if(old)old.remove();
 const t=el('div','achToast',' 成就達成！\n'+notes.join('\n'));
 $('app').append(t);sfx('happy');setTimeout(()=>t.remove(),3600);
}
// 達成即發金幣獎勵＋解鎖稱號；圖鑑完成度 50%/100% 另有獎勵（各領一次）
function checkAchievements(quiet){
 if(!S||!S.party)return [];
 const c=ensureCollection(),notes=[];
 for(const a of ACHIEVEMENTS){
  if(c.achievements[a.id])continue;
  if(a.get(c)>=a.goal){c.achievements[a.id]=true;S.gold+=a.reward;
   notes.push(`${a.icon} ${a.name}（+${a.reward} G・稱號「${a.title}」）`)}
 }
 const milestones=[
  ['mon50',' 怪物圖鑑完成度 50%',monSeen()/MON_DEX.length>=.5,200],
  ['mon100',' 怪物圖鑑完成度 100%',monSeen()>=MON_DEX.length,1000],
  ['dish50',' 料理圖鑑完成度 50%',dishSeen()/DISH_DEX.length>=.5,200],
  ['dish100',' 料理圖鑑完成度 100%',dishSeen()>=DISH_DEX.length,1000],
 ];
 for(const [id,label,hit,reward] of milestones){
  if(hit&&!c.claimed[id]){c.claimed[id]=true;S.gold+=reward;notes.push(`${label}（+${reward} G）`)}
 }
 if(notes.length){renderParty();if(!quiet)showAchToast(notes)}
 return notes;
}
let COL={tab:'mon',msg:'',gearSlot:'all',gearTier:'all',gearOwn:'all'};
function openCollection(tab){if(tab)COL.tab=tab;COL.msg='';renderCollection()}
function renderCollection(){
 const c=ensureCollection();checkAchievements(true);
 const panel=panelShell(' 圖鑑・成就');
 const head=el('div','dexHead');
 const dh=(icon,label,seen,total)=>{const d=el('div','dh');
  d.append(el('div','',`${icon} ${label}`),
   el('small','',`${seen}/${total}・${Math.round(seen/total*100)}%`));return d};
 head.append(dh('','怪物',monSeen(),MON_DEX.length),
  dh('','料理',dishSeen(),DISH_DEX.length),
  dh('','成就',Object.keys(c.achievements).length,ACHIEVEMENTS.length));
 panel.append(head);
 const mile=el('div','bagMsg',
  `完成度獎勵：怪物 50% +200 G ${c.claimed.mon50?'✓已領':''}・100% +1000 G ${c.claimed.mon100?'✓已領':''}\n`+
  `料理 50% +200 G ${c.claimed.dish50?'✓已領':''}・100% +1000 G ${c.claimed.dish100?'✓已領':''}`+
  (currentTitle()?`\n 現在稱號：「${currentTitle()}」`:''));
 panel.append(mile);
 const tabs=el('div','tabs');tabs.style.gridTemplateColumns='repeat(5,1fr)';
 [['mon','怪物'],['dish','料理'],['party','夥伴'],['gear','裝備'],['ach','成就']].forEach(([key,label])=>{
  const b=el('button',COL.tab===key?'':'off',label);b.style.fontSize='13px';
  b.onclick=()=>{COL.tab=key;renderCollection()};tabs.append(b)});
 panel.append(tabs);
 if(COL.msg)panel.append(el('div','bagMsg',COL.msg));
 if(COL.tab==='mon'){
  const grid=el('div','bagGrid');panel.append(grid);
  MON_DEX.forEach(k=>{const base=MON_BASE[k],n=c.monsters[k]||0;
   const card=el('button','bagCard'+(n?'':' unseen'));
   card.style.borderColor=n?'#c9a24b':'#4b3a7d';
   card.append(img(base.sprite),
    el('div','bName',n?base.name:'？？？'),
    el('div','bSub',n?`打倒 ×${n}\n掉 ${base.drop.name}`:`${MON_HINT[k]} 出現`));
   card.onclick=()=>{COL.msg=n?`${base.name}：打倒 ${n} 隻，掉【食材】${base.drop.name}、素材 ${MATERIALS[base.mat].name}。`
    :`還沒遇見。去 ${MON_HINT[k]} 找找看。`;renderCollection()};
   grid.append(card)});
 }else if(COL.tab==='dish'){
  const grid=el('div','bagGrid');panel.append(grid);
  DISH_DEX.forEach(name=>{const n=c.dishes[name]||0;
   const r=RECIPES.find(x=>x.name===name);
   const card=el('button','bagCard dishDex'+(n?'':' unseen'));
   card.style.borderColor=n?'#c9a24b':'#4b3a7d';
   card.append(img(DISH_IMG[name]||'dish_stew','dishImg2'),
    el('div','bName',n?name:'？？？'),
    el('div','bSub',n?`做過 ×${n}${r?`\n${dishPriceText(r)} G 起`:''}`:'還沒做過'));
   card.onclick=()=>{COL.msg=n?`「${name}」做過 ${n} 次。${r?r.desc:''}`
    :'還沒做過這道料理。營火料理、全隊吃掉或開店上菜都算。';renderCollection()};
   grid.append(card)});
 }else if(COL.tab==='party'){ // v1.1.3 圖鑑：夥伴（好感/個性/身上裝備）＋裝備套裝收集
  panel.append(el('div','bagSection',`夥伴圖鑑（點卡看詳情）・${classFrameworkText()}`));
  const grid=el('div','bagGrid');panel.append(grid);
  [LEADER,...POOL].forEach(tpl=>{
   const inParty=S.party.find(h=>h.id===tpl.id);
   const worn=inParty?inParty.gear:normalizeWorn(S.wornGear[tpl.id]);
   const gear=worn?SLOT_KEYS.map(k=>worn[k]).filter(Boolean):[];
   const pts=tpl.id==='liya'?null:((S.affinity&&S.affinity[tpl.id])||0);
   const tr=S.traits&&S.traits[tpl.id]?TRAITS[S.traits[tpl.id]]:null;
   const card=el('button','bagCard');
   card.style.borderColor=inParty?'#ffd94d':'#7d68b8';
   card.append(img(tpl.sprite,'charImg',tpl.hue),
    el('div','bName',`${tpl.name}・${tpl.cls}`),
    el('div','bSub',`${inParty?'隊伍中':'不在隊伍'}${pts!=null?`\n好感 ${'♥'.repeat(heartsCount(pts))}${'♡'.repeat(5-heartsCount(pts))} ${pts}/100${pts>=100?'・攻擊+4':pts>=70?'・攻擊+2':''}`:''}${tr?`\n${tr.icon} ${tr.name}`:''}\n裝備 ${gear.length}/3${gear.length?'：'+gear.map(it=>itemDisplayName(it)).join('、'):''}`));
   card.onclick=()=>{
    let hero=inParty;
    if(!hero){hero=attachWorn(makeCandidate(tpl,S.party[0].lv));
     hero.trait=(S.traits&&S.traits[tpl.id])||null;hero.affinity=pts||0}
    openHeroDetail(hero,{onBack:renderCollection})};
   grid.append(card)});
  panel.append(el('div','bagSection',' 裝備套裝（湊 2 件、3 件有效果；件數含背包＋夥伴身上）'));
  const allItems=[...(S.backpack||[]),...(S.party||[]).flatMap(h=>gearItems(h)),
   ...Object.entries(S.wornGear||{}).filter(([id])=>!S.party.some(h=>h.id===id))
    .flatMap(([,v])=>{const g=normalizeWorn(v);return g?SLOT_KEYS.map(k=>g[k]).filter(Boolean):[]})];
  Object.entries(SETS).forEach(([id,set])=>{
   const owned=allItems.filter(it=>it&&it.setId===id);
   const best=Math.max(0,...[...(S.party||[]).map(h=>setCountsOfGear(h.gear)[id]||0),
    ...Object.values(S.wornGear||{}).map(v=>{const g=normalizeWorn(v);return g?setCountsOfGear(g)[id]||0:0})]);
   const row=el('div','achRow'+(best>=3?' done':''));
   const mid=el('div');
   mid.append(el('div','aName',`${set.name}・擁有 ${owned.length} 件・單人最多 ${best}/3 件${best>=2?'（效果生效中）':''}`),
    el('div','aSub',`2 件：${statObjText(set.b2)}｜3 件再加：${statObjText(set.b3)}${owned.length?`\n${owned.map(it=>itemDisplayName(it)).join('、')}`:'\n還沒有這套裝備，深層寶箱/守護者會掉。'}`));
   row.append(el('div','aIcon',set.icon),mid);panel.append(row)});
  const byTier=TIER_META.map((t,i)=>`${t.label}${allItems.filter(it=>it&&it.tier===i).length}`).join('・');
  panel.append(el('div','bagMsg',`裝備總數 ${allItems.length} 件（${byTier}）。裝備限職業，背包點裝備看詳情與換裝。`));
 }else if(COL.tab==='gear'){ // v1.2.0 裝備圖鑑：格狀＋部位/階級/已見篩選
  const entries=gearDexEntries();
  const ownedNames=new Set([...(S.backpack||[]),
   ...(S.party||[]).flatMap(h=>gearItems(h)),
   ...Object.values(S.wornGear||{}).flatMap(v=>{const g=normalizeWorn(v);
    return g?SLOT_KEYS.map(k=>g[k]).filter(Boolean):[]})]
   .filter(Boolean).map(it=>it.name));
  const isSeen=e=>c.gearSeen[e.name]>0||ownedNames.has(e.name);
  panel.append(el('div','bagSection',
   `裝備圖鑑 ${entries.filter(isSeen).length}/${entries.length}（武器/防具/飾品 × 五階）`));
  const chipRow=(cur,opts,set)=>{
   const row=el('div','filterRow');
   opts.forEach(([key,label])=>{
    const b=el('button',String(cur)===String(key)?'':'off',label);
    b.onclick=()=>{set(key);renderCollection()};row.append(b)});
   panel.append(row)};
  chipRow(COL.gearSlot,[['all','全部部位'],['weapon','武器'],['armor','防具'],['accessory','飾品']],
   k=>COL.gearSlot=k);
  chipRow(COL.gearTier,[['all','全部階級'],[0,'白・普通'],[1,'藍・魔法'],[2,'黃・稀有'],[3,'綠・套裝'],[4,'金・傳奇']],
   k=>COL.gearTier=k);
  chipRow(COL.gearOwn,[['all','全部'],['seen','已見'],['unseen','未見']],k=>COL.gearOwn=k);
  const shown=entries.filter(e=>
   (COL.gearSlot==='all'||e.slot===COL.gearSlot)&&
   (COL.gearTier==='all'||e.tier===COL.gearTier)&&
   (COL.gearOwn==='all'||(COL.gearOwn==='seen')===isSeen(e)));
  const grid=el('div','bagGrid');panel.append(grid);
  if(!shown.length)grid.append(el('div','bagEmpty','這個篩選下沒有裝備，換一個看看。'));
  shown.forEach(e=>{
   const seen=isSeen(e),owned=ownedNames.has(e.name);
   const card=el('button','bagCard'+(seen?'':' unseen'));
   card.style.borderColor=seen?e.color:'#4b3a7d';
   card.append(img(e.icon,'tierTint'+e.tier),
    el('div','bName',seen?e.name:'？？？'),
    el('div','bSub',seen?`${SLOT_META[e.slot].label}・${e.rarity}${owned?'・擁有中':''}\n${statObjText(e.stats)}\n限 ${e.forCls.join('、')}`
     :`${SLOT_META[e.slot].label}・${e.rarity}\n還沒見過`));
   if(seen)card.querySelector('.bName').style.color=e.color;
   card.onclick=()=>{COL.msg=seen
    ?`「${e.name}」${SLOT_META[e.slot].label}・${e.rarity}：${statObjText(e.stats)}。限 ${e.forCls.join('、')}。${e.desc||''}${owned?' 現在擁有中，去背包換裝。':' 目前不在身上，寶箱或合成再遇見。'}`
    :`還沒見過的${e.rarity}${SLOT_META[e.slot].label}。開寶箱、合成升階都有機會遇見。`;
    renderCollection()};
   grid.append(card)});
 }else{
  panel.append(el('div','bagSection','點已達成的成就佩戴稱號（顯示在梨亞卡上）'));
  ACHIEVEMENTS.forEach(a=>{
   const done=!!c.achievements[a.id],v=Math.min(a.get(c),a.goal);
   const fmt=x=>a.fmt?a.fmt(x):x;
   const row=el('div','achRow'+(done?' done':''));
   const mid=el('div');
   mid.append(el('div','aName',`${a.name}${done?' ✓':''}`),
    el('div','aSub',`進度 ${fmt(v)}/${fmt(a.goal)}${a.unit}・獎勵 ${a.reward} G・稱號「${a.title}」`));
   row.append(el('div','aIcon',a.name[0]),mid);
   const btn=el('button',done?'':'secondary',
    done?(c.title===a.id?' 佩戴中':'佩戴稱號'):'未達成');
   btn.disabled=!done||c.title===a.id;
   btn.onclick=()=>{c.title=a.id;renderParty();renderCollection()};
   row.append(btn);panel.append(row)});
 }
 const btns=el('div','panelBtns');
 const bag=el('button','secondary wide',' 背包・三格換裝');
 bag.onclick=()=>openBackpack('equip');
 btns.append(bag);panel.append(btns);
 checkpoint(panelView('collection'));
}
// 舊存檔遷移 v1.0.0：裝備分三格、認套裝、補圖鑑欄位，進度與數值不丟
function migrateV100(){
 ensureCollection();
 [...(S.backpack||[]),...(S.party||[]).flatMap(h=>gearItems(h)),
  ...Object.values(S.wornGear||{}).flatMap(v=>{const g=normalizeWorn(v);
   return g?SLOT_KEYS.map(k=>g[k]).filter(Boolean):[]})]
  .forEach(it=>{if(it&&it.name&&!ensureCollection().gearSeen[it.name])
   ensureCollection().gearSeen[it.name]=1});
 (S.backpack||[]).forEach(classifyItem);
 (S.pendingLoot||[]).forEach(p=>classifyItem(p.item));
 classifyItem(S.item);
 [...(S.party||[]),...(S.candidates||[])].filter(Boolean).forEach(h=>{
  ensureGear(h);refreshSetBonus(h)});
 // wornGear 統一成三格物件；在隊伍者與本人 gear 共用同一物件，不重複加成
 S.wornGear=S.wornGear||{};
 for(const id of Object.keys(S.wornGear)){
  const hero=[...(S.party||[]),...(S.candidates||[])].find(h=>h&&h.id===id);
  S.wornGear[id]=hero?hero.gear:normalizeWorn(S.wornGear[id]);
 }
 checkAchievements(true); // 以前達成的成就補發獎勵、解鎖稱號
}
// 舊存檔遷移 v1.1.0：B9-B12 新食譜直接解鎖（有深層食材就能上菜單），進度不丟
function migrateV110(){
 ensureCollection();
 S.recipes=S.recipes||[];
 for(const n of ['櫻花蜜桃塔','星砂珍珠貝湯','雲朵茶香蛋糕','龍焰番茄燉鍋'])
  if(!S.recipes.includes(n))S.recipes.push(n);
}
// 舊存檔遷移 v1.1.2：B13-B16 深層食譜解鎖＋熟練度正規化累積＋達標食譜補解鎖並提示
function migrateV112(){
 ensureCollection();
 S.recipes=S.recipes||[];
 for(const n of ['竹筒貓熊飯','星夜葡萄塔','抹茶千層蛋糕','熔岩起司焗飯'])
  if(!S.recipes.includes(n))S.recipes.push(n);
 const unlocked=ensureProficiencyUnlocks();
 if(unlocked.length&&!S.profNotice)
  S.profNotice=`熟練度 ${profTotal()} 已達標，新食譜解鎖：${unlocked.map(x=>`「${x}」`).join('、')}！設定今日菜單就能上桌。`;
}

// 舊存檔遷移 v1.1.3：料理攻擊增益改當日 buff——把以前永久疊到 h.atk 的部分扣回
// （正確攻擊=模板+等級成長+裝備+套裝，超出的就是歷來吃掉/營火疊的），只做一次；
// 檢查點/上次樓層依圖鑑最深紀錄補上，進度不丟
function migrateV113(){
 if(S.v113)return;S.v113=true;
 if(S.buffAtk==null)S.buffAtk=0;
 const deepest=Math.max((ensureCollection().deepest||0),S.maxDepth||0,S.depth||1);
 S.lastDepth=Math.max(S.lastDepth||1,deepest);
 S.checkpointDepth=Math.max(S.checkpointDepth||1,deepest>=6?1+5*Math.floor((deepest-1)/5):1);
 let trimmed=0;
 [...(S.party||[]),...(S.candidates||[])].filter(Boolean).forEach(h=>{
  const tpl=h.id==='liya'?LEADER:POOL.find(c=>c.id===h.id);if(!tpl)return;
  ensureGear(h);
  const gearAtk=gearItems(h).reduce((a,it)=>a+(effStats(it).atk||0),0);
  const expected=tpl.atk+growthOf(tpl.cls).atk*Math.max(0,h.lv-5)+gearAtk+((h.setBonus&&h.setBonus.atk)||0);
  if(h.atk>expected){trimmed+=h.atk-expected;h.atk=expected}
 });
 // 扣回靜默處理，不放改版公告（開場只留遊戲內資訊）
}
function migrateV120(){
 [...(S.party||[]),...(S.candidates||[])].filter(Boolean).forEach(h=>{
  const tpl=h.id==='liya'?LEADER:POOL.find(c=>c.id===h.id);
  if(tpl){h.sprite=(h.id==='liya'&&S.leaderLook)?S.leaderLook:tpl.sprite;h.hue=tpl.hue;h.line=tpl.line}}); // v1.3.0 主角自選外觀不被遷移洗掉
}
// 舊存檔遷移 v1.2.1：升級成長調高，過去等級的差額一次補給在隊/候選夥伴，
// 不然新招募的同級夥伴會比一路升上來的隊友強一截。只做一次。
const OLD_GROWTH={'劍士':{hp:8,mp:2,atk:2},'法師':{hp:4,mp:4,atk:2},'治癒師':{hp:6,mp:3,atk:1},
 '弓手':{hp:6,mp:2,atk:2},'冰法師':{hp:5,mp:4,atk:2},'巫女':{hp:6,mp:3,atk:1},'遊俠':{hp:7,mp:2,atk:2},
 '術士':{hp:4,mp:5,atk:2},'騎士':{hp:10,mp:1,atk:2},'吟遊詩人':{hp:6,mp:3,atk:1}};
function migrateV121(){
 if(S.v121)return;S.v121=true;
 [...(S.party||[]),...(S.candidates||[])].filter(Boolean).forEach(h=>{
  const k=Math.max(0,(h.lv||5)-5);if(!k)return;
  const g=growthOf(h.cls),o=OLD_GROWTH[h.cls]||{hp:6,mp:2,atk:2};
  const dhp=(g.hp-o.hp)*k,dmp=(g.mp-o.mp)*k,datk=(g.atk-o.atk)*k;
  const dspd=Math.floor(k/(g.spdEvery||2))-Math.floor(k/2);
  h.maxHp+=dhp;if(h.hp>0)h.hp+=dhp;
  h.maxMp+=dmp;h.mp+=dmp;h.atk+=datk;h.spd+=dspd;
 });
 // 差額靜默補給，不在開場放改版公告（Lila 定案：開場只留遊戲內資訊）
}
// 舊存檔遷移 v1.2.2：自身防禦（Lv.5 基礎＋過去每級成長）一次補給在隊/候選夥伴，
// 原本 hero.def 只有裝備/套裝加成，直接疊加不重複；只跑一次、不公告。
function migrateV122(){
 if(S.v122)return;S.v122=true;
 [...(S.party||[]),...(S.candidates||[])].filter(Boolean).forEach(h=>{
  ensureGear(h);h.def=(h.def||0)+baseDefOf(h.cls,h.lv||5);
 });
 if(S.buffNotice&&/升級成長調高|料理增益修正/.test(S.buffNotice))S.buffNotice=''; // 舊存檔殘留的改版公告清掉
}
// 舊存檔遷移 v1.2.3：補每日經濟欄位、修隱藏房連線，進度/裝備/好感/桌數不丟
function migrateV123(){
 if(S.recipeResearchCount==null)S.recipeResearchCount=0;
 if(S.economyDay==null){S.economyDay=S.day;S.tavernRefreshCount=0;S.reselectCount=0;S.affinityDaily={};S.trainingDay=0}
 ensureDailyEconomy();
 if(S.floor)repairHiddenFloor(S.floor);
 S.v123=true;
}
function showBuffNotice(done){
 if(!S.buffNotice){if(done)done();return}
 const text=S.buffNotice;S.buffNotice='';
 dialogue('食堂公告',text,[['知道了',()=>{if(done)done()}]]);
}

