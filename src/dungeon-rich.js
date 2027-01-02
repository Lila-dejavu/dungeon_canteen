/* ===== src/dungeon-rich.js ===== */
// ===== v0.8.0 階段2 地下城豐富：隨機事件 / 陷阱 / 謎題 / 隱藏房間 / 每層小Boss =====
// 平衡原則：事件與陷阱/謎題取代舊版一場分支戰鬥，獎勵與深度掛鉤但小於戰鬥+寶箱；
// 小Boss 是單體（總傷害低於舊版 2-3 隻戰鬥節點），守樓梯但不陡化生存曲線。
// 所有機率、代價、獎勵都寫在按鈕和說明裡，明算帳、不暗改。
function ingredientPool(depth){
 const d=depth||S.depth,pool=[{name:'史萊姆果凍',icon:'ing_jelly'},{name:'夜翼莓果',icon:'ing_berry'}];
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
 return pool;
}
function lowestIngredient(){
 if(!S.ingredients.length)return null;
 return [...S.ingredients].sort((a,b)=>a.value-b.value)[0];
}
function consumeIngredient(ing){
 const i=S.ingredients.indexOf(ing);if(i<0)return false;
 S.ingredients.splice(i,1);return true;
}
function gainGold(n){S.gold+=n;addRunGold(n);renderParty()}
function spendGold(n){S.gold-=n;addRunGold(-n);renderParty()}
function gainHerb(n){S.herbs+=n;if(S.runLoot)S.runLoot.herbGained+=n;renderParty()}
function useHerb(n){S.herbs-=n;if(S.runLoot)S.runLoot.herbUsed+=n;renderParty()}
function healParty(hp,mp){
 S.party.forEach(h=>{if(h.hp>0){h.hp=Math.min(h.maxHp,h.hp+(hp||0));h.mp=Math.min(h.maxMp,h.mp+(mp||0))}});
 renderParty();
}
function hurtParty(dmg){ // 事件/陷阱傷害不致死：HP 至少保留 1，不會在戰鬥外全滅
 S.party.forEach(h=>{if(h.hp>0)h.hp=Math.max(1,h.hp-dmg)});renderParty();
}
function hurtPartyPercent(pct){ // v1.2.3 陷阱失敗扣 max HP 百分比，不致死
 const amounts=[];
 S.party.forEach(h=>{if(h.hp>0){const dmg=Math.max(1,Math.round(h.maxHp*pct));amounts.push(dmg);h.hp=Math.max(1,h.hp-dmg)}});
 renderParty();return amounts;
}
function drainPartyMp(n){S.party.forEach(h=>{h.mp=Math.max(0,h.mp-n)});renderParty()}
function unlockedMatKeys(){
 const d=S.depth,keys=['slime','bat'];
 if(d>=2)keys.push('mushroom');if(d>=4)keys.push('chili');
 if(d>=5)keys.push('crab');if(d>=7)keys.push('bear','fox');
 if(d>=9)keys.push('rabbit');if(d>=10)keys.push('pearl');if(d>=11)keys.push('cloud');if(d>=12)keys.push('dragon');
 if(d>=13)keys.push('panda');if(d>=14)keys.push('grape');if(d>=15)keys.push('tanuki');if(d>=16)keys.push('mouse');
 return keys;
}
function eventStage(signText,bg,art,npc,opts){
 const st=setStage(bg||floorBg(S.depth));addDepthTint(st);
 st.append(el('div','tavernSign',signText));
 if(opts&&opts.hidden)st.append(el('div','hiddenChestShadow')); // v1.2.5 寶箱落地影
 if(art&&DATA[art])st.append(img(art,'eventArt'+(opts&&opts.hidden?' hiddenChest':'')));
 if(npc){const im=img(npc.sprite,'sceneHero',npc.hue);
  im.style.width='min(92px,26cqh)';im.style.height='min(118px,33cqh)';
  im.style.left='50%';im.style.bottom='30%';im.style.transform='translateX(-50%)';st.append(im)}
 if(opts&&opts.hidden){ // v1.2.5 隱藏房：四人集中一排放大，不散四角
  const row=el('div','eventPartyRow');
  S.party.forEach((h,i)=>{
   const im=img(h.sprite,'sceneHero',h.hue);
   if(i>=2)im.style.scale='-1 1';
   row.append(im);
  });
  st.append(row);
 }else{
  const spots=[{l:'4%',b:'4%',s:64},{r:'4%',b:'4%',s:64},{l:'20%',b:'1%',s:74},{r:'20%',b:'1%',s:74}];
  S.party.forEach((h,i)=>{
   const p=spots[i%4];const im=img(h.sprite,'sceneHero',h.hue);
   im.style.width=`min(${p.s}px,21cqh)`;im.style.height=`min(${Math.round(p.s*1.28)}px,27cqh)`;
   im.style.bottom=p.b;if(p.l)im.style.left=p.l;else{im.style.right=p.r;im.style.scale='-1 1'}
   st.append(im);
  });
 }
 renderParty();return st;
}
function eventDialogue(speaker,text,buttons,viewName,node){
 dialogue(speaker,text,buttons);compactBottom();
 $('bottom').classList.add('eventBottom');
 if(viewName&&node)checkpoint({name:viewName,nodeId:node.id});
}
function finishNode(node,speaker,text,buttonLabel){
 node.cleared=true;sfx('happy');renderParty();
 floorEventDialogue(speaker,text,buttonLabel||' 收下，繼續探索','繼續探索，點相鄰節點前進。');
 $('bottom').classList.add('eventBottom');
}
function hiddenPos(anchor){ // v1.0.0 隱藏房間貼邊緣、落在兩列正中間，連線不穿過其他路徑
 if(!anchor)return [88,87];
 if(anchor.x<40)return [10,anchor.y+7];
 if(anchor.x>60)return [90,anchor.y+7];
 return [88,anchor.y-7];
}
// 隱藏房間露出：戰鬥/採集清理後（anchor 相符）或受傷冒險者情報（force）
function revealHidden(anchorId,force){
 const F=S.floor;if(!F||!F.hidden||!F.hidden.exists||F.hidden.revealed)return '';
 if(!force&&anchorId!==F.hidden.anchorId)return '';
 F.hidden.revealed=true;
 const anchor=F.nodes[F.hidden.anchorId];
 const id=Math.max(...F.nodes.map(n=>n.id))+1;
 const [x,y]=hiddenPos(anchor);
 F.nodes.push({id,type:'hidden',x,y,visited:false,cleared:false,
  hiddenKind:F.hidden.kind});
 F.edges.push([F.hidden.anchorId,id]);
 sfx('chest',1);
 return `牆壁裂縫露出隱藏房間，裡面有寶物！入口連到「${anchor?nodeMeta(anchor).label:'相鄰節點'}」，沿綠色虛線走進去。`;
}

