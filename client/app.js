import { LABELS } from "./labels.mjs";
import { createSearch, excerpt } from "./search.mjs";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const root = document.documentElement;
const labels = LABELS[root.lang];

// Menu on a phone.
const menu = $("#menu");
const menuButton = $(".menu-open");
const showMenu = (open) => {
  document.body.classList.toggle("menu-shown", open);
  menuButton.setAttribute("aria-expanded", String(open));
  if (open) ($("[aria-current]", menu) ?? $("a", menu))?.focus();
};
menuButton.onclick = () => showMenu(!document.body.classList.contains("menu-shown"));
addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.body.classList.contains("menu-shown")) {
    showMenu(false);
    menuButton.focus();
  }
});
const here = $("[aria-current]", menu);
if (here && here.offsetTop > menu.clientHeight - 80) menu.scrollTop = here.offsetTop - menu.clientHeight / 2;

// Contents of the page: marks the heading that is being read.
const links = new Map($$(".contents a").map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
if (links.size) {
  const headings = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  const mark = () => {
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const read = end ? headings.at(-1) : (headings.findLast((heading) => heading.getBoundingClientRect().top < 160) ?? headings[0]);
    for (const [id, link] of links) link.toggleAttribute("data-read", id === read.id);
  };
  addEventListener("scroll", () => requestAnimationFrame(mark), { passive: true });
  mark();
}

// List of changes: shows one section of the product. Old versions without sections are hidden with the rest.
for (const filter of $$("[data-change-filter]")) {
  const contents = $$(".contents a, .contents-phone a");
  const lists = $$("article > h2").map((heading) => {
    const parts = [];
    for (let next = heading.nextElementSibling; next && next.tagName !== "H2"; next = next.nextElementSibling) parts.push(next);
    return { heading, parts, items: parts.filter(({ tagName }) => tagName === "UL").flatMap((list) => [...list.children]) };
  });
  const of = (item) => $(":scope > strong:first-child", item)?.textContent.replace(/( · .+)?\.$/, "");
  const show = (name) => {
    for (const { heading, parts, items } of lists) {
      for (const item of items) item.hidden = Boolean(name) && of(item) !== name;
      const empty = Boolean(name) && items.every((item) => item.hidden);
      for (const part of [heading, ...parts]) part.hidden = empty;
      for (const link of contents) if (decodeURIComponent(link.hash.slice(1)) === heading.id) link.parentElement.hidden = empty;
    }
    for (const button of filter.children) button.setAttribute("aria-pressed", String(button.value === name));
  };
  for (const name of ["", ...JSON.parse(filter.dataset.changeFilter)]) {
    const button = Object.assign(document.createElement("button"), { type: "button", value: name, textContent: name || labels.all, onclick: () => show(name) });
    filter.append(button);
  }
  filter.hidden = false;
  show("");
}

// Copying of code and of the whole page.
async function copy(button, text) {
  const label = $("span", button) ?? button;
  const before = label.textContent;
  try {
    await navigator.clipboard.writeText(await text());
    label.textContent = labels.copied;
  } catch {
    label.textContent = labels.notCopied;
  }
  setTimeout(() => (label.textContent = before), 1600);
}
for (const button of $$("[data-copy]")) button.onclick = () => copy(button, () => $("code", button.closest(".code")).textContent);
for (const button of $$("[data-copy-page]"))
  button.onclick = () =>
    copy(button, async () => {
      const answer = await fetch(button.dataset.copyPage);
      if (!answer.ok) throw new Error(String(answer.status));
      return answer.text();
    });

// A list of scenes on the home page: the text opens in the list, the picture beside it.
for (const scene of $$(".scene"))
  $("button", scene).onclick = () => {
    for (const other of $$(".scene", scene.parentElement)) {
      other.toggleAttribute("data-open", other === scene);
      $("button", other).setAttribute("aria-expanded", String(other === scene));
    }
  };

// A page is loaded when the pointer comes to its link, so it opens at once.
const loaded = new Set([location.pathname]);
document.addEventListener("pointerover", ({ target }) => {
  const link = target.closest?.("a[href]");
  if (!link || link.origin !== location.origin || loaded.has(link.pathname) || !link.pathname.endsWith("/")) return;
  loaded.add(link.pathname);
  document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: link.pathname }));
});

