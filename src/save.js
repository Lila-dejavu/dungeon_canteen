/* ===== src/save.js ===== */
// ===== 隨時記憶（v0.5.4）：每個穩定畫面自動存完整狀態，誤按返回再進來不丟進度 =====
// 存法：localStorage 同步寫主存檔（離開瞬間也來得及）＋前一版備份槽，另鏡像一份到 IndexedDB
// （localStorage 被清掉時還能救回）。動畫進行中不存，離開會回到動作前的安全點，不重複領獎。
// 狀態含 Set 與物件共享參照（夥伴裝備、菜單特製食材、客人預留食材、本趟戰利品），
// 用圖編碼保留參照關係，回復後還是同一批物件，不會裝備重複加成或特製份數對不上。
const SAVE_MAIN='dc_save_main_v1',SAVE_BACKUP='dc_save_backup_v1';
let currentView=null,restoring=false,restoreDepth=0,lastSaveBody='',lastFingerprint='',lastToastAt=0,atContinue=false;
function panelView(panel){
 const under=currentView&&currentView.name==='panel'?currentView.under:currentView;
 return {name:'panel',panel,under:under||{name:'tavern',msg:''}};
}
function encGraph(root){
 const seen=new Map();let nextId=1;
 const enc=v=>{
  if(v===null||typeof v==='number'||typeof v==='boolean'||typeof v==='string')return v;
  if(typeof v!=='object')return {__null:1}; // 函式/undefined 不存（callback 回復時重建）
  if(seen.has(v))return {__ref:seen.get(v)};
  const id=nextId++;seen.set(v,id);
  if(Array.isArray(v))return {__id:id,__arr:v.map(enc)};
  if(v instanceof Set)return {__id:id,__set:[...v].map(enc)};
  const o={__id:id};
  for(const k of Object.keys(v)){const x=v[k];
   if(typeof x==='function'||x===undefined)continue;
   o[k]=enc(x)}
  return o;
 };
 return enc(root);
}
function decGraph(root){
 const memo=new Map();
 const dec=v=>{
  if(v===null||typeof v!=='object')return v;
  if(v.__null)return null;
  if(v.__ref!=null)return memo.get(v.__ref);
  let out;
  if(v.__arr){out=[];memo.set(v.__id,out);v.__arr.forEach(x=>out.push(dec(x)));return out}
  if(v.__set){out=new Set();memo.set(v.__id,out);v.__set.forEach(x=>out.add(dec(x)));return out}
  out={};memo.set(v.__id,out);
  for(const k of Object.keys(v)){if(k==='__id')continue;out[k]=dec(v[k])}
  return out;
 };
 return dec(root);
}
function saveChecksum(str){let h=0x811c9dc5;
 for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}
 return h.toString(16)}
