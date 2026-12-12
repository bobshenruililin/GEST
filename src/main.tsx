import { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { SceneProof } from "./World";
import { Notes } from "./Notes";
import { localFile, useRoute, navigate } from "./links";
import { chime, setAudio } from "./audio";
import "./style.css";
import Valencia from "./plaza/Valencia";

function Booth() {
  const route = useRoute();
  const [lang, setLang] = useState<"en" | "zh">("en");
  const [sound, setSound] = useState(false);
  const [offline, setOffline] = useState(localFile ? "file" : "saving");
  useEffect(() => {
    if (localFile || !import.meta.env.PROD) return;
    if (!("serviceWorker" in navigator)) {
      setOffline("failed");
      return;
    }
    const worker = navigator.serviceWorker;
    const saved = () => {
      if (!worker.controller) return;
      document.documentElement.dataset.offlineReady = "true";
      setOffline("ready");
    };
    worker.addEventListener("controllerchange", saved);
    worker
      .register("/sw.js")
      .then((reg) => {
        const install = reg.installing;
        if (install)
          install.addEventListener("statechange", () => {
            if (install.state === "redundant" && !worker.controller)
              setOffline("failed");
          });
        return worker.ready;
      })
      .then(saved)
      .catch(() => setOffline("failed"));
    return () => worker.removeEventListener("controllerchange", saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "zh-Hant";
    document.title = {
      "": "Shade Shift · Hong Kong & Valencia",
      shade: "Build a shady street",
      sun: "The Sun Has an Attitude",
      valencia: "¡Olé, Calor! · Valencia",
      notes: "A cooler bus stop · 等車唔想咁熱",
    }[route];
  }, [route, lang]);
  const settings = {
    lang,
    sound,
    toggleSound: () => {
      setSound(!sound);
      setAudio(!sound);
      if (!sound) chime("shade");
    },
    toggleLang: () => setLang(lang === "en" ? "zh" : "en"),
  };
  if (route === "notes") return <Notes />;
  if (route === "valencia") return <Valencia settings={settings} />;
  return (
    <>
      <App key={route} initial={route} settings={settings} />
      {route === "" && (
        <aside className="booth-links">
          {import.meta.env.PROD && (
            <span role="status">
              {
                ({
                  saving: ["Saving for offline play…", "儲存緊遊戲⋯"],
                  ready: ["Ready offline", "可以離線玩"],
                  file: ["Offline edition", "離線版"],
                  failed: ["Offline copy unavailable", "未能儲存遊戲"],
                }[offline] ?? [])[lang === "en" ? 0 : 1]
              }
            </span>
          )}
          <button onClick={() => navigate("notes")}>
            {lang === "en" ? "Sticky notes" : "便利貼"}
          </button>
        </aside>
      )}
    </>
  );
}
ReactDOM.createRoot(document.getElementById("root")!).render(
  import.meta.env.DEV && new URLSearchParams(location.search).has("proof") ? (
    <SceneProof />
  ) : (
    <Booth />
  ),
);
