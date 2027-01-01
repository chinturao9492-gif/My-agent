// ViralMind YouTube. Properties: GEMINI_API_KEY, APP_TOKEN, YT_API_KEY
const VM = {
  APP: "ViralMind AI",
  VERSION: "3.1.0",
  DB_PROP: "VM_DATABASE_ID",
  GEMINI_KEY_PROP: "GEMINI_API_KEY",
  GEMINI_MODEL_PROP: "GEMINI_MODEL",
  TOKEN_PROP: "APP_TOKEN",
  DEFAULT_MODEL: "",
  TZ: "Asia/Kolkata",
  SHEETS: {
    Profile: ["createdAt","username","profileUrl","bio","niche","goals","notes"],
    Research: ["createdAt","type","query","title","url","snippet","sourceDate"],
    Analyses: ["createdAt","type","input","result"],
    Ideas: ["createdAt","topic","hook","concept","format","cta","status"],
    Scripts: ["createdAt","topic","script","caption","hashtags","status"],
    Metrics: ["createdAt","date","followers","reach","views","likes","comments","shares","saves","profileVisits","notes"],
    Competitors: ["createdAt","username","url","niche","notes"],
    Reports: ["createdAt","date","report"]
  }
};

function doGet(e) {
  const p = (e && e.parameter) || {};
  const callback = String(p.callback || "");
  let result;
  try {
    result = route_(p);
  } catch (err) {
    result = { ok:false, error:String(err && err.message ? err.message : err) };
  }
  const body = JSON.stringify(result);
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$\.]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + "(" + body + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  // JSON POST endpoint for clients that support Apps Script redirects/CORS.
  try {
    const data = JSON.parse((e.postData && e.postData.contents) || "{}");
    const result = route_(data);
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(err && err.message ? err.message : err)}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

const RULE = "You are a YouTube assistant. Reply in simple natural Telugu. Give ONLY what is asked: script means only the script; editing process means only the editing process. Use only supplied data and files for facts; never invent views or claim to have watched unwatched videos; reasons for virality are estimates. New content must be original, never copied, and varied from earlier work. Editing plans cover timestamps, who speaks, walking, crying, reactions, lip sync, camera, transitions, music and SFX. Shorts and Reels are 9:16, long videos 16:9.\n";

function route_(p) {
  needToken_();
  const f = {chat:chat_, dashboard:dashboard_, voice:voice_}[p.action];
  return f ? f(p) : {ok:false,error:"Unknown action"};
}
function needToken_() {
  if (!PropertiesService.getScriptProperties().getProperty("APP_TOKEN")) throw new Error("Private data కాబట్టి Script Properties లో APP_TOKEN add చేయండి.");
}
function setupDatabase_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(VM.DB_PROP);
  let ss;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch(e) { id = ""; }
  }
  if (!id) {
    ss = SpreadsheetApp.create("ViralMind AI Database");
    id = ss.getId();
    props.setProperty(VM.DB_PROP, id);
  }
  ss.setSpreadsheetTimeZone(VM.TZ);
  Object.keys(VM.SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = VM.SHEETS[name];
    if (sh.getLastRow() === 0) sh.appendRow(headers);
    else if (String(sh.getRange(1,1).getValue()) !== headers[0]) {
      // పాత data delete చేయకుండా పైన header row add చేస్తుంది.
      sh.insertRowBefore(1);
      sh.getRange(1,1,1,headers.length).setValues([headers]);
    }
    sh.setFrozenRows(1);
  });
  const defaultSheet = ss.getSheetByName("Sheet1");
  if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(defaultSheet);
  return {ok:true,message:"Database ready",databaseUrl:ss.getUrl(),databaseId:id};
}

function db_() {
  const id = PropertiesService.getScriptProperties().getProperty(VM.DB_PROP);
  if (!id) throw new Error("Database not set up. Run setupDatabase() first.");
  return SpreadsheetApp.openById(id);
}

