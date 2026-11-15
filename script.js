/* あいちゃんの喫茶店
   サーバーなし・AIの呼び出しなしで動く、指示文（プロンプト）練習ゲーム。
   お題は data.js、ドット絵は sprites.js にあります。 */

const CONFIG = {
  // 公開したページのURL。空ならいま開いているURLを使います。
  publicUrl: "https://hizumippc.github.io/aichan-cafe/",
  hashtags: ["あいちゃんの喫茶店", "プロンプト練習"],
  storageKey: "aichan-cafe-v2",
};

/* 売上の決まり */
const RULE = {
  missRate: 0.5,      // 伝わらなかった要素があるときは、伝わった割合 × 50%
  copyPenalty: 0.3,   // お客さんのセリフをそのまま写したら -30%
  copyLength: 14,     // 何文字つづけて同じなら「そのまま写した」とみなすか
  vaguePenalty: 0.1,  // あいまいな言葉1つごとに -10%（最大2つまで）
  tipRate: 0.3,       // ぜんぶ伝わったとき、早ければ最大 +30% のチップ
  kotsuRate: 0.05,    // 書き方のコツ1つごとに +5%（理由をそえる／「しないで」だけにしない）
};
function tipLimits(n) { const fullSec = 15 + n * 12; return { fullSec, zeroSec: fullSec * 3 }; }

const TITLES = [
  [1.15, "伝説の教育係", "チップまでがっぽり。あいちゃんも大よろこび！"],
  [0.95, "看板社員", "ほぼ完ぺき。あいちゃんへの指示はおまかせ！"],
  [0.8, "頼れる先輩", "かなり伝わってる！あと少しで看板社員。"],
  [0.6, "やさしい先輩", "だいじなことは伝わってきたよ。"],
  [0.4, "見習い社員", "結果の「伝わらなかった」を見て、つぎに入れてみよう。"],
  [0, "あいちゃんと特訓中", "お客さんの言葉を、あいちゃん向けに言い直してみよう。"],
];
const TIME_NAMES = { morning: "朝", noon: "昼", night: "夜" };

/* ---------- Googleアナリティクス（読み込みは index.html の head） ---------- */
function track(name, params) { if (typeof window.gtag === "function") window.gtag("event", name, params || {}); }

/* ---------- 乱数（同じシードなら同じお客さん） ---------- */
function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return h >>> 0;
}
function makeRng(seedStr) {
  let a = hashSeed(seedStr);
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function newSeed() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- 保存（このブラウザの中だけ） ---------- */
function loadProgress() {
  try { const v = JSON.parse(localStorage.getItem(CONFIG.storageKey) || "{}"); return { day: Math.max(1, Number(v.day) || 1) }; }
  catch (e) { return { day: 1 }; }
}
function saveProgress(p) { try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(p)); } catch (e) { /* 保存できなくても遊べる */ } }

/* ---------- 要素とお題 ---------- */
const slotById = (id) => SLOTS.find((s) => s.id === id);
function unlockedSlots(day) { return SLOTS.filter((s) => s.day <= day).map((s) => s.id); }
function newSlotOn(day) { return SLOTS.find((s) => s.day === day && day > 1); }
const kindOf = (task) => (COOK_TASKS.includes(task) ? "cook" : "work");

/* お題の要素の中身。役割はどのお題にもあるので、書いていなければふつうの反応を使う */
function slotDef(task, id) {
  if (id !== "role") return task.slots[id];
  const own = task.slots.role || {};
  if (kindOf(task) === "cook") return { ok: Object.assign({}, COOK_ROLE.ok, own.ok), miss: own.miss || COOK_ROLE.miss };
  return { ok: Object.assign({ t: "あなたはお店のスタッフです" }, own.ok), miss: own.miss || WORK_ROLE_MISS };
}
function activeSlots(task, day) { return unlockedSlots(day).filter((id) => id === "role" || task.slots[id]); }
function orderText(task, active) {
  return [task.greet].concat(active.filter((id) => task.slots[id] && task.slots[id].line).map((id) => task.slots[id].line)).join("");
}

