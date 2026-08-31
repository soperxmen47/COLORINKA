
// === Mobile Audio/TTS Unlock ===
let audioUnlocked=false; let ttsUnlocked=false;
function unlockOnce(){
  if(audioUnlocked) return;
  audioUnlocked=true;
  try{ new Audio().play().catch(()=>{});}catch(e){}
  try{ if('speechSynthesis' in window) speechSynthesis.getVoices(); }catch(e){}
  ttsUnlocked=true;
}
window.addEventListener('pointerdown',unlockOnce,{once:true});
window.addEventListener('click',unlockOnce,{once:true});

// === Robust TTS say() ===
const SAY_LANG='en-US';
let voicesReady=false;
function ensureVoices(cb){
  if(!('speechSynthesis' in window)) return cb&&cb();
  const v=speechSynthesis.getVoices();
  if(v&&v.length){ voicesReady=true; return cb&&cb(); }
  function onv(){ voicesReady=true; speechSynthesis.removeEventListener('voiceschanged',onv); cb&&cb(); }
  speechSynthesis.addEventListener('voiceschanged',onv);
  setTimeout(()=>{ if(!voicesReady){ speechSynthesis.getVoices(); }},300);
}
function say(text,lang=SAY_LANG){
  if(!('speechSynthesis' in window)) return;
  if(!ttsUnlocked){
    const once=()=>{ say(text,lang); };
    window.addEventListener('pointerdown',once,{once:true});
    return;
  }
  ensureVoices(()=>{
    const u=new SpeechSynthesisUtterance(text);
    u.lang=lang; u.rate=0.95; u.pitch=1.05;
    try{
      const all=speechSynthesis.getVoices();
      const pick=all.find(v=>v.lang&&v.lang.toLowerCase().startsWith(lang.toLowerCase()));
      if(pick) u.voice=pick;
    }catch(e){}
    try{ speechSynthesis.cancel(); }catch(e){}
    speechSynthesis.speak(u);
  });
}
(()=>{
  // ---------- Helpers ----------
  const $=id=>document.getElementById(id);
  const show = id => { document.querySelectorAll('.page').forEach(p=>p.classList.remove('active')); $(id).classList.add('active'); };

  function toast(t){ const x=document.createElement('div'); x.className='toast'; x.textContent=t; document.getElementById('toasts').appendChild(x); setTimeout(()=>x.remove(),2200); }

  // ---------- Navigation (isolated) ----------
  document.addEventListener('click', e=>{
    const btn=e.target.closest('[data-nav]');
    if(!btn) return;
    const page=btn.getAttribute('data-nav');
    show(page);
    if(page==='colorPage'){ start('color'); }
    if(page==='mascotPage'){ start('mascot'); }
  });
  show('homePage'); // default


  
  // Confetti maker
  function setEndVisual(win){
    try{
      var el = document.getElementById('endEmoji');
      if(!el) return;
      el.classList.remove('win','lose','img');
      // default: emoji
      el.textContent = win ? '🏆🎉' : '💔😵‍💫';
      el.classList.add(win ? 'win' : 'lose');

    // 🔊 Play sound effect for win/lose
    try {
      var audio = new Audio(win ? "audio/sfx/win.mp3" : "audio/sfx/lose.mp3");
      audio.volume = 0.8;
      audio.play().catch(e => console.log("Audio blocked until user interaction:", e));
    } catch(err) { console.error("Audio error:", err); }
      // OPTIONAL sticker images: if you later add files at assets/stickers/win.png or lose.png,
      // uncomment the code below and provide those files to override emoji with stickers.
      /*
      var sticker = win ? 'assets/stickers/win.png' : 'assets/stickers/lose.png';
      if(sticker){
        el.style.backgroundImage = 'url("'+sticker+'")';
        el.classList.add('img');
        el.textContent = '';
      }
      */
    }catch(e){}
  }

  function kpConfetti(count=28, originEl=null, win=true){
    try{
      const body = document.body;
      const colorsWin = ['#FFD54F','#60a5fa','#a78bfa','#2ED5A2','#FFFFFF'];
      const colorsLose= ['#94a3b8','#64748b','#334155','#1e293b'];
      const colors = win ? colorsWin : colorsLose;
      const rect = originEl ? originEl.getBoundingClientRect() : {left: window.innerWidth/2, top: window.innerHeight/2, width:0, height:0};
      for(let i=0;i<count;i++){ 
        const p = document.createElement('div');
        p.className='kp-confetti';
        p.style.background = colors[i%colors.length];
        const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2;
        p.style.left = cx + 'px'; p.style.top = cy + 'px';
        const dx = (Math.random()*2-1) * (win? 220:120); 
        const dy = (Math.random()*-1) * (win? 260:120) - (win? 60:20);
        p.style.setProperty('--dx', dx+'px');
        p.style.setProperty('--dy', (dy + window.innerHeight*0.9)+'px');
        p.style.animation = 'kp-fall ' + (700+Math.random()*900) + 'ms ease-out forwards';
        body.appendChild(p);
        setTimeout(()=>{ if(p && p.parentNode) p.remove(); }, 1900);
      }
    }catch(e){}
  }
// --- End Overlay buttons ---
  document.addEventListener('DOMContentLoaded', ()=>{
    const overlay = document.getElementById('endOverlay');
    const retry = document.getElementById('retryBtn');
    const menu  = document.getElementById('menuBtn');
    if(retry){
      retry.addEventListener('click', ()=>{
        if(overlay) overlay.classList.add('hidden');
        start(mode); // restart with same mode & current duration select
      });
    }
    if(menu){
      menu.addEventListener('click', ()=>{
        if(overlay) overlay.classList.add('hidden');
        // nav to home handled by data-nav or existing handler
      });
    }
  });


  // ---------- Audio ----------
  let musicVol=parseFloat(localStorage.getItem('cm_music')||'0.18');
  let sfxVol=parseFloat(localStorage.getItem('cm_sfx')||'0.5');
  $('volMusic').value=musicVol; $('volSfx').value=sfxVol;
  $('volMusic').oninput=e=>{ musicVol=parseFloat(e.target.value); localStorage.setItem('cm_music',musicVol); setBg(); };
  $('volSfx').oninput=e=>{ sfxVol=parseFloat(e.target.value); localStorage.setItem('cm_sfx',sfxVol); };
  let muted=false; $('btnMute').onclick=()=>{ muted=!muted; $('btnMute').textContent=muted?'🔇':'🔊'; setBg(); };
  // ----- Audio System (MP3-ready) -----
  const sounds = {}; // lazy Audio() instances
  const SOUND_FILES = {
    click: 'audio/sfx/click.mp3',
    coin: 'audio/sfx/coin.mp3',
    error:'audio/sfx/error.mp3',
    switch:'audio/sfx/switch.mp3',
    yay:  'audio/sfx/yay.mp3',
    levelup:'audio/sfx/levelup.mp3',
    bg_menu:'audio/music/bg_menu.mp3',
    bg_game:'audio/music/bg_game.mp3'
  };
  function getSound(name){
    if(!SOUND_FILES[name]) return null;
    if(!sounds[name]){
      const a = new Audio(SOUND_FILES[name]);
      a.loop = (name==='bg_menu'||name==='bg_game');
      a.preload = 'auto';
      a.crossOrigin = 'anonymous';
      sounds[name]=a;
    }
    return sounds[name];
  }
  function setVolumes(){
    ['bg_menu','bg_game'].forEach(k=>{ const a=getSound(k); if(a) a.volume = muted?0:musicVol; });
    Object.keys(SOUND_FILES).forEach(k=>{ if(!k.startsWith('bg')){ const a=getSound(k); if(a) a.volume = muted?0:sfxVol; } });
  }
  function stopBg(){ ['bg_menu','bg_game'].forEach(k=>{ const a=getSound(k); try{ if(a) a.pause(); }catch(_){}}); }
  function play(name){
    const a=getSound(name);
    if(!a || muted) return;
    try{ a.currentTime = 0; a.play(); }catch(_){}
  }
  function setBg(){ setVolumes(); }
  // Unlock audio on first user gesture
  addEventListener('pointerdown', ()=>{ stopBg(); play('bg_menu'); setVolumes(); }, {once:true});


  

  // ---------- Settings & Theme ----------
  const durationSel=$('duration'), diffSel=$('difficulty'), themeSel=$('theme'), voiceSel=$('voice');
  themeSel.value = localStorage.getItem('cm_theme') || 'blue';
  themeSel.onchange = () => { localStorage.setItem('cm_theme', themeSel.value); toast('Theme: '+themeSel.value); play('switch'); };
  voiceSel.value = localStorage.getItem('cm_voice') || 'en';
  voiceSel.onchange = () => localStorage.setItem('cm_voice', voiceSel.value);

  // ---------- Shop ----------
  let coins = Number(localStorage.getItem('cm_coins')||0); const coinsEl=$('coins'); function setCoins(v){ coins=v; localStorage.setItem('cm_coins',coins); coinsEl.textContent=coins; } setCoins(coins);
  const SHOP=[
    {id:'th_purple', name:'Theme: Purple', emoji:'🟪', type:'theme', value:'purple', price:15},
    {id:'th_teal', name:'Theme: Teal', emoji:'🟩', type:'theme', value:'teal', price:15},
    {id:'m_panda', name:'Mascot: Panda', emoji:'🐼', type:'mascot', value:'🐼', price:12},
    {id:'m_peng', name:'Mascot: Penguin', emoji:'🐧', type:'mascot', value:'🐧', price:12}
  ];
  const unlocked = JSON.parse(localStorage.getItem('cm_unlocked')||'{}');
  function renderShop(){
    const g=$('shopGrid'); g.innerHTML='';
    SHOP.forEach(it=>{
      const el=document.createElement('div'); el.className='shop-item'+(unlocked[it.id]?' unlocked':'');
      el.innerHTML=`<div class="emoji">${it.emoji}</div><b>${it.name}</b><div class="price">🪙 ${it.price}</div><button class="btn">${unlocked[it.id]?'Use':'Unlock'}</button>`;
      el.querySelector('button').onclick=()=>{
        if(unlocked[it.id]){
          if(it.type==='theme'){ themeSel.value=it.value; themeSel.dispatchEvent(new Event('change')); }
          if(it.type==='mascot'){ localStorage.setItem('cm_def_mascot_txt', it.value); toast('Mascot set '+it.value); }
        }else{
          if(it.unlockBy==='achievements'){ toast('Unlock via Achievements'); play('error'); }
          else if(coins>=it.price){ setCoins(coins-it.price); unlocked[it.id]=true; localStorage.setItem('cm_unlocked', JSON.stringify(unlocked)); renderShop(); toast('Unlocked!'); play('coin'); }
          else { toast('Not enough coins'); play('error'); }
        }
      };
      g.appendChild(el);
    });
  }
  renderShop();

  // ---------- Game Data ----------
  const COLORS=[{en:'Red',hex:'#ef4444'},{en:'Blue',hex:'#3b82f6'},{en:'Yellow',hex:'#facc15'},{en:'Green',hex:'#22c55e'},{en:'Orange',hex:'#f97316'},{en:'Purple',hex:'#8b5cf6'},{en:'Pink',hex:'#fb7185'},{en:'Brown',hex:'#a16207'},{en:'Black',hex:'#111827'},{en:'White',hex:'#f3f4f6'},{en:'Gray',hex:'#9ca3af'},{en:'Cyan',hex:'#06b6d4'},{en:'Magenta',hex:'#d946ef'},{en:'Turquoise',hex:'#14b8a6'},{en:'Beige',hex:'#f5f5dc'},{en:'Gold',hex:'#f59e0b'},{en:'Silver',hex:'#9ca3af'},{en:'Maroon',hex:'#7f1d1d'},{en:'Olive',hex:'#6b8e23'},{en:'Navy',hex:'#1e3a8a'},{en:'Lime',hex:'#84cc16'},{en:'Teal',hex:'#14b8a6'},{en:'Indigo',hex:'#4338ca'},{en:'Violet',hex:'#7c3aed'},{en:'Peach',hex:'#fec5b7'}];
  const MASCOTS=[{en:'Lion',emoji:'🦁'},{en:'Monkey',emoji:'🐵'},{en:'Cat',emoji:'🐱'},{en:'Dog',emoji:'🐶'},{en:'Panda',emoji:'🐼'},{en:'Owl',emoji:'🦉'},{en:'Penguin',emoji:'🐧'},{en:'Bunny',emoji:'🐇'},{en:'Tiger',emoji:'🐯'},{en:'Elephant',emoji:'🐘'},{en:'Giraffe',emoji:'🦒'},{en:'Zebra',emoji:'🦓'},{en:'Bear',emoji:'🐻'},{en:'Fox',emoji:'🦊'},{en:'Wolf',emoji:'🐺'},{en:'Koala',emoji:'🐨'},{en:'Kangaroo',emoji:'🦘'},{en:'Deer',emoji:'🦌'},{en:'Hippopotamus',emoji:'🦛'},{en:'Rhinoceros',emoji:'🦏'},{en:'Dolphin',emoji:'🐬'},{en:'Whale',emoji:'🐳'},{en:'Shark',emoji:'🦈'},{en:'Turtle',emoji:'🐢'},{en:'Octopus',emoji:'🐙'},{en:'Seal',emoji:'🦭'},{en:'Frog',emoji:'🐸'},{en:'Crocodile',emoji:'🐊'},{en:'Eagle',emoji:'🦅'},{en:'Parrot',emoji:'🦜'},{en:'Flamingo',emoji:'🦩'},{en:'Peacock',emoji:'🦚'},{en:'Duck',emoji:'🦆'},{en:'Chicken',emoji:'🐔'},{en:'Horse',emoji:'🐴'},{en:'Cow',emoji:'🐮'},{en:'Sheep',emoji:'🐑'},{en:'Goat',emoji:'🐐'},{en:'Pig',emoji:'🐷'},{en:'Squirrel',emoji:'🐿️'},{en:'Bat',emoji:'🦇'},{en:'Bee',emoji:'🐝'},{en:'Butterfly',emoji:'🦋'},{en:'Ant',emoji:'🐜'},{en:'Ladybug',emoji:'🐞'},{en:'Mouse',emoji:'🐭'},{en:'Hedgehog',emoji:'🦔'},{en:'Lizard',emoji:'🦎'},{en:'Snake',emoji:'🐍'},{en:'Chameleon',emoji:'🦎'},{en:'Crab',emoji:'🦀'},{en:'Lobster',emoji:'🦞'},{en:'Jellyfish',emoji:'🎐'},{en:'Starfish',emoji:'⭐'}];

  // ---------- Game Core ----------
  let mode='color', time=60, level=1, score=0, best=Number(localStorage.getItem('cm_best_en')||0), pair=null, timer=null, paused=true;
  const WIN_THRESHOLD = 20; // >20 => Congratulations
  function hud(){ if(mode==='color'){ $('level').textContent=level; $('time').textContent=Math.ceil(time); $('score').textContent=score; $('best').textContent=best; } else { $('levelM').textContent=level; $('timeM').textContent=Math.ceil(time); $('scoreM').textContent=score; } }

  function speak(name){
  try{
    // If a global speak() override exists (voice-pack.js), prefer it
    if (typeof window !== 'undefined' && window.speak && window.speak !== speak) {
      return window.speak(name);
    }
  }catch(_){}

  // Local MP3 fallback (no web TTS at runtime)
  try{
    var lang = (localStorage.getItem('cm_voice')||'en');
    if (lang === 'off') return;

    function keyFor(t){
      return String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
    }
    var src = 'assets/voices/en-US/' + keyFor(name) + '.mp3';
    var a = new Audio(src);
    try { a.volume = (typeof muted!=='undefined' && muted) ? 0 : (typeof sfxVol!=='undefined' ? sfxVol : 1.0); } catch(_){}
    a.play().catch(function(e){ try{ console.log('[voice] play blocked/skipped', src, e); }catch(_){}});
  }catch(e){
    try{ console.log('[voice] speak mp3 error', e); }catch(_){}
  }
}

  function nextRound(){
    if(mode==='color'){
      const w=COLORS[Math.floor(Math.random()*COLORS.length)];
      const match=Math.random()<0.55;
      const c= match ? w : COLORS[Math.floor(Math.random()*COLORS.length)];
      pair={word:w,color:c};
      $('promptWord').textContent=w.en.toUpperCase();
      $('colorBox').style.background=c.hex;
      speak(c.en);
    } else {
      const w=MASCOTS[Math.floor(Math.random()*MASCOTS.length)];
      const match=Math.random()<0.55;
      const m= match ? w : MASCOTS[Math.floor(Math.random()*MASCOTS.length)];
      pair={word:w,mascot:m};
      $('promptMascot').textContent=w.en.toUpperCase();
      $('emojiBox').textContent=m.emoji;
      speak(w.en);
    }
  }


  function tick(){ if(paused) return; time-=1; hud(); if(time<=0){ endGame(); } }

  function endGame(){
    paused=true; clearInterval(timer); play('bg_menu');
    best=Math.max(best,score); localStorage.setItem('cm_best_en', best);

    // Show end overlay instead of jumping to menu
    var overlay=document.getElementById('endOverlay');
    var title=document.getElementById('endTitle');
    var desc=document.getElementById('endDesc');
    if(overlay && title && desc){
      var win = (score > WIN_THRESHOLD);
      title.textContent = win ? 'Congratulations!' : 'Game Over';
      var durEl = document.getElementById('duration');
      var dur = durEl && durEl.value ? parseInt(durEl.value,10) : time;
      desc.textContent  = win ? ('You scored '+score+' in '+dur+' seconds.') 
                              : ('You scored '+score+'. Try to reach '+WIN_THRESHOLD+'!');
      overlay.classList.remove('hidden');
      setEndVisual(win);
    } else {
      // Fallback to previous behavior
      toast('Time up! Score: '+score);
      show('homePage');
    }
}

  function answer(isMatch){
    if(paused||time<=0) return;
    let ok=false;
    if(mode==='color'){ ok = (pair.word.en===pair.color.en); }
    else { ok = (pair.word.emoji===pair.mascot.emoji); }
    const fb = mode==='color' ? $('feedback') : $('feedbackM');
    if(isMatch===ok){ score++;
    /* v1.1.1 level hook */
    try{ if(window.Levels && typeof Levels.level === 'number'){ var need = Levels.level*10; if(score>=need){ Levels.levelUp(); } } }catch(e){}

// AUTO data-correct mapping for FX hooks (unified for color & mascot)
try{
  const correct = ok; // expected correct answer for "Match?"
  const byId = id => { try{ return document.getElementById(id); }catch(_){ return null; } };
  const btnYesRef = byId('btnYes'); const btnNoRef = byId('btnNo');
  const btnYesMRef = byId('btnYesM'); const btnNoMRef = byId('btnNoM');
  if(btnYesRef){ btnYesRef.setAttribute('data-correct', correct ? '1':'0'); }
  if(btnNoRef ){ btnNoRef .setAttribute('data-correct', correct ? '0':'1'); }
  if(btnYesMRef){ btnYesMRef.setAttribute('data-correct', correct ? '1':'0'); }
  if(btnNoMRef ){ btnNoMRef .setAttribute('data-correct', correct ? '0':'1'); }
}catch(e){ console.warn('data-correct mapping skipped', e); }
 setCoins(coins+1); play('coin'); fb.textContent='Correct!'; fb.className='correct'; fb.style.color='#22c55e'; }
    else { fb.textContent='Wrong!'; fb.className='wrong'; fb.style.color='#ef4444'; play('error'); }
    setTimeout(()=>fb.textContent='', 600);
    hud(); nextRound();
  }

  $('btnYes').onclick=()=>answer(true);
  $('btnNo').onclick=()=>answer(false);
  $('btnYesM').onclick=()=>answer(true);
  $('btnNoM').onclick=()=>answer(false);
  $('btnRestart').onclick=()=>start('color');
  $('btnRestartM').onclick=()=>start('mascot');
  window.addEventListener('keydown', e=>{ if(e.code==='ArrowRight'||e.code==='Enter'){answer(true)} if(e.code==='ArrowLeft'){answer(false)} });

  function start(which){
    mode=which; time=parseInt($('duration').value)||60; level=1; score=0; hud(); nextRound();
    paused=false; clearInterval(timer); timer=setInterval(tick, 1000);
    stopBg(); play('bg_game');
  }

  // ---------- Leaderboard (local) ----------
  function renderLB(){ const lb=JSON.parse(localStorage.getItem('cm_lb')||'[]'); const ol=$('lbList'); ol.innerHTML=''; lb.forEach(e=>{ const li=document.createElement('li'); li.textContent=`[${e.mode}] Score ${e.score} • L${e.level} • ${new Date(e.ts).toLocaleDateString()}`; ol.appendChild(li); }); }
  function addLB(entry){ const lb=JSON.parse(localStorage.getItem('cm_lb')||'[]'); lb.push(entry); lb.sort((a,b)=>b.score-a.score); if(lb.length>10) lb.pop(); localStorage.setItem('cm_lb', JSON.stringify(lb)); renderLB(); }
})();