// ===== 每層小Boss（守護者層為原 Boss）：弱點＋專屬掉落 =====
const WEAKNESS={
 salt:{label:'怕鹽',ing:'熾心晶鹽'},
 spicy:{label:'怕辣',ing:'熾心辣椒'},
 sweet:{label:'怕甜香',ing:'星光蜂蜜'},
 ice:{label:'怕冰',ing:'冰晶薄荷',skillHero:'aira',skillName:'冰錐術'},
 fire:{label:'怕火',ing:'熾心辣椒',skillHero:'noah',skillName:'火球術'},
};
const GATE_INFO={
 slime:{name:'睏睏史萊姆王',weak:'sweet',dishIng:'夜翼莓果',dropIng:{name:'史萊姆王果凍',icon:'ing_jelly'}},
 mushroom:{name:'紫晶菇王',weak:'spicy',dishIng:'史萊姆果凍',dropEquip:{name:'紫晶菇傘杖',icon:'item_staff',desc:'小Boss專屬掉落：紫晶菇王的菇傘做成的法杖，微微發光。'}},
 skeleton:{name:'骷髏廚師',weak:'sweet',dishIng:'夜翼莓果',dropIng:{name:'主廚的秘製香料',icon:'ing_spice'}},
 chili:{name:'辣椒大鬼',weak:'ice',dishIng:'紫晶菇',dropIng:{name:'熾心辣椒王',icon:'ing_chili'}},
 crab:{name:'洞窟蟹王',weak:'spicy',dropIng:{name:'蟹王鉗肉',icon:'ing_crab'}},
 golem:{name:'石像守護者',weak:'ice',dishIng:'紫晶菇',dropIng:{name:'石像核心晶鹽',icon:'ing_salt'}},
 bear:{name:'蜂蜜熊老大',weak:'spicy',dropIng:{name:'星光蜂蜜王漿',icon:'ing_honey'}},
 fox:{name:'冰晶狐老大',weak:'fire',dropEquip:{name:'冰晶狐尾弓',icon:'item_bow',desc:'小Boss專屬掉落：冰晶狐尾毛纏成的弓弦，拉弓時有冰晶聲。'}},
 // v1.1.0 B9-B12 守護者/小Boss：專屬食材＋深廚套裝件（三部位輪流掉，湊 2/3 件有效果）
 rabbit:{name:'櫻糰兔女王',weak:'spicy',dishIng:'星光蜂蜜',dropIng:{name:'櫻花蜜桃王',icon:'ing_peach'},
  dropEquip:{name:'深廚櫻花鈴',icon:'item_deep_bell',slot:'weapon',deepSet:true,desc:'深廚套裝・武器：櫻糰兔女王的櫻花鈴，鈴聲帶著溫泉蒸氣。'}},
 pearl:{name:'珍珠貝女王',weak:'spicy',dishIng:'熾心辣椒',dropIng:{name:'星砂大珍珠貝',icon:'ing_pearl'},
  dropEquip:{name:'深廚珍珠鎧',icon:'item_deep_armor',slot:'armor',deepSet:true,desc:'深廚套裝・防具：珍珠貝殼磨成的鎧甲，泛著星砂光。'}},
 cloud:{name:'雲朵綿羊長老',weak:'sweet',dishIng:'星光蜂蜜',dropIng:{name:'天空老茶芽',icon:'ing_tea'},
  dropEquip:{name:'深廚雲朵墜',icon:'item_deep_pendant',slot:'accessory',deepSet:true,desc:'深廚套裝・飾品：雲朵羊毛與珍珠編成的墜子，輕飄飄的。'}},
 dragon:{name:'龍焰主廚',weak:'ice',dishIng:'冰晶薄荷',dropIng:{name:'龍焰番茄王',icon:'ing_tomato'},
  dropEquip:{name:'深廚龍焰劍',icon:'item_deep_sword',slot:'weapon',deepSet:true,desc:'深廚套裝・武器：龍焰主廚的菜刀劍，揮動時有火焰香氣。'}},
 // v1.1.2 B13-B16 守護者/小Boss：專屬食材＋月廚套裝件（三部位輪流掉，湊 2/3 件有效果）
 panda:{name:'竹筍貓熊王',weak:'spicy',dishIng:'熾心辣椒',dropIng:{name:'翡翠竹筍王',icon:'ing_bamboo'},
  dropEquip:{name:'月廚竹月劍',icon:'item_moon_sword',slot:'weapon',setId:'moon',desc:'月廚套裝・武器：竹筍貓熊王的竹月劍，劍光帶著竹林月色。'}},
 grape:{name:'葡萄小精靈女王',weak:'ice',dishIng:'冰晶薄荷',dropIng:{name:'星夜大葡萄',icon:'ing_grape'},
  dropEquip:{name:'月廚葡萄墜',icon:'item_moon_pendant',slot:'accessory',setId:'moon',desc:'月廚套裝・飾品：星夜葡萄與彎月編成的墜子，閃著星光。'}},
 tanuki:{name:'抹茶狸貓大師',weak:'sweet',dishIng:'星光蜂蜜',dropIng:{name:'宇治抹茶王',icon:'ing_matcha'},
  dropEquip:{name:'月廚抹茶鎧',icon:'item_moon_armor',slot:'armor',setId:'moon',desc:'月廚套裝・防具：抹茶狸貓大師的鎧甲，帶著茶香與月紋。'}},
 mouse:{name:'起司鼠王',weak:'spicy',dishIng:'熾心辣椒',dropIng:{name:'熔岩起司王',icon:'ing_cheese'},
  dropEquip:{name:'月廚起司鈴',icon:'item_moon_bell',slot:'weapon',setId:'moon',desc:'月廚套裝・武器：起司鼠王的金鈴，搖起來有起司香。'}},
};
const MINI_SPECIES=['slime','mushroom',null,'chili','crab',null,'bear','fox',null,'pearl','cloud',null,'panda','grape',null,'mouse']; // v1.1.2 B13 貓熊王、B14 葡萄女王、B16 起司鼠王守樓梯
function miniSpecies(d){return MINI_SPECIES[(d-1)%MINI_SPECIES.length]||'slime'}
function weakDishIng(info){return info.dishIng||WEAKNESS[info.weak].ing} // 弱點料理食材選當層拿得到的，不吊胃口
function miniBossFoe(d){
 const key=miniSpecies(d),base=MON_BASE[key],info=GATE_INFO[key];
 const {hs,as}=normalScale(d);
 const hp=Math.round(base.hp*2.55*hs),atk=Math.round(base.atk*as)+1; // v1.2.3 小Boss 不再一回合倒下
 const stars=d>=4?'★'.repeat(Math.min(3,Math.floor((d-1)/3))):'';
 return {name:info.name+stars,sprite:base.sprite,mat:key,exp:16+4*d,
  hp,maxHp:hp,atk,def:4+d,spd:base.spd+Math.floor((d-1)/3),mini:true,weak:info.weak,dishIng:weakDishIng(info),
  drop:info.dropIng?{...info.dropIng}:{name:'史萊姆果凍',icon:'ing_jelly'}};
}
function gateEquipTier(d){return d>=12?4:d>=9?3:Math.min(3,1+Math.floor(Math.max(0,d-2)/6))} // B9 起守護者掉綠色套裝階、B12 金色傳奇階
function makeGateEquip(info,d){
 const tier=gateEquipTier(d),slot=info.dropEquip.slot||'weapon';
 const idx=catalogFor(slot)[tier].findIndex(x=>x.icon===info.dropEquip.icon);
 const it=makeItem(tier,idx<0?0:idx,slot);
 it.name=info.dropEquip.name;it.desc=info.dropEquip.desc;it.icon=info.dropEquip.icon;it.gold+=40;
 const gateSet=info.dropEquip.setId||(info.dropEquip.deepSet?'deep':null);
 if(gateSet){it.setId=gateSet;it.forCls=['劍士','法師','冰法師','術士','弓手','遊俠','治癒師','巫女'];
  const sb=gateSet==='moon'?3:2,hb=gateSet==='moon'?10:8;
  it.stats.atk=(it.stats.atk||0)+sb;it.stats.maxHp=(it.stats.maxHp||0)+hb}
 else{it.setId=undefined;classifyItem(it)} // 冰晶狐尾弓認冰晶套裝，其餘舊專屬武器無套裝
 return it;
}
function gatePreview(d){
 if(isBossFloor(d)){
  const foe=floorMonsters(d)[0],info=GATE_INFO[foe.mat];
  return {name:foe.name,sprite:foe.sprite,hp:foe.maxHp,atk:foe.atk,def:foe.def||0,boss:true,
   weakLabel:WEAKNESS[info.weak].label,
   dropName:info.dropEquip?info.dropEquip.name:info.dropIng.name,
   dropIcon:info.dropEquip?info.dropEquip.icon:info.dropIng.icon};
 }
 const foe=miniBossFoe(d),info=GATE_INFO[foe.mat];
 return {name:foe.name,sprite:foe.sprite,hp:foe.maxHp,atk:foe.atk,def:foe.def||0,boss:false,
  weakLabel:WEAKNESS[info.weak].label,
  dropName:info.dropEquip?info.dropEquip.name:info.dropIng.name,
  dropIcon:info.dropEquip?info.dropEquip.icon:info.dropIng.icon};
}
function gateScene(node){
 const F=S.floor;F.locked=true;S.scene='dungeon';
 const boss=node.type==='boss',d=S.depth;
 const foe=boss?floorMonsters(d)[0]:miniBossFoe(d);
 if(boss){foe.weak=GATE_INFO[foe.mat].weak;foe.dishIng=weakDishIng(GATE_INFO[foe.mat]);foe.mini=false}
 const info=GATE_INFO[foe.mat],weak=WEAKNESS[info.weak];
 const st=setStage(floorBg(d));addDepthTint(st);
 st.append(el('div','tavernSign',`B${d} ${boss?'守護者':'小Boss'}・${foe.name}`));
 const fim=img(foe.sprite,'gateFoe');st.append(fim);
 st.append(el('div','gateWeak',`弱點：${weak.label}（可用${weakDishIng(info)}）`));
 const hw=el('div','heroes');hw.style.bottom='2%';
 S.party.forEach(h=>{const im=img(h.sprite,'',h.hue);
  im.style.width='min(58px,18cqh)';im.style.height='min(74px,23cqh)';
  if(h.hp<=0)im.style.opacity=.25;hw.append(im)});
 st.append(hw);renderParty();
 const dishIng=S.ingredients.filter(i=>i.name===weakDishIng(info))
  .sort((a,b)=>a.value-b.value)[0]||null;
 let dropText;
 if(info.dropEquip){
  const tier=gateEquipTier(d);
  const base=catalogFor(info.dropEquip.slot||'weapon')[tier]
   .find(x=>x.icon===info.dropEquip.icon)||catalogFor(info.dropEquip.slot||'weapon')[tier][0];
  const gSet=info.dropEquip.setId||(info.dropEquip.deepSet?'deep':null);
  dropText=`專屬掉落${SLOT_META[info.dropEquip.slot||'weapon'].label}「${info.dropEquip.name}」【${TIER_META[tier].rarity}】${statText({stats:gSet?{...base.stats,atk:(base.stats.atk||0)+(gSet==='moon'?3:2),maxHp:(base.stats.maxHp||0)+(gSet==='moon'?10:8)}:base.stats,plus:0})}${gSet?`・${SETS[gSet].name}（湊 2/3 件有效果）`:`，適合${base.forCls.join('、')}`}`;
  if(info.dropIng)dropText+=`＋專屬食材「${info.dropIng.name}」`;
 }else dropText=`專屬掉落食材「${info.dropIng.name}」（稀有度依深度擲骰，只有牠會掉）`;
 let skillText='';
 if(weak.skillHero){
  const heroName=(POOL.find(p=>p.id===weak.skillHero)||{}).name;
  const inParty=S.party.some(h=>h.id===weak.skillHero);
  skillText=`\n${heroName}的${weak.skillName}命中弱點時傷害×1.4（${inParty?'目前在隊伍中':'目前不在隊伍中'}）。`;
 }
 const text=`「${foe.name}」守著往下樓梯${boss?'和寶箱':''}，打贏才能下樓。\nHP ${foe.maxHp}・攻擊 ${foe.atk}・防禦 ${foe.def||0}・速度 ${foe.spd}・弱點${weak.label}。\n 弱點料理：消耗 1 份${weakDishIng(info)}，開場讓牠 HP -15%（-${Math.round(foe.maxHp*.15)}）。${dishIng?`目前有【${dishIng.rarity}】${dishIng.name}可用（會先用稀有度最低的一份）。`:`目前沒有${weakDishIng(info)}，可以直接迎戰。`}${skillText}\n ${dropText}。\n打不贏可以先撤退回營火料理、小休息，或回食堂保留戰利品，樓梯會一直鎖著等妳。`;
 eventDialogue(boss?'守護者':'小Boss',text,[
  [`迎戰${foe.name}（打贏才能下樓）`,
   ()=>startBattle([foe],boss,node.id,{mini:!boss})],
  [dishIng?`弱點料理迎戰（消耗【${dishIng.rarity}】${dishIng.name}，牠 HP -15%）`
          :`弱點料理迎戰（需要${weakDishIng(info)}，目前沒有）`,
   ()=>{consumeIngredient(dishIng);
    foe.hp-=Math.round(foe.maxHp*.15);
    startBattle([foe],boss,node.id,{mini:!boss,weakDish:`【${dishIng.rarity}】${dishIng.name}`})},
   false,!dishIng],
  ['先撤退回探索（去營火準備，樓梯仍鎖著）',
   ()=>returnFloor('先撤退回探索。營火就在附近，料理或小休息後再來挑戰小Boss。'),true],
  ['回食堂（保留戰利品）',retreat,true],
 ],'gate',node);
}

