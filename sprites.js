/* あいちゃんの喫茶店：ドット絵
   画像ファイルは使わず、文字の並びで絵を描いています。
   1文字 = 1ドット。「.」はとうめい。色は PAL で決めます。
   絵を差しかえたいときは、ここの文字を書きかえるか、drawSprite のかわりに画像を描けばOKです。 */

const PAL = {
  k: "#6b4636", // 線（こげ茶。目は e のまま濃い色）
  h: "#ff9fbf", // かみ（あいちゃん）
  s: "#ffe3d0", // はだ
  S: "#f2c4a8", // はだのかげ
  e: "#4a3a32", // 目
  w: "#ffffff",
  b: "#ffb0c4", // ほっぺ
  m: "#c2556e", // 口
  c: "#4cc38a", // 服（メロン）
  a: "#ffffff", // エプロン
  y: "#ffd35c", // アンテナ
  d: "#8fd0ff", // あせ
  l: "#c8b8ac", // メモの線
  r: "#ff6f91", // ピン
  p: "#6b4a8a", // ぼうし
  W: "#fffdf8", // あいちゃんの白いシャツ
  g: "#e6ddd4", // シャツのかげ
  n: "#9a6a44", // 茶色いエプロン
  N: "#7a4e30", // エプロンのポケット
  G: "#b98a66", // メガネのわく
};

const FACE = {
  normal: [
    "ssssssssssssss",
    "ss" + "ee" + "ssssss" + "ee" + "ss",
    "ss" + "ew" + "ssssss" + "ew" + "ss",
    "s" + "bb" + "s" + "ssssss" + "s" + "bb" + "s",
    "ssssss" + "mm" + "ssssss",
  ],
  happy: [
    "ssssssssssssss",
    "ss" + "ee" + "ssssss" + "ee" + "ss",
    "s" + "e" + "ss" + "e" + "ssss" + "e" + "ss" + "e" + "s",
    "s" + "bb" + "s" + "ssssss" + "s" + "bb" + "s",
    "sssss" + "mmmm" + "sssss",
  ],
  oops: [
    "ssssssssssss" + "ds",
    "ss" + "ee" + "ssssss" + "ee" + "d" + "s",
    "ss" + "ee" + "ssssss" + "ee" + "ss",
    "s" + "bb" + "s" + "ssssss" + "s" + "bb" + "s",
    "sssss" + "msms" + "sssss",
  ],
};

const mirror = (half) => half + half.split("").reverse().join("");

function headRows(face, style) {
  const f = FACE[face] || FACE.normal;
  const rows = [
    "....................",
    "....................",
    "....................",
    "......kkkkkkkk......",
    "....kkhhhhhhhhkk....",
    "...khhhhhhhhhhhhk...",
    "..khhhhhhhhhhhhhhk..",
    "..khhhhhhhhhhhhhhk..",
    ".khhhhhhhhhhhhhhhhk.",
    ".khhsshhhsshhhsshhk.",
    ...f.map((r) => ".kh" + r + "hk."),
    ".kh" + "S" + "ssssssssssss" + "S" + "hk.",
  ];
  if (style === "short" || style === "bun") {
    rows.push("...k" + "ssssssssssss" + "k...", "....kkkkkkkkkkkk....", "........kSSk........");
  } else {
    rows.push(".khhk" + "ssssssssss" + "khhk.", ".khhhh" + "kkkkkkkk" + "hhhhk.", "..kkkk..kSSk..kkkk..");
  }
  return rows;
}

const BODY = ["....kcccww", "...kccccwa", "..kcccccaa", "..kccccaaa", ".kccccaaaa", ".kccccaaaa", ".kccccaaaa"].map(mirror);

/* あいちゃんの服：白いシャツ＋茶色いエプロン、えりにピンクのリボン */
const AI_BODY = ["....kgWWrr", "...kgWWnWr", "..kgWWWnWW", "..kgWWnnnn", ".kgWWWnnnn", ".kgWWWnNnn", ".kgWWWnnnn"].map(mirror);

function aichanRows(face) {
  const rows = headRows(face, "bob");
  rows[0] = ".........yy.........";
  rows[1] = ".........yy.........";
  rows[2] = "..........k.........";
  return rows.concat(AI_BODY);
}