function append_(sheet, row) {
  const sh = db_().getSheetByName(sheet);
  if (!sh) throw new Error("Missing sheet: " + sheet);
  // Sheets cell limit 50,000 chars; formula injection కూడా ఆపుతుంది.
  sh.appendRow(row.map(v => {
    if (typeof v !== "string") return v;
    const t = v.slice(0, 49000);
    return /^[=+\-@]/.test(t) ? "'" + t : t;
  }));
}

function now_(){
  return Utilities.formatDate(new Date(), VM.TZ, "yyyy-MM-dd HH:mm:ss");
}

function clean_(v, max){
  return String(v == null ? "" : v).trim().slice(0, max || 12000);
}

function parseJson_(text) {
  try { return JSON.parse(text || "{}"); } catch (e) { return {}; }
}

function setGeminiKey() {
  throw new Error("Standalone Apps Script cannot show a spreadsheet UI prompt. Open Project Settings > Script Properties and add GEMINI_API_KEY with your existing key. Never put the key in frontend files.");
}

function setGeminiModel() {
  throw new Error("Open Project Settings > Script Properties and add GEMINI_MODEL with an exact model ID returned by listGeminiModels().");
}

function listGeminiModels() {
  const key = PropertiesService.getScriptProperties().getProperty(VM.GEMINI_KEY_PROP);
  if (!key) throw new Error("Add GEMINI_API_KEY in Project Settings > Script Properties.");
  const res = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=" + encodeURIComponent(key), {muteHttpExceptions:true});
  const code = res.getResponseCode();
  const data = parseJson_(res.getContentText());
  if (code >= 300) throw new Error("Gemini models.list failed ("+code+"): " + (data.error && data.error.message || res.getContentText()));
  return (data.models || []).filter(m => (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0).map(m => m.name.replace(/^models\//,""));
}

function gemini_(prompt, opts) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty(VM.GEMINI_KEY_PROP);
  if (!key) throw new Error("AI setup pending. Add GEMINI_API_KEY in Apps Script Project Settings > Script Properties.");
  let model = props.getProperty(VM.GEMINI_MODEL_PROP) || "";
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(key);
  const payload = {contents:[{role:"user",parts:[{text:prompt}].concat((opts && opts.parts) || [])}],generationConfig:{temperature:0.65,maxOutputTokens:(opts && opts.maxTokens)||12000}};
  // Busy/లేని model అయితే వెంటనే తర్వాతిదానికి మారుతుంది.
  const tries=["gemini-3.5-flash-lite","gemini-3.5-flash","gemini-3.6-flash","gemini-3.7-flash","gemini-3.8-flash"];
  if(props.getProperty(VM.GEMINI_MODEL_PROP)) tries.unshift(model);
  let res;
  for (let i=0;i<tries.length;i++) {
    res=UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(tries[i])+":generateContent?key="+encodeURIComponent(key),{method:"post",contentType:"application/json",payload:JSON.stringify(payload),muteHttpExceptions:true});
    if([404,429,500,503].indexOf(res.getResponseCode())<0) break;
  }
  const code=res.getResponseCode(), data=parseJson_(res.getContentText());
  if(code>=300) throw new Error("AI service returned an error ("+code+"): "+((data.error&&data.error.message)||"Please check the model, key and quota."));
  const candidate=(data.candidates||[])[0]||{}, parts=(candidate.content||{}).parts||[];
  const out=parts.filter(x=>!x.thought).map(x=>x.text||"").join("\n").trim();
  if(!out) throw new Error("AI returned an empty response. Try a shorter request or check model availability.");
  return out;
}

function testGemini_() {
  const models = listGeminiModels();
  const text = gemini_("Reply with exactly: VIRALMIND_CONNECTION_OK", {maxTokens:2000});
  return {ok:true,model:PropertiesService.getScriptProperties().getProperty(VM.GEMINI_MODEL_PROP)||VM.DEFAULT_MODEL,availableModels:models.slice(0,30),reply:text};
}

function setupDatabase() {
  return setupDatabase_();
}
function testGemini() {
  return testGemini_();
}
function yt_(path, params) {
  needToken_();
  params.key = PropertiesService.getScriptProperties().getProperty("YT_API_KEY");
  if (!params.key) throw new Error("Script Properties లో YT_API_KEY పెట్టండి.");
  const q = Object.keys(params).map(k => k + "=" + encodeURIComponent(params[k])).join("&");
  const res = UrlFetchApp.fetch("https://www.googleapis.com/youtube/v3/" + path + "?" + q, {muteHttpExceptions:true});
  const j = JSON.parse(res.getContentText());
  if (j.error) throw new Error("YouTube API: " + j.error.message);
  return j;
}
function ytVideos_(ids) {
  if (!ids.length) return [];
  return yt_("videos", {part:"snippet,statistics,contentDetails", id:ids.slice(0,50).join(",")}).items.map(v => ({
    title:v.snippet.title, channel:v.snippet.channelTitle, date:v.snippet.publishedAt, length:v.contentDetails.duration,
    views:Number(v.statistics.viewCount) || 0, likes:Number(v.statistics.likeCount) || 0, url:"https://www.youtube.com/watch?v=" + v.id
  })).sort((a,b) => b.views - a.views);
}
function ytSecs_(d) { const m = String(d).match(/(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (m[1]||0)*86400 + (m[2]||0)*3600 + (m[3]||0)*60 + Number(m[4]||0); }
function ytOnly_(list, type) { return type === "shorts" ? list.filter(v => ytSecs_(v.length) <= 180) : type === "long" ? list.filter(v => ytSecs_(v.length) > 180) : list; }
function ytWatch_(url, prompt) {
  try { return gemini_(prompt, {parts:[{fileData:{fileUri:url}}], maxTokens:12000}); }
  catch (e) { return "⚠️ Video చూడలేకపోయాం (" + e.message + "). కింది analysis title, numbers ఆధారంగా మాత్రమే.\n" + gemini_(prompt + "\nThe video was NOT watched. Do not describe its visuals or sound.", {maxTokens:8000}); }
}


function channel_(url, max) {
  const id = (url.match(/channel\/(UC[\w-]+)/) || [])[1], handle = (url.match(/@([^\/?\s]+)/) || [])[1];
  if (!id && !handle) throw new Error("Channel link (@name) ఇవ్వండి.");
  const q = {part:"snippet,statistics,contentDetails"};
  if (id) q.id = id; else q.forHandle = decodeURIComponent(handle);
  const c = (yt_("channels", q).items || [])[0];
  if (!c) throw new Error("Channel దొరకలేదు.");
  let ids = [], page = "", videos = [];
  do {
    const r = yt_("playlistItems", {part:"contentDetails", playlistId:c.contentDetails.relatedPlaylists.uploads, maxResults:50, pageToken:page});
    ids = ids.concat(r.items.map(x => x.contentDetails.videoId)); page = r.nextPageToken || "";
  } while (page && ids.length < max);
  for (let i = 0; i < ids.length; i += 50) videos = videos.concat(ytVideos_(ids.slice(i, i + 50)));
  return {id:c.id, name:c.snippet.title, about:c.snippet.description.slice(0,300), stats:c.statistics, videos:videos};
}
const slim_ = list => list.map(v => [v.title, v.views, v.date.slice(0,10), v.length]);

function related_(topic, type) {
  const q = {part:"snippet", type:"video", q:topic.slice(0,120), order:"viewCount", maxResults:50, publishedAfter:new Date(Date.now() - 90*864e5).toISOString()};
  if (type !== "long") q.videoDuration = "short";
  const store = PropertiesService.getScriptProperties(), seen = (store.getProperty("YT_SEEN") || "").split(",");
  const found = {};
  ytOnly_(ytVideos_(yt_("search", q).items.map(x => x.id.videoId)), type === "long" ? "long" : "shorts").forEach(v => { if (seen.indexOf(v.channel) < 0 && !found[v.channel] && Object.keys(found).length < 8) found[v.channel] = v; });
  store.setProperty("YT_SEEN", seen.concat(Object.keys(found)).slice(-100).join(","));
  return Object.keys(found).map(k => found[k]);
}

function past_() {
  const sh = db_().getSheetByName("Analyses"), last = sh.getLastRow();
  if (last < 2) return [];
  const from = Math.max(2, last - 99);
  return sh.getRange(from,1,last-from+1,4).getDisplayValues().filter(r => r[1] === "YT").slice(-8).map(r => [r[2].slice(0,200), r[3].slice(0,700)]);
}

function chat_(p) {
  const q = clean_(p.q, 12000), tool = String(p.tool || ""), type = p.type === "long" ? "long" : "shorts";
  const parts = (p.files || []).slice(0,8).map(f => ({inlineData:{mimeType:String(f.mime), data:String(f.data)}}));
  const links = q.match(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/\S+/g) || [];
  const data = [];
  const watch = (v) => data.push({watched_or_not:ytWatch_(v.url, RULE + "Note hook, story, characters, editing, music, SFX and likely reason for views. Under 150 words.\n" + JSON.stringify(v)), video:v.title});
  links.slice(0,3).forEach(url => {
    const vid = (url.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/) || [])[1];
    if (vid) { const v = ytVideos_([vid])[0]; if (v) watch(v); return; }
    const c = channel_(url, 200);
    const picked = ytOnly_(c.videos, type);
    data.push({channel:c.name, stats:c.stats, total_listed:picked.length, videos_title_views_date_length:slim_(picked)});
    if (links.length === 1) picked.slice(0,3).forEach(watch);
  });
  let mine = null;
  if (p.channel) try { const c = channel_(String(p.channel), 50); mine = {name:c.name, about:c.about, videos:slim_(c.videos)}; } catch (e) { mine = {error:e.message}; }
  if (tool === "related" || (/channels|ఛానల్స్/i.test(q) && /related|similar|దగ్గర|వేరే|కొత్త|వెతు/i.test(q))) {
    const topic = tool === "related" && q && !links.length ? q : gemini_("Give one short YouTube search phrase for this channel's niche. Only the phrase.\n" + JSON.stringify(mine || data).slice(0,4000), {maxTokens:2000});
    data.push({related_channels_top_video:related_(topic, type)});
  }
  const task = {video:"Analyze the video(s).", channel:"Analyze the channel and why it grows.", related:"List the related channels with links and why they do well.", script:"Write only the script.", edit:"Give only the scene by scene editing process.", topics:"Give only new topics.", title:"Give only titles, description and hashtags.", plan:"Give only a 30 day upload schedule from today with new topics and hooks."}[tool] || "";
  const result = gemini_(RULE + "TODAY: " + now_() + "\nFORMAT: " + (type === "long" ? "long video 16:9" : "vertical 9:16 Short/Reel") + "\nTASK: " + task + "\nMY CHANNEL: " + JSON.stringify(mine) + "\nLINK DATA: " + JSON.stringify(data) + "\nEARLIER WORK: " + JSON.stringify(past_()) + "\nCHAT: " + clean_(p.history, 8000) + "\nQUESTION: " + q, {parts:parts, maxTokens:30000});
  append_("Analyses", [now_(), "YT", q, result.slice(0,49000)]);
  return {ok:true, result:result};
}

function dashboard_(p) {
  if (!p.channel) throw new Error("Settings లో మీ YouTube channel link పెట్టండి.");
  const c = channel_(String(p.channel), 50);
  const ss = db_(), sh = ss.getSheetByName("YTHistory") || ss.insertSheet("YTHistory"), today = now_().slice(0,10);
  let rows = sh.getDataRange().getDisplayValues().filter(r => r[1] === c.id);
  if (!rows.some(r => r[0].slice(0,10) === today)) { const row = [now_(), c.id, c.stats.subscriberCount, c.stats.viewCount]; sh.appendRow(row); rows.push(row.map(String)); }
  const recent = c.videos.slice().sort((a,b) => b.date.localeCompare(a.date)).slice(0,10);
  return {ok:true, name:c.name, stats:c.stats, top:c.videos.slice(0,5), recent:recent, history:rows.slice(-30).map(r => [r[0].slice(0,10), Number(r[2]), Number(r[3])])};
}

function voice_(p) {
  const f = p.file;
  return {ok:true, result:gemini_("Transcribe this audio exactly, Telugu in Telugu script. Return only the words.", {parts:[{inlineData:{mimeType:String(f.mime), data:String(f.data)}}], maxTokens:4000})};
}
