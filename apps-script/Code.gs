// ================= CONFIG =================
// ===== Column index (0-based) =====
const COL = {
  ts: 0,         // A Timestamp
  name: 1,       // B Name
  gender: 2,     // C Gender
  throwing: 3,   // D Throwing
  catch: 4,      // E Catch
  fitness: 5,    // F Fitness
  experience: 6, // G Experience
  pd: 7,         // H PracticeDuration
  pref: 8,       // I Preference
  regId: 9,      // J RegID
  status: 10,    // K Status
  score: 11      // L Score
};

const MIN_PLAYERS = 12;
const TOO_FEW_PLAYERS = `At least ${MIN_PLAYERS} players are required.`;
const MAX_PLAYERS = 24;
const TEAMS_MIN_FOR_FOUR = 24;
const TEAM_DRAFT_RESTARTS = 12;

const MAIN_INPUT_COLS = 11;  // A:K
const MAIN_TOTAL_COLS = 12;  // A:L
const FRIDAY_HEADERS = ["Timestamp", "Name", "Gender", "Throwing", "Catch", "Fitness", "Experience",
                        "PracticeDuration", "Preference", "RegID", "Status", "Score"];

const PRACTICE_SCORES = {
  "< 3 months": 1,
  "3-12 months": 2,
  "1-3 years": 3.1,
  "3-5 years": 4.1,
  "> 5 years": 4.6,
  "> 3 years": 4.3
};

// Each L cell owns one row. No spill range can collide with a previous week's formulas.
function fridayScoreFormula_(row){
  const duration = `SUBSTITUTE(SUBSTITUTE(TRIM(H${row}),"–","-"),"—","-")`;
  const choices = Object.entries(PRACTICE_SCORES).map(([label, points]) => `"${label}",${points}`).join(",");
  return `=IF(B${row}="","",ROUND(0.3*D${row}+0.25*E${row}+0.2*F${row}+0.15*G${row}+0.1*SWITCH(${duration},${choices}),3))`;
}

// ================= BASIC =================
function signupSpreadsheet_(){
  const id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  const ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Set SHEET_ID in Apps Script project properties.");
  return ss;
}

function getMainSheetSafe(){
  // The Friday sheet is the original first tab. A newly inserted Monday tab
  // must never receive the Friday formula or a row in the Friday layout.
  const sh = signupSpreadsheet_().getSheets().find(tab => tab.getName() !== "Monday");
  if (!sh) throw new Error("Friday sheet missing.");
  return sh;
}

function sheet(){
  return getMainSheetSafe();
}

function ensureMainSheetSchema_(sh){
  if (sh.getMaxColumns() < MAIN_TOTAL_COLS) {
    sh.insertColumnsAfter(sh.getMaxColumns(), MAIN_TOTAL_COLS - sh.getMaxColumns());
  }

  const headerCell = sh.getRange(1, COL.score + 1);
  if (!String(headerCell.getValue() || "").trim()) {
    headerCell.setValue("Score");
  }
}

function ensureHeaderRow_(sh, headers){
  const width = headers.length;
  if (sh.getMaxColumns() < width) {
    sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  }

  const existing = sh.getRange(1, 1, 1, width).getValues()[0];
  const same = headers.every((header, i) => String(existing[i] || "").trim() === header);
  if (!same) {
    sh.getRange(1, 1, 1, width).setValues([headers]);
  }
}

function installScoreFormula(){
  const sh = getMainSheetSafe();
  ensureMainSheetSchema_(sh);
  const last = Math.max(2, getMainLastDataRow_(sh));
  for (let row = 2; row <= last; row++) {
    const cell = sh.getRange(row, COL.score + 1);
    if (cell.getFormula() || cell.getValue() === "") cell.setFormula(fridayScoreFormula_(row));
  }
}

function resetScoreFormula(){
  installScoreFormula();
}

function json_(o){
  return ContentService
    .createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function safeNum_(v){
  const n = Number(v);
  return isNaN(n) ? 0 : n;
}

function getSheetDataRows_(sh){
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return [];
  return sh.getRange(2, 1, lastRow - 1, sh.getLastColumn()).getValues();
}

// Find the next real data row based only on A:K (ignore score column L completely)
function getNextDataRow_(sh) {
  const maxRows = sh.getMaxRows();
  if (maxRows < 2) return 2;

  const vals = sh.getRange(2, 1, maxRows - 1, MAIN_INPUT_COLS).getValues();

  for (let i = vals.length - 1; i >= 0; i--) {
    const row = vals[i];
    const hasData = row.some(v => String(v || "").trim() !== "");
    if (hasData) return i + 3; // sheet row number of next empty row
  }
  return 2;
}

function getMainLastDataRow(sh){
  return getNextDataRow_(sh) - 1;
}

function getMainInputRows(sh){
  const lastDataRow = getMainLastDataRow(sh);
  if (lastDataRow < 2) return [];
  return sh.getRange(2, 1, lastDataRow - 1, MAIN_INPUT_COLS).getValues();
}

function getAllRows(){
  const sh = getMainSheetSafe();
  const lastDataRow = getMainLastDataRow_(sh);
  if (lastDataRow < 2) return [];
  return sh.getRange(2, 1, lastDataRow - 1, MAIN_TOTAL_COLS).getValues();
}

function activeRows_(rows){
  return rows.filter(r => String(r[COL.status] || "").trim() === "Active");
}

function fridayRoster_(){
  const key = getWeekKey_();
  if (isAfterCutoff() && PropertiesService.getScriptProperties().getProperty("lastArchivedWeek") === key) {
    const archive = getArchiveInfo_();
    return activeRows((archive?.byWeek[key] || []).map(r => r.slice(1)));
  }
  return activeRows(getAllRows_()).filter(r => fridayRowForWeek_(r, key));
}

function activeCount(){
  return fridayRoster_().length;
}

function findActiveRowByName_(rows, name){
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const rName = String(r[COL.name] || "").trim();
    const rStat = String(r[COL.status] || "").trim();
    if (rName === name && rStat === "Active") {
      return { index: i, row: r };
    }
  }
  return null;
}

function getMainInputRowsSafe(sh){
  if (typeof getMainInputRows === "function") {
    return getMainInputRows_(sh);
  }

  const maxRows = sh.getMaxRows();
  if (maxRows < 2) return [];

  const vals = sh.getRange(2, 1, maxRows - 1, MAIN_INPUT_COLS).getValues();
  for (let i = vals.length - 1; i >= 0; i--) {
    const hasData = vals[i].some(v => String(v || "").trim() !== "");
    if (hasData) {
      return vals.slice(0, i + 1);
    }
  }
  return [];
}

function activeCountSafe(sh){
  if (typeof activeCount === "function") {
    return activeCount_();
  }

  const rows = getMainInputRowsSafe(sh || ((typeof getMainSheetSafe === "function")
    ? getMainSheetSafe_()
    : signupSpreadsheet_().getSheets()[0]));
  return rows.filter(r => String(r[COL.status] || "").trim() === "Active").length;
}

function findActiveRowByNameSafe(rows, name){
  if (typeof findActiveRowByName === "function") {
    return findActiveRowByName_(rows, name);
  }

  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const rName = String(r[COL.name] || "").trim();
    const rStat = String(r[COL.status] || "").trim();
    if (rName === name && rStat === "Active") {
      return { index: i, row: r };
    }
  }
  return null;
}

// ================= WEEK KEY / CUTOFF =================
function getRelevantFridayDate_(refDate){
  const now = refDate ? new Date(refDate) : new Date();
  const day = now.getDay(); // 0=Sun ... 5=Fri ... 6=Sat
  const backToFriday = (day + 2) % 7;

  const friday = new Date(now);
  friday.setDate(now.getDate() - backToFriday);
  friday.setHours(0, 0, 0, 0);
  return friday;
}

// Both schedules use Jeddah local dates (UTC+03:00 all year), independent of
// the timezone of the browser, script project or test runner.
function registrationWindow_(event, now = new Date()) {
  const monday = event === "monday";
  const local = new Date(now.getTime() + 3 * 3600000);
  const days = ((monday ? 1 : 5) - local.getUTCDay() + 7) % 7;
  local.setUTCDate(local.getUTCDate() + days);
  const weekKey = local.toISOString().slice(0, 10);
  const cutoff = new Date(weekKey + "T15:00:00+03:00");
  // Saturday 20:00 to Monday 15:00, Wednesday 15:00 to Friday 15:00.
  const opens = new Date(cutoff.getTime() - (monday ? 43 : 48) * 3600000);
  return { event, weekKey, opens, cutoff, min:monday ? 10 : MIN_PLAYERS, max:monday ? 20 : MAX_PLAYERS };
}

function inRegistrationWindow_(window, now = new Date()) {
  return now >= window.opens && now < window.cutoff;
}

function fridayRowForWeek_(row, key) {
  const timestamp = row[COL.ts];
  if (!timestamp) return false;
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  return Number.isFinite(date.getTime()) && registrationWindow_("friday", date).weekKey === key;
}

function getWeekKey(){
  return registrationWindow_("friday").weekKey;
}

function getCutoffTime_(){
  return registrationWindow_("friday").cutoff;
}

function isAfterCutoff(){
  return new Date() >= getCutoffTime_();
}

function getRegistrationStatus(event = "friday"){
  const now = new Date();
  const window = registrationWindow_(event, now);
  const roster = event === "monday" ? mondayRoster_(window.weekKey) : null;
  const count = roster ? roster.length : activeCount_();
  const isFull = count >= window.max;
  const status = {
    ok:true, event, weekKey:window.weekKey, count, min:window.min, max:window.max, isFull,
    opensIso:window.opens.toISOString(), cutoffIso:window.cutoff.toISOString(),
    open:inRegistrationWindow_(window, now) && !isFull
  };
  if (roster && now >= window.cutoff) {
    const totals = Object.fromEntries(MONDAY_SKILLS.map(id => [id, 0]));
    const levelCounts = [0, 0, 0, 0, 0];
    for (const player of roster) {
      if (/^[1-5]$/.test(player.level)) levelCounts[Number(player.level) - 1]++;
      const choices = new Set(player.skills.split(",").map(id => id.trim()));
      for (const id of choices) {
        if (MONDAY_SKILLS.includes(id)) totals[id]++;
      }
    }
    status.topicCounts = totals;
    status.levelCounts = levelCounts;
    if (count >= window.min && levelCounts.reduce((sum, n) => sum + n, 0) === count) {
      status.trainingGroups = mondayTrainingGroups_(roster, window.weekKey);
    }
  }
  return status;
}