function setChar(rows, y, x, ch) {
  rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1);
}

function personRows(look, face) {
  const rows = headRows(face, look.style).concat(BODY);
  if (look.style === "bun") {
    rows[0] = "........kkkk........";
    rows[1] = ".......khhhhk.......";
    rows[2] = ".......khhhhk.......";
  }
  if (look.hat) {
    rows[0] = "..........kk........";
    rows[1] = ".........kppk.......";
    rows[2] = "........kppppk......";
    rows[3] = "....kkkkkkkkkkkk....";
  }
  if (look.glasses) {
    // 目のまわりにメガネのわく（顔は3列目から）
    for (const x of [4, 5, 6, 7, 12, 13, 14, 15]) { setChar(rows, 10, x, "G"); setChar(rows, 13, x, "G"); }
    for (const y of [11, 12]) for (const x of [4, 7, 12, 15]) setChar(rows, y, x, "G");
  }
  return rows;
}

const MEMO = [
  "......rr........",
  ".....rrrr.......",
  "..kkkkkkkkkkkk..",
  "..kwwwwwwwwwwk..",
  "..kwllllllllwk..",
  "..kwwwwwwwwwwk..",
  "..kwllllllwwwk..",
  "..kwwwwwwwwwwk..",
  "..kwllllllllwk..",
  "..kwwwwwwwwwwk..",
  "..kwlllllwwwwk..",
  "..kwwwwwwwwwwk..",
  "..kwllllllllwk..",
  "..kwwwwwwwwwwk..",
  "..kkkkkkkkkkkk..",
];

const MOB = ["..kkk..", ".khhhk.", ".kesek.", "..kkk..", ".kccck.", "kccccck", "kccccck"];
const MOB_COLORS = [
  { h: "#7a4a32", c: "#7cc4f0" }, { h: "#3b2f2a", c: "#ff8fb1" }, { h: "#c98a4a", c: "#ffd35c" },
  { h: "#d8d4d0", c: "#a8738a" }, { h: "#5a3a7a", c: "#4cc38a" }, { h: "#2a2320", c: "#ffb56b" },
  { h: "#ff9f43", c: "#9b8cf0" }, { h: "#4a3a32", c: "#e0607e" },
];

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawSprite(ctx, rows, x, y, pal, scale) {
  const p = Object.assign({}, PAL, pal || {});
  const k = scale || 1;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === "." || !p[ch]) continue;
      px(ctx, x + i * k, y + j * k, k, k, p[ch]);
    }
  });
}

