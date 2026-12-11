// ================= Helpers =================
const $ = (sel) => document.querySelector(sel);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rand = (min, max) => min + Math.random() * (max - min);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const stage = $("#stage");
const gift = $("#gift");
const card = $("#card");
const letter = $("#letter");
const msgEl = $("#msg");

// ================= Fit the stage to any screen =================
let scale = 1;

function fit() {
  scale = Math.min(innerWidth / 440, innerHeight / 720, 1.3);
  document.documentElement.style.setProperty("--scale", scale.toFixed(3));
}

// ================= Card content (read from the URL) =================
const DEFAULTS = {
  to: "Elsa",
  msg: "Happy 23rd birthday, to my bestest friend. I know this year has alot of ups and downs for you and I know I can't always help you no matter how hard I try, but you should always remember that you are the brightest star in my sky. You are the person I most cherish and I will always believe in you. I will forever be grateful that you are my friend, and nothing will ever change that. Thank you for being born, thank you for being you.",
  from: "Your Dear Friend",
};

const params = new URLSearchParams(location.search);
let data = {
  to: params.get("to") || DEFAULTS.to,
  msg: params.get("msg") || DEFAULTS.msg,
  from: params.get("from") || DEFAULTS.from,
};

function render() {
  for (const id of ["introName", "cardTo", "dearTo"]) {
    $(`#${id}`).textContent = data.to;
  }
  $("#fromName").textContent = data.from;

  const initial = data.from.trim().charAt(0).toUpperCase();
  $("#seal").textContent = initial;

  $("#dateText").textContent = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });

  paginateMessage();
}

let messagePages = [];
let pageIndex = 0;
const pageControls = $("#letterPages");
const previousPage = $("#previousPage");
const nextPage = $("#nextPage");

function paginateMessage() {
  const words = data.msg.trim().split(/\s+/);
  msgEl.textContent = words.join(" ");
  messagePages = [];

  if (msgEl.scrollHeight <= 188) {
    messagePages.push(words);
  } else {
    let page = [];
    for (const word of words) {
      msgEl.textContent = [...page, word].join(" ");
      if (page.length && msgEl.scrollHeight > 152) {
        messagePages.push(page);
        page = [];
      }
      page.push(word);
    }
    messagePages.push(page);
  }

  showMessagePage(0);
}

function showMessagePage(index) {
  pageIndex = index;
  $("#dearTo").parentElement.hidden = index !== 0;
  const words = messagePages[index];
  const last = index === messagePages.length - 1;
  msgEl.textContent = "";

  words.forEach((word, i) => {
    const span = document.createElement("span");
    span.className = "w";
    span.textContent = word;
    span.style.setProperty("--i", i);
    msgEl.append(span, " ");
  });

  msgEl.classList.toggle("continued-message", messagePages.length > 1);
  letter.style.setProperty("--sign-delay", index === 0 ? `${words.length * 55 + 800}ms` : "0ms");
  $("#fromName").parentElement.hidden = !last;
  pageControls.hidden = messagePages.length <= 1;
  previousPage.disabled = index === 0;
  nextPage.disabled = last;
  $("#pageNumber").textContent = `${index + 1} / ${messagePages.length}`;
}

function flipMessagePage(index) {
  if (index < 0 || index >= messagePages.length) return;
  showMessagePage(index);
  if (!reduceMotion) letter.animate(
    [{ transform: "perspective(650px) rotateY(-24deg)", opacity: .35 }, { transform: "none", opacity: 1 }],
    { duration: 280, easing: "ease-out" }
  );
  if (index > 0 && nextPage.disabled) previousPage.focus();
  else if (index === 0) nextPage.focus();
}

previousPage.addEventListener("click", () => flipMessagePage(pageIndex - 1));
nextPage.addEventListener("click", () => flipMessagePage(pageIndex + 1));
// ================= Confetti =================
function setupCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  addEventListener("resize", resize);
  return ctx;
}

// two layers: [behind the box and card, in front of everything]
const layers = [setupCanvas($("#confettiBack")), setupCanvas($("#confetti"))];

const PAPER_COLORS = ["#d8c3a0", "#efe2c8", "#ffffff", "#ffffff", "#c9b089", "#1c2230"];
const STREAMER_COLORS = ["#d8c3a0", "#c9b089", "#e8dcc4"];
const FOIL_DARK = [150, 120, 78]; // gold foil in shadow
const FOIL_LIGHT = [255, 246, 222]; // gold foil catching the light

let pieces = [];
let running = false;
let lastTime = 0;