function getRegistrationStatusSafe(){ return getRegistrationStatus(); }

// Compatibility aliases for mixed plain/underscore call sites.
function getMainSheetSafe_(){ return getMainSheetSafe(); }
function sheet_(){ return sheet(); }
function ensureMainSheetSchema(sh){ return ensureMainSheetSchema_(sh); }
function installScoreFormula_(){ return installScoreFormula(); }
function resetScoreFormula_(){ return resetScoreFormula(); }
function getSheetDataRows(sh){ return getSheetDataRows_(sh); }
function getMainLastDataRow_(sh){ return getMainLastDataRow(sh); }
function getMainInputRows_(sh){ return getMainInputRows(sh); }
function getAllRows_(){ return getAllRows(); }
function activeRows(rows){ return activeRows_(rows); }
function activeCount_(){ return activeCount(); }
function getRelevantFridayDate(refDate){ return getRelevantFridayDate_(refDate); }
function getWeekKey_(){ return getWeekKey(); }
function isAfterCutoff_(){ return isAfterCutoff(); }
function getCutoffTime(){ return getCutoffTime_(); }
function getRegistrationStatus_(){ return getRegistrationStatus(); }
function getRegistrationStatusSafe_(){ return getRegistrationStatusSafe(); }
function getRegistrationStatusCompat(){ return getRegistrationStatusSafe(); }
function parsePostData_(e){ return parsePostData(e); }
function getMainInputRowsSafe_(sh){ return getMainInputRowsSafe(sh); }
function activeCountSafe_(sh){ return activeCountSafe(sh); }
function findActiveRowByNameSafe_(rows, name){ return findActiveRowByNameSafe(rows, name); }
function players_(){ return players(); }
function buildPublicTeams(teams){ return buildPublicTeams_(teams); }
function makePublicTeamsPayload_(full){ return makePublicTeamsPayload(full); }
function getTeamsWithAuto_(){ return getTeamsWithAuto(); }
function ensureTeamsGenerated(){ return ensureTeamsGenerated_(); }
function json(o){ return json_(o); }
function safeNum(v){ return safeNum_(v); }
function analytics(){ return analytics_(); }

function parsePostData(e){
  const raw = e && e.postData ? String(e.postData.contents || "").trim() : "";
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (err) {
    }
  }

  const params = (e && e.parameter) ? e.parameter : {};
  const obj = {};
  Object.keys(params).forEach(key => {
    obj[key] = params[key];
  });
  return obj;
}

// ================= MONDAY TRAINING =================
const MONDAY_HEADERS = ["WeekKey", "Timestamp", "Name", "Level", "Skills", "Comment", "RegID", "Status"];
const MONDAY_SKILLS = ["basics", "advanced", "moving", "stacks", "defense", "other", "any"];
const DUPLICATE_NAME = "This name is already registered. Please use your full name to avoid repeat registration with other people.";
const NO_REGISTRATION = "Active record not found (name/regId mismatch or already cancelled)";

function mondayRoster_(weekKey, sh = signupSpreadsheet_().getSheetByName("Monday")){
  if (!sh || !sh.getLastRow()) return [];
  const header = sh.getRange(1, 1, 1, MONDAY_HEADERS.length).getValues()[0];
  if (MONDAY_HEADERS.some((key, i) => header[i] !== key)) throw new Error("Unexpected Monday columns.");
  const roster = [];
  getSheetDataRows_(sh).forEach((row, i) => {
    if (row[7] === "Active" && weekKeyText_(row[0]) === weekKey) {
      roster.push({ rowNumber:i + 2, name:String(row[2]), level:row[3], skills:String(row[4]), regId:row[6] });
    }
  });
  return roster;
}

// Match confirmed aliases for attendance only. Keep the signup name and
// registration ID intact, and never match a first name inside another full name.
function attendanceKey_(name) {
  const key = normalizePlayerName_(name).replace(/\s/g, "");
  if (key === "maojin") return "maojingong";
  if (key === "shuqi") return "shuqili";
  if (key === "da" || key === "dali-tired" || key === "dali-slow") return "dali";
  if (key === "ying") return "yingluo";
  return key;
}

// Count each normalized player once per active Friday for both Ranking and Monday leads.
function fridayAttendance_(archive, before) {
  const totals = new Map();
  if (!archive) return totals;
  const name = archive.headers.indexOf("Name");
  const status = archive.headers.indexOf("Status");
  if (name < 0 || status < 0) throw new Error("Missing Archive Name or Status.");

  for (const week of archive.weeks) {
    if ((before && week >= before) || !/^\d{4}-\d{2}-\d{2}$/.test(week) || new Date(week).getUTCDay() !== 5) continue;
    const present = new Set();
    for (const row of archive.byWeek[week]) {
      if (String(row[status]).trim() !== "Active") continue;
      const display = String(row[name] || "").trim().replace(/\s+/g, " ");
      const key = attendanceKey_(display);
      if (!key || present.has(key)) continue;
      present.add(key);
      const player = totals.get(key) || {name:display, count:0};
      if (normalizePlayerName_(display).replace(/\s/g, "") === key) player.name = display;
      player.count++;
      totals.set(key, player);
    }
  }
  return totals;
}


function mondayLead_(players, weekKey) {
  const primary = players.find(p => p.key === "maojingong") || players.find(p => p.key === "maojin");
  if (primary) return primary;

  let counts;
  try {
    counts = fridayAttendance_(getArchiveInfo_(), weekKey);
  } catch (_) {
    // A missing or unreadable Friday archive must not interrupt Monday signup.
    counts = new Map();
  }
  const appearances = p => counts.get(attendanceKey_(p.key))?.count || 0;
  const qualified = players.filter(p => p.level >= 3 && appearances(p) >= 14);
  qualified.sort((a, b) => b.level - a.level || appearances(b) - appearances(a) || a.rowNumber - b.rowNumber);
  if (qualified.length) return qualified[0];

  for (const fullName of ["shuqili", "dali", "yingluo"]) {
    const match = players.find(p => p.key === fullName) || players.find(p => attendanceKey_(p.key) === fullName);
    if (match) return match;
  }
  return null;
}

function mondayTrainingGroups_(roster, weekKey) {
  const players = roster.map(p => ({name:p.name, key:normalizePlayerName_(p.name).replace(/\s/g, ""), level:Number(p.level), rowNumber:p.rowNumber}));
  const lead = mondayLead_(players, weekKey);
  const groups = {A:[], B:[], lead:lead ? lead.name : ""};
  const allA = players.every(p => p.level >= 3);
  const allB = players.every(p => p.level <= 2);
  if (allA) {
    // Run the A drills on both halves. Keep the lead on side A.
    if (lead) groups.A.push(lead.name);
    for (const p of players) {
      if (p !== lead) (groups.A.length <= groups.B.length ? groups.A : groups.B).push(p.name);
    }
  } else {
    for (const p of players) {
      const side = !allB && (p.level >= 3 || p === lead) ? groups.A : groups.B;
      side.push(p.name);
    }
  }
  return groups;
}

function changeMonday_(action, data, window){
  const {level, skills, comment = ""} = data;
  const name = typeof data.name === "string" ? data.name.trim() : "";
  if (!name || name.length > 80) return {ok:false, error:"Invalid signup request."};
  if (action === "register" && (
      typeof level !== "string" || !/^[1-5]$/.test(level) ||
      !Array.isArray(skills) || skills.length < 1 || skills.length > 3 ||
      new Set(skills).size !== skills.length || skills.some(id => !MONDAY_SKILLS.includes(id)) ||
      (skills.includes("any") && skills.length !== 1) ||
      typeof comment !== "string" || comment.length > 300 ||
      (skills.includes("other") && !comment.trim()))) {
    return {ok:false, error:"Invalid signup request."};
  }
  const ss = signupSpreadsheet_();
  let sh = ss.getSheetByName("Monday");
  const roster = mondayRoster_(window.weekKey, sh || null);
  const player = roster.find(p => normalizePlayerName_(p.name) === normalizePlayerName_(name));
  if (action === "cancel") {
    if (!player || !data.regId || data.regId !== player.regId) return {ok:false, error:NO_REGISTRATION};
    if (!inRegistrationWindow_(window)) return {ok:false, error:"Registration is closed."};
    sh.getRange(player.rowNumber, 8).setValue("Cancelled");
    return {ok:true, cancelled:true};
  }
  if (player) return {ok:false, error:DUPLICATE_NAME};
  if (roster.length >= window.max) return {ok:false, error:"Registration is full."};
  if (!sh) sh = ss.insertSheet("Monday");
  if (!sh.getLastRow()) ensureHeaderRow_(sh, MONDAY_HEADERS);
  const regId = generateRegId_("MON");
  const note = skills.includes("other") ? comment.trim() : "";
  const now = new Date();
  if (!inRegistrationWindow_(window, now)) return {ok:false, error:"Registration is closed."};
  sh.appendRow([window.weekKey, now, name.replace(/^=/, "'="), Number(level),
    skills.join(", "), note.replace(/^=/, "'="), regId, "Active"]);
  return {ok:true, regId};
}