function setupCanvas(canvas, w, h) {
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

/* ---------- お店の絵 ---------- */
const TIMES = {
  morning: { wall: "#fff3e0", wall2: "#ffe7cc", sky: "#cdeeff", sky2: "#fff2b8", floor: "#e8cfb4" },
  noon: { wall: "#fdeee4", wall2: "#f8dfd0", sky: "#8fd0ff", sky2: "#bfe6ff", floor: "#e2c6aa" },
  night: { wall: "#5a4560", wall2: "#4a3850", sky: "#2a2550", sky2: "#3b3570", floor: "#6b5560" },
};

/* scene: { time, aiFace, customer(look|null), custFace, mobs, day } */
function drawScene(canvas, scene) {
  const W = 160, H = 90;
  const ctx = setupCanvas(canvas, W, H);
  const t = TIMES[scene.time] || TIMES.noon;
  // かべ
  px(ctx, 0, 0, W, 62, t.wall);
  for (let x = 0; x < W; x += 8) px(ctx, x, 0, 4, 62, t.wall2);
  // まど
  px(ctx, 6, 8, 34, 26, "#a87a52");
  px(ctx, 8, 10, 30, 22, t.sky);
  px(ctx, 8, 24, 30, 8, t.sky2);
  if (scene.time === "night") {
    [[12, 13], [20, 16], [31, 12], [26, 20], [15, 22]].forEach(([x, y]) => px(ctx, x, y, 1, 1, "#fff6c0"));
    px(ctx, 30, 14, 3, 3, "#fff6c0");
  } else {
    px(ctx, 28, 13, 5, 5, scene.time === "morning" ? "#ffd35c" : "#fff2a0");
    px(ctx, 11, 15, 8, 2, "#ffffff"); px(ctx, 13, 14, 4, 1, "#ffffff");
  }
  px(ctx, 22, 10, 2, 22, "#a87a52");
  px(ctx, 8, 20, 30, 1, "#a87a52");
  // メニューボード
  px(ctx, 142, 8, 17, 22, "#a87a52");
  px(ctx, 144, 10, 13, 18, "#3b4a3a");
  [13, 17, 21, 25].forEach((y, i) => px(ctx, 146, y, i % 2 ? 6 : 9, 1, "#e8f0e0"));
  // かざり（日がたつと増える）
  const day = scene.day || 1;
  if (day >= 3) { // ランプ
    px(ctx, 85, 0, 1, 10, "#4a3a32");
    px(ctx, 80, 10, 11, 4, "#ffb56b"); px(ctx, 82, 14, 7, 1, "#fff2a0");
  }
  if (day >= 4) { // 絵
    px(ctx, 76, 22, 16, 14, "#c99a6e"); px(ctx, 78, 24, 12, 10, "#ffe3ee");
    px(ctx, 81, 27, 4, 4, "#ff8fb1"); px(ctx, 85, 29, 3, 3, "#4cc38a");
  }
  if (day >= 5) { // OPEN の看板
    px(ctx, 40, 4, 22, 9, "#4a3a32");
    const c = scene.time === "night" ? "#ffd35c" : "#ff8fb1";
    // O P E N をドットで
    const letters = ["111.111.111.1..1", "1.1.1.1.1...11.1", "1.1.111.111.1.11", "1.1.1...1...1..1", "111.1...111.1..1"];
    letters.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === "1") px(ctx, 43 + i, 6 + j, 1, 1, c); });
  }
  // 奥のテーブルとお客さん（お客さんが来るほど増える）
  const seats = [[2, 48], [72, 50], [144, 48], [12, 48], [86, 50], [152, 48], [20, 48], [93, 50]];
  [[0, 55, 28], [70, 57, 30], [140, 55, 20]].forEach(([x, y, w]) => {
    px(ctx, x, y, w, 2, "#a87a52"); px(ctx, x + w / 2 - 1, y + 2, 2, 7, "#8a6040");
  });
  const mobs = Math.min(scene.mobs || 0, seats.length);
  for (let i = 0; i < mobs; i++) {
    const col = MOB_COLORS[i % MOB_COLORS.length];
    drawSprite(ctx, MOB, seats[i][0], seats[i][1], { h: col.h, c: col.c });
  }
  if (day >= 2) { // 観葉植物
    px(ctx, 148, 60, 8, 8, "#c97a52");
    [[150, 50], [147, 53], [153, 52], [149, 56], [154, 56], [151, 54]].forEach(([x, y]) => px(ctx, x, y, 3, 4, "#4cc38a"));
  }
  // ゆか
  px(ctx, 0, 66, W, 24, t.floor);
  // あいちゃん（手前なので2倍の大きさ）
  drawSprite(ctx, aichanRows(scene.aiFace || "normal"), 100, 14, null, 2);
  // お客さん
  if (scene.customer) {
    const look = scene.customer;
    if (look.memo) {
      px(ctx, 30, 22, 40, 44, "#a87a52");
      drawSprite(ctx, MEMO, 34, 28, null, 2);
    } else {
      drawSprite(ctx, personRows(look, scene.custFace || "normal"), 30, 14, { h: look.hair, c: look.shirt, a: look.shirt }, 2);
    }
  }
  // カウンター
  px(ctx, 0, 66, W, 4, "#c99a6e");
  px(ctx, 0, 70, W, 20, "#a87a52");
  for (let x = 6; x < W; x += 20) px(ctx, x, 73, 12, 14, "#b88a5e");
  px(ctx, 0, 70, W, 1, "#8a6040");
}

/* ---------- できあがりの絵 ---------- */
const FOOD = {
  flake: "#e8b25a", cream: "#fffaf0", pudding: "#ffd36b", choco: "#7a4a32", banana: "#ffe680",
  berry: "#ff8fa8", matcha: "#8fbf5a", hojicha: "#a8784a", coffee: "#3b2418", coffeeDrink: "#5a3424",
  pumpkin: "#ffb347", imo: "#b07ac0",
};
const ICE = { vanilla: "#fffaf0", choco: "#a9765a", matcha: "#b5d98a", hojicha: "#c9a07a", berry: "#ffc2d4", pumpkin: "#ffc36b", imo: "#c9a0d8" };
const SODA = { melon: "#5fd39a", cola: "#5a2e1e", berry: "#ff8fa8", blue: "#5ab8f0" };

