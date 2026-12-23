import { extrasData } from "./extras";
import { featuredData } from "./featured";
import { openSourceData } from "./openSource";
import { projectsData } from "./projects";

// "window" and "inner" show the first and second desktop screens.
export type SceneKind = "window" | "inner" | "phone" | "phones" | "wall";

// [slug, scene, desktop columns of 24, phone columns of 6, phone height in vw]
export type Tile = [string, SceneKind, number, number, number];

// Screens live in /public/portfolio as <slug>-d1, -d2 (desktop) and -m1, -m2 (phone).
// `deep` and `tint` are the dark and light backdrops. `url` is matched against "<item url>/".
type Look = [
  slug: string,
  url: string,
  deep: string,
  tint: string,
  desktop: 1 | 2,
  phones: boolean,
];

type Item = {
  title: string;
  description: string;
  url: string;
  techs: { icon: string; name: string }[];
};

const build = (items: Item[], looks: Look[]) =>
  looks.map(([slug, match, deep, tint, desktop, phones]) => {
    const { title, description, url, techs } = items.find((p) => `${p.url}/`.includes(match))!;
    const shot = (name: string) => `/portfolio/${slug}-${name}.webp`;
    return {
      slug,
      deep,
      tint,
      title,
      description,
      url,
      techs,
      desktop: ["d1", "d2"].slice(0, desktop).map(shot),
      phones: phones ? ["m1", "m2"].map(shot) : [],
    };
  });

export type Board = ReturnType<typeof build>[number];

export const projectBoards = (t: any) =>
  build(
    [...projectsData(t), ...featuredData(t)],
    [
      ["turismo-piaui", "turismopiaui.com", "#d9962b", "#d3e3dc", 2, true],
      ["converte-extrato", "convertextrato.com", "#1f5c45", "#dfe9dc", 2, true],
      ["megui", "megui.app", "#123f73", "#d6e4f5", 2, true],
      ["novelo", "novelo.cc", "#a8323a", "#ecdfca", 2, true],
      ["tatu", "candidosales.github.io/tatu", "#e58f5c", "#fbdcc4", 2, true],
      ["geleia-total", "geleiatotal.com.br", "#2f7a4d", "#eef0d2", 2, true],
      ["mapa-aborto-legal", "mapaabortolegal.org", "#5d3a86", "#e0dcf3", 2, true],
      ["receituario", "receituariomedico.app", "#0f8a7c", "#d3ece6", 1, true],
      ["celpip", "celpip-speaking-timer", "#2f63e8", "#dbe5fd", 2, true],
    ],
  );

export const openSourceBoards = (t: any) =>
  build(openSourceData(t), [
    ["wp-agent-tool", "/wp-agent-tool/", "#b8476f", "#f9e3ef", 1, false],
    ["format-code", "figma.com/community", "#e3ad2b", "#fdf0c4", 1, false],
    ["landing-page-book", "/landing-page-book", "#d98a1c", "#fdeccb", 2, true],
    ["blog-1v", "/personal-blog/", "#1f8f80", "#cdeee8", 2, true],
    ["polaris-icons", "polaris-icons", "#5f9e3c", "#d3f3e4", 2, true],
    ["time-picker", "/material-time-picker/", "#3f51b5", "#dbe4fb", 1, false],
    ["google-translate", "/svelte-google-translate/", "#d9531e", "#fde3d3", 1, false],
    ["cloud-function", "/cloud-function-go/", "#1f8fb5", "#d6eef8", 2, false],
    ["blog-2v", "/personal-blog-2v/", "#2447c9", "#dbe6fd", 2, true],
    ["figma-plugin", "/figma-plugin-svelte-vite/", "#6b4de0", "#e6e0fc", 1, false],
    ["dependency-report", "/dependency-report/", "#b8434f", "#fbdfe2", 1, false],
  ]);

export const extrasBoards = (t: any) =>
  build(extrasData(t), [
    ["dyky", "dyky.app", "#6b4fc0", "#fdeab0", 2, true],
    ["social-templates", "social-templates", "#e0762f", "#fbe3cf", 2, true],
    ["agenda-cultural", "carnaval-sp", "#2f5fc4", "#d9e5fc", 1, true],
  ]);

export const projectTiles: Tile[] = [
  ["turismo-piaui", "phones", 6, 6, 112],
  ["converte-extrato", "window", 11, 6, 58],
  ["megui", "phone", 7, 3, 66],
  ["novelo", "inner", 9, 3, 66],
  ["tatu", "phone", 5, 6, 112],
  ["geleia-total", "wall", 10, 6, 62],
  ["mapa-aborto-legal", "window", 11, 6, 58],
  ["receituario", "phones", 6, 3, 66],
  ["celpip", "phone", 7, 3, 66],
  ["turismo-piaui", "wall", 10, 6, 62],
  ["novelo", "phones", 5, 3, 66],
  ["tatu", "window", 9, 3, 66],
];

export const openSourceTiles: Tile[] = [
  ["wp-agent-tool", "window", 10, 6, 70],
  ["format-code", "window", 9, 6, 58],
  ["landing-page-book", "phones", 5, 3, 66],
  ["blog-1v", "phone", 6, 3, 66],
  ["polaris-icons", "wall", 9, 6, 62],
  ["time-picker", "window", 9, 6, 62],
  ["google-translate", "window", 9, 6, 58],
  ["cloud-function", "window", 9, 6, 62],
  ["blog-2v", "phones", 6, 3, 66],
  ["polaris-icons", "phone", 6, 3, 66],
  ["figma-plugin", "window", 9, 6, 58],
  ["dependency-report", "window", 9, 6, 58],
];

export const extrasTiles: Tile[] = [
  ["dyky", "window", 11, 6, 62],
  ["social-templates", "phones", 6, 3, 66],
  ["agenda-cultural", "phone", 7, 3, 66],
  ["social-templates", "inner", 10, 6, 62],
  ["dyky", "phones", 5, 3, 66],
  ["agenda-cultural", "window", 9, 3, 66],
];