/* ===== v1.1 Levels + Rewards ===== */
(function(){
  // State
  let currentLevel = parseInt(localStorage.getItem('cm_level')||'1');
  let coins = parseInt(localStorage.getItem('cm_coins')||'0');

  // Helpers
  function save(){ localStorage.setItem('cm_level', String(currentLevel)); localStorage.setItem('cm_coins', String(coins)); }
  function $(id){ return document.getElementById(id); }

  function updateCoinsUI(){
    const c = $('coins');
    if(c) c.textContent = String(coins);
  }

  function ensureLevelBadge(){
    const holder = document.querySelector('.coin-balance');
    if(holder && !holder.querySelector('.level-badge')){
      const b = document.createElement('div');
      b.className = 'level-badge';
      b.textContent = 'Level ' + currentLevel;
      holder.appendChild(b);
    }else if(holder){
      const b = holder.querySelector('.level-badge');
      if(b) b.textContent = 'Level ' + currentLevel;
    }
  }

  // Tiny beep using WebAudio (no asset required)
  function playBeep(){
    try{
      const ctx = new (window.AudioContext||window.webkitAudioContext)();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type='triangle'; o.frequency.value=880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.08, ctx.currentTime+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+0.25);
      o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime+0.26);
    }catch(e){ /* ignore */ }
  }

  // Confetti
  function burstConfetti(){
    const root = document.getElementById('confetti'); if(!root) return;
    root.classList.remove('hidden'); root.innerHTML='';
    const colors = ['#FFD166','#06D6A0','#EF476F','#118AB2','#F4A261','#E76F51'];
    for(let i=0;i<60;i++){
      const p = document.createElement('div'); p.className='p';
      const left = Math.random()*100;
      const dur = 600 + Math.random()*900;
      const c = colors[Math.floor(Math.random()*colors.length)];
      p.style.left = left+'vw';
      p.style.top = (-20 - Math.random()*60)+'vh';
      p.style.background = c;
      p.style.animationDuration = dur+'ms, '+dur+'ms';
      root.appendChild(p);
    }
    setTimeout(()=>{ root.classList.add('hidden'); root.innerHTML=''; }, 1200);
  }

  // Show popup
  function showLevelUp(reward){
    if(!$('levelUpPopup')) return;
    $('levelNumber').textContent = String(currentLevel);
    $('levelReward').textContent = String(reward);
    $('levelUpPopup').classList.remove('hidden');
  }

  // Public API to trigger level up
  function levelUp(){
    currentLevel++;
    const reward = 5 * currentLevel;
    coins += reward;
    save();
    updateCoinsUI();
    ensureLevelBadge();
    playBeep();
    burstConfetti();
    showLevelUp(reward);
  }
  window.Levels = { get level(){ return currentLevel; }, get coins(){ return coins; }, levelUp };

  // Wire buttons
  document.addEventListener('DOMContentLoaded', ()=>{
    updateCoinsUI();
    ensureLevelBadge();
    const next = $('btnNextLevel'), back = $('btnBackMenu'), popup = $('levelUpPopup');
    if(next){ next.addEventListener('click', ()=>{ if(popup) popup.classList.add('hidden'); /* TODO: start next round */ }); }
    if(back){ back.addEventListener('click', ()=>{ if(popup) popup.classList.add('hidden'); if(window.show) try{ window.show('homePage'); }catch(e){} }); }
  });
})();
/* ===== /v1.1 ===== */



