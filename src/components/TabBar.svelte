<script lang="ts">
  import { onMount, tick } from "svelte";
  import type { MenuItem } from "../env";
  import ChatBubble from "./icons/ChatBubble.svelte";
  import Speaker from "./icons/Speaker.svelte";
  import { links as contactLinks } from "./Contact.svelte";
  import { isSoundOn, playSound, setSoundOn } from "@lib/sound";

  interface Props {
    path: string;
    tabs: (MenuItem & { activeIcon: MenuItem["icon"] })[];
    more: MenuItem[];
    chat: { href: string; label: string };
    moreLabel: string;
    expandLabel: string;
    soundLabel: string;
  }

  let { path: pathname, tabs, more, chat, moreLabel, expandLabel, soundLabel }: Props = $props();

  const trim = (href: string) => href.replace(/\/$/, "") || "/";
  const path = trim(pathname);
  const isActive = (href: string) => path === trim(href) || path.startsWith(trim(href) + "/");
  // Home (tabs[0]) is a prefix of every localized path, so it only matches exactly.
  const activeTab =
    tabs.slice(1).find((m) => isActive(m.href)) ??
    (path === trim(tabs[0].href) ? tabs[0] : undefined);
  const moreActive = more.some((m) => !m.targetBlank && isActive(m.href));

  let minimized = $state(false);
  let closing = $state(false);
  let soundOn = $state(false);
  let dialog: HTMLDialogElement;
  let nav: HTMLElement;

  onMount(() => {
    soundOn = isSoundOn();
  });

  function toggleSound() {
    soundOn = !soundOn;
    setSoundOn(soundOn);
    playSound("toggle");
  }

  // iOS 26 tab bar behavior: shrink while scrolling down, restore on scroll up.
  let lastY = 0;
  function onScroll() {
    const y = window.scrollY;
    if (Math.abs(y - lastY) < 8) return;
    minimized = y > lastY && y > 80;
    lastY = y;
  }

  async function expand() {
    minimized = false;
    await tick();
    nav.querySelector<HTMLElement>("a[aria-current], button")?.focus({ preventScroll: true });
  }

  // The dialog stays open until the exit ends: Safari drops it and its backdrop as soon as it closes.
  async function dismiss() {
    closing = true;
    await tick();
    await Promise.allSettled(dialog.getAnimations().map((a) => a.finished));
    dialog.close();
    closing = false;
  }
</script>

<svelte:window onscroll={onScroll} />