function ellipseRow(ctx, cx, y, w, color) { px(ctx, cx - w / 2, y, w, 1, color); }

function drawTopItem(ctx, name, x, y) {
  // x は中心、y は下のはし
  const P = (dx, dy, w, h, c) => px(ctx, x + dx, y + dy, w, h, c);
  switch (name) {
    case "strawberry": P(-2, -5, 5, 1, "#4cc38a"); P(-2, -4, 5, 2, "#ff4f6d"); P(-1, -2, 3, 1, "#ff4f6d"); P(0, -1, 1, 1, "#ff4f6d"); P(-1, -3, 1, 1, "#ffe680"); P(1, -4, 1, 1, "#ffe680"); break;
    case "cherry": P(0, -7, 1, 3, "#4a7a3a"); P(1, -8, 1, 1, "#4a7a3a"); P(-1, -4, 3, 3, "#e0304a"); P(-1, -4, 1, 1, "#ff8fa8"); break;
    case "blueberry": P(-1, -3, 3, 3, "#4a5ab0"); P(0, -3, 1, 1, "#8f9ae0"); break;
    case "mint": P(-2, -3, 2, 2, "#4cc38a"); P(0, -4, 2, 2, "#36a070"); break;
    case "banana": P(-3, -2, 6, 2, "#ffe680"); P(-3, -2, 6, 1, "#fff2b8"); P(-3, -1, 1, 1, "#c9a040"); break;
    case "candle": P(0, -10, 1, 2, "#ffb347"); P(0, -11, 1, 1, "#ffe680"); P(-1, -8, 3, 8, "#9fd8ff"); P(-1, -6, 3, 1, "#ff8fb1"); P(-1, -3, 3, 1, "#ff8fb1"); break;
    case "flag": P(0, -12, 1, 12, "#c99a6e"); P(1, -12, 5, 4, "#ff4f6d"); P(2, -11, 2, 2, "#ffffff"); break;
    case "cookie": P(-2, -6, 5, 1, "#d9a05a"); P(-3, -5, 7, 3, "#d9a05a"); P(-2, -2, 5, 1, "#d9a05a"); P(-1, -5, 1, 1, "#7a4e30"); P(1, -4, 1, 1, "#7a4e30"); P(-2, -3, 1, 1, "#7a4e30"); break;
    case "wafer": for (let i = 0; i < 9; i++) P(-4 + i, -2 - i, 3, 2, i % 2 ? "#e8b25a" : "#f5d08a"); break;
    case "anko": P(-3, -3, 6, 3, "#6b3a3a"); P(-2, -4, 4, 1, "#6b3a3a"); P(-1, -3, 1, 1, "#8a5050"); break;
    case "dango": P(0, -13, 1, 13, "#c99a6e"); P(-2, -12, 5, 4, "#ffc2d4"); P(-2, -8, 5, 4, "#ffffff"); P(-2, -4, 5, 4, "#b5d98a"); break;
    case "ghost": P(-3, -8, 7, 6, "#ffffff"); P(-2, -9, 5, 1, "#ffffff"); P(-3, -2, 2, 1, "#ffffff"); P(1, -2, 2, 1, "#ffffff"); P(-1, -6, 1, 1, "#4a3a32"); P(1, -6, 1, 1, "#4a3a32"); P(0, -4, 1, 1, "#4a3a32"); break;
    case "butter": P(-3, -3, 6, 3, "#ffe680"); P(-3, -3, 6, 1, "#fff6c0"); break;
    case "sprinkle": [[-5, -2, "#ff4f6d"], [-2, -3, "#4cc38a"], [1, -2, "#7cc4f0"], [4, -3, "#ffd35c"], [-4, -4, "#9b8cf0"], [3, -5, "#ff8fb1"]].forEach(([dx, dy, c]) => P(dx, dy, 2, 1, c)); break;
    default: break;
  }
}