function makeDay(seed, day) {
  const rng = makeRng(seed + "-" + day);
  const cooks = shuffle(rng, COOK_TASKS).slice(0, 6);
  const works = shuffle(rng, WORK_TASKS).slice(0, 3);
  const events = [];
  ["morning", "noon", "night"].forEach((time, t) => {
    shuffle(rng, [cooks[t * 2], cooks[t * 2 + 1], works[t]]).forEach((task) => {
      events.push({ task, time, kind: kindOf(task), active: activeSlots(task, day) });
    });
  });
  return events;
}

/* ---------- 状態 ---------- */
const state = { seed: "", day: 1, fromShare: false, events: [], idx: 0, results: [], eventStart: 0, timerId: null, lastEval: null };
const $ = (id) => document.getElementById(id);
const yen = (n) => n.toLocaleString("ja-JP");
const round10 = (n) => Math.round(n / 10) * 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ev = () => state.events[state.idx];

function showScreen(name) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("is-active", s.id === "screen-" + name));
  window.scrollTo({ top: 0 });
}
function showPane(name) { ["intro", "order", "result"].forEach((p) => { $("pane-" + p).hidden = p !== name; }); }
function slotBadge(id) { const s = slotById(id); return `<span class="badge" style="--c:${s.color}">${esc(s.name)}</span>`; }

function drawNow(opts) {
  const e = ev();
  drawScene($("scene"), Object.assign({
    time: e ? e.time : "morning", day: state.day,
    customer: e ? e.task.customer : null,
    mobs: 1 + state.idx, aiFace: "normal", custFace: "normal",
  }, opts || {}));
}

/* ---------- 1日のはじまり ---------- */
function startDay(seed, day) {
  state.seed = seed; state.day = day;
  state.events = makeDay(seed, day);
  state.idx = 0; state.results = [];
  updateStatus();
  showScreen("game");
  showIntro();
  track("day_start", { seed, day });
}

function showIntro() {
  const slot = newSlotOn(state.day);
  drawScene($("scene"), { time: "morning", day: state.day, customer: null, mobs: 0, aiFace: "happy" });
  $("bubble-customer").hidden = true;
  let msg;
  if (state.day === 1) msg = "先輩、今日からよろしくお願いします！あいちゃんは、言われたことを「そのまま」やります。言われてないことは、自分で考えて決めちゃいます。お客さんの言葉を、あいちゃんにわかるように言い直して伝えてくださいね。";
  else if (slot) msg = `${state.day}日目です！今日から、お客さんの注文に「${slot.name}」が入ってきます。`;
  else msg = `${state.day}日目です！5つの要素がぜんぶそろいました。今日もがんばりましょう！`;
  $("ai-text").textContent = msg;
  const first = state.day === 1 ? SLOTS.filter((s) => s.day === 1) : slot ? [slot] : [];
  $("new-card").innerHTML = first.map((s) => `<div class="new-slot">${slotBadge(s.id)}<p>${esc(s.desc)}</p><p class="small">たとえば ${esc(s.example)}</p></div>`).join("")
    + `<p class="new-card-title">今日の注文に入っている要素</p><p>${unlockedSlots(state.day).map(slotBadge).join(" ")}</p>`;
  showPane("intro");
}

/* ---------- 注文 ---------- */
function startEvent() {
  const e = ev();
  $("free-input").value = "";
  $("msg").textContent = "";
  $("menu-box").hidden = e.kind !== "cook";
  // つぎのお客さんのときは、ステータスの位置まで戻す（下までスクロールしていても上から読めるように）
  if (state.idx > 0) $("screen-game").scrollIntoView({ block: "start", behavior: "smooth" });
  const prev = state.events[state.idx - 1];
  if (prev && prev.time !== e.time) showTimeBanner(e.time);
  drawNow();
  $("bubble-customer").hidden = false;
  $("customer-name").textContent = e.task.customer.memo ? "おしごと：" + e.task.title : e.task.customer.name;
  $("order-text").textContent = orderText(e.task, e.active);
  $("order-note").hidden = !e.task.note;
  $("order-note").textContent = e.task.note || "";
  $("ai-text").textContent = e.kind === "cook" ? "いらっしゃいませ！先輩、どう作ればいいですか？" : "おしごとですね！先輩、どう書けばいいですか？";
  $("slot-help").innerHTML = unlockedSlots(state.day).map((id) => `<li>${slotBadge(id)} ${esc(slotById(id).desc)}</li>`).join("");
  updateStatus();
  showPane("order");
  $("free-input").focus({ preventScroll: true });
  startTimer();
}

