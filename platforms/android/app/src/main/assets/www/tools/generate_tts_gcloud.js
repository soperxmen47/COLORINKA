
/**
 * Google Cloud Text-to-Speech voice pack generator.
 * Setup:
 *   npm init -y
 *   npm i @google-cloud/text-to-speech p-limit
 *   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service_account.json"
 * Run:
 *   node tools/generate_tts_gcloud.js
 */
const fs = require("fs");
const path = require("path");
const textToSpeech = require("@google-cloud/text-to-speech");
// ✅ اجعل الاستيراد متوافق مع كل البيئات
const pLimitMod = require("p-limit");
const pLimit = pLimitMod.default ? pLimitMod.default : pLimitMod;
const LANG = "en-US";
const VOICE_NAME = "en-US-Neural2-C";
const OUT_DIR = path.join(__dirname, "..", "assets", "voices", LANG);
const phrases = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "phrases.json"), "utf8"));
const client = new textToSpeech.TextToSpeechClient();

function keyFor(t){ return t.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,""); }

async function synthOne(text){
  const file = path.join(OUT_DIR, keyFor(text) + ".mp3");
  if (fs.existsSync(file)) return { text, file, skipped: true };
  const [res] = await client.synthesizeSpeech({
    input: { text },
    voice: { languageCode: LANG, name: VOICE_NAME },
    audioConfig: { audioEncoding: "MP3", speakingRate: 1.0, pitch: 0.0 }
  });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(file, res.audioContent, "binary");
  return { text, file, skipped: false };
}

(async () => {
  const limit = pLimit(5);
  const results = await Promise.all(phrases.map(p => limit(()=>synthOne(p))));
  const newCount = results.filter(r => !r.skipped).length;
  console.log(`✅ Generated ${newCount} new files. Total: ${results.length}. Output -> ${OUT_DIR}`);
})();