<div class="fade" aria-hidden="true"></div>
<div class="bar-wrap font-inclusive" style:--n={tabs.length + 1}>
  <nav bind:this={nav} class="tabs" class:min={minimized} aria-label="navigation">
    <div class="surface pill glass"></div>
    <div class="surface dot glass"></div>
    {#each tabs as m, i}
      {@const Icon = m === activeTab ? m.activeIcon : m.icon}
      <a
        href={m.href}
        style:--i={i}
        class:hidden-tab={minimized && m !== activeTab}
        inert={minimized}
        aria-current={m === activeTab ? "page" : undefined}
      >
        <Icon />
        <span>{m.label}</span>
      </a>
    {/each}
    <button
      style:--i={tabs.length}
      class:hidden-tab={minimized && activeTab}
      inert={minimized}
      class:current={moreActive}
      aria-haspopup="dialog"
      onclick={() => dialog.showModal()}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width={moreActive ? 2.5 : 1.5}
        class="size-6"
        aria-hidden="true"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M6.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM12.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM18.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
        />
      </svg>
      <span>{moreLabel}</span>
    </button>
    {#if minimized}
      <button class="expand" aria-label={expandLabel} onclick={expand}></button>
    {/if}
  </nav>
  <a href={chat.href} class="ask" class:min={minimized} aria-label={chat.label}>
    <div class="surface glass"></div>
    <ChatBubble />
  </a>
</div>

<dialog
  bind:this={dialog}
  aria-label={moreLabel}
  class="sheet font-inclusive"
  class:closing
  onclick={(e) => e.target === dialog && dismiss()}
  oncancel={(e) => {
    e.preventDefault();
    dismiss();
  }}
>
  <div class="grabber" aria-hidden="true"></div>
  {#each more as m}
    <a
      href={m.href}
      target={m.targetBlank ? "_blank" : undefined}
      aria-current={!m.targetBlank && isActive(m.href) ? "page" : undefined}
    >
      <span class="size-6"><m.icon /></span>
      {m.label}
    </a>
  {/each}
  <button class="sound" role="switch" aria-checked={soundOn} onclick={toggleSound}>
    <Speaker />
    {soundLabel}
    <span class="switch" aria-hidden="true"></span>
  </button>
  <div class="contact">
    {#each contactLinks as c}
      <a href={c.href} target="_blank" aria-label={c.label} title={c.label}>
        <c.icon />
      </a>
    {/each}
  </div>
</dialog>

<style>
  :global(body:has(.bar-wrap)) {
    padding-block-end: 7rem;
  }
  .fade {
    position: fixed;
    inset: auto 0 0 0;
    block-size: 7rem;
    pointer-events: none;
    z-index: 30;
    backdrop-filter: blur(8px);
    mask-image: linear-gradient(transparent, #000 70%);
    background: linear-gradient(transparent, rgb(255 255 255 / 0.6));
  }
  .bar-wrap {
    /* Share the screen left after wrap padding, gap, Ask button and bar padding; cap at 84px. */
    --tab: min(5.25rem, (100vw - 2.75rem - 0.75rem - 4rem - 10px) / var(--n));
    --bar: calc(var(--n) * var(--tab) + 10px);
    /* Open surfaces are 64px tall, shrunken ones 54px. */
    --shrink: calc(54 / 64);
    --motion: 0.45s cubic-bezier(0.32, 0.72, 0, 1);
    position: fixed;
    inset-inline: 0;
    inset-block-end: max(1.375rem, env(safe-area-inset-bottom));
    z-index: 40;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    /* Keep the open bar's width when shrunken, so each button stays at its own edge. */
    max-inline-size: calc(var(--n) * 5.25rem + 10px + 0.75rem + 4rem + 2.75rem);
    margin-inline: auto;
    padding-inline: 1.375rem;
    pointer-events: none;
  }
  .bar-wrap > * {
    pointer-events: auto;
  }
  /* On iOS the bar rides above the keyboard and covers the field being typed in. */
  :global(body:has(input:focus, textarea:focus)) .bar-wrap {
    display: none;
  }
  /*
   * Only translate, scale and opacity animate, so the browser can run the motion off the main
   * thread while the page scrolls. The tabs keep their size; the box around them switches at once.
   */
  .tabs {
    position: relative;
    isolation: isolate;
    display: flex;
    align-items: center;
    inline-size: var(--bar);
    block-size: 4rem;
    padding-inline: 5px;
  }
  .tabs.min {
    inline-size: 3.375rem;
  }
  .surface {
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: 999px;
    transition:
      scale var(--motion),
      opacity 0.2s;
  }
  .pill {
    inline-size: var(--bar);
    transform-origin: left;
  }
  .min .pill {
    scale: 0.3 var(--shrink);
    opacity: 0;
  }
  .dot {
    inline-size: 3.375rem;
    block-size: 3.375rem;
    margin-block: auto;
    opacity: 0;
  }
  .min .dot {
    opacity: 1;
  }
  .tabs a,
  .tabs button {
    position: relative;
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    inline-size: var(--tab);
    block-size: 3.375rem;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--color-slate-600);
    transition:
      translate var(--motion),
      scale 0.2s,
      opacity 0.2s,
      background-color 0.2s;
  }
  .tabs :global(svg) {
    flex: none;
    inline-size: 1.625rem;
    block-size: 1.625rem;
  }
  /* Phones show icons only; the label stays for screen readers. */
  @media (width < 48rem) {
    .tabs span {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }
  .tabs [aria-current="page"],
  .tabs .current {
    color: var(--color-blue-700);
  }
  .tabs [aria-current="page"]::before,
  .tabs .current::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: rgb(15 23 42 / 0.06);
    transition: opacity 0.2s;
  }
  .tabs a:active,
  .tabs button:active,
  .ask:active {
    scale: 0.96;
  }
  @media (hover: hover) and (pointer: fine) {
    .tabs a:not([aria-current="page"]):hover,
    .tabs button:not(.current):hover {
      background: rgb(15 23 42 / 0.04);
    }
  }
  .tabs a:focus-visible,
  .tabs button:focus-visible,
  .ask:focus-visible {
    outline: 2px solid var(--color-blue-700);
    outline-offset: 2px;
  }
  /* Every tab travels to the center of the 54px dot; the current one is the only one left there. */
  .tabs.min > :is(a, button):not(.expand) {
    translate: calc(27px - 5px - (var(--i) + 0.5) * var(--tab)) 0;
  }
  .tabs.min > .hidden-tab {
    scale: 0.6;
    opacity: 0;
  }
  .tabs.min > ::before {
    opacity: 0;
  }
  .tabs span {
    transition: opacity 0.2s;
  }
  .tabs.min span {
    opacity: 0;
  }
  /* With its label gone, the icon moves down half the label's height to stay centered. */
  @media (width >= 48rem) {
    .tabs.min > :is(a, button):not(.expand) {
      translate: calc(27px - 5px - (var(--i) + 0.5) * var(--tab)) 7px;
    }
  }
  .tabs .expand {
    position: absolute;
    inset: 5px 0;
    inline-size: auto;
    block-size: auto;
  }
  .ask {
    position: relative;
    isolation: isolate;
    display: grid;
    place-items: center;
    flex: none;
    inline-size: 4rem;
    block-size: 4rem;
    border-radius: 50%;
    color: var(--color-slate-600);
    transition: scale 0.15s;
  }
  .ask .surface {
    transform-origin: right;
  }
  .ask.min .surface {
    scale: var(--shrink);
  }
  .ask.min :global(svg) {
    translate: 5px 0;
  }
  .ask :global(svg) {
    inline-size: 1.625rem;
    block-size: 1.625rem;
    transition: translate var(--motion);
  }
  .sheet {
    inset: auto 0.5rem max(0.5rem, env(safe-area-inset-bottom));
    inline-size: auto;
    max-inline-size: 26rem;
    margin-inline: auto;
    padding: 0.5rem;
    border: 0;
    border-radius: 2rem;
    background: #fff;
    box-shadow: 0 8px 32px rgb(23 37 84 / 0.18);
  }
  .sheet::backdrop {
    background: rgb(15 23 42 / 0.25);
  }
  @media (prefers-reduced-motion: no-preference) {
    .sheet,
    .sheet::backdrop {
      transition: 450ms cubic-bezier(0.32, 0.72, 0, 1);
      transition-property: translate, opacity;
    }
    .sheet.closing,
    .sheet.closing::backdrop {
      transition-duration: 300ms;
    }
    .sheet.closing {
      translate: 0 calc(100% + 1rem);
    }
    .sheet.closing::backdrop {
      opacity: 0;
    }
    @starting-style {
      .sheet[open] {
        translate: 0 calc(100% + 1rem);
      }
      .sheet[open]::backdrop {
        opacity: 0;
      }
    }
  }
  .sheet a,
  .sheet .sound {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.875rem 1rem;
    border-radius: 1.5rem;
    font-size: 17px;
    color: var(--color-slate-700);
  }
  .sheet a[aria-current="page"] {
    background: rgb(15 23 42 / 0.05);
  }
  @media (hover: hover) and (pointer: fine) {
    .sheet a:hover,
    .sheet .sound:hover {
      background: rgb(15 23 42 / 0.05);
    }
  }
  .sound {
    inline-size: 100%;
    cursor: pointer;
  }
  .switch {
    inline-size: 2.75rem;
    block-size: 1.625rem;
    padding: 2px;
    margin-inline-start: auto;
    border-radius: 1rem;
    background: var(--color-slate-300);
    transition: background-color 0.2s ease;
  }
  .switch::before {
    content: "";
    display: block;
    block-size: 100%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 3px rgb(15 23 42 / 0.25);
    transition: translate 0.2s ease;
  }
  [aria-checked="true"] .switch {
    background: var(--color-blue-700);
  }
  [aria-checked="true"] .switch::before {
    translate: 1.125rem;
  }
  .grabber {
    inline-size: 2.25rem;
    block-size: 5px;
    border-radius: 3px;
    background: var(--color-slate-300);
    margin: 2px auto 6px;
  }
  .contact {
    margin-block-start: 0.5rem;
    padding-block-start: 0.5rem;
    border-block-start: 1px solid var(--color-slate-200);
    display: flex;
    justify-content: center;
    gap: 0.5rem;
  }
  .contact a {
    display: grid;
    place-items: center;
    inline-size: 2.75rem;
    block-size: 2.75rem;
    padding: 0;
    border-radius: 50%;
    color: var(--color-slate-600);
  }
  .contact :global(svg) {
    inline-size: 1.25rem;
    block-size: 1.25rem;
  }
  @media (prefers-reduced-motion: reduce) {
    .surface,
    .tabs a,
    .tabs button,
    .tabs span,
    .tabs ::before,
    .ask,
    .ask :global(svg) {
      transition-duration: 0s;
    }
    .sheet,
    .sheet::backdrop {
      transition: opacity 200ms ease;
    }
    .sheet.closing,
    .sheet.closing::backdrop {
      opacity: 0;
    }
    @starting-style {
      .sheet[open],
      .sheet[open]::backdrop {
        opacity: 0;
      }
    }
  }
</style>
