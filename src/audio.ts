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

// Muted by default. The cue for a ready fountain is distinct from the cape's rustle.
export function plazaSound(cue: import("./plaza/game").Cue) {
  if (!enabled || !context) return;
  const ac = context;
  if (ac.state === "suspended") void ac.resume();
  if (cue === "whoosh" || cue === "splash" || cue === "bravo") {
    const length = cue === "whoosh" ? 0.23 : 0.43;
    const noise = ac.createBuffer(
      1,
      Math.floor(ac.sampleRate * length),
      ac.sampleRate,
    );
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const buffer = ac.createBufferSource(),
      low = ac.createBiquadFilter(),
      gain = ac.createGain(),
      now = ac.currentTime;
    buffer.buffer = noise;
    low.type = "bandpass";
    low.frequency.setValueAtTime(cue === "whoosh" ? 440 : 3700, now);
    low.frequency.exponentialRampToValueAtTime(
      cue === "whoosh" ? 1450 : 550,
      now + length,
    );
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.078, now + length * 0.29);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    buffer.connect(low).connect(gain).connect(ac.destination);
    buffer.start();
  }
  const notes = {
    promotion: [523, 659, 784, 1046],
    approach: [165, 220],
    click: [780, 1175],
    bravo: [587, 740, 880, 1175, 1480],
    splash: [493, 587, 740],
    whoosh: [],
    round: [294, 440, 587],
    miss: [246, 196],
    finish: [294, 370, 440, 587, 740, 880, 1175],
    step: [246],
  }[cue];
  notes.forEach((freq, i) => {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      time = ac.currentTime + i * (cue === "approach" ? 0.078 : 0.052);
    o.type = cue === "step" || cue === "approach" ? "triangle" : "sine";
    o.frequency.setValueAtTime(freq, time);
    if (cue === "step" || cue === "approach")
      o.frequency.exponentialRampToValueAtTime(freq * 0.5, time + 0.1);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(
      cue === "step" ? 0.013 : 0.052,
      time + 0.013,
    );
    g.gain.exponentialRampToValueAtTime(
      0.0001,
      time + (cue === "step" ? 0.12 : 0.39),
    );
    o.connect(g).connect(ac.destination);
    o.start(time);
    o.stop(time + 0.42);
  });
}
