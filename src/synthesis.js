/* ===== src/synthesis.js ===== */
// ===== 合成模組（刺激版）：三合一升階 + 素材強化，失敗裝備消失 =====
// 成功率寫死在表裡，畫面顯示與實際擲骰用同一張表，不暗改。
const SYNTH_RATES=[90,75,55,35]; // 白→藍、藍→黃、黃→綠、綠→金
const ENH_RATES=[90,80,65,50,35]; // 強化到 +1、+2、+3、+4、+5
const ENH_COST=[2,3,4,5,6]; // 強化到 +1..+5 需要的素材總數（任意素材）
function fuseFee(tier){return (tier+1)*50} // v1.2.3 合成手續費依稀有度
function enhFee(it){return (it.tier+1)*25+it.plus*25}
function synthesisFee(items){return SYN.mode==='fuse'?fuseFee(items[0].tier):enhFee(items[0])}
let SYN={mode:'fuse',sel:[],enhUid:null,phase:'select',result:null,from:'yard',msg:'',warn:false};
function openSynthesis(from){
 SYN={mode:'fuse',sel:[],enhUid:null,phase:'select',result:null,from:from||'yard',msg:'',warn:false};
 renderSynthesis();
}
function synthTitle(){return SYN.from==='camp'?' 營火合成':' 餐廳後院・合成台'}
function renderSynthesis(){
 const panel=panelShell(synthTitle());
 const head=panel.querySelector('.panelHead');
 if(head){const fi=img('ui_forge_furnace','furnaceIcon');fi.dataset.assetSlot='ui_forge_furnace';head.prepend(fi)} // v1.3.1 毛毛透明底鐵爐插入插槽，54px 顯示取代舊方框圖
 if(SYN.phase==='anim'){const cb=panel.querySelector('.panelHead button');
  if(cb){cb.disabled=true;cb.textContent=' 合成中…'}}
 bagHeader(panel);
 if(SYN.msg)panel.append(el('div','bagMsg'+(SYN.warn?' warn':''),SYN.msg));
 if(SYN.phase==='anim'){renderSynthStage(panel);return}
 if(SYN.phase==='result'){renderSynthStage(panel);checkpoint(panelView('synthesis'));return}
 if(SYN.phase==='confirm'){renderSynthConfirm(panel);checkpoint(panelView('synthesis'));return}
 const tabs=el('div','tabs two');
 [['fuse',' 三合一升階'],['enh',' 素材強化']].forEach(([key,label])=>{
  const b=el('button',SYN.mode===key?'':'off',label);
  b.onclick=()=>{SYN.mode=key;SYN.msg='';renderSynthesis()};tabs.append(b);
 });
 panel.append(tabs);
 if(SYN.mode==='fuse')renderFuseSelect(panel);
 else renderEnhSelect(panel);
 checkpoint(panelView('synthesis'));
}
function furnaceScene(items,label,cls){
 const box=el('div','furnace '+(cls||''));
 box.style.backgroundImage=`url(${DATA.synthesis_yard})`;
 box.append(el('div','furnaceShade'));
 if(cls==='burning'){
  const sp=el('div','sparks');
  for(let i=0;i<14;i++){const s=el('span','','');
   s.style.left=rnd(8,90)+'%';s.style.top=rnd(35,85)+'%';
   s.style.animationDelay=(i*0.09)+'s';s.style.fontSize=rnd(13,24)+'px';sp.append(s)}
  box.append(sp);
 }
 const row=el('div','furnaceItems');
 items.forEach(it=>row.append(itemCard(it,`${it.rarity}\n${statText(it)}`,null,{})));
 box.append(row,el('div','furnaceLabel',label));
 return box;
}
function renderFuseSelect(panel){
 const selItems=SYN.sel.map(uid=>findItem(uid).item).filter(Boolean);
 const selTier=selItems.length?selItems[0].tier:null;
 panel.append(el('div','bagSection',
  `選 3 件同稀有度裝備（已選 ${selItems.length}/3）${selTier!=null?`・${TIER_META[selTier].label}色${TIER_META[selTier].rarity}`:''}`));
 if(selItems.length===3){
  const rate=SYNTH_RATES[selTier];
  panel.append(furnaceScene(selItems,
   `${TIER_META[selTier].label} → ${TIER_META[selTier+1].label}（${TIER_META[selTier+1].rarity}）成功率 ${rate}%・手續費 ${fuseFee(selTier)} G\n失敗三件全部消失！`,''));
 }
 const grid=el('div','bagGrid');
 const candidates=[...S.backpack].sort((a,b)=>a.tier-b.tier||a.plus-b.plus);
 if(!candidates.length)
  grid.append(el('div','bagEmpty','背包裡沒有可合成的裝備。\n開寶箱把裝備放進背包，湊滿 3 件同稀有度就能合成！\n（身上裝備不會被拿去合成）'));
 candidates.forEach(it=>{
  const selected=SYN.sel.includes(it.uid);
  const dim=it.tier>=4||(selTier!=null&&it.tier!==selTier&&!selected);
  grid.append(itemCard(it,
   it.tier>=4?'金色傳奇\n已是最高階':`${it.rarity}・成功率 ${SYNTH_RATES[it.tier]}%\n${statText(it)}`,
   ()=>{
    if(selected)SYN.sel=SYN.sel.filter(u=>u!==it.uid);
    else if(SYN.sel.length<3)SYN.sel.push(it.uid);
    else{SYN.msg='已經選滿 3 件了，先取消一件再換。';SYN.warn=true}
    renderSynthesis();
   },{selected,dim,disabled:dim}));
 });
 const btns=el('div','panelBtns');
 const go=el('button','wide',selItems.length===3
  ?(S.gold>=fuseFee(selTier)?`合成！成功率 ${SYNTH_RATES[selTier]}%・手續費 ${fuseFee(selTier)} G（失敗三件消失）`:`金幣不足（手續費 ${fuseFee(selTier)} G）`)
  :' 選滿 3 件同稀有度才能合成');
 go.disabled=selItems.length!==3||S.gold<fuseFee(selTier);
 go.onclick=()=>{SYN.phase='confirm';SYN.msg='';renderSynthesis()};
 btns.append(go);
 // v1.2.5 選滿就把開始合成鈕放在爐子正下方，不用往下拉；未選滿維持格子下方
 if(selItems.length===3)panel.append(btns,grid);else panel.append(grid,btns);
}
function enhCandidates(){
 const list=S.backpack.map(it=>({item:it,owner:null}));
 S.party.forEach(h=>{ensureGear(h);SLOT_KEYS.forEach(k=>{if(h.gear[k])list.push({item:h.gear[k],owner:h})})});
 return list.sort((a,b)=>a.item.tier-b.item.tier||a.item.plus-b.item.plus);
}
function enhCostPlan(plus){ // 自動用數量最多的素材，預覽會消耗哪些
 let need=ENH_COST[plus];const plan=[];
 const keys=Object.keys(S.materials).filter(k=>S.materials[k]>0)
  .sort((a,b)=>S.materials[b]-S.materials[a]);
 for(const k of keys){
  if(need<=0)break;
  const take=Math.min(need,S.materials[k]);
  plan.push({key:k,count:take});need-=take;
 }
 return need>0?null:plan;
}
function renderEnhSelect(panel){
 const sel=SYN.enhUid!=null?findItem(SYN.enhUid):{item:null,hero:null};
 panel.append(el('div','bagSection',
  `選 1 件裝備強化（素材共 ${totalMaterials()} 個）`));
 if(sel.item){
  const it=sel.item;
  if(it.plus>=5)panel.append(el('div','bagMsg',`「${itemDisplayName(it)}」已經 +5 滿級了！`));
  else{
   const plan=enhCostPlan(it.plus);
   panel.append(furnaceScene([it],
    `強化到 +${it.plus+1}：成功率 ${ENH_RATES[it.plus]}%・手續費 ${enhFee(it)} G\n消耗素材 ${ENH_COST[it.plus]} 個${plan?'（'+plan.map(p=>`${MATERIALS[p.key].name}×${p.count}`).join('、')+'）':'（素材不足！）'}\n失敗裝備消失、素材消耗！`,''));
  }
 }
 const grid=el('div','bagGrid');
 const list=enhCandidates();
 if(!list.length)
  grid.append(el('div','bagEmpty','沒有可強化的裝備。\n開寶箱拿到裝備後，再用魔物掉的素材強化！'));
 list.forEach(({item:it,owner})=>{
  grid.append(itemCard(it,
   `${owner?owner.name+' 裝備中':'背包'}・${it.rarity}\n${it.plus>=5?'+5 滿級':`→ +${it.plus+1} 成功率 ${ENH_RATES[it.plus]}%`}`,
   ()=>{SYN.enhUid=it.uid;SYN.msg='';renderSynthesis()},
   {selected:SYN.enhUid===it.uid,dim:it.plus>=5,disabled:it.plus>=5}));
 });
 const btns=el('div','panelBtns');
 let label=' 選一件裝備才能強化',dis=true;
 if(sel.item&&sel.item.plus<5){
  const plan=enhCostPlan(sel.item.plus);
  label=!plan?`素材不足（需要 ${ENH_COST[sel.item.plus]} 個，現有 ${totalMaterials()} 個）`
   :S.gold<enhFee(sel.item)?`金幣不足（手續費 ${enhFee(sel.item)} G）`
   :`強化到 +${sel.item.plus+1}！成功率 ${ENH_RATES[sel.item.plus]}%・手續費 ${enhFee(sel.item)} G（失敗裝備消失）`;
  dis=!plan||S.gold<enhFee(sel.item);
 }
 const go=el('button','wide',label);go.disabled=dis;
 go.onclick=()=>{SYN.phase='confirm';SYN.msg='';renderSynthesis()};
 btns.append(go);
 if(sel.item&&sel.item.plus<5)panel.append(btns,grid);else panel.append(grid,btns);
}
function renderSynthConfirm(panel){
 let items,rate,headline,detail,rareWarn=false;
 if(SYN.mode==='fuse'){
  items=SYN.sel.map(uid=>findItem(uid).item).filter(Boolean);
  const tier=items[0].tier;rate=SYNTH_RATES[tier];
  headline=`三合一：${TIER_META[tier].label}色${TIER_META[tier].rarity} → ${TIER_META[tier+1].label}色${TIER_META[tier+1].rarity}，成功率 ${rate}%`;
  detail=`成功：得到 1 件隨機部位的${TIER_META[tier+1].rarity}裝備（武器/防具/飾品，稀有以上可能帶套裝）。\n手續費 ${fuseFee(tier)} G（成功失敗都收）。\n失敗（${100-rate}%）：${items.map(itemDisplayName).join('、')} 三件全部消失，救不回來！`;
  rareWarn=tier>=2;
 }else{
  const {item:it,hero:owner}=findItem(SYN.enhUid);
  items=[it];rate=ENH_RATES[it.plus];
  const plan=enhCostPlan(it.plus);
  headline=`強化「${itemDisplayName(it)}」→ +${it.plus+1}，成功率 ${rate}%`;
  detail=`成功：${itemDisplayName(it)} 變成 ${it.name} +${it.plus+1}，數值提升。\n手續費 ${enhFee(it)} G（成功失敗都收）。\n消耗素材：${plan.map(p=>`${MATERIALS[p.key].name}×${p.count}`).join('、')}（成功失敗都消耗）。\n失敗（${100-rate}%）：「${itemDisplayName(it)}」消失${owner?`，${owner.name} 就沒有裝備了`:''}，救不回來！`;
  rareWarn=it.tier>=2;
 }
 panel.append(el('div','bagSection',' 合成確認'));
 panel.append(furnaceScene(items,headline,''));
 panel.append(el('div','bagMsg warn',
  (rareWarn?' 這是黃色稀有以上的裝備，消失會很心痛，真的要賭嗎？\n':'')+detail));
 const btns=el('div','panelBtns');
 const fee=synthesisFee(items);
 const yes=el('button','danger wide',S.gold>=fee?`確認合成（成功率 ${rate}%・手續費 ${fee} G，失敗裝備消失）`:`金幣不足（手續費 ${fee} G）`);
 yes.disabled=S.gold<fee;
 yes.onclick=()=>runSynthesis(items,rate);
 const no=el('button','secondary wide','↩ 再想想，先不要');
 no.onclick=()=>{SYN.phase='select';renderSynthesis()};
 btns.append(yes,no);panel.append(btns);
}
function runSynthesis(items,rate){
 const fee=synthesisFee(items);
 if(S.gold<fee){SYN.msg=`金幣不足，手續費需要 ${fee} G。`;SYN.warn=true;SYN.phase='select';renderSynthesis();return}
 S.gold-=fee;addRunGold(-fee);renderParty(); // 營火合成也計入本趟支出，全滅不重複扣
 SYN.phase='anim';SYN.result=null;
 SYN.animItems=items.map(it=>structuredClone(it));
 SYN.animLabel=SYN.mode==='fuse'?'裝備丟進合成爐了……光芒越來越強！':'素材和裝備丟進合成爐了……爐火轟隆作響！';
 renderSynthesis();
 setTimeout(()=>{
  const success=Math.random()*100<rate;
  if(SYN.mode==='fuse'){
   const tier=items[0].tier;
   const lost=items.map(itemDisplayName);
   S.backpack=S.backpack.filter(x=>!SYN.sel.includes(x.uid));
   SYN.sel=[];
   if(success){ensureCollection().synthOk++;
    const got=makeItem(tier+1);
    if(items.every(isRunItem))trackRunItem(got);
    S.backpack.push(got);
    SYN.result={success,items:[got],
     label:`合成成功！得到${got.rarity}${SLOT_META[got.slot].label}「${itemDisplayName(got)}」！`,
     detail:`三件${TIER_META[tier].rarity}裝備融合成「${itemDisplayName(got)}」（${setLineText(got)}・${statText(got)}），已放進背包。`};
   }else{ensureCollection().synthFail++;
    SYN.result={success,items:SYN.animItems,
     label:' 合成失敗……裝備碎裂消失了',
     detail:`爐火爆開，${lost.join('、')} 三件全部消失了。背包剩 ${S.backpack.length} 件裝備。`};
   }
  }else{
   const {item:it,hero:owner}=findItem(SYN.enhUid);
   const plan=enhCostPlan(it.plus);
   plan.forEach(p=>{S.materials[p.key]-=p.count;
    if(S.runLoot)S.runLoot.matConsumed[p.key]=(S.runLoot.matConsumed[p.key]||0)+p.count;
    if(S.materials[p.key]<=0)delete S.materials[p.key]});
   const lostName=itemDisplayName(it);
   if(success){ensureCollection().enhOk++;
    if(owner)applyItemStats(owner,it,-1);
    it.plus++;
    if(owner){applyItemStats(owner,it,1);refreshSetBonus(owner);syncWorn(owner)}
    SYN.result={success,items:[structuredClone(it)],
     label:`強化成功！「${itemDisplayName(it)}」！`,
     detail:`「${lostName}」強化成「${itemDisplayName(it)}」（${statText(it)}）${owner?`，${owner.name} 馬上變強了`:''}。`};
   }else{
    if(owner){ensureGear(owner);owner.gear[it.slot]=null;applyItemStats(owner,it,-1);refreshSetBonus(owner);syncWorn(owner)}
    else S.backpack=S.backpack.filter(x=>x.uid!==it.uid);
    SYN.result={success,items:SYN.animItems,
     label:' 強化失敗……裝備消失了',
     detail:`爐火爆開，「${lostName}」消失了，素材也消耗掉了。${owner?`${owner.name} 現在沒有裝備，記得從背包換一件。`:''}`};
    SYN.enhUid=null;
   }
  }
  const got=collectPending();
  if(got.length)SYN.result.detail+=`\n戰利品袋的 ${got.join('、')} 已收進背包。`;
  const achNotes=checkAchievements(true);
  if(achNotes.length)SYN.result.detail+=`\n ${achNotes.join('、')}`;
  SYN.phase='result';sfx(success?'synthOk':'synthFail');renderParty();
  if($('panelOverlay'))renderSynthesis(); // 面板已被關掉/換場景就不要跳回來蓋住新畫面
 },1700);
}
function renderSynthStage(panel){
 if(SYN.phase==='anim'){
  panel.append(furnaceScene(SYN.animItems||[],SYN.animLabel,'burning'));
  panel.append(el('div','bagMsg',' 合成中……爐火不要熄啊！'));
  return;
 }
 const r=SYN.result;
 panel.append(furnaceScene(r.items,r.label,r.success?'success':'failed'));
 panel.append(el('div','bagMsg'+(r.success?'':' warn'),r.detail+pendingNote()));
 const btns=el('div','panelBtns');
 const again=el('button','',' 繼續合成');
 again.onclick=()=>{SYN.phase='select';SYN.result=null;SYN.msg='';renderSynthesis()};
 const bag=el('button','secondary',' 查看背包');
 bag.onclick=()=>openBackpack('equip');
 const done=el('button','secondary wide','✕ 離開合成台');
 done.onclick=closePanel;
 btns.append(again,bag);
 if(SYN.from==='yard'&&S.party.length<4){
  const goTavern=el('button','wide',' 去橡木酒館招募');
  goTavern.onclick=()=>tavern('老闆娘：歡迎光臨橡木酒館！今天有幾位冒險者在找隊伍喔。');
  btns.append(goTavern);
 }
 btns.append(done);panel.append(btns);
}


