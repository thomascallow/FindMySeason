import { seasons, rgbToLab, aggregate, classify, median } from "./engine.js";
const $ = (id) => document.getElementById(id),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d", { willReadFrequently: true }),
  raw = document.createElement("canvas"),
  rc = raw.getContext("2d", { willReadFrequently: true });
let samples = [],
  votes = [],
  generation = 0,
  detectorPromise,
  face = null,
  step = 0,
  current = null;
const pairs = [
  ["Spring", "Summer"],
  ["Autumn", "Winter"],
  ["Spring", "Autumn"],
  ["Summer", "Winter"],
  ["Spring", "Winter"],
  ["Summer", "Autumn"],
];
function status(s) {
  $("status").textContent = s;
}
function update() {
  $("analyse").disabled =
    samples.filter((s) => s.kind === "skin").length < 3 ||
    !$("confirm").checked;
}
function redraw() {
  ctx.drawImage(raw, 0, 0);
  for (const s of samples) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "#263b34";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
function sample(x, y, kind) {
  const r = Math.max(2, Math.round(Math.min(raw.width, raw.height) * 0.012)),
    left = Math.max(0, Math.round(x) - r),
    top = Math.max(0, Math.round(y) - r),
    w = Math.min(raw.width - left, 2 * r + 1),
    h = Math.min(raw.height - top, 2 * r + 1);
  if (w < 1 || h < 1) return;
  const d = rc.getImageData(left, top, w, h).data,
    values = [];
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3] > 240) values.push(rgbToLab([d[i], d[i + 1], d[i + 2]]));
  if (values.length) samples.push({ x, y, kind, lab: aggregate(values) });
}
async function detector() {
  if (!detectorPromise)
    detectorPromise = (async () => {
      const { FaceLandmarker, FilesetResolver } =
        await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm");
      const files = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm",
      );
      return FaceLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        numFaces: 2,
      });
    })().catch((e) => {
      detectorPromise = null;
      throw e;
    });
  return detectorPromise;
}
function manual() {
  $("manualTools").hidden = false;
  status("Select at least three skin samples on the image.");
  update();
}
$("photo").addEventListener("change", async () => {
  const file = $("photo").files[0];
  if (!file) return;
  const id = ++generation;
  samples = [];
  votes = [];
  step = 0;
  face = null;
  current = null;
  $("confirm").checked = false;
  $("output").hidden = true;
  $("empty").hidden = false;
  $("portrait").hidden = true;
  $("manualTools").hidden = true;
  update();
  try {
    if (file.size > 20 * 1024 * 1024)
      throw Error("Choose an image under 20 MB.");
    const url = URL.createObjectURL(file),
      img = new Image();
    try {
      img.src = url;
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
    if (id !== generation) return;
    const scale = Math.min(
      1,
      900 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    raw.width = canvas.width = Math.max(
      1,
      Math.round(img.naturalWidth * scale),
    );
    raw.height = canvas.height = Math.max(
      1,
      Math.round(img.naturalHeight * scale),
    );
    rc.drawImage(img, 0, 0, raw.width, raw.height);
    redraw();
    $("portrait").hidden = false;
    status("Finding facial landmarks…");
    const model = await detector();
    if (id !== generation || !$("manualTools").hidden) return;
    const found = model.detect(raw).faceLandmarks;
    if (found.length !== 1) {
      manual();
      status(
        "Exactly one face is needed for automatic sampling. Select samples manually or use another photo.",
      );
      return;
    }
    face = found[0];
    for (const n of [50, 280, 101, 330, 151]) {
      const p = face[n];
      sample(p.x * raw.width, p.y * raw.height, "skin");
    }
    redraw();
    update();
    status(
      "Skin sampled automatically. Check the sample dots; manually correct them if necessary. Optional hair sampling improves the contrast estimate.",
    );
  } catch (e) {
    if (id !== generation) return;
    if (!$("portrait").hidden) {
      manual();
      status(
        "Automatic detection unavailable. You can still select skin samples manually.",
      );
    } else {
      $("portrait").hidden = false;
      status(e.message || "Unable to open photo.");
      $("portrait").hidden = true;
      alert(e.message || "Unable to open photo.");
    }
  }
});
$("manual").onclick = manual;
$("clear").onclick = () => {
  samples = [];
  redraw();
  update();
  status("Samples cleared. Tap the portrait to select new ones.");
};
canvas.onclick = (e) => {
  if ($("manualTools").hidden) return;
  const r = canvas.getBoundingClientRect();
  sample(
    ((e.clientX - r.left) * canvas.width) / r.width,
    ((e.clientY - r.top) * canvas.height) / r.height,
    $("region").value,
  );
  redraw();
  update();
  status(
    `${samples.filter((s) => s.kind === "skin").length} skin samples, ${samples.filter((s) => s.kind === "hair").length} hair samples.`,
  );
};
$("confirm").onchange = update;
function drawDrape(target, colour) {
  const w = 220,
    h = 250;
  target.width = w;
  target.height = h;
  const c = target.getContext("2d");
  c.fillStyle = colour;
  c.fillRect(0, 0, w, h);
  let sx = 0,
    sy = 0,
    sw = raw.width,
    sh = raw.height;
  if (face) {
    const xs = face.map((p) => p.x * raw.width),
      ys = face.map((p) => p.y * raw.height);
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    sw = Math.min(raw.width, (x1 - x0) * 1.25);
    sh = Math.min(raw.height, (y1 - y0) * 1.28);
    sx = Math.max(0, Math.min(raw.width - sw, (x0 + x1 - sw) / 2));
    sy = Math.max(0, Math.min(raw.height - sh, (y0 + y1 - sh) / 2));
  }
  const scale = Math.min(172 / sw, 210 / sh),
    dw = sw * scale,
    dh = sh * scale;
  c.save();
  c.beginPath();
  c.ellipse(w / 2, h / 2, 83, 105, 0, 0, Math.PI * 2);
  c.clip();
  c.drawImage(raw, sx, sy, sw, sh, (w - dw) / 2, (h - dh) / 2, dw, dh);
  c.restore();
}
function preview(name) {
  const colour = seasons[name].colours[0];
  $("drape").style.background = colour;
  drawDrape($("preview"), colour);
  for (const b of $("drapeButtons").children)
    b.setAttribute("aria-pressed", String(b.textContent === name));
}
function render() {
  const skin = samples.filter((s) => s.kind === "skin").map((s) => s.lab),
    hair = samples.filter((s) => s.kind === "hair").map((s) => s.lab);
  current = classify(
    aggregate(skin),
    hair.length ? aggregate(hair) : null,
    votes,
  );
  const best = current.scores[0],
    next = current.scores[1];
  $("empty").hidden = true;
  $("output").hidden = false;
  $("season").textContent =
    current.margin < 5 ? `${best.name} / ${next.name}` : best.name;
  $("explanation").textContent = seasons[best.name].description;
  $("margin").textContent =
    (current.margin < 5
      ? "Close result: the leading seasons are difficult to distinguish. "
      : "Provisional result. ") +
    `Fit gap ${current.margin.toFixed(1)} points. Not a probability or accuracy measure.`;
  const spread =
    Math.max(...skin.map((s) => s[0])) - Math.min(...skin.map((s) => s[0]));
  if (spread > 18)
    $("margin").textContent +=
      " Large variation in sampled lightness; retake in even lighting.";
  $("palette").replaceChildren(
    ...seasons[best.name].colours.map((col) => {
      const el = document.createElement("div");
      el.className = "swatch";
      const chip = document.createElement("div");
      chip.className = "chip";
      chip.style.background = col;
      el.append(chip, col);
      return el;
    }),
  );
  $("scores").replaceChildren(
    ...current.scores.map((s) => {
      const el = document.createElement("div");
      el.className = "score";
      const n = document.createElement("span"),
        t = document.createElement("div"),
        bar = document.createElement("i"),
        v = document.createElement("span");
      n.textContent = s.name;
      t.className = "track";
      bar.style.width = s.fit + "%";
      t.append(bar);
      v.textContent = s.fit.toFixed(0);
      el.append(n, t, v);
      return el;
    }),
  );
  $("features").textContent =
    `L* ${current.L.toFixed(1)} · a* ${current.a.toFixed(1)} · b* ${current.b.toFixed(1)} · C* ${current.C.toFixed(1)} · hue ${current.h.toFixed(1)}°${current.contrast === null ? " · hair not sampled" : ` · hair contrast ${current.contrast.toFixed(1)}`}`;
  $("drapeButtons").replaceChildren(
    ...Object.keys(seasons).map((name) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => preview(name);
      return b;
    }),
  );
  preview(best.name);
  renderQuestion();
}
function renderQuestion() {
  if (step >= pairs.length) {
    $("question").textContent =
      "Comparisons complete. Your selections have adjusted the estimate.";
    $("choices").replaceChildren();
    $("skip").hidden = true;
    return;
  }
  $("skip").hidden = false;
  $("question").textContent =
    `Comparison ${step + 1} of ${pairs.length}: which surrounding colour suits you better?`;
  $("choices").replaceChildren(
    ...pairs[step].map((name) => {
      const b = document.createElement("button"),
        c = document.createElement("canvas");
      drawDrape(c, seasons[name].colours[step % seasons[name].colours.length]);
      b.append(c, name);
      b.onclick = () => {
        votes.push(name);
        step++;
        render();
      };
      return b;
    }),
  );
}
$("analyse").onclick = () => {
  votes = [];
  step = 0;
  render();
};
$("skip").onclick = () => {
  step++;
  renderQuestion();
};
$("resetVotes").onclick = () => {
  votes = [];
  step = 0;
  render();
};