// Pictures open in full size.
const zoom = $("dialog.zoom");
for (const image of $$("img[data-zoom]")) {
  image.tabIndex = 0;
  image.setAttribute("role", "button");
  image.onclick = () => {
    const large = $("img", zoom);
    large.src = image.src;
    large.alt = image.alt;
    zoom.showModal();
  };
  image.onkeydown = (event) => {
    if (event.key === "Enter" || event.key === " ") event.preventDefault(), image.click();
  };
}
zoom.onclick = () => zoom.close();

// Search. The index is loaded on the first use.
const dialog = $("dialog.search");
const input = $("input", dialog);
const found = $("#found");
const state = $(".state", dialog);
let search;
let chosen = -1;

const load = () =>
  (search ??= fetch(new URL(`search.${root.lang}.json`, import.meta.url))
    .then((answer) => (answer.ok ? answer.json() : Promise.reject(new Error(String(answer.status)))))
    .then(createSearch)
    .catch((error) => {
      search = undefined;
      throw error;
    }));

function go(link) {
  dialog.close(); // The found section may be on this very page.
  location.assign(link.href);
}

function choose(number) {
  const items = $$("a", found);
  chosen = items.length ? (number + items.length) % items.length : -1;
  items.forEach((item, i) => item.setAttribute("aria-selected", String(i === chosen)));
  items[chosen]?.scrollIntoView({ block: "nearest" });
  input.setAttribute("aria-activedescendant", items[chosen]?.id ?? "");
}

function mark(text, query) {
  return excerpt(text, query).map(([piece, hit]) => {
    if (!hit) return document.createTextNode(piece);
    const element = document.createElement("mark");
    element.textContent = piece;
    return element;
  });
}

async function show() {
  const query = input.value.trim();
  let results = [];
  try {
    const run = await load();
    if (query !== input.value.trim()) return;
    results = run(query);
    state.textContent = !query ? labels.empty : results.length ? "" : labels.nothing(query);
  } catch {
    state.textContent = labels.broken;
  }
  found.replaceChildren(
    ...results.map((result, i) => {
      const link = document.createElement("a");
      link.href = result.url;
      link.id = `found-${i}`;
      link.setAttribute("role", "option");
      const title = document.createElement("strong");
      title.append(...mark(result.heading || result.title, query));
      const place = document.createElement("small");
      place.textContent = result.heading ? result.title : "";
      const text = document.createElement("span");
      text.append(...mark(result.text, query));
      link.append(title, place, text);
      link.onclick = (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        go(link);
      };
      link.onmousemove = () => chosen !== i && choose(i);
      return link;
    }),
  );
  input.setAttribute("aria-expanded", String(results.length > 0));
  choose(0);
}

function openSearch() {
  if (dialog.open) return;
  dialog.showModal();
  input.select();
  show();
}
for (const button of $$("[data-search]")) button.onclick = openSearch;
input.oninput = show;
input.onkeydown = (event) => {
  if (event.key === "ArrowDown") choose(chosen + 1);
  else if (event.key === "ArrowUp") choose(chosen - 1);
  else if (event.key === "Enter") chosen >= 0 && go($$("a", found)[chosen]);
  else return;
  event.preventDefault();
};
dialog.onclick = (event) => event.target === dialog && dialog.close();
addEventListener("keydown", (event) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if ((event.code === "KeyK" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
    event.preventDefault();
    openSearch();
  }
});
if (!/Mac|iPhone|iPad/.test(navigator.platform)) for (const key of $$(".search-open kbd")) key.textContent = "Ctrl K";