// ================= API =================
function doGet(e){
  try {
    const params = e?.parameter || {};
    const event = params.event === undefined ? "friday" : params.event;
    const action = String(params.action || "status");
    if (event === "monday") {
      if (action === "monday_status" || action === "status") return json_(getRegistrationStatus(event));
      if (action === "monday_players" || action === "players") {
        const {weekKey} = registrationWindow_(event);
        const players = mondayRoster_(weekKey).map(p => ({name:p.name}));
        return json_({ok:true, event, weekKey, count:players.length, players});
      }
      return json_({ok:false, error:"Invalid signup request."});
    }
    if (event !== "friday") return json_({ok:false, error:"Invalid event."});
    if (action === "players") return players_();
    if (action === "teams") return getTeamsWithAuto_();
    if (action === "analytics") return analytics_();
    if (action === "status") return json_(getRegistrationStatus());
    return json_({ok:false, error:"Invalid signup request."});
  } catch (err) {
    if (err.message === TOO_FEW_PLAYERS) return json_({ok:false, error:err.message});
    Logger.log(String(err));
    return json_({ok:false, error:"The registration service is temporarily unavailable. Please try again later."});
  }
}

// ================= REGID =================
function generateRegId_(prefix = "FRI") {
  const now = new Date();

  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");

  const datePart = String(yyyy) + mm + dd;

  const rand = Math.random()
    .toString(36)
    .replace(/[^a-z0-9]/g, "")
    .substring(0, 8)
    .toUpperCase();

  return prefix + "-" + datePart + "-" + rand;
}


// ================= POST =================
function doPost(e){
  const lock = LockService.getScriptLock();
  try {
    const data = parsePostData(e);
    const event = data.event === undefined ? "friday" : data.event;
    if (event !== "friday" && event !== "monday") return json_({ok:false, error:"Invalid event."});
    const action = event === "monday" ? String(data.action).replace(/^monday_/, "") : data.action;
    if (action !== "cancel" && action !== "register") return json_({ok:false, error:"Invalid signup request."});
    lock.waitLock(10000);
    const window = registrationWindow_(event);
    if (!inRegistrationWindow_(window)) return json_({ok:false, error:"Registration is closed."});
    const result = event === "monday" ? changeMonday_(action, data, window) : changeFriday_(action, data, window);
    if (result.ok) SpreadsheetApp.flush();
    return json_(result);
  } catch (err) {
    Logger.log(String(err));
    return json_({ok:false, uncertain:true, error:"The request may have been saved, but its confirmation could not be retrieved. Check the registered players list before submitting again."});
  } finally {
    lock.releaseLock();
  }
}

function changeFriday_(action, data, window){
  const name = typeof data.name === "string" ? data.name.trim() : "";
  if (!name) return {ok:false, error:"missing required fields"};
  const sh = getMainSheetSafe_();
  const rows = getMainInputRowsSafe_(sh);
  const active = activeRows(rows).filter(r => fridayRowForWeek_(r, window.weekKey));
  if (action === "cancel") {
    const regId = String(data.regId || "").trim();
    if (!regId) return {ok:false, error:"name and regId required"};
    const player = active.find(r => String(r[COL.name]).trim() === name && r[COL.regId] === regId);
    if (!player) return {ok:false, error:NO_REGISTRATION};
    if (!inRegistrationWindow_(window)) return {ok:false, error:"Registration is closed."};
    sh.getRange(rows.indexOf(player) + 2, COL.status + 1).setValue("Cancelled");
    return {ok:true, cancelled:true};
  }

  const gender = String(data.gender || "").trim();
  const pd = String(data.practice || "").trim();
  const pref = String(data.preference || "").trim();
  if (!gender || !pref || !pd) return {ok:false, error:"missing required fields"};
  if (gender !== "Male" && gender !== "Female") return {ok:false, error:"Invalid signup request."};
  if (pref !== "Handler" && pref !== "Cutter") return {ok:false, error:"Preference must be Handler or Cutter."};
  let throwing, catchV, fitness, experience;
  try {
    throwing = teamRating_(data.throwing, "Throwing");
    catchV = teamRating_(data.catch, "Catch");
    fitness = teamRating_(data.fitness, "Fitness");
    experience = teamRating_(data.experience, "Experience");
    practiceScore_(pd);
  } catch (err) {
    return {ok:false, error:"Invalid signup request."};
  }
  if (active.length >= window.max) return {ok:false, error:"Registration is full."};
  if (findActiveRowByNameSafe_(active, name)) return {ok:false, error:DUPLICATE_NAME};

  const regId = generateRegId_();
  const now = new Date();
  if (!inRegistrationWindow_(window, now)) return {ok:false, error:"Registration is closed."};
  const row = rows.length + 2;
  ensureMainSheetSchema_(sh);
  sh.getRange(row, 1, 1, MAIN_TOTAL_COLS).setValues([[
    now, name.replace(/^=/, "'="), gender, throwing, catchV, fitness, experience, pd, pref, regId, "Active", fridayScoreFormula_(row)
  ]]);
  const ratingReview = reviewRegistrationRatings_({
    name, gender, throwing, catch:catchV, fitness, experience
  }, regId);
  return {ok:true, updated:false, regId, ratingReview};
}

// ================= PLAYERS =================
function players(){
  const rows = fridayRoster_();

  const players = rows.map(r => ({
    name: r[COL.name],
    gender: r[COL.gender],
    preference: r[COL.pref]
  }));

  const stats = {
    male: players.filter(p => p.gender === "Male").length,
    female: players.filter(p => p.gender === "Female").length,
    handler: players.filter(p => p.preference === "Handler").length,
    cutter: players.filter(p => p.preference === "Cutter").length
  };

  return json_({
    ok:true,
    event:"friday", weekKey:getWeekKey_(),
    count: players.length,
    stats,
    players
  });
}

function buildPublicTeams_(teams){
  return (teams || []).map(t => ({
    name: String(t?.name || "").trim(),
    players: (t?.players || []).map(p => ({
      name: String(p?.name || "").trim()
    }))
  }));
}

function buildPublicTeamsText_(teams){
  if (!teams || !teams.length) return "No players.";
  return teams.map(t => {
    const lines = [t.name].concat((t.players || []).map(p => "- " + p.name));
    return lines.join("\n");
  }).join("\n\n");
}

function makePublicTeamsPayload(full){
  const publicTeams = buildPublicTeams(full?.teams || []);
  return {
    nTeams: Number(full?.nTeams) || publicTeams.length,
    nPlayers: Number(full?.nPlayers) ||
      publicTeams.reduce((sum, t) => sum + (t.players || []).length, 0),
    teams: publicTeams,
    teamsText: buildPublicTeamsText_(publicTeams)
  };
}

// ================= TEAM AUTO =================
function getTeamsWithAuto(){
  if (!isAfterCutoff()) {
    return json({ ok:false, error:"Not generated yet" });
  }
  ensureTeamsGenerated();
  return getTeams_();
}