// ===== v1.4.0 Gamified: Achievements + Album + Skins Unlock =====
(function(){
  const ACH = [
    {id:'ach_level3', icon:'⭐️', title:'First Steps', desc:'Reach Level 3', check: s=> (s.level>=3), rewards:{skin:'skin_green', sticker:'st_star'}},
    {id:'ach_coins100', icon:'💰', title:'Coin Collector I', desc:'Collect 100 coins', check: s=> (s.coins>=100), rewards:{skin:'skin_blue', sticker:'st_coin'}},
    {id:'ach_level5', icon:'🎂', title:'Level Up Master I', desc:'Reach Level 5', check: s=> (s.level>=5), rewards:{skin:'skin_pink', sticker:'st_cake'}},
    {id:'ach_coins500', icon:'👑', title:'Coin Collector II', desc:'Collect 500 coins', check: s=> (s.coins>=500), rewards:{skin:'skin_purple', sticker:'st_crown'}},
    {id:'ach_level10', icon:'🏆', title:'Pro Player', desc:'Reach Level 10', check: s=> (s.level>=10), rewards:{skin:'skin_gold', sticker:'st_trophy'}}
  ];

  // Stickers list for album
  const STICKERS = [
    {id:'st_star', emoji:'⭐️', name:'Star'},
    {id:'st_coin', emoji:'💰', name:'Coin'},
    {id:'st_cake', emoji:'🎂', name:'Cake'},
    {id:'st_crown', emoji:'👑', name:'Crown'},
    {id:'st_trophy', emoji:'🏆', name:'Trophy'}
  ];

  // Skins via achievements (use theme system values)
  const SKINS = [
    {id:'skin_green', emoji:'🟢', type:'theme', value:'green', name:'Skin: Green'},
    {id:'skin_blue',  emoji:'🔵', type:'theme', value:'blue',  name:'Skin: Blue'},
    {id:'skin_pink',  emoji:'🌸', type:'theme', value:'pink',  name:'Skin: Pink'},
    {id:'skin_purple',emoji:'🟪', type:'theme', value:'purple',name:'Skin: Purple'},
    {id:'skin_gold',  emoji:'🟡', type:'theme', value:'gold',  name:'Skin: Gold'}
  ];

  // Persist
  const unlocked = JSON.parse(localStorage.getItem('cm_unlocked')||'{}');
  const got = JSON.parse(localStorage.getItem('cm_ach')||'[]'); // array of ach ids
  const stickers = JSON.parse(localStorage.getItem('cm_stickers')||'[]');

  function save(){ localStorage.setItem('cm_unlocked', JSON.stringify(unlocked)); localStorage.setItem('cm_ach', JSON.stringify(got)); localStorage.setItem('cm_stickers', JSON.stringify(stickers)); }

  function state(){ 
    const level = parseInt(localStorage.getItem('cm_level')||'1');
    const coins = parseInt(localStorage.getItem('cm_coins')||'0');
    return {level, coins};
  }

  function ensureSkinsInShop(){
    if(!window.SHOP || !Array.isArray(window.SHOP)) return;
    // Insert skins if not present (at top)
    SKINS.forEach(sk=>{
      if(!SHOP.find(x=>x.id===sk.id)){
        SHOP.unshift({id:sk.id, name:sk.name, emoji:sk.emoji, type:sk.type, value:sk.value, price:null, unlockBy:'achievements'});
      }
    });
    if(typeof renderShop==='function') renderShop();
  }

  function notify(txt){ try{ toast(txt); play('levelup'); }catch(e){} }
  function confetti(){ try{ const c=document.getElementById('confetti'); if(!c){return;} c.classList.remove('hidden'); setTimeout(()=>c.classList.add('hidden'), 1000);}catch(e){} }

  function grantRewards(ach){
    if(ach.rewards?.skin){ unlocked[ach.rewards.skin]=true; }
    if(ach.rewards?.sticker && !stickers.includes(ach.rewards.sticker)){ stickers.push(ach.rewards.sticker); }
    save();
    ensureSkinsInShop();
    if(typeof renderAchievements==='function') renderAchievements();
    if(typeof renderAlbum==='function') renderAlbum();
  }

  function evalAchievements(){
    const s=state();
    let any=false;
    ACH.forEach(a=>{
      const ok = !!got.find(x=>x===a.id);
      if(!ok && a.check(s)){
        got.push(a.id);
        any=true;
        notify('Unlocked: '+a.title);
        confetti();
        grantRewards(a);
      }
    });
    if(any) save();
  }

  // Renderers
  window.renderAchievements = function(){
    const g = document.getElementById('achList'); if(!g) return;
    g.innerHTML='';
    const s=state();
    ACH.forEach(a=>{
      const unlockedAch = got.includes(a.id) || a.check(s);
      const div = document.createElement('div'); div.className = 'ach-card'+(unlockedAch?'':' locked');
      div.innerHTML = `<div class="badge">${a.icon}</div><div class="title">${a.title}</div><div class="desc">${a.desc}</div>`;
      g.appendChild(div);
    });
  };

  window.renderAlbum = function(){
  const g = document.getElementById('albumGrid'); if(!g) return;
  g.innerHTML='';
  STICKERS.forEach(st=>{
    const have = stickers.includes(st.id);
    const div = document.createElement('div'); div.className='sticker '+(have?'unlocked':'locked');
    div.innerHTML = `<div class="emoji">${st.emoji}</div><span class="name">${st.name}</span>`;
    g.appendChild(div);
  });
};

  // Hook: after coins change or level up -> re-evaluate
  const _setCoins = window.setCoins;
  window.setCoins = function(v){ if(typeof _setCoins==='function') _setCoins(v); try{ evalAchievements(); }catch(e){} };

  // If Levels API present, augment levelUp to trigger achievements
  try{
    const oldLU = Levels.levelUp;
    Levels.levelUp = function(){ oldLU(); try{ evalAchievements(); renderAchievements(); renderAlbum(); }catch(e){} };
  }catch(e){}

  // Ensure skins appear in shop and render pages on DOMContentLoaded
  document.addEventListener('DOMContentLoaded', ()=>{ ensureSkinsInShop(); try{ renderAchievements(); renderAlbum(); }catch(e){} setTimeout(evalAchievements, 300); });
})();
// ===== /v1.4.0 Gamified =====
