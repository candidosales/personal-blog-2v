import { play } from "tonette/vanilla";

// Tonette stores only "muted" and plays by default. The site is silent until the visitor opts in.
const KEY = "sound";

export const isSoundOn = () => localStorage.getItem(KEY) === "on";
export const setSoundOn = (on: boolean) => localStorage.setItem(KEY, on ? "on" : "off");

export const playSound: typeof play = (...args) => (isSoundOn() ? play(...args) : () => {});