function makePiece(x, y, vx, vy, backChance, maxLife) {
  const r = Math.random();
  const type = r < 0.14 ? "streamer" : r < 0.5 ? "foil" : r < 0.6 ? "dot" : "paper";
  const back = Math.random() < backChance;
  const depth = back ? rand(0.6, 0.85) : rand(0.9, 1.15); // far pieces are smaller

  return {
    type,
    layer: back ? 0 : 1,
    depth,
    x,
    y,
    vx,
    vy,
    w: rand(5, 9) * depth,
    h: rand(9, 15) * depth,
    len: rand(34, 60) * depth,
    rot: rand(0, Math.PI * 2),
    spin: rand(-0.12, 0.12),
    tilt: rand(0, Math.PI * 2),
    tiltSpeed: rand(0.08, 0.2),
    wave: rand(0, Math.PI * 2),
    seed: rand(0, 1000),
    color: PAPER_COLORS[(Math.random() * PAPER_COLORS.length) | 0],
    streamerColor: STREAMER_COLORS[(Math.random() * STREAMER_COLORS.length) | 0],
    life: 0,
    maxLife,
  };
}

// a cone of confetti released in 5 quick waves, so it feels like a pop
function burst(x, y, count) {
  const s = Math.max(scale, 0.7);
  for (let wave = 0; wave < 5; wave++) {
    setTimeout(() => {
      for (let i = 0; i < count / 5; i++) {
        const angle = -Math.PI / 2 + rand(-0.75, 0.75);
        const speed = rand(11, 21) * s * (1 - wave * 0.06);
        pieces.push(
          makePiece(x + rand(-30, 30) * s, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 0.45, rand(4200, 5600))
        );
      }
      startConfetti();
    }, wave * 45);
  }
}

// a slow shower from above, mostly behind the card so the letter stays readable
function shower(count) {
  for (let i = 0; i < count; i++) {
    const x = rand(0, innerWidth);
    const y = rand(-innerHeight * 0.5, -20);
    pieces.push(makePiece(x, y, rand(-0.5, 0.5), rand(0.5, 2), 0.8, 9000));
  }
  startConfetti();
}

function startConfetti() {
  if (running) return;
  running = true;
  lastTime = 0;
  requestAnimationFrame(tick);
}

function tick(now) {
  // time-based, so it moves the same on 60Hz, 120Hz and slow phones
  const dt = lastTime ? Math.max(0, Math.min((now - lastTime) / 16.67, 4)) : 1;
  lastTime = now;

  layers.forEach((ctx) => ctx.clearRect(0, 0, innerWidth, innerHeight));
  pieces = pieces.filter((p) => p.life < p.maxLife && p.y < innerHeight + 80);

  for (const p of pieces) {
    p.life += dt * 16.67;

    // air drag + gravity, with a slow top speed like real paper
    const drag = Math.pow(p.type === "streamer" ? 0.962 : 0.975, dt);
    p.vx *= drag;
    p.vy = p.vy * drag + 0.22 * dt;
    const maxFall = (p.type === "dot" ? 3.4 : p.type === "streamer" ? 1.8 : 2.4) * p.depth;
    p.vy = Math.min(p.vy, maxFall);

    // side-to-side flutter once it starts falling
    const sway = p.vy > 0 ? Math.sin(now * 0.003 + p.seed) * 0.9 * p.depth : 0;

    p.x += (p.vx + sway) * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;
    p.tilt += p.tiltSpeed * dt;
    p.wave += 0.18 * dt;

    drawPiece(layers[p.layer], p);
  }

  if (pieces.length) requestAnimationFrame(tick);
  else running = false;
}

function drawPiece(ctx, p) {
  const fadeIn = Math.min(1, p.life / 120);
  const fadeOut = Math.min(1, (p.maxLife - p.life) / 700);
  ctx.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut)) * (p.layer === 0 ? 0.85 : 1);

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);

  if (p.type === "streamer") {
    // curly ribbon that keeps wiggling
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const px = (t - 0.5) * p.len;
      const py = Math.sin(p.wave + t * 6) * 5 * p.depth;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = p.streamerColor;
    ctx.lineWidth = 2.4 * p.depth;
    ctx.lineCap = "round";
    ctx.stroke();
  } else {
    const flip = Math.cos(p.tilt); // the piece turning over
    ctx.scale(1, flip);

    if (p.type === "foil") {
      // brighter when facing the light, darker when turned away
      const shine = Math.pow(Math.abs(Math.sin(p.tilt + p.rot)), 3);
      const [r, g, b] = FOIL_DARK.map((d, i) => Math.round(d + (FOIL_LIGHT[i] - d) * shine));
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * 0.8);
    } else if (p.type === "dot") {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      if (flip < 0) {
        // back side of the paper is a little darker
        ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
    }
  }
  ctx.restore();
}

