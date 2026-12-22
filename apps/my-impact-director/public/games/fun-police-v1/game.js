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
  let mode = "title",
    sheet = "",
    pausedMode = "play",
    helpReturn = "title";
  let time = 0,
    last = 0,
    seenInput = false,
    muted = false,
    best = 0;
  let actors = [],
    fx = [],
    serial = 0,
    chosen = null,
    run,
    notice = "",
    noticeTime = 0;
  let lastHud = "",
    lastRendered = "",
    ratio = 1;
  try {
    best = Number(localStorage.getItem("wonder-parade-best")) || 0;
    muted = localStorage.getItem("wonder-parade-muted") === "true";
  } catch {
    /* The opaque arcade frame keeps settings local to this visit. */
  }

  function save(key, value) {
    try {
      localStorage.setItem("wonder-parade-" + key, String(value));
    } catch {}
  }
  function setMode(next) {
    mode = next;
    cabinet.dataset.mode = next;
    keys.clear();
    const active = next === "play" || next === "celebrate";
    el("cover").hidden = next !== "title";
    el("hud").hidden = !active;
    el("pause").hidden = !active;
    el("help").hidden = next !== "title" && !active;
    el("sheet").hidden = next !== "pause" && next !== "over";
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
      speed: random(0.048, 0.062),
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
  function newRun() {
    serial = 0;
    actors = [];
    fx = [];
    chosen = null;
    seenInput = false;
    aim.x = 300;
    aim.y = 270;
    aim.active = false;
    notice = "";
    noticeTime = 0;
    run = {
      stage: 1,
      score: 0,
      strikes: 0,
      impact: 12,
      look: 0.06,
      chain: 0,
      chainTime: 0,
      count: 0,
      spawn: 0.95,
      goodSpawn: 4,
      cowIn: 5.8,
      boost: 0,
      ready: false,
      celebrate: 0,
      fireIn: 0,
      stageTime: 0,
      stageHits: 0,
      wave: 0,
      bonus: 0,
    };
    seedStreet();
  }
  function seedStreet() {
    addPerson("good", -0.8, 0.68, 1);
    addPerson("good", 0.83, 0.63, 0);
    addPerson("good", 0.14, 0.24, 3);
    addPerson("cop", -0.25, 0.69, 0);
    addPerson("cop", 0.74, 0.36, 1);
    if (run.stage > 1) addPerson("cop", -0.56, 0.21, run.stage % 6);
  }
  const laneOrder = [-0.6, 0.25, 0.84, -0.16, -0.86, 0.52, 0.02, -0.42, 0.7];
  function spawnCop() {
    const lane = laneOrder[run.wave % laneOrder.length];
    // Stagger the entrances; two clerks occasionally sneak in from the side.
    const depth = run.wave % 6 === 4 ? random(0.38, 0.49) : random(0.09, 0.26);
    const a = addPerson(
      "cop",
      lane + random(-0.1, 0.1),
      depth,
      (run.wave + 2) % 6,
    );
    if (run.wave % 6 === 4) {
      a.lane = a.lane < 0 ? -1.08 : 1.08;
      a.dir = -Math.sign(a.lane);
    }
    run.wave++;
  }
  function spawnCow() {
    const dir = run.wave % 2 ? 1 : -1;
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
    message("Pink cow! Tap to catch", 1.8);
  }
  function start() {
    newRun();
    sound.reset();
    setMode("play");
    canvas.focus({ preventScroll: true });
    sound.wake();
    sound.effect("start");
    message("Tap grey officials before they pass", 3.2);
    last = 0;
  }
  function changeImpact(amount) {
    if (run.ready) return;
    run.impact = clamp(run.impact + amount, 0, 100);
    if (run.impact === 100) {
      run.ready = true;
      sound.effect("ready");
      speak(
        "Love Bomb ready! Press Space or tap the heart to spread the love!",
      );
    }
  }
  function turn(a, fromLove = false) {
    a.kind = "good";
    a.joined = true;
    a.joy = 1;
    a.hold = 1.35;
    a.dir = a.x < 300 ? -1 : 1;
    a.urgent = false;
    decorate("transform", a.x, a.y - 45 * a.s, 0.9);
    run.count++;
    if (fromLove) return;
    run.stageHits++;
    run.chain = Math.min(8, run.chainTime > 0 ? run.chain + 1 : 1);
    run.chainTime = 2.9;
    const points = 90 + run.chain * 20;
    run.score += points;
    changeImpact(9 + Math.min(2, run.chain - 1) + (run.boost > 0 ? 1 : 0));
    const label =
      run.chain > 1 ? "+" + points + "  ×" + run.chain : remarks[a.variant];
    decorate("label", a.x, a.y - 88 * a.s, 1, label);
  }
  function catchCow(a) {
    actors = actors.filter((b) => b !== a);
    decorate("cow", a.x, a.y - 30 * a.s, 1.25);
    run.boost = 8;
    run.score += 250;
    message("MOOOOOO!  MOO-ZOOKA +250", 1.9);
    sound.effect("cow");
  }
  function centre(a) {
    return { x: a.x, y: a.y - (a.kind === "cow" ? 32 : 46) * a.s };
  }
  function selectNext() {
    const targets = [...actors]
      .filter((a) => a.x > 5 && a.x < 595)
      .sort((a, b) => b.y - a.y);
    if (!targets.length) return;
    const idx = targets.findIndex((a) => a.id === chosen);
    const target = targets[(idx + 1) % targets.length];
    chosen = target.id;
    Object.assign(aim, centre(target), { active: true });
    speak(
      target.kind === "cow"
        ? "Pink cow"
        : (target.kind === "cop" ? inspectors : revellers)[target.variant],
    );
  }
  function targetAt(x, y, touch) {
    // Paint order and hit order match. A nearer person can screen a distant one.
    // Forgiving edges help on touchscreens without selecting through the crowd.
    const padding = touch ? 6 : 2;
    for (let i = actors.length - 1; i >= 0; i--) {
      const a = actors[i],
        c = centre(a),
        cow = a.kind === "cow";
      const halfW = (cow ? 44 : 24) * a.s + padding,
        halfH = (cow ? 31 : 46) * a.s + padding;
      if (Math.abs(x - c.x) <= halfW && Math.abs(y - c.y) <= halfH) return a;
    }
    return null;
  }
  function fire(x, y, event, keyboard = false) {
    if (mode !== "play" || run.fireIn > 0) return;
    reportInput(event);
    const selected =
      keyboard && chosen !== null ? actors.find((a) => a.id === chosen) : null;
    const target = selected || targetAt(x, y, event.pointerType === "touch");
    run.fireIn = 0.12;
    if (target?.kind === "cow") {
      catchCow(target);
      chosen = null;
      refresh();
      return;
    }
    const powered = run.boost > 0;
    decorate(powered ? "boost" : "shot", x, y, powered ? 0.48 : 0.29);
    sound.effect(powered ? "wide" : "fire");
    if (target?.kind === "good") {
      if (target.joy > 0.65) return;
      run.chain = 0;
      run.chainTime = 0;
      target.flinch = 1;
      changeImpact(-4);
      decorate("oops", x, y, 0.5);
      decorate("label", x, y - 22, 1, "Already grooving!");
      message("Already grooving!  Chain broken", 1.05);
      sound.effect("oops");
      refresh();
      return;
    }
    const wasReady = run.ready;
    let transformed = 0;
    for (const a of actors) {
      if (a.kind !== "cop") continue;
      const c = centre(a);
      if (a === target || (powered && Math.hypot(c.x - x, c.y - y) < 70)) {
        turn(a);
        transformed++;
      }
    }
    if (!wasReady && run.ready) {
      // The commotion draws the remaining inspectors out for the finale.
      const onDuty = actors.filter((a) => a.kind === "cop").length;
      if (onDuty < 2) addPerson("cop", -0.68, 0.44, 3);
      if (!onDuty) addPerson("cop", 0.68, 0.39, 4);
      actors.sort((a, b) => a.y - b.y);
    }
    if (transformed) {
      sound.effect("transform", Math.max(1, run.chain));
      chosen = null;
    } else {
      run.chain = 0;
      run.chainTime = 0;
    }
    refresh();
  }
  function love(event) {
    if (mode !== "play" || !run.ready) return;
    reportInput(event);
    const cops = actors.filter((a) => a.kind === "cop");
    run.bonus = 2000 + cops.length * 350 + run.stage * 250;
    cops.forEach((a) => turn(a, true));
    run.score += run.bonus;
    run.celebrate = 0;
    run.boost = 0;
    run.ready = false;
    chosen = null;
    aim.active = false;
    decorate("love", 300, 257, 4.9);
    el("bonus").textContent =
      "+" +
      run.bonus.toLocaleString("en-US") +
      "  ·  " +
      (cops.length
        ? cops.length +
          (cops.length === 1 ? " official" : " officials") +
          " joined the dance"
        : "The whole street is dancing");
    setMode("celebrate");
    sound.effect("love");
    speak("Everybody dance! " + el("bonus").textContent);
    canvas.focus({ preventScroll: true });
  }
  function nextStage() {
    run.stage++;
    run.strikes = Math.max(0, run.strikes - 2);
    run.impact = 12;
    run.chain = 0;
    run.chainTime = 0;
    run.stageTime = 0;
    run.stageHits = 0;
    run.spawn = 0.8;
    run.cowIn = 8;
    run.goodSpawn = 4;
    // Two revellers lead the next parade with the outfits they earned.
    actors = actors.filter((a) => a.joined).slice(-2);
    actors.forEach((a, i) => {
      a.lane = i === 0 ? -0.9 : 0.92;
      a.depth = i === 0 ? 0.46 : 0.53;
      a.dir = i === 0 ? 1 : -1;
      project(a);
    });
    fx = [];
    seedStreet();
    setMode("play");
    message("Parade " + pad(run.stage, 2) + " · Charge the next heart", 2.6);
  }
  function showSheet(kind) {
    sheet = kind;
    const help = kind === "help",
      over = kind === "over";
    let title, body;
    if (help) {
      title = "How to play";
      body =
        "<p><b>Click or tap grey officials</b> to turn their paperwork into a party. Let the colourful crowd dance. Five officials getting past you ends the parade.</p><p><b>Catch the pink cow</b> for eight seconds of MOO-ZOOKA colour waves. At 100% impact, press <b>Space</b> or tap the heart.</p><p><b>Keyboard</b> &nbsp; Arrows or WASD aim · X cycles people · Enter or F fires · P pauses · M mutes.</p>";
    } else if (over) {
      title = "Parade permit denied!";
      body =
        "<p>Five officials filed citations. You brought <b>" +
        run.count +
        "</b> " +
        (run.count === 1 ? "person" : "people") +
        " onto the dance floor.</p><p><b>" +
        pad(run.score) +
        "</b> points &nbsp;·&nbsp; Best <b>" +
        pad(best) +
        "</b></p>";
    } else {
      title = "Parade paused";
      body =
        "<p>Score <b>" +
        pad(run.score) +
        "</b> &nbsp;·&nbsp; Parade <b>" +
        pad(run.stage, 2) +
        "</b></p><p>Arrow keys aim, X cycles people and Enter fires. Space spreads the love when the heart is ready.</p>";
    }
    el("sheetTitle").textContent = title;
    el("sheetBody").innerHTML = body;
    el("continue").textContent = help
      ? "Got it"
      : over
        ? "Play again"
        : "Resume parade";
    el("restart").hidden = kind !== "pause";
    setMode(over ? "over" : "pause");
    speak(title);
    el("continue").focus({ preventScroll: true });
  }
  function pause() {
    if (!["play", "celebrate"].includes(mode)) return;
    pausedMode = mode;
    sound.silence();
    last = 0;
    showSheet("pause");
  }
  function help() {
    if (!["title", "play", "celebrate"].includes(mode)) return;
    helpReturn = mode;
    if (mode !== "title") pausedMode = mode;
    sound.silence();
    showSheet("help");
  }
  function resume() {
    if (sheet === "over") {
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
  function finish() {
    if (run.score > best) {
      best = run.score;
      save("best", best);
    }
    sound.effect("over");
    showSheet("over");
  }
  function refresh() {
    if (!run) return;
    const active = mode === "play" || mode === "celebrate";
    const msg = mode === "play" && !run.ready && noticeTime > 0 ? notice : "";
    const secs = mode === "play" ? Math.ceil(run.boost) : 0;
    const key = [
      mode,
      run.stage,
      run.score,
      run.strikes,
      run.impact,
      run.ready,
      secs,
      msg,
    ].join("|");
    if (key === lastHud) return;
    lastHud = key;
    el("score").textContent = pad(run.score);
    el("stage").textContent = pad(run.stage, 2);
    el("strikes").textContent = run.strikes + "/5";
    el("strikes").classList.toggle("danger", run.strikes >= 3);
    el("impactValue").textContent = run.impact + "%";
    impactFill.style.width = run.impact + "%";
    el("impactMeter").setAttribute("aria-valuenow", String(run.impact));
    el("love").toggleAttribute("data-charged", run.ready);
    el("love").setAttribute("aria-disabled", String(!run.ready));
    el("love").setAttribute(
      "aria-label",
      run.ready
        ? "Activate Love Bomb"
        : "Love Bomb is charging, " + run.impact + " percent",
    );
    el("ready").hidden = !(mode === "play" && run.ready);
    el("celebration").hidden = mode !== "celebrate";
    el("power").hidden = !secs;
    el("power").textContent = "MOO-ZOOKA  ·  " + secs + "s";
    el("message").hidden = !active || !msg;
    el("message").textContent = msg;
  }
  function stepActors(dt, dancing) {
    for (const a of actors) {
      a.joy = Math.max(0, a.joy - dt * 0.68);
      a.flinch = Math.max(0, a.flinch - dt * 1.9);
      if (dancing) continue;
      if (a.kind === "cow") {
        a.age += dt;
        a.x += a.dir * 76 * dt;
        a.y = 152 + Math.sin(a.age * 2.5 + a.phase) * 12;
        if (a.age > 9.2) a.gone = true;
        continue;
      }
      a.hold = Math.max(0, a.hold - dt);
      const difficulty = Math.min(2.25, 1 + (run.stage - 1) * 0.16);
      if (!a.hold) {
        a.depth += dt * a.speed * (a.kind === "cop" ? difficulty : 0.7);
        if (a.kind === "good") a.lane += a.dir * dt * 0.047;
        else if (a.variant === 4 || a.variant === 2)
          a.lane += dt * a.dir * 0.037;
      }
      project(a);
      if (a.depth >= 1 || Math.abs(a.lane) > 1.2) {
        a.gone = true;
        if (a.kind === "cop" && !run.ready) {
          run.strikes++;
          run.chain = 0;
          run.chainTime = 0;
          changeImpact(-3);
          sound.effect("citation");
          message("Citation filed!  " + run.strikes + " / 5", 1.4);
        }
      }
    }
    actors = actors.filter((a) => !a.gone).sort((a, b) => a.y - b.y);
  }
  function updateAim(dt) {
    const dx =
      Number(keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    const dy =
      Number(keys.has("ArrowDown") || keys.has("KeyS")) -
      Number(keys.has("ArrowUp") || keys.has("KeyW"));
    if (dx || dy) {
      chosen = null;
      aim.active = true;
      const speed = (dx && dy ? 190 : 260) * dt;
      aim.x = clamp(aim.x + dx * speed, 4, 596);
      aim.y = clamp(aim.y + dy * speed, 47, 446);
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
        : Math.min(
            1,
            run.impact / 100 + Math.min(0.22, (run.stage - 1) * 0.055),
          )) -
        run.look) *
      Math.min(1, dt * 2.4);
    sound.tick(dt, run.look, dancing);
    noticeTime -= dt;
    fx.forEach((effect) => (effect.age += dt));
    fx = fx.filter((effect) => effect.age < effect.life);
    stepActors(dt, dancing);
    if (dancing) {
      run.celebrate += dt;
      if (run.celebrate >= 5) nextStage();
      return;
    }
    if (run.strikes >= 5) {
      run.strikes = 5;
      finish();
      return;
    }
    run.stageTime += dt;
    run.boost = Math.max(0, run.boost - dt);
    run.fireIn = Math.max(0, run.fireIn - dt);
    run.chainTime -= dt;
    run.spawn -= dt;
    run.cowIn -= dt;
    run.goodSpawn -= dt;
    if (run.spawn <= 0) {
      if (
        actors.filter((a) => a.kind === "cop").length <
        Math.min(7, 4 + run.stage)
      )
        spawnCop();
      run.spawn =
        Math.max(0.85, 2.25 - (run.stage - 1) * 0.17) * random(0.81, 1.18);
    }
    if (run.goodSpawn <= 0) {
      if (actors.filter((a) => a.kind === "good").length < 5)
        addPerson("good", random(-0.9, 0.9), random(0.13, 0.41));
      run.goodSpawn = random(3.2, 4.7);
    }
    if (run.cowIn <= 0) {
      spawnCow();
      run.cowIn = random(19, 24);
    }
    actors.sort((a, b) => a.y - b.y);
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
      boost: run.boost,
      celebration: clamp(run.celebrate / 5, 0, 1),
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
      !run.stageHits &&
      run.stageTime < 5 &&
      !run.strikes
    ) {
      const first = actors.find((a) => a.kind === "cop" && a.variant === 0);
      if (first) {
        const x = first.x,
          y = first.y - 92 * first.s - 10;
        ctx.fillStyle = "#fff0bd";
        ctx.strokeStyle = "#402840";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x - 30, y - 10, 60, 17, 3);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 4, y + 7);
        ctx.lineTo(x, y + 13);
        ctx.lineTo(x + 4, y + 7);
        ctx.fill();
        ctx.font = "900 10px Arial,sans-serif";
        ctx.fillStyle = "#472c43";
        ctx.fillText("TAP GREY", x, y - 1);
      }
    }
    ctx.restore();
  }
  function frame(stamp) {
    const dt = last ? Math.min(0.05, (stamp - last) / 1000) : 0;
    last = stamp;
    if (!document.hidden) {
      if (mode === "play" || mode === "celebrate" || mode === "title")
        time += dt;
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
    if (mode === "play") {
      chosen = null;
      Object.assign(aim, pointerPoint(e), { active: true });
    }
  });
  canvas.addEventListener("pointerleave", () => {
    if (chosen === null) aim.active = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "play" || e.button !== 0) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    chosen = null;
    const p = pointerPoint(e);
    Object.assign(aim, p, { active: true });
    fire(p.x, p.y, e);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (e.pointerType === "touch") aim.active = false;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  el("primary").onclick = start;
  el("continue").onclick = resume;
  el("restart").onclick = start;
  el("love").onclick = love;
  el("help").onclick = help;
  el("pause").onclick = pause;
  el("sound").onclick = toggleSound;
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
        fire(aim.x, aim.y, e, true);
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
  fit();
  requestAnimationFrame(frame);
})();
