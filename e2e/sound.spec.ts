import { expect, test, type Page } from "@playwright/test";

// Failure modes covered: a new visitor hears sound; the switch does not stick after a reload; an
// action is silent with sound on; a stopped answer counts as received; a failed one sounds like success.

/** Counts audio nodes that start, which is what reaches the speakers. */
const started = (page: Page) => page.evaluate(() => (window as any).__started as number);
const heard = async (page: Page, action: () => Promise<unknown>) => {
  // Let the tail of the previous sound finish scheduling.
  await page.waitForTimeout(400);
  const before = await started(page);
  await page.evaluate(() => ((window as any).__pitches = []));
  await action();
  await page.waitForTimeout(700);
  return (await started(page)) - before;
};
/** Direction of the last sound: above 0 it rises, below 0 it falls. Only pitches exceed 20, gains do not. */
const melody = (page: Page) =>
  page.evaluate(() => {
    const pitches = (window as any).__pitches as { hz: number; at: number }[];
    const lowestAt = (at: number) =>
      Math.min(...pitches.filter((p) => p.at === at).map((p) => p.hz));
    const times = pitches.map((p) => p.at);
    return Math.sign(lowestAt(Math.max(...times)) - lowestAt(Math.min(...times)));
  });
const reply = (...chunks: object[]) => ({
  headers: { "content-type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" },
  body: chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n",
});

test("the site is silent until Sound is turned on in More, then sounds on each action", async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    (window as any).__started = 0;
    const { start } = AudioScheduledSourceNode.prototype;
    AudioScheduledSourceNode.prototype.start = function (...args) {
      (window as any).__started++;
      return start.apply(this, args);
    };
    const bufferStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      (window as any).__started++;
      return bufferStart.apply(this, args);
    };
    const { setValueAtTime } = AudioParam.prototype;
    AudioParam.prototype.setValueAtTime = function (hz, at) {
      if (hz > 20) (window as any).__pitches?.push({ hz, at });
      return setValueAtTime.call(this, hz, at);
    };
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const visit = async (path: string) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "astro-dev-toolbar { display: none }" });
  };
  const more = page.getByRole("dialog", { name: "More" });
  const sound = more.getByRole("switch", { name: "Sound" });
  const openMore = () => page.getByRole("button", { name: "More", exact: true }).click();
  const tile = page.locator("[data-open]").first();
  const board = page.locator("dialog.board-sheet[open]");
  const copyMcp = page.getByRole("button", { name: /MCP command/ });

  // Off: a first visit makes no sound.
  await visit("/");
  expect(await heard(page, () => copyMcp.click())).toBe(0);
  expect(await heard(page, () => tile.click())).toBe(0);
  await page.keyboard.press("Escape");
  await expect(board).toBeHidden();

  // On: the choice survives a reload.
  await page.evaluate(() => scrollTo(0, 0));
  await openMore();
  await expect(sound).toHaveAttribute("aria-checked", "false");
  await page.waitForTimeout(600); // the sheet slides in
  await page.screenshot({ path: "e2e/artifacts/sound-off.png" });
  expect(await heard(page, () => sound.click())).toBeGreaterThan(0);
  await expect(sound).toHaveAttribute("aria-checked", "true");
  await page.screenshot({ path: "e2e/artifacts/sound-on.png" });
  await visit("/");
  expect(await heard(page, () => copyMcp.click())).toBeGreaterThan(0);
  expect(await heard(page, () => tile.click())).toBeGreaterThan(0);
  expect(await heard(page, () => page.keyboard.press("Escape"))).toBeGreaterThan(0);
  await expect(board).toBeHidden();

  await visit("/blog");
  await page.locator("a[href^='/blog/']").first().click();
  const copyLink = page.locator("#copy-link-btn");
  await expect(copyLink).toBeVisible();
  expect(await heard(page, () => copyLink.click())).toBeGreaterThan(0);

  // Chat: each question sounds once when sent and once when its answer ends or fails.
  await visit("/chat");
  const box = page.getByRole("textbox");
  const send = async (text: string) => {
    await box.fill(text);
    await box.press("Enter");
  };
  let respond!: () => void;
  const hold = () => new Promise<void>((resolve) => (respond = resolve));
  let gate = hold();
  let answer: Parameters<import("@playwright/test").Route["fulfill"]>[0] = reply(
    { type: "start" },
    { type: "text-start", id: "1" },
    { type: "text-delta", id: "1", delta: "Hello" },
    { type: "text-end", id: "1" },
    { type: "finish" },
  );
  await page.route("**/api/chat", async (route) => {
    await gate;
    await route.fulfill(answer).catch(() => {}); // a stopped request is already gone
  });
  expect(await heard(page, () => send("Hi"))).toBeGreaterThan(0);
  expect(await heard(page, async () => respond())).toBeGreaterThan(0);
  expect(await melody(page)).toBe(1);
  await expect(page.getByText("Hello")).toBeVisible();

  gate = hold();
  await heard(page, () => send("Stop this one"));
  expect(await heard(page, () => page.getByRole("button", { name: /stop/i }).click())).toBe(0);
  respond();

  gate = hold();
  answer = { status: 500, body: "down" };
  await heard(page, () => send("Fail"));
  expect(await heard(page, async () => respond())).toBeGreaterThan(0);
  expect(await melody(page)).toBe(-1);
  await expect(page.getByRole("alert")).toBeVisible();
});

test("with site storage blocked, projects still open and close and Sound still works", async ({
  page,
}) => {
  // Astro's dev toolbar reads localStorage unguarded. Visitors never get it.
  await page.route(/dev-toolbar/, (route) => route.abort());
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Access is denied for this document.", "SecurityError");
      },
    });
    (window as any).__started = 0;
    for (const node of [AudioScheduledSourceNode, AudioBufferSourceNode]) {
      const start = Reflect.get(node.prototype, "start") as (...args: unknown[]) => void;
      node.prototype.start = function (...args: unknown[]) {
        (window as any).__started++;
        return start.apply(this, args);
      };
    }
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "astro-dev-toolbar { display: none }" });
  const tile = page.locator("[data-open]").first();
  const board = page.locator("dialog.board-sheet[open]");

  await tile.click();
  await expect(board).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(board).toBeHidden();
  expect(await started(page)).toBe(0);

  await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole("button", { name: "More", exact: true }).click();
  const sound = page.getByRole("switch", { name: "Sound" });
  expect(await heard(page, () => sound.click())).toBeGreaterThan(0);
  await expect(sound).toHaveAttribute("aria-checked", "true");
  await page.screenshot({ path: "e2e/artifacts/sound-storage-blocked.png" });
  expect(errors).toEqual([]);
});
