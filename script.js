const blessings = [
  "ตอนนี้ก็ปีใหม่แล้ว",
  "หากพบเจอสิ่งใดไม่ดีในปีที่แล้วก็ขอให้หายไป",
  "และปีใหม่นี้ขอให้มีความสุขและพบเจอแต่สิ่งดีๆ",
  "แต่ถ้าพบเจอกับเหตุการณ์เลวร้ายใดก็ขอให้ผ่านไปได้",
  "ถ้าวันนี้ได้อธิษฐานสิ่งใดไปก็ขอให้สมหวัง",
  "สุดท้ายนี้ ผมขออธิษฐานให้คุณ",
  "จงโชคดี มีความสุข และประสบความสำเร็จนะครับ",
  "ด้วยรักจาก ผม",
  "Happy New Year 2027"
];

const $ = id => document.getElementById(id);
const line = $("line");
const subFinal = $("sub-final");
const dotsEl = $("dots");
const intro = $("intro");
const gift = $("gift");
const again = $("again");
const song = $("song");
const soundBtn = $("sound");
const soundIcon = $("sound-icon");
const soundText = $("sound-text");
const halo = $("halo");
const starCanvas = $("stars");
const sctx = starCanvas.getContext("2d");
const canvas = $("sky");
const ctx = canvas.getContext("2d");

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const palette = ["#ff5d73", "#ffd47d", "#74d8ff", "#94ffae", "#cfa3ff", "#ffaa52", "#ffffff", "#ff7bd5"];

let W = 0, H = 0, DPR = 1;
let stars = [], rockets = [], sparks = [], trails = [];
let mode = "off", nextLaunch = 0, lastTime = 0, flash = 0, runId = 0;

// Build progress dots (excluding final headline)
const totalSteps = blessings.length - 1;
const dotEls = Array.from({ length: totalSteps }, () => {
  const el = document.createElement("span");
  el.className = "dot";
  dotsEl.appendChild(el);
  return el;
});

function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  for (const [c, g] of [[starCanvas, sctx], [canvas, ctx]]) {
    c.width = W * DPR;
    c.height = H * DPR;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  initStars();
}
addEventListener("resize", resize);

function initStars() {
  const count = Math.round(Math.min(120, (W * H) / 9000) * (calm ? 0.5 : 1));
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * W,
    y: Math.random() * H * 0.85,
    r: Math.random() * 1.4 + 0.3,
    a: Math.random() * 0.65 + 0.2,
    speed: Math.random() * 0.002 + 0.0008,
    phase: Math.random() * Math.PI * 2
  }));
}

function drawStars(t) {
  sctx.clearRect(0, 0, W, H);
  for (const st of stars) {
    const twinkle = calm ? 1 : 0.65 + 0.35 * Math.sin(t * st.speed + st.phase);
    sctx.globalAlpha = st.a * twinkle;
    sctx.fillStyle = st.r > 1.3 ? "#fff2cc" : "#e8eeff";
    sctx.beginPath();
    sctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.globalAlpha = 1;
}

resize();

const rand = (a, b) => a + Math.random() * (b - a);
const pick = () => palette[(Math.random() * palette.length) | 0];

// Web Audio synthesizer (fireworks + Auld Lang Syne)
let ac, out, noise, master, muted = false, musicTimer = null, step = 0, when = 0, pos = 0;

function initAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ac.destination);
    out = ac.createDynamicsCompressor();
    out.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
}

function fadeOut(src, vol, at, len, filter) {
  const g = ac.createGain();
  g.gain.setValueAtTime(Math.max(vol, 0.002), at);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  if (filter) {
    src.connect(filter);
    filter.connect(g);
  } else {
    src.connect(g);
  }
  g.connect(out);
  src.start(at);
  src.stop(at + len);
}

function hiss(type, from, to, vol, at, len) {
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  s.buffer = noise;
  f.type = type;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + len);
  fadeOut(s, vol, at, len, f);
}

function tone(from, to, vol, at, len) {
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  fadeOut(o, vol, at, len);
}

