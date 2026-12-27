// app.js - the page: draws the chart, the enlarged peak and the collision in 3D.
const $ = (id) => document.getElementById(id);
const LOW = 0.3, HIGH = 200;                 // the chart goes from 0.3 to 200 GeV
const BINS = 520;

const ABOUT = {
  "rho / omega": "Two light particles with almost the same mass, so here they look like one peak.",
  "phi": "A little heavier than a proton. It is made of a strange quark and its antiquark.",
  "J/psi": "Found in 1974 by two teams at the same time. It proved that a fourth quark exists.",
  "psi(2S)": "The same quarks as in the J/psi, but with more energy, so it is heavier.",
  "Upsilon(1S)": "Ten times heavier than a proton. In 1977 it revealed the fifth quark.",
  "Upsilon(2S)": "The heavier brother of the Upsilon. The least certain peak here, but still above 5 sigma.",
  "Z boson": "It carries the weak force and weighs as much as 97 protons. Discovered at CERN in 1983.",
};

// ---------- Unpacking the masses ----------

const text = atob(MASSES);
const masses = new Float32Array(text.length / 2);
for (let i = 0; i < masses.length; i++) {
  const packed = text.charCodeAt(2 * i) + 256 * text.charCodeAt(2 * i + 1);
  masses[i] = 0.25 * Math.exp(packed / 65535 * Math.log(300 / 0.25));
}

let amount = masses.length;                  // how many collisions are used now
let chosen = PEAKS.findIndex((p) => p.name === "Z boson");
let example = 0;

// ---------- The same test as in peaks.py ----------

function count(low, high) {
  let n = 0;
  for (let i = 0; i < amount; i++) if (masses[i] >= low && masses[i] < high) n++;
  return n;
}

function certainty({ mass, half }) {
  const middle = count(mass - half, mass + half);
  const sides = count(mass - 3 * half, mass - half) + count(mass + half, mass + 3 * half);
  const luck = Math.sqrt(sides / 2 + sides / 4);
  return { sigma: luck ? (middle - sides / 2) / luck : 0, extra: middle - sides / 2 };
}

const isFound = (peak) => {
  const { sigma, extra } = certainty(peak);
  return sigma >= 5 && extra >= 50;
};

// ---------- Helpers for drawing ----------

function color(name) {
  document.body.style.setProperty("outline-color", `var(--${name})`);
  return getComputedStyle(document.body).outlineColor;
}

function prepare(canvas) {
  const sharp = window.devicePixelRatio || 1;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  canvas.width = width * sharp;
  canvas.height = height * sharp;
  const pen = canvas.getContext("2d");
  pen.scale(sharp, sharp);
  pen.font = "14px Inter, system-ui, sans-serif";
  return { pen, width, height };
}

// ---------- The big chart ----------

const chartX = (mass, width) => 52 + Math.log(mass / LOW) / Math.log(HIGH / LOW) * (width - 64);

