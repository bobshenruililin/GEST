import { useEffect, useRef, useState } from "react";
import type { PointerEvent as Pointer, KeyboardEvent as Key } from "react";
import { Icon, Sprite } from "./art";
import { RoofArt, WorldLayers, roofHeight, STAGE } from "./World";
import type { Roof } from "./World";
import {
  ARCADE_PEOPLE,
  GAME_SECONDS,
  LEVELS,
  ROOF_GAP,
  arcadeStep,
  freshRoofs,
  getCoverage,
  readBest,
  roofClamp,
  roofLimits,
  shiftRoofs,
  testOffset,
  waveAt,
  writeBest,
} from "./rules";
import { chime, setAudio } from "./audio";
import { text } from "./copy";
import { useCrowd } from "./useCrowd";

type Mode = "puzzle" | "arcade";
type Phase = "home" | Mode | "result";
type Drag = { id: number; pointer: number; x: number; origin: number };
const HOME_ROOFS: Roof[] = [
  { x: 420, width: 400, art: "awning-mint" },
  { x: 930, width: 350, art: "awning-lilac" },
  { x: 1480, width: 500, art: "awning-coral" },
];
const HOME_PEOPLE = [
  { id: 0, x: 300 },
  { id: 1, x: 510 },
  { id: 2, x: 810 },
  { id: 3, x: 1010 },
  { id: 4, x: 1380 },
  { id: 5, x: 1580 },
];
const LOADING = [
  "street-mac",
  "paint-stroke",
  "sun-flustered",
  "awning-mint",
  "awning-lilac",
  "awning-coral",
  "sun",
  "minibus",
  "neighbours",
  "speech-bubble",
  "walk-0",
  "walk-1",
  "walk-2",
  "walk-3",
  "walk-4",
];

