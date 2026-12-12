import { Artwork, STAGE, roofHeight } from "./World";
import type { Roof } from "./World";
import { CROSSING_HALF, type SunDrop } from "./rules";

export function Crossing({ x, clear }: { x: number; clear: boolean }) {
  const hue = clear ? "#275f51" : "#a82f26";
  return (
    <g
      transform={`translate(${x} 0)`}
      className="crossing"
      data-clear={clear}
      pointerEvents="none"
    >
      <path d="M-57 660h114l8 310h-128Z" fill={hue} opacity=".15" />
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={`M${-51 - i} ${695 + 38 * i}q42 -2 ${102 + i * 2} -1l-1 21q-50 1 -${101 + i * 2} -1Z`}
          fill="#fff7d9"
          opacity=".93"
        />
      ))}
      {[-1, 1].map((s) => (
        <path
          key={s}
          d={`M${s * CROSSING_HALF} 461v495`}
          stroke={hue}
          strokeDasharray="12 9"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      ))}
      <path
        d="M-52 451q49-3 104 0"
        fill="none"
        stroke={hue}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <g transform="translate(0 420)">
        <path fill={hue} d="M-23 1q-1-24 23-24 26 0 24 24T0 25q-23-2-23-24" />
        <path
          d={clear ? "M-12 0l8 9 17-19" : "M-9 -10L10 10M-10 10L10 -10"}
          stroke="#fff5da"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
export function SunFlight({
  progress,
  drop,
  skyTop,
  goal,
  roof,
  burst,
}: {
  progress: number;
  drop: SunDrop;
  skyTop: number;
  goal: number;
  roof: Roof;
  burst: boolean;
}) {
  const f = (progress - drop.start) / (drop.impact - drop.start);
  if (f < 0 || f >= 1) return null;
  const size = burst ? 41 : 49;
  const landingY = STAGE.roof - roofHeight(roof);
  const x = goal + drop.dx;
  const spin = drop.id % 2 ? 1 : -1;
  const startY = skyTop + 155;
  const point = (u: number) => ({
    x: x + spin * (1 - u) * 37 + drop.dx * 0.56 * (1 - u),
    y: startY + (landingY - size * 0.86 - startY) * u,
  });
  const { x: cx, y: cy } = point(f);
  return (
    <g className="sun-flight" data-drop={drop.id} pointerEvents="none">
      {[3, 2, 1].map((i) => {
        const u = f - 0.035 * i;
        if (u < 0) return null;
        const p = point(u);
        return (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={size * (0.74 - i * 0.12)}
            fill={i % 2 ? "#fff2a4" : "#ffb73e"}
            opacity={0.74 - i * 0.13}
          />
        );
      })}
      <g
        transform={`translate(${cx} ${cy}) rotate(${spin * 20 * Math.sin(f * 5)}) scale(${((0.44 + 0.56 * Math.min(1, f * 4)) * size) / 50})`}
      >
        <path
          d="M-52 -5L-46 -18 -48 -38 -25 -34 -17 -48 -1 -43 15 -52 25 -38 46 -32 40 -12 52 0 42 10 43 32 23 34 15 53 -2 44 -22 53 -28 36 -47 30 -42 13Z"
          fill="#fffbce"
        />
        <Artwork name="sun" width={86} x={-43} y={-45} />
      </g>
    </g>
  );
}
export function DropMarker({ x, roof }: { x: number; roof: Roof }) {
  return (
    <g
      pointerEvents="none"
      transform={`translate(${x} ${STAGE.roof - roofHeight(roof)})`}
    >
      <path
        d="M-134 0q120-8 268 0"
        fill="none"
        stroke="#fff5bf"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M-132 0q120-8 264 0"
        fill="none"
        stroke="#d97632"
        strokeWidth="4"
        strokeDasharray="10 9"
        strokeLinecap="round"
      />
      <path
        d="M-15 -34L0 -18l15-16"
        fill="none"
        stroke="#be5124"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </g>
  );
}
export function Impact({
  x,
  roof,
  hit,
  perfect,
  age,
}: {
  x: number;
  roof: Roof;
  hit: boolean;
  perfect: boolean;
  age: number;
}) {
  const y = STAGE.roof - roofHeight(roof);
  const f = Math.min(1, age / 0.32);
  if (hit)
    return (
      <g
        className="impact-bloom"
        transform={`translate(${x} ${y})`}
        opacity={1 - f * f}
        pointerEvents="none"
      >
        {Array.from({ length: 6 }, (_, i) => {
          const a = 0.42 + i * 1.01;
          return (
            <path
              key={i}
              transform={`translate(${Math.cos(a) * f * 73} ${-Math.sin(a) * f * 101 + f * f * 39}) rotate(${i * 75 + f * 130})`}
              fill={i % 2 ? (perfect ? "#89f5e2" : "#ffca58") : "#fffde4"}
              d="M0-15Q2-3 10 0 2 2 0 15Q-1 3-10 0 -2-3 0-15"
            />
          );
        })}
      </g>
    );
  return (
    <g
      className="sun-escape"
      transform={`translate(${x} ${y - 25 + f * 355})`}
      opacity={1 - f}
      pointerEvents="none"
    >
      <Artwork name="sun" width={73} x={-36} y={-37} />
    </g>
  );
}