const BASE_ITEMS = { cream: [9, 5], pudding: [9, 7], ice: [10, 8] };

function drawBase(ctx, name, cx, bottom) {
  if (name === "cream") {
    ellipseRow(ctx, cx, bottom - 1, 10, "#f0e6d8"); ellipseRow(ctx, cx, bottom - 2, 10, "#fffaf0");
    ellipseRow(ctx, cx, bottom - 3, 8, "#fffaf0"); ellipseRow(ctx, cx, bottom - 4, 6, "#fffaf0"); px(ctx, cx, bottom - 5, 1, 1, "#fffaf0");
    return 4;
  }
  if (name === "pudding") {
    px(ctx, cx - 5, bottom - 5, 10, 5, "#ffd36b"); px(ctx, cx - 4, bottom - 7, 8, 2, "#a8642c"); px(ctx, cx - 5, bottom - 5, 10, 1, "#c98a3a");
    return 6;
  }
  if (name.startsWith("ice_")) {
    const c = ICE[name.slice(4)] || ICE.vanilla;
    ellipseRow(ctx, cx, bottom - 1, 10, c); ellipseRow(ctx, cx, bottom - 2, 10, c); ellipseRow(ctx, cx, bottom - 3, 10, c);
    ellipseRow(ctx, cx, bottom - 4, 10, c); ellipseRow(ctx, cx, bottom - 5, 8, c); ellipseRow(ctx, cx, bottom - 6, 6, c);
    px(ctx, cx - 3, bottom - 5, 2, 1, "#ffffff");
    return 5;
  }
  return 0;
}

function drawToppings(ctx, top, cx, surface) {
  const bases = top.filter((t) => t === "cream" || t === "pudding" || t.startsWith("ice_"));
  const smalls = top.filter((t) => !bases.includes(t));
  let y = surface;
  let puddingTop = null, baseW = 0;
  bases.forEach((b, i) => {
    const dx = bases.length > 1 && b.startsWith("ice_") && bases.filter((t) => t.startsWith("ice_")).length > 1 ? (i % 2 ? 4 : -4) : 0;
    const h = drawBase(ctx, b, cx + dx, y + (dx > 0 ? 0 : 0));
    if (b === "pudding") puddingTop = y - 7;
    if (dx <= 0) y -= h - 1;
    baseW = 10;
  });
  const spots = [[0, 0], [-6, 2], [6, 2], [-3, 0], [3, 0], [-8, 3], [8, 3], [0, -2]];
  let k = 0;
  smalls.forEach((s) => {
    if (s === "ears") {
      if (puddingTop !== null) { px(ctx, cx - 3, puddingTop - 4, 2, 4, "#ffffff"); px(ctx, cx + 1, puddingTop - 4, 2, 4, "#ffffff"); px(ctx, cx - 3, puddingTop - 3, 1, 2, "#ffb0c4"); px(ctx, cx + 2, puddingTop - 3, 1, 2, "#ffb0c4"); }
      return;
    }
    if (s === "choco") {
      for (let i = -4; i <= 4; i++) px(ctx, cx + i, y + (Math.abs(i) % 3) + 1, 1, 1, "#5a3424");
      return;
    }
    if (s === "sprinkle") { drawTopItem(ctx, s, cx, y + 3); return; }
    if (s === "candle") { drawTopItem(ctx, s, cx, y + 1); return; }
    const [dx, dy] = spots[(k++ + 1) % spots.length];
    drawTopItem(ctx, s, cx + dx, y + 2 + dy);
  });
  return { baseW };
}

