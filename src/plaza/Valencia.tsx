import { useEffect, useRef, useState } from "react";
import { plazaSound } from "../audio";
import { Controls } from "../Controls";
import { Icon } from "../art";
import { art, navigate, type ControlsState } from "../links";
import { text } from "../copy";
import { createScene } from "./scene";
import { PlazaGame, ROUNDS, roundStart, TOTAL } from "./game";
import "./plaza.css";

function headline(g: PlazaGame, touch = false) {
  if (g.phase === "turn") {
    if (g.leveled) return "up";
    if (g.success && g.age < 0.075) return "swish";
    return g.grade ?? "swish";
  }
  if (g.phase === "break") return g.round === 1 ? "feints" : "faster";
  if (g.fault) return g.fault;
  if (g.dashing) return "swish";
  if (touch && g.ready) return "tap";
  if (g.rush && g.phase === "lineup") return "rush";
  if (g.lastEarly && g.sweepAgo < 0.2 && g.aligned && !g.ready) return "early";
  if (g.primary !== g.target && (touch || Math.abs(g.primary - g.hero) < 0.23))
    return "feints";
  if (touch) return "wait";
  if (!g.aligned || g.primary !== g.target)
    return g.primary < g.hero ? "left" : "right";
  if (g.ready) return "click";
  if (g.phase === "charge") return "wait";
  return "hold";
}
const calls = {
  up: ["Level up!", "升級！"],
  tap: ["Tap the blue tile!", "點藍色地磚！"],
  rush: ["Quick!", "快！"],
  left: ["Move left!", "向左移！"],
  right: ["Move right!", "向右移！"],
  wait: ["Get ready…", "準備⋯"],
  hold: ["Hold it there…", "企定先⋯"],
  click: ["Sweep now!", "揮布喇！"],
  swish: ["¡Olé!", "好嘢！"],
  perfect: ["Perfect!", "啱啱好！"],
  cool: ["¡Olé!", "好嘢！"],
  wide: ["Aim for the blue tile", "對準藍色地磚"],
  late: ["A little sooner!", "早少少！"],
  early: ["Too soon!", "早得滯！"],
  feints: ["Sidestep!", "小心佢突然轉位！"],
  faster: ["Faster!", "熱浪加速喇！"],
};
function snapshot(g: PlazaGame) {
  return [
    g.phase,
    g.pass,
    g.paused,
    headline(g),
    headline(g, true),
    g.aligned,
    g.score,
    g.streak,
    g.destination,
  ].join("/");
}
const frameStep = 1 / 90;
export default function Valencia({ settings }: { settings: ControlsState }) {
  const story = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [g] = useState(() => new PlazaGame(plazaSound));
  const [lost, contextLost] = useState(false);
  const [, publish] = useState(() => snapshot(g));
  const [method, control] = useState<"pointer" | "keys" | "touch">(() =>
    matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 1
      ? "touch"
      : "pointer",
  );
  const touch = method === "touch";
  const [started, loaded] = useState(false);
  const { lang } = settings;
  const say = (en: string, zh: string) => (lang === "en" ? en : zh);
  const t = text[lang];
  const caption = headline(g, touch);
  const intro = g.phase === "intro",
    end = g.phase === "finish",
    live = !intro && !end;
  const toggle = () => {
    g.paused = !g.paused;
    publish(snapshot(g));
  };
  const play = () => {
    g.start();
    publish(snapshot(g));
    canvas.current?.focus({ preventScroll: true });
  };
  const back = () => navigate("");
  useEffect(() => {
    const target = canvas.current!;
    let scene: ReturnType<typeof createScene>;
    try {
      scene = createScene(target);
    } catch {
      contextLost(true);
      return;
    }
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let slow = 0,
      raf = 0,
      last = performance.now(),
      published = "",
      dirty = true;
    const sync = () => {
      const next = snapshot(g);
      if (next !== published) {
        published = next;
        publish(next);
      }
    };
    function render(now: number) {
      let dt = Math.min(0.1, Math.max(0, (now - last) * 0.001));
      const idle = g.phase === "intro" || g.phase === "finish";
      if (story.current?.open) last = now;
      else if (
        !document.hidden &&
        (dirty || (!g.paused && (!idle || (!calm && dt >= 1 / 32))))
      ) {
        if (dt > 0.055 && dt < 0.11) slow++;
        else slow = Math.max(0, slow - 1);
        if (slow > 10) {
          scene.conserve();
          slow = 0;
        }
        while (dt > 0) {
          const step = Math.min(dt, frameStep);
          g.tick(step);
          dt -= step;
        }
        scene.draw(g, calm);
        dirty = false;
        sync();
        last = now;
      } else if (g.paused || document.hidden) last = now;
      raf = requestAnimationFrame(render);
    }
    const fail = (event: Event) => {
      event.preventDefault();
      g.paused = true;
      contextLost(true);
    };
    const recover = () => {
      scene.dispose();
      scene = createScene(target);
      dirty = true;
      if (g.phase === "intro" || g.phase === "finish") g.paused = false;
      contextLost(false);
      sync();
    };
    const resize = () => {
      scene.resize();
      dirty = true;
    };
    const hidden = () => {
      if (document.hidden && g.phase !== "intro" && g.phase !== "finish") {
        g.paused = true;
        sync();
      }
      last = performance.now();
    };
    const keys = (e: KeyboardEvent) => {
      if (story.current?.open || e.metaKey || e.altKey || e.ctrlKey || e.repeat)
        return;
      if (e.key === "Escape") {
        if (g.phase === "intro" || g.phase === "finish") navigate("");
        else {
          g.paused = !g.paused;
          sync();
        }
        return;
      }
      if (
        g.paused ||
        (e.target instanceof HTMLButtonElement &&
          ["Space", "Enter"].includes(e.code))
      )
        return;
      if (
        [
          "Space",
          "Enter",
          "ArrowLeft",
          "ArrowRight",
          "KeyA",
          "KeyD",
          "Digit1",
          "Digit2",
          "Digit3",
        ].includes(e.code)
      ) {
        e.preventDefault();
        control("keys");
        if (g.phase === "intro" || g.phase === "finish") {
          if (e.code === "Space" || e.code === "Enter") play();
          return;
        }
        if (e.code === "ArrowLeft" || e.code === "KeyA")
          g.steer(g.destination - 1);
        else if (e.code === "ArrowRight" || e.code === "KeyD")
          g.steer(g.destination + 1);
        else if (e.code.startsWith("Digit")) g.steer(Number(e.key) - 2);
        else g.sweep();
        sync();
      }
    };
    const laneAt = (e: PointerEvent) => {
      const bounds = target.getBoundingClientRect();
      return scene.selection((e.clientX - bounds.left) / bounds.width);
    };
    const aim = (e: PointerEvent) => {
      if (g.paused || g.phase === "intro" || g.phase === "finish") return;
      if (e.pointerType !== "mouse" || g.dashing) return;
      g.steer(laneAt(e));
      control("pointer");
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || g.paused) return;
      target.focus({ preventScroll: true });
      if (e.pointerType !== "mouse") {
        if (!e.isPrimary) return;
        control("touch");
        g.tap(laneAt(e));
      } else g.sweep();
      sync();
    };
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", keys);
    document.addEventListener("visibilitychange", hidden);
    target.addEventListener("pointermove", aim);
    target.addEventListener("pointerdown", down);
    target.addEventListener("webglcontextlost", fail);
    target.addEventListener("webglcontextrestored", recover);
    render(last);
    loaded(true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", keys);
      document.removeEventListener("visibilitychange", hidden);
      target.removeEventListener("pointermove", aim);
      target.removeEventListener("pointerdown", down);
      target.removeEventListener("webglcontextlost", fail);
      target.removeEventListener("webglcontextrestored", recover);
      scene.dispose();
    };
  }, [g]);
  const turn = g.phase === "turn",
    award = turn && g.success && caption !== "swish";
  return (
    <main
      className={`plaza theatre ${lang === "zh" ? "zh" : ""} ${intro ? "curtain" : end ? "encore" : "playing"} ${g.paused ? "is-paused" : ""}`}
      data-phase={g.phase}
      data-cue={caption}
      data-lane={g.primary}
      data-pass={g.pass}
      data-level={g.level}
      data-aim={g.destination}
    >
      <img
        className="plaza-paint"
        src={art("plaza")}
        draggable={false}
        alt=""
      />
      <canvas
        className="plaza-3d"
        ref={canvas}
        aria-label={
          touch
            ? say(
                "Tap the blue tile when it flashes.",
                "見到閃光就點藍色地磚。",
              )
            : say(
                "Move the cape with the pointer or arrow keys. Click or press Space to sweep.",
                "用滑鼠或方向鍵移動紅布。按滑鼠或空白鍵揮布。",
              )
        }
        tabIndex={-1}
      />
      {end && g.splashes >= 15 && (
        <div className="plaza-rain" aria-hidden="true">
          {Array.from({ length: 32 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 106) + "%",
                animationDelay: -((i * 17) % 41) / 10 + "s",
                animationDuration: 1.3 + ((i * 7) % 9) / 10 + "s",
              }}
            />
          ))}
        </div>
      )}
      <div inert={g.paused || lost}>
        <Controls
          {...settings}
          home={back}
          pause={live ? toggle : undefined}
          paused={g.paused}
          restart={live ? play : undefined}
        />
        {intro && (
          <div className="billing">
            <h1>¡Olé, Calor!</h1>
            <p>
              {say(
                "A heat spirit is loose in Valencia.",
                "熱浪精靈嚟咗華倫西亞！",
              )}
            </p>
          </div>
        )}
        {intro && (
          <div className="plaza-start">
            <button
              className="paper-button green"
              onClick={play}
              disabled={!started}
            >
              {say("Take the cape", "拎起紅布")} <Icon name="play" />
            </button>
            <p>
              {touch
                ? say(
                    "Tap the blue tile when it flashes.",
                    "見到閃光就點藍色地磚。",
                  )
                : say(
                    "Slide the cape onto the blue tile. Click when it flashes.",
                    "移到藍色地磚上，見到閃光就按一下。",
                  )}
            </p>
          </div>
        )}
        {intro && (
          <>
            <button
              className="plain-button belt-story"
              onClick={() => story.current?.showModal()}
            >
              {say("Why the gold belt?", "條金腰帶有咩故事？")}
            </button>
            <dialog
              ref={story}
              className="about-sheet plaza-story"
              aria-labelledby="belt-title"
            >
              <h2 id="belt-title">
                {say("The belt from Valencia", "華倫西亞嘅腰帶")}
              </h2>
              <p>
                {say(
                  "See that gold belt? I gave our dancer one because a bullfighter in Valencia gave me a belt of my own.",
                  "見到條金腰帶嗎？我喺華倫西亞識咗一位鬥牛士。佢送咗條腰帶俾我，所以我都幫舞者戴咗一條。",
                )}
              </p>
              <p>
                {say(
                  "He didn’t believe in climate change. He did miss a traditional food he couldn’t find anymore. We ended up walking around the city together and sharing a meal of Asian food.",
                  "佢唔信氣候變化，但好掛住一款搵唔返嘅傳統食物。後來我哋一齊行街，食咗餐亞洲菜。",
                )}
              </p>
              <p>
                {say(
                  "What food from home would you miss most?",
                  "如果有一日食唔返家鄉嘅味道，你最掛住邊一味？",
                )}
              </p>
              <button
                className="paper-button green"
                onClick={() => story.current?.close()}
              >
                {say("Back to the plaza", "返去廣場")} <Icon name="arrow" />
              </button>
            </dialog>
          </>
        )}
        {live && (
          <>
            <div className="plaza-hud">
              <section className="round-label">
                <strong key={g.level} className="fighter-level">
                  {say("Level ", "等級 ")}
                  {g.level} · {g.speed.toFixed(2).replace(/0$/, "")}×
                </strong>
                <span>
                  {say("Round", "第")} {g.round + 1} / 3
                </span>
                <div className="pass-count" aria-label={say("Passes", "回合")}>
                  {Array.from({ length: ROUNDS[g.round] }, (_, i) => (
                    <i
                      key={i}
                      className={
                        i === g.pass - roundStart[g.round]
                          ? "current"
                          : i < g.pass - roundStart[g.round]
                            ? "played"
                            : ""
                      }
                    />
                  ))}
                </div>
              </section>
              <section className="plaza-points">
                <strong>{g.score}</strong>
                <span>
                  {g.streak >= 2
                    ? say(g.streak + " in a row!", "連續 " + g.streak + " 次！")
                    : say(
                        g.splashes +
                          (g.splashes === 1 ? " splash" : " splashes"),
                        "降溫 " + g.splashes + " 次",
                      )}
                </span>
              </section>
              <section
                className={`plaza-call ${caption} ${award ? "award" : ""}`}
              >
                <h1 key={caption} role="status">
                  {g.leveled && g.boost
                    ? say("Max level!", "滿級！")
                    : calls[caption][lang === "zh" ? 1 : 0]}{" "}
                  {award && <em>+{g.plus}</em>}
                </h1>
              </section>
            </div>
            <div className="cape-tip">
              {g.boost
                ? say(
                    "Gold cape! One sweep per charge.",
                    "金色披風！每次衝過嚟只可揮一次。",
                  )
                : touch
                  ? say(
                      "One tap moves the cape and sweeps.",
                      "點一下就可以移位揮布。",
                    )
                  : caption === "click"
                    ? say(
                        method === "keys" ? "Press Space!" : "Click anywhere!",
                        method === "keys" ? "按空白鍵！" : "按一下滑鼠！",
                      )
                    : g.phase === "break"
                      ? say(
                          "Each splash helps the orange trees grow.",
                          "每次降溫，都幫到橙樹生長。",
                        )
                      : method === "keys"
                        ? say(
                            "Left or right to move. Space to sweep.",
                            "左右鍵移動，空白鍵揮布。",
                          )
                        : say(
                            "Move to the blue tile. Click on the flash.",
                            "移到藍色地磚上，見到閃光就按一下。",
                          )}
            </div>
          </>
        )}
        {end && (
          <section className="plaza-result">
            <h1>
              {g.splashes >= 15
                ? say("A little rain in Valencia!", "華倫西亞落雨喇！")
                : say("One more dance?", "再跳多次？")}
            </h1>
            <p>
              {say(
                `Level ${g.level} · ${g.score} points · ${g.splashes}/${TOTAL} splashes · Best ${g.best}`,
                `等級 ${g.level} · ${g.score} 分 · 降溫 ${g.splashes} / ${TOTAL} 次 · 最高 ${g.best} 分`,
              )}
            </p>
            <div className="plaza-start">
              <button className="paper-button green" onClick={play}>
                {say("Pass the cape", "交俾下一位")} <Icon name="reset" />
              </button>
              <button className="plain-button" onClick={back}>
                {t.back}
              </button>
            </div>
          </section>
        )}
      </div>
      {g.paused && !lost && (
        <div className="veil">
          <section
            className="pause-sheet"
            role="dialog"
            aria-label={t.paused}
            aria-modal="true"
          >
            <h2>{t.paused}</h2>
            <p>
              {say(
                "Match the blue tile. Click or press Space when the ring flashes.",
                "跟住藍色地磚移動。見到光環閃爍，就按滑鼠或者空白鍵。",
              )}
            </p>
            <button
              autoFocus
              className="paper-button green"
              onClick={() => {
                toggle();
                canvas.current?.focus();
              }}
            >
              {t.resume} <Icon name="play" />
            </button>
            <button className="plain-button" onClick={back}>
              {t.back}
            </button>
          </section>
        </div>
      )}
      {lost && (
        <div className="veil">
          <section className="pause-sheet" role="alert">
            <h2>
              {say("The plaza needs 3D graphics.", "呢個遊戲需要立體圖像。")}
            </h2>
            <button
              className="paper-button green"
              onClick={() => location.reload()}
            >
              {say("Try again", "再試一次")}
            </button>
            <button className="plain-button" onClick={back}>
              {t.back}
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
