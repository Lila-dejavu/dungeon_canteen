/* ===== src/chest.js ===== */
// ===== 寶箱模組：裝備稀有度 / 開箱 / 裝備 =====
function rollItem(depth){
 // 保底：50 抽必出綠（套裝）以上，200 抽必出傳奇；越深高稀有度機率越高
 S.pityChest++;
 if(S.pityChest>=200){S.pityChest=0;return makeItem(4)}
 if(S.pityChest===50)return makeItem(3);
 const k=Math.max(0,(depth||3)-3);
 const weights=[Math.max(8,30-k*3),35,20+k*2,10+k*1.2,5+k*1.5];
 let r=Math.random()*weights.reduce((a,w)=>a+w,0);
 for(let tier=0;tier<5;tier++){if(r<weights[tier]){if(tier===4)S.pityChest=0;return makeItem(tier)}r-=weights[tier]}
 return makeItem(0);
}
function chestScene(onDone){
 S.scene='chest';S.item=null;S.equipped=false;S.chestGoldTaken=false;S.chestCallback=onDone||null;
 const st=setStage(floorBg(S.depth));addDepthTint(st);
 st.append(el('div','tavernSign',`地下城 B${S.depth}・寶箱`));
 const wrap=el('div','chestWrap');wrap.append(img(S.depth>=13?'chest_moon':S.depth>=9?'chest_deep':'chest'));st.append(wrap); // B9 起深層寶箱換金光寶箱圖
 dialogue('梨亞',`寶箱就在眼前……打開看看吧！（保底進度 ${S.pityChest}/50 綠・${S.pityChest}/200 金）裝備會先讓妳比較，再決定裝備、放進背包或賣掉。`,[['開啟寶箱',()=>openChest(onDone)]]);
 $('bottom').classList.add('chestBottom'); // v0.9.5：底部收緊，舞台留給揭曉框
 checkpoint({name:'chest'});
}
function openChest(onDone,existing){
 const it=existing||rollItem(S.depth);S.item=it;S.chestCallback=onDone||null;
 let gained=0,expR=null;
 classifyItem(it);if(!existing){ensureCollection().chests++;checkAchievements();trackRunItem(it);if(!S.chestGoldTaken){gained=Math.ceil(it.gold/2)+S.depth*3;S.gold+=gained; // v1.2.3 寶箱金幣約砍半
addRunGold(gained);S.chestGoldTaken=true;expR=gainExp(6+2*S.depth);sfx('chest',Math.max(0,TIER_META.findIndex(t=>t.rarity===it.rarity)))}}
 const target=S.party.find(h=>canEquip(it,h))||null;it.targetName=target?target.name:''; // v1.2.3 無符合職業不 fallback，避免裝備消失
 renderParty();
 const st=setStage(floorBg(S.depth));addDepthTint(st);
 st.append(el('div','tavernSign',`地下城 B${S.depth}・寶箱`));
 const wrap=el('div','chestWrap');
 const card=el('div','itemCard');card.style.borderColor=it.color;card.style.boxShadow=`0 0 22px ${it.color}`;
 const icon=img(it.icon);if(it.starSword)icon.style.filter='drop-shadow(0 0 10px #ffb020) saturate(1.5)';
 card.append(icon);
 // v0.9.6：稀有度放名字後面同一行（晨露鈴 ◆稀有），省一行讓屬性完整不被框底切
 const nm=el('div','itemName');nm.style.color=it.color;
 const rar=el('span','rarity',`◆${it.rarity}`);rar.style.color=it.color;
 nm.append(el('span','',itemDisplayName(it)),rar);
 if(target)ensureGear(target);
 const setN=target&&it.setId?(setCountsOfGear(target.gear)[it.setId]||0):0;
 card.append(nm,el('div','itemStats',`${setLineText(it)}・${statText(it)}`),el('div','itemDesc',it.desc),
  el('div','bSub',target?`限職業：${it.forCls.join('、')}・${target.name} ${SLOT_META[it.slot].label}格現在：${target.gear[it.slot]?itemDisplayName(target.gear[it.slot])+'（'+statText(target.gear[it.slot])+'）':'空'}${it.setId?`・${SETS[it.setId].name} ${setN}/3 件`:''}`
   :`限職業：${it.forCls.join('、')}・隊伍沒有可裝職業，先放進背包或賣掉，裝備不會消失。`));
 const legend=el('div','legend');
 legend.innerHTML='<span style="color:#f2f2f2">白・普通</span>　<span style="color:#4da3ff">藍・魔法</span>　<span style="color:#ffe14d">黃・稀有</span>　<span style="color:#3ddc68">綠・套裝</span>　<span style="color:#ffb020">金・傳奇</span>';
 card.append(legend);wrap.append(card);st.append(wrap);
 const done=msg=>{S.item=null;S.chestCallback=null;if(onDone)onDone();else depthChoice(msg)};
 const full=bagFull();
 const equipBlocked=!target||(full&&!!target.gear[it.slot]);
 dialogue('寶箱開啟！',
  `獲得${it.rarity}${SLOT_META[it.slot].label}「${itemDisplayName(it)}」${gained?`，還有 ${gained} G！`:''}${expR?`\n${expText(expR)}`:''}\n背包 ${bagUsed()}/${BAG_CAP} 格${full?'（滿了！先整理背包，或直接裝備／賣掉，寶物不會消失）':''}。要怎麼處理？`,
  [[!target?`隊伍沒有可裝職業（限 ${it.forCls.join('、')}）`
     :equipBlocked?`${SLOT_META[it.slot].icon} 裝備給 ${target.name}（背包滿，舊裝備沒地方放）`
     :`${SLOT_META[it.slot].icon} 裝備給 ${target.name}${target.gear[it.slot]?`（${itemDisplayName(target.gear[it.slot])} 回背包）`:''}`,
    // v1.3.0 Lila：一次點擊就裝備並關窗回地圖。equipToHero 回傳舊裝備（空位時 null），不能拿來判成敗
    ()=>{if(!target||!canEquip(it,target))return;equipToHero(it,target);S.equipped=true;done(`「${itemDisplayName(it)}」裝備給 ${target.name} 了，變強了！${setBadgeText(target)?`${setBadgeText(target)} 效果生效中！`:''}`)},false,equipBlocked],
   [full?' 放進背包（滿了，先整理）':' 放進背包',()=>{
     addItemToBag(it);done(`「${itemDisplayName(it)}」放進背包了，之後慢慢比較換裝。`)},false,full],
   [`賣掉（+${sellValue(it)} G）`,()=>{S.gold+=sellValue(it);addRunGold(sellValue(it));renderParty();
     done(`「${itemDisplayName(it)}」賣掉了，獲得 ${sellValue(it)} G。`)},true],
   ['整理背包',()=>{BAG.returnToChest=true;openBackpack('equip')},true]]);
 $('bottom').classList.add('chestBottom'); // v0.9.5：按鈕改格線收緊，揭曉框標題/裝備名完整在框內
 checkpoint({name:'chestOpen'});
}

