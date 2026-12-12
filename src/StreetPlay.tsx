import { Artwork, STAGE, roofHeight } from "./World";
import type { Roof } from "./World";
import { CROSSING_HALF, IMPACT } from "./rules";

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
type FlightProps = {
  progress: number;
  sunX: number;
  sunY: number;
  goal: number;
  roof: Roof;
  group: number;
};
export function SunFlight({
  progress,
  sunX,
  sunY,
  goal,
  roof,
  group,
}: FlightProps) {
  const f = Math.min(1, progress / IMPACT);
  const landingY = STAGE.roof - roofHeight(roof) + 2;
  const startY = sunY + 43;
  const point = (u: number) => ({
    x: sunX + (goal - sunX) * (1 - (1 - u) ** 2),
    y:
      startY +
      (landingY - startY) * u -
      Math.sin(u * Math.PI) * (group === 2 ? 44 : 33),
  });
  const { x, y } = point(f);
  if (f >= 1) return null;
  return (
    <g className="sun-flight" pointerEvents="none">
      <g transform={`translate(${goal} ${landingY})`}>
        <path
          d="M-65 0q59-7 130 0"
          fill="none"
          stroke="#fff5bf"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M-62 0q59-7 124 0"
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
      {[6, 5, 4, 3, 2, 1].map((i) => {
        const u = f - 0.025 * i;
        if (u < 0) return null;
        const p = point(u);
        return (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={22 - i * 3}
            fill={i % 2 ? "#ffed96" : "#ffbc44"}
            opacity={0.84 - i * 0.095}
          />
        );
      })}
      <g
        transform={`translate(${x} ${y - 32}) rotate(${Math.sin(f * 7) * 19}) scale(${0.41 + 0.59 * Math.min(1, f * 4)})`}
      >
        <path
          d="M-52 -5L-46 -18 -48 -38 -25 -34 -17 -48 -1 -43 15 -52 25 -38 46 -32 40 -12 52 0 42 10 43 32 23 34 15 53 -2 44 -22 53 -28 36 -47 30 -42 13Z"
          fill="#fffacc"
          opacity=".93"
        />
        <Artwork name="sun" width={86} x={-43} y={-45} />
      </g>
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
  const f = Math.min(1, age / 0.54);
  if (hit)
    return (
      <g
        className="impact-bloom"
        transform={`translate(${x} ${y})`}
        opacity={1 - f * f}
        pointerEvents="none"
      >
        {Array.from({ length: 11 }, (_, i) => {
          const a = 0.42 + i * 0.48;
          return (
            <path
              key={i}
              transform={`translate(${Math.cos(a) * f * 118} ${-Math.sin(a) * f * 101 + f * f * 39}) rotate(${i * 75 + f * 130})`}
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
