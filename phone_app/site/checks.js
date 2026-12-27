// Decides whether a photo is good enough. The pass marks were set against the 569 photos of the Uganda
// smartphone smear dataset and copies of them made blurry, dark, overexposed or shaded on one side.
// They have not been tested on photos from any other phone or microscope. See the README for the figures.

export const PASS = { round: 0.85, radius: 400, light: 110, burnt: 0.25, even: 0.75, sharp: 0.25, spread: 5 };

export function judge(img, disc, m) {
  const view = !!disc && disc.round >= PASS.round;
  const checks = [
    { id: "view", name: "Round view", ok: view, problem: "not found",
      fix: "Point the camera down the microscope until one bright circle with a dark edge is in the picture." },
  ];
  if (!view) return [...checks, { id: "focus", name: "Focus", ok: false, problem: "not checked", fix: "Focus is checked once the round view is found." }];
  return [
    ...checks,
    { id: "size", name: "Size", ok: disc.r >= PASS.radius, problem: "too small",
      fix: "Move closer so the round view fills more of the picture, or use a larger photo." },
    { id: "light", name: "Light", ok: m.light >= PASS.light && m.burnt <= PASS.burnt,
      problem: m.light < PASS.light ? "too dark" : "too bright",
      fix: m.light < PASS.light ? "Turn the microscope lamp up." : "Turn the microscope lamp down. Bright areas have lost their detail." },
    { id: "even", name: "Evenness", ok: m.even >= PASS.even, problem: "one side is darker",
      fix: "Centre the phone over the eyepiece so the light is the same all the way across." },
    { id: "focus", name: "Focus", ok: m.sharp >= PASS.sharp && m.spread >= PASS.spread, value: m.spread >= PASS.spread ? m.sharp : 0,
      problem: m.spread >= PASS.spread ? "too blurry" : "nothing to focus on",
      fix: "Turn the microscope's focus knob slowly until the cell edges look crisp, and hold the phone still." },
  ];
}
