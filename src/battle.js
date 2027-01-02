/* ===== src/battle.js ===== */
// ===== 戰鬥模組：回合制（速度決定行動順序）=====
let B=null;
function startBattle(foesOverride,isBoss,nodeId,opts){
 S.scene='battle';
 const foes=foesOverride||floorMonsters(S.depth);
 const boss=isBoss!=null?isBoss:isBossFloor(S.depth);
 const mini=!!(opts&&opts.mini);
 const gateFoe=foes[0];
 const weakNote=gateFoe&&gateFoe.weak?`弱點${WEAKNESS[gateFoe.weak].label}（弱點料理可用${gateFoe.dishIng||WEAKNESS[gateFoe.weak].ing}）`:'';
 B={depth:S.depth,boss,mini,nodeId:nodeId!=null?nodeId:null,foes,target:0,turn:0,order:S.party.map((h,i)=>i).sort((a,b)=>S.party[b].spd-S.party[a].spd),actions:[],lastRoundActions:null,bondRescueUsed:false,busy:false,healPick:null,
  log:(opts&&opts.weakDish?`弱點料理「${opts.weakDish}」命中！${gateFoe.name} 開場 HP -15%。`:'')
   +(boss?`B${S.depth} 守護者擋住了往下樓梯和寶箱！${weakNote}打倒牠才能下樓！`
     :mini?`B${S.depth} 小Boss「${gateFoe.name}」守著往下樓梯！${weakNote}打倒牠才能下樓！`
     :`B${S.depth} 魔物出現了！點敵人可以換攻擊目標。`)};
 S.party.forEach(h=>h.defending=false);
 drawBattle();battlePrompt();
}
function drawBattle(){
 const st=setStage(floorBg(B.depth));st.onclick=null;addDepthTint(st);
 st.append(el('div','objective',B.boss?`B${B.depth} ${floorTheme(B.depth).name}・守護者戰`:B.mini?`B${B.depth} ${floorTheme(B.depth).name}・小Boss戰`:`B${B.depth} ${floorTheme(B.depth).name}`));
 const ew=el('div','enemies');
 B.foes.forEach((f,i)=>{
  const d=el('div','enemy'+(f.boss||f.mini?' boss':'')+(i===B.target&&f.hp>0?' target':'')+(f.hp<=0?' dead':''));
  d.dataset.foe=i;
  d.append(img(f.sprite),el('div','ename',`${f.name} HP ${Math.max(0,f.hp)}/${f.maxHp}${f.def?`・防禦 ${f.def}`:''}${f.weak?'・弱點'+WEAKNESS[f.weak].label:''}`));
  const bar=el('div','ebar');const fill=el('i');fill.style.width=Math.max(0,f.hp/f.maxHp*100)+'%';bar.append(fill);d.append(bar);
  d.onclick=()=>{if(f.hp>0&&!B.busy&&!B.healPick){B.target=i;drawBattle()}};
  ew.append(d);
 });
 st.append(ew);
 const hw=el('div','heroes');
 S.party.forEach((h,i)=>{
  const unit=el('div','heroUnit'+(B.healPick?(h.hp>0?' healTarget':' healDead'):''));unit.dataset.hero=i;
  const im=img(h.sprite,S.active===i&&!B.healPick?'current':'',h.hue);if(h.hp<=0)im.style.opacity=.25;
  unit.append(im,el('div','heroName',h.name));
  if(B.healPick){
   unit.append(el('div','healBadge'+(h.hp>0?'':' dead'),h.hp>0?(healEst(h,B.healPick.amount)>0?`+${healEst(h,B.healPick.amount)} HP`:'HP 已滿 +0'):'倒下・不可復活'));
   if(h.hp>0){unit.setAttribute('role','button');unit.tabIndex=0;
    unit.setAttribute('aria-label',`治癒${h.name}，預估回復 ${healEst(h,B.healPick.amount)} HP`);
    unit.onclick=()=>confirmHealTarget(i);
    unit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();confirmHealTarget(i)}}}
  }
  hw.append(unit);
 });
 st.append(hw);renderParty();
}
function battlePrompt(){
 while(B.turn<B.order.length&&S.party[B.order[B.turn]].hp<=0)B.turn++;
 if(B.turn>=B.order.length){B.healPick=null;resolveRound();return}
 S.active=B.order[B.turn];drawBattle();
 const h=S.party[S.active];const b=$('bottom');b.className='';b.replaceChildren();
 const bar=el('div','battleBar');
 const grid=el('div','grid2');
 if(B.healPick){
  // 單體治癒選目標：點隊友卡或戰場角色；綠色數字是預估回復量；倒下者不可選、不能復活
  const pick=B.healPick,what=pick.action==='heal'?'治療藥草':h.skill.name;
  bar.append(el('span','battleWho',`▼ ${h.name}的${what}（單體 +${pick.amount} HP）`),
   el('span','battleLog','點隊友卡或戰場角色選施放對象（綠色數字是預估回復量）。倒下者不能復活。'));
  b.append(bar);
  const low=S.party.filter(x=>x.hp>0).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0];
  const auto=el('button','',`自動補最低血（${low.name} +${healEst(low,pick.amount)} HP）`);
  auto.onclick=()=>confirmHealTarget(S.party.indexOf(low));
  const cancel=el('button','secondary','↩ 取消，返回指令');
  cancel.onclick=()=>{B.healPick=null;sfx('click');battlePrompt()};
  grid.append(auto,cancel);b.append(grid);
  checkpoint({name:'battle'});return;
 }
 bar.append(el('span','battleWho',`▼ ${h.name}（${h.cls}・速度 ${h.spd}）的行動？`),el('span','battleLog',B.log));
 b.append(bar);
 const add=(label,action,dis)=>{const btn=el('button','',label);btn.disabled=!!dis;btn.onclick=()=>{B.actions.push({hero:S.active,action});B.turn++;battlePrompt()};grid.append(btn)};
 const addHeal=(label,action,amount,dis)=>{const btn=el('button','',label);btn.disabled=!!dis;
  btn.onclick=()=>{B.healPick={action,amount};sfx('click');battlePrompt()};grid.append(btn)};
 add(' 攻擊','attack');
 const sk=skillOf(h);
 if(sk.type==='heal')addHeal(`${sk.name}・單體 +${sk.amount} HP（MP ${sk.mp}）`,'skill',sk.amount,h.mp<sk.mp);
 else add(`${sk.name}・倍率×${sk.mult.toFixed(2)}（MP ${sk.mp}）`,'skill',h.mp<sk.mp);
 const herbAmt=32+(h.trait==='herb'?8:0);
 addHeal(`治療藥草・單體 +${herbAmt} HP${h.trait==='herb'?'（懂藥草+8）':''}（×${S.herbs}）`,'heal',herbAmt,S.herbs<=0);
 add(' 防禦','defend');
 if(B.actions.length){
  const undo=el('button','secondary wide','↩ 重選上一步');
  undo.onclick=()=>{const prev=B.actions.pop();if(prev){const idx=B.order.indexOf(prev.hero);if(idx>=0)B.turn=idx}sfx('click');battlePrompt()};
  grid.append(undo);
 }else if(B.turn===0){
  const qRow=el('div','battleQuickRow');
  if(B.lastRoundActions&&B.lastRoundActions.length){
   const rep=el('button','secondary',T('battleRepeat'));
   rep.onclick=()=>{
    let herbsLeft=S.herbs;
    const queued=[];
    for(const idx of B.order){
     const ally=S.party[idx];if(!ally||ally.hp<=0)continue;
     const prev=B.lastRoundActions.find(a=>a.hero===idx);
     if(!prev){queued.push({hero:idx,action:'attack'});continue}
     if(prev.action==='skill'){
      const sk=skillOf(ally);
      if(ally.mp>=sk.mp){
       if(sk.type==='heal'){
        const low=S.party.filter(x=>x.hp>0).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0];
        queued.push({hero:idx,action:'skill',target:S.party.indexOf(low)});
       }else queued.push({hero:idx,action:'skill'});
      }else queued.push({hero:idx,action:'attack'});
     }else if(prev.action==='heal'){
      if(herbsLeft>0){herbsLeft--;
       const low=S.party.filter(x=>x.hp>0).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0];
       queued.push({hero:idx,action:'heal',target:S.party.indexOf(low)});
      }else queued.push({hero:idx,action:'attack'});
     }else queued.push({hero:idx,action:prev.action});
    }
    B.actions=queued;sfx('click');resolveRound();
   };
   qRow.append(rep);
  }
  const lowHp=S.party.some(x=>x.hp>0&&x.hp/x.maxHp<0.35);
  const autoBlocked=B.boss||B.mini||lowHp;
  const quick=el('button','secondary',autoBlocked
   ?T('battleQuickOff',{reason:B.boss||B.mini?'Boss戰停用':'隊員殘血停用',reasonFr:B.boss||B.mini?'Boss':'PV bas'})
   :T('battleQuick'));
  quick.disabled=autoBlocked;
  quick.onclick=()=>{
   B.actions=B.order.filter(idx=>S.party[idx]&&S.party[idx].hp>0).map(idx=>({hero:idx,action:'attack'}));
   sfx('click');resolveRound();
  };
  qRow.append(quick);
  grid.append(qRow);
 }
 b.append(grid);
 checkpoint({name:'battle'});
}
function confirmHealTarget(i){
 if(!B||!B.healPick||!S.party[i]||S.party[i].hp<=0)return; // 倒下者不可選、不能復活
 B.actions.push({hero:S.active,action:B.healPick.action,target:i});
 B.healPick=null;B.turn++;sfx('click');battlePrompt();
}
function floatText(text,color){
 const st=$('stage');const f=el('div','float',text);f.style.color=color||'#ffd94d';
 f.style.left='50%';f.style.top='38%';st.append(f);setTimeout(()=>f.remove(),950);
}
// 傷害/回復數字跳在目標頭上，不再隨機飄
function floatAtTarget(text,color,targetEl){
 const st=$('stage');if(!targetEl){floatText(text,color);return}
 const sr=st.getBoundingClientRect(),r=targetEl.getBoundingClientRect();
 const f=el('div','float atTarget',text);f.style.color=color||'#ffd94d';
 f.style.left=Math.max(46,Math.min(sr.width-46,r.left-sr.left+r.width/2))+'px';f.style.top=(r.top-sr.top+2)+'px';
 st.append(f);setTimeout(()=>f.remove(),980);
}
function animateBar(fill,fromPct){
 if(!fill||fromPct==null)return;
 const toPct=fill.style.width;
 fill.style.width=fromPct+'%';void fill.offsetWidth;fill.style.width=toPct;
}
// 受擊演出：攻擊者往目標衝、目標閃紅抖動＋紅圈＋、數字在目標頭上、角色卡同步閃紅、血條動畫扣減
function presentHit(o){
 const st=$('stage');
 const atk=o.attackerSel?st.querySelector(o.attackerSel):null;
 const tgt=o.targetSel?st.querySelector(o.targetSel):null;
 if(atk&&tgt){
  const ar=atk.getBoundingClientRect(),tr=tgt.getBoundingClientRect();
  const dx=Math.max(-48,Math.min(48,(tr.left+tr.width/2)-(ar.left+ar.width/2)));
  atk.style.setProperty('--lx',dx+'px');
  atk.classList.add(o.lungeDown?'lungeDown':'lungeUp');
 }
 if(tgt){
  tgt.classList.add('hitFx');
  const ring=el('span','hitRing'),burst=el('span','hitBurst','');
  tgt.append(ring,burst);setTimeout(()=>{ring.remove();burst.remove()},650);
 }
 floatAtTarget('-'+o.dmg,o.color||'#ff5252',tgt);
 if(o.heroIdx!=null){
  const card=document.querySelector(`#party .slot[data-hero="${o.heroIdx}"]`);
  if(card)card.classList.add('hitCard');
 }
 animateBar(o.barSel?document.querySelector(o.barSel):null,o.fromPct);
}
function presentHeal(heroIdx,amt,fromPct){
 const st=$('stage'),tgt=st.querySelector(`.heroUnit[data-hero="${heroIdx}"]`);
 if(tgt)tgt.classList.add('healFx');
 floatAtTarget('+'+amt,'#7CFC98',tgt);
 const card=document.querySelector(`#party .slot[data-hero="${heroIdx}"]`);
 if(card)card.classList.add('healCard');
 animateBar(document.querySelector(`#party .slot[data-hero="${heroIdx}"] .bar.hp i`),fromPct);
}
function presentDefend(heroIdx){
 const st=$('stage'),tgt=st.querySelector(`.heroUnit[data-hero="${heroIdx}"]`);
 if(tgt)tgt.classList.add('defendFx');
 floatAtTarget('','#9be1ff',tgt);
}
async function resolveRound(){
 B.busy=true;B.healPick=null;S.active=-1;
 B.lastRoundActions=B.actions.map(a=>({...a}));
 const bondHearts=h=>h&&h.id!=='liya'?heartsCount((S.affinity&&S.affinity[h.id])||h.affinity||0):0;
 const tryBondRescue=async(t)=>{
  if(!t||t.hp<=0||t.hp/t.maxHp>=0.35||B.bondRescueUsed)return;
  const healer=S.party.find(x=>x!==t&&x.hp>0&&isHealerCls(x.cls)&&bondHearts(x)>=3);
  if(!healer)return;
  B.bondRescueUsed=true;
  const fromPct=t.hp/t.maxHp*100,heroIdx=S.party.indexOf(t);
  const amt=Math.min(Math.max(12,Math.round(t.maxHp*0.22)),t.maxHp-t.hp);
  if(amt<=0)return;
  t.hp+=amt;sfx('heal');
  B.log=T('bondRescue',{healer:healer.name,target:t.name,amt});
  drawBattle();$('bottom').replaceChildren(el('div','battleBar solo',B.log));
  presentHeal(heroIdx,amt,fromPct);
  await sleep(600);
 };
 // 速度順序：比最慢隊員快的敵人先手，其餘敵人在隊員行動後攻擊（原型簡化）
 const slowSpd=Math.min(...S.party.filter(h=>h.hp>0).map(h=>h.spd));
 for(const foe of B.foes.filter(f=>f.hp>0&&f.spd>slowSpd)){
  const alive=S.party.filter(h=>h.hp>0);if(!alive.length)break;
  const t=alive[rnd(0,alive.length-1)];ensureGear(t);
  const rawDmg=Math.round(foe.atk*rnd(85,115)/100);
  const dmg=Math.max(1,Math.round(rawDmg*40/(40+(t.def||0))));
  const fromPct=t.hp/t.maxHp*100,heroIdx=S.party.indexOf(t),foeIdx=B.foes.indexOf(foe);
  t.hp=Math.max(0,t.hp-dmg);sfx('hurt');B.log=`${foe.name} 速度快，先手攻擊 ${t.name}，造成 ${dmg} 傷害！${t.def?`（防禦 ${t.def} 減傷 ${rawDmg-dmg}）`:''}`;
  drawBattle();$('bottom').replaceChildren(el('div','battleBar solo',B.log));
  presentHit({attackerSel:`.enemy[data-foe="${foeIdx}"]`,targetSel:`.heroUnit[data-hero="${heroIdx}"]`,
   dmg,lungeDown:true,heroIdx,fromPct,barSel:`#party .slot[data-hero="${heroIdx}"] .bar.hp i`});
  await sleep(800);
  await tryBondRescue(t);
 }
 const b=$('bottom');b.replaceChildren(el('div','battleBar solo','回合進行中……'));
 for(const act of B.actions){
  const h=S.party[act.hero];if(h.hp<=0)continue;
  if(B.foes[B.target].hp<=0)B.target=B.foes.findIndex(f=>f.hp>0);
  if(B.target<0)break;
  const foe=B.foes[B.target];let fx=null;
  if(act.action==='defend'){h.defending=true;B.log=`${h.name} 採取防禦姿勢。`;
   fx=()=>presentDefend(act.hero);}
  else if(act.action==='heal'||(act.action==='skill'&&h.skill.type==='heal')){
   const isHerb=act.action==='heal';
   const sk=skillOf(h);
   if(isHerb){S.herbs--;if(S.runLoot)S.runLoot.herbUsed++}else h.mp-=sk.mp;
   const chosen=act.target!=null?S.party[act.target]:null;
   const redirected=!(chosen&&chosen.hp>0);
   const t=redirected?S.party.filter(x=>x.hp>0).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0]:chosen;
   const fromPct=t.hp/t.maxHp*100,heroIdx=S.party.indexOf(t);
   const amt=Math.min(isHerb?32+(h.trait==='herb'?8:0):sk.amount,t.maxHp-t.hp);t.hp+=amt;sfx('heal');
   let mpNote='';if(!isHerb&&sk.extraMp>0){const mpGain=Math.min(sk.extraMp,t.maxMp-t.mp);t.mp+=mpGain;if(mpGain>0)mpNote=`（${sk.name}追加：${t.name}額外回復 ${mpGain} MP）`}
   B.log=(isHerb?`${h.name} 使用回復藥草，${t.name} 回復 ${amt} HP！`:`${h.name} 施展${h.skill.name}，${t.name} 回復 ${amt} HP！`)+mpNote+(redirected&&act.target!=null?'（原目標倒下，改補最低血）':'');
   fx=()=>presentHeal(heroIdx,amt,fromPct);
  }else{
   let mult=1,label='攻擊',mpNote='',weakHit=false;
   if(act.action==='skill'){const sk=skillOf(h);h.mp-=sk.mp;mult=sk.mult;label=sk.name;
    if(foe.weak&&WEAKNESS[foe.weak].skillHero===h.id){mult*=1.4;weakHit=true} // 弱點技能命中：傷害×1.4，明示在戰鬥訊息
    if(sk.extraMp>0){const mpGain=Math.min(sk.extraMp,h.maxMp-h.mp);h.mp+=mpGain;
     if(mpGain>0)mpNote=`（${sk.name}追加：${h.name}回復 ${mpGain} MP）`}}
   const rawDmg=Math.max(1,Math.round((h.atk+(S.buffAtk||0)+affinityBonus(h))*mult*rnd(88,112)/100));
   const dmg=Math.max(1,Math.round(rawDmg*40/(40+(foe.def||0)))); // v1.2.3 守護者/小Boss 防禦減傷
   const fromPct=Math.max(0,foe.hp)/foe.maxHp*100,foeIdx=B.target;
   foe.hp-=dmg;sfx(act.action==='skill'?'skill':'attack');B.log=`${h.name} 的${label}！${foe.name} 受到 ${dmg} 傷害！${foe.def?`（防禦 ${foe.def} 減傷 ${rawDmg-dmg}）`:''}${weakHit?'（弱點命中！傷害×1.4）':''}`+mpNote;
   if(h.starSword){h.mp=Math.min(h.maxMp,h.mp+2)}
   fx=()=>presentHit({attackerSel:`.heroUnit[data-hero="${act.hero}"]`,targetSel:`.enemy[data-foe="${foeIdx}"]`,
    dmg,color:'#ffd94d',fromPct,barSel:`.enemy[data-foe="${foeIdx}"] .ebar i`});
  }
  drawBattle();b.replaceChildren(el('div','battleBar solo',B.log));
  if(fx)fx();
  await sleep(800);
  // v1.4.0 好感 3♥～5♥ 羈絆追擊（隊友普攻/傷害技後機率補刀）
  if(foe.hp>0&&(act.action==='attack'||(act.action==='skill'&&h.skill.type!=='heal'))){
   const bonded=S.party.filter((x,xi)=>xi!==act.hero&&x.hp>0&&bondHearts(x)>=3);
   if(bonded.length){
    const ally=bonded[rnd(0,bonded.length-1)],ht=bondHearts(ally);
    const chance=ht>=5?0.45:ht>=4?0.32:0.22;
    if(Math.random()<chance){
     const allyIdx=S.party.indexOf(ally),foeIdx=B.target;
     const rawF=Math.max(1,Math.round((ally.atk+(S.buffAtk||0)+affinityBonus(ally))*0.48));
     const dmgF=Math.max(1,Math.round(rawF*40/(40+(foe.def||0))));
     const fromF=Math.max(0,foe.hp)/foe.maxHp*100;
     foe.hp-=dmgF;sfx('attack');
     B.log=T('bondFollowUp',{ally:ally.name,foe:foe.name,dmg:dmgF});
     drawBattle();b.replaceChildren(el('div','battleBar solo',B.log));
     presentHit({attackerSel:`.heroUnit[data-hero="${allyIdx}"]`,targetSel:`.enemy[data-foe="${foeIdx}"]`,
      dmg:dmgF,color:'#ff9be1',fromPct:fromF,barSel:`.enemy[data-foe="${foeIdx}"] .ebar i`});
     await sleep(600);
    }
   }
  }
  if(B.foes.every(f=>f.hp<=0))break;
 }
 if(B.foes.every(f=>f.hp<=0)){winBattle();return}
 for(const foe of B.foes){
  if(foe.hp<=0||foe.spd>slowSpd)continue;
  const alive=S.party.filter(h=>h.hp>0);if(!alive.length)break;
  const t=alive[rnd(0,alive.length-1)];ensureGear(t);
  const rawDmg=Math.round(foe.atk*rnd(85,115)/100);
  let dmg=Math.max(1,Math.round(rawDmg*40/(40+(t.def||0))));if(t.defending)dmg=Math.ceil(dmg/2);
  const fromPct=t.hp/t.maxHp*100,heroIdx=S.party.indexOf(t),foeIdx=B.foes.indexOf(foe);
  t.hp=Math.max(0,t.hp-dmg);sfx('hurt');B.log=`${foe.name} 攻擊 ${t.name}，造成 ${dmg} 傷害！${t.def?`（防禦 ${t.def} 減傷）`:''}${t.defending?'（防禦姿勢減半）':''}`;
  drawBattle();b.replaceChildren(el('div','battleBar solo',B.log));
  presentHit({attackerSel:`.enemy[data-foe="${foeIdx}"]`,targetSel:`.heroUnit[data-hero="${heroIdx}"]`,
   dmg,lungeDown:true,heroIdx,fromPct,barSel:`#party .slot[data-hero="${heroIdx}"] .bar.hp i`});
  await sleep(800);
  await tryBondRescue(t);
 }
 S.party.forEach(h=>h.defending=false);
 if(S.party.every(h=>h.hp<=0)){loseBattle();return}
 B.turn=0;B.actions=[];B.busy=false;battlePrompt();
}
function winBattle(){
 sfx('victory');
 const d=B.depth,boss=B.boss,mini=B.mini;
 const goldBefore=S.gold;
 const gold=10+5*d+(boss?20:mini?5:0)+(d>=9?(d-8)*3:0); // v1.2.3 戰鬥金幣下修並確實入帳
 S.gold+=gold;addRunGold(gold);
 const goldAfterBattle=S.gold;
 let drops,exclusiveNote='',exIng=null;
 if(boss||mini){
  const info=GATE_INFO[B.foes[0].mat];
  drops=boss?floorDrops(d,B.foes).map(base=>rollIngredient(base,d)):[];
  if(info.dropEquip){
   const it=makeGateEquip(info,d);trackRunItem(it);const inBag=addItemToBag(it);
   exclusiveNote=`\n 專屬裝備「${itemDisplayName(it)}」【${it.rarity}】${statText(it)}（${inBag?'已進背包':'背包滿，暫放戰利品袋'}）`;
  }
  if(info.dropIng){
   const ex=rollIngredient({...info.dropIng},d);exIng=ex;drops.push(ex);
   exclusiveNote+=`｜專屬【${ex.rarity}】${ex.name}`;
  }
 }else drops=B.foes.map(f=>({...f.drop})).map(base=>rollIngredient(base,d));
 const matDrops=B.foes.map(f=>({key:f.mat,count:boss?3:mini?2:1}));
 matDrops.forEach(m=>addMaterial(m.key,m.count));
 if(S.floor&&B.nodeId!=null&&S.floor.nodes[B.nodeId])S.floor.nodes[B.nodeId].cleared=true;
 const crackNote=B.nodeId!=null?revealHidden(B.nodeId):'';
 S.ingredients.push(...drops);
 S.maxDepth=Math.max(S.maxDepth,d);
 const col=ensureCollection();
 col.battlesWon++;if(boss||mini)col.bossWon++;
 col.deepest=Math.max(col.deepest||0,d);
 B.foes.forEach(f=>{col.monsters[f.mat]=(col.monsters[f.mat]||0)+1});
 const achNotes=checkAchievements(true);
 const chiefNotes=typeof recordChiefBountyKill==='function'?recordChiefBountyKill(B.foes,d,boss):[];
 const expGain=B.foes.reduce((a,f)=>a+(f.exp||7),0);
 const bondNote=gainAffinity(3,'一起冒險');
 const expR=gainExp(expGain); // Boss 給大量經驗，走同一套門檻，不再直接升一級
 S.active=-1;renderParty();drawBattle();
 // v0.9.2 結算精簡：金幣・經驗・好感合併一行，掉落一行，裂縫一行
 const head=boss?`B${d} 守護者倒下！`:mini?`B${d} 小Boss倒下，樓梯開了！`:`B${d} 勝利！`;
 const loot=[drops.filter(x=>x!==exIng).length?`食材 ${drops.filter(x=>x!==exIng).map(x=>`【${x.rarity}】${x.name}`).join('、')}`:'',
  `素材 ${matDrops.map(m=>`${MATERIALS[m.key].name}×${m.count}`).join('、')}`].filter(Boolean).join('｜');
 const msg=`${head}金幣 ${goldBefore} → ${S.gold} G（戰鬥 +${gold} G${S.gold>goldAfterBattle?`・成就 +${S.gold-goldAfterBattle} G`:''}）・經驗 +${expR.gained}（${S.exp}/${expNeed(S.party[0].lv)}）${bondNote?'・'+bondNote:''}${expR.leveled?`LEVEL UP Lv.${expR.toLv}！\n${levelGainText(expR)}`:''}${achNotes.length?'\n '+achNotes.join('、'):''}${chiefNotes.length?'\n '+chiefNotes.join('｜'):''}`
  +`\n ${loot}${exIng?exclusiveNote:''}${pendingNote()}`
  +(exIng?'':exclusiveNote)
  +(crackNote?'\n'+crackNote:'');
 if(boss){
  const back=()=>returnFloor(msg);
  dialogue('戰鬥勝利！',msg+'\n 守護者身後有寶箱！',[
   ['前往寶箱',()=>chestScene(back)],
   ['先營火料理回復',()=>cookScene(()=>chestScene(back),'吃飽了，前往寶箱'),true,S.ingredients.length<1],
  ]);
  checkpoint({name:'bossWin',msg});
 }else returnFloor(msg);
}
function loseBattle(){
 S.active=-1;
 const lost=applyWipeLoss(); // 本趟戰利品全失；出發前原有財產、已裝備裝備、等級保留
 drawBattle();renderParty();
 dialogue('梨亞',`嗚……B${B.depth} 的怪物太強了，全隊倒下了……\n村裡的人把我們送回鎮上，但本趟帶不回任何東西了：\n${lost.lines.length?lost.lines.map(x=>'・'+x).join('\n'):'・本趟還沒拿到戰利品，沒有損失。'}\n出發前原有的金幣 ${lost.goldStart} G、背包物品、身上已裝備的裝備和等級都還在。先回食堂休息吧。`,
  [['回鎮上・食堂結算',()=>{
    S.party.forEach(h=>{h.hp=Math.max(1,Math.round(h.maxHp*.3));h.mp=Math.round(h.maxMp*.5)});
    S.inDungeon=false;S.returnedToday=true;S.floor=null;renderParty();returnTown('wipe');
  }]]);
 checkpoint({name:'wipe',depth:B.depth,lines:lost.lines,goldStart:lost.goldStart});
}

