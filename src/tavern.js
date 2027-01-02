/* ===== src/tavern.js ===== */
// ===== 酒館模組：招募 / 刷新夥伴（每日遞增 50/100/200G）=====
function refreshCandidates(){
 ensureDailyEconomy();
 const cost=tavernRefreshCost();
 if(S.gold<cost){tavern(`金幣不夠刷新啦（需要 ${cost} G）……先招募眼前的夥伴，或是之後打倒魔物再賺回來吧。`);return}
 S.gold-=cost;S.tavernRefreshCount++;
 const curIds=S.candidates.filter(Boolean).map(c=>c.id);
 S.candidates=pickCandidates(S.party[0].lv,curIds); // 刷新全換，不會又是同三位
 renderParty();tavern(`收你 ${cost} G！換一批冒險者來啦（保證跟剛才不同人）。下次刷新 ${tavernRefreshCost()} G。`);
}
function reselectParty(){
 ensureDailyEconomy();
 if(S.party.length===1)return;
 const cost=reselectCost();
 if(S.gold<cost){tavern(`重新選擇隊伍需要 ${cost} G，金幣不夠喔。先用目前隊伍出發，或去賺一點再回來。`);return}
 S.gold-=cost;S.reselectCount++;
 const lv=S.party[0].lv,oldLeader=S.party[0];S.party.forEach(syncWorn);
 const leader=attachWorn(makeCandidate(LEADER,lv));
 applyLeaderBuild(leader,oldLeader.sprite,oldLeader.cls,{full:true}); // v1.3.0 重新選隊不洗掉主角外觀/職業
 S.party=[leader];S.candidates=freshCandidates(lv);renderParty();
 tavern(`收你 ${cost} G，好，重新來過。今天的冒險者都在這裡了。夥伴的裝備跟著他們走，下次招募同一位還穿著，不會空空的。重新招募好感不增加。`);
}
function tavern(msg){
 clearPanelOverlay(); // 合成/背包面板若還開著，先關掉，免得蓋住候選夥伴按不到
 S.scene='tavern';const st=setStage('overworld');st.style.backgroundPosition='center 88%';
 st.append(el('div','tavernSign',' 橡木酒館・夥伴招募'));
 const bo=typeof dailyOrderBannerEl==='function'?dailyOrderBannerEl():null;
 if(bo)st.append(bo);
 const wrap=el('div','candidates');
 for(let i=0;i<3;i++){
  const c=S.candidates[i];
  if(!c){wrap.append(el('div','seat','空位\n刷新後會有新夥伴'));continue}
  attachBond(c);ensureGear(c);
  // v1.2.4 卡面只留名字＋等級（人物放大）；職業/個性/好感/數值/技能/裝備點卡進詳情看
  const card=el('div','cand');
  const body=el('div','candBody');body.setAttribute('role','button');body.tabIndex=0;body.setAttribute('aria-label',`看${c.name}詳情`);
  body.append(img(c.sprite,'',c.hue),el('div','cname',c.name),el('div','cclass',`Lv.${c.lv}`),el('div','cHint','點卡看詳情'));
  const btn=el('button','','招募加入');btn.disabled=S.party.length>=4;
  const recruit=()=>{if(!S.candidates[i]||S.party.length>=4)return;
   const joined=attachBond(attachWorn(makeCandidate(POOL.find(p=>p.id===c.id),S.party[0].lv)));S.party.push(joined);S.candidates[i]=null;renderParty();
   tavern((S.party.length>=4?`${c.name}：隊伍到齊了！出發去地下城吧！`:`${c.name}：請多指教！還需要 ${4-S.party.length} 位夥伴。`)+'\n（招募不加好感；好感每日上限 +12）')};
  btn.onclick=e=>{e.stopPropagation();recruit()};
  body.onclick=()=>openHeroDetail(c,{recruit,onBack:()=>{clearPanelOverlay()}}); // 點卡看詳情，招募按按鈕
  body.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openHeroDetail(c,{recruit,onBack:()=>{clearPanelOverlay()}})}};
  card.append(body,btn);wrap.append(card);
 }
 st.append(wrap);
 const full=S.party.length>=4;
 const cleanMsg=String(msg||'').replace(/^老闆娘：/,'');
 dialogue('酒館老闆娘',cleanMsg+`\n點卡看詳情，按「招募加入」邀請。夥伴與梨亞同級（Lv.${S.party[0].lv}），刷新保證全換人。刷新與重新選隊每日遞增收費，好感每日上限 +12。`,[
  [`刷新夥伴（${tavernRefreshCost()} G）`,refreshCandidates,true,S.gold<tavernRefreshCost()||full],
  [`重新選擇隊伍（${reselectCost()} G）`,reselectParty,true,S.party.length===1||S.gold<reselectCost()],
  ['出發冒險！',()=>startMap(),false,!full],
  ['回地圖',()=>startMap(),true],
 ]);
 $('app').classList.add('tavernMode');$('bottom').classList.add('tavernBottom'); // v0.8.1 候選卡完整可見可點的專用版面
 checkpoint({name:'tavern',msg});
 if(S.pendingBondScenes&&S.pendingBondScenes.length)showBondScenes(()=>tavern(msg));
}

