// tts-bridge.js — ما كنلمسوش game.js
(function () {
  var originalSpeak = window.speak; // نخزّنو الأصلية

  // نغطي speak() بواحدة كتفضّل Cordova TTS
  window.speak = function (name) {
    try {
      if (window.TTS && typeof TTS.speak === "function") {
        return TTS.speak({ text: String(name), locale: "en-US", rate: 1.0 });
      }
      // fallback: السلوك الأصلي
      if (typeof originalSpeak === "function") {
        return originalSpeak(name);
      }
    } catch (e) {
      console.log("[TTS bridge] error", e);
      if (typeof originalSpeak === "function") return originalSpeak(name);
    }
  };

  // unlock الصوت بعد أول لمس
  document.addEventListener("deviceready", function () {
    var unlock = function () {
      try { window.speak("ready"); } catch (_) {}
      document.removeEventListener("click", unlock);
      document.removeEventListener("touchend", unlock);
    };
    document.addEventListener("click", unlock, { once: true });
    document.addEventListener("touchend", unlock, { once: true });
  });
})();
