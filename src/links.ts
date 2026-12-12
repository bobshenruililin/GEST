import { useEffect, useState } from "react";
export type Route = "shade" | "sun" | "valencia" | "notes" | "";
declare global {
  interface Window {
    __boothFiles?: Record<string, string>;
  }
}
export function art(name: string) {
  const key = "/art/" + name + ".webp";
  return window.__boothFiles?.[key] ?? key;
}
export const localFile =
  typeof window !== "undefined" && Boolean(window.__boothFiles);
export function readRoute(): Route {
  const route = (
    localFile ? location.hash.slice(1) : location.pathname
  ).replace(/^\/+|\/+$/g, "");
  if (route === "nine-suns") return "sun";
  if (route === "ole") return "valencia";
  if (
    route === "shade" ||
    route === "sun" ||
    route === "valencia" ||
    route === "notes"
  )
    return route;
  return "";
}
export const navigate = (route: Route) => {
  if (route === readRoute()) return;
  const url = localFile ? "#/" + route : "/" + route;
  window.history.pushState({}, "", url);
  window.dispatchEvent(new Event("booth-route"));
};
export function useRoute() {
  const [route, change] = useState(readRoute);
  useEffect(() => {
    const onRoute = () => change(readRoute());
    const names = ["popstate", "booth-route", "hashchange"];
    names.forEach((n) => addEventListener(n, onRoute));
    return () => names.forEach((n) => removeEventListener(n, onRoute));
  }, []);
  return route;
}
export type ControlsState = {
  lang: "en" | "zh";
  sound: boolean;
  toggleSound: () => void;
  toggleLang: () => void;
};
