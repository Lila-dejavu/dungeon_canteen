/* ===== src/core.js ===== */
// ===== 核心模組：狀態 / 隊伍狀態欄 / 對話框 / 開場 =====
const DATA=window.DATA;
const $=id=>document.getElementById(id);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rnd=(a,b)=>Math.floor(a+Math.random()*(b-a+1));
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function img(src,cls,hue){const i=el('img',cls);i.src=DATA[src];i.alt='';i.dataset.sprite=src;if(hue)i.style.filter=`hue-rotate(${hue}deg) drop-shadow(0 5px 3px #0009)`;return i}
let S;
function reset(){
 atContinue=false;
 B=null;R=null;MENU=null;BAG={tab:'equip',detailUid:null,target:0,msg:'',warn:false,returnToChest:false,filter:'all',foodFilter:'all'};
 SYN={mode:'fuse',sel:[],enhUid:null,phase:'select',result:null,from:'yard',msg:'',warn:false};
 S={gold:120,exp:0,party:[Object.assign(structuredClone(LEADER),{def:baseDefOf(LEADER.cls,LEADER.lv)})],candidates:[],herbs:3,scene:'intro',pos:{x:50,y:88},trail:[],depth:1,maxDepth:0,inDungeon:false,returnedToday:false,chestGoldTaken:false,ingredients:[],floor:null,day:1,recipes:['果凍紫晶湯','夜翼莓果派','香煎紫晶菇排','熾心辣椒燉鍋','洞窟蟹肉燉飯','星光蜂蜜布丁','冰晶薄荷聖代','櫻花蜜桃塔','星砂珍珠貝湯','雲朵茶香蛋糕','龍焰番茄燉鍋','竹筒貓熊飯','星夜葡萄塔','抹茶千層蛋糕','熔岩起司焗飯'],proficiency:0,reputation:3,foodBuff:0,buffAtk:0,checkpointDepth:1,lastDepth:1,pityIng:0,pityChest:0,item:null,equipped:false,active:-1,backpack:[],materials:{},pendingLoot:[],chestCallback:null,wornGear:{},runLoot:null,todayMenu:null,affinity:{},traits:{},bondSeen:{},pendingBondScenes:[],recipeFragments:0,runEventOffset:null,runTrapParity:0,restaurant:{regulars:{},decor:{table:0,wall:0,light:0,fire:0}},collection:null,economyDay:1,tavernRefreshCount:0,reselectCount:0,affinityDaily:{},trainingDay:0,leaderLook:'hero1',leaderCls:'劍士',v113:true,v121:true,v122:true,v123:true};ensureCollection(); // 新遊戲就是現行版本，遷移旗標先立好，讀檔時不重複補償（防禦/成長差額）
 // 後院舊裝備：背包先有武器/防具/飾品各 1 件普通裝備 + 史萊姆膠，
 // 馬上能試三格換裝，也能試三合一合成（3 件同稀有度）
 S.backpack.push(makeItem(0,0,'weapon'),makeItem(0,0,'armor'),makeItem(0,0,'accessory'));S.materials={slime:2};
 S.candidates=freshCandidates(S.party[0].lv);
 renderParty();leaderSelect('new'); // v1.3.0 開局先選主角外觀與職業
}
// ===== 經驗值系統：全隊共享經驗池（夥伴等級永遠跟主角一樣，不各算各的）=====
// 門檻 Lv5→6 要 160，之後每級 +50（模擬：典型走法 B1-B3 約升 1 級、
// B5 升 Lv.7、B7 升 Lv.8、B9 升 Lv.9，正好對上深入推薦等級；全清稍快、直奔樓梯稍慢，餐廳接待可補）
// 來源：戰鬥依怪物種類+深度（Boss 30+5×深度）、採集 4+深度、寶箱 6+2×深度、小事件 4、
// 餐廳上菜 +6／替代湯 +3。升級：全隊一起升，照職業成長，HP 回復上限 50%、MP 全滿（倒下者以 50% HP 站起來）
function expNeed(lv){return 160+Math.max(0,lv-5)*50}
function gainExp(amount){
 const fromLv=S.party[0].lv;S.exp+=amount;let leveled=false;
 const gains={}; // 每人這次升級實際加了多少，演出與結算明示
 while(S.exp>=expNeed(S.party[0].lv)){
  S.exp-=expNeed(S.party[0].lv);leveled=true;
  S.party.forEach(h=>{const g=growthOf(h.cls);h.lv++;h.maxHp+=g.hp;h.maxMp+=g.mp;h.atk+=g.atk;h.def=(h.def||0)+(g.def||0);
   const spdUp=(h.lv-5)%(g.spdEvery||2)===0?1:0;h.spd+=spdUp; // 速度依職業節奏，與招募縮放一致
   const a=gains[h.id]||(gains[h.id]={name:h.name,cls:h.cls,hp:0,mp:0,atk:0,def:0,spd:0});
   a.hp+=g.hp;a.mp+=g.mp;a.atk+=g.atk;a.def+=g.def||0;a.spd+=spdUp;
   h.hp=Math.min(h.maxHp,Math.max(h.hp,0)+Math.round(h.maxHp*.5));h.mp=h.maxMp});
 }
 renderParty();
 const gainList=Object.values(gains);
 if(leveled)levelUpFx(fromLv,S.party[0].lv,gainList);
 return {gained:amount,leveled,fromLv,toLv:S.party[0].lv,gains:gainList};
}
function levelGainText(r){ // 「梨亞（劍士）HP+12 MP+3 攻+3」每人一行
 if(!r||!r.leveled||!r.gains||!r.gains.length)return '';
 return r.gains.map(a=>`${a.name}（${a.cls}）HP+${a.hp} MP+${a.mp} 攻+${a.atk} 防+${a.def||0}${a.spd?` 速+${a.spd}`:''}`).join('\n');
}
function expText(r){ // 結算文字：+XX 經驗值（目前進度），升級時附 LEVEL UP 說明
 return `經驗值 +${r.gained}（經驗 ${S.exp}/${expNeed(S.party[0].lv)}）`+
  (r.leveled?`\n LEVEL UP！全員升到 Lv.${r.toLv}！\n${levelGainText(r)}\nHP 回復上限的 50%、MP 全滿，專屬技能也成長了！`:'');
}
function levelUpFx(fromLv,toLv,gains){
 sfx('levelup');
 const old=document.querySelector('.levelUpFx');if(old)old.remove();
 const fx=el('div','levelUpFx');
 fx.append(el('div','luSparks',' ♪  ♪ '),
  el('div','luTitle','LEVEL UP！'),
  el('div','luSub',`全隊 Lv.${fromLv} → Lv.${toLv}`),
  el('div','luGains',(gains||[]).map(a=>`${a.name}（${a.cls}）HP+${a.hp} MP+${a.mp} 攻+${a.atk} 防+${a.def||0}${a.spd?` 速+${a.spd}`:''}`).join('\n')),
  el('div','luHeal','HP 回復上限的 50%・MP 全滿'));
 $('app').append(fx);setTimeout(()=>fx.remove(),2600); // 加了每人成長明細，停留久一點看得完
}
// ===== 音效：WebAudio 合成像素風音效＋輕柔 BGM（無外部音檔，首次點擊才啟動）=====
let AC=null,muted=false,bgmTimer=null,bgmMood='',bgmStep=0;
try{muted=localStorage.getItem('dc_muted')==='1'}catch(e){}
function audioInit(){
 if(AC){if(AC.state==='suspended')AC.resume().catch(()=>{});return}
 try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null}
 if(AC)updateBgm(true);
}
function tone(freq,dur,type,vol,when,slideTo){
 if(!AC||muted)return;
 const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();
 o.type=type||'square';o.frequency.setValueAtTime(freq,t);
 if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
 g.gain.setValueAtTime(vol||.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur+.02);
}
function noise(dur,vol,when,filterFreq){
 if(!AC||muted)return;
 const t=AC.currentTime+(when||0),len=Math.max(1,AC.sampleRate*dur);
 const buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
 const src=AC.createBufferSource();src.buffer=buf;
 const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=filterFreq||1800;
 const g=AC.createGain();g.gain.setValueAtTime(vol||.05,t);
 g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 src.connect(f).connect(g).connect(AC.destination);src.start(t);
}
function arp(notes,step,type,vol){notes.forEach((f,i)=>tone(f,.16,type||'square',vol||.055,i*(step||.09)))}
function sfx(name,tier){
 if(!AC||muted)return;
 try{
  if(name==='click')tone(880,.06,'square',.03);
  else if(name==='step')noise(.07,.025,0,500);
  else if(name==='attack'){noise(.12,.07,0,2400);tone(220,.12,'sawtooth',.045,0,90)}
  else if(name==='skill'){arp([523,784,1046],.07,'triangle',.06);noise(.25,.03,.05,3200)}
  else if(name==='heal')arp([659,880,1174],.1,'sine',.06);
  else if(name==='hurt')tone(160,.18,'sawtooth',.06,0,70);
  else if(name==='victory')arp([523,659,784,1046,784,1046],.11,'square',.055);
  else if(name==='chest'){const n=3+(tier||0)*2;arp([523,659,784,1046,1318,1568,2093].slice(0,n),.09,'triangle',.06);
   if((tier||0)>=3)arp([1046,1318,1568,2093],.12,'sine',.05,.35)}
  else if(name==='gather'){arp([784,1046],.08,'triangle',.055);noise(.15,.02,0,2600)}
  else if(name==='sizzle')noise(.55,.05,0,4200);
  else if(name==='dish')arp([659,784,1046,1318],.1,'triangle',.06);
  else if(name==='synthOk')arp([523,784,1046,1568],.1,'square',.055);
  else if(name==='synthFail'){noise(.4,.09,0,900);tone(300,.4,'sawtooth',.05,.05,60)}
  else if(name==='levelup')arp([523,659,784,1046,1318,1568,2093],.1,'square',.06);
  else if(name==='serve'){tone(1174,.1,'sine',.05);tone(1568,.14,'sine',.05,.09)}
  else if(name==='coin')arp([1318,1760],.07,'square',.045);
  else if(name==='happy')arp([880,1174,880,1318],.09,'sine',.045);
  else if(name==='descend')arp([392,330,262,196],.13,'triangle',.055);
  else if(name==='retreat')arp([262,330,392,523],.13,'triangle',.055);
 }catch(e){}
}
const BGM_PATTERNS={
 town:{step:.42,notes:[523,587,659,784,659,587,523,440],bass:[131,98,110,98],type:'triangle',vol:.028},
 dungeon:{step:.55,notes:[220,0,262,0,196,0,247,0],bass:[55,55,49,62],type:'sine',vol:.04},
 battle:{step:.24,notes:[330,330,392,330,294,294,370,440],bass:[82,82,73,98],type:'square',vol:.02},
};
function sceneMood(){
 if(!S)return 'town';
 if(S.scene==='battle')return 'battle';
 if(['dungeon','depth','chest','cook'].includes(S.scene))return 'dungeon';
 return 'town';
}
function updateBgm(force){
 if(!AC)return;
 const mood=sceneMood();
 if(!force&&mood===bgmMood&&bgmTimer)return;
 bgmMood=mood;bgmStep=0;
 if(bgmTimer)clearInterval(bgmTimer);
 const pat=BGM_PATTERNS[mood];
 bgmTimer=setInterval(()=>{
  if(muted||!AC)return;
  const n=pat.notes[bgmStep%pat.notes.length];
  if(n)tone(n,pat.step*.92,pat.type,pat.vol);
  if(bgmStep%2===0)tone(pat.bass[(bgmStep/2)%pat.bass.length],pat.step*1.8,'sine',.035);
  bgmStep++;
 },pat.step*1000);
}
function setMuted(m){
 muted=m;
 try{localStorage.setItem('dc_muted',m?'1':'0')}catch(e){}
 if(typeof S!=='undefined'&&S&&currentView)checkpoint(currentView);
 const b=$('muteBtn');if(b)b.textContent=m?'靜':'音';
 if(!m){audioInit();sfx('click')}
}
document.addEventListener('pointerdown',()=>audioInit(),{once:false});
// ===== 地下城每層主題背景：B1 洞窟入口→B8 冰晶洞，之後循環並加深色調 =====
const FLOOR_THEMES=[
 {name:'洞窟入口',bg:'bg_b1_entrance'},{name:'紫晶菇洞',bg:'bg_b2_mushroom'},
 {name:'骷髏廚房遺跡',bg:'bg_b3_kitchen'},{name:'辣椒熔岩洞',bg:'bg_b4_chili'},
 {name:'水洞螃蟹巢',bg:'bg_b5_crab'},{name:'石像神殿',bg:'bg_b6_temple'},
 {name:'蜂蜜巢穴',bg:'bg_b7_honey'},{name:'冰晶洞',bg:'bg_b8_ice'},
 {name:'櫻花溫泉洞',bg:'bg_b9_sakura'},{name:'深海珍珠洞',bg:'bg_b10_pearl'},
 {name:'雲端茶園',bg:'bg_b11_cloud'},{name:'龍焰寶庫',bg:'bg_b12_dragon'},
 {name:'翡翠竹林洞',bg:'bg_b13_bamboo'},{name:'星夜葡萄園',bg:'bg_b14_grape'},
 {name:'抹茶瀑布洞',bg:'bg_b15_matcha'},{name:'熔岩起司洞',bg:'bg_b16_cheese'},
]; // v1.1.2 B13-B16 新主題真圖，B17 起 16 層循環＋深色調
function floorTheme(d){return FLOOR_THEMES[(Math.max(1,d)-1)%FLOOR_THEMES.length]}
function floorBg(d){return floorTheme(d).bg}
// 技能說明：治癒是單體（不是全隊），標明回復量；酒館卡與戰鬥按鈕共用
function skillLabel(h){return skillLabelHero(h)}
function healEst(h,amount){return Math.min(amount,h.maxHp-h.hp)}
function renderParty(){
 ensureCompanionData();
 updateBgm();
 $('gold').textContent=`${S.inDungeon?'B'+S.depth+'・':''}第${S.day}天 ${S.gold}G`;
 const bb=$('bagBtn');if(bb)bb.textContent=`背包${bagUsed()}/${BAG_CAP}`;
 const p=$('party');p.replaceChildren();
 for(let i=0;i<4;i++){
  const h=S.party[i];
  if(!h){p.append(el('div','slot empty','？'));continue}
  const pick=(S.scene==='battle'&&typeof B!=='undefined'&&B&&B.healPick)?B.healPick:null;
  const s=el('div','slot'+(S.active===i?' active':'')+(pick?(h.hp>0?' healTarget':' healDead'):''));s.dataset.hero=i;
  if(pick){
   s.append(el('div','healBadge'+(h.hp>0?'':' dead'),h.hp>0?(healEst(h,pick.amount)>0?`+${healEst(h,pick.amount)} HP`:'HP 已滿 +0'):'倒下・不可復活'));
   if(h.hp>0){s.setAttribute('role','button');s.tabIndex=0;
    s.setAttribute('aria-label',`治癒${h.name}，預估回復 ${healEst(h,pick.amount)} HP`);
    s.onclick=()=>confirmHealTarget(i);
    s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();confirmHealTarget(i)}}}
  }else{
   if(S.active===i)s.append(el('div','turnBadge','▼ 行動中'));
   else if(S.scene==='battle'&&typeof B!=='undefined'&&B&&!B.busy){
    const qa=B.actions&&B.actions.find(a=>a.hero===i);
    if(qa){
     const qTxt=qa.action==='attack'?'✓ 攻擊':qa.action==='defend'?'✓ 防禦':qa.action==='heal'?`✓ 藥草→${(S.party[qa.target]||{}).name||''}`:`✓ ${h.skill.name}`;
     s.append(el('div','queuedBadge',qTxt));
    }
   }
   s.setAttribute('role','button');s.tabIndex=0;
   s.setAttribute('aria-label',`看${h.name}詳情`);
   s.title='點卡看詳情';
   s.onclick=()=>openHeroDetail(h);
   s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openHeroDetail(h)}};
  }
  const top=el('div','top');top.append(img(h.sprite,'',h.hue));
  const nm=el('div');nm.append(el('div','name',h.name));top.append(nm);s.append(top,el('div','lv',`Lv.${h.lv} ${h.cls}`));
  const hb=el('div','bar hp');const hi=el('i');hi.style.width=Math.max(0,h.hp/h.maxHp*100)+'%';hb.append(hi);
  const mb=el('div','bar mp');const mi=el('i');mi.style.width=Math.max(0,h.mp/h.maxMp*100)+'%';mb.append(mi);
  const eb=el('div','bar exp');const ei=el('i');ei.style.width=Math.min(100,S.exp/expNeed(h.lv)*100)+'%';eb.append(ei);
  const n1=el('div','nums');const buff=S.buffAtk||0,affB=affinityBonus(h);n1.append(el('span','',`HP ${h.hp}/${h.maxHp}`),el('span','',`攻${h.atk+buff+affB}${buff||affB?`(+${buff+affB}${buff?'':''}${affB?'♥':''})`:''}`));
  ensureGear(h);
  const n2=el('div','nums');const eqTag=el('span','equipTag',
   SLOT_KEYS.map(k=>h.gear[k]?SLOT_META[k].icon:'·').join('')+(setBadgeText(h)?' '+setBadgeText(h):''));
  eqTag.title=SLOT_KEYS.map(k=>SLOT_META[k].label+'：'+(h.gear[k]?itemDisplayName(h.gear[k]):'空')).join('／');
  n2.append(el('span','',`MP ${h.mp}/${h.maxMp}`),eqTag);
  const n3=el('div','nums expNums');n3.append(el('span','',`經驗 ${S.exp}/${expNeed(h.lv)}`));
  const bond=el('div','bondRow');
  if(h.id==='liya')bond.append(el('span','hearts','♥ 主角'),el('span','traitTag',currentTitle()?''+currentTitle():' 技能成長'));
  else{const tr=traitOf(h);
   bond.append(el('span','hearts',heartsText(h)),
    el('span','traitTag',tr?`${tr.icon} ${tr.name}`:''));}
  s.append(hb,mb,eb,n1,n2,n3,bond);p.append(s);
 }
}

