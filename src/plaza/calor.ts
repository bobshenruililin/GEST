import * as T from "three";
import { Atelier, group, tau } from "./paint";
import type { Pigment } from "./paint";
import { clamp } from "./game";
const red: Pigment = ["#e33726", "#198fab"],
  orange: Pigment = ["#ff7523", "#43c9ce"],
  yellow: Pigment = ["#ffc134", "#95f4de"],
  lemon: Pigment = ["#ffe482", "#e4ffeb"],
  rust: Pigment = ["#a52731", "#25517d"];
const dark = "#442037",
  cream = "#fff2c7";
export function calor(parent: T.Object3D) {
  const brush = new Atelier();
  const ball = brush.ball.bind(brush),
    curve = brush.curve.bind(brush);
  const root = group(parent),
    body = group(root, 0, 1.37),
    mane = group(body);
  ball(body, red, [0, -0.1, -0.18], [1.2, 1.064, 1.02]);
  ball(body, orange, [0, -0.08, 0.056], [1.1, 1.04, 1.02]);
  ball(body, yellow, [0, -0.22, 0.31], [0.988, 0.846, 0.825]);
  const eyes = group(body, 0, -0.035, 0);
  const limbs = [-1, 1].map((s) => {
    const arm = group(body, s * 1.04, -0.2, 0);
    ball(arm, red, [s * 0.18, -0.09, 0], [0.44, 0.26, 0.31], [0, 0, -s * 0.5]);
    ball(arm, orange, [s * 0.47, -0.26, 0.04], [0.315, 0.32, 0.32]);
    for (let i = 0; i < 3; i++)
      ball(
        arm,
        yellow,
        [s * (0.59 + i * 0.034), -0.135 - i * 0.113, 0.19],
        [0.118, 0.085, 0.09],
      );
    const foot = group(root, s * 0.54, 0.43, 0);
    ball(foot, rust, [0, -0.14, 0.15], [0.362, 0.268, 0.505]);
    ball(foot, red, [s * 0.02, -0.05, 0.1], [0.326, 0.274, 0.42]);
    // Two curls like rising heat. Gold stripes accent the spiralling silhouette.
    curve(
      mane,
      orange,
      [
        [s * 0.75, 0.4, 0],
        [s * 1.3, 0.66, -0.07],
        [s * 1.57, 1.12, -0.07],
        [s * 1.35, 1.43, -0.04],
        [s * 1.13, 1.28, 0.03],
        [s * 1.25, 1.1, 0.06],
      ],
      [0.34, 0.32, 0.215, 0.128, 0.072, 0.003],
      28,
    );
    curve(
      mane,
      lemon,
      [
        [s * 0.74, 0.45, 0.307],
        [s * 1.28, 0.68, 0.242],
        [s * 1.57, 1.12, 0.144],
        [s * 1.36, 1.43, 0.087],
        [s * 1.16, 1.34, 0.055],
      ],
      [0.017, 0.071, 0.05, 0.043, 0.001],
      24,
    );
    ball(
      body,
      "#ed6133",
      [s * 0.71, -0.303, 0.908],
      [0.198, 0.099, 0.067],
      [0, s * 0.52, 0],
    );
    for (let j = 0; j < 3; j++)
      ball(
        body,
        cream,
        [s * (0.602 + 0.063 * j), -0.306 + (j % 2) * 0.052, 0.994 - 0.026 * j],
        [0.022, 0.02, 0.016],
      );
    const eye = group(eyes, s * 0.391, 0, 1);
    ball(eye, dark, [0, 0, 0], [0.308, 0.36, 0.146], [0, s * 0.19, 0]);
    ball(eye, cream, [0, -0.027, 0.03], [0.29, 0.32, 0.161], [0, s * 0.19, 0]);
    const pupil = group(eye, 0, -0.03, 0.17);
    ball(pupil, dark, [0, 0, 0], [0.156, 0.202, 0.065]);
    ball(pupil, "#fffbe1", [-0.047, 0.064, 0.059], [0.051, 0.054, 0.029]);
    ball(pupil, "#ffdb83", [0.06, -0.061, 0.059], [0.022, 0.024, 0.013]);
    const brow = group(body, s * 0.4, 0.258, 1.08);
    curve(
      brow,
      dark,
      [
        [-s * 0.297, -0.007, 0.084],
        [-s * 0.06, 0.115, 0.031],
        [s * 0.176, 0.22, -0.03],
        [s * 0.427, 0.212, -0.16],
      ],
      [0.066, 0.112, 0.093, 0.003],
    );
    return { s, arm, foot, pupil, brow };
  });
  const mouth = group(body, 0, -0.5, 1.086);
  ball(mouth, dark, [0, 0, 0], [0.358, 0.179, 0.055], [0, 0, 0.105]);
  ball(
    mouth,
    "#fa7860",
    [0.04, -0.081, 0.042],
    [0.17, 0.068, 0.02],
    [0, 0, 0.13],
  );
  for (const s of [-1, 1])
    ball(
      mouth,
      cream,
      [s * 0.209, 0.058 + s * 0.02, 0.038],
      [0.054, 0.064, 0.025],
    );
  // Offset crest and smaller sparks flicker independently.
  for (let i = 0; i < 9; i++) {
    const angle = -1.43 + i * 0.356;
    const a = Math.sin(angle),
      b = Math.cos(angle);
    ball(
      mane,
      i % 2 ? red : orange,
      [a * 0.96, b * 0.99, -0.42],
      [0.361, 0.42, 0.47],
    );
  }
  const crest = group(mane, 0, 0.74, 0.18);
  curve(
    crest,
    red,
    [
      [0, -0.09, 0],
      [-0.05, 0.32, 0],
      [0.31, 0.72, -0.03],
      [0.14, 1.24, -0.14],
    ],
    [0.69, 0.581, 0.312, 0.001],
    23,
  );
  curve(
    crest,
    orange,
    [
      [-0.09, -0.028, 0.23],
      [0.05, 0.31, 0.3],
      [0.36, 0.62, 0.244],
      [0.19, 1.13, -0.04],
    ],
    [0.547, 0.396, 0.244, 0.001],
    21,
  );
  curve(
    crest,
    yellow,
    [
      [-0.124, -0.016, 0.666],
      [-0.08, 0.247, 0.618],
      [0.214, 0.532, 0.52],
      [0.199, 0.779, 0.326],
    ],
    [0.012, 0.156, 0.11, 0.001],
    19,
  );
  curve(
    crest,
    yellow,
    [
      [0.21, -0.12, 0.5],
      [0.55, 0.146, 0.375],
      [0.65, 0.53, 0.061],
    ],
    [0.217, 0.155, 0.001],
  );
  curve(
    crest,
    orange,
    [
      [-0.2, -0.021, 0.45],
      [-0.517, 0.215, 0.292],
      [-0.84, 0.397, 0.131],
      [-0.757, 0.667, -0.08],
    ],
    [0.28, 0.275, 0.12, 0.001],
  );
  const wisps = Array.from({ length: 8 }, (_, i) => {
    const wisp = group(root);
    const r = 0.063 + 0.026 * (i % 3);
    ball(
      wisp,
      i % 2 ? yellow : orange,
      [0, 0, 0],
      [r, r * 1.95, r],
      [0, 0, -0.3 + (i % 3) * 0.14],
    );
    return wisp;
  });
  brush.finish();
  function pose(
    t: number,
    run: number,
    temper: number,
    joy: number,
    look: number,
    boost: number,
  ) {
    const cold = clamp(joy);
    brush.material.uniforms.cool.value = cold;
    const bob =
      Math.sin(t * 4) * 0.045 + Math.abs(Math.sin(t * 13)) * run * 0.16;
    body.position.y = 1.37 + bob - 0.17 * temper;
    body.rotation.z = 0.038 * Math.sin(t * 3) + 0.076 * run * Math.sin(t * 13);
    body.rotation.x = temper * 0.09 + run * 0.036 - 0.12 * cold;
    body.scale.set(1 + 0.08 * temper, 1 - 0.12 * temper, 1);
    mane.rotation.z = 0.048 * Math.sin(t * 3.8);
    crest.rotation.z = 0.14 * Math.sin(4.75 * t);
    crest.scale.y = 0.99 + 0.088 * Math.sin(7 * t) + boost * 0.33;
    eyes.scale.y = 1 - 0.94 * Math.pow(Math.max(0, Math.cos(2.38 * t)), 112);
    mouth.scale.y = 0.6 + 0.29 * Math.sin(t * 4) + temper * 0.32 + cold * 0.45;
    for (const { arm, s, foot, pupil, brow } of limbs) {
      arm.rotation.z =
        s * (0.16 + 0.17 * Math.sin(t * 4) + 0.84 * cold + 0.8 * temper) +
        run * 0.42 * Math.sin(t * 13);
      arm.rotation.y = run * 0.76 * Math.sin(t * 13);
      foot.position.z = s * run * 0.51 * Math.sin(t * 13);
      foot.position.y =
        0.43 + Math.max(0, s * run * 0.39 * Math.cos(t * 13)) + cold * 0.12;
      foot.rotation.x = 0.5 * run * s * Math.cos(t * 13);
      pupil.position.x = -s * 0.042 + look * 0.05;
      brow.rotation.z = s * (0.1 + temper * 0.37 - 0.58 * cold);
      brow.position.y = 0.258 + 0.025 * Math.cos(3 * t + s) + 0.075 * cold;
    }
    wisps.forEach((w, i) => {
      const f = (i / 8 + t * (0.61 + 0.059 * i + run * 0.4)) % 1;
      w.position.set(
        (i % 2 === 0 ? 1 : -1) * (1.22 + 0.5 * Math.cos(f * tau + i)),
        1.6 + f * 2,
        -0.33 - 0.53 * f,
      );
      w.scale.setScalar((0.97 + boost * 0.62) * Math.sin(f * Math.PI));
    });
  }
  return { root, pose };
}
