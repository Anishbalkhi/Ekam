/*
  The opening's music: one quiet instrumental track (public/audio/opening.mp3), looped.

  Browsers only let a page make sound after the visitor taps or presses a key, so the
  music starts from the opening's "Enter" button (on unless its small music switch is turned off) (components/OpeningGate.tsx),
  and on later visits from the visitor's first tap if they left the sound on
  (components/SoundToggle.tsx). The choice is kept in this browser (localStorage).

  The volume goes through Web Audio so it can fade in and out everywhere: an iPhone
  ignores a media element's own volume. If the track file is not there, hasTrack()
  answers false and nothing about sound is shown.
*/
export const TRACK = "/audio/opening.mp3";
const VOLUME = 0.4; // never loud: the music sits under the page
/* a new name (31 Dec 2026): sound is on by default for everyone again, so a sound-off choice saved under the old name ("ekam:sound") no longer counts */
const KEY_SOUND = "ekam:sound-v2";
const KEY_SEEN = "ekam:entered";

let checked: Promise<boolean> | null = null;
let audio: HTMLAudioElement | null = null;
let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let meter: AnalyserNode | null = null;
let meterData: Uint8Array<ArrayBuffer> | null = null;
let on = false;
let level = 1; // the share of the full volume: lowered under the opening's voice (duck)
let stopAt = 0;
const listeners = new Set<() => void>();

/* is the track there? asked once */
export function hasTrack(): Promise<boolean> {
  checked ??= fetch(TRACK, { method: "HEAD" }).then(
    (r) => r.ok && (r.headers.get("content-type") || "").startsWith("audio"),
    () => false,
  );
  return checked;
}

/* has this browser been through the opening before? */
export function seenBefore(): boolean {
  try {
    return localStorage.getItem(KEY_SEEN) === "1";
  } catch {
    return false;
  }
}

/* is the music wanted? on by default, until the visitor turns it off */
export function savedSoundOn(): boolean {
  try {
    return localStorage.getItem(KEY_SOUND) !== "off"; // on unless the visitor turned it off
  } catch {
    return false;
  }
}

/* the opening has been entered: the next visit gets the short version */
export function markSeen() {
  try {
    localStorage.setItem(KEY_SEEN, "1");
  } catch {}
}

export const soundOn = () => on;

/* how loud the music is right now in five bands, low to high, each 0 to 1, written into out; false when nothing is playing */
export function levels(out: number[]): boolean {
  if (!on || !meter || !meterData || !audio || audio.paused) return false;
  meter.getByteFrequencyData(meterData);
  const edges = [1, 3, 6, 10, 16, 26];
  for (let b = 0; b < 5; b++) {
    let sum = 0;
    for (let k = edges[b]; k < edges[b + 1]; k++) sum += meterData[k];
    out[b] = sum / (edges[b + 1] - edges[b]) / 255;
  }
  return true;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const tell = () => listeners.forEach((listener) => listener());

function ensure() {
  if (audio) return;
  audio = new Audio(TRACK);
  audio.loop = true;
  audio.preload = "auto";
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (Context) {
    ctx = new Context();
    gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
    /* a meter on the music as it is heard, for the cursor's little bars (components/Cursor.tsx) */
    meter = ctx.createAnalyser();
    meter.fftSize = 64;
    meter.smoothingTimeConstant = 0.7;
    meterData = new Uint8Array(meter.frequencyBinCount);
    gain.connect(meter);
  } else {
    audio.volume = 0;
  }
  /* a hidden tab goes quiet, and picks up again when it is looked at */
  document.addEventListener("visibilitychange", () => {
    if (!audio) return;
    if (document.hidden) audio.pause();
    else if (on) void audio.play().catch(() => {});
  });
}

function fade(to: number, seconds: number) {
  if (gain && ctx) {
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(to, now + seconds);
  } else if (audio) {
    audio.volume = to;
  }
}

/* lower the music under the opening's voice (to 0.35, say), and bring it back (1) */
export function duck(to: number) {
  level = to;
  if (on) fade(VOLUME * level, 1);
}

/*
  Sound is on by default. Browsers let a page make sound on its own only where they already
  trust it (a site visited often, or a browser set to allow it); everywhere else the first tap,
  click or key does it. This tries at once and stays quiet if the browser says no: the switch
  keeps showing the visitor's wish, and the first tap starts the music (components/SoundToggle.tsx).
*/
export async function trySound() {
  if (on || !savedSoundOn()) return;
  ensure();
  try {
    await ctx?.resume();
    if (ctx && ctx.state !== "running") return; // no tap yet: the browser keeps it silent
    await audio!.play();
  } catch {
    return;
  }
  if (on) return;
  on = true;
  tell();
  fade(VOLUME * level, 1.5);
}

/* turn the music on (it fades in) or off (it fades out), and remember the choice */
export function setSound(want: boolean) {
  on = want;
  try {
    localStorage.setItem(KEY_SOUND, want ? "on" : "off");
  } catch {}
  tell();
  window.clearTimeout(stopAt);
  if (want) {
    ensure();
    void ctx?.resume();
    audio!.play().then(
      () => fade(VOLUME * level, 1.5),
      () => {
        on = false; // the browser said no (no tap yet): show it as off
        tell();
      },
    );
  } else if (audio) {
    fade(0, 0.6);
    stopAt = window.setTimeout(() => {
      if (!on) audio?.pause();
    }, 700);
  }
}