function bang(big) {
  if (!ac || muted) return;
  const t = ac.currentTime;
  const v = big ? 0.72 : 0.28;
  hiss("lowpass", 1500, 85, v, t, big ? 1.05 : 0.6);
  tone(115, 34, v, t, 0.42);
  const crackles = big ? 16 : 6;
  for (let i = 0; i < crackles; i++) {
    hiss("highpass", 3200, 3200, v * 0.28 * Math.random(), t + rand(0.14, 0.9), 0.035);
  }
}

// Auld Lang Syne (traditional, public domain)
const hz = { C: 261.63, D: 293.66, F: 349.23, G: 392.0, A: 440.0, c: 523.25, d: 587.33 };
const tune = (
  "C1 F1.5 F.5 F1 A1 G1.5 F.5 G1 A1 F1.5 F.5 A1 c1 d3 d1 c1.5 A.5 A1 F1 G1.5 F.5 G1 A1 F1.5 D.5 D1 C1 F3 d1 " +
  "c1.5 A.5 A1 F1 G1.5 F.5 G1 d1 c1.5 A.5 A1 c1 d3 d1 c1.5 A.5 A1 F1 G1.5 F.5 G1 A1 F1.5 D.5 D1 C1 F3"
).split(" ").map(t => [hz[t[0]], +t.slice(1)]);
const F3 = 174.61, C3 = 130.81, B2 = 116.54;
const bass = [F3, C3, F3, B2, F3, C3, B2, F3, F3, C3, F3, B2, F3, C3, B2, F3];

function pluck(f, vol, at, len, type = "triangle") {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.value = f;
  fadeOut(o, vol, at, len);
}

function startMusic() {
  if (!ac || musicTimer) return;
  when = ac.currentTime + 0.12;
  musicTimer = setInterval(() => {
    if (when < ac.currentTime) when = ac.currentTime + 0.05;
    while (when < ac.currentTime + 0.6) {
      const i = step % tune.length;
      const [f, b] = tune[i];
      if (i === 0) pos = 0;
      pluck(f, 0.12, when, b * 0.5 + 0.55, "triangle");
      pluck(f * 2, 0.022, when, 0.4, "sine");
      if (pos % 4 === 1) {
        const r = bass[(pos - 1) / 4];
        pluck(r, 0.085, when, 1.9, "sine");
        pluck(r * 1.5, 0.035, when, 1.8, "triangle");
      }
      pos += b;
      step++;
      when += b * 0.5;
    }
  }, 100);
}

// Fireworks engine
function launch(big, targetX, targetY) {
  if (ac && !muted) tone(rand(420, 640), rand(1150, 1550), big ? 0.045 : 0.022, ac.currentTime, 0.45);
  const base = Math.min(W, H);
  const size = big ? [0.13, 0.22, 0.34][(Math.random() * 3) | 0] : rand(0.075, 0.125);
  const x = targetX ?? rand(W * 0.1, W * 0.9);
  const ty = targetY ?? rand(H * 0.12, big ? H * 0.52 : H * 0.34);
  rockets.push({ x, y: H + 12, ty, r: base * size, big, c: pick(), trail: [] });
}

function explode(k) {
  bang(k.big);
  if (k.big && !calm) flash = Math.min(0.16, flash + 0.08);
  const kind = k.big ? (Math.random() < 0.28 ? "ring" : Math.random() < 0.35 ? "willow" : "peony") : "peony";
  const count = Math.round((k.big ? 58 + k.r * 0.55 : 34) * (calm ? 0.45 : 1));
  const second = k.big && Math.random() < 0.55 ? pick() : k.c;

  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + rand(-0.04, 0.04);
    const speedFactor = kind === "ring" ? 0.98 : kind === "willow" ? rand(0.45, 0.82) : rand(0.28, 1.0);
    const v = k.r * 0.044 * speedFactor;
    sparks.push({
      x: k.x,
      y: k.y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 1,
      fade: kind === "willow" ? rand(0.006, 0.011) : rand(0.01, 0.017),
      g: kind === "willow" ? 0.048 : 0.032,
      c: kind === "willow" ? "#ffd47d" : (i % 2 ? second : k.c),
      w: k.big ? rand(1.6, 3.1) : 1.8
    });
  }
}