// ================= ENSURE GENERATED =================
function ensureTeamsGenerated_(){
  if (!isAfterCutoff_()) throw new Error("Not generated yet");
  const key = getWeekKey_();
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const ss = signupSpreadsheet_();
    let sh = ss.getSheetByName("Teams");
    if (!sh) {
      sh = ss.insertSheet("Teams");
      sh.appendRow(["WeekKey", "GeneratedAt", "TeamsJSON", "TeamsText"]);
    }

    let cacheRow = 0;
    let cached = null;
    const lastRow = sh.getLastRow();
    if (lastRow > 1) {
      const values = sh.getRange(2, 1, lastRow - 1, 3).getValues();
      for (let i = values.length - 1; i >= 0; i--) {
        if (weekKeyText_(values[i][0]) !== key) continue;
        cacheRow = i + 2;
        try { cached = JSON.parse(String(values[i][2] || "{}")); } catch (_) {}
        break;
      }
    }

    // Clearing the main sheet during archival must not erase published teams.
    if (PropertiesService.getScriptProperties().getProperty("lastArchivedWeek") === key) {
      if (cached && cached.nPlayers >= MIN_PLAYERS && Array.isArray(cached.teams)) return;
      throw new Error("This event has been archived and has no valid teams cache.");
    }

    const rows = fridayRoster_();
    if (rows.length < MIN_PLAYERS) throw new Error(TOO_FEW_PLAYERS);
    const rosterKey = JSON.stringify(rows.map(r => [
      r[COL.regId], r[COL.name], r[COL.gender], r[COL.throwing],
      r[COL.catch], r[COL.fitness], r[COL.experience], r[COL.pd], r[COL.pref]
    ]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
    if (cached && Array.isArray(cached.teams) && cached.nPlayers === rows.length &&
        cached.generatorVersion === 2 && cached.rosterKey === rosterKey) return;

    const result = generateTeams_(rows);
    result.generatorVersion = 2;
    result.rosterKey = rosterKey;
    const values = [[key, new Date(), JSON.stringify(result), result.teamsText]];
    if (cacheRow) sh.getRange(cacheRow, 1, 1, 4).setValues(values);
    else sh.appendRow(values[0]);
    clearTeamsReadableArea_();
  } finally {
    lock.releaseLock();
  }
}

// ================= READ TEAMS =================
function getTeams_(){

  const key = getWeekKey_();
  const ss = signupSpreadsheet_();
  const sh = ss.getSheetByName("Teams");

  if (!sh || sh.getLastRow() < 2) {
    return json_({ ok:false, error:"Not generated yet" });
  }

  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues(); // only A:C needed

  for (let i = vals.length - 1; i >= 0; i--) {
    const existingKey = weekKeyText_(vals[i][0]);

    if (existingKey === key) {
      try {
        const full = JSON.parse(String(vals[i][2] || "{}"));

        return json_({
          ok:true,
          ...makePublicTeamsPayload_(full)
        });
      } catch (err) {
        return json_({ ok:false, error:"Teams cache is corrupted" });
      }
    }

  }

  return json_({ ok:false, error:"Not generated yet" });
}

// Ratings and practice-duration mapping shared by signup and team generation.
function teamRating_(value, field){
  const number = Number(value);
  if ((typeof value !== "number" && typeof value !== "string") ||
      !Number.isFinite(number) || number < 1 || number > 5) {
    throw new Error(field + " must be a number from 1 to 5.");
  }
  return number;
}

function practiceScore_(value){
  const label = String(value || "").trim().replace(/[–—]/g, "-");
  if (!Object.prototype.hasOwnProperty.call(PRACTICE_SCORES, label)) {
    throw new Error("Invalid practice duration: " + label);
  }
  return PRACTICE_SCORES[label];
}

// Team assignment and archives use the latest organizer-edited inputs, never L.
function fridayRatings_(r){
  const name = r[COL.name];
  const throwing = teamRating_(r[COL.throwing], name + " throwing");
  const catchV = teamRating_(r[COL.catch], name + " catch");
  const fitness = teamRating_(r[COL.fitness], name + " fitness");
  const experience = teamRating_(r[COL.experience], name + " experience");
  const score = Math.round(
    300 * throwing + 250 * catchV + 200 * fitness +
    150 * experience + 100 * practiceScore_(r[COL.pd])
  ) / 1000;
  return {throwing, catch:catchV, fitness, experience, score};
}

// ================= TEAM GENERATOR =================
function generateTeams_(inputRows){
  const rows = inputRows ? activeRows(inputRows) : fridayRoster_();
  if (rows.length === 0) {
    return { nTeams:0, nPlayers:0, teams:[], teamsText:"No players." };
  }
  if (rows.length < MIN_PLAYERS) throw new Error(TOO_FEW_PLAYERS);
  if (rows.length > MAX_PLAYERS) throw new Error("Too many active players.");

  const seen = new Set();
  const players = rows.map((r, idx) => {
    const name = String(r[COL.name] || "").trim();
    const gender = String(r[COL.gender] || "").trim();
    const preference = String(r[COL.pref] || "").trim();
    const uid = String(r[COL.regId] || "").trim() || "row_" + idx;
    if (!name || !gender) throw new Error("Player name and gender are required.");
    if (preference !== "Handler" && preference !== "Cutter") {
      throw new Error(name + ": preference must be Handler or Cutter.");
    }
    if (seen.has(uid)) throw new Error("Duplicate player ID: " + uid);
    seen.add(uid);

    const {throwing, catch:catchV, fitness, experience, score} = fridayRatings_(r);

    return {
      uid, name, gender, preference, throwing, catch:catchV, fitness, experience, score,
      athlete:fitness >= 4,
      lowFitness:fitness <= 2,
      reliableHandler:preference === "Handler" && throwing >= 4,
      // Retained for the existing admin table; these are not optimization terms.
      offenseValue:0.45 * throwing + 0.30 * catchV + 0.15 * experience + 0.10 * fitness,
      defenseValue:0.55 * fitness + 0.25 * experience + 0.20 * catchV
    };
  });

  const nPlayers = players.length;
  const nTeams = nPlayers >= TEAMS_MIN_FOR_FOUR ? 4 : 2;
  const capacities = Array.from({ length:nTeams }, (_, i) =>
    Math.floor(nPlayers / nTeams) + (i < nPlayers % nTeams ? 1 : 0));
  const totalFemale = players.filter(p => p.gender === "Female").length;
  const femaleLow = Math.floor(totalFemale / nTeams);
  const femaleHigh = Math.ceil(totalFemale / nTeams);
  const totalHandlers = players.filter(p => p.preference === "Handler").length;
  const totalReliable = players.filter(p => p.reliableHandler).length;

  function shuffle(items){
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function sum(team, attr){
    return team.reduce((total, p) => total + p[attr], 0);
  }

  function avg(team, attr){
    return team.length ? sum(team, attr) / team.length : 0;
  }

  function topTwo(team, attr){
    return team.map(p => p[attr]).sort((a, b) => b - a)
      .slice(0, 2).reduce((total, value) => total + value, 0);
  }

  function normalizedGapSquared(values, scale){
    if (values.length < 2) return 0;
    return ((Math.max(...values) - Math.min(...values)) / scale) ** 2;
  }

  // Coverage has priority over all numerical balance weights.
  function compare(a, b){
    if (!b) return -1;
    for (let i = 0; i < a.length; i++) {
      if (Math.abs(a[i] - b[i]) > 1e-9) return a[i] < b[i] ? -1 : 1;
    }
    return 0;
  }

  function evaluate(teams){
    const females = teams.map(t => t.filter(p => p.gender === "Female").length);
    if (teams.some((t, i) => t.length !== capacities[i]) ||
        females.some(count => count < femaleLow || count > femaleHigh)) return null;

    const handlers = teams.map(t => t.filter(p => p.preference === "Handler"));
    const missingReliable = Math.min(totalReliable, nTeams) -
      teams.filter(t => t.some(p => p.reliableHandler)).length;
    const missingHandlers = Math.min(totalHandlers, nTeams) -
      handlers.filter(t => t.length > 0).length;
    const balance =
      4 * normalizedGapSquared(teams.map(t => avg(t, "score")), 4) +
      2 * normalizedGapSquared(teams.map(t => avg(t, "fitness")), 4) +
      2 * normalizedGapSquared(handlers.filter(t => t.length).map(t => avg(t, "throwing")), 4) +
      normalizedGapSquared(handlers.map(t => t.length), Math.max(1, Math.ceil(totalHandlers / nTeams))) +
      2 * normalizedGapSquared(teams.map(t => topTwo(t, "score")), 8);
    return [missingReliable, missingHandlers, balance];
  }

  function draft(){
    const teams = Array.from({ length:nTeams }, () => []);
    const femaleTargets = capacities.map(() => femaleLow);
    const extraFemale = totalFemale % nTeams;
    shuffle(capacities.map((_, i) => i).filter(i => capacities[i] > femaleLow))
      .slice(0, extraFemale).forEach(i => femaleTargets[i]++);
    const order = players.map(p => ({ p, rank:p.score + (Math.random() - 0.5) * 0.6 }))
      .sort((a, b) => Number(b.p.reliableHandler) - Number(a.p.reliableHandler) ||
        Number(b.p.preference === "Handler") - Number(a.p.preference === "Handler") ||
        b.rank - a.rank);

    for (const { p } of order) {
      let target = -1;
      let best = null;
      for (const i of shuffle(capacities.map((_, k) => k))) {
        const team = teams[i];
        const female = team.filter(x => x.gender === "Female").length;
        const occupied = p.gender === "Female" ? female : team.length - female;
        const quota = p.gender === "Female" ? femaleTargets[i] : capacities[i] - femaleTargets[i];
        if (team.length >= capacities[i] || occupied >= quota) continue;
        const priority = [
          p.reliableHandler && team.some(x => x.reliableHandler) ? 1 : 0,
          p.preference === "Handler" && team.some(x => x.preference === "Handler") ? 1 : 0,
          team.length / capacities[i],
          sum(team, "score")
        ];
        if (compare(priority, best) < 0) {
          target = i;
          best = priority;
        }
      }
      if (target < 0) throw new Error("Could not fill team capacities.");
      teams[target].push(p);
    }
    return teams;
  }

  function swap(teams, i, ai, j, bj){
    [teams[i][ai], teams[j][bj]] = [teams[j][bj], teams[i][ai]];
  }

  let bestTeams = null;
  let bestEvaluation = null;
  // ponytail: bounded local search; increase restarts if real rosters expose local minima.
  for (let restart = 0; restart < TEAM_DRAFT_RESTARTS; restart++) {
    const teams = draft();
    let current = evaluate(teams);
    for (let pass = 0; pass < 32; pass++) {
      let bestMove = null;
      let next = current;
      for (let i = 0; i < nTeams; i++) {
        for (let j = i + 1; j < nTeams; j++) {
          for (let ai = 0; ai < teams[i].length; ai++) {
            for (let bj = 0; bj < teams[j].length; bj++) {
              swap(teams, i, ai, j, bj);
              const candidate = evaluate(teams);
              swap(teams, i, ai, j, bj);
              if (candidate && compare(candidate, next) < 0) {
                bestMove = [i, ai, j, bj];
                next = candidate;
              }
            }
          }
        }
      }
      if (!bestMove) break;
      swap(teams, ...bestMove);
      current = next;
    }
    if (compare(current, bestEvaluation) < 0) {
      bestEvaluation = current;
      bestTeams = teams.map(t => [...t]);
    }
  }

  const assignedIds = bestTeams.flat().map(p => p.uid);
  if (assignedIds.length !== nPlayers || new Set(assignedIds).size !== nPlayers || !evaluate(bestTeams)) {
    throw new Error("Team assignment validation failed.");
  }
  const warnings = [];
  if (bestEvaluation[0]) warnings.push("Reliable-handler coverage target was not reached.");
  if (bestEvaluation[1]) warnings.push("Handler coverage target was not reached.");

  const resultTeams = bestTeams.map((team, i) => {
    const handlers = team.filter(p => p.preference === "Handler");
    const cutters = team.filter(p => p.preference === "Cutter");
    return {
      name:"Team " + (i + 1),
      avgScore:avg(team, "score").toFixed(2),
      avgFitness:avg(team, "fitness").toFixed(2),
      femaleCount:team.filter(p => p.gender === "Female").length,
      handlerCount:handlers.length,
      athleteCount:team.filter(p => p.athlete).length,
      lowFitnessCount:team.filter(p => p.lowFitness).length,
      cutterAvgFitness:avg(cutters, "fitness").toFixed(2),
      top2Score:topTwo(team, "score"),
      top2Fitness:topTwo(team, "fitness"),
      reliableHandlerCount:team.filter(p => p.reliableHandler).length,
      handlerAvgThrowing:avg(handlers, "throwing").toFixed(2),
      avgOffense:avg(team, "offenseValue").toFixed(2),
      avgDefense:avg(team, "defenseValue").toFixed(2),
      players:team
    };
  });

  const adminTeamsText = resultTeams.map(t =>
    t.name + " (AvgScore: " + t.avgScore + ", AvgFitness: " + t.avgFitness +
    ", Female: " + t.femaleCount + ", Handlers: " + t.handlerCount +
    ", RH: " + t.reliableHandlerCount + ")\n" +
    t.players.map(p => "- " + p.name).join("\n")
  ).join("\n\n") + (warnings.length ? "\n\n" + warnings.join("\n") : "");
  return {
    nTeams, nPlayers, teams:resultTeams,
    teamsText:buildPublicTeamsText_(buildPublicTeams_(resultTeams)),
    adminTeamsText,
    diagnostics:{ missingReliable:bestEvaluation[0], missingHandlers:bestEvaluation[1], balance:bestEvaluation[2], warnings }
  };
}

// ================= ARCHIVE =================
function archiveAndResetWeek(force = false){

  const ss = signupSpreadsheet_();
  const main = sheet_();

  if (!main) {
    Logger.log("Main sheet not found");
    return;
  }

  // Archives refer to the most recent Friday, including a delayed weekend reset.
  const now = new Date();
  const archiveCutoff = registrationWindow_("friday", now).cutoff;
  if (new Date(now.getTime() + 3 * 3600000).getUTCDay() !== 5) {
    archiveCutoff.setUTCDate(archiveCutoff.getUTCDate() - 7);
  }
  const weekKey = archiveCutoff.toISOString().slice(0, 10);
  const props = PropertiesService.getScriptProperties();
  const lastArchived = props.getProperty("lastArchivedWeek");

  if (!force) {
    if (new Date().getTime() < archiveCutoff.getTime()) {
      Logger.log("Not after cutoff");
      return;
    }
    if (lastArchived === weekKey) {
      Logger.log("Already archived this week");
      return;
    }
  }

  const lastDataRow = getMainLastDataRow_(main);
  if (lastDataRow < 2) {
    Logger.log("No data in main sheet");
    return;
  }

  const data = main.getRange(2, 1, lastDataRow - 1, MAIN_INPUT_COLS).getValues();
  // A delayed trigger must never archive or clear a different Friday.
  const selected = data.filter(r => fridayRowForWeek_(r, weekKey));
  const activeOnly = activeRows(selected);

  if (activeOnly.length === 0) {
    Logger.log("No active rows found");
    return;
  }

  // Validate every score before replacing a previous archive or clearing input rows.
  const rowsToWrite = activeOnly.map(r => [weekKey, ...r.map(value =>
    typeof value === "string" ? value.replace(/^=/, "'=") : value), fridayRatings_(r).score]);

  let archive = ss.getSheetByName("Archive");
  if (!archive) {
    archive = ss.insertSheet("Archive");
    archive.appendRow(["WeekKey", ...FRIDAY_HEADERS]);
  }
  const last = archive.getLastRow();
  const priorWeeks = force && last > 1 ? archive.getRange(2, 1, last - 1, 1).getValues().map(r => wkText_(r[0])) : [];
  archive.getRange(last + 1, 1, rowsToWrite.length, MAIN_TOTAL_COLS + 1).setValues(rowsToWrite);
  SpreadsheetApp.flush();
  for (let i = priorWeeks.length - 1; i >= 0; i--) {
    if (priorWeeks[i] === weekKey) archive.deleteRow(i + 2);
  }

  // Clear only A:K. Each new signup replaces its own L formula.
  if (selected.length === data.length) {
    main.getRange(2, 1, lastDataRow - 1, MAIN_INPUT_COLS).clearContent();
  } else {
    data.forEach((row, i) => {
      if (fridayRowForWeek_(row, weekKey)) main.getRange(i + 2, 1, 1, MAIN_INPUT_COLS).clearContent();
    });
  }

  props.setProperty("lastArchivedWeek", weekKey);

  Logger.log("Archived week: " + weekKey);
}

// ================= HISTORICAL RATING REVIEW =================
const RATING_FIELDS = ["throwing", "catch", "fitness", "experience"];
const RATING_REVIEW_HEADERS = [
  "WeekKey", "RegID", "Name",
  "SelfThrowing", "SelfCatch", "SelfFitness", "SelfExperience",
  "ReferenceThrowing", "ReferenceCatch", "ReferenceFitness", "ReferenceExperience",
  "DeltaThrowing", "DeltaCatch", "DeltaFitness", "DeltaExperience",
  "LatestThrowing", "LatestCatch", "LatestFitness", "LatestExperience",
  "LatestHistoryWeek", "HistoryWeeks", "Reason", "ReviewStatus", "Note"
];

function normalizePlayerName_(name){
  return String(name || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function getPlayerRatingHistory_(name, archiveInfo, excludedRegIds){
  const history = { records:[], ambiguous:false };
  if (!archiveInfo || !archiveInfo.data.length) return history;
  const headers = archiveInfo.headers;
  const idxName = findHeaderIndex_(headers, ["Name"]);
  const idxStatus = findHeaderIndex_(headers, ["Status"]);
  const idxRegId = findHeaderIndex_(headers, ["RegID"]);
  const idxGender = findHeaderIndex_(headers, ["Gender"]);
  const ratingColumns = ["Throwing", "Catch", "Fitness", "Experience"].map(h => findHeaderIndex_(headers, [h]));
  if ([archiveInfo.idxWeek, idxName, idxStatus, idxRegId, ...ratingColumns].some(i => i < 0)) {
    throw new Error("Archive is missing rating review columns.");
  }
  const oldest = new Date();
  oldest.setDate(oldest.getDate() - 90);
  const oldestWeek = wkText_(oldest);
  const currentWeek = getWeekKey_();
  const nameKey = normalizePlayerName_(name);
  const byWeek = new Map();
  for (const row of archiveInfo.data) {
    if (normalizePlayerName_(row[idxName]) !== nameKey || String(row[idxStatus]).trim() !== "Active") continue;
    const week = wkText_(row[archiveInfo.idxWeek]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || week < oldestWeek || week >= currentWeek) continue;
    const regId = String(row[idxRegId] || "").trim();
    if (!regId || excludedRegIds.has(regId)) continue;
    const rawValues = ratingColumns.map(i => row[i]);
    if (rawValues.some(v => typeof v !== "number" && typeof v !== "string")) continue;
    const values = rawValues.map(Number);
    if (values.some(v => !Number.isFinite(v) || v < 1 || v > 5)) continue;
    const ratings = Object.fromEntries(RATING_FIELDS.map((key, i) => [key, values[i]]));
    const gender = idxGender < 0 ? "" : String(row[idxGender] || "").trim().toLowerCase();
    const previous = byWeek.get(week);
    if (previous && (previous.regId !== regId || previous.gender !== gender ||
        RATING_FIELDS.some(key => previous.ratings[key] !== ratings[key]))) {
      history.ambiguous = true;
    }
    byWeek.set(week, { week, regId, ratings, gender });
  }
  const records = Array.from(byWeek.values()).sort((a, b) => b.week.localeCompare(a.week));
  if (new Set(records.map(r => r.gender).filter(Boolean)).size > 1) history.ambiguous = true;
  history.records = records.slice(0, 6);
  return history;
}

function compareRatings_(submitted, history){
  const records = history.records;
  const result = { status:"insufficient_history", sampleWeeks:records.length, reference:null, deltas:null, latest:records[0] || null, reason:"" };
  const gender = String(submitted.gender || "").trim().toLowerCase();
  if (history.ambiguous || records.some(r => r.gender && gender && r.gender !== gender)) {
    return { ...result, status:"pending", latest:null, reason:"Player identity needs review; matching names have conflicting records." };
  }
  if (!records.length) return result;
  result.reference = {};
  result.deltas = {};
  const changed = [];
  for (const key of RATING_FIELDS) {
    const values = records.map(r => r.ratings[key]).sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    const median = values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
    result.reference[key] = median;
    result.deltas[key] = Number((Number(submitted[key]) - median).toFixed(3));
    if (Math.abs(result.deltas[key]) >= 1.5) changed.push(key);
  }
  if (records.length >= 3) {
    result.status = changed.length ? "pending" : "not_needed";
    result.reason = changed.length ? "Difference of at least 1.5 points: " + changed.join(", ") : "";
  }
  return result;
}

function reviewRegistrationRatings_(submitted, regId){
  try {
    const ss = signupSpreadsheet_();
    let review = ss.getSheetByName("RatingReview");
    const excludedRegIds = new Set();
    if (review && review.getLastRow() > 0) {
      const rows = review.getRange(1, 1, review.getLastRow(), RATING_REVIEW_HEADERS.length).getValues();
      if (!RATING_REVIEW_HEADERS.every((h, i) => rows[0][i] === h)) throw new Error("RatingReview headers do not match.");
      const idxId = RATING_REVIEW_HEADERS.indexOf("RegID");
      const idxStatus = RATING_REVIEW_HEADERS.indexOf("ReviewStatus");
      rows.slice(1).forEach(row => {
        if (String(row[idxStatus] || "").trim().toLowerCase() !== "reviewed") {
          excludedRegIds.add(String(row[idxId] || "").trim());
        }
      });
    }
    const history = getPlayerRatingHistory_(submitted.name, getArchiveInfo_(), excludedRegIds);
    const comparison = compareRatings_(submitted, history);
    if (comparison.status === "pending") {
      if (!review) review = ss.insertSheet("RatingReview");
      ensureHeaderRow_(review, RATING_REVIEW_HEADERS);
      review.appendRow([
        getWeekKey_(), regId, String(submitted.name).replace(/^=/, "'="),
        ...RATING_FIELDS.map(key => Number(submitted[key])),
        ...RATING_FIELDS.map(key => comparison.reference ? comparison.reference[key] : ""),
        ...RATING_FIELDS.map(key => comparison.deltas ? comparison.deltas[key] : ""),
        ...RATING_FIELDS.map(key => comparison.latest ? comparison.latest.ratings[key] : ""),
        comparison.latest ? comparison.latest.week : "", comparison.sampleWeeks,
        comparison.reason, "Pending", ""
      ]);
    }
    // Do not publish historical ratings, other registrations, or organizer notes.
    return { status:comparison.status };
  } catch (err) {
    Logger.log("Rating review unavailable for " + regId + ": " + String(err && err.message || err));
    return { status:"unavailable" };
  }
}

// ================= ARCHIVE HELPERS =================
function wkText_(wk) {
  if (wk instanceof Date) {
    return Utilities.formatDate(wk, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  const s = String(wk || "").trim();
  if (!s) return "";
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return s;
}

function findHeaderIndex_(headers, candidates){
  for (const c of candidates) {
    const idx = headers.indexOf(c);
    if (idx >= 0) return idx;
  }
  return -1;
}

function getArchiveInfo_(){
  const ss = signupSpreadsheet_();
  const archive = ss.getSheetByName("Archive");
  if (!archive || archive.getLastRow() < 2) return null;

  const lastCol = archive.getLastColumn();
  const headers = archive.getRange(1, 1, 1, lastCol).getValues()[0];
  const data = archive.getRange(2, 1, archive.getLastRow() - 1, lastCol).getValues();

  const idxWeek = findHeaderIndex_(headers, ["WeekKey", "ArchieveTime", "AchieveTime", "ArchiveTime"]);
  if (idxWeek < 0) return null;

  const byWeek = {};
  data.forEach(r => {
    const key = wkText_(r[idxWeek]);
    if (!key) return;
    if (!byWeek[key]) byWeek[key] = [];
    byWeek[key].push(r);
  });

  const weeks = Object.keys(byWeek).sort();

  return {
    archive,
    headers,
    data,
    idxWeek,
    byWeek,
    weeks
  };
}

function avg_(a){
  return a.reduce((x, y) => x + y, 0) / a.length;
}

function std(a){
  if (!a.length) return 0;
  const m = avg_(a);
  return Math.sqrt(avg_(a.map(x => (x - m) ** 2)));
}

function percentileSorted_(a, p){
  return a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * p)))];
}

function computeArchiveStats_(rows, idxGender, idxScore){
  const scores = [];
  const male = [];
  const female = [];

  rows.forEach(r => {
    const s = Number(r[idxScore]);
    if (isNaN(s)) return;

    scores.push(s);

    const g = String(r[idxGender] || "").trim();
    if (g === "Male") male.push(s);
    if (g === "Female") female.push(s);

  });

  if (!scores.length) return null;

  scores.sort((a, b) => a - b);

  const levels = { Beginner:0, Intermediate:0, Advanced:0, Elite:0 };
  scores.forEach(s => {
    if (s < 1.91) levels.Beginner++;
    else if (s < 2.91) levels.Intermediate++;
    else if (s < 3.81) levels.Advanced++;
    else levels.Elite++;
  });

  const bins = { "1.0-1.9":0, "2.0-2.9":0, "3.0-3.9":0, "4.0-5.0":0 };
  scores.forEach(s => {
    if (s < 2) bins["1.0-1.9"]++;
    else if (s < 3) bins["2.0-2.9"]++;
    else if (s < 4) bins["3.0-3.9"]++;
    else bins["4.0-5.0"]++;
  });

  const A = avg_(scores);
  const S = std(scores);

  return {
    scores,
    male,
    female,
    levels,
    bins,
    n: scores.length,
    avg: Number(A.toFixed(2)),
    std: Number(S.toFixed(2)),
    balance: Number((S / A).toFixed(2)),
    min: Number(scores[0].toFixed(2)),
    p25: Number(percentileSorted_(scores, 0.25).toFixed(2)),
    median: Number(percentileSorted_(scores, 0.50).toFixed(2)),
    p75: Number(percentileSorted_(scores, 0.75).toFixed(2)),
    max: Number(scores[scores.length - 1].toFixed(2)),
    eliteFrac: Number((levels.Elite / scores.length).toFixed(4)),
    maleAvg: male.length ? Number(avg_(male).toFixed(2)) : null,
    femaleAvg: female.length ? Number(avg_(female).toFixed(2)) : null
  };
}

// ================= SEASON SUMMARY =================
function rebuildSeasonSummary(){

  const archiveInfo = getArchiveInfo_();
  if (!archiveInfo || !archiveInfo.weeks.length) {
    Logger.log("No archive data found");
    return;
  }

  const { headers, byWeek, weeks } = archiveInfo;
  const idxGender = findHeaderIndex_(headers, ["Gender"]);
  if (idxGender < 0) {
    Logger.log("Gender header not found");
    return;
  }

  const ss = signupSpreadsheet_();
  let summary = ss.getSheetByName("Summary");

  if (!summary) {
    summary = ss.insertSheet("Summary");
  }

  summary.clear();
  summary.appendRow(["Week", "Male", "Female", "Total", "Female%"]);

  weeks.forEach(week => {
    const rows = byWeek[week];
    const males = rows.filter(r => String(r[idxGender] || "").trim() === "Male").length;
    const females = rows.filter(r => String(r[idxGender] || "").trim() === "Female").length;
    const total = males + females;
    const femalePercent = total ? (females / total) : 0;

    summary.appendRow([week, males, females, total, femalePercent]);

  });

  const lastSummaryRow = summary.getLastRow();
  if (lastSummaryRow > 1) {
    summary.getRange(2, 5, lastSummaryRow - 1, 1).setNumberFormat("0.0%");
  }

  Logger.log("Season summary rebuilt");
}

// ================= FEMALE TREND CHART =================
function buildGenderChart(){

  const ss = signupSpreadsheet_();
  const summary = ss.getSheetByName("Summary");

  if (!summary || summary.getLastRow() < 2) {
    Logger.log("No summary data for chart");
    return;
  }

  const charts = summary.getCharts();
  charts.forEach(c => summary.removeChart(c));

  const chart = summary.newChart()
    .setChartType(Charts.ChartType.LINE)
    .addRange(summary.getRange("A1:A" + summary.getLastRow()))
    .addRange(summary.getRange("E1:E" + summary.getLastRow()))
    .setPosition(1, 7, 0, 0)
    .setOption("title", "Female Participation Trend")
    .setOption("hAxis", { title:"Week" })
    .setOption("vAxis", {
      title:"Female %",
      viewWindow:{ min:0, max:1 },
      format:"0.0%"
    })
    .build();

  summary.insertChart(chart);

  Logger.log("Gender chart rebuilt");
}

// ================= ATTENDANCE RANKING =================
function attendanceRanking_(archive) {
  return [...fridayAttendance_(archive).values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function rankingRows_(archive) {
  return attendanceRanking_(archive).map(p => [p.name.replace(/^=/, "'="), p.count]);
}

function writeAttendanceRanking_(ranking, sorted) {
  const last = ranking.getLastRow();
  if (!last) ranking.appendRow(["Name", "Appearances"]);
  if (sorted.length) ranking.getRange(2, 1, sorted.length, 2).setValues(sorted);
  if (last > sorted.length + 1) {
    ranking.getRange(sorted.length + 2, 1, last - sorted.length - 1, 2).clearContent();
  }
}

function buildAttendanceRanking(){
  const archive = getArchiveInfo_();
  if (!archive) return;
  const sorted = rankingRows_(archive);
  const ss = signupSpreadsheet_();
  const ranking = ss.getSheetByName("Ranking") || ss.insertSheet("Ranking");
  if (ranking.getLastRow() && ranking.getRange(1, 1, 1, 2).getValues()[0].join("|") !== "Name|Appearances") {
    throw new Error("Unexpected Ranking headers.");
  }
  writeAttendanceRanking_(ranking, sorted);
}

// Editor only. Limit this repair to the reviewed export, including safe retries.
function repairFridayScoresAndRanking(){
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = signupSpreadsheet_();
    const main = getMainSheetSafe();
    const archive = getArchiveInfo_();
    const ranking = ss.getSheetByName("Ranking");
    const mainHeader = main.getRange(1, 1, 1, MAIN_TOTAL_COLS).getValues()[0];
    if (mainHeader[0] !== "Timestamp" || mainHeader[COL.score] !== "Score" || getMainLastDataRow_(main) !== 1) {
      throw new Error("Expected an empty Friday signup sheet.");
    }
    const l2 = main.getRange(2, COL.score + 1);
    const formula = l2.getFormula().replace(/\s/g, "").toUpperCase();
    const ready = formula === fridayScoreFormula_(2).replace(/\s/g, "").toUpperCase();
    if (!ready && !formula.startsWith("=ARRAYFORMULA(")) {
      throw new Error("Unexpected Friday L2.");
    }
    if (!archive || archive.data.length !== 407 || archive.weeks.length !== 30 || archive.idxWeek !== 0 ||
        archive.headers.slice(1).join("|") !== FRIDAY_HEADERS.join("|")) {
      throw new Error("Archive layout or row count has changed.");
    }
    if (!ranking || ranking.getLastColumn() !== 2 || ranking.getRange(1, 1, 1, 2).getValues()[0].join("|") !== "Name|Appearances") {
      throw new Error("Unexpected Ranking layout.");
    }
    const sorted = rankingRows_(archive);
    const last = ranking.getLastRow();
    if ((last !== 116 && last !== sorted.length + 1) ||
        ranking.getRange(2, 1, last - 1, 2).getFormulas().some(row => row.some(Boolean))) {
      throw new Error("Unexpected Ranking rows or formulas.");
    }

    const appearances = sorted.reduce((n, row) => n + row[1], 0);
    if (sorted.length !== 71 || appearances !== archive.data.length) {
      throw new Error("Unexpected attendance totals.");
    }
    // The reviewed errors were all first signups in the last eight archived weeks.
    const firstRows = new Set(archive.weeks.slice(-8).map(week => archive.byWeek[week][0]));
    const repairs = [];
    archive.data.forEach((row, i) => {
      const score = row[COL.score + 1];
      if (score === "#REF!" && firstRows.has(row)) {
        repairs.push([i + 2, fridayRatings_(row.slice(1)).score]);
      } else if (!(Number(score) >= 1 && Number(score) <= 5)) {
        throw new Error("Unexpected Archive score at row " + (i + 2));
      }
    });
    if (repairs.length > 7 || (!ready && repairs.length !== 7)) {
      throw new Error("Unexpected number of Archive errors.");
    }

    // All checks precede writes. Leave every other score and formula in place.
    if (!ready) l2.setFormula(fridayScoreFormula_(2));
    for (const [row, value] of repairs) archive.archive.getRange(row, COL.score + 2).setValue(value);
    writeAttendanceRanking_(ranking, sorted);
    SpreadsheetApp.flush();
    const result = {repaired:repairs.length, ranked:sorted.length, appearances};
    Logger.log(JSON.stringify(result));
    return result;
  } finally {
    lock.releaseLock();
  }
}


// ================= MASTER FUNCTION =================
function rebuildAllSeasonAnalytics(){
  rebuildSeasonSummary();
  buildGenderChart();
  buildAttendanceRanking();
}

function testTeams(){
  ensureTeamsGenerated_();
}

// ================= READABLE TEAM TABLE =================
function writeTeamReadableTable(){

  const ss = signupSpreadsheet_();
  const sh = ss.getSheetByName("Teams");

  if (!sh) {
    Logger.log("Teams sheet not found.");
    return;
  }

  Logger.log("Spreadsheet=" + ss.getName() + " | " + ss.getUrl());
  Logger.log("Teams lastRow=" + sh.getLastRow() + ", lastCol=" + sh.getLastColumn());

  const scanR = Math.min(60, sh.getMaxRows());
  const scanC = Math.min(12, sh.getMaxColumns());
  const disp = sh.getRange(1, 1, scanR, scanC).getDisplayValues();

  const hits = [];
  for (let r = 0; r < scanR; r++) {
    for (let c = 0; c < scanC; c++) {
      const v = (disp[r][c] || "").toString().trim();
      if (v !== "") {
        hits.push({ r:r + 1, c:c + 1, a1:sh.getRange(r + 1, c + 1).getA1Notation(), val:v.slice(0, 120) });
        if (hits.length >= 40) break;
      }
    }
    if (hits.length >= 40) break;
  }
  Logger.log("Non-empty cells (first 40): " + JSON.stringify(hits));

  const key = getWeekKey_();
  Logger.log("writeTeamReadableTable() weekKey=" + key);

  function toYMD_(v){
    try{
      const tz = Session.getScriptTimeZone();
      if (v instanceof Date && !isNaN(v.getTime())) {
        return Utilities.formatDate(v, tz, "yyyy-MM-dd");
      }
      const s = (v || "").toString().trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const d = new Date(s);
      if (!isNaN(d.getTime())) return Utilities.formatDate(d, tz, "yyyy-MM-dd");
      return null;
    } catch(e) {
      return null;
    }
  }

  let jsonData = null;
  let pickedRow = null;

  if (sh.getLastRow() >= 2) {
    const data = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();

    for (let i = data.length - 1; i >= 0; i--) {
      const existingKey = toYMD_(data[i][0]);
      if (existingKey && existingKey === key) {
        try {
          jsonData = JSON.parse((data[i][2] || "").toString());
          pickedRow = i + 2;
          Logger.log("Matched weekKey at row " + pickedRow);
          break;
        } catch(e) {
          Logger.log("JSON parse error (matched weekKey) row " + (i + 2) + ": " + e);
          jsonData = null;
        }
      }
    }

    if (!jsonData) {
      for (let i = data.length - 1; i >= 0; i--) {
        const cell = (data[i][2] || "").toString().trim();
        if (!cell) continue;
        try {
          const parsed = JSON.parse(cell);
          if (parsed && parsed.teams && parsed.teams.length) {
            jsonData = parsed;
            pickedRow = i + 2;
            Logger.log("Fallback to latest valid JSON row " + pickedRow + " (date=" + toYMD_(data[i][0]) + ")");
            break;
          }
        } catch(e) {}
      }
    }

  } else {
    Logger.log("Teams lastRow<2, so A2:C cache does not exist.");
  }

  if (!jsonData) {
    const c1 = (sh.getRange(1, 3).getDisplayValue() || "").toString().trim();
    if (c1) {
      try {
        const parsed = JSON.parse(c1);
        if (parsed && parsed.teams && parsed.teams.length) {
          jsonData = parsed;
          pickedRow = 1;
          Logger.log("Recovered JSON from C1.");
        }
      } catch(e) {
        Logger.log("C1 is not JSON.");
      }
    }
  }

  if (!jsonData) {
    const colC = sh.getRange(1, 3, scanR, 1).getDisplayValues().map(r => (r[0] || "").toString().trim());
    for (let r = 0; r < colC.length; r++) {
      const s = colC[r];
      if (!s) continue;
      if (!(s.startsWith("{") && s.includes('"teams"'))) continue;
      try {
        const parsed = JSON.parse(s);
        if (parsed && parsed.teams && parsed.teams.length) {
          jsonData = parsed;
          pickedRow = r + 1;
          Logger.log("Recovered JSON from C" + (r + 1));
          break;
        }
      } catch(e) {}
    }
  }

  if (!jsonData) {
    Logger.log("No valid teams JSON found anywhere (A2:C / C1 / C:scan).");
    Logger.log("=> Fix: make sure the code that GENERATES teams also WRITES JSON into Teams!A:C.");
    return;
  }

  const lastCol = sh.getLastColumn();
  if (lastCol > 4) {
    sh.getRange(1, 5, sh.getMaxRows(), lastCol - 4).clearContent();
  }

  let rowPointer = 1;
  const colPointer = 5; // E

  (jsonData.teams || []).forEach(team => {
    const players = (team.players || []).map(p => ({
      ...p,
      score: safeNum(p.score),
      fitness: safeNum(p.fitness)
    }));

    sh.getRange(rowPointer, colPointer)
      .setValue(
        (team.name || "Team") + " " +
        "(AvgScore: " + safeNum_(team.avgScore).toFixed(2) +
        ", Top2Score: " + safeNum_(team.top2Score).toFixed(2) +
        ", AvgFitness: " + safeNum_(team.avgFitness).toFixed(2) +
        ", Athletes: " + safeNum_(team.athleteCount) +
        ", RH: " + safeNum_(team.reliableHandlerCount) +
        ", Off: " + safeNum_(team.avgOffense).toFixed(2) +
        ", Def: " + safeNum_(team.avgDefense).toFixed(2) + ")"
      )
      .setFontWeight("bold");
    rowPointer++;

    sh.getRange(rowPointer, colPointer, 1, 3)
      .setValues([["Name", "Score", "Fitness"]])
      .setFontWeight("bold");
    rowPointer++;

    const outRows = players.map(p => [
      p.name || "",
      safeNum_(p.score).toFixed(2),
      safeNum_(p.fitness).toFixed(0)
    ]);

    if (outRows.length) {
      sh.getRange(rowPointer, colPointer, outRows.length, 3).setValues(outRows);
      rowPointer += outRows.length;
    }

    rowPointer += 2;

  });

  sh.autoResizeColumns(5, 3);
  Logger.log("Readable team table generated. JSON source row = " + pickedRow);
}

function debugProps(){
  const props = PropertiesService.getScriptProperties();
  Logger.log("lastArchivedWeek=" + props.getProperty("lastArchivedWeek"));
}

function autoArchive(){
  archiveAndResetWeek(false);
}

function manualArchive(){
  archiveAndResetWeek(true);
}

// ================= SCORE ANALYTICS =================
function buildScoreAnalyticsV3() {
  const archiveInfo = getArchiveInfo_();
  if (!archiveInfo || !archiveInfo.weeks.length) {
    Logger.log("No archive data");
    return;
  }

  const { headers, byWeek, weeks } = archiveInfo;
  const idxGender = findHeaderIndex_(headers, ["Gender"]);
  const idxScore = findHeaderIndex_(headers, ["Score"]);

  if (idxGender < 0 || idxScore < 0) {
    Logger.log("Missing required columns: Gender / Score");
    return;
  }

  const ss = signupSpreadsheet_();
  let sh = ss.getSheetByName("Analytics");
  if (!sh) {
    sh = ss.insertSheet("Analytics");
  } else {
    sh.clear();
  }

  let latestWeek = "";
  let latest = null;
  for (let i = weeks.length - 1; i >= 0; i--) {
    const wk = weeks[i];
    const st = computeArchiveStats_(byWeek[wk], idxGender, idxScore);
    if (st) {
      latestWeek = wk;
      latest = st;
      break;
    }
  }

  if (!latest) {
    Logger.log("No score data in archive weeks");
    return;
  }

  sh.getCharts().forEach(c => sh.removeChart(c));

  let row = 1;

  sh.getRange(row++, 1, 1, 2)
    .setValues([["Score Statistics (Latest Week: " + latestWeek + ")", ""]])
    .setFontWeight("bold");

  sh.getRange(row++, 1, 1, 2).setValues([["Players", latest.n]]);
  sh.getRange(row++, 1, 1, 2).setValues([["Average", latest.avg]]);
  sh.getRange(row++, 1, 1, 2).setValues([["Std Dev", latest.std]]);
  sh.getRange(row++, 1, 1, 2).setValues([["Balance Index", latest.balance]]);
  sh.getRange(row++, 1, 1, 2).setValues([["Min", latest.min]]);
  sh.getRange(row++, 1, 1, 2).setValues([["P25", latest.p25]]);
  sh.getRange(row++, 1, 1, 2).setValues([["Median", latest.median]]);
  sh.getRange(row++, 1, 1, 2).setValues([["P75", latest.p75]]);
  sh.getRange(row++, 1, 1, 2).setValues([["Max", latest.max]]);
  sh.getRange(row++, 1, 1, 2).setValues([["Elite %", latest.eliteFrac]]).setNumberFormat("0.0%");

  row++;

  const genderStart = row;

  sh.getRange(row++, 1, 1, 2)
    .setValues([["Gender Average", ""]])
    .setFontWeight("bold");

  sh.getRange(row++, 1, 1, 2).setValues([["Male", latest.maleAvg != null ? latest.maleAvg : "-"]]);
  sh.getRange(row++, 1, 1, 2).setValues([["Female", latest.femaleAvg != null ? latest.femaleAvg : "-"]]);

  row++;

  const levelStart = row;

  sh.getRange(row++, 1, 1, 2)
    .setValues([["Skill Levels", ""]])
    .setFontWeight("bold");

  Object.entries(latest.levels).forEach(([k, v]) => {
    sh.getRange(row++, 1, 1, 2).setValues([[k, v]]);
  });

  row++;

  const histStart = row;

  sh.getRange(row++, 1, 1, 2)
    .setValues([["Score Histogram", ""]])
    .setFontWeight("bold");

  Object.entries(latest.bins).forEach(([k, v]) => {
    sh.getRange(row++, 1, 1, 2).setValues([[k, v]]);
  });

  sh.autoResizeColumns(1, 2);

  const histChart = sh.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(sh.getRange(histStart + 1, 1, 4, 2))
    .setPosition(1, 4, 0, 0)
    .setOption("title", "Score Distribution (Latest Week)")
    .setOption("legend", { position:"none" })
    .setOption("vAxis", { viewWindow:{ min:0 } })
    .build();
  sh.insertChart(histChart);

  const pieChart = sh.newChart()
    .setChartType(Charts.ChartType.PIE)
    .addRange(sh.getRange(levelStart + 1, 1, 4, 2))
    .setPosition(18, 4, 0, 0)
    .setOption("title", "Skill Level Distribution (Latest Week)")
    .build();
  sh.insertChart(pieChart);

  const genderChart = sh.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(sh.getRange(genderStart + 1, 1, 2, 2))
    .setPosition(35, 4, 0, 0)
    .setOption("title", "Male vs Female Avg (Latest Week)")
    .setOption("legend", { position:"none" })
    .setOption("vAxis", { viewWindow:{ min:0, max:5 } })
    .build();
  sh.insertChart(genderChart);

  const percentileChart = sh.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(sh.getRange(3, 1, 7, 2))
    .setPosition(52, 4, 0, 0)
    .setOption("title", "Score Percentiles (Latest Week)")
    .build();
  sh.insertChart(percentileChart);

  const trendCol = 4;
  const trendRowStart = 1;

  sh.getRange(trendRowStart, trendCol, 1, 5)
    .setValues([["Week", "Players", "Avg", "Std", "Elite%"]])
    .setFontWeight("bold");

  const trend = weeks.map(wk => {
    const st = computeArchiveStats_(byWeek[wk], idxGender, idxScore);
    if (!st) return null;
    return [wk, st.n, st.avg, st.std, st.eliteFrac];
  }).filter(Boolean);

  if (trend.length) {
    sh.getRange(trendRowStart + 1, trendCol, trend.length, 5).setValues(trend);
    sh.getRange(trendRowStart, trendCol, trend.length + 1, 1).setNumberFormat("@");
    sh.getRange(trendRowStart + 1, trendCol + 4, trend.length, 1).setNumberFormat("0.0%");
    sh.autoResizeColumns(trendCol, 5);
  }

  const chartCol = trendCol + 6;
  sh.getRange(trendRowStart, chartCol, 1, 3)
    .setValues([["Week", "Avg", "Std"]])
    .setFontWeight("bold");

  sh.getRange(trendRowStart + 1, chartCol, trend.length, 3)
    .setValues(trend.map(r => [r[0], r[2], r[3]]));

  sh.getRange(trendRowStart, chartCol, trend.length + 1, 1).setNumberFormat("@");

  const trendChart1 = sh.newChart()
    .setChartType(Charts.ChartType.LINE)
    .addRange(sh.getRange(trendRowStart, chartCol, trend.length + 1, 3))
    .setPosition(1, 9, 0, 0)
    .setOption("title", "Weekly Avg & Std Trend")
    .setOption("legend", { position:"right" })
    .setOption("pointSize", 6)
    .setOption("lineWidth", 2)
    .setOption("hAxis", { slantedText:true, slantedTextAngle:25 })
    .setOption("vAxis", { viewWindow:{ min:0, max:5 } })
    .setOption("series", {
      0: { labelInLegend:"Avg" },
      1: { labelInLegend:"Std" }
    })
    .build();

  sh.insertChart(trendChart1);

  const chartCol2 = chartCol + 4;
  sh.getRange(trendRowStart, chartCol2, 1, 2)
    .setValues([["Week", "Elite%"]])
    .setFontWeight("bold");

  sh.getRange(trendRowStart + 1, chartCol2, trend.length, 2)
    .setValues(trend.map(r => [r[0], r[4]]));

  sh.getRange(trendRowStart, chartCol2, trend.length + 1, 1).setNumberFormat("@");
  sh.getRange(trendRowStart + 1, chartCol2 + 1, trend.length, 1).setNumberFormat("0.0%");

  const trendChart2 = sh.newChart()
    .setChartType(Charts.ChartType.LINE)
    .addRange(sh.getRange(trendRowStart, chartCol2, trend.length + 1, 2))
    .setPosition(18, 9, 0, 0)
    .setOption("title", "Weekly Elite% Trend")
    .setOption("legend", { position:"right" })
    .setOption("pointSize", 6)
    .setOption("lineWidth", 2)
    .setOption("hAxis", { slantedText:true, slantedTextAngle:25 })
    .setOption("vAxis", { viewWindow:{ min:0, max:1 } })
    .setOption("series", {
      0: { labelInLegend:"Elite%" }
    })
    .build();

  sh.insertChart(trendChart2);

  Logger.log("Analytics V3 complete (latest week + weekly trend)");
}

// ================= TEAMS CLEAR HELPERS =================
function weekKeyText_(v){
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  const s = String(v || "").trim();
  if (!s) return "";
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return s;
}

function clearTeamsReadableArea_(){
  const ss = signupSpreadsheet_();
  const sh = ss.getSheetByName("Teams");
  if (!sh) return;

  const lastCol = sh.getLastColumn();
  if (lastCol <= 4) return;

  sh.getRange(1, 5, sh.getMaxRows(), lastCol - 4).clearContent();
}

function clearTeamsCacheThisWeek(){
  const ss = signupSpreadsheet_();
  const sh = ss.getSheetByName("Teams");
  if (!sh || sh.getLastRow() < 2) return;

  const key = getWeekKey_();
  const lastRow = sh.getLastRow();
  const vals = sh.getRange(2, 1, lastRow - 1, 1).getValues();

  for (let i = vals.length - 1; i >= 0; i--) {
    const existingKey = weekKeyText_(vals[i][0]);
    if (existingKey === key) {
      sh.deleteRow(i + 2);
      Logger.log("Deleted Teams cache row for weekKey=" + key);
      break;
    }
  }
}

function clearTeamsCacheAll(){
  const ss = signupSpreadsheet_();
  const sh = ss.getSheetByName("Teams");
  if (!sh) return;

  const lastRow = sh.getLastRow();
  if (lastRow <= 1) return;

  sh.deleteRows(2, lastRow - 1);
  Logger.log("Deleted ALL Teams cache rows.");
}

function clearTeamsThisWeek_All(){
  clearTeamsCacheThisWeek();
  clearTeamsReadableArea_();
  Logger.log("Cleared Teams for this week (cache + readable area).");
}

function clearTeamsAll_All(){
  clearTeamsCacheAll();
  clearTeamsReadableArea_();
  Logger.log("Cleared Teams for ALL weeks (cache + readable area).");
}

// ================= API ANALYTICS =================
function analytics_(){
  const archiveInfo = getArchiveInfo_();
  if (!archiveInfo || !archiveInfo.weeks.length) {
    return json_({ ok:false, error:"No archive data" });
  }

  const { headers, byWeek, weeks } = archiveInfo;
  const idxGender = findHeaderIndex_(headers, ["Gender"]);
  const idxScore = findHeaderIndex_(headers, ["Score"]);

  if (idxGender < 0 || idxScore < 0) {
    return json_({ ok:false, error:"Missing Gender/Score" });
  }

  let latestWeek = "";
  let latestStats = null;
  for (let i = weeks.length - 1; i >= 0; i--) {
    const wk = weeks[i];
    const st = computeArchiveStats_(byWeek[wk], idxGender, idxScore);
    if (st) {
      latestWeek = wk;
      latestStats = st;
      break;
    }
  }

  if (!latestStats) {
    return json_({ ok:false, error:"No scores in archive weeks" });
  }

  const trend = weeks.map(wk => {
    const st = computeArchiveStats_(byWeek[wk], idxGender, idxScore);
    if (!st) return null;
    return {
      week: wk,
      players: st.n,
      avg: st.avg,
      std: st.std,
      eliteFrac: st.eliteFrac
    };
  }).filter(Boolean);

  return json_({
    ok:true,
    latestWeek,
    attendance: headers.includes("Name") && headers.includes("Status")
      ? attendanceRanking_(archiveInfo) : undefined,
    latest: {
      n: latestStats.n,
      avg: latestStats.avg,
      std: latestStats.std,
      balance: latestStats.balance,
      min: latestStats.min,
      p25: latestStats.p25,
      median: latestStats.median,
      p75: latestStats.p75,
      max: latestStats.max,
      eliteFrac: latestStats.eliteFrac,
      maleAvg: latestStats.maleAvg,
      femaleAvg: latestStats.femaleAvg,
      levels: latestStats.levels,
      bins: latestStats.bins
    },
    trend
  });
}

function analytics(){
  return analytics_();
}