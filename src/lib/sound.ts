import { play, type Sound } from "tonette/vanilla";

// Tonette stores only "muted" and plays by default. The site is silent until the visitor opts in.
const KEY = "sound";

// A glass touched softly. Every pitch is in C major pentatonic, so sounds that overlap agree.
const glass: Partial<Sound> = {
  material: "glass",
  strike: 0.15,
  attack: 6,
  decay: 900,
  room: 0.25,
  roomSize: 1.4,
  volume: 0.26,
};

const sounds = {
  toggle: { ...glass, pitch: 784, decay: 500 },
  open: { ...glass, pitch: 523 },
  close: { ...glass, pitch: 392, decay: 800 },
  copy: { ...glass, pitch: 1047, decay: 420 },
  send: { ...glass, pitch: 659, notes: 2, interval: 3, gap: 100, decay: 600 },
  receive: { ...glass, pitch: 784, notes: 2, interval: 5, gap: 140, decay: 1200 },
  failure: { ...glass, pitch: 523, notes: 2, interval: -5, gap: 180 },
} satisfies Record<string, Partial<Sound>>;

// Reading or writing localStorage throws when the browser blocks site data. The choice then lasts until the page reloads.
let unsaved = false;

export function isSoundOn() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return unsaved;
  }
}

export function setSoundOn(on: boolean) {
  unsaved = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
}

export function playSound(name: keyof typeof sounds) {
  if (isSoundOn()) play(sounds[name]);
}
