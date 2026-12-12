import * as T from "three";
import { Atelier, group, paint, vec, tau } from "./paint";
const navy = "#18335a",
  indigo = "#254879",
  white = "#fff2cf",
  gold = "#ffbd42",
  light = "#ffdf7a",
  skin = "#dc8052",
  hair = "#b5afa9",
  frost = "#eee3ce",
  dark = "#462336",
  red = "#c32939";

function makeCape(root: T.Group) {
  const rows = 30,
    cols = 44;
  const geo = new T.PlaneGeometry(1, 1, cols, rows);
  const pos = geo.attributes.position;
  const tints = new Float32Array(pos.count * 3);
  const mesh = new T.Mesh(geo, paint());
  mesh.frustumCulled = false;
  root.add(mesh);
  const silk = [
    ["#ef1644", "#93052d", "#ffbd42"],
    ["#ff5923", "#be1337", "#fff0a4"],
    ["#f21778", "#911561", "#ffe181"],
    ["#8c39d8", "#431678", "#fbd676"],
    ["#156ed6", "#122e77", "#a9fff0"],
    ["#00a99c", "#0a445c", "#fff0a4"],
    ["#ffc533", "#eb5425", "#fffce0"],
  ];
  const attr = new T.BufferAttribute(tints, 3);
  geo.setAttribute("tint", attr);
  geo.setAttribute("fresh", attr);
  let dyed = 0;
  function dyeCape(level: number) {
    if (dyed === level) return;
    dyed = level;
    const [face, hem, trim] = silk[level - 1];
    const ink = new T.Color(),
      shadow = new T.Color(hem);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const a = i / cols,
          b = j / rows;
        const goldTrim =
          i === 2 ||
          i === cols - 2 ||
          j === rows - 2 ||
          j === 1 ||
          (j === rows - 5 && i % 4 === 2);
        const motif =
          level >= 3 &&
          Math.abs(
            Math.abs(i - cols / 2) + Math.abs(j - rows / 2) - level * 1.42,
          ) < 1;
        if (goldTrim || motif) ink.set(trim);
        else if (j > rows - 3 || i === 0 || i === cols) ink.set(hem);
        else ink.set(face).lerp(shadow, b * 0.43 + Math.sin(a * 25) * 0.08);
        ink.convertLinearToSRGB().toArray(tints, (j * (cols + 1) + i) * 3);
      }
    attr.needsUpdate = true;
  }
  return function sail(
    grip: T.Object3D,
    time: number,
    spin: number,
    showcase: boolean,
    velocity: number,
    level: number,
  ) {
    dyeCape(level);
    // Rebuild the fabric from the hand outwards. Its hem lags the grip during a sweep.
    const hand = root.worldToLocal(grip.getWorldPosition(vec(0, 0, 0)));
    const facing = showcase ? -1 : 1;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows;
        const fold = u * 21 - v * 2 + time * 2.1;
        const a = spin * (1.48 - 0.55 * v) + u * 0.29 + v * 0.18;
        const span = (1.26 + 0.42 * v) * u - 0.22 * v;
        const billow = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
        const sway = Math.sin(time * 3.1 + u * 5 - v * 3);
        const x =
          hand.x +
          facing * (span * Math.cos(a) + 0.091 * v * sway) -
          0.045 * velocity * v;
        const y =
          hand.y -
          1.26 * v +
          0.128 * u -
          0.173 * Math.sin(Math.PI * u) +
          v * (0.061 * Math.cos(fold) + 0.043 * sway) +
          spin * (0.58 * u + 0.17 * billow);
        const z =
          hand.z -
          span * Math.sin(a) +
          (0.054 + 0.057 * v) * Math.sin(fold) +
          0.26 * billow +
          0.074 * v * sway;
        pos.setXYZ(j * (cols + 1) + i, x, y, z);
      }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
