import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { SceneProof } from "./World";
import "./style.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {import.meta.env.DEV &&
    new URLSearchParams(location.search).has("proof") ? (
      <SceneProof />
    ) : (
      <App />
    )}
  </React.StrictMode>,
);
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        if (reg.active) document.documentElement.dataset.offlineReady = "true";
      })
      .catch(() => {});
  });
}
