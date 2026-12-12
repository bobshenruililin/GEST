import { Icon } from "./art";
import { text } from "./copy";
import type { ControlsState } from "./links";

export function Controls({
  lang,
  toggleLang,
  sound,
  toggleSound,
  home,
  pause,
  paused,
  restart,
}: ControlsState & {
  home?: () => void;
  pause?: () => void;
  paused?: boolean;
  restart?: () => void;
}) {
  const t = text[lang];
  return (
    <header className="controls">
      {home ? (
        <button className="home-word" onClick={home} aria-label={t.back}>
          <Icon name="back" /> {lang === "zh" ? "揀遊戲" : "Games"}
        </button>
      ) : (
        <span />
      )}
      <div className="control-buttons">
        {pause && (
          <button onClick={pause} aria-label={paused ? t.resume : t.pause}>
            <Icon name={paused ? "play" : "pause"} />
          </button>
        )}
        {restart && (
          <button onClick={restart} aria-label={t.restart}>
            <Icon name="reset" />
          </button>
        )}
        <button
          className="language"
          onClick={toggleLang}
          aria-label={lang === "en" ? "切換至繁體中文" : "Switch to English"}
        >
          {lang === "en" ? "繁" : "EN"}
        </button>
        <button
          onClick={toggleSound}
          aria-label={sound ? t.mute : t.sound}
          aria-pressed={sound}
        >
          <Icon name={sound ? "sound" : "muted"} />
        </button>
        <button
          className="full-button"
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            else
              void document.documentElement
                .requestFullscreen?.()
                .catch(() => {});
          }}
          aria-label={t.full}
        >
          <Icon name="full" />
        </button>
      </div>
    </header>
  );
}
