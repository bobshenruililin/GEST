// The arena has three real positions. Input picks a destination, moving there takes time.
export const laneX = 3.55;
export const tileZ = 4.45;
// Contact is at the leading face of the spirit. Its centre stays behind the fabric.
const contactZ = tileZ - 1.31;
export const ROUNDS = [8, 10, 12];
export const TOTAL = ROUNDS.reduce((n, r) => n + r, 0);
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(x, b));
export const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
export type Grade = "perfect" | "cool" | "wide" | "late" | "early";
export const PROMOTIONS = [0, 1, 3, 6, 10, 15, 21];
const TEMPO = [1, 1.16, 1.29, 1.42, 1.57, 1.73, 1.9];
export type Phase = "intro" | "lineup" | "charge" | "turn" | "break" | "finish";
export type Cue =
  | "promotion"
  | "approach"
  | "click"
  | "splash"
  | "bravo"
  | "whoosh"
  | "round"
  | "miss"
  | "finish"
  | "step";
export type Lane = -1 | 0 | 1;
export const lane = (n: number) => clamp(Math.round(n), -1, 1) as Lane;
export const passRound = (pass: number) =>
  pass < ROUNDS[0] ? 0 : pass < ROUNDS[0] + ROUNDS[1] ? 1 : 2;
export const roundStart = [0, ROUNDS[0], ROUNDS[0] + ROUNDS[1]];
export function generatePattern(random = Math.random) {
  const series: Lane[] = [-1, 1, 0];
  // Each chapter visits all three tiles. Avoid repeating either one tile or ABAB forever.
  while (series.length < TOTAL) {
    const prev = series.at(-1)!;
    const other = ([-1, 0, 1] as Lane[]).filter((x) => x !== prev);
    const skipped = other.find((x) => !series.slice(-4).includes(x));
    series.push(skipped ?? other[random() < 0.5 ? 0 : 1]);
  }
  return series;
}
export const bestKey = "valencia-cape-rush";
export function readPersonalBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(bestKey)) || 0);
  } catch {
    return 0;
  }
}
export class PlazaGame {
  phase: Phase = "intro";
  time = 0;
  age = 0;
  pass = 0;
  score = 0;
  streak = 0;
  longest = 0;
  splashes = 0;
  perfects = 0;
  misses = 0;
  hero = 0;
  velocity = 0;
  stride = 0;
  destination: Lane = 0;
  sweepAgo = 10;
  grade: Grade | null = null;
  plus = 0;
  paused = false;
  lastEarly = false;
  best = 0;
  entryX = 0;
  departingX = 0;
  departingZ = 0;
  private pattern = generatePattern();
  fault: "early" | "wide" | null = null;
  get level() {
    return PROMOTIONS.filter((n) => this.splashes >= n).length;
  }
  get leveled() {
    return (
      this.phase === "turn" &&
      this.success &&
      PROMOTIONS.includes(this.splashes)
    );
  }
  get speed() {
    return TEMPO[this.level - 1];
  }
  get precision() {
    return 0.125 / this.speed;
  }
  get boost() {
    return this.level === PROMOTIONS.length;
  }
  get wait() {
    return this.travel - this.early;
  }