export function dancer(parent: T.Object3D) {
  const brush = new Atelier(),
    ball = brush.ball.bind(brush),
    curve = brush.curve.bind(brush);
  const root = group(parent),
    pivot = group(root),
    torso = group(pivot, 0, 0.865),
    head = group(torso, 0, 1.13);
  ball(torso, navy, [0, 0.319, 0], [0.371, 0.528, 0.28]);
  ball(torso, white, [0, 0.52, 0.188], [0.181, 0.338, 0.155]);
  ball(torso, red, [0, 0.569, 0.327], [0.074, 0.18, 0.043]);
  ball(torso, light, [0, 0.42, 0.352], [0.042, 0.042, 0.014]);
  // Gold embroidery on the back of his jacket.
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8;
    ball(
      torso,
      gold,
      [0.108 * Math.sin(a), 0.463 + 0.113 * Math.cos(a), -0.265],
      [0.03, 0.074, 0.022],
      [0, 0, -a],
    );
  }
  ball(torso, red, [0, 0.463, -0.284], [0.056, 0.055, 0.025]);
  for (let i = 0; i < 3; i++)
    ball(
      torso,
      i === 1 ? red : gold,
      [0, 0.045 + i * 0.071, 0],
      [0.344, 0.103, 0.29],
    );
  ball(torso, "#8a3926", [0, 0.11, 0], [0.371, 0.1, 0.303]);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24;
    ball(
      torso,
      light,
      [0.365 * Math.cos(a), 0.112, 0.299 * Math.sin(a)],
      [0.022, 0.036, 0.021],
      [0, 0, 0.44],
    );
  }
  ball(torso, gold, [0, 0.112, 0.31], [0.119, 0.088, 0.026]);
  ball(torso, "#86442b", [0, 0.112, 0.334], [0.079, 0.05, 0.016]);
  ball(torso, gold, [0, 0.112, 0.348], [0.029, 0.029, 0.011]);
  // Characterful cheeks, swept silver curls, little moustache.
  ball(head, skin, [0, 0, 0], [0.482, 0.497, 0.423]);
  ball(head, hair, [0, 0.109, -0.126], [0.513, 0.488, 0.448]);
  for (let j = 0; j < 14; j++) {
    const a = (j * tau) / 14;
    const h = Math.cos(a);
    ball(
      head,
      j % 3 === 1 ? frost : "#d5cfc3",
      [Math.sin(a) * 0.414, 0.178 + 0.16 * h, Math.cos(a) * 0.361 - 0.075],
      [0.132, 0.149, 0.14],
    );
  }
  for (let i = 0; i < 5; i++) {
    ball(
      head,
      frost,
      [0.288 - 0.145 * i, 0.389 + 0.083 * Math.sin(i * 0.8), 0.191],
      [0.166, 0.162, 0.202],
      [0, 0, -0.63],
    );
  }
  ball(head, frost, [-0.111, 0.499, 0.27], [0.272, 0.118, 0.12], [0, 0, 0.324]);
  curve(
    head,
    dark,
    [
      [-0.17, -0.157, 0.388],
      [0.018, -0.227, 0.403],
      [0.157, -0.156, 0.381],
    ],
    [0.008, 0.032, 0.004],
  );
  const eyes = group(head);
  const parts = [-1, 1].map((s) => {
    ball(head, skin, [s * 0.454, -0.041, 0], [0.096, 0.128, 0.081]);
    ball(head, "#bf563e", [s * 0.467, -0.04, 0.058], [0.061, 0.069, 0.031]);
    ball(eyes, dark, [s * 0.186, 0.031, 0.39], [0.05, 0.072, 0.04]);
    ball(
      eyes,
      "#fff7ed",
      [s * 0.186 - 0.013, 0.055, 0.423],
      [0.014, 0.016, 0.012],
    );
    curve(
      head,
      frost,
      [
        [s * 0.081, 0.142, 0.405],
        [s * 0.211, 0.185, 0.368],
        [s * 0.319, 0.139, 0.324],
      ],
      [0.039, 0.049, 0.002],
    );
    ball(
      head,
      "#e75f41",
      [s * 0.284, -0.077, 0.341],
      [0.093, 0.053, 0.026],
      [0, s * 0.542, 0],
    );
    curve(
      head,
      frost,
      [
        [0, -0.119, 0.458],
        [s * 0.101, -0.114, 0.465],
        [s * 0.229, -0.161, 0.404],
        [s * 0.314, -0.113, 0.371],
      ],
      [0.049, 0.068, 0.048, 0.002],
    );
    const shoulder = group(torso, s * 0.345, 0.554, 0);
    const end = group(shoulder, s * 0.39, -0.179, 0.211);
    ball(
      torso,
      indigo,
      [s * 0.197, 0.451, 0.138],
      [0.176, 0.32, 0.149],
      [0, 0, -s * 0.316],
    );
    curve(
      torso,
      gold,
      [
        [s * 0.155, 0.209, 0.272],
        [s * 0.138, 0.43, 0.302],
        [s * 0.226, 0.733, 0.19],
      ],
      [0.025, 0.021, 0.021],
    );
    for (let i = 0; i < 4; i++) {
      ball(
        torso,
        gold,
        [s * (0.206 + 0.013 * i), 0.296 + 0.083 * i, 0.286 - 0.011 * i],
        [0.028, 0.028, 0.026],
      );
      ball(
        torso,
        gold,
        [s * 0.302, 0.27 + i * 0.078, -0.151],
        [0.034, 0.029, 0.026],
      );
    }
    curve(
      shoulder,
      navy,
      [
        [0, 0, 0],
        [s * 0.277, -0.118, 0],
        [s * 0.386, -0.184, 0.196],
      ],
      [0.146, 0.12, 0.093],
    );
    ball(
      shoulder,
      gold,
      [s * 0.062, 0.053, 0],
      [0.211, 0.123, 0.179],
      [0, 0, -s * 0.253],
    );
    ball(shoulder, light, [s * 0.061, 0.105, 0], [0.169, 0.086, 0.146]);
    for (let i = 0; i < 5; i++)
      ball(
        shoulder,
        gold,
        [s * (0.048 + 0.046 * i), -0.025 - i * 0.014, -0.116],
        [0.029, 0.113, 0.041],
        [0, 0, s * 0.24],
      );
    ball(
      end,
      gold,
      [-s * 0.04, 0.021, -0.068],
      [0.122, 0.112, 0.079],
      [0, s * 0.42, 0],
    );
    ball(end, skin, [0, -0.021, 0.026], [0.111, 0.104, 0.112]);
    ball(end, skin, [-s * 0.047, 0.055, 0.059], [0.058, 0.041, 0.065]);
    const leg = group(pivot, s * 0.156, 0.905, 0);
    ball(
      leg,
      navy,
      [s * 0.036, -0.209, 0],
      [0.153, 0.313, 0.168],
      [0, 0, s * 0.16],
    );
    ball(
      leg,
      gold,
      [s * 0.16, -0.194, -0.03],
      [0.033, 0.242, 0.064],
      [0, 0, s * 0.168],
    );
    ball(leg, red, [s * 0.079, -0.426, 0], [0.139, 0.076, 0.122]);
    const shin = group(leg, s * 0.079, -0.45, 0);
    ball(
      shin,
      white,
      [0.022 * s, -0.137, 0],
      [0.093, 0.192, 0.102],
      [0, 0, s * 0.145],
    );
    ball(
      shin,
      dark,
      [s * 0.045, -0.341, 0.06],
      [0.132, 0.112, 0.223],
      [0, s * 0.188, 0],
    );
    ball(shin, gold, [s * 0.05, -0.277, 0.186], [0.06, 0.039, 0.077]);
    return { s, leg, shin, end, shoulder };
  });
  ball(head, "#ec946a", [0, -0.046, 0.427], [0.109, 0.104, 0.089]);
  brush.finish();
  const cape = makeCape(root);
  function pose(
    t: number,
    showcase: boolean,
    velocity: number,
    stride: number,
    swing: number,
    look: number,
    level: number,
  ) {
    const running = Math.min(1, Math.abs(velocity) / 4);
    pivot.rotation.y = showcase ? 0.61 : 2.56 - 0.21 * swing;
    torso.position.y =
      0.865 +
      0.022 * Math.sin(t * 3.5) +
      running * Math.abs(Math.sin(stride)) * 0.093;
    torso.rotation.z =
      0.035 * Math.cos(3 * t) + 0.037 * velocity - 0.15 * swing;
    torso.rotation.y = -0.36 * swing;
    head.rotation.y = showcase
      ? 0.1 + Math.sin(1.6 * t) * 0.165
      : 0.36 - look * 0.21;
    head.rotation.x = -0.058 + 0.07 * Math.cos(4 * t) + 0.24 * swing;
    eyes.scale.y = 1 - 0.94 * Math.pow(Math.max(0, Math.cos(t * 1.72)), 103);
    for (const { s, leg, shin, shoulder } of parts) {
      leg.rotation.x = s * Math.sin(stride) * 0.43 * running;
      leg.rotation.z =
        s * (running * (0.075 + 0.34 * Math.cos(stride)) + 0.153 * swing);
      shin.rotation.x = -Math.max(0, s * Math.sin(stride) * 0.715) * running;
      shoulder.rotation.z =
        s === -1
          ? -0.16 - 0.78 * swing + 0.052 * Math.sin(t * 3)
          : -0.56 + 0.48 * running * Math.sin(stride) + swing * 1.24;
      shoulder.rotation.y = s === -1 ? -0.07 + 0.33 * swing : 0.2;
    }
    cape(parts[0].end, t, swing, showcase, velocity, level);
  }
  return { root, pose };
}