// ===== v1.2.0 夥伴詳情頁：點隊伍卡 / 酒館候選卡 / 圖鑑夥伴卡看 =====
function openHeroDetail(hero,opts){
 opts=opts||{};if(!hero)return;
 ensureGear(hero);
 const inParty=S.party.some(h=>h.id===hero.id);
 const tpl=hero.id==='liya'?LEADER:POOL.find(c=>c.id===hero.id);
 const def=classDefOf(hero),tr=traitOf(hero);
 const pts=hero.id==='liya'?null:((S.affinity&&S.affinity[hero.id])||hero.affinity||0);
 const panel=panelShell(`${hero.name}・${hero.cls}`);
 const back=()=>{if(opts.onBack)opts.onBack();else closePanel()};
 const headClose=panel.querySelector('.panelHead button');if(headClose)headClose.onclick=back;
 const box=el('div','heroDetail');
 const info=el('div');
 info.append(el('div','hdName',hero.name),
  el('div','hdSub',`Lv.${hero.lv} ${hero.cls}・${def.role}${inParty?'・隊伍中':''}`),
  el('div','hdLine',(tpl&&tpl.line)||''));
 if(pts!=null)info.append(el('div','hdLine',
  `好感 ${heartsText(hero)} ${pts}/100・今日 +${affinityToday(hero.id)}/12${affinityBonus(hero)?`・攻擊 +${affinityBonus(hero)}`:pts<70?'・70 攻擊+2':''}・3♥起觸發羈絆追擊/援護`));
 if(tr)info.append(el('div','hdLine',`個性「${tr.name}」：${tr.rule}`));
 else if(hero.id!=='liya')info.append(el('div','hdLine','個性：招募後揭曉'));
 box.append(img(hero.sprite,'',hero.hue),info);panel.append(box);
 const sg=el('div','statGrid');
 [['HP',`${hero.hp}/${hero.maxHp}`],['MP',`${hero.mp}/${hero.maxMp}`],
  ['攻擊',hero.atk+(S.buffAtk||0)+affinityBonus(hero)],['防禦',`${hero.def||0}（自身 ${baseDefOf(hero.cls,hero.lv)}＋裝備/套裝 ${Math.max(0,(hero.def||0)-baseDefOf(hero.cls,hero.lv))}）`],
  ['速度',hero.spd],['經驗',`${S.exp}/${expNeed(hero.lv)}`]].forEach(([k,v])=>{
  const d=el('div','sg');d.append(el('small','',k),document.createTextNode(String(v)));sg.append(d)});
 panel.append(sg);
 panel.append(el('div','bagMsg',`每級成長（${hero.cls}・${def.role}）：${growthText(hero.cls)}`));
 panel.append(el('div','bagMsg',`技能「${hero.skill.name}」：${skillGrowthText(hero)}（MP ${skillOf(hero).mp}）`));
 panel.append(el('div','bagSection',`裝備三格${setBadgeText(hero)?`・${setBadgeText(hero)} 生效中`:''}${!inParty&&gearItems(hero).length?'（裝備跟著他）':''}`));
 SLOT_KEYS.forEach(k=>{
  const it=hero.gear[k];
  const row=el('button','gearRow');row.style.width='100%';row.style.textAlign='left';
  const who=el('div','gWho');
  if(it)who.append(img(it.icon,'tierTint'+(it.tier||0)));else who.append(el('div','gName',SLOT_META[k].label));
  const mid=el('div');
  mid.append(el('div','gName',it?itemDisplayName(it):`${SLOT_META[k].label}格・空`),
   el('div','bSub',it?`${it.rarity}・${statText(it)}`:'寶箱掉落後到背包換上'));
  if(it&&it.color)mid.firstChild.style.color=it.color;
  row.append(who,mid);
  row.onclick=()=>{if(it&&inParty){BAG.detailUid=it.uid;BAG.target=S.party.findIndex(h=>h.id===hero.id);BAG.msg='';renderBackpack()}
   else if(inParty)openBackpack('equip')};
  panel.append(row)});
 const btns=el('div','panelBtns');
 if(opts.recruit){
  const rb=el('button','wide',S.party.length>=4?'隊伍已滿':'招募加入');
  rb.disabled=S.party.length>=4;rb.onclick=opts.recruit;btns.append(rb);
 }else if(inParty){
  const bb=el('button','wide','背包・換裝');bb.onclick=()=>openBackpack('equip');btns.append(bb);
 }
 const bk=el('button','secondary wide','返回');bk.onclick=back;btns.append(bk);
 panel.append(btns);
}
function setStage(bg){$('app').classList.remove('tavernMode');const st=$('stage');st.replaceChildren();st.classList.remove('diningStage');st.style.removeProperty('background');st.style.backgroundImage=`url(${DATA[bg]})`;st.style.backgroundPosition='';st.style.backgroundSize='';return st}
function dialogue(speaker,text,buttons){
 const b=$('bottom');b.className='';b.replaceChildren();
 const d=el('div','dialogue');d.append(el('div','speaker',speaker),el('div','',text));b.append(d);
 const row=el('div','btnrow');
 buttons.forEach(([label,fn,sec,dis,cls])=>{const btn=el('button',(sec?'secondary ':'')+(cls||''),label);btn.disabled=!!dis;btn.onclick=fn;row.append(btn)});
 b.append(row);
}
const INTRO=[
 ['村長','梨亞，恭喜妳的「地下城食堂」準備開張！正好村子北邊的地下城最近魔物變活躍了，我這裡貼了不少討伐懸賞。'],
 ['梨亞','太好了！打倒魔物既能賺村長的懸賞金，又能順便蒐集稀有食材跟寶箱——聽說越深層的食材越美味呢！'],
 ['村長','有幹勁是好事，但一個人太危險了。先去橡木酒館找齊三位夥伴吧！切記：打不過就主動撤退保住戰利品，全滅可是會兩手空空的。'],
];
function intro(i){
 clearPanelOverlay();
 S.scene='intro';const st=setStage('overworld');
 const ov=el('div','overlay');ov.append(el('div','title','地下城食堂'),el('div','subtitle','招募夥伴・深入地下城・開餐館經營'));st.append(ov);
 const [sp,tx]=INTRO[i];
 dialogue(sp,tx,[[i<INTRO.length-1?'下一句 ▶':'前往酒館招募夥伴',()=>i<INTRO.length-1?intro(i+1):tavern('老闆娘：歡迎光臨橡木酒館！今天有幾位冒險者在找隊伍喔。')]]);
 checkpoint({name:'intro',i});
}

