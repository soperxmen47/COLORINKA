
/**
 * Amazon Polly voice pack generator.
 * Setup:
 *   npm init -y
 *   npm i @aws-sdk/client-polly p-limit
 *   export AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=... AWS_REGION=...
 * Run:
 *   node tools/generate_tts_polly.js
 */
const fs = require("fs");
const path = require("path");
const { Polly } = require("@aws-sdk/client-polly");
const pLimit = require("p-limit");

const LANG = "en-US";
const VOICE_ID = "Joanna";
const OUT_DIR = path.join(__dirname, "..", "assets", "voices", LANG);
const phrases = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "phrases.json"), "utf8"));
const polly = new Polly({});

function keyFor(t){ return t.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,""); }

async function synthOne(text){
  const file = path.join(OUT_DIR, keyFor(text) + ".mp3");
  if (fs.existsSync(file)) return { text, file, skipped: true };
  const res = await polly.synthesizeSpeech({
    Text: text,
    VoiceId: VOICE_ID,
    OutputFormat: "mp3",
    Engine: "neural"
  });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const bytes = await res.AudioStream.transformToByteArray();
  fs.writeFileSync(file, Buffer.from(bytes));
  return { text, file, skipped: false };
}

(async () => {
  const limit = pLimit(5);
  const results = await Promise.all(phrases.map(p => limit(()=>synthOne(p))));
  const newCount = results.filter(r => !r.skipped).length;
  console.log(`✅ Generated ${newCount} new files. Total: ${results.length}. Output -> ${OUT_DIR}`);
})();