  // A press can arrive before the dancer's feet. Keep the press time, and still
  // require the actual cape to reach the spirit before triggering the fountain.
  private tapTime: number | null = null;
  get dashing() {
    return this.tapTime !== null;
  }
  get rush() {
    return (
      !this.training &&
      !this.feint &&
      [3, 6, 9, 14, 17, 19, 23, 27, 29].includes(this.pass)
    );
  }
  constructor(public cue: (kind: Cue) => void = () => {}) {}
  get round() {
    return passRound(this.pass);
  }
  get target() {
    return this.pattern[this.pass];
  }
  get assist() {
    return Math.min(this.misses, 3) * 0.029;
  }
  get training() {
    return this.pass === 0;
  }
  get feint() {
    return (
      (this.round === 1 && this.pass % 3 === 1) ||
      (this.round === 2 && this.pass % 2 === 0)
    );
  }
  get lineup() {
    return (
      (this.rush
        ? 0.14
        : [0.31, 0.26, 0.22][this.round] + (this.feint ? 0.29 : 0)) / this.speed
    );
  }
  get travel() {
    return (
      ([0.67, 0.605, 0.53][this.round] +
        [0, 0.065, -0.045, 0.085][this.pass % 4] -
        (this.rush ? 0.085 : 0)) /
      this.speed
    );
  }
  get early() {
    return Math.min(
      this.travel * 0.54,
      [0.27, 0.225, 0.185][this.round] / this.speed + this.assist * 0.6,
    );
  }
  get late() {
    return [0.3, 0.26, 0.235][this.round] / this.speed + this.assist;
  }
  get aligned() {
    return Math.abs(this.hero - this.target) < 0.23;
  }
  get ready() {
    return !this.fault && this.phase === "charge" && this.age >= this.wait;
  }
  get ring() {
    return this.phase === "charge"
      ? clamp(this.age / this.travel)
      : this.phase === "turn"
        ? 1
        : 0;
  }
  get success() {
    return this.grade === "cool" || this.grade === "perfect";
  }
  get primary() {
    return this.phase === "lineup" &&
      this.feint &&
      this.age < this.lineup * 0.45
      ? this.decoy
      : this.target;
  }
  get decoy() {
    return this.target === 0 ? ((this.pass % 4 === 0 ? 1 : -1) as Lane) : 0;
  }
  get monster() {
    const dest = this.target * laneX;
    const back = -7.3;
    if (this.phase === "charge") {
      const k = clamp(this.age / this.travel);
      const bend =
        this.round === 0
          ? 0
          : Math.sin(k * Math.PI) *
            (this.pass % 2 === 0 ? 1 : -1) *
            (this.round === 1 ? 0.7 : 1.35);
      const z =
        back +
        (contactZ - back) *
          (k < 0.7
            ? k * 1.13
            : 0.791 + 0.209 * (1 - Math.pow((1 - k) / 0.3, 2)));
      return { x: dest + bend, z };
    }
    if (this.phase === "turn") {
      const t = this.age;
      const leap = clamp((t - 0.105) / (this.returnTime - 0.105));
      const curl = Math.sin(leap * Math.PI);
      const side = this.target === 1 ? -1 : 1;
      return {
        x:
          this.departingX +
          (dest - this.departingX) * ease(t / 0.11) +
          side * curl * 2.35,
        z:
          this.departingZ +
          (contactZ - this.departingZ) * ease(t / 0.11) -
          ease(leap) * (contactZ - back),
      };
    }
    if (this.phase === "lineup") {
      const k = this.age / this.lineup;
      const first = this.feint ? this.decoy * laneX : dest;
      return {
        x:
          this.entryX +
          (first - this.entryX) * ease(k / (this.feint ? 0.42 : 0.94)) +
          (dest - first) * ease((k - 0.44) / 0.37),
        z: back - Math.sin(k * Math.PI) * 0.62,
      };
    }
    return { x: this.entryX, z: back };
  }
  get returnTime() {
    return Math.max(0.335, [0.635, 0.57, 0.53][this.round] / this.speed);
  }
  private transition(next: Phase) {
    this.phase = next;
    this.age = 0;
    this.lastEarly = false;
    this.fault = null;
  }
  start() {
    const previousBest = this.best;
    Object.assign(this, new PlazaGame(this.cue));
    this.best = Math.max(previousBest, readPersonalBest());
    this.transition("lineup");
    this.cue("round");
  }
  steer(destination: number) {
    if (this.paused || this.phase === "intro" || this.phase === "finish")
      return;
    const next = lane(destination);
    if (this.destination !== next) {
      this.destination = next;
      this.cue("step");
    }
  }
  private whiff(wide: boolean) {
    // A charge accepts one committed sweep. Practice is the only free retry.
    if (!this.training && this.phase === "charge")
      this.fault = wide ? "wide" : "early";
    this.lastEarly = true;
    this.sweepAgo = 0;
    this.cue("whoosh");
  }
  tap(position: number) {
    if (
      this.paused ||
      this.phase === "intro" ||
      this.phase === "finish" ||
      this.dashing
    )
      return;
    this.steer(position);
    if (this.phase !== "charge" || this.fault) return;
    if (
      this.destination !== this.target ||
      this.age < this.wait - 0.065 / this.speed
    ) {
      this.whiff(this.destination !== this.target);
      return;
    }
    this.tapTime = this.age;
    if (this.ready && this.aligned) this.finishTap();
  }
  private finishTap() {
    const perfect = Math.abs(this.tapTime! - this.travel) < this.precision;
    this.tapTime = null;
    this.sweepAgo = 0;
    this.resolve(perfect ? "perfect" : "cool");
  }
  sweep() {
    if (
      this.paused ||
      this.phase === "intro" ||
      this.phase === "finish" ||
      this.phase === "break" ||
      this.phase === "turn" ||
      this.dashing ||
      this.fault ||
      (this.sweepAgo < 0.14 && !this.ready)
    )
      return;
    this.sweepAgo = 0;
    if (!this.ready || !this.aligned) {
      this.whiff(!this.aligned);
      return;
    }
    const perfect = Math.abs(this.age - this.travel) < this.precision;
    this.resolve(perfect ? "perfect" : "cool");
  }
  private resolve(grade: Grade) {
    const { x, z } = this.monster;
    this.departingX = x;
    this.departingZ = z;
    this.grade = grade;
    this.plus = 0;
    if (this.success) {
      this.splashes++;
      this.streak++;
      this.longest = Math.max(this.streak, this.longest);
      this.misses = 0;
      if (grade === "perfect") this.perfects++;
      this.plus =
        (grade === "perfect" ? 150 : 100) + Math.min(5, this.streak - 1) * 10;
      this.score += this.plus;
    } else {
      this.streak = 0;
      this.misses++;
    }
    this.transition("turn");
    this.cue("whoosh");
  }
  tick(dt: number) {
    if (this.paused || dt <= 0) return;
    this.time += dt;
    this.age += dt;
    this.sweepAgo += dt;
    if (this.phase === "intro" || this.phase === "finish") return;
    const lock = this.phase === "turn" && this.age < 0.18 && this.success;
    const reach = dt * (this.dashing ? 17 : 10) * Math.sqrt(this.speed);
    const step = clamp(
      (lock || this.dashing ? this.target : this.destination) - this.hero,
      -reach,
      reach,
    );
    this.hero += step;
    this.velocity += (step / dt - this.velocity) * Math.min(1, dt * 19);
    this.stride += Math.abs(step) * 10.4;
    if (this.phase === "lineup") {
      if (this.age >= this.lineup) {
        this.transition("charge");
        this.cue("approach");
      }
    } else if (this.phase === "charge") {
      if (this.fault) {
        if (this.age >= this.travel) this.resolve(this.fault);
        return;
      }
      if (this.ready && this.age - dt < this.wait) this.cue("click");
      if (this.dashing) {
        if (this.ready && this.aligned) this.finishTap();
        return;
      }
      if (this.training) {
        this.age = Math.min(this.age, this.travel);
        return;
      }
      if (this.age > this.travel + this.late)
        this.resolve(this.aligned ? "late" : "wide");
    } else if (this.phase === "turn") {
      if (this.age >= 0.105 && this.age - dt < 0.105)
        this.cue(
          this.success
            ? this.leveled
              ? "promotion"
              : this.grade === "perfect"
                ? "bravo"
                : "splash"
            : "miss",
        );
      if (this.age >= this.returnTime) {
        this.entryX = this.target * laneX;
        if (this.pass === TOTAL - 1) {
          this.transition("finish");
          this.best = Math.max(this.best, this.score);
          try {
            localStorage.setItem(bestKey, String(this.best));
          } catch {
            /* Storage is optional on a local file. */
          }
          this.cue("finish");
          return;
        }
        const last = this.round;
        this.pass++;
        if (last !== this.round) {
          this.transition("break");
          this.cue("round");
        } else this.transition("lineup");
      }
    } else if (this.phase === "break" && this.age >= 0.31)
      this.transition("lineup");
  }
}
