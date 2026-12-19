// Shared helpers for the animated isometric scenes.
const NS = "http://www.w3.org/2000/svg";
function scene(svg) {
  const defs = [];
  const add = (html, cls) => {
    const g = document.createElementNS(NS, "g");
    if (cls) g.setAttribute("class", cls);
    g.innerHTML = html;
    svg.appendChild(g);
    return g;
  };
  return {
    add,
    flat: (p) => {
      defs.push(p.defs);
      return add(p.body);
    },
    part: (p) => {
      defs.push(p.grey.defs, p.coral.defs);
      return add(`<g class="g">${p.grey.body}</g><g class="c">${p.coral.body}</g>`, "part");
    },
    label([x, y], text, dx, dy, bold) {
      const end = x + dx;
      add(
        `<path class="lead" d="M${x},${y} L${x + dx * 0.7},${y + dy} L${end},${y + dy}"/>` +
          `<text class="lbl${bold ? " b" : ""}" x="${end + (dx < 0 ? -4 : 4)}" y="${y + dy + 3}" text-anchor="${dx < 0 ? "end" : "start"}">${text}</text>`,
      );
      const t = svg.lastChild.querySelector("text"),
        b = t.getBBox();
      const r = document.createElementNS(NS, "rect");
      Object.entries({
        x: b.x - 4,
        y: b.y - 2,
        width: b.width + 8,
        height: b.height + 4,
        rx: 4,
        class: "pill",
      }).forEach(([k, v]) => r.setAttribute(k, v));
      t.before(r);
      return t;
    },
    bubble() {
      return add(
        `<g class="bub"><rect x="0" y="-16" width="22" height="14" rx="4"/><path d="M4,-3 l0,5 l5,-5z"/>` +
          [0, 1, 2].map((i) => `<circle cx="${6 + i * 5}" cy="-9" r="1.3" fill="#fff"/>`).join("") +
          `</g>`,
      );
    },
    finish() {
      add(`<defs>${defs.join("")}</defs>`);
    },
  };
}
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const on = (g, v) => g.classList.toggle("on", !!v);
const at = (g, x, y) => g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
function play(svg, dur, update, rest) {
  const frozen = new URLSearchParams(location.search).get("t");
  if (frozen !== null) return update(+frozen); // ?t=0.4 freezes a frame for screenshots
  update(rest);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let vis = false;
  const t0 = performance.now();
  new IntersectionObserver(([e]) => {
    vis = e.isIntersecting;
  }).observe(svg);
  const tick = (now) => {
    if (vis) update(((now - t0) % dur) / dur);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