/* ---------- 判定 ---------- */
const norm = (s) => String(s).normalize("NFKC").replace(/[\r\n]+/g, "。").replace(/\s+/g, "");

/* 指示の中から言葉をさがす。重なったら長い言葉を優先する */
function findMatches(text, groups) {
  const found = [];
  groups.forEach((g) => g.kw.forEach((k) => {
    if (Array.isArray(k)) {
      // ["クリーム", "なし"] のような組み合わせ：同じ文の中で、順番どおりに12文字以内に両方あればOK
      const re = new RegExp(k.map((w) => norm(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^。！？!?]{0,12}?"), "g");
      let m;
      while ((m = re.exec(text))) { found.push({ start: m.index, end: m.index + m[0].length, key: g.key }); re.lastIndex = m.index + 1; }
      return;
    }
    const nk = norm(k);
    if (!nk) return;
    let i = text.indexOf(nk);
    while (i >= 0) { found.push({ start: i, end: i + nk.length, key: g.key }); i = text.indexOf(nk, i + 1); }
  }));
  found.sort((a, b) => (b.end - b.start) - (a.end - a.start));
  const taken = [];
  found.forEach((m) => { if (!taken.some((t) => m.start < t.end && t.start < m.end)) taken.push(m); });
  return taken;
}

function copiedFrom(text, source) {
  const src = norm(source).replace(/[。、！？!?…〜ー「」（）()・]/g, "");
  const t = text.replace(/[。、！？!?…〜ー「」（）()・]/g, "");
  for (let i = 0; i + RULE.copyLength <= src.length; i++) if (t.includes(src.slice(i, i + RULE.copyLength))) return true;
  return false;
}

/* 書き方のコツ（OpenAI・Anthropic の公式ガイドより）
   1. 「しないで」だけでなく「かわりにこうして」と書く
   2. 理由（なんのためか）をそえる */
// 「〜から」は、前が「い・だ・た」や動詞の終わり（る・う・く…）のときだけ理由とみなす（「冷蔵庫から」「それから」「食べてから」は数えない）
const KOTSU_REASON = /(ので|ために|ためです|ため[、。]|ように|[いだたるうくすつむぬぶぐ]から|ない(?:し|もん)|から[、。！!]|からです|からね|ためなので)/;
const KOTSU_NEG = /(ないで|なしで|なしに|いらない|不要|禁止|ダメ|だめ|しないこと|やめて)/;  // 「〜抜き」はメニューの言い方なので数えない
const KOTSU_ALT = /(かわりに|代わりに|ではなく|じゃなくて|にして|にかえ|に変え|別の|別で|別皿|小皿|添え|そえ|少なめ|控えめ|ひかえめ|だけ|のみ|シンプル)/;
function kotsuCheck(text) {
  const negOnly = text.split(/[。！？!?]/).filter((x) => KOTSU_NEG.test(x) && !KOTSU_ALT.test(x));
  return { reason: KOTSU_REASON.test(text), negOnly };
}

function renderMenu() {
  const box = $("menu-list");
  if (!box || typeof MENU === "undefined") return;
  box.innerHTML = MENU.map((g) => `<div class="menu-cat"><p class="menu-cat-name">${esc(g.cat)}</p><ul>` +
    g.items.map(([n, d]) => `<li><b>${esc(n)}</b><span>${esc(d)}</span></li>`).join("") +
    `</ul>${g.note ? `<p class="menu-note">${esc(g.note)}</p>` : ""}</div>`).join("");
}

function evaluate(e, raw) {
  const text = norm(raw);
  const states = {};
  e.active.forEach((id) => {
    const def = slotDef(e.task, id);
    const okKw = id === "role" ? ROLE_KW : def.ok.kw || [];
    const groups = [{ key: "ok", kw: okKw }].concat((def.ng || []).map((n, i) => ({ key: i, kw: n.kw || [] })));
    const m = findMatches(text, groups);
    if (m.some((x) => x.key === "ok")) states[id] = "ok";
    else { const ng = m.find((x) => x.key !== "ok"); states[id] = ng ? ng.key : "miss"; }
  });
  const vague = VAGUE.filter((v) => v.kw.some((k) => text.includes(norm(k)))).slice(0, 2);
  const copied = copiedFrom(text, orderText(e.task, e.active));
  return { states, vague, copied, kotsu: kotsuCheck(text) };
}

function outcome(e, states) {
  const task = e.task;
  const st = (id) => (e.active.includes(id) ? states[id] : "ok");
  const issues = [];
  if (st("what") === "miss") {
    issues.push({ slot: "what", say: "なにを頼んだか、伝わってなかったみたい…", ai: e.kind === "cook" ? "えっと…なにを作ればいいですか？" : "えっと…なにを書けばいいですか？" });
    return { empty: true, issues };
  }
  const detail = (id) => { const v = st(id), def = slotDef(task, id); return v === "ok" ? def.ok : v === "miss" ? def.miss || {} : def.ng[v]; };
  SLOTS.forEach((s) => {
    const v = st(s.id);
    if (v === "ok" || !(s.id === "role" || task.slots[s.id])) return;
    const d = detail(s.id);
    issues.push({ slot: s.id, say: d.say || "ちょっと思ってたのとちがうかも…", ai: d.ai });
  });
  if (e.kind === "cook") {
    const spec = JSON.parse(JSON.stringify(task.dish));
    SLOTS.forEach((s) => {
      if (st(s.id) === "ok" || !(s.id === "role" || task.slots[s.id])) return;
      const d = detail(s.id);
      if (d && d.fx) d.fx(spec);
    });
    return { spec, issues };
  }
  if (st("what") !== "ok") return { text: task.slots.what.ng[st("what")].whole, issues };
  const pick = (id) => { if (id !== "role" && !task.slots[id]) return ""; return detail(id).out; };
  const sObj = {};
  SLOTS.forEach((s) => { sObj[s.id] = st(s.id); });
  let text = task.build
    ? task.build(sObj, pick)
    : task.out.map((p) => (slotById(p) ? pick(p) : p)).filter((x) => x).join("\n");
  const roleMiss = st("role") !== "ok" && detail("role").prefix;
  if (roleMiss) text = detail("role").prefix + "\n" + text;
  return { text, issues };
}

function ask() {
  const raw = $("free-input").value;
  if (!raw.trim()) { $("msg").textContent = "指示が空っぽです。あいちゃんへの指示を書いてね。"; return; }
  const e = ev();
  const { states, vague, copied, kotsu } = evaluate(e, raw);
  const out = outcome(e, states);
  const n = e.active.length;
  const okCount = e.active.filter((id) => states[id] === "ok").length;
  const perfect = okCount === n && !out.empty;
  const sec = (Date.now() - state.eventStart) / 1000;
  const rate = states.what !== "ok" ? 0 : perfect ? 1 : RULE.missRate * (okCount / n);
  const minus = (copied ? RULE.copyPenalty : 0) + RULE.vaguePenalty * vague.length;
  const useKotsu = rate > 0 && !copied;
  const kotsuOk = useKotsu ? (kotsu.reason ? 1 : 0) + (kotsu.negOnly.length ? 0 : 1) : 0;
  let value = round10(e.task.price * Math.max(0, rate - (rate > 0 ? minus : 0) + RULE.kotsuRate * kotsuOk));
  let tip = 0;
  if (perfect && !copied) {
    const { fullSec, zeroSec } = tipLimits(n);
    const r = Math.min(1, Math.max(0, (zeroSec - sec) / (zeroSec - fullSec)));
    tip = round10(e.task.price * RULE.tipRate * r);
  }
  state.lastEval = { perfect, okCount, n, value, tip, sec, vague, copied, states, kotsu: useKotsu ? kotsu : null };
  stopTimer();
  showResult(e, out, state.lastEval);
}

/* ---------- できあがり ---------- */
function modelText(e) { return SLOTS.filter((s) => e.active.includes(s.id)).map((s) => slotDef(e.task, s.id).ok.t + "。").sort((a, b) => (a.startsWith("あなたは") ? -1 : b.startsWith("あなたは") ? 1 : 0)).join("\n"); }

function showResult(e, out, r) {
  const good = r.perfect && !r.copied;
  drawNow({ aiFace: good ? "happy" : "oops", custFace: r.perfect ? "happy" : "oops" });
  const aiLines = out.issues.map((i) => i.ai).filter(Boolean);
  let ai = out.empty ? out.issues[0].ai : (aiLines.length ? aiLines.join(" ") : "言われたとおりにできました！");
  if (r.copied) ai += " …あれ？これ、お客さんが言ったことそのままですよね？";
  $("ai-text").textContent = ai;
  $("order-text").textContent = r.perfect ? e.task.happy : out.issues.length ? out.issues[0].say : "うーん…";
  $("order-note").hidden = true;

  $("result-head").textContent = good ? "ばっちり伝わった！" : r.perfect ? "伝わったけど…" : out.empty ? "あいちゃんがこまっています…" : "おしい！伝わらなかったことがあるみたい";
  $("result-head").className = "result-head " + (good ? "is-ok" : "is-ng");
  const cook = e.kind === "cook";
  $("dish-wrap").hidden = !cook || out.empty;
  $("paper").hidden = cook || out.empty;
  if (cook && !out.empty) drawDish($("dish"), out.spec);
  if (!cook && !out.empty) {
    $("paper-label").textContent = "あいちゃんが書いた" + (e.task.paper || "文章");
    $("paper-text").textContent = out.text;
    const limit = e.task.limit;
    $("paper-count").hidden = !limit;
    if (limit) {
      const len = [...out.text].length;
      $("paper-count").textContent = `${len}字` + (len > limit ? `（${limit}字をこえています）` : "");
      $("paper-count").classList.toggle("is-over", len > limit);
    }
  }
  // 要素ごとに、伝わったかどうか
  const issueBy = {};
  out.issues.forEach((i) => { issueBy[i.slot] = i; });
  const rows = SLOTS.filter((s) => e.active.includes(s.id)).map((s) => {
    const okNow = r.states[s.id] === "ok" && !(out.empty && s.id !== "what");
    if (out.empty && s.id !== "what") return `<li class="is-skip">${slotBadge(s.id)} <span>（やることが伝わらなかったので、見ていません）</span></li>`;
    return okNow
      ? `<li class="is-ok">${slotBadge(s.id)} <b>伝わった</b></li>`
      : `<li class="is-ng">${slotBadge(s.id)} <b>伝わらなかった</b> <span>${esc((issueBy[s.id] || {}).say || "")}</span></li>`;
  });
  if (r.copied) rows.push(`<li class="is-ng"><span class="badge badge-noise">丸写し</span> お客さんの言葉をそのまま写しているところがあるよ。AIに伝わる言い方に直してみよう（-30%）</li>`);
  r.vague.forEach((v) => rows.push(`<li class="is-ng"><span class="badge badge-noise">あいまい</span> ${esc(v.why)}（-10%）</li>`));
  if (r.kotsu) {
    const pc = Math.round(RULE.kotsuRate * 100);
    const k = r.kotsu;
    rows.push(k.reason
      ? `<li class="is-ok"><span class="badge badge-kotsu">コツ</span> <b>理由がついている</b> <span>なんのためかがわかると、AIは書いていないところも目的に合わせて考えてくれるよ（+${pc}%）</span></li>`
      : `<li class="is-tip"><span class="badge badge-kotsu">コツ</span> <b>理由をそえてみよう</b> <span>「〜なので」「〜ように」とつけると、AIは目的に合わせて考えやすくなるよ</span></li>`);
    rows.push(!k.negOnly.length
      ? `<li class="is-ok"><span class="badge badge-kotsu">コツ</span> <b>やってほしいことで書けている</b> <span>「しないで」より「こうして」のほうが、AIはまちがえにくいよ（+${pc}%）</span></li>`
      : `<li class="is-tip"><span class="badge badge-kotsu">コツ</span> <b>「しないで」だけの指示があるよ</b> <span>「${esc(k.negOnly[0].slice(0, 20))}」→「かわりに〜して」と、やってほしいことも書くと伝わりやすいよ</span></li>`);
  }
  $("checks").innerHTML = rows.join("");
  $("mine-text").textContent = $("free-input").value.trim();
  $("earn").innerHTML = `売上 <b>${yen(r.value)}</b>円` + (r.tip ? ` ＋ チップ <b>${yen(r.tip)}</b>円（${r.sec.toFixed(0)}秒）` : "");
  $("model-text").textContent = modelText(e);
  $("btn-next").textContent = state.idx === state.events.length - 1 ? "今日のお店をしめる" : "つぎのお客さん";
  showPane("result");
  $("pane-result").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function next() {
  const e = ev(), r = state.lastEval;
  state.results.push({ kind: e.kind, value: r.value + r.tip, perfect: r.perfect && !r.copied, part: r.okCount / r.n, max: e.task.price });
  if (state.idx >= state.events.length - 1) { showDayResult(); return; }
  state.idx++;
  startEvent();
}

function showTimeBanner(time) {
  const b = $("time-banner");
  b.textContent = time === "noon" ? "お昼になりました" : time === "night" ? "夜になりました" : "朝です";
  b.hidden = false;
  b.classList.remove("is-show"); void b.offsetWidth; b.classList.add("is-show");
  setTimeout(() => { b.hidden = true; }, 1800);
}

function updateStatus() {
  const e = ev();
  $("day-tag").textContent = `${state.day}日目・${TIME_NAMES[e ? e.time : "morning"]}`;
  $("count-tag").textContent = `${Math.min(state.idx + 1, state.events.length)} / ${state.events.length}`;
  $("sales-now").textContent = yen(state.results.reduce((a, b) => a + b.value, 0));
}

/* ---------- タイマー ---------- */
function startTimer() {
  state.eventStart = Date.now();
  clearInterval(state.timerId);
  state.timerId = setInterval(() => { $("timer").textContent = Math.floor((Date.now() - state.eventStart) / 1000) + "秒"; }, 250);
}
function stopTimer() { clearInterval(state.timerId); }

/* ---------- 1日のリザルト ---------- */
function shareUrl() {
  let base = CONFIG.publicUrl;
  if (!base && location.protocol.startsWith("http")) base = location.origin + location.pathname;
  return base ? `${base}?seed=${state.seed}&day=${state.day}` : "";
}

function showDayResult() {
  const total = state.results.reduce((a, b) => a + b.value, 0);
  const max = state.results.reduce((a, b) => a + b.max, 0);
  const rate = total / max;
  const [, title, comment] = TITLES.find((t) => rate >= t[0]);
  $("result-label").textContent = `${state.day}日目の売上`;
  $("result-sales").textContent = yen(total);
  $("result-title").innerHTML = `${esc(title)}<small>${esc(comment)}</small>`;
  $("result-dots").innerHTML = state.results.map((r, i) => {
    const cls = r.perfect ? "full" : r.value > 0 ? "part" : "zero";
    const mark = r.perfect ? "★" : r.value > 0 ? "△" : "×";
    return `<span class="dot ${cls}" title="${i + 1}人目 ${yen(r.value)}円">${mark}</span>`;
  }).join("");
  // おしごとがうまくいくほど、看板パンケーキがはなやかに
  const works = state.results.filter((r) => r.kind === "work");
  const deco = works.reduce((a, r) => a + (r.perfect ? 2 : r.part >= 0.5 ? 1 : 0), 0);
  const order = ["cream", "strawberry", "blueberry", "mint", "cherry", "choco"];
  drawDish($("pancake"), { c: "plate", size: 2, stack: ["pancake", "pancake", "pancake"], top: ["butter"].concat(order.slice(0, deco)) });
  $("pancake-note").textContent = deco >= 6 ? "今日の看板パンケーキは、デコレーション満点！" : `今日の看板パンケーキ（デコ ${deco} / 6）。おしごとがうまくいくほど、はなやかになります。`;

  const nextDay = state.day + 1;
  const slot = newSlotOn(nextDay);
  $("next-card").textContent = slot ? `つぎの日から、注文に「${slot.name}」が入ってきます。` : "";
  $("btn-nextday").textContent = `${nextDay}日目へ`;
  const prog = loadProgress();
  if (nextDay > prog.day) saveProgress({ day: nextDay });

  const text = `「あいちゃんの喫茶店」${state.day}日目の売上は${yen(total)}円（${title}）☕\nAIのバイト・あいちゃんへの指示、うまく出せるかな？`;
  const params = new URLSearchParams({ text, hashtags: CONFIG.hashtags.join(",") });
  const url = shareUrl();
  if (url) params.set("url", url);
  $("btn-share").href = "https://twitter.com/intent/tweet?" + params.toString();
  showScreen("result");
  track("day_finish", { seed: state.seed, day: state.day, sales: total });
}

/* ---------- スタート画面 ---------- */
function renderStart() {
  const prog = loadProgress();
  const day = state.fromShare ? state.day : prog.day;
  drawScene($("start-canvas"), { time: "noon", day, customer: null, mobs: 3, aiFace: "happy" });
  $("day-note").innerHTML = `<b>${day}日目</b>　注文に入っている要素：${unlockedSlots(day).map(slotBadge).join(" ")}`;
  $("btn-start").textContent = `${day}日目のお店をあける`;
  $("btn-reset").hidden = state.fromShare || prog.day <= 1;
}

function copyModel() {
  const text = $("model-text").textContent;
  const done = () => { $("btn-copy").textContent = "コピーしました"; setTimeout(() => { $("btn-copy").textContent = "お手本をコピー"; }, 1500); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
  else fallbackCopy(text, done);
}
function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); done(); } catch (e) { /* なにもしない */ }
  ta.remove();
}

/* ---------- イベント ---------- */
function init() {
  const y = $("copy-year"); if (y) y.textContent = new Date().getFullYear();
  const q = new URLSearchParams(location.search);
  const urlSeed = q.get("seed"), urlDay = Number(q.get("day"));
  if (urlSeed && /^[a-z0-9]{1,16}$/i.test(urlSeed)) {
    state.seed = urlSeed; state.fromShare = true;
    state.day = urlDay >= 1 && urlDay <= 99 ? Math.floor(urlDay) : 1;
    $("seed-note").hidden = false;
    $("seed-note").textContent = `シェアされたお店です。友だちと同じ${state.day}日目のお客さんであそべます。`;
  }
  renderStart();
  renderMenu();

  $("btn-start").addEventListener("click", () => {
    const day = state.fromShare ? state.day : loadProgress().day;
    startDay(state.fromShare ? state.seed : newSeed(), day);
  });
  $("btn-reset").addEventListener("click", () => {
    if (!confirm("1日目からやり直しますか？（進み具合が消えます）")) return;
    saveProgress({ day: 1 }); renderStart();
  });
  $("btn-open").addEventListener("click", startEvent);
  $("btn-ask").addEventListener("click", ask);
  $("btn-clear").addEventListener("click", () => { $("free-input").value = ""; $("free-input").focus(); });
  $("btn-next").addEventListener("click", next);
  $("btn-copy").addEventListener("click", copyModel);
  $("free-input").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ask(); } });
  $("btn-nextday").addEventListener("click", () => { state.fromShare = false; $("seed-note").hidden = true; startDay(newSeed(), state.day + 1); });
  $("btn-same").addEventListener("click", () => startDay(state.seed, state.day));
  $("btn-top").addEventListener("click", () => { state.fromShare = false; $("seed-note").hidden = true; renderStart(); showScreen("start"); });
}
init();