function packSave(view){
 const payload={app:'dc',ver:1,gameVer:APP_VERSION,savedAt:Date.now(),view,
  data:encGraph({S,B,R,MENU,BAG,SYN,itemUid,LANG,muted})};
 const body=JSON.stringify(payload);
 const fingerprint=saveChecksum(JSON.stringify(payload.view)+'|'+JSON.stringify(payload.data));
 return {body,fingerprint,stored:JSON.stringify({sum:saveChecksum(body),body})};
}
function unpackSave(stored){
 if(!stored||typeof stored!=='string')return null;
 try{
  const wrap=JSON.parse(stored);
  if(!wrap||saveChecksum(wrap.body)!==wrap.sum)return null;
  const payload=JSON.parse(wrap.body);
  if(!payload||payload.app!=='dc'||!payload.data||!payload.view)return null;
  payload.state=decGraph(payload.data);
  if(!payload.state||!payload.state.S||!Array.isArray(payload.state.S.party))return null;
  return payload;
 }catch(e){return null}
}
// IndexedDB 鏡像（非同步，不擋遊戲；localStorage 是主存）
function idbOpen(){return new Promise((res,rej)=>{
 try{
  const rq=indexedDB.open('dc_save_db',1);
  rq.onupgradeneeded=()=>{rq.result.createObjectStore('kv')};
  rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error);
 }catch(e){rej(e)}
})}
const idbPending={};let idbTimer=null;
function idbPut(key,val){
 idbPending[key]=val;
 if(idbTimer)return;
 idbTimer=setTimeout(()=>{
  idbTimer=null;const entries=Object.entries(idbPending);
  entries.forEach(([k])=>delete idbPending[k]);
  idbOpen().then(db=>new Promise(res=>{
   const tx=db.transaction('kv','readwrite'),store=tx.objectStore('kv');
   entries.forEach(([k,v])=>store.put(v,k));
   tx.oncomplete=()=>{db.close();res()};tx.onerror=()=>{db.close();res()};
  })).catch(()=>{});
 },1200);
}
function idbGet(key){return idbOpen().then(db=>new Promise(res=>{
 const tx=db.transaction('kv','readonly'),rq=tx.objectStore('kv').get(key);
 rq.onsuccess=()=>{db.close();res(rq.result||null)};
 rq.onerror=()=>{db.close();res(null)};
})).catch(()=>null)}
function idbDel(key){idbOpen().then(db=>new Promise(res=>{
 const tx=db.transaction('kv','readwrite');tx.objectStore('kv').delete(key);
 tx.oncomplete=()=>{db.close();res()};tx.onerror=()=>{db.close();res()};
})).catch(()=>{})}
function lsGet(key){try{return localStorage.getItem(key)}catch(e){return null}}
function lsSet(key,val){try{localStorage.setItem(key,val);return true}catch(e){return false}}
function lsDel(key){try{localStorage.removeItem(key)}catch(e){}}
function showSavedToast(){
 const now=Date.now();
 const btn=$('saveBtn');if(btn)btn.textContent='存檔✓';
 if(now-lastToastAt<3500)return;lastToastAt=now;
 let t=$('saveToast');
 if(!t){t=el('div','','已儲存✓');t.id='saveToast';$('app').append(t)}
 t.textContent='已儲存✓';t.classList.add('show');
 clearTimeout(t._hide);t._hide=setTimeout(()=>t.classList.remove('show'),1500);
}
function checkpoint(view){saveGame(view)}
function saveGame(view,opts){
 if(restoring||!S||!S.party)return false;
 if(view)currentView=view;
 if(!currentView)return false;
 let packed;
 try{packed=packSave(currentView)}catch(e){return false}
 if(packed.fingerprint===lastFingerprint)return true;
 const oldMain=lsGet(SAVE_MAIN);
 // 前一版進備份槽：主存檔寫壞/誤操作時還能回復（舊主存檔驗證通過才輪替，不拿壞檔蓋備份）
 if(oldMain&&oldMain!==packed.stored&&unpackSave(oldMain)){
  lsSet(SAVE_BACKUP,oldMain);idbPut(SAVE_BACKUP,oldMain);
 }
 const ok=lsSet(SAVE_MAIN,packed.stored);
 idbPut(SAVE_MAIN,packed.stored);
 lastSaveBody=packed.body;lastFingerprint=packed.fingerprint;
 if(ok&&!(opts&&opts.quiet))showSavedToast();
 else if(ok){const btn=$('saveBtn');if(btn)btn.textContent='存檔✓'}
 return ok;
}
function clearSaves(){
 lsDel(SAVE_MAIN);lsDel(SAVE_BACKUP);idbDel(SAVE_MAIN);idbDel(SAVE_BACKUP);
 lastSaveBody='';lastFingerprint='';const btn=$('saveBtn');if(btn)btn.textContent='存檔';
}
function applyPayload(payload,fromMainStored){
 const st=payload.state;
 S=st.S;B=st.B||null;R=st.R||null;MENU=st.MENU||null;
 BAG=st.BAG||{tab:'equip',detailUid:null,target:0,msg:'',warn:false,returnToChest:false};
 SYN=st.SYN||{mode:'fuse',sel:[],enhUid:null,phase:'select',result:null,from:'yard',msg:'',warn:false};
 if(SYN.phase==='anim')SYN.phase='select';
 itemUid=st.itemUid||1;
 // 裝備 uid 不可重複：新裝備編號從現有最大值之後開始
 const bump=it=>{if(it&&it.uid>=itemUid)itemUid=it.uid+1};
 (S.backpack||[]).forEach(bump);
 Object.values(S.wornGear||{}).forEach(v=>{const g=normalizeWorn(v);
  if(g)SLOT_KEYS.forEach(k=>bump(g[k]))});
 [...S.party,...(S.candidates||[])].filter(Boolean).forEach(h=>gearItems(h).forEach(bump));
 (S.pendingLoot||[]).forEach(p=>bump(p.item));bump(S.item);
 S.chestCallback=null;
 ensureCompanionData(); // 舊存檔補上個性/好感欄位，進度不丟
 ensureRestaurantData(); // v0.9.0 舊存檔補上熟客/裝潢欄位
 migrateV100(); // v1.0.0 裝備三格遷移＋圖鑑成就補發
 migrateV110(); // v1.1.0 B9-B12 新食譜解鎖
 migrateV112(); // v1.1.2 B13-B16＋熟練度食譜
 migrateV113(); // v1.1.3 當日buff扣回永久疊加＋檢查點/上次樓層
 migrateV120(); // v1.2.0 夥伴專屬圖同步＋裝備圖鑑已見補登
 migrateV121(); // v1.2.1 舊等級差額補償（靜默）
 migrateV122(); // v1.2.2 自身防禦補償（靜默，只跑一次）
 migrateV123(); // v1.2.3 經濟欄位＋隱藏房連線修復
 normalizeLeaderSprite(S.party[0]); // 圖素＝職業：舊存檔圖素/職業不符免費對齊同性別職業圖，職業/等級/金幣不動
 if(S.recipeFragments==null)S.recipeFragments=0;
 if(S.runEventOffset===undefined)S.runEventOffset=null;
 if(S.runTrapParity==null)S.runTrapParity=0;
 currentView=payload.view;lastSaveBody='';
 // 只有「本來就是主存檔」才標記已寫入；回復備份要真的寫成主存檔，
 // 原主存檔輪替成備份，才能再回復回來（來回回復不卡住）
 lastFingerprint=fromMainStored
  ?saveChecksum(JSON.stringify(payload.view)+'|'+JSON.stringify(payload.data)):'';
 muted=!!st.muted;
 const mb=$('muteBtn');if(mb)mb.textContent=muted?'靜':'音';
 if(st.LANG&&st.LANG!==LANG){const was=restoring;restoring=true;setLang(st.LANG);restoring=was}
 renderParty();
}
function chestCallback(){
 return ()=>{
  if(S.floor){const node=S.floor.nodes[S.floor.current];
   if(node&&(node.type==='chest'||node.type==='hidden'))node.cleared=true;
   returnFloor('寶箱開完了，回到探索地圖繼續前進。')}
  else depthChoice('寶箱開完了。');
 };
}
function restoreView(view){
 atContinue=false;
 if(!view)view={name:'tavern',msg:''};
 restoreDepth++;restoring=true;clearPanelOverlay();
 try{
  switch(view.name){
   case 'leaderSelect':leaderSelect('new');break;
   case 'intro':intro(view.i||0);break;
   case 'tavern':tavern(view.msg||'老闆娘：歡迎光臨橡木酒館！今天有幾位冒險者在找隊伍喔。');break;
   case 'map':S.scene='map';renderParty();
    drawExplore(view.objective||'點食堂、酒館或地下城入口標籤直接進去');break;
   case 'gather':{const node=S.floor&&S.floor.nodes[view.nodeId];
    if(node&&!node.cleared)gatherScene(node);
    else if(S.floor){S.floor.locked=false;S.floor.moving=false;drawFloorMap(view.msg||'繼續探索，點相鄰節點前進。')}
    else depthChoice('繼續探索。');break}
   case 'camp':{const node=S.floor&&S.floor.nodes[view.nodeId];
    if(node)campNode(node,view.msg||'大家圍著營火坐下休息。');
    else if(S.floor){S.floor.locked=false;S.floor.moving=false;drawFloorMap('繼續探索，點相鄰節點前進。')}
    else depthChoice('繼續探索。');break}
   case 'event':case 'trap':case 'puzzle':case 'gate':case 'hidden':{
    const node=S.floor&&S.floor.nodes.find(n=>n.id===view.nodeId);
    if(node&&!node.cleared){
     if(view.name==='event')eventScene(node);
     else if(view.name==='trap')trapScene(node);
     else if(view.name==='puzzle')puzzleScene(node);
     else if(view.name==='gate')gateScene(node);
     else hiddenScene(node);
    }else if(S.floor){S.floor.locked=false;S.floor.moving=false;drawFloorMap('繼續探索，點相鄰節點前進。')}
    else depthChoice('繼續探索。');break}
   case 'depth':depthChoice(view.msg||'走到往下樓梯了！');break;
   case 'battle':
    if(B&&B.foes&&B.foes.some(f=>f.hp>0)&&S.party.some(h=>h.hp>0)){
     B.busy=false;S.scene='battle';battlePrompt();
    }else if(S.floor){S.floor.locked=false;S.floor.moving=false;drawFloorMap('繼續探索，點相鄰節點前進。')}
    else depthChoice('繼續探索。');break;
   case 'bossWin':{
    S.scene='battle';S.active=-1;drawBattle();
    const back=()=>returnFloor(view.msg);
    dialogue('戰鬥勝利！',view.msg+'\n 守護者身後有寶箱！',[
     ['前往寶箱',()=>chestScene(back)],
     ['先營火料理回復',()=>cookScene(()=>chestScene(back),'吃飽了，前往寶箱'),true,S.ingredients.length<1],
    ]);break}
   case 'wipe':{
    S.scene='battle';S.active=-1;if(B)drawBattle();renderParty();
    dialogue('梨亞',`嗚……B${view.depth} 的怪物太強了，全隊倒下了……\n村裡的人把我們送回鎮上，但本趟帶不回任何東西了：\n${view.lines&&view.lines.length?view.lines.map(x=>'・'+x).join('\n'):'・本趟還沒拿到戰利品，沒有損失。'}\n出發前原有的金幣 ${view.goldStart} G、背包物品、身上已裝備的裝備和等級都還在。先回食堂休息吧。`,
     [['回鎮上・食堂結算',()=>{
       S.party.forEach(h=>{h.hp=Math.max(1,Math.round(h.maxHp*.3));h.mp=Math.round(h.maxMp*.5)});
       S.inDungeon=false;S.returnedToday=true;S.floor=null;renderParty();returnTown('wipe');
     }]]);break}
   case 'chest':chestScene(chestCallback());break;
   case 'chestOpen':
    if(S.item)openChest(chestCallback(),S.item);else chestScene(chestCallback());break;
   case 'town':returnTown(view.reason||'retreat');break;
   case 'restaurantVisit':restaurantVisit();break;
   case 'restaurant':restaurant();break;
   case 'shop':if(R){R.busy=false;R.autoRunning=false;S.scene='shop';renderShop();autoServeLoop()}else restaurant();break;
   case 'closed':
    if(R){R.busy=false;renderShop()}
    dialogue('打烊結算',view.text||'打烊了。',
     [[`第 ${S.day+1} 天：回酒館招募夥伴`,nextDay],
      ['冒險完成！再玩一次',()=>confirmNewGame(),true,false,'replayBtn']]);break;
   case 'eatDone':
    S.scene='restaurant';cookStage('restaurant',' 地下城食堂',S.ingredients,S.ingredients.length);
    dialogue('全隊',view.text||'大家吃飽了。',
     [[`第 ${S.day+1} 天：回酒館招募夥伴`,nextDay],
      ['冒險完成！再玩一次',()=>confirmNewGame(),true,false,'replayBtn']]);break;
   case 'panel':
    restoreView(view.under);
    if(view.panel==='backpack')renderBackpack();
    else if(view.panel==='synthesis')renderSynthesis();
    else if(view.panel==='menuSetup')renderMenuSetup();
    else if(view.panel==='menu')openMenu();
    else if(view.panel==='todayMenu')openTodayMenu();
    else if(view.panel==='guestbook')openGuestBook();
    else if(view.panel==='decor')openDecor();
    else if(view.panel==='collection')renderCollection();
    break;
   case 'floor':default:
    if(S.floor){S.floor.locked=false;S.floor.moving=false;S.scene='dungeon';
     drawFloorMap(view.msg||'繼續探索，點相鄰節點前進。')}
    else if(S.inDungeon)depthChoice(view.msg||'繼續探索。');
    else tavern('老闆娘：歡迎光臨橡木酒館！今天有幾位冒險者在找隊伍喔。');
  }
 }finally{
  restoreDepth--;
  if(restoreDepth<=0){restoring=false;currentView=view;saveGame(view,{quiet:true})}
 }
}
function viewLabel(view){
 if(!view)return '';
 const base={leaderSelect:'選擇主角',intro:'開場',tavern:'酒館招募',map:'城鎮地圖',floor:'地下城探索',gather:'採集點旁',
  camp:'營火旁',depth:'往下樓梯前',battle:'戰鬥中',bossWin:'守護者戰勝利',wipe:'全滅回鎮上',
  event:'隨機事件中',trap:'陷阱前',puzzle:'謎題前',gate:'小Boss前',hidden:'隱藏房間前',
  chest:'寶箱前',chestOpen:'寶箱前',town:'回鎮上',restaurantVisit:'食堂裡',restaurant:'食堂裡',
  shop:'餐廳營業中',closed:'打烊結算',eatDone:'食堂裡'}[view.name];
 if(view.name==='panel')return view.panel==='menuSetup'?'設定今日菜單中':view.panel==='guestbook'?'熟客名單':view.panel==='decor'?'裝潢升級':view.panel==='collection'?'圖鑑成就':viewLabel(view.under);
 return base||'';
}
function saveInfoText(payload){
 const st=payload.state,s=st.S;
 const when=new Date(payload.savedAt);
 const hh=String(when.getHours()).padStart(2,'0'),mm=String(when.getMinutes()).padStart(2,'0');
 return `第 ${s.day} 天・Lv.${s.party[0].lv}・ ${s.gold} G・隊伍 ${s.party.length}/4 人${s.inDungeon?`・地下城 B${s.depth}`:''}\n上次離開的地方：${viewLabel(payload.view)}（${hh}:${mm} 已儲存✓）`;
}
function showContinue(payload,backupPayload,note,fromMainStored){
 atContinue=true;
 applyPayload(payload,fromMainStored!==false);
 clearPanelOverlay();
 S.scene='intro';const st=setStage('overworld');
 const ov=el('div','overlay');
 ov.append(el('div','title','地下城食堂'),el('div','subtitle','招募夥伴・深入地下城・開餐館經營'),el('div','subtitle',APP_VERSION));
 st.append(ov);renderParty();
 const buttons=[['▶ 繼續遊戲',()=>restoreView(payload.view)]];
 if(backupPayload)buttons.push(['↩ 回復備份存檔',()=>restoreBackup(backupPayload),true]);
 buttons.push(['新遊戲',()=>confirmNewGame(()=>showContinue(payload,backupPayload,note)),true]);
 const notice=S.buffNotice||'';if(notice)S.buffNotice='';
 dialogue('梨亞',(note?note+'\n':'')+saveInfoText(payload)+(notice?'\n'+notice:'')+'\n進度隨時自動記憶，誤按返回再進來按繼續遊戲就好。',buttons);
 const btn=$('saveBtn');if(btn)btn.textContent='存檔✓';
}
function restoreBackup(backupPayload){
 const bp=backupPayload||unpackSave(lsGet(SAVE_BACKUP));
 if(!bp)return;
 clearPanelOverlay();
 applyPayload(bp);
 restoreView(bp.view); // 回復後原主存檔會輪替成備份，還能再回復回來
 lastToastAt=0;showSavedToast();
}
function confirmNewGame(onCancel){
 const panel=panelShell(' 新遊戲');
 panel.append(el('div','saveInfo',
  '真的要開始新遊戲嗎？\n現在的進度會被清除，備份存檔也會一起清掉，救不回來喔。'));
 const btns=el('div','panelBtns');
 const yes=el('button','danger wide','確認新遊戲，清除存檔');
 yes.onclick=()=>{
  clearPanelOverlay();clearSaves();currentView=null;
  reset(); // intro 會自動存新進度的第一個存檔點
 };
 const no=el('button','secondary wide','取消，保留進度');
 no.onclick=()=>{clearPanelOverlay();if(onCancel)onCancel()};
 btns.append(yes,no);panel.append(btns);
 const headClose=panel.querySelector('.panelHead button');
 if(headClose)headClose.onclick=no.onclick;
}
function openSaveMenu(){
 const main=unpackSave(lsGet(SAVE_MAIN)),backup=unpackSave(lsGet(SAVE_BACKUP));
 const panel=panelShell(' 存檔選單');
 panel.append(el('div','saveInfo',
  (main?`主存檔\n${saveInfoText(main)}`:'主存檔：還沒有')+
  '\n\n'+(backup?`備份存檔（前一個存檔點）\n${saveInfoText(backup)}`:'備份存檔：還沒有備份存檔')+
  '\n\n進度隨時自動記憶，誤按返回再進來按繼續遊戲就好。\n回復備份會回到前一個存檔點，現在的進度會變成新的備份，還能再回復回來。'));
 const btns=el('div','panelBtns');
 const closeMenu=()=>{clearPanelOverlay();
  if(currentView&&currentView.name==='panel')restoreView(currentView)};
 if(backup){
  const rb=el('button','wide','↩ 確認回復備份存檔');
  rb.onclick=()=>restoreBackup(backup);btns.append(rb);
 }
 const ng=el('button','secondary wide',' 新遊戲');
 ng.onclick=()=>confirmNewGame(closeMenu);
 const back=el('button','secondary wide','✕ 關閉');
 back.onclick=closeMenu;
 btns.append(ng,back);panel.append(btns);
 // 存檔選單本身不進存檔點，關閉後回到原本畫面
 const headClose=panel.querySelector('.panelHead button');
 if(headClose)headClose.onclick=closeMenu;
}
async function bootGame(){
 const mainStored=lsGet(SAVE_MAIN),backupStored=lsGet(SAVE_BACKUP);
 const main=unpackSave(mainStored),backup=unpackSave(backupStored);
 if(main){showContinue(main,backup);return}
 if(backup){showContinue(backup,null,'主存檔損壞，已改用備份存檔。',false);return}
 // localStorage 沒有（可能被清掉）：再看 IndexedDB 鏡像
 const st=setStage('overworld');
 const ov=el('div','overlay');
 ov.append(el('div','title','地下城食堂'),el('div','subtitle','讀取存檔中……'));
 st.append(ov);
 const timeout=new Promise(res=>setTimeout(()=>res(null),900));
 const idbMain=await Promise.race([idbGet(SAVE_MAIN),timeout]);
 const idbPayload=unpackSave(idbMain);
 if(idbPayload){
  lsSet(SAVE_MAIN,idbMain);
  const idbBackup=await Promise.race([idbGet(SAVE_BACKUP),timeout]);
  if(idbBackup)lsSet(SAVE_BACKUP,idbBackup);
  showContinue(idbPayload,unpackSave(idbBackup));return;
 }
 const idbBackupOnly=unpackSave(await Promise.race([idbGet(SAVE_BACKUP),timeout]));
 if(idbBackupOnly){showContinue(idbBackupOnly,null,'主存檔損壞，已改用備份存檔。',false);return}
 reset();
}

