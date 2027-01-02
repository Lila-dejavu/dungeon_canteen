/* ===== src/restaurant.js ===== */
// ===== 餐館模組：回食堂二選一（開店經營 / 全隊吃增益）/ 經營階段 / 結算 / 下一天 =====
// 經營：4 張桌子、客人訂單泡泡、點桌上菜消耗食材、缺食材可替代或跳過、聲望、打烊結算
function returnTown(reason){
 clearPanelOverlay();
 S.scene='town';
 const st=setStage('overworld');st.style.backgroundPosition='center 85%';
 const hw=el('div','heroes');hw.style.bottom='18%';
 S.party.forEach(h=>{const im=img(h.sprite,'',h.hue);if(h.hp<=0)im.style.opacity=.3;hw.append(im)});st.append(hw);
 const head=reason==='wipe'
  ?`被送回鎮上了……今天深入到 B${S.maxDepth||S.depth}，本趟戰利品全部失去了。出發前原有的金幣、背包和身上裝備都還在。`
  :`主動撤退回來了！今天深入到 B${S.maxDepth||S.depth}，戰利品全部保留（${S.lastRunLootText||''}）。`;
 dialogue('梨亞',`${head}\n帶著 ${S.ingredients.length} 份食材回食堂，開店經營還是全隊吃掉補一補？`,
  [['回城鎮・地下城食堂',restaurant],['後院合成台（失敗裝備消失）',()=>openSynthesis('yard'),true],['回地圖走走',()=>startMap(),true]]);
 checkpoint({name:'town',reason});
}
function repStars(){const n=Math.max(0,Math.min(5,Math.round(S.reputation)));return '★'.repeat(n)+'☆'.repeat(5-n)}
function ingredientSummary(maxKinds){
 if(!S.ingredients.length)return '無食材';
 const m=new Map();
 S.ingredients.forEach(i=>{const k=`【${i.rarity}】${i.name}`;m.set(k,(m.get(k)||0)+1)});
 const list=[...m.entries()].map(([k,v])=>v>1?`${k}×${v}`:k);
 const cap=maxKinds||6;
 return list.slice(0,cap).join('、')+(list.length>cap?`…等 ${list.length} 種`:'');
}

// ===== v0.9.0 階段3 餐廳豐富：熟客 / 裝潢 / 節日 / 聲望解鎖 =====
// 熟客：12 位有名字、個性、最愛料理與專屬對話；滿意累積成常客、給小費、帶朋友來。
// 裝潢：桌椅/牆飾/燈具/壁爐各 2 級，金幣購買、畫面真圖變化、加成明示。
// 節日：10 天一循環，第 3-4 天豐收祭、第 8-9 天雪祭，限定料理＋限定裝飾。
// 聲望解鎖：3.5 第5桌、4.0 第6桌、4.5 包廂（付 +50%）；特製才加聲望的規則不變。
const REGULARS=[
 {id:'mei',name:'阿梅奶奶',sprite:'guest_granny',hue:0,personality:'溫柔健談・喜歡慢慢吃',fav:'果凍紫晶湯',tipRate:.08,
  lines:{first:'哎呀，新食堂呀。湯要熱熱的，我慢慢吃喔。',back:'梨亞，我又來了。今天的湯也拜託妳了。',fav:'就是這個味道！跟我年輕時喝的一模一樣。',special:'哎呀，這麼用心，老身都不好意思了。',friend:'我帶鄰居一起來，她說也要嚐嚐妳的手藝。'}},
 {id:'bazaar',name:'巴札老闆',sprite:'guest_merchant',hue:0,personality:'豪氣大方・小費不手軟',fav:'星塵燉鍋',tipRate:.16,
  lines:{first:'哈哈，好香！老闆娘，把招牌端上來！',back:'又來啦！這裡的菜，我在商隊裡到處推薦。',fav:'這道就是招牌！多少錢都值得！',special:'特製！好，這份用心我記下了！',friend:'我帶朋友來捧場，今天這頓算我的！'}},
 {id:'lilian',name:'莉莉安',sprite:'guest_bard',hue:0,personality:'浪漫愛唱歌・喜歡甜的',fav:'夜翼莓果派',tipRate:.10,
  lines:{first:'我聞到莓果的香氣了……可以點派嗎？',back:'我把妳的食堂寫進新歌裡了喔。',fav:'甜甜的，像初戀的副歌一樣。',special:'這味道值得我唱一整晚！',friend:'我帶朋友來聽我唱歌，順便吃派。'}},
 {id:'glenn',name:'葛倫鐵匠',sprite:'guest_smith',hue:0,personality:'食量大・講話直爽',fav:'熾心辣椒燉鍋',tipRate:.08,
  lines:{first:'打了一天鐵，餓扁了。要辣的！',back:'還是這裡的辣鍋對味。',fav:'夠辣！吃完回去敲鐵都有力氣。',special:'這特製，火候比我的爐子還講究。',friend:'帶學徒來見識一下，什麼叫好鍋。'}},
 {id:'jasmine',name:'小茉藥草師',sprite:'guest_herbalist',hue:0,personality:'安靜細心・喜歡清爽',fav:'冰晶薄荷聖代',tipRate:.09,
  lines:{first:'打擾了……有清爽一點的料理嗎？',back:'今天採藥回來，還是想吃妳做的。',fav:'薄荷的香氣好乾淨，心都靜下來了。',special:'罕見食材的香氣……妳真的很用心。',friend:'我朋友也喜歡藥草，帶她一起來。'}},
 {id:'viola',name:'薇奧拉騎士',sprite:'guest_knight',hue:0,personality:'禮貌守時・重視品質',fav:'香煎紫晶菇排',tipRate:.12,
  lines:{first:'巡邏結束，來用餐。請給我菇排。',back:'準時報到。妳的料理從不讓人失望。',fav:'外脆內嫩，火候精準，值得嘉獎。',special:'這份特製，我會向騎士團推薦。',friend:'帶同僚一起來，她也該嚐嚐。'}},
 {id:'ju',name:'阿菊奶奶',sprite:'guest_granny',hue:45,personality:'愛聊孫子・喜歡甜的',fav:'星光蜂蜜布丁',tipRate:.08,
  lines:{first:'我孫子說這裡的布丁好吃，我來試試。',back:'又來吃布丁囉，順便跟妳聊聊天。',fav:'甜而不膩，回去要跟孫子炫耀。',special:'哎呀，這麼貴重的食材給我吃……',friend:'帶老鄰居來，她也愛吃甜。'}},
 {id:'qian',name:'錢多多先生',sprite:'guest_merchant',hue:-45,personality:'精打細算・愛嚐鮮',fav:'洞窟蟹肉燉飯',tipRate:.11,
  lines:{first:'聽說蟹肉燉飯不錯，價格合理嗎？',back:'算過了，還是妳這裡最划算。',fav:'蟹肉鮮甜，這錢花得值。',special:'特製的成本我算得出來，妳很捨得。',friend:'帶生意夥伴來，邊吃邊談。'}},
 {id:'afei',name:'吟遊詩人阿飛',sprite:'guest_bard',hue:70,personality:'隨性愛熱鬧',fav:'熾心辣椒燉鍋',tipRate:.09,
  lines:{first:'走到哪吃到哪，今天就這裡了！',back:'繞了一圈，還是這裡的鍋最熱鬧。',fav:'辣得我靈感都來了，寫首新歌！',special:'這特製，夠我唱三個村子！',friend:'帶朋友來，人多吃鍋才熱鬧。'}},
 {id:'stone',name:'石頭大叔',sprite:'guest_smith',hue:-35,personality:'沉默寡言・吃飽最重要',fav:'果凍紫晶湯',tipRate:.07,
  lines:{first:'……湯，大碗。',back:'……又來了。老樣子。',fav:'……好喝。',special:'……（默默豎起大拇指）',friend:'……帶朋友來。他話多，別介意。'}},
 {id:'qingye',name:'青葉小姐',sprite:'guest_herbalist',hue:55,personality:'好奇心旺盛',fav:'香煎紫晶菇排',tipRate:.09,
  lines:{first:'紫晶菇真的會發光嗎？我要吃吃看！',back:'上次的菇排太好吃，我又來研究了。',fav:'口感好奇妙，筆記記下來了！',special:'罕見食材耶！可以告訴我哪裡採的嗎？',friend:'帶朋友來一起研究這道菜。'}},
 {id:'roland',name:'羅蘭騎士',sprite:'guest_knight',hue:45,personality:'嚴肅但心軟',fav:'星光蜂蜜布丁',tipRate:.12,
  lines:{first:'……布丁一份。不要告訴別人我愛吃甜。',back:'巡邏路過。……布丁還有嗎？',fav:'（嚴肅地吃完）……再來一份。',special:'這份心意，我以騎士之名感謝。',friend:'帶部下來。她笑我愛吃甜，哼。'}},
];
const REG_LEVELS=[{sat:0,name:'新客人'},{sat:20,name:'熟面孔'},{sat:50,name:'常客'},{sat:90,name:'老朋友'}];
const DECOR=[ // v1.0.0 每種擴到 Lv.5：新樣式真圖、加成與價格逐級遞增，金幣有地方花
 {key:'table',name:'桌椅',icon:'',imgs:['decor_table1','decor_table2','decor_table3','decor_table4','decor_table5'],
  names:['橡木圓桌椅','蕾絲桌巾燭台桌','紫晶絲絨圓桌椅','蜂蜜琥珀金桌椅','龍晶宴會桌椅'],
  costs:[200,450,900,1800,3600],
  bonus:['滿意 +3・小費 +5%','滿意 +6・小費 +10%','滿意 +9・小費 +15%','滿意 +13・小費 +21%','滿意 +18・小費 +28%']},
 {key:'wall',name:'牆飾',icon:'',imgs:['decor_wall1','decor_wall2','decor_wall3','decor_wall4','decor_wall5'],
  names:['田園風景畫與花圈','星夜金框畫與常春藤','月光湖畔銀框畫','辣椒祭典銅框畫','星龍食堂金框畫'],
  costs:[150,400,800,1600,3200],
  bonus:['特製聲望 +15%','特製聲望 +35%','特製聲望 +55%','特製聲望 +85%','特製聲望 +120%']},
 {key:'light',name:'燈具',icon:'',imgs:['decor_light1','decor_light2','decor_light3','decor_light4','decor_light5'],
  names:['暖光紙燈籠串','水晶燭光吊燈','紫晶吊燈','蜂蜜琥珀吊燈','星光龍晶吊燈'],
  costs:[150,400,800,1600,3200],
  bonus:['滿意 +2・小費 +8%','滿意 +4・小費 +16%','滿意 +6・小費 +24%','滿意 +9・小費 +34%','滿意 +13・小費 +45%']},
 {key:'fire',name:'壁爐',icon:'',imgs:['decor_fire','decor_fire','decor_fire3','decor_fire4','decor_fire5'],
  names:['石砌壁爐與花環','石砌壁爐・爐火更旺','紫晶石砌壁爐','熔岩辣椒壁爐','龍晶白石壁爐'],
  costs:[250,550,1100,2200,4400],
  bonus:['滿意 +4・特製聲望 +8%','滿意 +8・特製聲望 +16%','滿意 +12・特製聲望 +25%','滿意 +17・特製聲望 +36%','滿意 +24・特製聲望 +50%']},
];
const EXPANSION_COSTS=[1000,2500,5000]; // v1.2.3 擴建桌位：第5桌/第6桌/包廂（聲望達標也可免費解鎖）
const FESTIVAL_INFO={
 harvest:{name:'豐收祭',icon:'',garland:'fest_harvest_garland',
  desc:'南瓜與麥穗的季節，食堂掛上豐收花環。'},
 snow:{name:'雪祭',icon:'',garland:'fest_snow_garland',
  desc:'松枝與雪花的季節，食堂掛上雪祭花環。'},
};
const FESTIVAL_RECIPES=[
 {name:'豐收祭菇莓派',img:'dish_harvest',base:95,festival:'harvest',
  needs:['紫晶菇','夜翼莓果'],desc:'豐收祭限定：需要紫晶菇＋夜翼莓果'},
 {name:'雪祭蜂蜜冰晶聖代',img:'dish_snow',base:95,festival:'snow',
  needs:['冰晶薄荷','星光蜂蜜'],desc:'雪祭限定：需要冰晶薄荷＋星光蜂蜜'},
];
const TABLE_UNLOCKS=[
 {rep:3.5,label:'第 5 桌',icon:''},
 {rep:4.0,label:'第 6 桌',icon:''},
 {rep:4.5,label:'包廂',icon:''},
];
function ensureRestaurantData(){
 if(!S)return;
 if(!S.restaurant||typeof S.restaurant!=='object')S.restaurant={regulars:{},decor:{table:0,wall:0,light:0,fire:0}};
 if(!S.restaurant.regulars)S.restaurant.regulars={};
 if(!S.restaurant.decor)S.restaurant.decor={table:0,wall:0,light:0,fire:0};
 DECOR.forEach(d=>{if(S.restaurant.decor[d.key]==null)S.restaurant.decor[d.key]=0});
 if(S.restaurant.boughtTables==null)S.restaurant.boughtTables=0; // v1.0.0 擴建桌位
 if(S.restaurant.premiumDay==null)S.restaurant.premiumDay=0;
 if(S.restaurant.premiumCount==null)S.restaurant.premiumCount=0;
}
function decorLv(key){ensureRestaurantData();return Math.min(5,Math.max(0,Number(S.restaurant.decor[key])||0))}
function decorBonuses(){
 const t=decorLv('table'),w=decorLv('wall'),l=decorLv('light'),f=decorLv('fire');
 return {sat:[0,3,6,9,13,18][t]+[0,2,4,6,9,13][l]+[0,4,8,12,17,24][f],
  tip:[0,.05,.10,.15,.21,.28][t]+[0,.08,.16,.24,.34,.45][l],
  rep:[0,.15,.35,.55,.85,1.20][w]+[0,.08,.16,.25,.36,.50][f]};
}
function decorBonusText(){
 const b=decorBonuses(),parts=[];
 if(b.sat)parts.push(`滿意 +${b.sat}`);
 if(b.tip)parts.push(`小費 +${Math.round(b.tip*100)}%`);
 if(b.rep)parts.push(`特製聲望 +${Math.round(b.rep*100)}%`);
 return parts.length?parts.join('・'):'還沒有裝潢加成';
}
function festivalOf(day){
 const d=((Math.max(1,day)-1)%10)+1;
 if(d===3||d===4)return 'harvest';
 if(d===8||d===9)return 'snow';
 return null;
}
function festivalRecipe(key){return FESTIVAL_RECIPES.find(r=>r.festival===key)}
function nextFestival(day){
 for(let k=1;k<=10;k++){const f=festivalOf(day+k);if(f)return {key:f,inDays:k,day:day+k}}
 return null;
}
function festivalBannerText(){
 const today=festivalOf(S.day);
 if(today){
  const info=FESTIVAL_INFO[today],r=festivalRecipe(today);
  const cyc=((Math.max(1,S.day)-1)%10)+1;
  const range=today==='harvest'?'第 3-4 天':'第 8-9 天';
  const which=(today==='harvest'&&cyc===4)||(today==='snow'&&cyc===9)?'第 2 天':'第 1 天';
  return `${info.icon} 今天是${info.name}${which}（10 天循環${range}）！${info.desc}\n限定料理「${r.name}」${dishPriceText(r)} G 起・${r.desc}。勾上今日菜單，客人會優先點它，滿意額外 +6。`;
 }
 const nx=nextFestival(S.day),info=FESTIVAL_INFO[nx.key],r=festivalRecipe(nx.key);
 return `${info.icon} 下一個節日：${info.name}（第 ${nx.day} 天，還有 ${nx.inDays} 天）。\n限定料理「${r.name}」${dishPriceText(r)} G 起・${r.desc}，先把限定食材記在心裡喔。`;
}
function tableCount(){ensureRestaurantData();
 return 4+Math.max(TABLE_UNLOCKS.filter(u=>S.reputation>=u.rep).length,
  Math.min(3,Number(S.restaurant.boughtTables)||0))} // 聲望解鎖或金幣擴建，取較多者
