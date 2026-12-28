import { play } from "tonette/vanilla";

// Tonette stores only "muted" and plays by default. The site is silent until the visitor opts in.
const KEY = "sound";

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

export const playSound: typeof play = (...args) => (isSoundOn() ? play(...args) : () => {});