// ===== 隨機事件節點（12 種，選項後果與機率全明示）=====
const EVENT_KINDS=['merchant','injured','fountain','chef','cat','shrine','mushroom','bard','hotspring','tablet','dice','garden'];
const EVENT_META={
 merchant:{icon:'',label:'迷路商人'},injured:{icon:'',label:'受傷冒險者'},
 fountain:{icon:'',label:'許願泉'},chef:{icon:'',label:'流浪廚師'},
 cat:{icon:'',label:'迷路小貓'},shrine:{icon:'',label:'星塵祭壇'},
 mushroom:{icon:'',label:'發光菇圈'},
 bard:{icon:'',label:'吟遊詩人'},hotspring:{icon:'',label:'地下溫泉'},
 tablet:{icon:'',label:'古老食譜石碑'},dice:{icon:'',label:'骰子妖精'},
 garden:{icon:'',label:'地下藥草園'},
};
function eventScene(node){
 const F=S.floor;F.locked=true;S.scene='dungeon';
 const kind=node.eventKind||'merchant',d=S.depth;
 if(kind==='merchant')return merchantScene(node);
 if(kind==='injured'){
  eventStage(`B${d} 受傷的冒險者`,floorBg(d),null,{sprite:'hero4',hue:200});
  const low=lowestIngredient();
  eventDialogue('受傷的冒險者',
   `「嗚……我被魔物追到這裡，肚子好餓。給我一點吃的，我告訴妳這層的秘密：牆壁裂縫後面有沒有隱藏房間，還有守樓梯那傢伙的弱點。」\n給食材：治療藥草 +1、情報（有隱藏房間就直接標出來，沒有就給金幣袋 ${10+3*d} G）、經驗 +${8+2*d}。\n給藥草：他自己包紮，謝禮金幣 ${18+3*d} G、經驗 +${8+2*d}。`,
   [[low?`給他【${low.rarity}】${low.name}換情報`:' 給他食材換情報（目前沒有食材）',
     ()=>{consumeIngredient(low);gainHerb(1);
      const crack=revealHidden(null,true);
      let reward;
      if(crack)reward=crack;
      else if(F.hidden&&F.hidden.revealed)reward='「隱藏房間妳已經找到了，裡面有寶物，記得去拿。」';
      else{const g=10+3*d;gainGold(g);reward=`「這層牆壁很結實，沒有隱藏房間。這個金幣袋給妳，${g} G。」`}
      const gate=gatePreview(d);
      const expR=gainExp(8+2*d);
      finishNode(node,'受傷的冒險者',
       `他吃飽了，精神好多了。\n${reward}\n「守樓梯的${gate.name}弱點是${gate.weakLabel}，記得帶對應食材做弱點料理。」\n治療藥草 +1（共 ${S.herbs} 份）。\n${expText(expR)}`);},
     false,!low],
    [`給他治療藥草（×${S.herbs}）換謝禮`,
     ()=>{useHerb(1);const g=18+3*d;gainGold(g);const expR=gainExp(8+2*d);
      finishNode(node,'受傷的冒險者',
       `他包紮好傷口，遞上謝禮金幣 ${g} G。\n「謝謝妳，食堂的大家都是好人。」\n${expText(expR)}`);},
     false,S.herbs<=0],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='fountain'){
  eventStage(`B${d} 許願泉`,'gather_jelly',null,null);
  const cost=30;
  eventDialogue('許願泉',
   `泉水閃著星光，石碑寫著：「投 ${cost} G 許願，結果看運氣。」\n機率明示：40% 全隊回復 15 HP・30% 泉水吐出金幣 ${50+5*d} G・20% 全隊回復 10 MP・10% 只有水花，什麼都沒發生。\n經驗 +${4+d}（投幣才有）。`,
   [[`投 ${cost} G 許願（目前 ${S.gold} G）`,
     ()=>{spendGold(cost);const r=Math.random();let text;
      if(r<.4){healParty(15,0);text='泉水變成溫暖的光，全隊回復 15 HP！'}
      else if(r<.7){const g=50+5*d;gainGold(g);text=`泉水咕嘟咕嘟，吐出金幣 ${g} G！（扣掉投幣，淨賺 ${g-cost} G）`}
      else if(r<.9){healParty(0,10);text='星光落在大家肩上，全隊回復 10 MP！'}
      else text='只有水花，什麼都沒發生。泉水好像在偷笑。';
      const expR=gainExp(4+d);sfx('coin');
      finishNode(node,'許願泉',text+`\n${expText(expR)}`);},
     false,S.gold<cost],
    ['不投幣，離開（事件結束）',()=>{node.cleared=true;returnFloor('不投幣，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='chef'){
  eventStage(`B${d} 流浪廚師`,'cook_camp',null,{sprite:'hero2',hue:40});
  const low=lowestIngredient();
  const frag=S.recipeFragments||0;
  const hasStar=S.recipes.includes('星塵燉鍋');
  ensureProficiencyUnlocks();
  eventDialogue('流浪廚師',
   `「喔？地下城食堂的梨亞！我正在收集各地的味道。」\n 流浪廚師的用途： 給食材→食譜碎片（集滿 2 張解鎖「星塵燉鍋」${hasStar?'，已解鎖改為熟練度 +3':''}）・ 花 120 G 進修→熟練度 +5。\n 熟練度會累積：解鎖新食譜＋料理售價加成（每 10 點 +2%，上限 +20%）。接待客人、全隊料理也會 +1。\n${profLineText()}${hasStar?'':`\n食譜碎片目前 ${frag}/2。`}`,
   [[low?(hasStar?`給他【${low.rarity}】${low.name}換心得（熟練度 +3）`:`給他【${low.rarity}】${low.name}換食譜碎片（${frag}/2）`):' 給他食材（目前沒有食材）',
     ()=>{consumeIngredient(low);let note;
      if(hasStar){const pr=gainProficiency(3);
       note=`「星塵燉鍋妳已經會了，這份食材當作心得，熟練度 +3（共 ${pr.total}）。」\n${profLineText()}${pr.note}`}
      else{S.recipeFragments=(S.recipeFragments||0)+1;
       if(S.recipeFragments>=2){S.recipes.push('星塵燉鍋');
        note=' 食譜碎片集滿 2 張，解鎖新食譜：「星塵燉鍋」！（需稀有以上食材 1 份＋任意 1 份，售價更高）'}
       else note=`拿到食譜碎片（${S.recipeFragments}/2），再集 1 張就能解鎖「星塵燉鍋」。`}
      const expR=gainExp(6+2*d);
      finishNode(node,'流浪廚師',note+`\n${expText(expR)}`);},
     false,!low],
    [`花 120 G 進修（熟練度 +5，目前 ${S.gold} G）`,
     ()=>{spendGold(120);const pr=gainProficiency(5);const expR=gainExp(8+2*d);
      finishNode(node,'流浪廚師',
       `他示範了火候和調味的小訣竅，熟練度 +5（共 ${pr.total}）。\n${profLineText()}${pr.note}\n${expText(expR)}`);},
     false,S.gold<120],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='cat'){
  eventStage(`B${d} 迷路小貓`,floorBg(d),null,{sprite:'cat_lost',hue:0}); // 貓咪商店街的橘貓來客串
  const low=lowestIngredient();
  eventDialogue('迷路小貓',
   `一隻小貓坐在路中間，喵喵叫著看著妳的食材籃。\n餵牠一份食材：牠會叼來素材 ×2 和治療藥草 +1，夥伴好感 +2。\n只摸摸頭：夥伴好感 +3、經驗 +${4+d}。`,
   [[low?`餵牠【${low.rarity}】${low.name}`:' 餵牠食材（目前沒有食材）',
     ()=>{consumeIngredient(low);
      const keys=unlockedMatKeys(),key=keys[rnd(0,keys.length-1)];
      addMaterial(key,2);gainHerb(1);
      const bondNote=gainAffinity(2,'一起冒險');
      const expR=gainExp(6+2*d);
      finishNode(node,'迷路小貓',
       `小貓吃飽了，跑進石縫叼出${MATERIALS[key].name} ×2 和治療藥草 +1（共 ${S.herbs} 份），還蹭了蹭大家的腳。\n${expText(expR)}${bondNote?'\n'+bondNote:''}${pendingNote()}`);},
     false,!low],
    ['摸摸頭就好',
     ()=>{const bondNote=gainAffinity(3,'一起冒險');const expR=gainExp(4+d);
      finishNode(node,'迷路小貓',
       `小貓呼嚕呼嚕地瞇起眼睛，大家都被療癒了。\n${expText(expR)}${bondNote?'\n'+bondNote:''}`);}],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='shrine'){
  eventStage(`B${d} 星塵祭壇`,'bg_b6_temple',null,null);
  eventDialogue('星塵祭壇',
   `小小的祭壇上供著星塵，燭光搖曳。\n供奉 80 G：全隊回復 22 HP・8 MP（確定生效）。\n免費祈禱：50% 全隊回復 12 MP，50% 什麼都沒發生。\n經驗 +${4+d}。`,
   [[`供奉 80 G（全隊 +22 HP・+8 MP，目前 ${S.gold} G）`,
     ()=>{spendGold(80);healParty(22,8);const expR=gainExp(4+d);sfx('heal');
      finishNode(node,'星塵祭壇',`燭光變亮了，全隊回復 22 HP・8 MP。\n${expText(expR)}`);},
     false,S.gold<80],
    ['免費祈禱（50% 全隊 +12 MP）',
     ()=>{let text;
      if(Math.random()<.5){healParty(0,12);text='星塵輕輕落下，全隊回復 12 MP。';sfx('heal')}
      else text='燭光搖了搖，什麼都沒發生。心意到了就好。';
      const expR=gainExp(4+d);
      finishNode(node,'星塵祭壇',text+`\n${expText(expR)}`);}],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='bard'){
  eventStage(`B${d} 吟遊詩人`,floorBg(d),null,{sprite:'guest_bard',hue:0});
  eventDialogue('吟遊詩人',
   `一位吟遊詩人坐在石頭上調琴弦。「食堂的大家，要聽一首地下城的歌嗎？」\n 花 60 G 聽歌：夥伴好感 +3、經驗 +${6+2*d}。\n 一起合唱（免費）：50% 全隊 MP +10，50% 唱得太開心，夥伴好感 +2。經驗 +${4+d}。`,
   [[`花 60 G 聽歌（好感 +3，目前 ${S.gold} G）`,
     ()=>{spendGold(60);const bondNote=gainAffinity(3,'一起聽歌');const expR=gainExp(6+2*d);sfx('happy');
      finishNode(node,'吟遊詩人',`歌聲在洞穴裡迴盪，大家都聽入迷了，夥伴好感 +3。\n${expText(expR)}${bondNote?'\n'+bondNote:''}`);},
     false,S.gold<60],
    ['一起合唱（50% 全隊 MP +10／50% 好感 +2）',
     ()=>{let text,bondNote='';
      if(Math.random()<.5){healParty(0,10);text='合唱的聲音讓大家精神一振，全隊 MP +10！';sfx('heal')}
      else{bondNote=gainAffinity(2,'一起合唱');text='大家唱得五音不全卻笑成一團，夥伴好感 +2。';sfx('happy')}
      const expR=gainExp(4+d);
      finishNode(node,'吟遊詩人',text+`\n${expText(expR)}${bondNote?'\n'+bondNote:''}`);}],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='hotspring'){
  eventStage(`B${d} 地下溫泉`,'bg_b9_sakura',null,null);
  const heal=18+2*d;
  eventDialogue('地下溫泉',
   `石縫間冒出一池熱呼呼的溫泉，蒸氣帶著淡淡的香味。\n 泡溫泉：全隊回復 ${heal} HP、6 MP，經驗 +${4+d}。\n 撈溫泉食材：拿到隨機食材 1 份（稀有度依深度擲骰），經驗 +${6+2*d}。`,
   [[`泡溫泉（全隊 +${heal} HP・+6 MP）`,
     ()=>{healParty(heal,6);const expR=gainExp(4+d);sfx('heal');
      finishNode(node,'地下溫泉',`大家泡得暖呼呼，全隊回復 ${heal} HP、6 MP。\n${expText(expR)}`);}],
    ['撈溫泉食材（隨機食材 1 份）',
     ()=>{const pool=ingredientPool(d);const ing=rollIngredient(pool[rnd(0,pool.length-1)],d);
      S.ingredients.push(ing);const expR=gainExp(6+2*d);sfx('gather');
      finishNode(node,'地下溫泉',`溫泉裡撈到【${ing.rarity}】${ing.name}！食材共 ${S.ingredients.length} 份。\n${expText(expR)}`);}],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='tablet'){
  eventStage(`B${d} 古老食譜石碑`,floorBg(d),null,{sprite:'menu_book',hue:0});
  eventDialogue('古老食譜石碑',
   `石碑上刻著古代廚師的料理心得，字跡還很清楚。\n 研讀石碑：熟練度 +2（累積解鎖新食譜＋售價加成）、經驗 +${6+2*d}。\n 拓印賣給收藏家：金幣 +${15+3*d} G、經驗 +${4+d}。\n${profLineText()}`,
   [['研讀石碑（熟練度 +2）',
     ()=>{const pr=gainProficiency(2);const expR=gainExp(6+2*d);sfx('happy');
      finishNode(node,'古老食譜石碑',`古代廚師的火候心得看懂了，熟練度 +2（共 ${pr.total}）。\n${profLineText()}${pr.note}\n${expText(expR)}`);}],
    [`拓印賣掉（+${15+3*d} G）`,
     ()=>{const g=15+3*d;gainGold(g);const expR=gainExp(4+d);sfx('coin');
      finishNode(node,'古老食譜石碑',`拓印賣給收藏家，拿到金幣 ${g} G。\n${expText(expR)}`);}],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='dice'){
  eventStage(`B${d} 骰子妖精`,floorBg(d),null,{sprite:'item_moon_pendant',hue:0});
  const bet=60,win=110+5*d;
  eventDialogue('骰子妖精',
   `一隻抱著大骰子的小妖精跳出來。「來賭一把嗎？規則簡單，機率明示！」\n 賭 ${bet} G：50% 贏得 ${win} G，50% 輸掉賭金。經驗 +${4+d}（輸贏都有）。\n 不賭，給牠一顆糖：夥伴好感 +2、經驗 +${4+d}。\n目前金幣 ${S.gold} G。`,
   [[`賭 ${bet} G（50% 贏 ${win} G／50% 輸掉賭金）`,
     ()=>{spendGold(bet);let text;
      if(Math.random()<.5){gainGold(win);text=`骰子停在幸運面！贏得 ${win} G（扣掉賭金，淨賺 ${win-bet} G）。`;sfx('coin')}
      else{text=`骰子滾進石縫，輸掉賭金 ${bet} G。妖精笑嘻嘻地跑走了。`;sfx('hurt')}
      const expR=gainExp(4+d);
      finishNode(node,'骰子妖精',text+`\n${expText(expR)}`);},
     false,S.gold<bet],
    ['不賭，給牠一顆糖（好感 +2）',
     ()=>{const bondNote=gainAffinity(2,'一起冒險');const expR=gainExp(4+d);sfx('happy');
      finishNode(node,'骰子妖精',`妖精開心地抱著糖轉圈，夥伴好感 +2。\n${expText(expR)}${bondNote?'\n'+bondNote:''}`);}],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 if(kind==='garden'){
  eventStage(`B${d} 地下藥草園`,floorBg(d),null,{sprite:'guest_herbalist',hue:0});
  eventDialogue('地下藥草園',
   `一小片藥草園藏在石縫後面，葉子閃著露珠。\n 採治療藥草：藥草 +2、經驗 +${4+d}。\n 採食用植物：拿到隨機食材 1 份（稀有度依深度擲骰），經驗 +${6+2*d}。`,
   [['採治療藥草（+2）',
     ()=>{gainHerb(2);const expR=gainExp(4+d);sfx('gather');
      finishNode(node,'地下藥草園',`採到治療藥草 +2（共 ${S.herbs} 份）。\n${expText(expR)}`);}],
    ['採食用植物（隨機食材 1 份）',
     ()=>{const pool=ingredientPool(d);const ing=rollIngredient(pool[rnd(0,pool.length-1)],d);
      S.ingredients.push(ing);const expR=gainExp(6+2*d);sfx('gather');
      finishNode(node,'地下藥草園',`採到【${ing.rarity}】${ing.name}！食材共 ${S.ingredients.length} 份。\n${expText(expR)}`);}],
    ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
   ],'event',node);
  return;
 }
 // mushroom 發光菇圈
 eventStage(`B${d} 發光菇圈`,'gather_mushroom',null,null);
 eventDialogue('發光菇圈',
  `一圈紫晶菇發著柔光，空氣甜甜的。\n採集：拿到紫晶菇 1 份（稀有度依深度擲骰）、經驗 +${6+2*d}。\n吃一朵發光菇：60% 全隊回復 18 HP，40% 頭暈，全隊 MP -6。經驗 +${6+2*d}。`,
  [['採集紫晶菇',
    ()=>{const ing=rollIngredient({name:'紫晶菇',icon:'ing_crystal'},d);
     S.ingredients.push(ing);const expR=gainExp(6+2*d);sfx('gather');
     finishNode(node,'發光菇圈',
      `採集到【${ing.rarity}】紫晶菇！食材共 ${S.ingredients.length} 份。\n${expText(expR)}`);}],
   ['吃一朵發光菇（60% 全隊 +18 HP／40% 全隊 MP -6）',
    ()=>{let text;
     if(Math.random()<.6){healParty(18,0);text='菇菇甜甜的，全隊回復 18 HP！';sfx('heal')}
     else{drainPartyMp(6);text='頭好暈……大家看東西都有星星，全隊 MP -6。'}
     const expR=gainExp(6+2*d);
     finishNode(node,'發光菇圈',text+`\n${expText(expR)}`);}],
   ['先離開（事件結束）',()=>{node.cleared=true;returnFloor('先離開，繼續探索。')},true],
  ],'event',node);
}
function merchantScene(node){
 const F=S.floor;F.locked=true;S.scene='dungeon';
 const d=S.depth;
 if(!node.offer){
  const pool=ingredientPool(d);
  node.offer=rollIngredient(pool[rnd(0,pool.length-1)],d);
  node.offerPrice=Math.min(220,Math.max(100,node.offer.value+70)); // v1.2.3 補給約 100-220G
  node.herbPrice=Math.min(200,80+8*d);node.herbStock=2;node.offerStock=1;node.eventMsg='';
 }
 eventStage(`B${d} 迷路商人`,floorBg(d),null,{sprite:'hero3',hue:90});
 const low=lowestIngredient();
 const sellPrice=low?Math.max(3,Math.floor(low.value*.4)):0; // 賣食材低價，避免套利
 const text=`「哎呀，食堂的大家！我迷路到這層了，賣妳一點補給，價格公道明算帳。」\n治療藥草 ${node.herbPrice} G（剩 ${node.herbStock} 份）・【${node.offer.rarity}】${node.offer.name} ${node.offerPrice} G（剩 ${node.offerStock} 份）。\n賣食材：我用 ${sellPrice} G 收妳稀有度最低的一份${low?`【${low.rarity}】${low.name}`:'（目前沒有食材）'}。\n目前金幣 ${S.gold} G・藥草 ×${S.herbs}・食材 ${S.ingredients.length} 份。${node.eventMsg?'\n'+node.eventMsg:''}`;
 eventDialogue('迷路商人',text,[
  [`買治療藥草（${node.herbPrice} G，剩 ${node.herbStock}）`,
   ()=>{spendGold(node.herbPrice);node.herbStock--;gainHerb(1);
    node.eventMsg=`買了治療藥草 +1（共 ${S.herbs} 份），花了 ${node.herbPrice} G。`;sfx('coin');
    merchantScene(node);},
   false,node.herbStock<=0||S.gold<node.herbPrice],
  [`買【${node.offer.rarity}】${node.offer.name}（${node.offerPrice} G，剩 ${node.offerStock}）`,
   ()=>{spendGold(node.offerPrice);node.offerStock--;
    S.ingredients.push(node.offer);
    node.eventMsg=`買了【${node.offer.rarity}】${node.offer.name}，花了 ${node.offerPrice} G。食材共 ${S.ingredients.length} 份。`;sfx('coin');
    merchantScene(node);},
   false,node.offerStock<=0||S.gold<node.offerPrice],
  [low?`賣出【${low.rarity}】${low.name}（+${sellPrice} G）`:' 賣食材（目前沒有食材）',
   ()=>{consumeIngredient(low);gainGold(sellPrice);
    node.eventMsg=`賣出【${low.rarity}】${low.name}，獲得 ${sellPrice} G。`;sfx('coin');
    merchantScene(node);},
   false,!low],
  ['離開商人（事件結束）',
   ()=>{node.cleared=true;const expR=gainExp(4+d);
    floorEventDialogue('迷路商人',
     `「謝謝惠顧，路上小心，小Boss在樓梯前等妳喔！」\n${expText(expR)}`,
     ' 繼續探索','離開商人，繼續探索。');
    $('bottom').classList.add('eventBottom');},true],
 ],'event',node);
}

// ===== 陷阱節點：偵查 / 離開回地圖 / 繞路 / 硬闖（v0.9.7 任何狀態都能離開；
// v1.3.0 Lila：偵查通過就解除陷阱、安全通過領獎勵，不再出現硬闖——硬闖只在未通過/不偵查時） =====
const TRAP_KINDS=['arrow','poison','stone','spores'];
const TRAP_META={
 arrow:{icon:'',name:'箭矢陷阱',desc:'牆上的小孔排成一列，地上有斷箭。'},
 poison:{icon:'',name:'毒霧陷阱',desc:'石縫冒著綠色霧氣，聞起來甜甜的。'},
 stone:{icon:'',name:'滾石陷阱',desc:'斜坡上卡著一顆圓石，繩子連著踏板。'},
 spores:{icon:'',name:'孢子陷阱',desc:'巨大的菇傘垂著，碰一下就會噴孢子。'},
};
function trapScene(node){
 const F=S.floor;F.locked=true;S.scene='dungeon';
 const d=S.depth,meta=TRAP_META[node.trapKind||'arrow'];
 eventStage(`B${d} ${meta.name}`,floorBg(d),nodeArt(node),null);
 const chance=54-Math.min(10,d); // 硬闖成功率（偵查成功就解除，不再賭硬闖）
 const failPct=.20,lootGold=15+4*d,bypassGold=8+2*d;
 const scoutText=node.scouted==='ok'
  ?`偵查成功！機關看清楚並解除掉了，已經安全通過——不用再硬闖。直接領小獎勵（${bypassGold} G＋經驗 +${4+d}）離開，或安全回地圖。`
  :node.scouted==='fail'
  ?'偵查時踩到小機關，全隊扣 5% HP 上限（HP 至少保留 1）。機關還是沒看清，但可以先離開回地圖（陷阱還在，之後再來），或硬闖、繞路。'
  :`還沒偵查：偵查有 70% 成功看清並解除機關——成功就安全通過領小獎勵，不用硬闖；30% 踩到小機關全隊扣 5% HP 上限。不偵查也可以直接硬闖、繞路或離開回地圖。`;
 const leaveLine=node.scouted==='ok'
  ?'\n安全離開：陷阱已解除，直接回地圖，不受傷、也不耗 MP。'
  :'\n離開回地圖：直接回探索地圖，不受傷、沒有獎勵、也不耗 MP；陷阱還在，之後回來還會遇到。';
 const buttons=[];
 // v0.9.7：任何狀態第一顆都是離開回地圖——還沒偵查、偵查失敗、偵查成功都能走，不困住
 buttons.push([node.scouted==='ok'?' 安全離開回地圖（無傷、無獎勵）':' 離開回地圖（無傷、無獎勵，陷阱還在）',
  ()=>{if(node.scouted==='ok')node.cleared=true;sfx('happy');
   returnFloor(node.scouted==='ok'
    ?'偵查成功，看清機關後大家安全離開陷阱，回到探索地圖。沒有受傷，也沒有獎勵。'
    :'大家先離開陷阱，回到探索地圖。沒有受傷，也沒有獎勵；陷阱還在原地，之後回來還會遇到。');}]);
 if(!node.scouted){
  buttons.push(['偵查機關（70% 解除／30% 全隊扣 5% HP）',
   ()=>{if(Math.random()<.7){node.scouted='ok';sfx('happy')}
    else{node.scouted='fail';hurtPartyPercent(.05);sfx('hurt')}
    trapScene(node);}]);
 }
 if(node.scouted==='ok'){
  // 已解除：安全通過領獎勵離開，不出現硬闖/繞路
  buttons.unshift([`安全通過，領獎勵離開（+${bypassGold} G・經驗 +${4+d}）`,
   ()=>{gainGold(bypassGold);const expR=gainExp(4+d);sfx('chest',1);
    finishNode(node,meta.name,
     `機關已經解除，大家安全通過，還撿到 ${bypassGold} G。\n${expText(expR)}`);}]);
 }else buttons.push(
   [`硬闖（${chance}% 成功拿 ${lootGold} G＋素材）`,
    ()=>{if(Math.random()*100<chance){
      gainGold(lootGold);
      const keys=unlockedMatKeys(),key=keys[rnd(0,keys.length-1)];
      addMaterial(key,2);const expR=gainExp(8+2*d);sfx('chest',1);
      finishNode(node,meta.name,
       `硬闖成功！大家閃過機關，拿到金幣 ${lootGold} G 和${MATERIALS[key].name} ×2。\n${expText(expR)}${pendingNote()}`);
     }else{
      const amounts=hurtPartyPercent(failPct);const expR=gainExp(4);sfx('hurt');
      finishNode(node,meta.name,
       `機關觸發了！全隊各扣 ${Math.round(failPct*100)}% HP 上限（${amounts.join('、')} HP；HP 至少保留 1，沒有人倒下），陷阱也用完了，沒有獎勵。\n${expText(expR)}`);
     }}],
   [`繞路（安全，MP -2・+${bypassGold} G）`,
    ()=>{drainPartyMp(2);gainGold(bypassGold);const expR=gainExp(4+d);
     finishNode(node,meta.name,
      `大家貼著牆慢慢繞過去，撿到 ${bypassGold} G，全隊 MP -2，沒有受傷。\n${expText(expR)}`);},true]);
 eventDialogue(meta.name,
  node.scouted==='ok'
   ?`${meta.desc}\n${scoutText}${leaveLine}`
   :`${meta.desc}\n${scoutText}${leaveLine}\n硬闖：${chance}% 成功，拿到金幣 ${lootGold} G＋素材 ×2＋經驗 +${8+2*d}；失敗全隊各扣 ${Math.round(failPct*100)}% HP 上限（不會倒下，HP 至少保留 1），沒有獎勵。\n繞路：安全通過，全隊 MP -2，拿到 ${bypassGold} G＋經驗 +${4+d}。`,
  buttons,'trap',node);
}

// ===== 謎題節點：料理/怪物知識選擇題 =====
const PUZZLES=[
 {q:'夜翼莓果派需要哪種主食材？',opts:['夜翼莓果','紫晶菇','洞窟蟹肉'],a:0,why:'夜翼莓果派需要夜翼莓果＋任意 1 份食材。'},
 {q:'哪隻魔物會掉星光蜂蜜？',opts:['冰晶狐','蜂蜜熊','紫翼蝙蝠'],a:1,why:'蜂蜜熊掉星光蜂蜜，冰晶狐掉冰晶薄荷。'},
 {q:'特製餐點加入什麼，客人吃到才會加聲望？',opts:['普通食材','治療藥草','罕見食材（黃色稀有以上）'],a:2,why:'特製要加入罕見食材（黃色稀有以上），一般餐點只得金錢。'},
 {q:'全滅的時候會失去什麼？',opts:['本趟戰利品','身上已裝備的裝備','等級'],a:0,why:'全滅失去本趟戰利品；已裝備的裝備和等級都保留，主動撤退則全部保留。'},
 {q:'冰晶狐會掉什麼食材？',opts:['星光蜂蜜','紫晶菇','冰晶薄荷'],a:2,why:'冰晶狐掉冰晶薄荷，可以做冰晶薄荷聖代。'},
 {q:'營火料理的主要效果是什麼？',opts:['直接下樓','回復 HP/MP 並加攻擊','賣掉裝備'],a:1,why:'營火料理回復全員 HP/MP，還會加攻擊。'},
 {q:'香煎紫晶菇排需要哪種主食材？',opts:['熾心辣椒','紫晶菇','夜翼莓果'],a:1,why:'香煎紫晶菇排需要紫晶菇＋任意 1 份食材。'},
 {q:'骷髏廚師通常守在哪裡？',opts:['橡木酒館','餐廳櫃檯','每 3 層的守護者位置'],a:2,why:'每 3 層有守護者守著往下樓梯和寶箱，骷髏廚師是其中之一。'},
 {q:'三合一合成失敗會怎樣？',opts:['三件裝備全部消失','只扣一點金幣','變成傳奇裝備'],a:0,why:'合成失敗三件裝備全部消失，所以成功率要看清楚再賭。'},
 {q:'洞窟螃蟹會掉什麼食材？',opts:['洞窟蟹肉','熾心晶鹽','史萊姆果凍'],a:0,why:'洞窟螃蟹掉洞窟蟹肉，可以做洞窟蟹肉燉飯。'},
 {q:'星塵燉鍋需要什麼？',opts:['只要治療藥草','稀有以上食材 1 份＋任意 1 份','只要金幣'],a:1,why:'星塵燉鍋需要稀有以上食材 1 份＋任意 1 份，售價更高。'},
 {q:'熾心辣椒燉鍋需要哪種主食材？',opts:['星光蜂蜜','冰晶薄荷','熾心辣椒'],a:2,why:'熾心辣椒燉鍋需要熾心辣椒＋任意 1 份食材。'},
 {q:'B9 櫻花溫泉洞的櫻糰兔會掉什麼食材？',opts:['櫻花蜜桃','龍焰番茄','天空茶葉'],a:0,why:'櫻糰兔掉櫻花蜜桃，可以做櫻花蜜桃塔。'},
 {q:'深廚套裝要去哪裡掉？',opts:['B1 寶箱','B9 以後深層寶箱與守護者','酒館刷新'],a:1,why:'深廚套裝是 B9 以後深層才掉的套裝，湊 2 件、3 件有效果。'},
 {q:'料理熟練度累積起來有什麼用？',opts:['解鎖新食譜＋售價加成','讓怪物變弱','換酒館夥伴'],a:0,why:'熟練度累積解鎖新食譜，每 10 點料理售價 +2%（上限 +20%）。接待客人、全隊料理、流浪廚師進修都會增加。'},
 {q:'B13 翡翠竹林洞的竹筍貓熊會掉什麼食材？',opts:['星夜葡萄','翡翠竹筍','熔岩起司'],a:1,why:'竹筍貓熊掉翡翠竹筍，可以做竹筒貓熊飯。'},
 {q:'月廚套裝要去哪裡掉？',opts:['B13 以後深層寶箱與守護者','B1 寶箱','餐廳裝潢'],a:0,why:'月廚套裝是 B13 以後深層才掉的套裝，湊 2 件、3 件有效果。'},
 {q:'流浪廚師花 120 G 進修會得到什麼？',opts:['熟練度 +5','治療藥草 +5','直接下樓'],a:0,why:'花 120 G 進修熟練度 +5，給食材換心得熟練度 +3（星塵燉鍋解鎖後）。'},
];
function puzzleScene(node){
 const F=S.floor;F.locked=true;S.scene='dungeon';
 const d=S.depth,pz=PUZZLES[node.puzzleIdx||0];
 const order=node.puzzleOrder||[0,1,2];
 eventStage(`B${d} 石碑謎題`,floorBg(d),'menu_book',null);
 const buttons=order.map((oi,i)=>[
  `${'ABC'[i]}. ${pz.opts[oi]}`,
  ()=>{if(oi===pz.a){
     const g=10+3*d;gainGold(g);gainHerb(1);
     const expR=gainExp(10+2*d);sfx('chest',1);
     finishNode(node,'石碑謎題',
      `答對了！石碑亮起，掉出金幣 ${g} G 和治療藥草 +1（共 ${S.herbs} 份）。\n${pz.why}\n${expText(expR)}`);
    }else{
     drainPartyMp(4);const expR=gainExp(4);sfx('hurt');
     finishNode(node,'石碑謎題',
      `答錯了……石碑噴出冷風，全隊 MP -4。\n正確答案是「${pz.opts[pz.a]}」。${pz.why}\n${expText(expR)}`);
    }}]);
 buttons.push(['先不答，離開（謎題結束）',
  ()=>{node.cleared=true;returnFloor('先不答謎題，繼續探索。')},true]);
 eventDialogue('石碑謎題',
  `石碑上刻著問題，答對有獎勵，答錯小懲罰。\n「${pz.q}」\n答對：金幣 ${10+3*d} G＋治療藥草 +1＋經驗 +${10+2*d}。答錯：全隊 MP -4，經驗 +4。`,
  buttons,'puzzle',node);
}

// ===== 隱藏房間：寶箱或稀有食材 =====
function hiddenScene(node){
 const F=S.floor;F.locked=true;S.scene='dungeon';
 const d=S.depth;
 eventStage(`B${d} 隱藏房間`,floorBg(d),d>=13?'chest_moon':'chest_deep',null,{hidden:true});
 eventDialogue('隱藏房間',
  '裂縫後面是一間小小的隱藏房間，裡面有寶物的氣息。\n進去搜刮：可能是寶箱裝備，也可能是稀有食材。\n先不進去也可以，入口會留在地圖上。',
  [['進去搜刮',()=>{
     if(node.hiddenKind==='chest'){
      chestScene(()=>{node.cleared=true;
       returnFloor('隱藏房間的寶箱開完了，回到探索地圖繼續前進。')});
     }else{
      const pool=ingredientPool(d);
      const base1=pool[rnd(0,pool.length-1)];
      let base2=pool[rnd(0,pool.length-1)];
      if(pool.length>1&&base2.name===base1.name)base2=pool[(pool.indexOf(base2)+1)%pool.length];
      const rare={...base1,...ING_RARITY[2]}; // 保證一份稀有（黃色）
      const rolled=rollIngredient(base2,d);
      S.ingredients.push(rare,rolled);
      const g=10+3*d;gainGold(g);
      const expR=gainExp(8+2*d);sfx('chest',2);
      finishNode(node,'隱藏房間',
       `牆角藏著稀有食材！拿到【${rare.rarity}】${rare.name} 和【${rolled.rarity}】${rolled.name}，還有金幣 ${g} G。\n食材共 ${S.ingredients.length} 份，帶回食堂做特製吧。\n${expText(expR)}`);
     }}],
   ['先不進去（入口留在地圖上）',
    ()=>returnFloor('先不進隱藏房間，入口留在地圖上，隨時可以回來。'),true],
  ],'hidden',node);
}