export default function App() {
  const [lang, setLang] = useState<"en" | "zh">("en");
  const [skyShift, setSkyShift] = useState(() =>
    Math.max(0, 1080 - (1920 * innerHeight) / innerWidth),
  );
  const t = text[lang];
  const say = (en: string, zh: string) => (lang === "en" ? en : zh);
  const [phase, setPhase] = useState<Phase>("home");
  const [mode, setMode] = useState<Mode>("puzzle");
  const [level, setLevel] = useState(0);
  const [session, setSession] = useState(0);
  const [roofs, setRoofs] = useState<Roof[]>(freshRoofs);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [about, setAbout] = useState(false);
  const [sound, setSound] = useState(false);
  const [ready, setReady] = useState(false);
  const [failedLoad, setFailedLoad] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [earned, setEarned] = useState(0);
  const [possible, setPossible] = useState(0);
  const [best, setBest] = useState(readBest);
  const [testing, setTesting] = useState(false);
  const [testTime, setTestTime] = useState(0);
  const [testFailed, setTestFailed] = useState(false);
  const [insight, setInsight] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [landed, setLanded] = useState<number | null>(null);
  const [catchFx, setCatchFx] = useState({ at: -10, x: 0, count: 0, beat: -1 });
  const [longestRun, setLongestRun] = useState(0);
  const catchRun = useRef({ beat: -1, count: 0 });
  const svg = useRef<SVGSVGElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLElement>(null);
  const drag = useRef<Drag | null>(null);
  const roofsRef = useRef(roofs);
  roofsRef.current = roofs;
  const offsetRef = useRef(offset);
  offsetRef.current = offset;
  const coveredBefore = useRef(0);
  const wasPaused = useRef(false);
  const testMissed = useRef(false);
  const active = phase === "puzzle" || phase === "arcade";
  const current = LEVELS[level];
  const arcade = waveAt(elapsed);
  const homes =
    phase === "home"
      ? HOME_PEOPLE
      : mode === "arcade"
        ? ARCADE_PEOPLE
        : current.people;
  const shownRoofs = phase === "home" ? HOME_ROOFS : roofs;
  const people = useCrowd(
    homes,
    shownRoofs,
    offset,
    active && !paused,
    `${session}:${phase === "home" ? "home" : mode}:${level}`,
  );
  const peopleRef = useRef(people);
  peopleRef.current = people;
  const pairCentre = (group: number) =>
    (people[group * 2].x + people[group * 2 + 1].x) / 2;
  const covered = getCoverage(people, shownRoofs, offset);
  const coveredCount = covered.filter(Boolean).length;
  const allCovered = coveredCount === people.length;
  const targetCovered =
    phase === "arcade" &&
    !arcade.resting &&
    covered[arcade.group * 2] &&
    covered[arcade.group * 2 + 1];
  const catchVisible = phase === "arcade" && elapsed - catchFx.at < 1.1;
  const percent = possible > 0 ? Math.round((earned / possible) * 100) : 0;
  const sunX = phase === "home" ? 1400 : 1350 - offset * 0.8;
  const remaining = Math.ceil(GAME_SECONDS - elapsed);
  const timeLabel = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      LOADING.map(
        (name) =>
          new Promise<void>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => reject(name);
            img.src = `/art/${name}.png`;
          }),
      ),
    )
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailedLoad(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "zh-Hant";
  }, [lang]);
  useEffect(() => {
    const resize = () =>
      setSkyShift(Math.max(0, 1080 - (1920 * innerHeight) / innerWidth));
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    if (phase === "result") result.current?.focus();
  }, [phase]);
  useEffect(() => {
    if (paused) {
      drag.current = null;
      setDragging(null);
    }
  }, [paused]);
  useEffect(() => {
    const fn = () => {
      if (document.hidden && active) setPaused(true);
    };
    document.addEventListener("visibilitychange", fn);
    return () => document.removeEventListener("visibilitychange", fn);
  }, [active]);
  useEffect(() => {
    if (landed === null) return;
    const id = setTimeout(() => setLanded(null), 400);
    return () => clearTimeout(id);
  }, [landed]);
  useEffect(() => {
    if (!targetCovered || catchRun.current.beat === arcade.beat) return;
    const count =
      catchRun.current.beat === arcade.beat - 1
        ? catchRun.current.count + 1
        : 1;
    catchRun.current = { beat: arcade.beat, count };
    setCatchFx({
      at: elapsed,
      x: roofsRef.current[0].x,
      count,
      beat: arcade.beat,
    });
    setLongestRun((n) => Math.max(n, count));
    chime("shade");
  }, [targetCovered, arcade.beat, elapsed]);
  function moveRoof(id: number, x: number) {
    setRoofs((prev) => shiftRoofs(prev, id, x));
  }
  function pointX(e: { clientX: number; clientY: number }) {
    const p = svg.current!.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.current!.getScreenCTM()!.inverse()).x;
  }
  function start(next: Mode) {
    setSession((n) => n + 1);
    setMode(next);
    setPhase(next);
    setLevel(0);
    setOffset(0);
    setSelected(0);
    setPaused(false);
    setAbout(false);
    setElapsed(0);
    setEarned(0);
    setPossible(0);
    setTesting(false);
    setTestFailed(false);
    setTestTime(0);
    setInsight(null);
    setMoves(0);
    setDragging(null);
    drag.current = null;
    coveredBefore.current = 0;
    setLanded(null);
    setCatchFx({ at: -10, x: 0, count: 0, beat: -1 });
    setLongestRun(0);
    catchRun.current = { beat: -1, count: 0 };
    setRoofs(
      next === "arcade"
        ? [{ x: 410, width: 520, art: "awning-coral" }]
        : freshRoofs(),
    );
    chime("pick");
  }
  function home() {
    setPhase("home");
    setPaused(false);
    setAbout(false);
    setTesting(false);
    setOffset(0);
    setDragging(null);
    drag.current = null;
  }
  function next() {
    if (!allCovered || drag.current) return;
    if (level < LEVELS.length - 1) {
      setLevel((n) => n + 1);
      setTestFailed(false);
      setMoves(0);
      chime("shift");
    } else {
      testMissed.current = false;
      setTestFailed(false);
      setTestTime(0);
      setTesting(true);
      chime("pick");
    }
  }
  function openAbout() {
    wasPaused.current = paused;
    setAbout(true);
    if (active) setPaused(true);
  }
  function closeAbout() {
    setAbout(false);
    setPaused(wasPaused.current);
  }
  function grab(e: Pointer<SVGGElement>, id: number) {
    if (!active || paused || testing) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id,
      pointer: e.pointerId,
      x: pointX(e),
      origin: roofs[id].x,
    };
    setSelected(id);
    setDragging(id);
    chime("pick");
  }
  function move(e: Pointer<SVGSVGElement>) {
    if (!active || paused || testing) return;
    const d = drag.current;
    if (d && d.pointer === e.pointerId)
      moveRoof(d.id, d.origin + pointX(e) - d.x);
    else if (phase === "arcade" && e.pointerType === "mouse")
      moveRoof(0, pointX(e));
  }
  function drop(e: Pointer<SVGSVGElement>) {
    if (drag.current?.pointer === e.pointerId) {
      setLanded(drag.current.id);
      drag.current = null;
      setDragging(null);
      setMoves((n) => n + 1);
      chime("drop");
    }
  }
  function place(e: Pointer<SVGSVGElement>) {
    if (!active || paused || testing || drag.current) return;
    moveRoof(selected, pointX(e));
    if (phase === "arcade") {
      drag.current = {
        id: 0,
        pointer: e.pointerId,
        x: pointX(e),
        origin: roofClamp(pointX(e), roofs[0].width),
      };
      setDragging(0);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      setLanded(selected);
      setMoves((n) => n + 1);
      chime("drop");
    }
  }
  function keyboard(e: Key<SVGGElement>, id: number) {
    if (!active || paused || testing) return;
    if (
      ["ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "].includes(e.key)
    ) {
      e.preventDefault();
      setSelected(id);
      const step = e.shiftKey ? 50 : 15;
      moveRoof(
        id,
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? 1920
            : roofs[id].x +
              (e.key === "ArrowLeft"
                ? -step
                : e.key === "ArrowRight"
                  ? step
                  : 0),
      );
      setMoves((n) => n + 1);
    }
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (about) closeAbout();
        else if (active) setPaused((v) => !v);
      }
      if (e.key === "Tab" && (about || paused || phase === "result")) {
        const panel = document.querySelector(
          about ? ".about-sheet" : paused ? ".pause-sheet" : ".end-sheet",
        );
        const nodes = Array.from(
          panel?.querySelectorAll<HTMLElement>('button,[tabindex="0"]') || [],
        );
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            !panel?.contains(document.activeElement))
        ) {
          e.preventDefault();
          last?.focus();
        } else if (
          !e.shiftKey &&
          (document.activeElement === last ||
            !panel?.contains(document.activeElement))
        ) {
          e.preventDefault();
          first?.focus();
        }
      }
      if (
        phase === "arcade" &&
        !paused &&
        !about &&
        ["ArrowLeft", "ArrowRight"].includes(e.key) &&
        (e.target as Element)?.getAttribute("role") !== "slider" &&
        (e.target as Element)?.tagName !== "INPUT"
      ) {
        e.preventDefault();
        moveRoof(0, roofsRef.current[0].x + (e.key === "ArrowLeft" ? -45 : 45));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, about, paused, phase]);
  useEffect(() => {
    if (phase !== "puzzle" || testing) return;
    const from = offsetRef.current,
      to = current.offset;
    const begin = performance.now();
    let id = 0;
    function animate(now: number) {
      const k = Math.min(1, (now - begin) / 1100);
      setOffset(from + ((to - from) * (1 - Math.cos(k * Math.PI))) / 2);
      if (k < 1) id = requestAnimationFrame(animate);
    }
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, [phase, level, testing, current.offset]);
  useEffect(() => {
    if (phase !== "puzzle" || testing) return;
    if (coveredCount > coveredBefore.current) chime("shade");
    coveredBefore.current = coveredCount;
  }, [coveredCount, phase, testing]);
  useEffect(() => {
    if (phase !== "arcade" || paused) return;
    let id = 0,
      last = performance.now(),
      time = elapsed,
      points = earned,
      total = possible;
    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 0.08, GAME_SECONDS - time);
      last = now;
      const step = arcadeStep(time, dt, roofsRef.current[0], peopleRef.current);
      points += step.earned;
      total += step.possible;
      time += dt;
      setElapsed(time);
      setEarned(points);
      setPossible(total);
      setOffset(waveAt(time).offset);
      if (time >= GAME_SECONDS) {
        setBest(writeBest(total > 0 ? Math.round((points / total) * 100) : 0));
        setPhase("result");
        chime("win");
      } else {
        id = requestAnimationFrame(tick);
      }
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [phase, paused]);
  useEffect(() => {
    if (!testing || phase !== "puzzle" || paused) return;
    let time = testTime,
      last = performance.now(),
      id = 0;
    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now;
      time = Math.min(12, time + dt);
      const shift = testOffset(time);
      setOffset(shift);
      setTestTime(time);
      if (
        !getCoverage(peopleRef.current, roofsRef.current, shift).every(Boolean)
      )
        testMissed.current = true;
      if (time >= 12) {
        setTesting(false);
        if (testMissed.current) {
          setTestFailed(true);
          chime("shift");
        } else {
          setPhase("result");
          chime("win");
        }
      } else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [testing, phase, paused]);

  const quip =
    phase === "home"
      ? say("Oh, you want shade?", "想搵陰涼位？")
      : phase === "result"
        ? say("Okay. Nicely done.", "好啦，遮得唔錯。")
        : phase === "arcade"
          ? catchVisible
            ? say(
                catchFx.count >= 3
                  ? "Again? Oh, come on."
                  : "Okay, you caught that one.",
                "又畀你遮到喎。",
              )
            : arcade.resting
              ? say("Catch your breath.", "抖一抖先。")
              : arcade.warning
                ? say("Watch my next move…", "睇吓我下一步⋯")
                : say("You’ll have to keep up!", "跟唔跟得上？")
          : [
              say("I’m not going anywhere. Yet.", "暫時唔郁住。"),
              say("One more neighbour?", "又多一位街坊？"),
              say("I do move, you know.", "我都會轉位㗎。"),
              say("Getting a little busy here.", "呢度熱鬧咗喎。"),
              say("A new angle on things.", "換個角度先。"),
              say("Let’s see if that lasts.", "睇吓過一陣點先。"),
            ][level];
  const heading =
    phase === "arcade"
      ? [
          say("Follow the sunshine.", "追住陽光遮！"),
          say("A little less predictable.", "太陽開始曳喇。"),
          say("One last sunny stretch.", "最後一段陽光！"),
        ][arcade.wave]
      : lang === "en"
        ? current.en
        : current.zh;
  const instruction =
    phase === "arcade"
      ? arcade.resting
        ? say(
            "A breather. The next wave starts in a moment.",
            "抖一抖，下一輪就嚟開始。",
          )
        : say(
            "Move left and right. Shade the glowing pair.",
            "左右移動，遮住發光嗰兩位街坊。",
          )
      : testing
        ? say(
            "Watching the shadows. The roofs stay where you put them.",
            "睇吓影子點變，帳篷留喺你揀嘅位置。",
          )
        : lang === "en"
          ? current.noteEn
          : current.noteZh;

  return (
    <div
      className={`theatre ${phase} ${paused ? "is-paused" : ""} ${lang === "zh" ? "zh" : ""}`}
      ref={app}
    >
      <main className="stage">
        <svg
          className="street-world"
          ref={svg}
          viewBox="0 0 1920 1320"
          preserveAspectRatio="xMidYMax slice"
          onPointerDown={place}
          onPointerMove={move}
          onPointerUp={drop}
          onPointerCancel={drop}
          aria-label={say(
            "Hong Kong street. Drag a shelter roof to move its shade.",
            "香港街道。移動帳篷，幫街坊遮陰。",
          )}
        >
          <g transform="translate(0 240)">
            <WorldLayers
              roofs={shownRoofs}
              people={people}
              offset={offset}
              sunX={sunX}
              skyTop={20 + skyShift}
              skyScale={Math.min(1, Math.max(0.55, (401 - skyShift) / 384))}
              quip={quip}
              hotGroup={
                phase === "arcade" && !arcade.resting ? arcade.group : -1
              }
              showRays={
                phase === "puzzle" || (phase === "arcade" && !arcade.resting)
              }
              coveredOverride={covered}
              showStatus={active}
              statusFor={
                phase === "arcade"
                  ? arcade.resting
                    ? []
                    : [arcade.group * 2, arcade.group * 2 + 1]
                  : undefined
              }
              sunFoiled={
                (phase === "puzzle" && allCovered) ||
                targetCovered ||
                phase === "result"
              }
              bus={phase === "result"}
            />
            {phase === "arcade" && !arcade.resting && (
              <g
                className="target-ground"
                transform={`translate(${pairCentre(arcade.group)},916)`}
              >
                <ellipse rx="175" ry="37" fill="#ffdf66" opacity=".23" />
                <path
                  d="M-150 25q150 22 300 0"
                  stroke="#b47625"
                  strokeWidth="5"
                  strokeDasharray="9 10"
                  fill="none"
                />
              </g>
            )}
            {phase === "arcade" && arcade.warning && (
              <g
                className="next-target"
                transform={`translate(${pairCentre(arcade.next)},920)`}
              >
                <path
                  d="M-140 12q140 20 280 0"
                  stroke="#c98329"
                  strokeWidth="5"
                  strokeDasharray="8 12"
                  fill="none"
                />
                <text y="47" textAnchor="middle">
                  {say("next", "下一站")}
                </text>
              </g>
            )}
            {shownRoofs.map((roof, i) => {
              const y = STAGE.roof - roofHeight(roof);
              return (
                <g
                  key={roof.art}
                  className={`roof ${dragging === i ? "dragged" : ""} ${landed === i ? "settled" : ""}`}
                  data-testid={`awning-${i}`}
                  data-x={Math.round(roof.x)}
                  data-active="true"
                  role={active ? "slider" : undefined}
                  tabIndex={active && !testing ? 0 : -1}
                  aria-label={
                    active ? t.shadeNames[mode === "arcade" ? 2 : i] : undefined
                  }
                  aria-valuenow={Math.round(roof.x)}
                  aria-valuemin={
                    active ? roofLimits(shownRoofs, i).left : undefined
                  }
                  aria-valuemax={
                    active ? roofLimits(shownRoofs, i).right : undefined
                  }
                  aria-orientation="horizontal"
                  onPointerDown={(e) => grab(e, i)}
                  onKeyDown={(e) => keyboard(e, i)}
                  onFocus={() => active && setSelected(i)}
                >
                  <rect
                    x={roof.x - roof.width / 2 - 6}
                    y={y - 8}
                    width={roof.width + 12}
                    height={roofHeight(roof) + 16}
                    fill="transparent"
                    data-testid={`awning-hit-${i}`}
                  />
                  <RoofArt roof={roof} />
                  {active && selected === i && !testing && (
                    <g className="roof-handles" pointerEvents="none">
                      <path
                        d={`M${roof.x - 24} ${STAGE.roof + 25}l-16 9 16 9m48-18 16 9-16 9`}
                        fill="none"
                        stroke="#565345"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </g>
                  )}
                </g>
              );
            })}
            {active &&
              shownRoofs.slice(0, -1).map(
                (roof, i) =>
                  Math.abs(
                    shownRoofs[i + 1].x -
                      roof.x -
                      (roof.width + shownRoofs[i + 1].width) / 2 -
                      ROOF_GAP,
                  ) < 1 && (
                    <g
                      className="roof-contact"
                      key={i}
                      transform={`translate(${roof.x + roof.width / 2 + ROOF_GAP / 2} 620)`}
                      pointerEvents="none"
                    >
                      <path
                        d="m-4-7-7-13m15 13 7-15M0 8v10"
                        stroke="#fff5dc"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                    </g>
                  ),
              )}
            {catchVisible && (
              <g
                className="catch-reaction"
                key={catchFx.beat}
                transform={`translate(${catchFx.x} ${STAGE.roof - roofHeight(roofs[0]) - 25})`}
                pointerEvents="none"
              >
                <text textAnchor="middle">
                  {catchFx.count >= 2
                    ? say(
                        `${catchFx.count} in a row!`,
                        `${catchFx.count} 次連住遮到！`,
                      )
                    : say("Got you!", "遮到喇！")}
                </text>
              </g>
            )}
          </g>
        </svg>
        <header className="controls">
          <button className="home-word" onClick={home} aria-label={t.back}>
            shade shift.
          </button>
          <div className="control-buttons">
            {active && (
              <>
                <button
                  onClick={() => setPaused((v) => !v)}
                  aria-label={paused ? t.resume : t.pause}
                >
                  <Icon name={paused ? "play" : "pause"} />
                </button>
                <button onClick={() => start(mode)} aria-label={t.restart}>
                  <Icon name="reset" />
                </button>
              </>
            )}
            <button
              onClick={() => setLang((l) => (l === "en" ? "zh" : "en"))}
              aria-label={
                lang === "en" ? "切換至繁體中文" : "Switch to English"
              }
            >
              {lang === "en" ? "繁" : "EN"}
            </button>
            <button
              onClick={() => {
                setSound(!sound);
                setAudio(!sound);
                if (!sound) chime("shade");
              }}
              aria-label={sound ? t.mute : t.sound}
              aria-pressed={sound}
            >
              <Icon name={sound ? "sound" : "muted"} />
            </button>
            <button
              className="full-button"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else void app.current?.requestFullscreen?.().catch(() => {});
              }}
              aria-label={t.full}
            >
              <Icon name="full" />
            </button>
          </div>
        </header>
        {phase === "home" && (
          <section className="opening">
            <h1>{say("Shade Shift.", "借個陰涼位。")}</h1>
            <p>{say("Make room for everyone.", "個個都有位遮陰。")}</p>
            <div className="game-choices">
              <button
                className="paper-button green"
                onClick={() => start("puzzle")}
                disabled={!ready}
              >
                {say("Build a shady street", "幫街坊遮陰")}
                <Icon name="diagonal" />
              </button>
              <button
                className="paper-button orange"
                onClick={() => start("arcade")}
                disabled={!ready}
              >
                {t.arcade}
                <Icon name="diagonal" />
              </button>
            </div>
            <span className="opening-note">
              {say(
                "Two little games. Take a couple of minutes.",
                "兩個小遊戲，花幾分鐘玩吓。",
              )}
            </span>
          </section>
        )}
        {active && (
          <>
            <section className="mission" aria-live="polite">
              <div className="chapter">
                {phase === "puzzle"
                  ? `${level + 1} / ${LEVELS.length}`
                  : `${say("WAVE", "第")} ${arcade.wave + 1} / 3`}
              </div>
              <h1>{heading}</h1>
              <p>{instruction}</p>
            </section>
            <aside className="scoreboard">
              {phase === "puzzle" ? (
                <>
                  <strong data-testid="coverage">
                    {coveredCount}
                    <span> / {people.length}</span>
                  </strong>
                  <span>{t.covered}</span>
                </>
              ) : (
                <>
                  <strong data-testid="timer">{timeLabel}</strong>
                  <span data-testid="score">
                    {percent}% {say("in shade", "有遮陰")}
                  </span>
                  <div className="clock-line">
                    <i
                      style={{
                        width: `${100 * (1 - elapsed / GAME_SECONDS)}%`,
                      }}
                    />
                  </div>
                </>
              )}
            </aside>
            <div className="street-actions">
              {phase === "puzzle" ? (
                <>
                  <p>
                    {testFailed
                      ? say(
                          "The sun found a gap. Shift the roofs and try again.",
                          "太陽搵到罅隙。調整帳篷，再試一次。",
                        )
                      : testing
                        ? say(
                            `${Math.ceil(12 - testTime)} seconds of afternoon left…`,
                            `仲有 ${Math.ceil(12 - testTime)} 秒⋯`,
                          )
                        : allCovered
                          ? say(
                              "Everyone has a spot. Ready to look again?",
                              "大家都有位。準備再睇一次？",
                            )
                          : moves < 2
                            ? say(
                                "Drag a roof. Nudge another to make room.",
                                "移動帳篷，推開旁邊嗰個騰出空間。",
                              )
                            : say(
                                "A roof can cover more than one neighbour.",
                                "一個帳篷，可以照顧多一位街坊。",
                              )}
                  </p>
                  <button
                    className="paper-button green"
                    onClick={next}
                    disabled={
                      !allCovered ||
                      testing ||
                      dragging !== null ||
                      Math.abs(offset - current.offset) > 0.5
                    }
                  >
                    {testing
                      ? say("Watching…", "睇緊影子⋯")
                      : level === 5
                        ? say("Test the afternoon", "試一個下午")
                        : say("See what changes", "睇吓下一步")}
                    <Icon name="arrow" />
                  </button>
                </>
              ) : (
                <p>
                  {arcade.warning
                    ? say(
                        "Watch the dotted patch. The sunshine moves there next.",
                        "留意虛線位置，陽光就嚟移過去。",
                      )
                    : arcade.resting
                      ? say(
                          "Take a breath. New patterns next.",
                          "抖一抖，下一輪有新變化。",
                        )
                      : say(
                          "Trackpad, mouse or arrow keys. Keep the glowing pair in shade.",
                          "用觸控板、滑鼠或方向鍵，幫發光嘅兩位街坊遮陰。",
                        )}
                </p>
              )}
            </div>
          </>
        )}
        {phase === "result" && (
          <div className="veil">
            <section
              className="end-sheet"
              role="dialog"
              aria-modal="true"
              tabIndex={-1}
              ref={result}
              aria-label={mode === "puzzle" ? t.win : t.result}
            >
              <div className="end-illustration">
                <svg viewBox="0 0 480 100">
                  {HOME_PEOPLE.map((p, i) => (
                    <Sprite
                      key={p.id}
                      id={p.id}
                      x={i * 80}
                      y={p.id === 5 ? 18 : 0}
                      width={70}
                      height={p.id === 5 ? 80 : 100}
                    />
                  ))}
                </svg>
              </div>
              <h2>{mode === "puzzle" ? t.win : t.result}</h2>
              {mode === "arcade" ? (
                <>
                  <p className="final-score">
                    {percent}
                    <span>%</span>
                  </p>
                  <p>
                    {say("of the sunny moments shaded.", "嘅日曬時段有遮陰。")}
                  </p>
                  <small>
                    {t.best}: {best}% ·{" "}
                    {say(
                      `Longest run: ${longestRun} catches`,
                      `最長連續：${longestRun} 次`,
                    )}
                  </small>
                  <p className="end-thought">{t.arcadeInsight}</p>
                </>
              ) : (
                <p className="end-thought">
                  {say(
                    "You made a little room, then looked again when the street changed.",
                    "你幫街坊搵咗陰涼位，再隨住街道嘅變化調整。",
                  )}
                </p>
              )}
              <p className="end-question">{t.question}</p>
              <div className="questions">
                {[t.seat, t.time, t.access].map((label, i) => (
                  <button
                    key={label}
                    onClick={() => setInsight(i)}
                    aria-pressed={insight === i}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="answer" aria-live="polite">
                {insight === null
                  ? ""
                  : [t.seatDetail, t.timeDetail, t.accessDetail][insight]}
              </p>
              <div className="end-actions">
                <button
                  className="paper-button green"
                  onClick={() => start(mode)}
                >
                  {t.friend}
                  <Icon name="reset" />
                </button>
                <button
                  className="plain-button"
                  onClick={() => start(mode === "puzzle" ? "arcade" : "puzzle")}
                >
                  {t.other} <Icon name="arrow" />
                </button>
              </div>
            </section>
          </div>
        )}
        {paused && active && !about && (
          <div className="veil">
            <section
              className="pause-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={t.paused}
            >
              <h2>{t.paused}</h2>
              <p>{t.pauseSub}</p>
              <button
                autoFocus
                className="paper-button green"
                onClick={() => setPaused(false)}
              >
                {t.resume} <Icon name="arrow" />
              </button>
              <button className="plain-button" onClick={home}>
                {t.back}
              </button>
            </section>
          </div>
        )}
        {about && (
          <div className="veil">
            <section
              className="about-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="about-title"
            >
              <h2 id="about-title">{t.aboutTitle}</h2>
              <p>{t.aboutBody}</p>
              <p>{t.aboutNote}</p>
              <small>{t.aboutCredit}</small>
              <button
                autoFocus
                className="paper-button green"
                onClick={closeAbout}
              >
                {t.close} <Icon name="arrow" />
              </button>
            </section>
          </div>
        )}
        {!ready && (
          <div className="loading-scene">
            <p>
              {failedLoad
                ? say("The street couldn’t finish loading.", "街坊未準備好。")
                : t.ready}
            </p>
            {failedLoad && (
              <button
                className="paper-button green"
                onClick={() => location.reload()}
              >
                {say("Try again", "再試一次")}
              </button>
            )}
          </div>
        )}
        {phase === "home" && (
          <button className="about-corner" onClick={openAbout}>
            {say("The question behind the game", "遊戲背後嘅問題")}{" "}
            <Icon name="diagonal" />
          </button>
        )}
      </main>
    </div>
  );
}
