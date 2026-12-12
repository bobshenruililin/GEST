import * as T from "three";
import { horizontal, paperMap, tau } from "./paint";
import { clamp, laneX, tileZ, type PlazaGame } from "./game";

function rosette(blue: boolean) {
  return paperMap(512, (c) => {
    const cobalt = blue ? "#075985" : "#ab5c39",
      azure = blue ? "#1dc5de" : "#d99353",
      foam = blue ? "#b6ffed" : "#efbc7c",
      cream = "#fff5cf";
    c.translate(256, 256);
    const disc = (radius: number, ink: string) => {
      c.fillStyle = ink;
      c.beginPath();
      c.arc(0, 0, radius, 0, tau);
      c.fill();
    };
    disc(250, cobalt);
    disc(241, cream);
    disc(231, azure);
    for (let i = 0; i < 24; i++) {
      c.rotate(tau / 24);
      c.fillStyle = i % 2 ? cream : cobalt;
      c.beginPath();
      c.moveTo(-25, 211);
      c.lineTo(0, 229);
      c.lineTo(25, 211);
      c.lineTo(0, 191);
      c.closePath();
      c.fill();
      c.fillStyle = i % 2 ? cobalt : cream;
      c.beginPath();
      c.arc(0, 211, 5, 0, tau);
      c.fill();
    }
    disc(188, cream);
    disc(180, cobalt);
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12);
      c.fillStyle = i % 2 ? cream : foam;
      c.beginPath();
      c.moveTo(0, 35);
      c.quadraticCurveTo(-72, 99, 0, 170);
      c.quadraticCurveTo(72, 99, 0, 35);
      c.fill();
      c.fillStyle = i % 2 ? azure : cobalt;
      c.beginPath();
      c.ellipse(0, 108, 14, 36, 0, 0, tau);
      c.fill();
    }
    disc(65, cream);
    disc(50, azure);
    disc(31, foam);
    c.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 21000; i++) {
      c.fillStyle = i % 2 ? "#fffae92e" : "#52204423";
      c.fillRect(
        Math.random() * 512 - 256,
        Math.random() * 512 - 256,
        Math.random() * 2.8,
        0.8 + Math.random(),
      );
    }
  });
}
function halo() {
  return paperMap(512, (c) => {
    const fade = c.createRadialGradient(256, 256, 140, 256, 256, 253);
    fade.addColorStop(0, "#a7fffc00");
    fade.addColorStop(0.52, "#9affe766");
    fade.addColorStop(0.69, "#fffcea");
    fade.addColorStop(0.78, "#35ebeebb");
    fade.addColorStop(1, "#26f5f700");
    c.fillStyle = fade;
    c.fillRect(0, 0, 512, 512);
  });
}
export function mosaic(scene: T.Scene) {
  const stage = new T.Group();
  scene.add(stage);
  const inactive = rosette(false),
    active = rosette(true);
  const tiles = [-1, 0, 1].map((i) => {
    const tile = horizontal(stage, inactive, 2.58, 0.004);
    tile.renderOrder = -5;
    tile.position.set(i * laneX, 0, tileZ);
    return tile;
  });
  const ring = horizontal(stage, halo(), 3.3, 0.01);
  ring.renderOrder = -1;
  const flash = horizontal(stage, ring.material.map!, 4.23, 0.032);
  flash.renderOrder = 1;
  const marks = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffefa3 }),
    17,
  );
  const matrix = new T.Object3D();
  marks.frustumCulled = false;
  stage.add(marks);
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    28,
  );
  spray.frustumCulled = false;
  stage.add(spray);
  const splash = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 8),
    new T.MeshBasicMaterial(),
    96,
  );
  splash.frustumCulled = false;
  stage.add(splash);
  const glint = horizontal(stage, halo(), 3, 0.011);
  glint.renderOrder = 0;
  function update(g: PlazaGame) {
    stage.visible = g.phase !== "intro" && g.phase !== "finish";
    if (!stage.visible) return;
    const t = g.time,
      turning = g.phase === "turn",
      x = g.primary * laneX;
    const live = g.phase !== "break";
    tiles.forEach((tile, i) => {
      const on = live && i === g.primary + 1;
      tile.material.map = on ? active : inactive;
      tile.material.opacity = on ? 1 : 0.56;
      tile.rotation.z = on ? Math.sin(t * 2) * 0.13 : 0;
    });
    ring.visible = live && !turning;
    ring.position.x = x;
    ring.position.z = tileZ;
    const pulse = 0.024 * Math.sin(t * 10);
    ring.scale.setScalar(
      g.phase === "charge" ? 1 + 0.59 * (1 - g.ring) : 1 + pulse,
    );
    ring.material.opacity = g.ready ? 1 : 0.73;
    flash.visible = g.ready;
    flash.position.set(x, 0.032, tileZ);
    const shimmer = Math.cos((g.age - g.travel + g.early) * 12);
    flash.scale.setScalar(1.02 - 0.09 * shimmer);
    flash.material.opacity = 0.72 + 0.26 * shimmer;
    const path = g.monster;
    marks.visible = live && !turning;
    marks.material.color.set(g.aligned ? 0xe9ffca : 0xffdf86);
    for (let i = 0; i < marks.count; i++) {
      const f = (i + ((t * 4) % 1)) / marks.count;
      const p = Math.sin(f * Math.PI);
      matrix.position.set(
        path.x * (1 - f) + x * f,
        0.023,
        path.z * (1 - f) + (tileZ - 1.28) * f,
      );
      matrix.scale.set(0.059 * p, 0.014, 0.115 * p);
      matrix.updateMatrix();
      marks.setMatrixAt(i, matrix.matrix);
    }
    marks.visible = marks.visible && path.z < tileZ - 1.32;
    marks.instanceMatrix.needsUpdate = true;
    spray.visible = live && !turning;
    for (let i = 0; i < spray.count; i++) {
      const angle = (tau * i) / spray.count + t * 0.41;
      const f = (i * 0.357 + t * (g.ready ? 2.43 : 1.33)) % 1;
      const h = Math.sin(f * Math.PI),
        size = 0.036 + 0.041 * h;
      const radius = 1.08 + 0.24 * f;
      matrix.position.set(
        x + Math.sin(angle) * radius,
        h * (g.ready ? 0.62 : 0.25),
        tileZ + Math.cos(angle) * radius,
      );
      matrix.scale.set(size * 0.57, size * 1.29, size * 0.57);
      matrix.updateMatrix();
      spray.setMatrixAt(i, matrix.matrix);
      spray.setColorAt(
        i,
        new T.Color(["#07b6d2", "#fffce1", "#79f9f0"][i % 3]),
      );
    }
    spray.instanceMatrix.needsUpdate = true;
    spray.instanceColor!.needsUpdate = true;
    splash.visible = glint.visible =
      turning && g.age >= 0.095 && g.age < g.returnTime;
    if (!splash.visible) return;
    const age = ((g.age - 0.095) / (g.returnTime - 0.095)) * 1.08;
    glint.position.set(x, 0.033, tileZ);
    glint.scale.setScalar(0.68 + age * 1.6);
    glint.material.opacity = g.success ? Math.max(0, 1 - age * 1.36) : 0;
    const palette = g.success
      ? ["#0ea9cb", "#5ef1ff", "#fff6cb", "#148cbf", "#f3ffff"]
      : ["#ee7938", "#ffb948", "#fff4a3"];
    for (let i = 0; i < splash.count; i++) {
      const angle = 2.399963 * i;
      const f = clamp(age / (0.48 + ((i * 17) % 31) / 55));
      const size = (0.036 + (0.127 * (i % 11)) / 10) * Math.sqrt(1 - f);
      const h = (g.success ? 1.25 : 0.48) + ((i * 7) % 17) / 13;
      const r = (i % 5) * 0.24 + 0.3 + f * (0.86 + (i % 7) * 0.137);
      matrix.position.set(
        x + Math.cos(angle) * r,
        4 * f * (1 - f) * h,
        tileZ + Math.sin(angle) * r,
      );
      matrix.scale.set(size * 0.66, size * (1.5 - f * 0.6), size * 0.68);
      matrix.updateMatrix();
      splash.setMatrixAt(i, matrix.matrix);
      splash.setColorAt(i, new T.Color(palette[i % palette.length]));
    }
    splash.instanceColor!.needsUpdate = true;
    splash.instanceMatrix.needsUpdate = true;
  }
  return update;
}