function drawChart() {
  const { pen, width, height } = prepare($("chart"));
  const bins = new Uint32Array(BINS);
  for (let i = 0; i < amount; i++) {
    const b = Math.floor(Math.log(masses[i] / LOW) / Math.log(HIGH / LOW) * BINS);
    if (b >= 0 && b < BINS) bins[b]++;
  }
  const bottom = height - 46, top = 52;
  const most = Math.max(10, ...bins) * 1.1;
  const y = (n) => bottom - Math.log10(Math.max(n, 0.7) / 0.7) / Math.log10(most / 0.7) * (bottom - top);
  const step = (width - 64) / BINS;

  // Grid and numbers. Both axes are logarithmic: every line on the left is ten times more.
  pen.fillStyle = color("quiet");
  pen.strokeStyle = color("line");
  for (let n = 1; n < most; n *= 10) {
    pen.beginPath();
    pen.moveTo(52, y(n));
    pen.lineTo(width - 12, y(n));
    pen.stroke();
    pen.textAlign = "right";
    pen.fillText(n.toLocaleString("en"), 44, y(n) + 5);
  }
  pen.textAlign = "center";
  for (const m of width < 600 ? [0.5, 1, 3, 10, 30, 100] : [0.5, 1, 2, 5, 10, 20, 50, 100]) {
    pen.fillText(m, chartX(m, width), bottom + 20);
  }
  pen.fillText("Mass of the muon pair in GeV", 52 + (width - 64) / 2, bottom + 41);
  pen.textAlign = "left";
  pen.fillText("Pairs", 8, 16);

  // The histogram.
  pen.fillStyle = color("blue");
  for (let b = 0; b < BINS; b++) if (bins[b]) pen.fillRect(52 + b * step, y(bins[b]), Math.max(step, 0.7) + 0.3, bottom - y(bins[b]));

  // The peaks that are already discovered.
  let found = 0;
  PEAKS.forEach((peak, i) => {
    if (!isFound(peak)) return;
    found++;
    const x = chartX(peak.mass, width);
    const from = Math.floor(Math.log((peak.mass - peak.half) / LOW) / Math.log(HIGH / LOW) * BINS);
    const to = Math.floor(Math.log((peak.mass + peak.half) / LOW) / Math.log(HIGH / LOW) * BINS);
    pen.fillStyle = color("red");
    let highest = 0;
    for (let b = from; b <= to; b++) {
      highest = Math.max(highest, bins[b]);
      pen.fillRect(52 + b * step, y(bins[b]), Math.max(step, 0.7) + 0.3, bottom - y(bins[b]));
    }
    // Names of close neighbours go to the left and to the right, so they do not cover each other.
    const near = (other) => other && Math.abs(chartX(other.mass, width) - x) < 90;
    const row = peak.mass > 2 && peak.mass < 5 ? 40 : 20;
    const short = width < 600 ? peak.name.replace("Upsilon", "Υ").replace(" boson", "").replace(" / ", "/").replace("omega", "ω").replace("rho", "ρ") : peak.name;
    pen.strokeStyle = color("red");
    pen.beginPath();
    pen.moveTo(x, row + 5);
    pen.lineTo(x, y(highest) - 3);
    pen.stroke();
    const side = near(PEAKS[i + 1]) && i % 2 === 0 ? 3 : near(PEAKS[i - 1]) ? -3 : 0;
    pen.textAlign = side > 0 ? "right" : side < 0 ? "left" : "center";
    pen.font = "600 14px Inter, system-ui, sans-serif";
    pen.fillText(short, x + side, row);
  });
  $("found").textContent = found;
  $("amountText").textContent = amount.toLocaleString("en");
}

$("chart").addEventListener("pointermove", (event) => {
  const box = $("chart").getBoundingClientRect();
  const part = (event.clientX - box.left - 52) / (box.width - 64);
  if (part < 0 || part > 1) return;
  const mass = LOW * Math.exp(part * Math.log(HIGH / LOW));
  $("read").textContent = `${count(mass * 0.99, mass * 1.01).toLocaleString("en")} pairs have a mass between ` +
    `${(mass * 0.99).toPrecision(3)} and ${(mass * 1.01).toPrecision(3)} GeV.`;
});

// ---------- One peak, enlarged ----------

function drawZoom() {
  const { pen, width, height } = prepare($("zoom"));
  const { mass, half } = PEAKS[chosen];
  const low = mass - 3 * half, high = mass + 3 * half, bars = 48;
  const bins = new Uint32Array(bars);
  for (const m of masses) if (m >= low && m < high) bins[Math.floor((m - low) / (high - low) * bars)]++;
  const most = Math.max(...bins), bottom = height - 26, step = width / bars;
  bins.forEach((n, b) => {
    pen.fillStyle = b >= bars / 3 && b < bars * 2 / 3 ? color("red") : color("blue");
    pen.fillRect(b * step, bottom - n / most * (bottom - 6), step - 1, n / most * (bottom - 6));
  });
  pen.fillStyle = color("quiet");
  pen.textAlign = "left";
  pen.fillText(low.toPrecision(3) + " GeV", 0, height - 6);
  pen.textAlign = "right";
  pen.fillText(high.toPrecision(3) + " GeV", width, height - 6);
}

// ---------- The collision in 3D ----------

let turn = 0.7, tilt = 0.35, grow = 1, dragging = null;

// A magnet bends the path of a charged particle: slow particles bend a lot, fast ones almost not.
function path([px, py, pz, charge]) {
  const speed = Math.hypot(px, py);
  const radius = speed / (0.3 * 3.8);        // the CMS magnet has 3.8 tesla, the result is in metres
  let angle = Math.atan2(py, px), x = 0, y = 0, z = 0;
  const points = [[0, 0, 0]];
  for (let i = 0; i < 400; i++) {
    const inside = Math.hypot(x, y) < 3;     // outside the magnet we draw a straight line
    if (inside) angle -= charge * 0.05 / radius;
    x += Math.cos(angle) * 0.05;
    y += Math.sin(angle) * 0.05;
    z += pz / speed * 0.05;
    points.push([x, y, z]);
    if (Math.hypot(x, y) > 6 || Math.abs(z) > 8) break;
  }
  return points;
}

