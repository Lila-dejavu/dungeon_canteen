/* ===== src/cooking.js ===== */
// ===== 料理模組：食材稀有度擲骰（含保底）/ 營火與餐館料理演出 =====
// 演出共用：cookStage（場景+圍鍋站位+食材托盤）→ animateIntoPot（食材飛入鍋）
//          → dishReveal（成品揭曉，稀有度色框）→ sellEatChoice（賣/吃大按鈕，餐館用）
function rollIngredient(base,depth){
 // 保底：50 抽必出綠（珍稀）以上，200 抽必出傳奇；越深稀有度機率越高
 S.pityIng++;
 const d=Math.max(1,depth||1);
 const weights=[Math.max(35,70-(d-1)*6),20+(d-1)*2,8+(d-1)*2.5,1.8+(d-1)*.7,.2+(d-1)*.25];
 let tier;
 if(S.pityIng>=200)tier=ING_RARITY[4];
 else if(S.pityIng===50)tier=ING_RARITY[3];
 else{let r=Math.random()*weights.reduce((a,w)=>a+w,0);tier=ING_RARITY[0];
  for(let i=0;i<ING_RARITY.length;i++){if(r<weights[i]){tier=ING_RARITY[i];break}r-=weights[i]}}
 if(tier===ING_RARITY[4])S.pityIng=0;
 return {...base,...tier};
}
function dishRarity(ings){ // 成品稀有度 = 用掉食材中最高階
 let best=ING_RARITY[0];
 for(const i of ings){const t=ING_RARITY.find(r=>r.rarity===i.rarity);if(t&&ING_RARITY.indexOf(t)>ING_RARITY.indexOf(best))best=t}
 return best;
}
// 場景：mode='camp' 營火 / 'restaurant' 餐館廚房；useCount 之後的食材標「留餐館」變淡
function cookStage(mode,title,ings,useCount){
 const st=setStage(mode==='camp'?'bg_camp':'cook_restaurant');
 if(mode==='camp')addCampFireFx(st);
 st.style.backgroundPosition=mode==='camp'?'center 56%':'center 62%';
 st.append(el('div','tavernSign',title));
 // 食材托盤（上方一排小卡）
 const tray=el('div','ingTray');
 if(!ings.length)tray.append(el('div','ingEmpty','沒有食材\n用村莊蔬菜代替'));
 ings.slice(0,4).forEach((ing,idx)=>{
  const card=el('div','ingCard'+(idx>=useCount?' keep':''));
  card.style.borderColor=ing.color;card.style.boxShadow=`0 0 10px ${ing.color}77`;
  card.dataset.idx=idx;
  const rn=el('div','ingRarity','◆ '+ing.rarity+' ◆');rn.style.color=ing.color;
  card.append(img(ing.icon),el('div','ingName',ing.name),rn);
  if(idx>=useCount)card.append(el('div','ingKeep','留餐館'));
  tray.append(card);
 });
 st.append(tray);
 // 夥伴圍著鍋站（鍋在畫面中央偏下，左右各兩人，不擋鍋）
 const spots=[{l:'1%',b:'30%',s:66},{r:'1%',b:'30%',s:66},{l:'7%',b:'3%',s:78},{r:'7%',b:'3%',s:78}];
 S.party.forEach((h,i)=>{
  const p=spots[i%4];const im=img(h.sprite,'cookHero',h.hue);
  im.style.width=`min(${p.s}px,22cqh)`;im.style.height=`min(${Math.round(p.s*1.28)}px,28cqh)`;
  im.style.bottom=p.b;if(p.l)im.style.left=p.l;else{im.style.right=p.r;im.style.scale='-1 1'}
  im.style.animationDelay=(i*0.22)+'s';
  st.append(im);
 });
 // 鍋口蒸氣星光層（演出時加強）
 const steam=el('div','steamLayer');steam.id='steamLayer';
 for(let i=0;i<7;i++){const s=el('span','steamPuff','〜');s.style.left=(38+i*4)+'%';s.style.animationDelay=(i*0.45)+'s';steam.append(s)}
 st.append(steam);
 return st;
}
// 食材托盤整組移除（下鍋後不可只淡化，否則結果畫面會殘留幽靈框）
function clearIngTray(){const t=$('stage').querySelector('.ingTray');if(t)t.remove()}
// 食材一張張飛進鍋裡 + 蒸氣爆發；回傳 Promise，演完才揭曉成品
async function animateIntoPot(ings,useCount){
 const st=$('stage');const cards=[...st.querySelectorAll('.ingCard')].slice(0,useCount);
 const sr=st.getBoundingClientRect();
 const potX=sr.width*0.5,potY=sr.height*0.56; // 鍋口位置（兩張背景圖鍋都在中央偏下）
 $('steamLayer')?.classList.add('burst');sfx('sizzle');
 for(const card of cards){
  const r=card.getBoundingClientRect();
  const fly=img(ings[+card.dataset.idx].icon,'flyIng');
  fly.style.left=(r.left-sr.left+r.width/2-26)+'px';fly.style.top=(r.top-sr.top+6)+'px';
  fly.style.borderColor=ings[+card.dataset.idx].color;
  st.append(fly);card.classList.add('used');
  await sleep(60);
  fly.style.transform=`translate(${potX-(r.left-sr.left+r.width/2)}px,${potY-(r.top-sr.top+32)}px) scale(.25) rotate(24deg)`;
  fly.style.opacity='0';
  await sleep(620);
  // 入鍋水花星光
  for(let i=0;i<6;i++){const sp=el('span','splash','');sp.style.left=potX+'px';sp.style.top=potY+'px';
   sp.style.setProperty('--dx',(Math.random()*110-55)+'px');sp.style.setProperty('--dy',(-30-Math.random()*55)+'px');
   sp.style.color=ings[+card.dataset.idx].color;st.append(sp);setTimeout(()=>sp.remove(),900)}
  fly.remove();
 }
 await sleep(650); // 咕嘟咕嘟，蒸氣最盛
 // 演出結束：托盤（含營火留餐館的卡）整組淡出後從 DOM 移除，不留殘影
 const tray=st.querySelector('.ingTray');
 if(tray){tray.classList.add('trayGone');await sleep(280);tray.remove()}
}
// 成品揭曉（v0.6.0 改到下方資訊區）：料理圖完整收在框內，標題、稀有度、
// 料理名、收入/經驗文字和按鈕都在下方同一區，不再大卡蓋住上方舞台
function dishReveal({dish,ings,effectText,buttonLabel,onDone}){
 sfx('dish');
 const tier=dishRarity(ings);
 clearIngTray(); // 保險：揭曉前托盤必須已消失
 $('steamLayer')?.classList.remove('burst');
 const b=$('bottom');b.className='dishBottom';b.replaceChildren();
 const card=el('div','dishCard');card.style.borderColor=tier.color;card.style.boxShadow=`0 0 22px ${tier.color}88,0 8px 20px #000a`;
 const rn=el('span','rarity','◆ '+tier.rarity+' ◆');rn.style.color=tier.color;
 const titleRow=el('div','dishTitleRow');
 titleRow.append(el('span','dishDone',' 料理完成！'),rn);
 const info=el('div','dishInfo');
 info.append(titleRow,el('div','itemName','「'+dish+'」'),el('div','dishEffect',effectText));
 card.append(img(DISH_IMG[dish]||'dish_stew','dishImg'),info);
 const row=el('div','dishBtnRow');
 const btn=el('button','',buttonLabel);
 btn.onclick=()=>{clearIngTray();onDone()};
 row.append(btn);
 b.append(card,row);
}
// 開店經營 vs 全隊吃掉：兩顆大按鈕，各寫清拿到什麼（邏輯在 restaurant.js）
// v0.9.5：開張畫面不放長說明——可愛菜單本真圖按鈕只寫「今日菜單」，
// 點進去選菜，食材庫存/聲望/節日在選菜畫面裡看；下方二選一完整入畫
function sellEatChoice(onOpen,onEat){
 const b=$('bottom');b.className='openBottom';b.replaceChildren();
 const menuBtn=el('button','menuBookBtn');
 menuBtn.setAttribute('aria-label','今日菜單');
 menuBtn.append(img('menu_book'),el('span','menuBookLabel','今日菜單'));
 menuBtn.onclick=onOpen;
 b.append(menuBtn);
 const row=el('div','choiceRow');
 const mk=(cls,title,sub,fn)=>{const btn=el('button','choiceBtn '+cls);
  btn.append(el('span','choiceTitle',title),el('span','choiceSub',sub));btn.onclick=fn;return btn};
 row.append(
  mk('sell',' 開店經營','先設定今日菜單\n客人只點菜單料理',onOpen),
  mk('eat',' 全隊吃掉','回復 40 HP・MP 全滿・明天攻擊 +3\n結束今天 → 隔天',onEat));
 b.append(row);
}
// ===== 營火料理（地下城裡，用 2 份食材回復，其餘留餐館；吃完回到呼叫處）=====
function cookScene(onDone,doneLabel){
 S.scene='cook';
 const use=S.ingredients.slice(0,2);
 cookStage('camp',' 營火料理',S.ingredients,use.length);
 const names=use.map(i=>`【${i.rarity}】${i.name}`).join('＋');
 const next=[doneLabel||'吃飽了，繼續',onDone];
 const cookSpeaker=S.party.some(h=>h.id==='mina')?'米娜的料理時間':'梨亞的料理時間';
 dialogue(cookSpeaker,`把 ${names} 放進鍋裡慢慢燉……${S.ingredients.length>2?'剩下的食材留回城鎮餐館用。':''}大家圍著營火休息一下吧。`,[
  ['放入鍋中料理！',async()=>{
    dialogue(cookSpeaker,'食材下鍋囉……咕嘟咕嘟，香味飄出來了！',[]);
    await animateIntoPot(S.ingredients,use.length);
    const n=use.length;S.ingredients=S.ingredients.slice(n);
    const heal=n>=2?30:20,buff=n>=2?2:1;
    S.buffAtk=Math.max(S.buffAtk||0,buff); // 當日增益不疊加，取較高
    S.party.forEach(h=>{if(h.hp>0){h.hp=Math.min(h.maxHp,h.hp+heal);h.mp=Math.min(h.maxMp,h.mp+8)}});
    const bondNote=gainAffinity(6,'營火料理',cookingTraitExtra(use));
    recordDish(dishForIngredients(use));
    renderParty();
    dishReveal({dish:dishForIngredients(use),ings:use,
     effectText:`全員回復 ${heal} HP、8 MP，今日攻擊增益 +${S.buffAtk}（只限今天、不疊加）！${bondNote?'\n'+bondNote:''}`,
     buttonLabel:next[0],onDone:()=>showBondScenes(next[1])});
  }],
  ['先不料理',next[1],true],
 ]);
}

