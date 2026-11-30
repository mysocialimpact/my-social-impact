/* Fun Police: World of Wonder. All positions use a 600 by 480 logical street. */
(() => {
  "use strict";
  const el = (id) => document.getElementById(id);
  const canvas = el("world"),
    ctx = canvas.getContext("2d", { alpha: false });
  const sound = window.WonderSound,
    cabinet = el("cabinet");
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const pad = (n, len = 6) => String(n).padStart(len, "0");
  const inspectors = [
    "clipboard inspector",
    "bowler-hatted inspector",
    "paperwork clerk",
    "rulebook officer",
    "magnifying-glass inspector",
    "clipboard marshal",
  ];
  const revellers = [
    "dancing nun",
    "flower-crowned guitarist",
    "brass musician",
    "painter",
    "peacock dancer",
    "disco dancer",
  ];
  const remarks = [
    "Approved to groove!",
    "Beat permitted!",
    "Paper jam!",
    "Rulebook remix!",
    "Time to boogie!",
    "Stamp of joy!",
  ];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const keys = new Set(),
    aim = { x: 300, y: 270, active: false };
  const impactFill = el("impactMeter").firstElementChild;

  const stories = window.WonderStories;
  const muzzle = { x: 300, y: 436 };
  const maxAngle = (68 * Math.PI) / 180;
  const levels = {
    easy: {
      start: [34, 33, 31, 29, 27],
      gain: [12, 8, 5, 4, 3],
      escape: [6, 7, 8, 9, 10],
      friend: [8, 9, 10, 12, 14],
      tempo: 0.88,
    },
    hard: {
      start: [34, 33, 32, 31, 30],
      gain: [10, 7, 5, 4, 3],
      escape: [8, 9, 10, 11, 12],
      friend: [12, 13, 14, 15, 16],
      tempo: 1.04,
    },
  };
  const best = { easy: 0, hard: 0 };
  let mode = "title",
    sheet = "",
    pausedMode = "play",
    helpReturn = "title",
    difficulty = "easy";
  let time = 0,
    last = 0,
    seenInput = false,
    muted = false;
  let actors = [],
    fx = [],
    projectiles = [],
    serial = 0,
    chosen = null,
    run,
    level;
  let angle = 0,
    desiredAngle = 0,
    guide = 0,
    notice = "",
    noticeTime = 0,
    lastHud = "",
    lastRendered = "",
    ratio = 1;
  const fmtTime = (seconds) => {
    const tenths = Math.floor(Math.max(0, seconds) * 10);
    return (
      Math.floor(tenths / 600) +
      ":" +
      pad(Math.floor(tenths / 10) % 60, 2) +
      "." +
      (tenths % 10)
    );
  };
  function updateBests(values) {
    for (const key of ["easy", "hard"]) {
      if (Number.isSafeInteger(values?.[key]) && values[key] >= 0)
        best[key] = Math.max(best[key], values[key]);
    }
    if (run) {
      refresh();
      if (["summary", "win", "over"].includes(mode)) resultSheet(mode, false);
    }
  }
  const storageKey = (key) => "wonder-parade-v2-best-" + key;
  try {
    updateBests({
      easy: Number(localStorage.getItem(storageKey("easy"))),
      hard: Number(localStorage.getItem(storageKey("hard"))),
    });
    muted = localStorage.getItem("wonder-parade-muted") === "true";
  } catch {}
  window.addEventListener("wonder-bests", (e) => updateBests(e.detail));
  window.addEventListener("storage", (e) => {
    for (const key of ["easy", "hard"])
      if (e.key === storageKey(key)) updateBests({ [key]: Number(e.newValue) });
  });
  function save(key, value) {
    try {
      localStorage.setItem("wonder-parade-" + key, String(value));
    } catch {}
  }
  function saveBest() {
    if (run.score <= best[difficulty]) return;
    try {
      const previous =
        Number(localStorage.getItem(storageKey(difficulty))) || 0;
      best[difficulty] = Math.max(previous, run.score);
      localStorage.setItem(storageKey(difficulty), String(best[difficulty]));
    } catch {
      best[difficulty] = run.score;
    }
    window.dispatchEvent(
      new CustomEvent("wonder-best", {
        detail: { difficulty, score: best[difficulty] },
      }),
    );
  }
  function setMode(next) {
    mode = next;
    cabinet.dataset.mode = next;
    cabinet.dataset.difficulty = difficulty;
    keys.clear();
    const active = next === "play" || next === "celebrate";
    el("cover").hidden = next !== "title";
    el("hud").hidden = !active;
    el("pause").hidden = !active;
    el("help").hidden = next !== "title" && !active;
    el("sheet").hidden = active || next === "title";
    el("fire").hidden = next !== "play" || difficulty !== "hard";
    lastHud = "";
    refresh();
  }
  function selectMode(value) {
    if (mode !== "title") return;
    difficulty = value;
    cabinet.dataset.difficulty = value;
    for (const k of ["easy", "hard"])
      el(k).setAttribute("aria-pressed", String(k === value));
    el("difficultyLabel").textContent = value;
    lastHud = "";
    refresh();
  }
  function reportInput(event) {
    if (!seenInput && event?.isTrusted) {
      seenInput = true;
      window.dispatchEvent(new CustomEvent("wonder-played"));
    }
  }
  function speak(text) {
    el("live").textContent = text;
  }
  function message(text, duration = 1.65) {
    notice = text;
    noticeTime = duration;
    speak(text);
  }
  function soundButton() {
    el("sound").setAttribute(
      "aria-label",
      muted ? "Enable sound" : "Mute sound",
    );
    el("sound").setAttribute("aria-pressed", String(muted));
    el("sound").title = (muted ? "Enable" : "Mute") + " sound (M)";
    el("speakerWaves").setAttribute(
      "d",
      muted ? "m16 9 5 6m0-6-5 6" : "M15 8q4 4 0 8m3-11q7 7 0 14",
    );
    sound.enable(!muted);
  }
  function toggleSound() {
    muted = !muted;
    save("muted", muted);
    soundButton();
    if (!muted && ["play", "celebrate"].includes(mode)) sound.wake();
  }
  function decorate(type, x, y, life, text) {
    fx.push({
      type,
      x,
      y,
      age: 0,
      life,
      seed: Math.floor(random(0, 65535)),
      text,
    });
  }
  function project(a) {
    const d = a.depth;
    // The shopfronts and pavement converge at (300, 183).
    a.y = 202 + 242 * d ** 1.58;
    const width = Math.min(310, (a.y - 183) * 1.61);
    const sway =
      Math.sin(time * a.tempo + a.phase) *
      (a.kind === "good" ? 10 : a.variant === 4 ? 17 : 6);
    a.x = clamp(300 + a.lane * width + sway, 26, 574);
    a.s = 0.39 + 1.25 * d ** 1.13;
    a.urgent = a.kind === "cop" && d > 0.81;
  }
  function addPerson(kind, lane, depth, variant = Math.floor(random(0, 6))) {
    const a = {
      id: ++serial,
      kind,
      variant,
      lane,
      depth,
      phase: random(0, Math.PI * 2),
      tempo: random(0.85, 1.75),
      speed: random(0.041, 0.072),
      age: 0,
      role: "",
      returned: false,
      dir: Math.random() < 0.5 ? -1 : 1,
      joy: 0,
      flinch: 0,
      hold: 0,
      urgent: false,
    };
    project(a);
    actors.push(a);
    return a;
  }
  const tuning = (key) => levels[difficulty][key][run.stage - 1];
  const story = () => stories[run.stage - 1];
  function newRun() {
    serial = 0;
    actors = [];
    seenInput = false;
    run = {
      stage: 1,
      score: 0,
      look: 0.06,
      totalTime: 0,
      totalTurns: 0,
    };
    setupLevel();
  }
  function setupLevel() {
    const i = run.stage - 1;
    level = {
      elapsed: 0,
      startScore: run.score,
      impact: tuning("start"),
      work: 0,
      count: 0,
      leaks: 0,
      friends: 0,
      shots: 0,
      accurate: 0,
      chain: 0,
      bestChain: 0,
      cowCaught: false,
      chainTime: 0,
      spawn: 1.05,
      goodSpawn: 3.3,
      cowIn: 5.7,
      boost: 0,
      ready: false,
      celebrate: 0,
      fireIn: 0,
      wave: 0,
      event: null,
      block: 0,
      protect: 0,
      dispatcher: 0,
      care: 0,
      speed: 0,
      love: 0,
      loveCount: 0,
    };
    fx = [];
    projectiles = [];
    chosen = null;
    notice = "";
    noticeTime = 0;
    angle = desiredAngle = 0;
    guide = 0;
    Object.assign(aim, { x: 300, y: 263, active: false });
    const lateHard = difficulty === "hard" && run.stage >= 4;
    const returning = actors
      .filter((a) => a.joined)
      .slice(-Math.min(lateHard ? 2 : 3, i));
    actors = [];
    returning.forEach((a, j) => {
      a.role = "ally";
      a.returned = true;
      a.lane = [-0.96, 0.94, -0.51][j];
      a.depth = 0.46 + j * 0.055;
      a.age = 0;
      a.hold = 0;
      a.joy = 0.55;
      a.flinch = 0;
      a.dir = j % 2 ? -1 : 1;
      project(a);
      actors.push(a);
    });
    const opening = addPerson("cop", -0.32, 0.71, 0);
    opening.role = "taper";
    opening.tapeIn = 2.3;
    addPerson("cop", 0.68, 0.45, 1);
    addPerson("good", -0.83, 0.61, 1);
    const steward = addPerson("good", 0.86, 0.57, 3);
    steward.role = "steward";
    steward.speed = 0.033;
    addPerson("good", 0.04, 0.27, (i + 2) % 6);
    for (let n = 0; n < i - (lateHard ? 1 : 0); n++)
      addPerson(
        "cop",
        [-0.7, 0.29, 0.92, -0.12][n],
        0.28 + 0.075 * n,
        (n + i + 1) % 6,
      );
    for (let n = 0; n < Math.floor((i + 1) / 2); n++)
      addPerson("good", [-0.41, 0.49][n], 0.42 + 0.14 * n, (i + n) % 6);
    sortActors();
  }
  function sortActors() {
    actors.sort((a, b) => a.y - b.y);
  }
  const lanes = [
    -0.71, 0.34, 0.85, -0.15, -0.9, 0.57, 0.05, -0.44, 0.72, -0.58,
  ];
  function spawnCop() {
    const n = level.wave++,
      lane = lanes[n % lanes.length] + random(-0.09, 0.09);
    const depth = n % 5 === 3 ? random(0.36, 0.53) : random(0.16, 0.29);
    const a = addPerson("cop", lane, depth, (n + 2) % 6);
    if (n % 4 === 2) {
      a.role = "taper";
      a.tapeIn = random(1.7, 2.8);
    }
    // Couriers, meanderers and stragglers have different approach speeds.
    a.speed *= [1.18, 0.86, 1.3, 0.96, 1.08][n % 5];
  }
  function spawnCow() {
    const dir = level.wave % 2 ? 1 : -1;
    actors.push({
      id: ++serial,
      kind: "cow",
      variant: 0,
      x: dir > 0 ? -50 : 650,
      y: 159,
      s: 1.06,
      phase: random(0, 6),
      dir,
      age: 0,
      joy: 0,
      flinch: 0,
      urgent: false,
    });
    message(
      difficulty === "hard"
        ? "Pink cow! Aim a colour pulse to catch"
        : "Pink cow! Tap to catch",
      1.8,
    );
  }
  function playLevel() {
    setMode("play");
    canvas.focus({ preventScroll: true });
    sound.wake();
    sound.effect("start");
    last = 0;
    message(
      run.stage === 1
        ? "Stop red tape · Spare green stewards"
        : story().returning,
      3.4,
    );
  }
  function start() {
    newRun();
    sound.reset();
    playLevel();
  }
  function nextLevel() {
    run.stage++;
    setupLevel();
    playLevel();
  }
  function incident(type, workDelta) {
    level.event = { type, age: 0 };
    level.work = clamp(level.work + workDelta, 0, 1);
  }
  function streetScore() {
    // Restoring the same lost progress twice cannot farm new points.
    const kept = Math.max(0, level.impact - tuning("start"));
    run.score =
      level.startScore +
      kept * (6 + run.stage) +
      level.bestChain * 18 +
      (level.cowCaught ? 250 : 0);
  }
  function changeImpact(amount) {
    if (level.ready || mode !== "play") return;
    level.impact = clamp(level.impact + amount, 0, 100);
    streetScore();
    if (level.impact === 0) {
      finish();
      return;
    }
    if (level.impact === 100) {
      level.ready = true;
      sound.effect("ready");
      speak(
        "Love Bomb ready! Press Space or tap the heart to spread the love!",
      );
    }
  }
  function turn(a, fromLove = false) {
    const cutTape = a.role === "taper";
    a.kind = "good";
    a.role = "ally";
    a.joined = true;
    a.joy = 1;
    a.hold = 0.8;
    a.urgent = false;
    a.dir = a.x < 300 ? -1 : 1;
    decorate("transform", a.x, a.y - 45 * a.s, 0.9);
    level.count++;
    run.totalTurns++;
    if (fromLove) return;
    level.chain = Math.min(8, level.chainTime > 0 ? level.chain + 1 : 1);
    level.chainTime = 2.8;
    level.bestChain = Math.max(level.bestChain, level.chain);
    const timelyCut =
      difficulty === "hard" &&
      cutTape &&
      level.block > 0 &&
      level.dispatcher === a.id;
    const gain = tuning("gain") + (timelyCut ? 2 : 0);
    const previousScore = run.score;
    incident("hit", (gain / (100 - tuning("start"))) * (cutTape ? 1.08 : 0.97));
    if (cutTape && (level.block <= 0 || level.dispatcher === a.id)) {
      level.block = 0;
      level.protect = 3;
      message(
        timelyCut
          ? "Tape cut in time · +" + gain + "% impact"
          : "Red tape lifted · " + story().hit,
        1.6,
      );
    } else if (level.count === 1 || level.count % 3 === 0)
      message(story().hit, 1.35);
    changeImpact(gain);
    decorate(
      "label",
      a.x,
      a.y - 80 * a.s,
      1,
      level.chain > 1
        ? (run.score > previousScore
            ? "+" + (run.score - previousScore)
            : "+" + gain + "%") +
            "  ×" +
            level.chain
        : remarks[a.variant],
    );
  }
  function misfire(a, x, y) {
    if (a.flinch > 0.73 || a.joy > 0.65) return;
    level.friends++;
    level.chain = 0;
    level.chainTime = 0;
    a.flinch = 1;
    const steward = a.role === "steward";
    if (steward) {
      level.protect = 0;
      level.block = 4.7;
      level.dispatcher = 0;
    }
    a.hold = steward ? 3 : 1.1;
    incident("misfire", (-tuning("friend") / (100 - tuning("start"))) * 1.35);
    decorate("oops", x, y, 0.55);
    decorate("label", x, y - 18, 1, steward ? "Steward on duty!" : "Friend!");
    message(
      steward ? "Steward interrupted · Crossing closed" : story().misfire,
      1.55,
    );
    sound.effect("oops");
    changeImpact(-tuning("friend"));
  }
  function catchCow(a) {
    actors = actors.filter((b) => b !== a);
    decorate("cow", a.x, a.y - 30 * a.s, 1.22);
    level.boost = 8;
    const firstCatch = !level.cowCaught;
    level.cowCaught = true;
    streetScore();
    message("MOOOOOO!  MOO-ZOOKA" + (firstCatch ? " +250" : ""), 1.9);
    sound.effect("cow");
  }
  function centre(a) {
    return { x: a.x, y: a.y - (a.kind === "cow" ? 29 : 43) * a.s };
  }
  function selectNext() {
    if (difficulty !== "easy" || level.ready) return;
    const targets = [...actors].filter((a) => a.x > 4 && a.x < 596).reverse();
    if (!targets.length) return;
    const idx = targets.findIndex((a) => a.id === chosen),
      target = targets[(idx + 1) % targets.length];
    chosen = target.id;
    Object.assign(aim, centre(target), { active: true });
    speak(
      target.kind === "cow"
        ? "Pink cow"
        : target.role === "steward"
          ? "Friendly clipboard steward"
          : (target.kind === "cop" ? inspectors : revellers)[target.variant],
    );
  }
  function targetAt(x, y, touch) {
    const padding = touch ? 5 : 1.5;
    for (let i = actors.length - 1; i >= 0; i--) {
      const a = actors[i],
        c = centre(a),
        cow = a.kind === "cow";
      if (
        Math.abs(x - c.x) <= (cow ? 44 : 22) * a.s + padding &&
        Math.abs(y - c.y) <= (cow ? 30 : 39) * a.s + padding
      )
        return a;
    }
    return null;
  }
  function addFinaleInspectors() {
    const n = actors.filter((a) => a.kind === "cop").length;
    if (n < 2) addPerson("cop", -0.67, 0.48, 3);
    if (!n) addPerson("cop", 0.66, 0.46, 4);
    sortActors();
    projectiles = [];
  }
  function resolveShot(target, x, y, powered) {
    if (level.ready || mode !== "play") return;
    if (target?.kind === "cow") {
      level.accurate++;
      catchCow(target);
      chosen = null;
      refresh();
      return;
    }
    if (target?.kind === "good") {
      misfire(target, x, y);
      refresh();
      return;
    }
    let hits = 0;
    for (const a of actors) {
      if (a.kind !== "cop") continue;
      const c = centre(a);
      if (a === target || (powered && Math.hypot(c.x - x, c.y - y) < 63)) {
        turn(a);
        hits++;
      }
    }
    if (hits) {
      level.accurate++;
      sound.effect("transform", Math.max(1, level.chain));
      chosen = null;
    }
    if (level.ready) addFinaleInspectors();
    refresh();
  }
  function steer(value) {
    desiredAngle = clamp(value, -maxAngle, maxAngle);
    guide = 1;
  }
  function pointAim(p) {
    chosen = null;
    if (difficulty === "hard")
      steer(Math.atan2(p.x - muzzle.x, Math.max(0.01, muzzle.y - p.y)));
    else Object.assign(aim, p, { active: true });
  }
  function fire(event, keyboard = false) {
    if (mode !== "play" || level.ready || level.fireIn > 0) return;
    reportInput(event);
    level.shots++;
    const powered = level.boost > 0;
    sound.effect(powered ? "wide" : "fire");
    if (difficulty === "hard") {
      const speed = powered ? 555 : 490;
      projectiles.push({
        x: muzzle.x,
        y: muzzle.y,
        vx: Math.sin(angle) * speed,
        vy: -Math.cos(angle) * speed,
        powered,
      });
      level.fireIn = powered ? 0.18 : 0.26;
      guide = 0.38;
    } else {
      level.fireIn = 0.14;
      const selected =
        keyboard && chosen !== null
          ? actors.find((a) => a.id === chosen)
          : null;
      decorate(powered ? "boost" : "shot", aim.x, aim.y, powered ? 0.48 : 0.29);
      resolveShot(
        selected || targetAt(aim.x, aim.y, event.pointerType === "touch"),
        aim.x,
        aim.y,
        powered,
      );
    }
  }
  // Find time of first contact on this step against a character's head, coat
  // or legs. Sweeping the complete segment prevents tunnelling on slow frames.
  const personParts = [
    [0, -59, 12, 14],
    [0, -34, 17, 16],
    [-7, -12, 6, 12],
    [7, -12, 6, 12],
  ];
  const cowParts = [
    [3, -26, 31, 19],
    [-29, -35, 17, 16],
  ];
  function contact(shot, dx, dy, a) {
    let first = Infinity;
    for (const [lx, ly, rx, ry] of a.kind === "cow" ? cowParts : personParts) {
      const mirror = a.kind === "cow" && a.dir > 0 ? -1 : 1;
      const width = rx * a.s + 2,
        height = ry * a.s + 2;
      const x = (shot.x - a.x - lx * a.s * mirror) / width,
        y = (shot.y - a.y - ly * a.s) / height;
      const vx = dx / width,
        vy = dy / height;
      const A = vx * vx + vy * vy,
        B = x * vx + y * vy,
        C = x * x + y * y - 1;
      if (C <= 0) return 0;
      const discriminant = B * B - A * C;
      if (A > 0 && discriminant >= 0) {
        const t = (-B - Math.sqrt(discriminant)) / A;
        if (t >= 0 && t <= 1) first = Math.min(first, t);
      }
    }
    return first;
  }
  function advanceProjectiles(dt) {
    // In a tie the nearer actor (painted last) takes the contact.
    for (const shot of [...projectiles]) {
      if (level.ready || mode !== "play") break;
      const dx = shot.vx * dt,
        dy = shot.vy * dt;
      let first = Infinity,
        hit = null;
      for (let i = actors.length - 1; i >= 0; i--) {
        const a = actors[i],
          t = contact(shot, dx, dy, a);
        if (t < first) {
          first = t;
          hit = a;
        }
      }
      if (hit) {
        shot.x += dx * first;
        shot.y += dy * first;
        shot.done = true;
        resolveShot(hit, shot.x, shot.y, shot.powered);
      } else {
        shot.x += dx;
        shot.y += dy;
        if (shot.x < 0 || shot.x > 600 || shot.y < 0) {
          shot.done = true;
        }
      }
    }
    projectiles = projectiles.filter((p) => !p.done);
  }
  function love(event) {
    if (mode !== "play" || !level.ready) return;
    reportInput(event);
    const cops = actors.filter((a) => a.kind === "cop");
    level.loveCount = cops.length;
    level.love = 350 + run.stage * 60 + cops.length * 75;
    // Care is worth several times the maximum time reward. The clock keeps
    // ticking while the heart is ready, then stops on deliberate activation.
    level.care = Math.max(
      0,
      850 + run.stage * 100 - level.friends * 235 - level.leaks * 180,
    );
    const par =
      [28, 34, 40, 47, 54][run.stage - 1] + (difficulty === "hard" ? 8 : 0);
    level.speed = Math.round(200 * clamp(1 - level.elapsed / (par * 2), 0, 1));
    cops.forEach((a) => turn(a, true));
    level.work = clamp(level.work + 0.018 * cops.length, 1 / story().goal, 1);
    level.block = 0;
    level.protect = 5;
    run.score += level.love + level.care + level.speed;
    run.totalTime += level.elapsed;
    level.celebrate = 0;
    level.boost = 0;
    level.ready = false;
    projectiles = [];
    chosen = null;
    aim.active = false;
    decorate("love", 300, 257, 4.8);
    el("bonus").textContent =
      "+" +
      level.love +
      " Love · " +
      cops.length +
      (cops.length === 1 ? " official" : " officials") +
      " joined the dance";
    setMode("celebrate");
    saveBest();
    sound.effect("love");
    speak("Everybody dance! " + el("bonus").textContent);
    canvas.focus({ preventScroll: true });
  }
  function stats(items) {
    return (
      '<dl class="result-stats">' +
      items
        .map(
          ([label, value]) =>
            "<div><dt>" + label + "</dt><dd>" + value + "</dd></div>",
        )
        .join("") +
      "</dl>"
    );
  }
  function outcome() {
    const units = Math.round(story().goal * level.work);
    return units + " / " + story().goal + " " + story().units;
  }
  function resultSheet(kind, focus = true) {
    const win = kind === "win",
      over = kind === "over",
      campaign = win || over;
    sheet = kind;
    const title = win
      ? "Congratulations!"
      : over
        ? "Game Over"
        : "Level " + run.stage + " complete";
    el("sheetTitle").textContent = title;
    let lead = over
      ? "Impact reached zero in " + story().place + "."
      : story().outcome;
    lead += " <b>" + outcome() + "</b>.";
    if (win)
      lead +=
        " Across five streets, " +
        run.totalTurns +
        " people joined the parade.";
    const rows = [
      [
        "Transformed",
        level.loveCount
          ? level.count + " (" + level.loveCount + " ♥)"
          : level.count,
      ],
      [
        "Accuracy",
        (level.shots ? Math.round((100 * level.accurate) / level.shots) : 0) +
          "% · " +
          level.accurate +
          "/" +
          level.shots,
      ],
      ["Escaped", level.leaks],
      ["Friendly hits", level.friends],
      [over ? "Level time" : "Time to Love Bomb", fmtTime(level.elapsed)],
    ];
    if (!over)
      rows.push(
        ["Care bonus", "+" + level.care],
        ["Speed bonus", "+" + level.speed],
        ["Love bonus", "+" + level.love],
        ["Level score", run.score - level.startScore],
      );
    if (campaign)
      rows.push(
        ["Total time", fmtTime(run.totalTime + (over ? level.elapsed : 0))],
        ["Total score", run.score],
      );
    const recordLabel = (difficulty === "easy" ? "Easy" : "Hard") + " best";
    el("sheetBody").innerHTML =
      '<p class="result-story">' +
      lead +
      "</p>" +
      stats(rows) +
      '<p class="result-score">' +
      (campaign ? "" : "Run total <b>" + run.score + "</b> · ") +
      recordLabel +
      " <b>" +
      best[difficulty] +
      "</b></p>";
    el("continue").textContent = campaign ? "Play again" : "Next level";
    el("restart").textContent = "Change difficulty";
    el("restart").hidden = !campaign;
    setMode(kind);
    if (focus) {
      speak(title + ". " + el("sheetBody").textContent);
      el("continue").focus({ preventScroll: true });
    }
  }
  function finish() {
    if (mode !== "play") return;
    projectiles = [];
    level.boost = 0;
    level.ready = false;
    sound.effect("over");
    saveBest();
    resultSheet("over");
  }
  function modal(kind) {
    sheet = kind;
    const help = kind === "help";
    el("sheetTitle").textContent = help ? "How to play" : "Parade paused";
    const controls =
      difficulty === "easy"
        ? "Tap officials. Arrows aim, X cycles people, F or Enter fires."
        : "Mouse aims, click fires. Touch or drag to steer, then tap Fire. A/D or ←/→ steer, F or Enter fires.";
    el("sheetBody").innerHTML =
      "<p><b>" +
      (mode === "title" ? "Five streets, one festival." : story().place + ".") +
      "</b> " +
      (mode === "title"
        ? "Turn red tape into joy across five levels."
        : story().opening) +
      "</p><p>" +
      controls +
      "</p><p>Spare green stewards. Escapes and friendly hits cost impact and points. Zero ends the run.</p><p>Catch the cow for a boost. At 100%, press Space or tap the heart. Care earns the largest bonus.</p>";
    el("continue").textContent = help ? "Got it" : "Resume parade";
    el("restart").hidden = help;
    el("restart").textContent = "Restart run";
    setMode("pause");
    el("continue").focus({ preventScroll: true });
  }
  function pause() {
    if (!["play", "celebrate"].includes(mode)) return;
    pausedMode = mode;
    sound.silence();
    last = 0;
    modal("pause");
  }
  function help() {
    if (!["title", "play", "celebrate"].includes(mode)) return;
    helpReturn = mode;
    if (mode !== "title") pausedMode = mode;
    sound.silence();
    modal("help");
  }
  function resume() {
    if (mode === "summary") {
      nextLevel();
      return;
    }
    if (mode === "over" || mode === "win") {
      start();
      return;
    }
    const next = sheet === "help" ? helpReturn : pausedMode;
    setMode(next);
    last = 0;
    if (next === "title") el("primary").focus({ preventScroll: true });
    else {
      canvas.focus({ preventScroll: true });
      sound.wake();
    }
  }
  function secondary() {
    if (mode === "pause") {
      start();
      return;
    }
    setMode("title");
    selectMode(difficulty);
    el(difficulty).focus({ preventScroll: true });
  }
  function refresh() {
    if (!run || !level) return;
    const active = mode === "play" || mode === "celebrate",
      msg = mode === "play" && !level.ready && noticeTime > 0 ? notice : "";
    const secs = mode === "play" ? Math.ceil(level.boost) : 0;
    const tm = fmtTime(level.elapsed);
    const key = [
      mode,
      difficulty,
      best[difficulty],
      run.stage,
      run.score,
      level.impact,
      level.leaks,
      level.ready,
      secs,
      tm,
      msg,
    ].join("|");
    if (key === lastHud) return;
    lastHud = key;
    el("score").textContent = pad(run.score);
    el("best").textContent = pad(best[difficulty]);
    el("bestHud").textContent = pad(best[difficulty]);
    el("time").textContent = tm;
    el("stage").textContent = run.stage + "/5";
    el("levelTitle").textContent = story().place;
    el("strikes").textContent = String(level.leaks);
    el("strikes").classList.toggle("danger", level.impact <= 15);
    el("impactValue").textContent = level.impact + "%";
    impactFill.style.width = level.impact + "%";
    el("impactMeter").setAttribute("aria-valuenow", String(level.impact));
    el("love").toggleAttribute("data-charged", level.ready);
    el("love").setAttribute("aria-disabled", String(!level.ready));
    el("love").setAttribute(
      "aria-label",
      level.ready
        ? "Activate Love Bomb"
        : "Love Bomb charging, " + level.impact + " percent",
    );
    el("ready").hidden = !(mode === "play" && level.ready);
    el("celebration").hidden = mode !== "celebrate";
    el("power").hidden = !secs;
    el("power").textContent = "MOO-ZOOKA  ·  " + secs + "s";
    el("message").hidden = !active || !msg;
    el("message").textContent = msg;
  }
  function crossing() {
    return {
      x: 300,
      y: 313,
      state:
        level.block > 0 ? "blocked" : level.protect > 0 ? "protected" : "open",
    };
  }
  function stepActors(dt, dancing) {
    level.block = Math.max(0, level.block - dt);
    level.protect = Math.max(0, level.protect - dt);
    for (const a of actors) {
      a.joy = Math.max(0, a.joy - dt * 0.68);
      a.flinch = Math.max(0, a.flinch - dt * 1.8);
      if (dancing || level.ready) continue;
      a.age += dt;
      if (a.kind === "cow") {
        a.x += a.dir * 76 * dt;
        a.y = 151 + Math.sin(a.age * 2.5 + a.phase) * 12;
        if (a.age > 9.25) a.gone = true;
        continue;
      }
      a.hold = Math.max(0, a.hold - dt);
      if (a.role === "taper" && a.age >= a.tapeIn && !a.threw) {
        a.threw = true;
        level.block = 3.5;
        level.protect = 0;
        level.dispatcher = a.id;
        message("Tape clerk blocks the crossing", 1.35);
      }
      if (
        a.role === "steward" &&
        !a.hold &&
        a.age > 2 &&
        level.block < 0.1 &&
        level.protect <= 0
      ) {
        level.protect = 4.7;
      }
      const i = run.stage - 1,
        tempo =
          levels[difficulty].tempo *
          (1 + (difficulty === "hard" ? 0.125 : 0.16) * i);
      if (!a.hold) {
        const queued =
          a.kind === "good" &&
          a.role !== "steward" &&
          level.block > 0 &&
          a.y > 268 &&
          a.y < 320;
        const stride =
          a.kind === "cop"
            ? tempo
            : queued
              ? 0.11
              : level.protect > 0
                ? 0.88
                : 0.71;
        a.depth += dt * a.speed * stride;
        if (a.kind === "good" && !queued)
          a.lane += a.dir * dt * (a.returned ? 0.065 : a.joined ? 0.19 : 0.037);
        if (a.kind === "cop" && (a.variant === 2 || a.variant === 4))
          a.lane += a.dir * dt * (0.021 + i * 0.004);
      }
      project(a);
      if (a.depth >= 1 || Math.abs(a.lane) > 1.21) {
        a.gone = true;
        if (a.kind === "cop") {
          level.leaks++;
          level.chain = 0;
          level.chainTime = 0;
          incident(
            "leak",
            (-tuning("escape") / (100 - tuning("start"))) * 1.18,
          );
          message(story().leak + "  −" + tuning("escape") + "%", 1.55);
          sound.effect("citation");
          changeImpact(-tuning("escape"));
          if (mode !== "play") return;
        } else if (a.returned && level.protect > 0) {
          level.work = clamp(level.work + 0.035, 0, 1);
          message("Returning ally delivers supplies", 1.1);
        }
      }
    }
    actors = actors.filter((a) => !a.gone);
    sortActors();
  }
  function updateAim(dt) {
    const dx =
      Number(keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    if (difficulty === "hard") {
      if (dx) steer(angle + dx * dt * 1.28);
      // The mount has a finite traverse rate. Fire samples its present angle,
      // including when a pointer has just jumped to the far side of the road.
      const traverse = 3.6 * dt;
      angle += clamp(desiredAngle - angle, -traverse, traverse);
      Object.assign(aim, {
        active: true,
        x: muzzle.x + Math.sin(angle) * 250,
        y: muzzle.y - Math.cos(angle) * 250,
      });
      return;
    }
    const dy =
      Number(keys.has("ArrowDown") || keys.has("KeyS")) -
      Number(keys.has("ArrowUp") || keys.has("KeyW"));
    if (dx || dy) {
      chosen = null;
      aim.active = true;
      const speed = (dx && dy ? 178 : 247) * dt;
      aim.x = clamp(aim.x + dx * speed, 4, 596);
      aim.y = clamp(aim.y + dy * speed, 48, 446);
    }
    if (chosen !== null) {
      const a = actors.find((a) => a.id === chosen);
      if (a) Object.assign(aim, centre(a));
      else chosen = null;
    }
  }
  function step(dt) {
    const dancing = mode === "celebrate";
    run.look +=
      ((dancing
        ? 1
        : Math.min(1, level.impact / 100 + 0.025 * (run.stage - 1))) -
        run.look) *
      Math.min(1, dt * 2.35);
    sound.tick(dt, run.look, dancing);
    noticeTime -= dt;
    guide = Math.max(0, guide - dt * 1.1);
    fx.forEach((f) => (f.age += dt));
    fx = fx.filter((f) => f.age < f.life);
    if (level.event) level.event.age += dt;
    stepActors(dt, dancing);
    if (dancing) {
      level.celebrate += dt;
      if (level.celebrate >= 4.6) {
        sound.silence();
        resultSheet(run.stage === 5 ? "win" : "summary");
      }
      return;
    }
    if (mode !== "play") return;
    level.boost = Math.max(0, level.boost - dt);
    level.fireIn = Math.max(0, level.fireIn - dt);
    level.chainTime -= dt;
    if (!level.ready) {
      advanceProjectiles(dt);
      if (mode !== "play" || level.ready) {
        refresh();
        return;
      }
      level.spawn -= dt;
      level.goodSpawn -= dt;
      level.cowIn -= dt;
      if (level.spawn <= 0) {
        if (actors.filter((a) => a.kind === "cop").length < 3 + run.stage)
          spawnCop();
        const rate =
          (1.8 - (run.stage - 1) * 0.22) * (difficulty === "hard" ? 0.88 : 1);
        level.spawn = rate * random(0.83, 1.14);
        // Late inspection parties arrive in groups. A gap lets the barrel
        // traverse the street and volunteers clear the shot before the next.
        if (difficulty === "hard" && run.stage >= 4 && level.wave % 3 === 0)
          level.spawn += run.stage === 5 ? 2.6 : 1.9;
      }
      if (level.goodSpawn <= 0) {
        const crowd = actors.filter((a) => a.kind === "good");
        if (crowd.length < 3 + run.stage) {
          const a = addPerson("good", random(-0.92, 0.92), random(0.23, 0.5));
          if (!crowd.some((a) => a.role === "steward")) a.role = "steward";
        }
        level.goodSpawn = 3.6 - (run.stage - 1) * 0.38;
      }
      if (level.cowIn <= 0) {
        spawnCow();
        level.cowIn = random(18, 22);
      }
    }
    sortActors();
    updateAim(dt);
    refresh();
  }
  function render() {
    if (!window.WonderArt) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    window.WonderArt.draw(ctx, {
      mode,
      time,
      impact: run.look,
      stage: run.stage,
      actors,
      aim,
      difficulty,
      angle,
      muzzle,
      guide,
      projectiles,
      crossing: crossing(),
      progress: level.work,
      event: level.event,
      boost: level.boost,
      celebration: clamp(level.celebrate / 4.6, 0, 1),
      fx,
      reducedMotion: reduced,
    });
    if (mode !== "play") return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    for (const f of fx) {
      if (f.type !== "label") continue;
      ctx.font = "bold 14px Arial,sans-serif";
      ctx.globalAlpha = clamp((f.life - f.age) * 4, 0, 1);
      const x = clamp(f.x, 70, 530),
        y = clamp(f.y - f.age * 19, 77, 407);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#35243e";
      ctx.strokeText(f.text, x, y);
      ctx.fillStyle = "#fff1a0";
      ctx.fillText(f.text, x, y);
    }
    if (
      run.stage === 1 &&
      !level.count &&
      level.elapsed < 4.5 &&
      !level.leaks
    ) {
      const first = actors.find((a) => a.kind === "cop" && a.role === "taper");
      if (first) {
        const x = first.x,
          y = first.y - 92 * first.s - 10;
        ctx.fillStyle = "#fff0bd";
        ctx.strokeStyle = "#402840";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x - 42, y - 10, 84, 17, 3);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 4, y + 7);
        ctx.lineTo(x, y + 13);
        ctx.lineTo(x + 4, y + 7);
        ctx.fill();
        ctx.font = "900 10px Arial,sans-serif";
        ctx.fillStyle = "#472c43";
        ctx.fillText("STOP RED TAPE", x, y - 1);
      }
    }
    ctx.restore();
  }
  function frame(stamp) {
    const elapsed = last ? Math.max(0, (stamp - last) / 1000) : 0;
    const dt = Math.min(0.1, elapsed);
    last = stamp;
    if (!document.hidden) {
      if (mode === "play" || mode === "celebrate" || mode === "title")
        time += dt;
      if (mode === "play") level.elapsed += elapsed;
      if (mode === "play" || mode === "celebrate") step(dt);
      if (
        mode === "play" ||
        mode === "celebrate" ||
        mode === "title" ||
        mode !== lastRendered
      )
        render();
      lastRendered = mode;
    }
    requestAnimationFrame(frame);
  }
  function fit() {
    const bounds = canvas.getBoundingClientRect();
    ratio = clamp(
      Math.max(1, (bounds.width / 600) * (devicePixelRatio || 1)),
      1,
      2,
    );
    canvas.width = Math.round(600 * ratio);
    canvas.height = Math.round(480 * ratio);
    ratio = canvas.width / 600;
    render();
  }
  function pointerPoint(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - r.left) * 600) / r.width, 0, 600),
      y: clamp(((e.clientY - r.top) * 480) / r.height, 0, 480),
    };
  }
  canvas.addEventListener("pointermove", (e) => {
    if (mode === "play" && !level.ready) pointAim(pointerPoint(e));
  });
  canvas.addEventListener("pointerleave", () => {
    if (chosen === null && difficulty === "easy") aim.active = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "play" || e.button !== 0 || level.ready) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    if (difficulty === "easy") {
      pointAim(pointerPoint(e));
      fire(e);
    } else if (e.pointerType === "mouse") fire(e);
    else {
      pointAim(pointerPoint(e));
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (e.pointerType === "touch" && difficulty === "easy") aim.active = false;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  function fireButton(e) {
    if (difficulty !== "hard" || mode !== "play") return;
    fire(e);
    canvas.focus({ preventScroll: true });
  }
  // Secondary touches do not always synthesize a click while the first finger
  // is steering. A pointer press fires once; keyboard activation uses click.
  el("fire").addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    fireButton(e);
  });
  el("fire").addEventListener("click", (e) => {
    if (e.detail === 0) fireButton(e);
  });
  el("primary").onclick = start;
  el("continue").onclick = resume;
  el("restart").onclick = secondary;
  el("love").onclick = love;
  el("help").onclick = help;
  el("pause").onclick = pause;
  el("sound").onclick = toggleSound;
  el("easy").onclick = () => selectMode("easy");
  el("hard").onclick = () => selectMode("hard");
  window.addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const k = e.code;
    if (k === "Tab") return;
    if (k === "KeyM" && !e.repeat) {
      e.preventDefault();
      toggleSound();
      return;
    }
    if (["Escape", "KeyP"].includes(k) && !e.repeat) {
      if (["play", "celebrate"].includes(mode)) {
        e.preventDefault();
        pause();
      } else if (mode === "pause") {
        e.preventDefault();
        resume();
      }
      return;
    }
    if (e.target.closest?.("button") && ["Enter", "Space"].includes(k)) return;
    if (k === "Enter" && mode !== "play" && mode !== "celebrate") {
      e.preventDefault();
      if (!e.repeat) {
        if (mode === "title") start();
        else resume();
      }
      return;
    }
    if (mode !== "play") return;
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "KeyA",
        "KeyD",
        "KeyW",
        "KeyS",
      ].includes(k)
    ) {
      e.preventDefault();
      keys.add(k);
      return;
    }
    if (k === "KeyX" || k === "KeyF" || k === "Enter" || k === "Space") {
      e.preventDefault();
      if (e.repeat) return;
      if (k === "Space") love(e);
      else if (k === "KeyX") selectNext();
      else {
        aim.active = true;
        fire(e, true);
      }
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  function inactive() {
    keys.clear();
    last = 0;
    pause();
    sound.silence();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) inactive();
  });
  window.addEventListener("pagehide", inactive);
  window.addEventListener("blur", inactive);
  window.addEventListener("wonder-pause", inactive);
  new ResizeObserver(fit).observe(cabinet);
  newRun();
  soundButton();
  setMode("title");
  selectMode("easy");
  fit();
  window.dispatchEvent(new CustomEvent("wonder-bests-request"));
  requestAnimationFrame(frame);
})();
