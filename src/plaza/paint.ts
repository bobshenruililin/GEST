import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Point = [number, number, number];
export const vec = (...v: Point) => new T.Vector3(...v);
export const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
// Warm shadows, dry grain and highlights on actual surfaces. Pigments are specified in sRGB.
export function paint() {
  return new T.ShaderMaterial({
    uniforms: { cool: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
  attribute vec3 tint;
  attribute vec3 fresh;
  uniform float cool;
  varying vec3 vTint;
  varying vec3 vNormal;
  varying vec3 vPos;
  void main(){
   vTint = mix(tint,fresh,cool);
   vPos = position;
   vNormal = normalize(normalMatrix*normal);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
    fragmentShader: `
  varying vec3 vTint;
  varying vec3 vNormal;
  varying vec3 vPos;
  float hash(vec2 p){
   vec3 p3=fract(p.xyx * .1031);
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
  }
  void main(){
   vec3 n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
   float grain=hash(floor(gl_FragCoord.xy));
   float fleck=hash(floor((vPos.xy+vPos.z*.6)*79.));
   float light=dot(n,normalize(vec3(-.53,.84,.56)))+.055*(fleck-.5);
   float wash=.48+.52*light;
   float t=.52*wash+.25*smoothstep(.07,.18,light)+.23*smoothstep(.42,.95,light);
   vec3 c=mix(vTint*vec3(.67,.56,.67)+vec3(.067,.015,.055),vTint*vec3(1.08,1.065,1.02)+.035,t);
   c += vec3(.99,.70,.29)*(.22*pow(1.-abs(n.z),3.))*max(0.,n.y+.46);
   c+=.064*(grain-.5)+.037*(fleck-.5);
   gl_FragColor=vec4(c,1.);
  }`,
  });
}
export type Pigment = string | [string, string];
const colour = (hex: string) => new T.Color(hex).convertLinearToSRGB();
function stain(geo: T.BufferGeometry, t: Pigment) {
  const [a, b] = typeof t === "string" ? [t, t] : t;
  const count = geo.attributes.position.count;
  for (const [name, pigment] of [
    ["tint", a],
    ["fresh", b],
  ]) {
    const c = colour(pigment),
      data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(data, i * 3);
    geo.setAttribute(name, new T.BufferAttribute(data, 3));
  }
  geo.deleteAttribute("uv");
}
// Bake rigid details together per joint so the embroidered trim and tufts don't each cost a draw.
export class Atelier {
  private parts = new Map<T.Object3D, T.BufferGeometry[]>();
  constructor(public material = paint()) {}
  private add(parent: T.Object3D, geo: T.BufferGeometry, pigment: Pigment) {
    stain(geo, pigment);
    if (!this.parts.has(parent)) this.parts.set(parent, []);
    this.parts.get(parent)!.push(geo);
  }
  ball(
    parent: T.Object3D,
    p: Pigment,
    at: Point,
    scale: Point,
    rot: Point = [0, 0, 0],
  ) {
    const r = Math.max(...scale),
      segments = r > 0.49 ? 32 : r > 0.21 ? 20 : r > 0.085 ? 13 : 9;
    const g = new T.SphereGeometry(
      1,
      segments,
      Math.max(7, Math.round(segments * 0.7)),
    );
    g.scale(...scale)
      .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
      .translate(...at);
    this.add(parent, g, p);
  }
  // A tapered stroke follows its centreline. Parallel transported rings keep bends smooth.
  curve(
    parent: T.Object3D,
    p: Pigment,
    points: Point[],
    radii: number[],
    resolution = 12,
  ) {
    const spline = new T.CatmullRomCurve3(points.map((v) => vec(...v)));
    const nSeg = resolution,
      n = 10;
    const frame = spline.computeFrenetFrames(nSeg, false),
      vertices = [],
      faces = [];
    for (let i = 0; i <= nSeg; i++) {
      const f = i / nSeg,
        center = spline.getPointAt(f),
        idx = f * (radii.length - 1),
        a = Math.floor(idx);
      const r = T.MathUtils.lerp(
        radii[a],
        radii[Math.min(a + 1, radii.length - 1)],
        idx - a,
      );
      for (let j = 0; j < n; j++) {
        const angle = (j * 2 * Math.PI) / n;
        const v = center
          .clone()
          .addScaledVector(frame.normals[i], Math.cos(angle) * r)
          .addScaledVector(frame.binormals[i], Math.sin(angle) * r);
        vertices.push(v.x, v.y, v.z);
        if (i > 0) {
          const l = i * n + j,
            m = i * n + ((j + 1) % n);
          faces.push(l - n, m - n, l, m - n, m, l);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    this.add(parent, geo, p);
  }
  finish() {
    this.parts.forEach((parts, parent) => {
      const geo = mergeGeometries(parts);
      parent.add(new T.Mesh(geo, this.material));
      parts.forEach((g) => g.dispose());
    });
    this.parts.clear();
  }
}
export function paperMap(
  size: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.scale(size / 512, size / 512);
  draw(g);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function horizontal(
  parent: T.Object3D,
  map: T.Texture,
  size: number,
  y: number,
) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  parent.add(mesh);
  return mesh;
}
export function shade(parent: T.Object3D, width: number, depth: number) {
  const shade = horizontal(
    parent,
    paperMap(128, (g) => {
      const fade = g.createRadialGradient(256, 256, 10, 256, 256, 254);
      fade.addColorStop(0, "#47232abc");
      fade.addColorStop(0.46, "#60283791");
      fade.addColorStop(0.77, "#68293e58");
      fade.addColorStop(1, "#70274800");
      g.fillStyle = fade;
      g.fillRect(0, 0, 512, 512);
    }),
    width,
    0.018,
  );
  shade.scale.y = depth / width;
  shade.renderOrder = 3;
  return shade;
}
export const tau = Math.PI * 2;
