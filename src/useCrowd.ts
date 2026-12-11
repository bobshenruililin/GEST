import { useEffect, useRef, useState } from "react";
import type { Neighbour, Roof } from "./World";
import { initialActors, stepActors } from "./crowd";

export function useCrowd(
  homes: Neighbour[],
  roofs: Roof[],
  offset: number,
  playing: boolean,
  sceneKey: string,
) {
  const [snapshot, setSnapshot] = useState(() => ({
    key: sceneKey,
    actors: initialActors(homes),
  }));
  const inputs = useRef({ homes, roofs, offset });
  inputs.current = { homes, roofs, offset };
  useEffect(() => {
    setSnapshot({ key: sceneKey, actors: initialActors(inputs.current.homes) });
  }, [sceneKey]);
  useEffect(() => {
    if (!playing) return;
    let frame = 0,
      last = performance.now();
    function tick(now: number) {
      const dt = (now - last) / 1000;
      last = now;
      const { homes, roofs, offset } = inputs.current;
      setSnapshot((previous) => {
        if (previous.key !== sceneKey) return previous;
        const actors = stepActors(previous.actors, homes, roofs, offset, dt);
        return actors === previous.actors
          ? previous
          : { key: sceneKey, actors };
      });
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, sceneKey]);
  return snapshot.key === sceneKey ? snapshot.actors : initialActors(homes);
}