// ================= Unboxing sequence =================
let opened = false;

async function openGift() {
  if (opened) return;
  opened = true;
  gift.disabled = true;

  // 1. shake
  stage.classList.add("is-shaking");
  await wait(850);

  // 2. lid lifts off, the light comes on, confetti pops
  stage.classList.remove("is-shaking");
  stage.classList.add("is-open");
  lidRelease = performance.now();
  if (reduceMotion) paintGift(lidRelease);
  setTimeout(() => {
    const r = gift.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * 0.25, reduceMotion ? 30 : 130);
  }, 180);
  await wait(500);

  stage.classList.add("card-out");
  await wait(reduceMotion ? 0 : 950);

  // 5. flip and reveal the message
  card.classList.add("flipped");
  letter.classList.add("write");
  shower(reduceMotion ? 20 : 70);
  await wait(1200);
  stage.classList.add("done");
}

gift.addEventListener("click", openGift);

card.addEventListener("click", (event) => {
  if (event.target.closest("#letterPages")) return;
  if (stage.classList.contains("card-out")) card.classList.toggle("flipped");
});



addEventListener("resize", fit);
fit();
render();

const asciiGift = $("#asciiGift");
const asciiContext = asciiGift.getContext("2d");
const glyphs = ".:-=+*o%#&@";
const giftCells = [];
const boxColors = ["#f9bad6", "#f18ab9", "#dd6ba3", "#c8578e", "#ae487e"];
const giftAnimationStart = performance.now();
let lidRelease = null;

for (let row = 0; row < 23; row++) {
  for (let col = 0; col < 25; col++) {
    const x = col - 12;
    const bow = row < 5 && (
      (Math.abs(x) <= 1 && row >= 2) ||
      Math.abs(((Math.abs(x) - 5) / 5) ** 2 + ((row - 2) / 1.7) ** 2 - 1) < .58
    );
    const lid = row >= 5 && row <= 8;
    const base = row > 8 && col > 0 && col < 24;
    if (!bow && !lid && !base) continue;
    const silver = bow || Math.abs(x) <= 2 || (row === 5 || row === 8);
    const sparkle = !silver && (row * 7 + col * 13) % 37 < 2;
    giftCells.push({
      x: 42 + col * 9, y: 65 + row * 9,
      lid: !base, sparkle,
      phase: Math.sin(row * 23.17 + col * 32.83),
      color: silver ? "#e5ebf8" : boxColors[Math.min(4, Math.floor((row + col * .23) / 5.9))],
    });
  }
}

function paintGift(time) {
  if (!asciiContext) return;
  const entrance = reduceMotion ? 1 : Math.min(1, (time - giftAnimationStart) / 1500);
  const scatter = (1 - entrance) ** 3;
  const open = lidRelease === null ? 0 : reduceMotion ? 1 : Math.min(1, (time - lidRelease) / 740);
  const lift = 1 - (1 - open) ** 2;
  const ctx = asciiContext;
  ctx.clearRect(0, 0, 300, 300);
  ctx.font = "bold 10px monospace";
  ctx.textBaseline = "middle";

  for (const cell of giftCells) {
    const tick = reduceMotion ? 0 : Math.floor(time / (entrance < 1 ? 65 : 185));
    const flicker = Math.sin(tick + cell.phase * 22);
    const x = cell.x + cell.phase * scatter * 100 + (cell.lid ? lift * (cell.x - 150) * .14 : 0);
    const y = cell.y + Math.cos(cell.phase * 8) * scatter * 90 - (cell.lid ? lift * 59 : 0);
    ctx.globalAlpha = cell.lid ? (1 - .22 * lift) : .84 + .16 * flicker;
    ctx.fillStyle = cell.sparkle && flicker > -.4 ? "#fff3d1" : cell.color;
    const index = Math.abs(Math.floor(cell.phase * 53 + tick * (entrance < 1 ? 1 : .3))) % glyphs.length;
    ctx.fillText(cell.sparkle ? "+" : glyphs[index], x, y);
  }
}

if (reduceMotion) paintGift(giftAnimationStart);
else {
  let lastFrame = -Infinity;
  function animateGift(time) {
    if (time - lastFrame >= 42) {
      paintGift(time);
      lastFrame = time;
    }
    requestAnimationFrame(animateGift);
  }
  requestAnimationFrame(animateGift);
}
