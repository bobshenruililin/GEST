import { art } from "./links";
import walks from "./walk-bounds.json";
// Only the six padded standing characters use this atlas. Every walk sheet has four full poses.
export const RECTS = [
  [98, 10, 164, 354],
  [466, 6, 147, 358],
  [827, 8, 148, 357],
  [1174, 4, 158, 361],
  [109, 369, 164, 356],
  [456, 384, 184, 338],
];
export function Sprite({
  id,
  x = 0,
  y = 0,
  width,
  height,
  className = "",
}: {
  id: number;
  x?: number;
  y?: number;
  width: number;
  height: number;
  className?: string;
}) {
  const [sx, sy, sw, sh] = RECTS[id];
  return (
    <svg
      className={className}
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={`${sx} ${sy} ${sw} ${sh}`}
      overflow="hidden"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <svg x={sx} y={sy} width={sw} height={sh} overflow="hidden">
        <image
          href={art("neighbours")}
          x={-sx}
          y={-sy}
          width="1448"
          height="1086"
        />
      </svg>
    </svg>
  );
}
export function WalkSprite({
  id,
  frame,
  facing,
  height,
}: {
  id: number;
  frame: number;
  facing: number;
  height: number;
}) {
  const sheet = walks[id];
  const pose = sheet.frames[frame];
  const scale = height / sheet.bodyHeight;
  return (
    <g
      transform={`scale(${facing} 1)`}
      className="walk-pose"
      data-frame={frame}
    >
      <svg
        x={(-sheet.cellWidth * scale) / 2}
        y={-pose.baseline * scale}
        width={sheet.cellWidth * scale}
        height={sheet.height * scale}
        viewBox={`${frame * sheet.cellWidth} 0 ${sheet.cellWidth} ${sheet.height}`}
        overflow="hidden"
        aria-hidden="true"
      >
        <image
          href={art("walk-" + id)}
          width={sheet.width}
          height={sheet.height}
        />
      </svg>
    </g>
  );
}
export function Icon({
  name,
}: {
  name:
    | "sound"
    | "muted"
    | "reset"
    | "full"
    | "back"
    | "pause"
    | "play"
    | "arrow"
    | "diagonal";
}) {
  const paths: Record<string, React.ReactNode> = {
    sound: (
      <>
        <path d="M11 5 6 9H3v6h3l5 4z" />
        <path d="M15 8q5 4 0 8m3-11q8 7 0 14" />
      </>
    ),
    muted: (
      <>
        <path d="M11 5 6 9H3v6h3l5 4z" />
        <path d="m16 9 5 6m0-6-5 6" />
      </>
    ),
    reset: (
      <>
        <path d="M4 10a8 8 0 1 1 1 8M4 4v6h6" />
      </>
    ),
    full: (
      <>
        <path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6" />
      </>
    ),
    back: (
      <>
        <path d="m14 5-7 7 7 7" />
      </>
    ),
    pause: (
      <>
        <path d="M8 5v14m8-14v14" />
      </>
    ),
    play: (
      <>
        <path d="m8 5 11 7-11 7z" />
      </>
    ),
    arrow: <path d="M3 12q8-1 17 0m-7-6 7 6-7 6" />,
    diagonal: <path d="M5 19 19 5M9 5q5 1 10 0l-1 10" />,
  };
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
