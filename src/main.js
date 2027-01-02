/* ===== src/main.js ===== */
// ===== 進入點 =====
document.getElementById('bagBtn').onclick=()=>{if(atContinue)openSaveMenu();else openBackpack('equip')};
document.getElementById('dexBtn').onclick=()=>{if(atContinue)openSaveMenu();else openCollection()};
document.getElementById('saveBtn').onclick=()=>openSaveMenu();
document.getElementById('muteBtn').textContent=muted?'靜':'音';
document.getElementById('muteBtn').onclick=()=>setMuted(!muted);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button')&&e.target.id!=='muteBtn')sfx('click')});
bootGame();