/* spec: { c, size, layers, top, stack, soda, straws, side, syrup } */
function drawDish(canvas, spec) {
  const W = 56, H = 56;
  const ctx = setupCanvas(canvas, W, H);
  const cx = 26;
  const size = spec.size || 2;
  const top = spec.top || [];
  // テーブル
  px(ctx, 0, 50, W, 6, "#e8cfb4"); px(ctx, 0, 50, W, 1, "#d0b090");

  const glassLine = "#b8dbe8", glassHi = "#ffffff";
  const fillLayers = (rowsFn, bottomY, height) => {
    const layers = spec.layers || [];
    const total = layers.reduce((a, l) => a + l[1], 0) || 1;
    let y = bottomY;
    layers.forEach(([name, h]) => {
      const rows = Math.max(1, Math.round((h / total) * height));
      for (let r = 0; r < rows && y > bottomY - height; r++, y--) {
        const [x0, w] = rowsFn(y);
        px(ctx, x0, y, w, 1, FOOD[name] || "#ccc");
      }
    });
    return y;
  };

  if (spec.c === "parfait") {
    const h = [0, 13, 17, 22][size], w = [0, 14, 16, 18][size];
    const bottom = 44, rim = bottom - h;
    px(ctx, cx - 6, 48, 12, 2, glassLine); px(ctx, cx - 1, 44, 2, 4, glassLine);
    const rowAt = (y) => { const r = (y - rim) / h; const ww = Math.round(w - r * r * w * 0.55); return [cx - ww / 2, ww]; };
    for (let y = rim; y <= bottom; y++) { const [x0, ww] = rowAt(y); px(ctx, x0 - 1, y, 1, 1, glassLine); px(ctx, x0 + ww, y, 1, 1, glassLine); }
    fillLayers((y) => { const [x0, ww] = rowAt(y); return [x0, ww]; }, bottom - 1, h - 1);
    ellipseRow(ctx, cx, rim, w + 2, glassLine);
    px(ctx, cx - w / 2 + 1, rim + 2, 1, Math.max(2, h - 6), glassHi);
    drawToppings(ctx, top, cx, rim);
  } else if (spec.c === "soda") {
    const h = [0, 15, 20, 24][size], w = [0, 10, 12, 14][size];
    const bottom = 48, rim = bottom - h;
    px(ctx, cx - w / 2 - 1, rim, 1, h, glassLine); px(ctx, cx + w / 2, rim, 1, h, glassLine);
    px(ctx, cx - w / 2 - 1, bottom, w + 2, 2, glassLine);
    const sc = SODA[spec.soda] || SODA.melon;
    px(ctx, cx - w / 2, rim + 2, w, h - 2, sc);
    [[-3, 6], [2, 10], [-1, 14], [3, 4]].forEach(([dx, dy]) => { if (rim + dy < bottom - 1) px(ctx, cx + dx, rim + dy, 1, 1, "#ffffff"); });
    px(ctx, cx - w / 2 + 1, rim + 3, 1, h - 6, "rgba(255,255,255,.6)");
    const straws = spec.straws == null ? 1 : spec.straws;
    for (let i = 0; i < straws; i++) {
      const sx = cx + (i === 0 ? 3 : -4);
      for (let j = 0; j < 12; j++) px(ctx, sx + Math.floor(j / 3) * (i === 0 ? 1 : -1), rim + 6 - j, 1, 1, i === 0 ? "#ff4f6d" : "#7cc4f0");
    }
    drawToppings(ctx, top, cx, rim + 2);
  } else if (spec.c === "cup") {
    const h = [0, 13, 17, 20][size], w = [0, 14, 16, 18][size];
    const bottom = 48, rim = bottom - h;
    const rowAt = (y) => { const r = (y - rim) / h; const ww = Math.round(w - r * 4); return [cx - ww / 2, ww]; };
    for (let y = rim; y <= bottom; y++) { const [x0, ww] = rowAt(y); px(ctx, x0 - 1, y, 1, 1, glassLine); px(ctx, x0 + ww, y, 1, 1, glassLine); }
    fillLayers(rowAt, bottom, h - 1);
    // ふた
    ellipseRow(ctx, cx, rim, w + 4, glassLine);
    for (let i = 1; i <= 8; i++) ellipseRow(ctx, cx, rim - i, Math.max(2, w + 2 - i * i * 0.3), "rgba(184,219,232,.45)");
    drawToppings(ctx, top, cx, rim);
    px(ctx, cx + 4, rim - 14, 1, 10, "#ff4f6d");
  } else if (spec.c === "bowl") {
    const bottom = 48;
    for (let y = 0; y < 10; y++) { const ww = 34 - Math.round((y * y) / 6); px(ctx, cx - ww / 2, bottom - 10 + y, ww, 1, y === 0 ? "#c97a52" : "#e8584a"); }
    px(ctx, cx - 6, bottom, 12, 2, "#c94a3a");
    px(ctx, cx - 12, bottom - 6, 24, 1, "#ffd35c");
    const l = (spec.layers || []).slice(-1)[0];
    const c = l ? FOOD[l[0]] : "#fffaf0";
    for (let i = 0; i < 4; i++) ellipseRow(ctx, cx, bottom - 11 - i, 30 - i * 6, c);
    drawToppings(ctx, top, cx, bottom - 14);
  } else {
    // お皿
    const pw = [0, 30, 36, 44][size];
    const plateY = 46;
    ellipseRow(ctx, cx, plateY, pw, "#ffffff"); ellipseRow(ctx, cx, plateY + 1, pw - 2, "#e8e0d8"); ellipseRow(ctx, cx, plateY + 2, pw - 8, "#d8d0c8");
    let y = plateY;
    const scale = [0, 0.8, 1, 1.3][size];
    (spec.stack || []).forEach((item) => {
      if (item === "pancake" || item === "toast") {
        const w = Math.round((item === "toast" ? 20 : 24) * scale);
        const c1 = item === "toast" ? "#f0c060" : "#e8b25a", c2 = item === "toast" ? "#b8742c" : "#c98a3a";
        px(ctx, cx - w / 2, y - 4, w, 4, c1); px(ctx, cx - w / 2, y - 1, w, 1, c2); px(ctx, cx - w / 2 + 1, y - 4, w - 2, 1, "#f5d08a");
        y -= 4;
      } else {
        const hard = item === "pudding_hard", jelly = item === "jelly";
        const body = jelly ? "#ff8fa8" : hard ? "#f0b850" : "#ffe08a";
        const cap = jelly ? "#ffc2d4" : hard ? "#7a4220" : "#a8642c";
        const hh = Math.round(10 * scale), bw = Math.round(14 * scale), tw = Math.round(9 * scale);
        for (let r = 0; r < hh; r++) { const ww = Math.round(bw - ((bw - tw) * r) / hh); px(ctx, cx - ww / 2, y - 1 - r, ww, 1, r >= hh - 2 ? cap : body); }
        if (!hard && !jelly) { px(ctx, cx - bw / 2 - 1, y - 1, 1, 1, "#ffe08a"); px(ctx, cx + bw / 2, y - 1, 1, 1, "#ffe08a"); }
        if (jelly) px(ctx, cx - 3, y - hh + 2, 1, hh - 4, "#ffffff");
        y -= hh;
      }
    });
    if (spec.syrup) {
      ellipseRow(ctx, cx, y, 16, "#d08a20");
      [[-8, 0], [-5, 2], [6, 1], [9, 3]].forEach(([dx, dd]) => px(ctx, cx + dx, y + 1, 1, 3 + dd, "#d08a20"));
    }
    drawToppings(ctx, top, cx, y);
  }
  if (spec.c !== "plate" && spec.syrup) {
    px(ctx, cx - 3, 30, 1, 10, "#d08a20"); px(ctx, cx + 2, 32, 1, 8, "#d08a20");
  }
  // そえもの
  if (spec.side === "honey") {
    ellipseRow(ctx, 48, 47, 10, "#ffffff"); ellipseRow(ctx, 48, 46, 6, "#d08a20"); ellipseRow(ctx, 48, 48, 8, "#d8d0c8");
  }
  const spoons = { spoons1: 1, spoons2: 2, spoons4: 4 }[spec.side];
  if (spoons > 1) {
    // 取り皿（分けて食べる人数ぶん重ねる）
    for (let i = 0; i < Math.min(spoons, 3); i++) { ellipseRow(ctx, 6, 48 - i, 10, "#ffffff"); ellipseRow(ctx, 6, 49 - i, 8, "#d8d0c8"); }
  }
  if (spec.side === "kidspoon") {
    // 子ども用の小さいスプーン
    px(ctx, 46, 41, 2, 2, "#c8c8d0"); px(ctx, 46, 43, 1, 5, "#ff8fb1");
  }
  if (spoons) {
    for (let i = 0; i < spoons; i++) {
      const x = 44 + i * 3;
      px(ctx, x, 36, 2, 3, "#c8c8d0"); px(ctx, x, 39, 1, 10, "#c8c8d0");
    }
  }
}
