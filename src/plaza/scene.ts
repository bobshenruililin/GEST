import * as T from "three";
import { calor } from "./calor";
import { dancer } from "./dancer";
import { Atelier, group, shade, tau } from "./paint";
import { mosaic } from "./mosaic";
import { clamp, ease, laneX, tileZ, type PlazaGame } from "./game";

function orchard(scene: T.Scene, renderer: T.WebGLRenderer) {
  const brush = new Atelier(),
    ball = brush.ball.bind(brush);
  const sprout = new T.Scene();
  brush.curve(
    sprout,
    "#794330",
    [
      [0, 0, 0],
      [0.066, 0.8, 0],
      [-0.19, 1.69, 0],
      [0, 2.2, 0],
    ],
    [0.145, 0.1, 0.09, 0.01],
  );
  for (let j = 0; j < 14; j++) {
    const theta = (j * tau) / 14;
    ball(
      sprout,
      ["#276247", "#438343", "#799f33", "#3b7c51"][j % 4],
      [0.68 * Math.sin(theta), 1.84 + 0.7 * Math.cos(theta), 0],
      [0.495, 0.48, 0.51],
    );
  }
  ball(sprout, "#478338", [0, 1.83, 0.16], [0.91, 0.87, 0.61]);
  for (let j = 0; j < 43; j++) {
    const a = 2.4 * j,
      r = Math.sqrt(j / 43);
    const x = Math.sin(a),
      y = Math.cos(a);
    const pos: [number, number, number] = [
      r * x,
      1.84 + r * y,
      0.815 - r * 0.273,
    ];
    ball(
      sprout,
      j % 4 === 2 ? "#85aa39" : "#62953b",
      pos,
      [0.086, 0.19, 0.085],
      [0, 0, a * 0.72],
    );
    if (j % 3 === 1) {
      ball(
        sprout,
        "#ff8d15",
        [pos[0], pos[1] - 0.1, pos[2] + 0.074],
        [0.142, 0.149, 0.143],
      );
      ball(
        sprout,
        "#ffdc6f",
        [pos[0] - 0.049, pos[1] - 0.038, pos[2] + 0.192],
        [0.03, 0.045, 0.026],
      );
    }
  }

  // The six crowns share one impression of the original sculpt. Only their growth changes.
  brush.finish();
  const crown = new T.WebGLRenderTarget(512, 512, { samples: 4 });
  const lens = new T.OrthographicCamera(-1.7, 1.7, 3.4, 0, 0.01, 12);
  lens.position.z = 6;
  renderer.setRenderTarget(crown);
  renderer.render(sprout, lens);
  renderer.setRenderTarget(null);
  sprout.traverse((o) => {
    if (o instanceof T.Mesh) o.geometry.dispose();
  });
  const card = new T.PlaneGeometry(3.4, 3.4);
  const ink = new T.ShaderMaterial({
    uniforms: { pigment: { value: crown.texture } },
    vertexShader:
      "varying vec2 coords; void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 coords; uniform sampler2D pigment; void main(){vec4 c=texture2D(pigment,coords); if(c.a<.45)discard; gl_FragColor=vec4(c.rgb/c.a,1.);}",
  });
  ink.addEventListener("dispose", () => crown.dispose());
  const trees = Array.from({ length: 6 }, (_, i) => {
    const s = i % 2 ? 1 : -1;
    const tree = group(scene);
    const cast = shade(tree, 2.45, 1.3);
    cast.position.x = 0.15;
    ball(tree, "#bb4b2f", [0, 0.303, 0], [0.571, 0.493, 0.539]);
    ball(tree, "#174e76", [0, 0.628, 0], [0.628, 0.133, 0.589]);
    ball(tree, "#ffde97", [0, 0.666, 0], [0.592, 0.123, 0.545]);
    ball(tree, "#653946", [0, 0.702, 0], [0.54, 0.102, 0.491]);
    const sprout = group(tree, 0, 0.68);
    const leaves = new T.Mesh(card, ink);
    leaves.position.y = 1.7;
    sprout.add(leaves);
    sprout.rotation.z = -s * 0.085;
    return { tree, sprout, s };
  });
  brush.finish();
  return (g: PlazaGame, factor: number) => {
    trees.forEach(({ tree, sprout, s }, i) => {
      const row = Math.floor(i / 2);
      tree.position.set(s * (7.87 - row * 0.88) * factor, 0, -5.5 + row * 3.25);
      tree.scale.setScalar(1.03 - 0.061 * row);
      const progress =
        g.phase === "intro"
          ? 1
          : clamp((g.splashes - row * 6 - (i % 2) * 3) / 3);
      sprout.scale.setScalar(
        0.22 + progress * (0.78 + 0.027 * Math.sin(g.time * 3 + i)),
      );
    });
  };
}

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(37, 1, 0.15, 65);
  camera.position.set(0, 4.4, 16);
  camera.rotation.x = -0.137;
  const dancerArt = dancer(scene),
    monster = calor(scene);
  const shadowPlayer = shade(scene, 2.8, 1.02),
    shadowCalor = shade(scene, 3.43, 1.89);
  const tiles = mosaic(scene),
    trees = orchard(scene, renderer);
  let stretch = 1,
    pixelLimit = matchMedia("(pointer:coarse)").matches ? 1280 : 1720;
  const cast = new T.Vector3();
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, pixelLimit / w));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = Math.max(1, 1.54 / camera.aspect);
    camera.fov =
      (2 * Math.atan(Math.tan((37 * Math.PI) / 360) * fit) * 180) / Math.PI;
    stretch = (camera.aspect * fit) / 1.6;
    camera.updateProjectionMatrix();
  }
  resize();
  function draw(g: PlazaGame, calm: boolean) {
    const t = g.time,
      ending = g.phase === "finish",
      intro = g.phase === "intro",
      showcase = intro || ending;
    const run = g.phase === "charge",
      turn = g.phase === "turn";
    const success = turn && g.success;
    const beat = g.age / g.returnTime;
    const splash = success
      ? ease((beat - 0.125) / 0.18) * (1 - ease((beat - 0.62) / 0.38))
      : 0;
    const swing = Math.sin(
      Math.PI * clamp(g.sweepAgo / Math.min(0.405, g.returnTime)),
    );
    const body = dancerArt.root;
    body.position.set(
      showcase ? -2.51 * stretch : g.hero * laneX - 1.24 - 0.15 * swing,
      0,
      showcase ? 4.06 : tileZ + 0.24,
    );
    body.scale.setScalar(showcase ? 1.42 : 1);
    dancerArt.pose(
      t,
      showcase,
      clamp(g.velocity, -6.5, 6.5),
      g.stride,
      showcase ? 0.14 + 0.14 * Math.sin(t * 2) : swing,
      g.target - g.hero,
      g.level,
    );
    shadowPlayer.position.set(body.position.x + 0.12, 0.017, body.position.z);
    shadowPlayer.scale.x = showcase ? 1.34 : 1;
    const foe = monster.root;
    const loc = g.monster;
    const leap = turn
      ? Math.sin(Math.PI * clamp((g.age - 0.105) / (g.returnTime - 0.105)))
      : 0;
    const shuffle =
      g.phase === "lineup" ? Math.sin(Math.PI * clamp(g.age / g.lineup)) : 0;
    const bounce = Math.max(0, Math.sin(4.2 * t)) * 0.098;
    const turning = turn ? ease((beat - 0.19) / 0.81) : 0;
    const size = intro
      ? 1.34
      : ending
        ? 1.04
        : 1 + 0.07 * g.round - 0.31 * splash;
    foe.scale.setScalar(size);
    foe.position.set(
      showcase ? 2.12 * stretch : loc.x,
      showcase ? bounce : leap * (success ? 1.58 : 0.55) + bounce,
      showcase ? 3.05 : loc.z,
    );
    foe.rotation.y = showcase
      ? -0.43 + Math.sin(t * 0.97) * 0.084
      : turn
        ? (g.target === 1 ? -1 : 1) * turning * tau
        : 0.21 * (g.hero - g.primary);
    foe.rotation.z = turn ? 0.35 * leap : run ? 0.086 * Math.sin(t * 12) : 0;
    const temper =
      g.phase === "lineup" ? ease(g.age / g.lineup) : run ? 0.87 : 0.04;
    monster.pose(
      t,
      run ? 1 : turn ? leap : shuffle,
      temper,
      ending ? clamp(g.splashes / 15) : splash,
      showcase ? -1 : g.hero - g.primary,
      g.round * 0.5,
    );
    shadowCalor.position.set(foe.position.x + 0.16, 0.019, foe.position.z);
    shadowCalor.scale.x = size;
    shadowCalor.material.opacity = 1 - 0.62 * leap;
    const kick = calm
      ? 0
      : success
        ? Math.pow(1 - clamp((g.age - 0.1) / 0.38), 2) *
          Math.sin(clamp((g.age - 0.1) / 0.38) * Math.PI)
        : 0;
    camera.position.z = 16 - 0.31 * kick;
    camera.rotation.z = kick * 0.008;
    trees(g, stretch);
    tiles(g);
    renderer.render(scene, camera);
  }
  const project = (x: number, z: number) =>
    cast.set(x, 0, z).project(camera).x * 0.5 + 0.5;
  function selection(u: number) {
    // Match the exact projected tile centres, including after resizing the window.
    return (u - 0.5) / (project(laneX, tileZ) - 0.5);
  }
  return {
    draw,
    resize,
    selection,
    conserve() {
      if (pixelLimit <= 760) return;
      pixelLimit = pixelLimit > 1120 ? 1120 : 760;
      resize();
    },
    dispose() {
      const materials = new Set<T.Material>(),
        geos = new Set<T.BufferGeometry>();
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          geos.add(obj.geometry);
          materials.add(obj.material);
          if (obj instanceof T.InstancedMesh) obj.dispose();
        }
      });
      for (const geometry of geos) geometry.dispose();
      for (const m of materials) {
        if (m instanceof T.MeshBasicMaterial) m.map?.dispose();
        m.dispose();
      }
      renderer.dispose();
    },
  };
}