function drawEvent() {
  const { pen, width, height } = prepare($("event"));
  const size = Math.min(width / 21, height / 17);
  const place = ([x, y, z]) => {
    const across = z * Math.cos(turn) + x * Math.sin(turn);
    const deep = -z * Math.sin(turn) + x * Math.cos(turn);
    const up = y * Math.cos(tilt) - deep * Math.sin(tilt);
    const zoom = 24 / (24 + y * Math.sin(tilt) + deep * Math.cos(tilt));     // far things are smaller
    return [width / 2 + across * size * zoom, height / 2 - up * size * zoom];
  };
  const line = (points, style, thick) => {
    pen.strokeStyle = style;
    pen.lineWidth = thick;
    pen.beginPath();
    points.forEach((p, i) => pen[i ? "lineTo" : "moveTo"](...place(p)));
    pen.stroke();
  };

  // The detector: an inner cylinder (the magnet) and an outer one (the muon chambers).
  const circle = (r, z) => Array.from({ length: 49 }, (_, i) => [r * Math.cos(i * Math.PI / 24), r * Math.sin(i * Math.PI / 24), z]);
  for (const [r, long, style] of [[3, 5, color("quiet")], [6, 7, color("line")]]) {
    for (const z of [-long, 0, long]) line(circle(r, z), style, 1);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      line([[r * Math.cos(a), r * Math.sin(a), -long], [r * Math.cos(a), r * Math.sin(a), long]], style, 0.6);
    }
  }
  line([[0, 0, -8.5], [0, 0, 8.5]], color("ink"), 1);                        // the two proton beams

  const event = PEAKS[chosen].events[example];
  for (const muon of event) {
    const points = path(muon);
    line(points.slice(0, Math.ceil(points.length * grow)), color(muon[3] > 0 ? "red" : "blue"), 4);
  }
  const [cx, cy] = place([0, 0, 0]);
  pen.fillStyle = color("ink");
  pen.beginPath();
  pen.arc(cx, cy, 5, 0, 7);
  pen.fill();
}

$("event").addEventListener("pointerdown", (event) => {
  dragging = [event.clientX, event.clientY];
  $("event").setPointerCapture(event.pointerId);
});
$("event").addEventListener("pointermove", (event) => {
  if (!dragging) return;
  turn += (event.clientX - dragging[0]) * 0.01;
  tilt = Math.max(-1.4, Math.min(1.4, tilt + (event.clientY - dragging[1]) * 0.01));
  dragging = [event.clientX, event.clientY];
  drawEvent();
});
for (const name of ["pointerup", "pointercancel"]) $("event").addEventListener(name, () => { dragging = null; });

// ---------- Choosing ----------

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

function choose(i) {
  chosen = i;
  const peak = PEAKS[i];
  $("particles").innerHTML = PEAKS.map((p, j) => `<button type="button" data-i="${j}" class="${j === i ? "now" : ""}">${p.name}</button>`).join("");
  $("name").textContent = peak.name;
  $("about").textContent = ABOUT[peak.name] || "";
  $("mass").textContent = peak.mass.toFixed(3) + " GeV";
  $("official").textContent = peak.official.toFixed(3) + " GeV";
  $("difference").textContent = (Math.abs(peak.mass / peak.official - 1) * 100).toFixed(2) + "%";
  $("sigma").textContent = peak.sigma.toFixed(1) + " sigma";
  drawZoom();
  showEvent(0);
}

function showEvent(i) {
  example = i % PEAKS[chosen].events.length;
  $("which").textContent = `${example + 1} of ${PEAKS[chosen].events.length}`;
  grow = calm ? 1 : 0;
  const start = performance.now();
  (function fly(now) {
    grow = calm ? 1 : Math.max(0, Math.min(1, (now - start) / 700));
    drawEvent();
    if (grow < 1) requestAnimationFrame(fly);
  })(start);
}

$("particles").addEventListener("click", (event) => {
  if (event.target.dataset.i) choose(Number(event.target.dataset.i));
});
$("next").addEventListener("click", () => showEvent(example + 1));

// ---------- Collecting collisions ----------

let collecting = 0;

function setAmount(power) {
  amount = Math.min(masses.length, Math.round(10 ** power));
  $("amount").value = power;
  drawChart();
}

$("amount").addEventListener("input", () => {
  collecting++;
  setAmount(Number($("amount").value));
});

$("play").addEventListener("click", () => {
  const mine = ++collecting, start = performance.now();
  (function collect(now) {
    if (mine !== collecting) return;
    const part = Math.max(0, Math.min(1, (now - start) / 7000));
    setAmount(2 + 3 * part);
    if (part < 1) requestAnimationFrame(collect);
  })(start);
});

// ---------- Start ----------

function drawAll() {
  drawChart();
  drawZoom();
  drawEvent();
}

setAmount(5);
choose(chosen);
window.addEventListener("resize", drawAll);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", drawAll);
if (document.fonts) document.fonts.ready.then(drawAll);
