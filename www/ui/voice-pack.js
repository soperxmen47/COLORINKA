<script>
// ui/voice-pack.js (aggressive override + clear logs)
(function () {
  var VOICE_BASE = "assets/voices/en-US/";
  var unlocked = false;
  var OVERRIDE = speakOverride;

  // فتح الصوت بعد أول لمسة/كليك
  function unlockAudio() {
    if (unlocked) return;
    try {
      var a = new Audio("data:audio/mp3;base64,"); a.play().catch(function(){});
    } catch (e) {}
    unlocked = true;
    console.log("[voice] audio unlocked");
  }
  document.addEventListener("touchstart", unlockAudio, { once:true, passive:true });
  document.addEventListener("click", unlockAudio, { once:true });

  function keyFor(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function speakOverride(text) {
    var k = keyFor(text);
    var src = VOICE_BASE + k + ".mp3";
    console.log("[voice] request:", text, "→", src);

    try {
      var a = new Audio(src);
      a.addEventListener("error", function (ev) {
        console.log("[voice] ❌ audio error:", src, ev);
      });
      a.play()
        .then(function(){ console.log("[voice] ▶ playing:", src); })
        .catch(function(e){ console.log("[voice] ⚠ play blocked/skipped:", e); });
    } catch (e) {
      console.log("[voice] ❌ exception:", e);
    }
  }

  // ✅ فرض override ديال speak() باستمرار
  function forceOverride(){
    window.speak = OVERRIDE;
    try { self.speak = OVERRIDE; } catch(e){}
    try { globalThis.speak = OVERRIDE; } catch(e){}
  }
  forceOverride();
  // إذا كان شي سكريبت كيعاود يبدّلها، نرجّعوها كل ثانية
  setInterval(function(){ if (window.speak !== OVERRIDE) { console.log("[voice] re-override speak()"); forceOverride(); }}, 1000);

  // helper اختياري
  window.playVoice = function(t){ OVERRIDE(t); };
})();
</script>
