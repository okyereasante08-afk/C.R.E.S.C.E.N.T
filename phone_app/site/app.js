import { DISC, findDisc, measure, normalise } from "./photo.js";
import { judge, PASS } from "./checks.js";
import { modelStatus, predict } from "./model.js";

const $ = (id) => document.getElementById(id);
let stream = null, shown = "home", report = false;

const pixels = (source, width, height, crop = [0, 0, width, height]) => {
  const canvas = new OffscreenCanvas(width, height), ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, ...crop, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
};

function inspect(img) {
  const disc = findDisc(img), view = disc && normalise(img, disc);
  return { disc, view, checks: judge(img, disc, view && measure(view)) };
}

/* Screens. The address after # names the screen, so the phone's own Back button works. */
function route() {
  let name = location.hash.slice(1) || "home";
  if (!["home", "camera", "report"].includes(name) || (name === "report" && !report)) name = "home";
  shown = name;
  for (const s of ["home", "camera", "report"]) $(s).hidden = s !== name;
  scrollTo(0, 0);
  if (name === "camera") startCamera();
  else stopCamera();
  if (name === "report") $("verdict").focus();
}
const go = (name) => (location.hash === `#${name}` ? route() : (location.hash = name));

/* Camera */
async function startCamera() {
  stopCamera();
  $("shutter").disabled = true;
  $("hint").textContent = "Starting the camera.";
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1920 } },
    });
    if (shown !== "camera" || document.hidden) return s.getTracks().forEach((t) => t.stop());
    stopCamera(); // a second start may have finished first
    stream = s;
    $("video").srcObject = s;
    await $("video").play();
    $("shutter").disabled = false;
    watch(s);
  } catch {
    if (shown === "camera") $("hint").textContent = "The camera did not open. Allow camera access in your browser, or go back and choose a photo.";
  }
}

function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $("video").srcObject = null;
}

/** The square part of the camera picture that the round eyepiece shows. */
function frame(limit = Infinity) {
  const v = $("video"), side = Math.min(v.videoWidth, v.videoHeight), out = Math.min(side, limit);
  return pixels(v, out, out, [(v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side]);
}

async function watch(s) {
  while (stream === s) {
    if ($("video").videoWidth) {
      const { checks } = inspect(frame(DISC));
      const focus = checks.find((c) => c.id === "focus"), bad = checks.find((c) => !c.ok);
      const fill = focus.value ? Math.min(100, (focus.value / PASS.sharp) * 100) : 0;
      $("focusArc").style.strokeDasharray = `${fill} 100`;
      $("eyepiece").classList.toggle("sharp", focus.ok);
      const hint = bad ? bad.fix : "Good. Hold still and take the photo.";
      if ($("hint").textContent !== hint) $("hint").textContent = hint;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
}

/* Checking one photo */
async function check(getImage) {
  $("busy").hidden = false;
  $("problem").hidden = true;
  await new Promise((r) => setTimeout(r, 50)); // lets the message appear before the heavy work
  try {
    const img = await getImage(), found = inspect(img), good = found.checks.every((c) => c.ok);
    const answer = good ? await predict(found.view) : null;
    draw(img, found.disc);
    fill(found.checks, good, answer, await modelStatus());
    report = true;
    go("report");
  } catch {
    $("problem").textContent = "That file could not be opened as a photo. Choose a JPEG or PNG.";
    $("problem").hidden = false;
    go("home");
  } finally {
    $("busy").hidden = true;
  }
}

function draw(img, disc) {
  const c = $("shot"), ctx = c.getContext("2d");
  c.width = img.width;
  c.height = img.height;
  ctx.putImageData(img, 0, 0);
  if (!disc) return;
  ctx.lineWidth = Math.max(img.width, img.height) / 120;
  ctx.strokeStyle = "#ffd23f";
  ctx.beginPath();
  ctx.arc(disc.x, disc.y, disc.r, 0, 2 * Math.PI);
  ctx.stroke();
}

function fill(checks, good, answer, status) {
  $("verdict").textContent = good ? "Photo is good enough" : "Take this photo again";
  $("result").className = `tile wide ${good ? "violet" : "plain"}`;
  // There is no wording here for a positive or negative result: it gets written with the first real model.
  $("resultTitle").textContent = "No sickle cell result";
  $("resultText").textContent = !good
    ? "The app does not look for sickled cells in a photo that fails a check."
    : status === "unsupported" || answer !== null
      ? "A model file is listed, but this version of the app cannot run it yet."
      : "No model has been trained yet, so the app cannot say whether this photo has sickled cells. This is not a negative result.";
  $("checks").replaceChildren(...[...checks].sort((a, b) => a.ok - b.ok).map((c) => {
    const li = document.createElement("li"), b = document.createElement("b");
    li.className = c.ok ? "" : "bad";
    b.textContent = `${c.name}: ${c.ok ? "fine" : c.problem}`;
    li.append(b, c.ok ? "" : c.fix);
    return li;
  }));
}

$("openCamera").onclick = () => go("camera");
$("again").onclick = () => go("camera");
$("shutter").onclick = () => check(() => frame());
$("choose").onchange = (e) => {
  const [file] = e.target.files;
  e.target.value = "";
  if (file) check(async () => {
    const bmp = await createImageBitmap(file), k = Math.min(1, 4000 / Math.max(bmp.width, bmp.height));
    return pixels(bmp, Math.round(bmp.width * k), Math.round(bmp.height * k), [0, 0, bmp.width, bmp.height]);
  });
};
for (const b of document.querySelectorAll(".back")) b.onclick = () => go("home");
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => (document.hidden ? stopCamera() : shown === "camera" && startCamera()));

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
  navigator.serviceWorker.ready.then(() => ($("offline").textContent = "Saved. The app opens with no connection."))
} else $("offline").textContent = "Not available at this address. See the README for how to open the app.";
route();