function nextUnlock(){const extra=tableCount()-4;return extra>=3?null:TABLE_UNLOCKS[extra]} // v1.2.3 依實際桌數，不被提前擴建誤導
function tableLabel(i){return i>=6?'包廂':`${i+1} 號桌`}
function regularById(id){return REGULARS.find(r=>r.id===id)}
function regularRecord(id){
 ensureRestaurantData();
 if(!S.restaurant.regulars[id])
  S.restaurant.regulars[id]={visits:0,sat:0,tips:0,lastDish:'',lastSpecial:false,lastDay:0,friends:0};
 return S.restaurant.regulars[id];
}
function regularLevel(rec){
 let lv=0;REG_LEVELS.forEach((t,i)=>{if(rec.sat>=t.sat)lv=i});return lv;
}
function regularHearts(rec){const lv=regularLevel(rec);return '♥'.repeat(lv)+'♡'.repeat(3-lv)}
// 裝潢與節日真圖疊放層（營業/參觀/裝潢預覽共用）
// v0.9.1：圖層放進與底圖同比例的場景盒，座標用底圖百分比對位
// （掛畫貼中央空牆、燈具掛樑下、壁爐貼左牆、節日拱門框壁爐），
// cover 裁切時圖層跟著底圖走，不再各貼各的。
function diningSceneEl(wrap){
 ensureRestaurantData();
 const scene=el('div','diningScene');
 scene.style.backgroundImage=`url(${DATA.restaurant_dining})`;
 const fest=festivalOf(S.day);
 if(fest)scene.append(img(FESTIVAL_INFO[fest].garland,'decorLayer festGarland'));
 const w=decorLv('wall');
 if(w)scene.append(img(DECOR[1].imgs[w-1],'decorLayer decorWall'+(w>=2?' lv'+w:'')));
 const l=decorLv('light');
 if(l)scene.append(img(DECOR[2].imgs[l-1],'decorLayer '+(l===1?'decorLight1':'decorLight2 lv'+l)));
 const f=decorLv('fire');
 if(f)scene.append(img(DECOR[3].imgs[f-1],'decorLayer decorFire'+(f>=2?' lv'+f:'')));
 if(f&&wrap)wrap.classList.add('fireUp');
 return scene;
}
// 熟客名單（客人圖鑑）：遇見過的看得到個性/最愛/滿意/小費/上次吃什麼
function openGuestBook(back){
 ensureRestaurantData();
 const panel=panelShell('♥ 熟客名單');
 const met=REGULARS.filter(r=>regularRecord(r.id).visits>0);
 panel.append(el('div','bagCap',
  `已認識 ${met.length}/${REGULARS.length} 位客人。客人吃得滿意會累積滿意度：20 熟面孔、50 常客、90 老朋友。熟面孔以上會給小費，常客會帶朋友一起來，還會記得上次吃到的特製。`));
 panel.append(repWrapEl());
 const grid=el('div','guestGrid');
 REGULARS.forEach(r=>{
  const rec=regularRecord(r.id),lv=regularLevel(rec),known=rec.visits>0;
  const card=el('div','guestCard'+(known?'':' unmet'));
  const gim=img(r.sprite,'',r.hue);
  if(!known)gim.style.filter='brightness(0) opacity(.35)';
  card.append(gim);
  const info=el('div','gInfo');
  if(known){
   info.append(el('div','gName',r.name),
    el('div','gHearts',`${regularHearts(rec)} ${REG_LEVELS[lv].name}`),
    el('div','gSub',`${r.personality}\n最愛：${r.fav}\n來訪 ${rec.visits} 次・滿意 ${rec.sat}${lv<3?`（再 ${REG_LEVELS[lv+1].sat-rec.sat} 成${REG_LEVELS[lv+1].name}）`:''}`));
   const bar=el('div','satBar'),fill=el('i');
   fill.style.width=Math.min(100,rec.sat/90*100)+'%';bar.append(fill);info.append(bar);
   info.append(el('div','gSub',
    `小費累計 ${rec.tips} G${rec.friends?`・帶朋友來過 ${rec.friends} 次`:''}\n上次：${rec.lastDish||'還沒吃過'}${rec.lastSpecial?'特製':''}${rec.lastDay?`（第 ${rec.lastDay} 天）`:''}`));
  }else{
   info.append(el('div','gName','？？？'),
    el('div','gSub','還沒遇見\n開店接待客人就會認識'));
  }
  card.append(info);grid.append(card);
 });
 panel.append(grid);
 const btns=el('div','panelBtns');
 const backBtn=el('button','secondary wide','↩ 返回');
 backBtn.onclick=()=>{clearPanelOverlay();if(back)back();else closePanel()};
 btns.append(backBtn);panel.append(btns);
 const headClose=panel.querySelector('.panelHead button');
 if(headClose)headClose.onclick=backBtn.onclick;
 renderParty();
 checkpoint(panelView('guestbook'));
}
// 裝潢升級：金幣購買，預覽與營業畫面都看得出變化，加成明示
let decorMsg='';
function openDecor(back){
 ensureRestaurantData();
 const panel=panelShell(' 裝潢升級');
 panel.append(el('div','bagCap',
  `用金幣升級食堂，客人滿意、小費與特製聲望都會提高（一般餐點只得金錢、特製才加聲望的規則不變）。每種裝潢可升到 Lv.5，只改樣式和加成，不會增加桌數；桌數只由下面的擴建桌位或聲望解鎖決定（目前 ${tableCount()} 桌・客人上限 ${guestCap()} 位）。\n目前金幣 ${S.gold} G・裝潢加成：${decorBonusText()}`));
 if(decorMsg)panel.append(el('div','bagMsg',decorMsg));
 const preview=el('div','decorPreview');
 const scene=diningSceneEl();scene.classList.add('previewScene');
 const tlv=decorLv('table');
 // v0.9.4：預覽地板上擺三張目前的桌椅（後排兩張＋前排一張），
 // 加上牆飾/燈具/壁爐圖層，升級後一眼看得出新樣子，不是空房間
 const tableImg=tlv?DECOR[0].imgs[tlv-1]:'table_set';
 ['pvBackL','pvBackR','pvFront'].forEach(cls=>
  scene.append(img(tableImg,'previewTable '+cls+(tlv?'':' base'))));
 preview.append(scene);
 panel.append(preview);
 const grid=el('div','decorGrid');
 DECOR.forEach(d=>{
  const lv=decorLv(d.key),maxed=lv>=5;
  const card=el('div','decorCard');
  card.append(img(d.imgs[Math.min(4,lv)]),
   el('div','dName',`${d.icon} ${d.name}`),
   el('div','dPips','●'.repeat(lv)+'○'.repeat(5-lv)+`Lv.${lv}`),
   el('div','dSub',lv?`現在：${d.names[lv-1]}\n加成：${d.bonus[lv-1]}`:'現在：還沒升級'));
  if(!maxed){
   card.append(el('div','dSub',`下一級：${d.names[lv]}（圖為下一級）\n加成：${d.bonus[lv]}`));
   const cost=d.costs[lv],afford=S.gold>=cost;
   const buy=el('button','',afford?`升級（${cost} G）`:`金幣不足（需要 ${cost} G）`);
   buy.disabled=!afford;
   buy.onclick=()=>{
    // v0.9.7：防幽靈連點——面板重繪後新按鈕在同一位置，手機一次點按
    // 可能被合成第二次 click 連買兩級看起來像「升一次就全滿」
    if(buy.disabled||window.__decorLock)return;
    if(S.gold<cost||decorLv(d.key)!==lv||lv>=5)return;
    window.__decorLock=true;setTimeout(()=>{window.__decorLock=false},900);
    buy.disabled=true;
    S.gold-=cost;S.restaurant.decor[d.key]=lv+1;
    decorMsg=`${d.name}升級成「${d.names[lv]}」！加成：${d.bonus[lv]}。桌數維持 ${tableCount()} 桌（裝潢只改樣式加成，不加桌）。回食堂看看新樣子吧。`;
    sfx('coin');renderParty();openDecor(back);
   };
   card.append(buy);
  }else{
   card.append(el('div','dSub','已滿級'));
  }
  grid.append(card);
 });
 panel.append(grid);
 // v1.0.0 金幣去處：擴建桌位＋高級食材採購，裝潢滿級後錢還是有地方花
 panel.append(el('div','spendHead',' 金幣去處'));
 const spendGrid=el('div','decorGrid');
 const extra=tableCount()-4,expandDone=extra>=3;
 const exCard=el('div','decorCard');
 exCard.append(img(expandDone||extra>=2?'private_room':(decorLv('table')?DECOR[0].imgs[decorLv('table')-1]:'table_set')),
  el('div','dName',' 擴建桌位'),
  el('div','dPips','●'.repeat(extra)+'○'.repeat(3-extra)+`${tableCount()} 桌`),
  el('div','dSub',expandDone?`第 5 桌・第 6 桌・包廂全開張了，客人上限 ${guestCap()} 位`
   :`下一擴建：${TABLE_UNLOCKS[extra].label}（聲望 ${TABLE_UNLOCKS[extra].rep.toFixed(1)} 也可免費解鎖，花金幣提前開張）。擴建後客人上限 +1（${guestCap()}→${guestCap()+1} 位）${extra>=2?'，包廂客人付 +50%':''}`));
 if(!expandDone){
  const cost=EXPANSION_COSTS[extra],afford=S.gold>=cost;
  const buy=el('button','',afford?`擴建${TABLE_UNLOCKS[extra].label}（${cost} G）`:`金幣不足（需要 ${cost} G）`);
  buy.disabled=!afford;
  buy.onclick=()=>{
   if(buy.disabled||window.__decorLock)return;
   if(S.gold<cost||tableCount()-4!==extra)return;
   window.__decorLock=true;setTimeout(()=>{window.__decorLock=false},900);
   buy.disabled=true;
   S.gold-=cost;S.restaurant.boughtTables=extra+1;
   S.restaurant.announcedTables=tableCount();
   if(typeof R!=='undefined'&&R&&R.tables&&!R.closed){ // 營業中擴建：新桌立刻擺出來接客，客人上限同步 +1
    R.guestCap=guestCap();
    while(R.tables.length<tableCount()){R.tables.push(null);seatGuest(R.tables.length-1)}
    R.msg=`${TABLE_UNLOCKS[extra].label}擴建開張！新客人入座了。`;
   }
   decorMsg=`擴建完成：${TABLE_UNLOCKS[extra].label}開張！現在共 ${tableCount()} 桌，客人上限 ${guestCap()} 位，開店能多接待一位客人。`;
   sfx('coin');renderParty();openDecor(back);
  };
  exCard.append(buy);
 }else exCard.append(el('div','dSub','已全擴建'));
 spendGrid.append(exCard);
 const premCount=S.restaurant.premiumDay===S.day?(S.restaurant.premiumCount||0):0;
 const premPrice=premCount<5?[500,800,1200,1800,2600][premCount]:2600+(premCount-4)*1000;
 // v1.1.2：高級食材隨時可買——以前營業中說不能買、沒營業說回來開店前買，
 // 兩個條件互斥變死循環。買入的食材標 premium，打烊/隔天保留，下次開店加入特製。
 const premOK=true;
 const prCard=el('div','decorCard');
 prCard.append(img('dish_star'),
  el('div','dName',' 高級食材採購'),
  el('div','dSub',`買 2 份罕見食材（稀有以上），隨時可買。加入食材後，下次設定今日菜單時自動加入特製，客人吃到聲望上升；營業中買的會留到下次開店，不會壞掉。\n今日已採購 ${premCount} 次・越買越貴，明天價格重置`));
 const prBuy=el('button','',S.gold>=premPrice?`採購 2 份（${premPrice} G）`:`金幣不足（需要 ${premPrice} G）`);
 prBuy.disabled=!premOK||S.gold<premPrice;
 prBuy.onclick=()=>{
  if(prBuy.disabled||window.__decorLock)return;
  if(S.gold<premPrice)return;
  window.__decorLock=true;setTimeout(()=>{window.__decorLock=false},900);
  prBuy.disabled=true;
  S.gold-=premPrice;
  S.restaurant.premiumDay=S.day;S.restaurant.premiumCount=premCount+1;
  const d=Math.max(1,S.maxDepth||S.depth||1);
  const pool=[{name:'史萊姆果凍',icon:'ing_jelly'},{name:'夜翼莓果',icon:'ing_berry'},{name:'紫晶菇',icon:'ing_crystal'}];
  if(d>=3)pool.push({name:'秘製香料',icon:'ing_spice'});
  if(d>=4)pool.push({name:'熾心辣椒',icon:'ing_chili'});
  if(d>=5)pool.push({name:'洞窟蟹肉',icon:'ing_crab'});
  if(d>=6)pool.push({name:'熾心晶鹽',icon:'ing_salt'});
  if(d>=7)pool.push({name:'星光蜂蜜',icon:'ing_honey'},{name:'冰晶薄荷',icon:'ing_mint'});
  if(d>=9)pool.push({name:'櫻花蜜桃',icon:'ing_peach'});if(d>=10)pool.push({name:'星砂珍珠貝',icon:'ing_pearl'});
  if(d>=11)pool.push({name:'天空茶葉',icon:'ing_tea'});if(d>=12)pool.push({name:'龍焰番茄',icon:'ing_tomato'});
 if(d>=13)pool.push({name:'翡翠竹筍',icon:'ing_bamboo'});if(d>=14)pool.push({name:'星夜葡萄',icon:'ing_grape'});
 if(d>=15)pool.push({name:'宇治抹茶',icon:'ing_matcha'});if(d>=16)pool.push({name:'熔岩起司',icon:'ing_cheese'});
  const got=[];
  for(let i=0;i<2;i++){
   const base=pool[Math.floor(Math.random()*pool.length)],roll=Math.random();
   const tier=roll<.05?ING_RARITY[4]:roll<.25?ING_RARITY[3]:ING_RARITY[2];
   const item={...base,...tier,premium:true,keepNext:S.scene==='shop'}; // 營業中買的留到下次開店，今天客人不會吃掉
   S.ingredients.push(item);got.push(`【${item.rarity}】${item.name}`);
  }
  decorMsg=S.scene==='shop'
   ?`採購到 ${got.join('、')}！已放入食材，下次設定今日菜單時會自動加入特製（不會壞掉）。`
   :`採購到 ${got.join('、')}！設定今日菜單時會自動加入特製。`;
  sfx('coin');renderParty();openDecor(back);
 };
 prCard.append(prBuy);
 spendGrid.append(prCard);
 // v1.2.3 長期支出：食譜研究（提前解鎖下一道熟練度食譜）＋夥伴訓練（每日一次）
 const nextRecipe=nextProfRecipe();
 const researchCount=Math.max(0,Number(S.recipeResearchCount)||0);
 const researchCost=500+researchCount*250;
 const rsCard=el('div','decorCard');
 rsCard.append(img(nextRecipe?nextRecipe.img:'menu_book'),
  el('div','dName',' 食譜研究'),
  el('div','dSub',nextRecipe
   ?`花金幣提前研究「${nextRecipe.name}」（原本熟練度 ${nextRecipe.prof} 解鎖，目前 ${profTotal()}）。研究後立刻能上今日菜單。`
   :'熟練度食譜全解鎖了，不用再研究。'));
 const rsBuy=el('button','',!nextRecipe?'已全解鎖':S.gold>=researchCost?`研究「${nextRecipe.name}」（${researchCost} G）`:`金幣不足（需要 ${researchCost} G）`);
 rsBuy.disabled=!nextRecipe||S.gold<researchCost;
 rsBuy.onclick=()=>{
  if(rsBuy.disabled||window.__decorLock||!nextRecipe||S.gold<researchCost)return;
  window.__decorLock=true;setTimeout(()=>{window.__decorLock=false},900);rsBuy.disabled=true;
  S.gold-=researchCost;S.recipeResearchCount=researchCount+1;
  if(!S.recipes.includes(nextRecipe.name))S.recipes.push(nextRecipe.name);
  decorMsg=`食譜研究完成：「${nextRecipe.name}」提前解鎖！設定今日菜單就能上桌。`;
  sfx('coin');renderParty();openDecor(back);
 };
 rsCard.append(rsBuy);spendGrid.append(rsCard);
 ensureDailyEconomy();
 const trainCost=300,trainedToday=S.trainingDay===S.day;
 const trCard=el('div','decorCard');
 trCard.append(img('prof_badge'),
  el('div','dName',' 夥伴訓練'),
  el('div','dSub',trainedToday?'今天訓練過了，明天再來。':'全隊經驗 +40、夥伴好感 +4（受每日上限 +12 約束）。每日一次，是選擇不是稅。'));
 const trBuy=el('button','',trainedToday?'今日已訓練':S.party.length<4?'先招募滿 4 人':S.gold>=trainCost?`訓練（${trainCost} G）`:`金幣不足（需要 ${trainCost} G）`);
 trBuy.disabled=trainedToday||S.party.length<4||S.gold<trainCost;
 trBuy.onclick=()=>{
  if(trBuy.disabled||window.__decorLock||S.gold<trainCost||S.trainingDay===S.day)return;
  window.__decorLock=true;setTimeout(()=>{window.__decorLock=false},900);trBuy.disabled=true;
  S.gold-=trainCost;S.trainingDay=S.day;
  const expR=gainExp(40),bondNote=gainAffinity(4,'夥伴訓練');
  decorMsg=`夥伴訓練完成！經驗 +40（${S.exp}/${expNeed(S.party[0].lv)}）${expR.leveled?`，全員升到 Lv.${expR.toLv}！`:''}${bondNote?'\n'+bondNote:''}`;
  sfx('coin');renderParty();openDecor(back);
 };
 trCard.append(trBuy);spendGrid.append(trCard);
 panel.append(spendGrid);
 const btns=el('div','panelBtns');
 const backBtn=el('button','secondary wide','↩ 返回');
 // v0.9.4：先移除面板覆蓋層再返回。營業中 back 是 renderShop，
 // 以前沒清覆蓋層，商店在面板底下重繪、面板還蓋著，看起來按了沒反應卡住
 backBtn.onclick=()=>{decorMsg='';clearPanelOverlay();if(back)back();else closePanel()};
 btns.append(backBtn);panel.append(btns);
 const headClose=panel.querySelector('.panelHead button');
 if(headClose)headClose.onclick=backBtn.onclick;
 renderParty();
 checkpoint(panelView('decor'));
}
function restaurantVisit(){
 clearPanelOverlay();
 if(S.returnedToday){restaurant();return} // 已回城結算才進正式二選一
 S.scene='restaurant';
 const st=setStage('restaurant_dining');st.classList.add('diningStage');
 const wrap=el('div','shopWrap');st.append(wrap);
 wrap.append(diningSceneEl(wrap));
 const strip=el('div','shopStrip');
 const fest=festivalOf(S.day);
 strip.append(el('span','stripTitle',' 地下城食堂'+(fest?`・${FESTIVAL_INFO[fest].icon}${FESTIVAL_INFO[fest].name}`:'')),
  el('span','stripStats',`聲望 ${repStars()}・熟練度 ${profTotal()}・食材 ${S.ingredients.length} 份・${tableCount()} 桌`));
 const menuBtn=el('button','',' 菜單');menuBtn.onclick=openMenu;strip.append(menuBtn);
 wrap.append(strip);
 const vt=el('div','visitTables n'+tableCount());
 for(let i=0;i<tableCount();i++){const cell=el('div','visitCell'+(i>=6?' privateCell':''));cell.append(makeTableScene(i,null));vt.append(cell)}
 wrap.append(vt);renderParty();
 const hasFood=S.ingredients.length>0;
 dialogue('地下城食堂',
  (hasFood?`還沒進地下城，食堂裡有 ${S.ingredients.length} 份醃漬/保留食材。可以先去冒險，不會被迫跳過今天；開店或全隊吃掉才會結束今天。`
   :'還沒收集食材，還不能開店。先去橡木酒館招募夥伴、深入地下城收集食材，回來就能開店經營囉！')
  +'\n'+festivalBannerText(),
  [['↓ 進地下城',tryEnterDungeon],
   ['回地圖',()=>startMap(),true],
   ['去橡木酒館招募',()=>tavern('老闆娘：歡迎光臨橡木酒館！今天有幾位冒險者在找隊伍喔。'),true],
   ...(hasFood?[['開店經營（結束今天）',openMenuSetup,true],
                ['全隊吃掉（結束今天 → 隔天）',confirmEatDish,true]]:[]),
   [T('sigBtn',{done:!!S.dailySignature}),()=>openSignatureTrial(restaurantVisit),true,S.ingredients.length<2&&!S.dailySignature],
   ['看菜單',openMenu,true],
   ['♥ 熟客名單',()=>openGuestBook(restaurantVisit),true],
   ['裝潢升級',()=>openDecor(restaurantVisit),true],
   ['後院合成台（失敗裝備消失）',()=>openSynthesis('yard'),true]]);
 const bo=dailyOrderBannerEl();if(bo)$('stage').append(bo);
 $('bottom').classList.add('visitBottom');
 checkpoint({name:'restaurantVisit'});
}
function restaurant(){
 clearPanelOverlay();
 S.scene='restaurant';
 cookStage('restaurant',' 地下城食堂',S.ingredients,S.ingredients.length);
 // v0.9.5：開張畫面簡潔——菜單本「今日菜單」點進去選菜看食材，
 // 開店經營/全隊吃掉按鈕完整在畫面內不被底欄切掉
 sellEatChoice(openMenuSetup,confirmEatDish);
 const row=el('div','btnrow mgmtRow');
 const mapBtn=el('button','secondary','回地圖');mapBtn.onclick=()=>startMap();row.append(mapBtn);
 const menuBtn=el('button','secondary',' 看菜單');menuBtn.onclick=openMenu;row.append(menuBtn);
 const guestBtn=el('button','secondary','♥ 熟客名單');guestBtn.onclick=()=>openGuestBook(restaurant);row.append(guestBtn);
 const decorBtn=el('button','secondary',' 裝潢升級');decorBtn.onclick=()=>openDecor(restaurant);row.append(decorBtn);
 const sigBtn=el('button','secondary',T('sigBtn',{done:!!S.dailySignature}));sigBtn.disabled=S.ingredients.length<2&&!S.dailySignature;
 sigBtn.onclick=()=>openSignatureTrial(restaurant);row.append(sigBtn);
 const syn=el('button','secondary',`合成台 ${bagUsed()}/${BAG_CAP}（失敗消失）`);
 syn.onclick=()=>openSynthesis('yard');row.append(syn);$('bottom').append(row);
 const bo=dailyOrderBannerEl();if(bo)$('stage').append(bo);
 checkpoint({name:'restaurant'});
}
// ===== 全隊吃掉（原有增益路徑）=====
function confirmEatDish(){
 dialogue('全隊吃掉','全隊吃掉會回復 40 HP、MP 全滿，明天攻擊 +3，並直接結束今天、進入隔天。確定嗎？',
  [['確定全隊吃掉（結束今天 → 隔天）',eatDish],
   ['↩ 先不要，回去想想',()=>{if(S.returnedToday)restaurant();else restaurantVisit()},true]]);
}
async function eatDish(){
 MENU=null;S.todayMenu=null;
 const ings=[...S.ingredients];
 const used=ings.map(i=>`【${i.rarity}】${i.name}`).join('、')||'村莊蔬菜';
 const rareUsed=ings.some(i=>i.value>=55);
 const dish=!ings.length?'村莊蔬菜湯':((rareUsed&&S.recipes.includes('星塵燉鍋'))?'星塵燉鍋':dishForIngredients(ings));
 dialogue('小餐館開張','大家圍著鍋等開飯，食材下鍋囉……咕嘟咕嘟！',[]);
 await animateIntoPot(ings,ings.length);
 S.ingredients=[];const profR=gainProficiency(1);
 S.foodBuff=3; // 明天當日增益，不疊加、不永久
 recordDish(dish);S.party.forEach(h=>{if(h.hp>0){h.hp=Math.min(h.maxHp,h.hp+40);h.mp=h.maxMp}});
 const bondNote=gainAffinity(6,'全隊料理',cookingTraitExtra(ings));
 let unlock='';
 if(!S.recipes.includes('星塵燉鍋')&&(rareUsed||S.proficiency>=1)){S.recipes.push('星塵燉鍋');unlock='\n 新食譜解鎖：「星塵燉鍋」！（熟練度／稀有食材解鎖）下次售價更高。'}
 unlock+=`\n 熟練度 +1（共 ${profR.total}）。${profLineText()}${profR.note}`;
 renderParty();
 dishReveal({dish,ings,
  effectText:'全隊回復 40 HP、MP 全滿，明天全隊攻擊 +3（只限明天、不疊加）'+(bondNote?'\n'+bondNote:''),
  buttonLabel:' 開動！',
  onDone:()=>showBondScenes(()=>{
   const eatText=`大家把用${used}做的菜吃光光！回復 40 HP、MP 全滿，明天全隊攻擊 +3（只限明天，後天就沒有了，不會永久疊加）。${unlock}${bondNote?'\n'+bondNote:''}\n食材吃完了，明天再去酒館招募夥伴、深入地下城找寶物和食材吧！`;
   dialogue('全隊',eatText,
    [[`第 ${S.day+1} 天：回酒館招募夥伴`,nextDay],
     ['開新存檔（重新開始）',()=>confirmNewGame(),true,false,'replayBtn']]);
   checkpoint({name:'eatDone',text:eatText});
  })});
}
// ===== 開店經營：先設定今日菜單，客人只點菜單上做得出來的料理 =====
// 特製餐點：菜單設定時加入罕見食材（黃色稀有以上），加入幾份＝幾份特製；
// 吃到特製的客人滿意度上升＋聲望增加（越稀有加越多），一般餐點只得金錢、不加聲望。
// 特製份數賣完回到一般版繼續賣；某道食材用完標售完，後續客人不再點那道，不扣分不生氣。
let R=null,MENU=null;
const GUESTS_PER_DAY=6;
const SOUP_RECIPE={name:'村莊蔬菜湯',img:'dish_village',base:25,soup:true,desc:'保底常駐，不需食材'};
function ensureDailyOrder(){
 if(!S)return null;
 if(S.dailyOrder&&S.dailyOrder.day===S.day)return S.dailyOrder;
 const unlocked=RECIPES.filter(r=>S.recipes.includes(r.name));
 const regPool=REGULARS.filter(r=>unlocked.some(u=>u.name===r.fav));
 const reg=regPool.length?regPool[rnd(0,regPool.length-1)]:REGULARS[rnd(0,REGULARS.length-1)];
 const rec=unlocked.find(u=>u.name===reg.fav)||unlocked[0]||RECIPES[0];
 const special=S.day>=2&&(S.maxDepth||S.lastDepth||1)>=2&&Math.random()<0.4;
 S.dailyOrder={day:S.day,guestId:reg.id,guestName:reg.name,dish:rec.name,mainIng:rec.main||'',
  special,bonusGold:120+Math.min(180,(S.day-1)*15),bonusRep:0.35,done:false};
 return S.dailyOrder;
}
function dailyOrderVars(){
 const o=ensureDailyOrder();if(!o)return null;
 return {guest:o.guestName,dish:o.dish,ing:o.mainIng,special:o.special,gold:o.bonusGold,rep:o.bonusRep.toFixed(2),done:o.done};
}
function dailyOrderBannerEl(){
 const v=dailyOrderVars();if(!v)return null;
 return tEl('div','bountyBanner'+(v.done?' done':''),'dailyOrderBanner',v);
}
function openSignatureTrial(onBack){
 if(S.dailySignature){
  const p=panelShell(T('sigTitle'));
  p.append(tEl('div','bagMsg','sigDoneMsg',{name:S.dailySignature.name}));
  const back=el('button','secondary wide','返回');back.onclick=()=>{clearPanelOverlay();if(onBack)onBack()};
  const btns=el('div','panelBtns');btns.append(back);p.append(btns);return;
 }
 const picked=[];
 const render=()=>{
  const p=panelShell(T('sigTitle'));
  const headClose=p.querySelector('.panelHead button');
  if(headClose)headClose.onclick=()=>{clearPanelOverlay();if(onBack)onBack()};
  p.append(tEl('div','bagMsg','sigDesc'));
  if(S.ingredients.length<2){
   p.append(tEl('div','bagMsg warn','sigNeedTwo'));
   return;
  }
  const grid=el('div','bagGrid');
  S.ingredients.forEach((ing,idx)=>{
   const sel=picked.includes(idx);
   const card=el('button','bagCard'+(sel?' selected':''));
   card.style.borderColor=ing.color||'#c9a24b';
   const nm=el('div','bName',ing.name);nm.style.color=ing.color||'#fff8e7';
   card.append(img(ing.icon),nm,el('div','bSub',`【${ing.rarity}】\n${sel?'✓ 已選取':'點選加入試作'}`));
   card.onclick=()=>{
    const k=picked.indexOf(idx);
    if(k>=0)picked.splice(k,1);
    else if(picked.length<2)picked.push(idx);
    sfx('click');render();
   };
   grid.append(card);
  });
  p.append(grid);
  const btns=el('div','panelBtns');
  const go=el('button','wide',picked.length===2?'★ 開始試作今日特餐（消耗 2 份食材）':`請再選 ${2-picked.length} 份食材`);
  go.disabled=picked.length!==2;
  go.onclick=()=>{
   const pair=picked.sort((a,b)=>b-a).map(idx=>S.ingredients.splice(idx,1)[0]);
   const baseName=dishForIngredients(pair);
   const baseRec=RECIPES.find(r=>r.name===baseName)||RECIPES[0];
   const valSum=pair.reduce((a,x)=>a+(x.value||20),0);
   const price=Math.max(45,Math.round((baseRec.base*.78+valSum*.45)*1.4/5)*5);
   const sigName=`主廚特調・${baseRec.name}`;
   S.dailySignature={name:sigName,img:baseRec.img,base:baseRec.base,price,signature:true,
    servingsLeft:1,bonusRep:0.3,desc:`今日試作限定（${pair.map(x=>x.name).join('＋')}）・售價 +40%・聲望 +0.30`};
   gainProficiency(3);
   if(MENU){MENU.picked.add(sigName);MENU.msg=T('sigCreated',{name:sigName,price})}
   sfx('dish');renderParty();clearPanelOverlay();
   if(onBack)onBack();
  };
  btns.append(go);p.append(btns);
 };
 render();
}
function dishPriceText(r){return r&&r.signature?r.price:r&&r.soup?15:Math.round((r?r.base:0)*.58)} // v1.2.3 菜單起價與實際付款同步下修
const REP_BY_RARITY={'稀有':0.25,'珍稀':0.5,'傳奇':1};
function guestCap(){return GUESTS_PER_DAY+(tableCount()-4)+(S.reputation>=4?1:0)+(S.reputation>=5?1:0)} // v1.1.3 客人上限=基礎6+多出桌位+聲望加成，擴建真的多接待
function repGuests(){return guestCap()}
function repWrapEl(){
 const wrap=el('div','repWrap');
 const bonus=Math.round((S.reputation-3)*8);
 wrap.append(el('div','repLine',
  `聲望 ${repStars()} ${S.reputation.toFixed(2)}/5・售價加成 ${bonus>=0?'+':''}${bonus}%・今日客人上限 ${guestCap()} 位（基礎 ${GUESTS_PER_DAY}＋桌位 +${tableCount()-4}＋聲望 +${(S.reputation>=4?1:0)+(S.reputation>=5?1:0)}）`));
 const bar=el('div','repBar');const fill=el('i');
 fill.style.width=Math.min(100,S.reputation/5*100)+'%';bar.append(fill);wrap.append(bar);
 wrap.append(el('div','repLine',S.reputation>=5
  ?'聲望滿級：聲望客人上限 +2，售價加成最高。每多一張桌（擴建或聲望解鎖）客人上限再 +1。'
  :S.reputation>=4
   ?'已達聲望 4.0：客人上限 +1。聲望到 5.0 再 +1。每多一張桌客人上限也 +1。特製餐點才會增加聲望。'
   :'聲望到 4.0：客人上限 +1；到 5.0：再 +1。每多一張桌（擴建或聲望解鎖）客人上限也 +1。特製餐點（加罕見食材）才會增加聲望，一般餐點只得金錢。'));
 wrap.append(el('div','repLine',profLineText()+'。接待客人 +1、全隊料理 +1、流浪廚師進修 +5。'));
 const nx=nextUnlock();
 const unlocked=TABLE_UNLOCKS.slice(0,Math.max(0,tableCount()-4)).map(u=>`${u.icon}${u.label}`);
 if(nx){
  const prev=TABLE_UNLOCKS.filter(u=>u.rep<nx.rep).pop();
  const from=prev?prev.rep:3.0;
  const pct=Math.max(0,Math.min(100,(S.reputation-from)/(nx.rep-from)*100));
  wrap.append(el('div','repLine',
   `桌子解鎖：目前 ${tableCount()} 桌${unlocked.length?`（已開張 ${unlocked.join('、')}）`:''}・下一張 ${nx.icon}${nx.label}（聲望 ${nx.rep.toFixed(1)} 免費解鎖，或花 ${EXPANSION_COSTS[tableCount()-4]} G 提前開張）${nx.label==='包廂'?'，包廂客人付 +50%':''}`));
  const ubar=el('div','unlockBar'),ufill=el('i');
  ufill.style.width=pct+'%';ubar.append(ufill);wrap.append(ubar);
 }else{
  wrap.append(el('div','repLine',`桌子解鎖：目前 ${tableCount()} 桌（已解鎖 ${unlocked.join('、')}），包廂客人付 +50%。`));
 }
 return wrap;
}
function menuCandidates(){
 ensureProficiencyUnlocks();
 const fest=festivalOf(S.day);
 return [...(S.dailySignature&&S.dailySignature.servingsLeft>0?[S.dailySignature]:[]),
  ...RECIPES.filter(r=>S.recipes.includes(r.name)),
  ...(fest?[festivalRecipe(fest)]:[]),SOUP_RECIPE];
}
function rareIngredients(){return S.ingredients.filter(i=>i.value>=55).sort((a,b)=>a.value-b.value)}
function maxServings(recipe,pool){
 if(recipe.soup)return Infinity;
 if(recipe.signature)return recipe.servingsLeft||0;
 pool=pool||S.ingredients;
 let n=Math.floor(pool.length/2);
 if(recipe.needs)recipe.needs.forEach(name=>{n=Math.min(n,pool.filter(x=>x.name===name).length)});
 if(recipe.main)n=Math.min(n,pool.filter(x=>x.name===recipe.main).length);
 if(recipe.needsRare)n=Math.min(n,pool.filter(x=>x.value>=55).length);
 return n;
}
function openMenuSetup(){
 S.scene='restaurant';
 if(!MENU){
  MENU={picked:new Set(),specialItems:{},msg:''};
  let totalServ=0;
  menuCandidates().forEach(r=>{if(!r.soup){const s=maxServings(r);if(s>0){MENU.picked.add(r.name);totalServ+=s}}});
  if(!MENU.picked.size||totalServ<guestCap())MENU.picked.add(SOUP_RECIPE.name);
 }
 renderMenuSetup();
}
// 特製改成逐份指定罕見食材（點圖示加入這道、再點取消）；舊存檔只有份數，自動遷移成指定食材
function ensureMenuSpecial(){
 if(!MENU)return;
 if(!MENU.specialItems){
  MENU.specialItems={};
  const rares=rareIngredients();let ri=0;
  menuCandidates().forEach(r=>{
   const n=(MENU.special&&MENU.special[r.name])||0;
   MENU.specialItems[r.name]=rares.slice(ri,ri+n);ri+=n;
  });
  delete MENU.special;
 }
 const seen=new Set();
 Object.keys(MENU.specialItems).forEach(k=>{
  MENU.specialItems[k]=(MENU.specialItems[k]||[]).filter(x=>{
   if(!x||!S.ingredients.includes(x)||seen.has(x))return false;
   seen.add(x);return true;
  });
 });
}
function menuSpecialOf(name){return (MENU.specialItems&&MENU.specialItems[name])||[]}
// v1.1.3 特製自動分配：罕見食材先自動加入今日菜單料理（主食材對應優先、其餘平均分散），
// 玩家想改再點圖示調整；手動取消的不會被自動塞回去，新買的高級食材會自動加入
function autoAssignSpecials(){
 ensureMenuSpecial();
 if(!MENU.autoAssigned)MENU.autoAssigned=new Set();
 const assigned=new Set();
 Object.values(MENU.specialItems).forEach(items=>items.forEach(x=>assigned.add(x)));
 const picked=menuCandidates().filter(r=>!r.soup&&MENU.picked.has(r.name)&&maxServings(r)>0);
 let added=0;
 for(const item of rareIngredients()){
  if(assigned.has(item)||MENU.autoAssigned.has(item))continue;
  MENU.autoAssigned.add(item);
  const cands=picked.filter(r=>menuSpecialOf(r.name).length<maxServings(r));
  if(!cands.length)continue;
  cands.sort((a,b)=>{
   const score=r=>(r.main===item.name?0:(r.needs&&r.needs.includes(item.name)?1:r.needsRare?2:3));
   return score(a)-score(b)||menuSpecialOf(a.name).length-menuSpecialOf(b.name).length||b.base-a.base;
  });
  const target=cands[0];
  MENU.specialItems[target.name]=[...menuSpecialOf(target.name),item];
  assigned.add(item);added++;
 }
 return added;
}
function menuRepOf(items){return items.reduce((a,x)=>a+(REP_BY_RARITY[x.rarity]||0.25),0)}
function fmtRep(n){return String(Math.round(n*100)/100)}
function renderMenuSetup(){
 ensureMenuSpecial();
 const autoAdded=autoAssignSpecials();
 if(autoAdded&&!MENU.msg)MENU.msg=`已自動把 ${autoAdded} 份罕見食材加入特製，客人吃到聲望上升。想換料理點圖示就能調整。`;
 // 按 ＋／－ 或晶片後面板重繪，捲動位置保留原地，不跳回頂部害人重新捲找按鈕
 const oldScroll=document.querySelector('#panelOverlay .menuScroll');
 const keepScroll=oldScroll?oldScroll.scrollTop:0;
 const panel=panelShell(' 設定今日菜單');
 panel.classList.add('menuPanel'); // v1.0.0 標題＋可捲內容＋底部固定欄，固定欄不遮料理卡
 const scroll=el('div','menuScroll');panel.append(scroll);
 // v1.3.0 Lila：進畫面先看到料理圖卡直接點選，不用往下拉；
 // 聲望/熟練度/節日/食材改圖示短標列，詳細規則收進下方點開才看
 const chips=el('div','menuChips');
 const mchip=(icon,text,title)=>{const c=el('span','menuChip');if(icon)c.append(img(icon));c.append(el('span','',text));if(title)c.title=title;return c};
 chips.append(mchip(null,`聲望 ${repStars()} ${S.reputation.toFixed(2)}`,'聲望'),
  mchip('prof_badge',`熟練度 ${profTotal()}`,'熟練度'),
  mchip(null,`客人上限 ${guestCap()} 位`,'客人上限'),
  mchip(null,`${tableCount()} 桌`,'桌子'));
 const festNow=festivalOf(S.day);
 if(festNow)chips.append(mchip(null,`${FESTIVAL_INFO[festNow].icon} ${FESTIVAL_INFO[festNow].name}`,'節日'));
 const ingCount={};S.ingredients.forEach(i=>{ingCount[i.icon]=(ingCount[i.icon]||{name:i.name,n:0});ingCount[i.icon].n++});
 Object.entries(ingCount).forEach(([icon,v])=>chips.append(mchip(icon,`×${v.n}`,v.name)));
 const gBtn=el('button','secondary','♥ 熟客');gBtn.onclick=()=>openGuestBook(renderMenuSetup);
 const dBtn=el('button','secondary','裝潢');dBtn.onclick=()=>openDecor(renderMenuSetup);
 const sBtn=el('button','secondary',T('sigBtn',{done:!!S.dailySignature}));sBtn.disabled=S.ingredients.length<2&&!S.dailySignature;
 sBtn.onclick=()=>openSignatureTrial(renderMenuSetup);
 const mgmtChip=el('span','menuChip');mgmtChip.append(gBtn,dBtn,sBtn);chips.append(mgmtChip);
 scroll.append(chips);
 const boEl=dailyOrderBannerEl();if(boEl)scroll.append(boEl);
 const rares=rareIngredients();
 const assignedTo=new Map();
 Object.entries(MENU.specialItems).forEach(([name,items])=>items.forEach(x=>assignedTo.set(x,name)));
 const totalSpecial=assignedTo.size;
 const totalRep=menuRepOf([...assignedTo.keys()]);
 if(MENU.msg)scroll.append(el('div','bagMsg warn',MENU.msg));
 const grid=el('div','menuGrid');
 menuCandidates().forEach(r=>{
  const serv=maxServings(r),makeable=r.soup||serv>0,picked=MENU.picked.has(r.name);
  const spItems=menuSpecialOf(r.name),sp=spItems.length;
  const card=el('div','menuCard'+(makeable?' selectable':' unmakeable')+(picked?' picked':''));
  card.append(img(r.img));
  if(picked)card.append(el('div','pickBadge','✓ 今日菜單'));
  const ord=ensureDailyOrder();
  if(ord&&!ord.done&&r.name===ord.dish)card.append(el('div','bountyBadge','★ 今日懸賞'));
  if(r.signature)card.append(el('div','specialBadge','★ 主廚特餐'));
  if(r.festival)card.append(el('div','festBadge',`${FESTIVAL_INFO[r.festival].icon} 節日限定`));
  if(sp>0)card.append(el('div','specialBadge',`特製 ×${sp}`));
  card.append(el('div','mName',r.name),
   el('div','mSub',r.soup?`${dishPriceText(r)} G\n保底常駐・不需食材`
    :r.signature?`${dishPriceText(r)} G・限定 ${serv} 份\n${r.desc}`
    :makeable?`${dishPriceText(r)} G 起・可做約 ${serv} 份\n${r.desc}`
    :`${dishPriceText(r)} G 起\n食材不足，不可上菜單\n${r.desc}`));
  if(picked&&!r.soup&&!r.signature){
   // 罕見食材區：大圖示逐份點選，整個區不觸發料理卡勾選，手指點偏也不會誤取消
   const zone=el('div','rareZone'+(rares.length?'':' none'));
   zone.onclick=e=>e.stopPropagation();
   if(!rares.length){
    zone.append(el('div','rareTitle',' 沒有罕見食材（黃色稀有以上）\n這道只能做一般版，只得金錢'));
   }else{
    zone.append(el('div','rareTitle',sp
     ?`特製 ×${sp}・聲望預估 +${fmtRep(menuRepOf(spItems))}`
     :' 點罕見食材加入特製'));
    const icons=el('div','rareIcons');
    rares.forEach(item=>{
     const owner=assignedTo.get(item),here=owner===r.name;
     const chip=el('button','rareChip'+(here?' assigned':owner?' elsewhere':''));
     chip.setAttribute('aria-label',`【${item.rarity}】${item.name}`+(here?'，已加入這道，再點取消':owner?`，已用在${owner}，點了移到這道`:'，點了加入這道特製'));
     const im=img(item.icon);chip.append(im,
      el('span','chipName',item.name));
     const rl=el('span','chipRarity',`【${item.rarity}】`);
     rl.style.color=item.color||'#ffe14d';chip.append(rl);
     if(here)chip.append(el('span','chipBadge','✓ 特製'));
     else if(owner)chip.append(el('span','chipBadge','他道'));
     chip.onclick=e=>{
      e.stopPropagation();
      if(here){
       MENU.specialItems[r.name]=spItems.filter(x=>x!==item);
       MENU.msg=`已取消：【${item.rarity}】${item.name} 不加入「${r.name}」了。`;
       sfx('click');
      }else if(sp>=serv){
       MENU.msg=`「${r.name}」今天最多做 ${serv} 份，特製不能再加了。`;
       sfx('click');
      }else{
       if(owner)MENU.specialItems[owner]=menuSpecialOf(owner).filter(x=>x!==item);
       MENU.specialItems[r.name]=[...spItems,item];
       MENU.msg=`【${item.rarity}】${item.name} 加入「${r.name}」特製！客人吃到聲望 +${fmtRep(REP_BY_RARITY[item.rarity]||0.25)}。`;
       sfx('gather');
      }
      renderMenuSetup();
     };
     icons.append(chip);
    });
    zone.append(icons);
    const row=el('div','specialRow');
    const minus=el('button','secondary','－');
    minus.setAttribute('aria-label',`減少「${r.name}」特製份數`);
    minus.onclick=e=>{
     e.stopPropagation();
     if(!sp){MENU.msg=`「${r.name}」還沒有加入罕見食材，點上面的圖示或 ＋ 加入。`;sfx('click')}
     else{
      const removed=spItems[spItems.length-1];
      MENU.specialItems[r.name]=spItems.slice(0,-1);
      MENU.msg=`已減少一份特製（【${removed.rarity}】${removed.name} 拿回來了）。`;
      sfx('click');
     }
     renderMenuSetup();
    };
    const plus=el('button','','＋');
    plus.setAttribute('aria-label',`增加「${r.name}」特製份數`);
    plus.onclick=e=>{
     e.stopPropagation();
     const free=rares.find(x=>!assignedTo.has(x));
     if(sp>=serv){MENU.msg=`「${r.name}」今天最多做 ${serv} 份，特製不能再加了。`;sfx('click')}
     else if(!free){MENU.msg='罕見食材都用完了（已加入其他料理的可以點圖示移過來）。';sfx('click')}
     else{
      MENU.specialItems[r.name]=[...spItems,free];
      MENU.msg=`【${free.rarity}】${free.name} 加入「${r.name}」特製！客人吃到聲望 +${fmtRep(REP_BY_RARITY[free.rarity]||0.25)}。`;
      sfx('gather');
     }
     renderMenuSetup();
    };
    row.append(minus,el('span','spCount',sp?`特製 ×${sp}\n聲望 +${fmtRep(menuRepOf(spItems))}`:' 特製 ×0'),plus);
    zone.append(row);
   }
   card.append(zone);
  }
  if(makeable)card.onclick=()=>{
   MENU.msg='';
   if(picked){MENU.picked.delete(r.name);(MENU.specialItems[r.name]||[]).forEach(x=>MENU.autoAssigned&&MENU.autoAssigned.delete(x));MENU.specialItems[r.name]=[]}
   else MENU.picked.add(r.name);
   sfx('click');
   renderMenuSetup();
  };
  grid.append(card);
 });
 scroll.append(grid);
 const details=el('details','menuDetails');
 details.append(el('summary','','詳細規則（聲望・熟練度・桌子・節日・食材）'));
 details.append(repWrapEl());
 details.append(el('div','festBanner',festivalBannerText()));
 details.append(el('div','bagCap',
  `今日食材 ${S.ingredients.length} 份：${ingredientSummary()}・罕見食材（黃色稀有以上）${rares.length} 份。點料理卡勾選今天要賣的（至少一道），設定好就直接烹飪備餐，開店後客人入座點菜單料理會自動端上桌，不用逐桌點上菜。\n 罕見食材已自動加入特製（主食材對應優先）；想調整點料理卡裡的圖示移動/取消，大顆 ＋／－ 也能調份數。特製客人吃到聲望上升，一般餐點只得金錢。`));
 scroll.append(details);
 const foot=el('div','menuFoot');
 const btns=el('div','panelBtns');
 const open=el('button','wide',MENU.picked.size
  ?`烹飪備餐，開店自動上菜（已選 ${MENU.picked.size} 道${totalSpecial?`・特製共 ${totalSpecial} 份・聲望預估 +${fmtRep(totalRep)}`:''}）`
  :' 至少選一道料理才能開店');
 open.disabled=!MENU.picked.size;
 open.onclick=confirmMenuAndOpen;
 const back=el('button','secondary wide','↩ 先不開店，回去想想');
 back.onclick=closePanel;
 btns.append(open,back);foot.append(btns);panel.append(foot);
 scroll.scrollTop=keepScroll;
 renderParty();
 checkpoint(panelView('menuSetup'));
}
function confirmMenuAndOpen(){
 ensureMenuSpecial();
 S.todayMenu=menuCandidates().filter(r=>MENU.picked.has(r.name)).map(r=>{
  const items=r.soup?[]:menuSpecialOf(r.name).filter(x=>S.ingredients.includes(x));
  return {recipe:r,specialLeft:items.length,specialItems:items};
 });
 MENU=null;clearPanelOverlay();prepCookingAndOpen();
}
async function prepCookingAndOpen(){ // v0.9.7：菜單設定完直接烹飪備餐，再開店自動上菜
 S.scene='shop';
 const menu=S.todayMenu||[];
 const specialTotal=menu.reduce((a,e)=>a+e.specialLeft,0);
 cookStage('restaurant',' 備餐烹飪',S.ingredients,Math.min(4,S.ingredients.length));
 dialogue('廚房',`今日菜單：${menu.map(e=>`「${e.recipe.name}」${e.specialLeft?`特製 ${e.specialLeft} 份`:''}`).join('、')}。\n先把料理備好，客人入座點了就自動端上桌，妳看著客人吃飯就好。`,[]);
 sfx('cook');
 await animateIntoPot(S.ingredients,Math.min(4,S.ingredients.length));
 await sleep(500);
 openShop();
}
function openShop(){
 ensureRestaurantData();
 S.scene='shop';
 const fest=festivalOf(S.day),nx=nextUnlock();
 R={tables:Array(tableCount()).fill(null),seated:0,served:0,left:0,income:0,expGained:0,tips:0,
  repStart:S.reputation,repGained:0,specialServed:0,rareServed:false,selected:-1,busy:false,
  friendQueue:[],friendExtra:false,newFaces:0,leveledUp:[],
  guestCap:repGuests(),
  msg:`開店囉！${fest?`今天是${FESTIVAL_INFO[fest].name}，限定料理與裝飾登場！`:''}備餐完成，客人入座點今日菜單料理就會自動上菜，看著他們吃飯、留下金幣就好。${nx?`下一張${nx.label}：聲望 ${nx.rep.toFixed(1)} 免費解鎖，或花 ${EXPANSION_COSTS[tableCount()-4]} G 提前開張。`:''}`};
 for(let i=0;i<R.tables.length;i++)seatGuest(i);
 renderShop();
 const announced=S.restaurant.announcedTables||4;
 if(R.tables.length>announced){
  const labels=TABLE_UNLOCKS.slice(Math.max(0,announced-4),R.tables.length-4).map(u=>u.label);
  S.restaurant.announcedTables=R.tables.length;
  if(labels.length)setTimeout(()=>announceUnlock(labels),400);
 }
 autoServeLoop();
}
// 已入座客人預留的食材 + 特製專用罕見食材，不給其他客人用掉（保證點了就做得出來）
function reservedPool(exceptSpecialItem){
 const reserved=new Set();
 if(R)R.tables.forEach(g=>{if(g&&g.reserved)g.reserved.forEach(x=>reserved.add(x))});
 (S.todayMenu||[]).forEach(e=>e.specialItems.forEach(x=>{if(x!==exceptSpecialItem)reserved.add(x)}));
 return S.ingredients.filter(x=>!reserved.has(x)&&!x.keepNext); // keepNext=營業中採購、留給下次特製
}
function specialReservedCount(entry){
 if(!R)return 0;
 return R.tables.filter(g=>g&&g.entry===entry&&g.special&&!g.happy).length;
}
function sigReservedCount(recipe){
 if(!R||!recipe||!recipe.signature)return 0;
 return R.tables.filter(g=>g&&g.recipe&&g.recipe.signature&&!g.happy).length;
}
function pickIngredients(recipe,pool){ // 挑要消耗的食材：優先用價值低的
 pool=pool||S.ingredients;
 if(recipe.soup)return [];
 if(recipe.signature)return (recipe.servingsLeft||0)-sigReservedCount(recipe)>0?[]:null;
 if(pool.length<2)return null;
 const sorted=[...pool].sort((a,b)=>a.value-b.value);
 if(recipe.needs){
  const picked=[];
  for(const name of recipe.needs){
   const it=sorted.find(x=>x.name===name&&!picked.includes(x));
   if(!it)return null;
   picked.push(it);
  }
  return picked;
 }
 if(recipe.main){
  const main=sorted.find(x=>x.name===recipe.main);
  if(!main)return null;
  const other=sorted.find(x=>x!==main);
  return other?[main,other]:null;
 }
 if(!recipe.needsRare)return sorted.slice(0,2);
 const rare=sorted.find(x=>x.value>=55);
 if(!rare)return null;
 const other=sorted.find(x=>x!==rare);
 return other?[rare,other]:null;
}
function pickSpecial(entry){ // 特製份：指定的罕見食材一定要下鍋（依已入座特製客人依序取，不重複預留）
 const item=entry.specialItems[specialReservedCount(entry)];if(!item)return null;
 const pool=reservedPool(item),r=entry.recipe;
 const sorted=[...pool].sort((a,b)=>a.value-b.value);
 if(r.needs){ // 節日限定：兩種限定食材都要，罕見食材須是其中一種才做得成特製
  if(!r.needs.includes(item.name))return null;
  const picked=[item];
  for(const name of r.needs){
   if(name===item.name&&picked.length===1&&r.needs.filter(x=>x===name).length===1)continue;
   const it=sorted.find(x=>x.name===name&&!picked.includes(x));
   if(!it)return null;
   picked.push(it);
  }
  return picked.length===2?picked:null;
 }
 if(r.main&&item.name!==r.main){
  const main=sorted.find(x=>x.name===r.main);
  return main?[main,item]:null;
 }
 const other=sorted.find(x=>x!==item&&(!r.main||x.name===r.main||true));
 return other?[item,other]:null;
}
function servingsLeft(entry){ // 今日菜單剩餘份數（扣掉已入座預留）
 if(entry.recipe.soup)return Infinity;
 if(entry.recipe.signature)return Math.max(0,(entry.recipe.servingsLeft||0)-sigReservedCount(entry.recipe));
 let pool=reservedPool(),n=0;
 while(true){const sel=pickIngredients(entry.recipe,pool);if(!sel)break;
  pool=pool.filter(x=>!sel.includes(x));n++;if(n>30)break}
 // 特製份用專用罕見食材，還能再多做
 return n+(pickSpecial(entry)?Math.max(0,entry.specialLeft-specialReservedCount(entry)):0);
}
function chooseRegular(i){
 // 熟客優先回訪：滿意越高、來訪越多越常來；包廂偏好熟面孔以上與豪氣客人
 const seatedIds=new Set(R.tables.filter(Boolean).map(g=>g.regularId));
 const pool=REGULARS.filter(r=>!seatedIds.has(r.id));
 if(!pool.length)return REGULARS[rnd(0,REGULARS.length-1)];
 const weighted=[];
 pool.forEach(r=>{
  const rec=regularRecord(r.id),lv=regularLevel(rec);
  let w=10+Math.min(30,rec.sat/3)+Math.min(12,rec.visits*2)+(lv>=2?14:0);
  if(i>=6)w*= (lv>=1||r.tipRate>=.12)?3:.45;
  for(let k=0;k<Math.max(1,Math.round(w));k++)weighted.push(r);
 });
 return weighted[rnd(0,weighted.length-1)];
}
function seatGuest(i){
 const friendSeat=R.friendQueue&&R.friendQueue.length>0;
 if(R.seated>=R.guestCap&&!(friendSeat&&!R.friendExtra)){R.tables[i]=null;return}
 const avail=(S.todayMenu||[]).map(entry=>{
  const canSpecial=entry.specialLeft>specialReservedCount(entry)&&!!pickSpecial(entry);
  const sel=canSpecial?null:pickIngredients(entry.recipe,reservedPool());
  return {entry,canSpecial,sel};
 }).filter(x=>x.canSpecial||x.sel);
 if(!avail.length){R.tables[i]=null;if(friendSeat)R.friendQueue=[];return} // 菜單全售完：後續客人不再進來，不扣分不生氣
 let reg,broughtBy='';
 if(friendSeat){
  const q=R.friendQueue.shift();
  reg=regularById(q.id)||chooseRegular(i);broughtBy=q.byName||'';
  if(R.seated>=R.guestCap)R.friendExtra=true; // 常客帶朋友：今天多接待這一位
 }else{
  const ord=ensureDailyOrder();
  const seatedIds=new Set(R.tables.filter(Boolean).map(g=>g.regularId));
  const ordAvail=ord&&!ord.done&&!seatedIds.has(ord.guestId)&&avail.some(x=>x.entry.recipe.name===ord.dish&&(!ord.special||x.canSpecial));
  reg=ordAvail?(regularById(ord.guestId)||chooseRegular(i)):chooseRegular(i);
 }
 const rec=regularRecord(reg.id);
 const ordNow=ensureDailyOrder();
 const weighted=[];
 avail.forEach(x=>{
  let w=x.canSpecial?3:(x.entry.recipe.needsRare?2:1);
  if(x.entry.recipe.signature)w*=5;
  if(ordNow&&!ordNow.done&&reg.id===ordNow.guestId&&x.entry.recipe.name===ordNow.dish&&(!ordNow.special||x.canSpecial))w*=8;
  if(x.entry.recipe.name===reg.fav)w*=4; // 最愛料理優先點
  if(x.entry.recipe.festival)w*=3; // 節日限定大家都想嚐
  if(x.canSpecial&&rec.lastSpecial)w*=3; // 記得上次的特製，還想再吃
  for(let k=0;k<Math.max(1,Math.round(w));k++)weighted.push(x);
 });
 const chosen=weighted[rnd(0,weighted.length-1)];
 const entry=chosen.entry,recipe=entry.recipe;
 const special=chosen.canSpecial;
 const reserved=special?pickSpecial(entry):chosen.sel;
 const specialItem=special?reserved.find(x=>entry.specialItems.includes(x)):null;
 const guest={regularId:reg.id,name:reg.name,sprite:reg.sprite,hue:reg.hue,
  personality:reg.personality,fav:reg.fav,isFav:recipe.name===reg.fav,
  levelBefore:regularLevel(rec),visitsBefore:rec.visits,
  rememberedSpecial:!!rec.lastSpecial,broughtBy,private:i>=6,
  recipe,entry,special,specialItem,reserved,budget:.95+Math.random()*.3};
 const ingValue=reserved.reduce((a,x)=>a+x.value,0);
 const repMult=(1+(S.reputation-3)*.08)*(1+profPriceBonus()/100); // 聲望＋熟練度售價加成
 guest.pay=recipe.signature?recipe.price
  :recipe.soup?15
  :Math.max(10,Math.round((recipe.base*.58+ingValue*.35)*guest.budget*repMult/5)*5); // v1.2.3 單日收入約 600-800G
 if(guest.private)guest.pay=Math.round(guest.pay*1.5/5)*5; // 包廂客人付 +50%
 R.seated++;R.tables[i]=guest;
}
function openTodayMenu(){ // 開店中看今日菜單與剩餘份數（重用料理美圖卡）
 const panel=panelShell(' 今日菜單');
 panel.append(repWrapEl());
 panel.append(el('div','bagCap','客人只點今日菜單上的料理。售完的料理後續客人不會再點，不扣分不生氣。'));
 const grid=el('div','menuGrid');
 (S.todayMenu||[]).forEach(entry=>{
  const r=entry.recipe,left=servingsLeft(entry),soldOut=left<=0;
  const spLeft=Math.max(0,entry.specialLeft-specialReservedCount(entry));
  const card=el('div','menuCard picked'+(soldOut?' unmakeable':''));
  card.append(img(r.img));
  if(soldOut)card.append(el('div','soldBadge','售完'));
  else if(spLeft>0)card.append(el('div','specialBadge',`特製剩 ${spLeft} 份`));
  card.append(el('div','mName',r.name),
   el('div','mSub',r.soup?`${dishPriceText(r)} G\n保底常駐・不需食材`
    :soldOut?`${dishPriceText(r)} G 起\n已售完`
    :`${dishPriceText(r)} G 起・還可做約 ${left} 份${spLeft?`\n 其中特製 ${spLeft} 份`:''}`));
  grid.append(card);
 });
 panel.append(grid);
 checkpoint(panelView('todayMenu'));
}
// 一張桌子的完整場景：椅背在客人後、客人坐在椅子上、桌子＋兩張側椅在身前
// 上菜後料理出現在桌面中央；空桌也看得出桌椅，等下一位客人
// v0.9.5：桌椅圖拆成後層（完整桌椅，椅背在客人後）＋前景層（同一張圖
// 用 clip-path 只留桌面/桌巾/燭台，蓋在客人腰前），客人夾在兩層中間，
// 上半身完整露出、不再被椅背擋到只剩一顆頭
function makeTableScene(i,g){
 const tlv=decorLv('table');
 const scene=el('div','tableScene tlv'+tlv+(tlv?' decorTable':'')+(i>=6?' privateScene':''));
 if(i>=6){
  scene.append(img('private_room','privateBg'));
  scene.append(el('div','privateTag',' 包廂'));
 }
 if(!tlv)scene.append(img('chair_back','chairBack'));
 const tableImg=tlv?DECOR[0].imgs[tlv-1]:'table_set';
 scene.append(img(tableImg,'tableSet tableBack'));
 if(g){
  const gim=img(g.sprite,'guestImg'+(g.happy?' happy':'')+(g.leaving?' leaving':''),g.hue);
  scene.append(gim);
  scene.append(img(tableImg,'tableSet tableFront'));
 }
 if(g&&g.dish){
  scene.append(img(g.recipe.img||'dish_stew','dishOnTable'));
 }
 if(g&&g.happy)scene.append(el('div','hearts',g.special?'♥ ♥ ♥ ':'♥ ♥'));
 if(g&&g.paid)scene.append(el('div','coinPile',`+${g.paid} G`)); // 吃完桌上留下的金幣
 if(g&&g.repGain)scene.append(el('div','repStarsFloat',`⭐ 聲望 +${g.repGain}`)); // 聲望星星飄起
 if(g){
  const bubble=el('div','orderBubble');
  if(g.happy)bubble.append(el('span','',g.special?' 好滿足！':' 好好吃！'),
   el('span','pay',`+${g.paid} G`));
  else{bubble.append(img(g.recipe.img||'dish_stew'),el('span','dishName',g.recipe.name));
   // v0.9.4：泡泡只放一個標籤（特製優先），兩個標籤擠爆泡泡溢出格子
   if(g.special)bubble.append(el('span','spTag','特製'));
   else if(g.recipe.festival)bubble.append(el('span','festTag','限定'));
   else if(g.isFav)bubble.append(el('span','favTag','♥最愛'));
   else if(g.levelBefore>=2)bubble.append(el('span','favTag','♥常客'));
   bubble.append(el('span','pay',`${g.pay} G`))}
  // 7 桌時格子窄，標籤縮短成「1・名字」才不被截斷
  const lbl=tableCount()>=7&&i<6?`${i+1}・${g.name}`:`${tableLabel(i)}・${g.name}`;
  scene.append(bubble,el('div','guestName',lbl));
 }else{
  const lbl=tableCount()>=7&&i<6?`${i+1}・空桌`:`${tableLabel(i)}・空桌`;
  scene.append(el('div','guestName emptyName',lbl));
 }
 return scene;
}
// 菜單圖鑑：每道料理美圖並排，價格與主食材一覽（點細資訊條的菜單鈕開啟）
function openMenu(){
 const panel=panelShell(' 地下城食堂・菜單');
 panel.append(repWrapEl());
 panel.append(el('div','festBanner',festivalBannerText()));
 const mgmtRow=el('div','btnrow');
 const gBtn=el('button','secondary','♥ 熟客名單');gBtn.onclick=()=>openGuestBook(openMenu);
 const dBtn=el('button','secondary',' 裝潢升級');dBtn.onclick=()=>openDecor(openMenu);
 mgmtRow.append(gBtn,dBtn);panel.append(mgmtRow);
 ensureProficiencyUnlocks();
 if(S.profNotice){panel.append(el('div','bagMsg',S.profNotice));S.profNotice=''}
 panel.append(el('div','bagCap',`${profLineText()}\n食材 ${S.ingredients.length} 份：${ingredientSummary()}`));
 const grid=el('div','menuGrid');
 RECIPES.forEach(r=>{
  const locked=!S.recipes.includes(r.name);
  const card=el('div','menuCard'+(locked?' locked':''));
  card.append(img(r.img),el('div','mName',r.name),
   el('div','mSub',locked?(r.prof?`熟練度 ${r.prof} 解鎖（目前 ${profTotal()}）\n${r.desc}`:`未解鎖\n${r.desc}`):`${dishPriceText(r)} G 起\n${r.desc}`));
  grid.append(card);
 });
 const sub=el('div','menuCard');
 sub.append(img('dish_village'),el('div','mName','村莊蔬菜湯'),
  el('div','mSub','保底常駐 15 G\n不需食材，可上今日菜單'));
 grid.append(sub);
 FESTIVAL_RECIPES.forEach(r=>{
  const active=festivalOf(S.day)===r.festival;
  const card=el('div','menuCard'+(active?' picked':' locked'));
  card.append(img(r.img));
  card.append(el('div','festBadge',`${FESTIVAL_INFO[r.festival].icon} 節日限定`));
  card.append(el('div','mName',r.name),
   el('div','mSub',`${dishPriceText(r)} G 起\n${r.desc}\n${active?'今天供應中！':r.festival==='harvest'?'第 3-4 天供應（10 天循環）':'第 8-9 天供應（10 天循環）'}`));
  grid.append(card);
 });
 panel.append(grid);
 checkpoint(panelView('menu'));
}
function shopToast(text,ms,big){ // 點了必有回饋：舞台上跳提示，不重繪畫面、不打斷演出
 const st=$('stage');if(!st)return;
 const old=st.querySelector('.shopToast');if(old)old.remove();
 const t=el('div','shopToast'+(big?' bigToast':''),text);st.append(t);
 setTimeout(()=>{if(t.parentNode)t.remove()},ms||1500);
}
function announceUnlock(labels){ // 聲望達標新桌/包廂開張：醒目提示，不突然長出來
 const isPrivate=labels.some(l=>l.includes('包廂'));
 shopToast(isPrivate?' 聲望達標，包廂開張！包廂在右下，客人付 +50%'
  :`聲望達標，${labels.join('、')}開張！`,3600,true);
 sfx('levelup');
}
function renderShop(){
 clearPanelOverlay(); // v0.9.4：回營業畫面一定先關面板，不讓覆蓋層蓋住商店
 const st=setStage('restaurant_dining');st.classList.add('diningStage');
 const wrap=el('div','shopWrap');st.append(wrap);
 wrap.append(diningSceneEl(wrap));
 // 細資訊條：營業狀態＋收入/聲望/接待/食材壓成一條，詳細菜單點開才看，不擋用餐區
 const strip=el('div','shopStrip');
 const fest=festivalOf(S.day);
 strip.append(el('span','stripTitle',R.closed?' 打烊了':' 營業中'+(fest?`・${FESTIVAL_INFO[fest].icon}${FESTIVAL_INFO[fest].name}`:'')),
  el('span','stripStats'+(R.tickAt&&Date.now()-R.tickAt<1600?' tick':''),`收入 ${R.income} G・聲望 ${repStars()} ${S.reputation.toFixed(2)}・熟練度 ${profTotal()}・接待 ${R.served+R.left}/${R.guestCap}・食材 ${S.ingredients.length} 份`));
 const menuBtn=el('button','',' 今日菜單');menuBtn.onclick=openTodayMenu;strip.append(menuBtn);
 wrap.append(strip);
 // 固定格線：客人進出只換客人圖，空桌留在原位置原大小，絕不移位
 const grid=el('div','tables n'+R.tables.length);
 R.tables.forEach((g,i)=>{
  const card=el('button','tableCard'+(i>=6?' privateCard':'')+(R.selected===i?' selected':'')+(g?'':' empty'));
  card.setAttribute('aria-label',tableLabel(i)+(g?`・${g.name}，自動上菜中`:'・空桌'));
  // v0.9.7 自動上菜：點桌子只看狀態提示，不用逐桌點上菜，也不會誤觸打烊
  card.append(makeTableScene(i,g));
  card.onclick=()=>{
   sfx('click');R.confirmClose=false;
   if(R.closed){shopToast(' 打烊了，明天再開店');return}
   if(!g){shopToast(`${tableLabel(i)}是空桌，等下一位客人`);return}
   if(g.happy){shopToast(`${g.name} 吃得很滿足 ♥ 留下 ${g.paid||g.pay} G`);return}
   shopToast(`${g.name} 點了「${g.recipe.name}」${g.special?'特製':''}，自動上菜中 `);
  };
  grid.append(card);
 });
 wrap.append(grid);
 renderParty();
 // 底部操作區壓扁：訊息一兩行＋按鈕，把高度還給舞台用餐區
 // v0.9.5：上菜大按鈕改放底部欄最上方（不再蓋在舞台下排客人/桌子上），
 // 點桌子一樣立刻看得到、按得到，舞台整片留給客人
 const b=$('bottom');b.className='shopBottom';b.replaceChildren();
 const seated=R.tables.filter(Boolean).length;
 const say=(speaker,text)=>{const d=el('div','dialogue');
  d.append(el('div','speaker',speaker),el('div','',text));b.append(d)};
 // v1.3.0 Lila：營業自然結束（沒入座客人，且客人額滿或菜單無可賣份數）就只剩打烊結算，
 // 不顯示繼續營業、也不跳確認——煮好的菜賣完就是賣完，沒有死路按鈕
 const menuSellable=(S.todayMenu||[]).some(e=>servingsLeft(e)>0);
 const naturalEnd=!R.closed&&seated===0&&((R.seated>=R.guestCap&&!(R.friendQueue&&R.friendQueue.length))||!menuSellable);
 if(R.busy){
  say('營業中・自動上菜',R.msg);
 }else if(naturalEnd){
  R.confirmClose=false;
  say('營業結束',R.msg);
  const row=el('div','btnrow');
  const close=el('button','',' 打烊結算');
  close.onclick=()=>{sfx('click');closeShop()};row.append(close);
  b.append(row);
 }else{
  if(R.confirmClose){
   // v0.9.7：打烊要確認，誤觸一下不會結束營業；取消鈕在前、確定鈕在後
   say('打烊確認',seated?`真的要打烊嗎？還有 ${seated} 位客人未上菜（不扣聲望），打烊就進結算、今天結束囉。`:'真的要打烊嗎？打烊就進結算、今天結束囉。');
   const row=el('div','btnrow');
   const keep=el('button','','↩ 繼續營業');
   keep.onclick=()=>{sfx('click');R.confirmClose=false;renderShop()};row.append(keep);
   const yes=el('button','secondary',' 確定打烊結算');
   yes.onclick=()=>{sfx('click');R.confirmClose=false;closeShop()};row.append(yes);
   b.append(row);
  }else{
   say('營業中',R.msg);
   const row=el('div','btnrow');
   const close=el('button','',seated?`打烊結算（還有 ${seated} 位客人未上菜，不扣聲望）`:' 打烊結算');
   close.onclick=()=>{sfx('click');R.confirmClose=true;renderShop()};row.append(close);
   const gBtn=el('button','secondary','♥ 熟客名單');
   gBtn.onclick=()=>openGuestBook(renderShop);row.append(gBtn);
   const dBtn=el('button','secondary',' 裝潢升級');
   dBtn.onclick=()=>openDecor(renderShop);row.append(dBtn);
   b.append(row);
  }
 }
 if(!R.busy&&!R.closed)checkpoint({name:'shop'});
}
// v0.9.7 自動上菜：備餐完成後客人入座點菜單料理，廚房自動端上桌、入帳，
// 玩家看客人吃飯、滿意、小費、熟客對話與桌上留下的金幣/飄起的聲望星星
async function autoServeLoop(){
 if(!R||R.autoRunning||R.closed)return;
 R.autoRunning=true;
 // v1.3.0 Lila：各桌輪流上菜，不要第一桌連續吃完才輪其他桌——
 // 上完一桌換下一桌，客人慢慢吃；離席換新客人也照輪次
 let cursor=0;
 const nextIdx=pred=>{for(let k=0;k<R.tables.length;k++){const i=(cursor+k)%R.tables.length;if(pred(R.tables[i]))return i}return -1};
 while(R&&!R.closed){
  while($('panelOverlay'))await sleep(600); // 看菜單/熟客/裝潢面板時先暫停，不蓋掉面板
  if(!R||R.closed)break;
  const i=nextIdx(g=>g&&!g.happy&&!g.leaving);
  if(i>=0){cursor=i+1;await serveOneAuto(i);continue}
  const h=nextIdx(g=>g&&g.happy);
  if(h>=0){cursor=h+1;await guestLeaveAndSeat(h);continue}
  break;
 }
 if(R){R.autoRunning=false;R.busy=false;
  if(!R.closed){
   R.msg=R.seated>=R.guestCap&&!(R.friendQueue&&R.friendQueue.length)
    ?`今天的客人接待完了！收入 ${R.income} G、聲望 ${repStars()} ${S.reputation.toFixed(2)}，打烊結算吧。`
    :'今日菜單都售完了，後續客人不會再點，打烊結算吧。';
   renderShop();
   if(S.pendingBondScenes&&S.pendingBondScenes.length)showBondScenes(()=>renderShop());
  }}
}
async function serveOneAuto(i){
 const g=R.tables[i];if(!g||g.happy)return;
 R.busy=true;R.selected=-1;R.confirmClose=false;S.scene='shop';
 const reg0=regularById(g.regularId);
 const hello=g.broughtBy?`${g.broughtBy}帶我來的！${reg0?reg0.lines.first:''}`
  :g.visitsBefore===0?(reg0?reg0.lines.first:''):(reg0?reg0.lines.back:'');
 R.msg=`${tableLabel(i)}・${g.name}「${hello}」\n點了「${g.recipe.name}」${g.special?'特製':''}${g.isFav?'（最愛♥）':''}，備好的料理自動端上桌 `;
 renderShop();sfx('serve');
 await sleep(900);
 g.reserved.forEach(x=>{const k=S.ingredients.indexOf(x);if(k>=0)S.ingredients.splice(k,1)});
 if(g.reserved.some(x=>x.value>=55))R.rareServed=true;
 let repGain=0;
 if(g.special){
  g.entry.specialLeft=Math.max(0,g.entry.specialLeft-1);
  g.entry.specialItems=g.entry.specialItems.filter(x=>x!==g.specialItem);
  const before=S.reputation;
  const repBase=(REP_BY_RARITY[g.specialItem.rarity]||0.25)*(1+decorBonuses().rep);
  S.reputation=Math.min(5,S.reputation+repBase);
  repGain=Math.round((S.reputation-before)*100)/100;R.repGained+=repGain;R.specialServed++;
 }else if(g.recipe.signature){
  g.recipe.servingsLeft=Math.max(0,(g.recipe.servingsLeft||1)-1);
  const before=S.reputation;
  const repBase=(g.recipe.bonusRep||0.3)*(1+decorBonuses().rep);
  S.reputation=Math.min(5,S.reputation+repBase);
  repGain=Math.round((S.reputation-before)*100)/100;R.repGained+=repGain;R.specialServed++;
 }
 let bountyNote='';
 const ord=ensureDailyOrder();
 if(ord&&!ord.done&&g.recipe.name===ord.dish&&(!ord.special||g.special)){
  ord.done=true;
  S.gold+=ord.bonusGold;R.income+=ord.bonusGold;
  const beforeB=S.reputation;S.reputation=Math.min(5,S.reputation+ord.bonusRep);
  const repB=Math.round((S.reputation-beforeB)*100)/100;R.repGained+=repB;repGain=Math.round((repGain+repB)*100)/100;
  bountyNote=T('dailyOrderDone',{guest:ord.guestName,gold:ord.bonusGold,rep:ord.bonusRep.toFixed(2)});
 }
 // 熟客滿意：基本 + 特製/最愛/節日限定/包廂/裝潢加成；熟面孔以上給小費
 const reg=regularById(g.regularId),rec=regularRecord(g.regularId),bonuses=decorBonuses();
 const satGain=10+(g.special?8:0)+(g.isFav?8:0)+(g.recipe.festival?6:0)+(g.private?4:0)+bonuses.sat;
 const lvBefore=regularLevel(rec);
 rec.visits++;rec.sat+=satGain;rec.lastDish=g.recipe.name;
 rec.lastSpecial=!!g.special;rec.lastDay=S.day;
 const lvAfter=regularLevel(rec);
 const tip=lvAfter>=1?Math.max(1,Math.round(g.pay*((reg?reg.tipRate:.08)+bonuses.tip+(g.special?.03:0)))):0;
 rec.tips+=tip;R.tips=(R.tips||0)+tip;
 g.tip=tip;g.satGain=satGain;g.lvAfter=lvAfter;g.leveled=lvAfter>lvBefore;
 if(g.visitsBefore===0)R.newFaces=(R.newFaces||0)+1;
 if(g.leveled)(R.leveledUp=R.leveledUp||[]).push(`${g.name} 成為${REG_LEVELS[lvAfter].name}`);
 // 常客帶朋友：成為常客後，今天會帶一位朋友一起來（多接待一位）
 g.friendNote='';
 if(lvAfter>=2&&!g.broughtBy&&!(R.friendQueue||[]).length&&!R.friendBroughtToday){
  const seatedIds=new Set(R.tables.filter(Boolean).map(x=>x.regularId));
  const cands=REGULARS.filter(r=>r.id!==g.regularId&&!seatedIds.has(r.id))
   .sort((a,b)=>regularRecord(a.id).visits-regularRecord(b.id).visits);
  if(cands.length){
   const friend=cands[rnd(0,Math.min(2,cands.length-1))];
   (R.friendQueue=R.friendQueue||[]).push({id:friend.id,byName:g.name});
   R.friendBroughtToday=true;rec.friends++;
   g.friendNote=`${reg?reg.lines.friend:''}（${friend.name} 等一下就到！）`;
  }
 }
 S.gold+=g.pay+tip;R.income+=g.pay+tip;R.served++;
 {const col=ensureCollection();col.served++;if(g.special)col.specialServed++;
  recordDish(g.recipe.name);}
 const profR=g.recipe.soup?null:gainProficiency(1);
 const expGain=g.recipe.soup?3:6;
 const bondNote=gainAffinity(1,'餐廳幫忙',h=>
  (h.trait==='early'?1:0)
  +(h.trait==='spicy'&&g.recipe.name.includes('辣椒')?2:0)
  +(h.trait==='sweet'&&(g.recipe.name.includes('蜂蜜')||g.recipe.name.includes('莓果'))?2:0));
 const expR=gainExp(expGain);R.expGained+=expGain;
 sfx('serve');setTimeout(()=>{sfx('coin');sfx('happy')},180);
 renderParty();
 g.dish=true;g.happy=true;g.paid=g.pay+(g.tip||0);g.repGain=repGain||0;
 R.tickAt=Date.now(); // 收入/聲望資訊條即時跳動
 const reg2=regularById(g.regularId);
 const line=reg2?(g.special?reg2.lines.special:g.isFav?reg2.lines.fav:''):'';
 R.msg=(g.special
  ?`${g.name} 吃到特製「${g.recipe.name}」好滿足！桌上留下 ${g.paid} G${g.tip?`（含小費 ${g.tip} G）`:''}，⭐聲望 +${repGain}（現在 ${repStars()} ${S.reputation.toFixed(2)}）。`
  :`${g.name} 吃到「${g.recipe.name}」好開心！桌上留下 ${g.paid} G${g.tip?`（含小費 ${g.tip} G）`:''}。`)
  +(line?`「${line}」`:'')
  +`♥滿意 +${satGain}${g.leveled?`，成為${REG_LEVELS[g.lvAfter].name}了！`:''}`
  +(g.friendNote?`${g.friendNote}`:'')
  +(profR?`熟練度 ${profR.total}`:'')
  +(profR&&profR.note?profR.note:'')
  +bountyNote;
 renderShop();
 await sleep(1500); // 客人慢慢吃，換下一桌上菜；離席由輪次處理，不連續同一桌
}
async function guestLeaveAndSeat(i){
 const g=R.tables[i];if(!g)return;
 g.leaving=true;g.happy=false;renderShop();
 await sleep(560);
 R.tables[i]=null;
 R.msg=`${g.name} 吃飽離開了，${tableLabel(i)}空出來等下一位客人。`;
 renderShop();
 await sleep(500);
 let unlockNote='';
 const wantTables=tableCount();
 if(wantTables>R.tables.length){
  const newIdx=[];
  while(R.tables.length<wantTables){newIdx.push(R.tables.length);R.tables.push(null)}
  const labels=newIdx.map(x=>TABLE_UNLOCKS[x-4].label);
  unlockNote=`聲望達標，${labels.join('、')}開張！客人上限 ${guestCap()} 位。`;
  R.guestCap=guestCap();
  S.restaurant.announcedTables=R.tables.length;
  setTimeout(()=>announceUnlock(labels),60);
  seatGuest(i);
  newIdx.forEach(x=>seatGuest(x));
 }else seatGuest(i);
 if(R.tables[i]&&R.tables[i].broughtBy)R.msg=`${R.tables[i].broughtBy}帶朋友${R.tables[i].name}來了，入座${tableLabel(i)}，自動上菜中。`;
 else if(R.tables[i])R.msg=`新客人${R.tables[i].name}入座${tableLabel(i)}了，點了「${R.tables[i].recipe.name}」，自動上菜中。`;
 if(unlockNote)R.msg=unlockNote+' '+R.msg;
 renderShop();
 await sleep(400);
}
function closeShop(){
 if(R.busy)return;
 const seated=R.tables.filter(Boolean).length;
 if(seated)R.left+=seated; // 未上菜客人離開不扣聲望（不給壓力）
 let unlock='';
 if(!S.recipes.includes('星塵燉鍋')&&(R.rareServed||S.proficiency>=1)){S.recipes.push('星塵燉鍋');unlock='\n 新食譜解鎖：「星塵燉鍋」！（熟練度／稀有食材解鎖）下次售價更高。'}
 const leftoverList=S.ingredients.filter(i=>!i.premium&&!i.preserved);
 const leftover=leftoverList.length;
 const keptPremium=S.ingredients.filter(i=>i.premium||i.preserved).length;
 const sellGold=leftoverList.reduce((a,i)=>a+Math.floor((i.value||15)/2),0); // v1.2.3 剩餘食材半價
 R.tables=Array(R.tables.length).fill(null);R.selected=-1;R.closed=true;renderShop();
 S.ingredients.forEach(i=>{delete i.keepNext}); // 打烊後解鎖，下次設定菜單就能自動加入特製
 renderParty();
 const nxU=nextUnlock(),festToday=festivalOf(S.day);
 const closeText=`今日深入到 B${S.maxDepth||1}，接待 ${R.served} 位客人（特製餐點 ${R.specialServed} 份・一般餐點 ${R.served-R.specialServed} 份）${R.left?`，${R.left} 位沒吃到離開（不扣聲望）`:''}。${festToday?`今天是${FESTIVAL_INFO[festToday].name}，限定料理大受歡迎！`:''}\n今日收入 ${R.income} G${R.tips?`（含小費 ${R.tips} G）`:''}，接待客人經驗值 +${R.expGained||0}（經驗 ${S.exp}/${expNeed(S.party[0].lv)}）。${R.newFaces?`\n新認識 ${R.newFaces} 位客人，熟客名單更新了。`:''}${R.leveledUp&&R.leveledUp.length?`\n♥ ${R.leveledUp.join('、')}！`:''}\n聲望 ${repStars()} ${S.reputation.toFixed(2)}/5：${R.repGained>0?`今日 +${Math.round(R.repGained*100)/100}，全部來自 ${R.specialServed} 份特製餐點；一般餐點只得金錢。`:'今日沒有增加（一般餐點只得金錢，特製餐點才加聲望）。'}${profLineText()}。目前 ${tableCount()} 桌${nxU?`，下一張${nxU.label}：聲望 ${nxU.rep.toFixed(1)} 免費解鎖，或花 ${EXPANSION_COSTS[tableCount()-4]} G 提前開張`:'，桌子與包廂全開張'}。${unlock}${leftover?`\n剩下 ${leftover} 份食材：醃漬保存（最多留 6 份到明天）或賣掉（+${sellGold} G），不處理隔天會壞掉。`:''}${keptPremium?`\n已保留 ${keptPremium} 份高級/醃漬食材，下次開店自動加入特製。`:''}\n明天再去酒館招募夥伴、深入地下城找寶物和食材吧！`;
 const finishDay=()=>nextDay();
 dialogue('打烊結算',closeText,leftover?[
   [`醃漬保存剩餘食材（留 ${Math.min(6,leftover)} 份）→ 第 ${S.day+1} 天`,()=>{
     const room=Math.max(0,6-S.ingredients.filter(i=>i.preserved).length);
     [...leftoverList].sort((a,b)=>(b.value||0)-(a.value||0)).slice(0,room)
      .forEach(i=>{i.preserved=true});
     S.ingredients=S.ingredients.filter(i=>i.premium||i.preserved);
     sfx('dish');finishDay();}],
   [`賣掉剩餘食材（+${sellGold} G）→ 第 ${S.day+1} 天`,()=>{
     S.gold+=sellGold;S.ingredients=S.ingredients.filter(i=>i.premium||i.preserved);
     sfx('coin');renderParty();finishDay();}],
   [`直接第 ${S.day+1} 天（剩餘食材壞掉）`,()=>{
     S.ingredients=S.ingredients.filter(i=>i.premium||i.preserved);finishDay();},true],
   ['開新存檔（重新開始）',()=>confirmNewGame(),true,false,'replayBtn']]
  :[[`第 ${S.day+1} 天：回酒館招募夥伴`,nextDay],
   ['開新存檔（重新開始）',()=>confirmNewGame(),true,false,'replayBtn']]);
 checkpoint({name:'closed',text:closeText});
}
function nextDay(){
 const leader=S.party[0];leader.hp=leader.maxHp;leader.mp=leader.maxMp;
 S.party.forEach(syncWorn); // 夥伴離隊，裝備跟著人走，隔天招募同一位還穿著
 S.day++;S.buffAtk=S.foodBuff||0;S.foodBuff=0; // 昨晚吃掉的增益只在今天生效
 ensureDailyEconomy(); // v1.2.3 刷新/選隊次數、好感上限、訓練每日重置
 S.party=[leader];S.candidates=freshCandidates(leader.lv);
 S.depth=1;S.maxDepth=0;S.inDungeon=false;S.floor=null;S.returnedToday=false;S.chestGoldTaken=false;S.herbs=3;S.ingredients=S.ingredients.filter(i=>i.premium||i.preserved);S.item=null;S.equipped=false;S.active=-1;MENU=null;S.todayMenu=null;S.dailyOrder=null;S.dailySignature=null;S.chiefBounties=null;
 renderParty();
 tavern(`第 ${S.day} 天啦！餐館生意不錯嘛。今天想招募哪幾位夥伴？（刷新 ${tavernRefreshCost()} G）${S.buffAtk>0?`\n 昨晚吃飽了：今天全隊攻擊 +${S.buffAtk}（只限今天）`:''}`);
}

