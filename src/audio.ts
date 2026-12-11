let context: AudioContext | undefined;
let enabled = false;
export function setAudio(on: boolean) {
  enabled = on;
  if (on) {
    context ??= new AudioContext();
    void context.resume();
  }
}
export function chime(kind: "pick" | "drop" | "shade" | "win" | "shift") {
  if (!enabled) return;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  const notes = {
    pick: [330],
    drop: [262, 392],
    shade: [523, 659],
    win: [392, 523, 659, 784],
    shift: [440, 349, 293],
  }[kind];
  notes.forEach((f, i) => {
    const oscillator = context!.createOscillator();
    const gain = context!.createGain();
    const time = context!.currentTime + i * 0.09;
    oscillator.type = "sine";
    oscillator.frequency.value = f;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.055, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
    oscillator.connect(gain);
    gain.connect(context!.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.32);
  });
}