function frame(t) {
  const dt = Math.min((t - lastTime) / 16.7 || 1, 3);
  lastTime = t;

  drawStars(t);

  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "rgba(0, 0, 0, 0.21)";
  ctx.fillRect(0, 0, W, H);

  if (flash > 0.005) {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `rgba(255, 224, 165, ${flash})`;
    ctx.fillRect(0, 0, W, H);
    flash *= Math.pow(0.86, dt);
  }

  ctx.globalCompositeOperation = "lighter";

  if (mode !== "off" && t > nextLaunch) {
    const big = mode === "big";
    launch(big);
    if (big && Math.random() < 0.48 && !calm) launch(true);
    nextLaunch = t + (big ? rand(320, 680) : rand(1350, 2300)) * (calm ? 2.4 : 1);
  }

  rockets = rockets.filter(k => {
    k.y -= (8.5 + (k.y - k.ty) * 0.028) * dt;
    k.trail.push({ x: k.x, y: k.y });
    if (k.trail.length > 6) k.trail.shift();

    for (let i = 0; i < k.trail.length; i++) {
      const p = k.trail[i];
      ctx.globalAlpha = (i + 1) / k.trail.length * 0.85;
      ctx.fillStyle = k.c;
      ctx.fillRect(p.x - 1, p.y, 2, 5);
    }

    if (k.y <= k.ty) {
      explode(k);
      return false;
    }
    return true;
  });

  sparks = sparks.filter(p => {
    p.life -= p.fade * dt;
    if (p.life <= 0) return false;
    p.vx *= Math.pow(0.958, dt);
    p.vy = p.vy * Math.pow(0.958, dt) + p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.w * (0.45 + p.life * 0.55), 0, Math.PI * 2);
    ctx.fill();
    return true;
  });

  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Click/tap sky to launch a bonus firework during the show
canvas.addEventListener("pointerdown", e => {
  if (mode === "off") return;
  initAudio();
  launch(mode === "big", e.clientX, Math.min(e.clientY, H * 0.7));
});

const wait = ms => new Promise(r => setTimeout(r, ms));
const readTime = s => Math.max(3200, 1800 + s.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\s]/g, "").length * 110);

async function play() {
  const me = ++runId;
  initAudio();
  startMusic();

  gift.classList.add("opening");
  soundBtn.hidden = false;
  song.hidden = true;
  again.hidden = true;
  halo.classList.remove("on");
  subFinal.classList.remove("show");
  subFinal.textContent = "";
  line.className = "";
  line.textContent = "";
  dotEls.forEach(d => d.className = "dot");
  dotsEl.classList.add("show");

  await wait(320);
  intro.classList.add("gone");
  rockets = [];
  sparks = [];
  mode = "small";
  nextLaunch = 0;

  await wait(1200);
  for (let i = 0; i < blessings.length; i++) {
    if (me !== runId) return;
    const isFinal = i === blessings.length - 1;

    if (!isFinal) {
      dotEls.forEach((d, idx) => {
        d.className = idx < i ? "dot done" : idx === i ? "dot active" : "dot";
      });
    } else {
      dotsEl.classList.remove("show");
    }

    line.textContent = blessings[i];
    line.className = isFinal ? "final" : "";
    void line.offsetWidth;
    line.classList.add("show");

    if (isFinal) break;
    await wait(950 + readTime(blessings[i]));
    line.classList.remove("show");
    await wait(1000);
  }

  halo.classList.add("on");
  subFinal.textContent = "Tap anywhere in the sky to launch fireworks";
  subFinal.classList.add("show");

  await wait(700);
  mode = "big";
  nextLaunch = 0;
  for (let i = 0; i < (calm ? 2 : 6); i++) {
    setTimeout(() => { if (me === runId) launch(true); }, i * 170);
  }

  await wait(5200);
  if (me !== runId) return;
  again.hidden = false;
  song.hidden = false;
}

soundBtn.addEventListener("click", () => {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 1;
  soundIcon.textContent = muted ? "🔇" : "🔊";
  soundText.textContent = muted ? "Sound off" : "Sound on";
});

gift.addEventListener("click", play);
again.addEventListener("click", () => {
  gift.classList.remove("opening");
  play();
});