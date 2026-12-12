import { art } from "./links";
import { Sprite, WalkSprite } from "./art";
import bounds from "./asset-bounds.json";
export type ArtKey = keyof typeof bounds;
// Each source is a complete independent object. Alpha bounds calibrate scale, not cutting.
export function Artwork({
  name,
  x,
  y,
  width,
  className = "",
}: {
  name: ArtKey;
  x: number;
  y: number;
  width: number;
  className?: string;
}) {
  const a = bounds[name];
  const [left, top, right] = a.bounds;
  const scale = width / (right - left);
  return (
    <image
      className={className}
      href={art(name)}
      x={x - left * scale}
      y={y - top * scale}
      width={a.width * scale}
      height={a.height * scale}
      pointerEvents="none"
    />
  );
}
export const STAGE = {
  width: 1920,
  height: 1080,
  feet: 900,
  roof: 650,
};
export type Neighbour = {
  id: number;
  x: number;
  walking?: boolean;
  frame?: number;
  facing?: number;
};
export type Roof = {
  x: number;
  width: number;
  art: "awning-mint" | "awning-lilac" | "awning-coral";
};
export function roofHeight(roof: Roof) {
  const b = bounds[roof.art].bounds;
  return (roof.width * (b[3] - b[1])) / (b[2] - b[0]);
}
export function shadowPath(roof: Roof, offset: number) {
  return `M${roof.x - roof.width / 2} ${STAGE.roof - 8}L${roof.x + roof.width / 2} ${STAGE.roof - 8}L${roof.x + roof.width / 2 + offset} ${STAGE.feet + 25}Q${roof.x + offset} ${STAGE.feet + 45} ${roof.x - roof.width / 2 + offset} ${STAGE.feet + 25}Z`;
}
export function coveredByRoof(x: number, roofs: Roof[], offset: number) {
  return roofs.some((r) => Math.abs(x - r.x - offset) <= r.width / 2 - 24);
}

export function SceneProof() {
  const roofs: Roof[] = [
    { x: 420, width: 400, art: "awning-mint" },
    { x: 930, width: 350, art: "awning-lilac" },
    { x: 1480, width: 500, art: "awning-coral" },
  ];
  const people = [
    { id: 0, x: 300 },
    { id: 1, x: 510 },
    { id: 2, x: 810 },
    { id: 3, x: 1010 },
    { id: 4, x: 1380 },
    { id: 5, x: 1580 },
  ];
  return (
    <div
      style={{
        height: "100vh",
        width: "100vw",
        background: "#b8ddee",
        overflow: "hidden",
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        <WorldLayers
          roofs={roofs}
          people={people}
          offset={80}
          sunX={1340}
          showRays
        />
        {roofs.map((r, i) => (
          <RoofArt key={i} roof={r} />
        ))}
        <text
          x="105"
          y="120"
          fill="#2b5053"
          style={{ fontFamily: "Kalam", fontSize: 62 }}
        >
          Make room for everyone.
        </text>
      </svg>
    </div>
  );
}
export function WorldLayers({
  roofs,
  people,
  offset,
  sunX = 1450,
  skyTop = 20,
  extraSky = 0,
  skyScale = 1,
  quip = "Oh, you want shade?",
  showRays = true,
  hotGroup = -1,
  coveredOverride,
  bus = false,
  showStatus = true,
  statusFor,
  sunFoiled = false,
}: {
  roofs: Roof[];
  people: Neighbour[];
  offset: number;
  sunX?: number;
  skyTop?: number;
  extraSky?: number;
  skyScale?: number;
  quip?: string;
  showRays?: boolean;
  hotGroup?: number;
  coveredOverride?: boolean[];
  bus?: boolean;
  showStatus?: boolean;
  statusFor?: number[];
  sunFoiled?: boolean;
}) {
  const rayEnds =
    hotGroup < 0
      ? [230, 430, 690, 900, 1150, 1380, 1610, 1820]
      : [
          people[hotGroup * 2].x - 35,
          people[hotGroup * 2].x + 45,
          people[hotGroup * 2 + 1].x + 35,
        ];
  const rays = rayEnds.map((x) => {
    const atRoof = x - offset;
    const blocked = roofs.some((r) => Math.abs(atRoof - r.x) <= r.width / 2);
    return {
      x,
      blocked,
      start: x - (offset * (925 - 170)) / (925 - 642),
      end: blocked ? atRoof : x,
      y: blocked ? 642 : 925,
    };
  });
  return (
    <>
      <defs>
        <linearGradient id="shadow-wash" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#294d58" stopOpacity=".08" />
          <stop offset="1" stopColor="#294d58" stopOpacity=".25" />
        </linearGradient>
        <linearGradient
          id="warm-ray"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="170"
          x2="0"
          y2="925"
        >
          <stop stopColor="#fff2a5" stopOpacity=".15" />
          <stop offset=".7" stopColor="#ffd35c" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffb847" stopOpacity=".8" />
        </linearGradient>
        <mask id="ray-mask">
          <rect width="1920" height="1080" fill="white" />
          {roofs.map((r, i) => (
            <path key={i} d={shadowPath(r, offset)} fill="black" />
          ))}
        </mask>
      </defs>
      {/* Extend only the sky for upright tablets. Never crop either end of the queue. */}
      {Array.from({ length: Math.ceil(extraSky / 265) }, (_, index) => (
        <g
          key={index}
          transform={`translate(0 ${-235 - 265 * index - (index % 2 ? 275 : 0)}) scale(1 ${index % 2 ? 1 : -1})`}
        >
          <svg width="1920" height="275" overflow="hidden">
            <image href={art("street-mac")} width="1920" height="1320" />
          </svg>
        </g>
      ))}
      <image href={art("street-mac")} y="-240" width="1920" height="1320" />
      {showRays && (
        <g className="sunlight-rays" pointerEvents="none">
          {rays.map((r, i) => (
            <g key={i}>
              <path
                d={`M${r.start} 170L${r.end} ${r.y}`}
                stroke="url(#warm-ray)"
                strokeWidth={hotGroup < 0 ? 8 : 26}
                strokeLinecap="round"
              />
              <path
                className="light-packets"
                d={`M${r.start} 170L${r.end} ${r.y}`}
                stroke="#ffe798"
                strokeWidth={hotGroup < 0 ? 3 : 7}
                strokeDasharray="24 64"
                strokeLinecap="round"
                style={{ animationDelay: `${-i * 0.17}s` }}
              />
              {r.blocked && (
                <path
                  className="light-contact"
                  d={`M${r.end - 13} 658l-5 10m18-10 2 12m13-14 6 8`}
                  stroke="#ffc957"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              )}
            </g>
          ))}
        </g>
      )}
      {roofs.map((r, i) => (
        <g key={i} pointerEvents="none">
          <path d={shadowPath(r, offset)} fill="url(#shadow-wash)" />
          <path
            d={`M${r.x - r.width / 2 + offset} 885q${r.width / 2} -12 ${r.width} 0l-15 42q-${r.width / 2} 20 -${r.width - 30} 0Z`}
            fill="#315e68"
            opacity=".28"
          />
        </g>
      ))}
      {roofs.map((r, i) => (
        <g
          key={i}
          className="shelter-posts"
          pointerEvents="none"
          stroke="#7e705c"
          strokeWidth="7"
          strokeLinecap="round"
        >
          <path
            d={`M${r.x - r.width / 2 + 30} 635l2 263M${r.x + r.width / 2 - 30} 635l-2 263`}
          />
          <path
            d={`M${r.x - r.width / 2 + 22} 901h20m${r.width - 60 - 20} 0h20`}
            strokeWidth="4"
          />
        </g>
      ))}
      {people.map((p, i) => {
        const covered =
          coveredOverride?.[i] ?? coveredByRoof(p.x, roofs, offset);
        const reacting = showStatus && (!statusFor || statusFor.includes(i));
        const h = p.id === 5 ? 152 : 198;
        const w = h * (p.id === 5 ? 0.55 : 0.48);
        return (
          <g
            key={p.id}
            transform={`translate(${p.x},900)`}
            className={`resident ${covered ? "has-shade" : ""} ${reacting ? "reacting" : ""} ${p.walking ? "walking" : ""}`}
            data-person={p.id}
            data-x={p.x.toFixed(1)}
          >
            <ellipse rx="47" ry="13" cy="4" fill="#584f43" opacity=".18" />
            {reacting && covered && (
              <ellipse
                className="shade-contact"
                rx="66"
                ry="18"
                cy="4"
                fill="none"
                stroke="#f6f1d4"
                strokeWidth="4"
                strokeDasharray="18 9"
              />
            )}
            <g className="resident-art">
              {p.walking && p.id < 5 ? (
                <WalkSprite
                  id={p.id}
                  frame={p.frame ?? 0}
                  facing={p.facing ?? 1}
                  height={h}
                />
              ) : (
                <Sprite id={p.id} x={-w / 2} y={-h} width={w} height={h} />
              )}
            </g>
            {showStatus && (!statusFor || statusFor.includes(i)) && (
              <g className="resident-status" transform="translate(0 35)">
                <circle
                  r="15"
                  fill={covered ? "#426b58" : "#fff0c9"}
                  stroke={covered ? "#fff0c9" : "#b8753c"}
                  strokeWidth="2"
                />
                {covered ? (
                  <path
                    d="m-6 0 4 4 9-10"
                    fill="none"
                    stroke="#fff5dc"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M0-5v6m0 4v.5"
                    stroke="#b8753c"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                )}
              </g>
            )}
          </g>
        );
      })}
      <g
        className="sky-character"
        transform={`translate(${sunX} ${skyTop}) scale(${skyScale})`}
        pointerEvents="none"
      >
        <g className="sun-dialogue">
          <Artwork name="speech-bubble" x={-230} y={0} width={460} />
          <text key={quip} x="0" y="63" textAnchor="middle">
            {quip}
          </text>
        </g>
        <g
          className={`sky-sun ${sunFoiled ? "foiled" : ""}`}
          transform="translate(-100 170)"
        >
          <g className="sun-idle">
            <Artwork
              name="sun"
              className="sun-face sun-normal"
              x={0}
              y={0}
              width={200}
            />
            <Artwork
              name="sun-flustered"
              className="sun-face sun-flustered"
              x={0}
              y={0}
              width={200}
            />
          </g>
        </g>
      </g>
      {bus && (
        <g className="bus-arrival">
          <Artwork name="minibus" x={1100} y={756} width={720} />
        </g>
      )}
    </>
  );
}
export function RoofArt({ roof }: { roof: Roof }) {
  return (
    <g className="roof-image">
      <Artwork
        name={roof.art}
        x={roof.x - roof.width / 2}
        y={STAGE.roof - roofHeight(roof)}
        width={roof.width}
      />
    </g>
  );
}
