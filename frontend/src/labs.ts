const board = document.querySelector<HTMLElement>(".lab-board")!;
const list = document.getElementById("lab-rows")!;
const rows = Array.from(list.querySelectorAll("a"));
const search = document.querySelector<HTMLInputElement>("#lab-search")!;
const sort = document.querySelector<HTMLSelectElement>("#lab-sort")!;
const filters = {
  topic: document.querySelector<HTMLSelectElement>("#lab-topic")!,
  platform: document.querySelector<HTMLSelectElement>("#lab-platform")!,
  level: document.querySelector<HTMLSelectElement>("#lab-level")!,
};
const chip = document.getElementById("month-chip")!;
const readout = document.getElementById("month-readout")!;
const total = readout.textContent;
const params = new URLSearchParams(location.search);
const keys = ["topic", "platform", "level"] as const;
for (const key of keys) {
  const field = filters[key];
  const value = params.get(key);
  if (value && Array.from(field.options).some((o) => o.value === value))
    field.value = value;
}
const bars = Array.from(
  board.querySelectorAll<HTMLButtonElement>("button[data-month]"),
);
let month = bars.find(
  (b) => !b.disabled && b.dataset.month === params.get("month"),
);
function restoreCaption() {
  readout.textContent = month?.dataset.caption || total;
}
function apply() {
  const term = search.value.trim().toLowerCase();
  let visible = 0;
  for (const row of rows) {
    row.hidden =
      !keys.every(
        (k) => !filters[k].value || filters[k].value === row.dataset[k],
      ) ||
      !row.dataset.date!.startsWith(month?.dataset.month || "") ||
      !row.textContent.toLowerCase().includes(term);
    if (!row.hidden) visible++;
  }
  document.getElementById("lab-empty")!.hidden = !!visible;
  document.getElementById("result-count")!.textContent =
    visible + " of " + rows.length + " labs";
  order();
  chip.hidden = !month;
  chip.textContent = month ? month.dataset.caption!.split(" · ")[0] + " ×" : "";
  restoreCaption();
  const url = new URL(location.href);
  for (const k of [...keys, "month"] as const) {
    const val = k === "month" ? month?.dataset.month : filters[k].value;
    if (val) url.searchParams.set(k, val);
    else url.searchParams.delete(k);
    board
      .querySelectorAll<HTMLButtonElement>("button[data-" + k + "]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset[k] === val)),
      );
  }
  if (url.href !== location.href) history.replaceState(history.state, "", url);
}
function order() {
  const ordered = [...rows];
  if (sort.value === "az")
    ordered.sort((a, b) => a.dataset.title!.localeCompare(b.dataset.title!));
  if (sort.value === "old") ordered.reverse();
  const group = sort.value;
  const levels = ["Easy", "Medium", "Hard"];
  const difficulty = (a: HTMLAnchorElement, b: HTMLAnchorElement) =>
    levels.indexOf(a.dataset.level!) - levels.indexOf(b.dataset.level!);
  const type = (a: HTMLAnchorElement, b: HTMLAnchorElement) =>
    a.dataset.type!.localeCompare(b.dataset.type!);
  const title = (a: HTMLAnchorElement, b: HTMLAnchorElement) =>
    a.dataset.title!.localeCompare(b.dataset.title!);
  if (group === "level")
    ordered.sort((a, b) => difficulty(a, b) || type(a, b) || title(a, b));
  if (group === "topic")
    ordered.sort((a, b) => type(a, b) || difficulty(a, b) || title(a, b));
  if (group === "platform")
    ordered.sort(
      (a, b) =>
        a.dataset.platform!.localeCompare(b.dataset.platform!) ||
        difficulty(a, b) ||
        title(a, b),
    );
  const groups = new Map<string, HTMLAnchorElement[]>();
  for (const row of ordered) {
    const key = row.dataset[group === "topic" ? "type" : group] || "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  const fragment = document.createDocumentFragment();
  for (const [name, items] of groups) {
    const n = items.filter((item) => !item.hidden).length;
    if (name && n) {
      const heading = document.createElement("h3");
      heading.textContent = name + " · " + n + (n === 1 ? " lab" : " labs");
      heading.dataset.level = name;
      fragment.append(heading);
    }
    fragment.append(...items);
  }
  list.replaceChildren(fragment);
}
for (const bar of bars) {
  bar.onfocus = bar.onmouseenter = () => {
    readout.textContent = bar.dataset.caption!;
  };
  bar.onblur = bar.onmouseleave = restoreCaption;
  bar.onclick = () => {
    month = month === bar ? undefined : bar;
    apply();
  };
}
for (const k of keys) {
  board
    .querySelectorAll<HTMLButtonElement>("button[data-" + k + "]")
    .forEach((button) => {
      button.onclick = () => {
        filters[k].value =
          filters[k].value === button.dataset[k] ? "" : button.dataset[k]!;
        apply();
      };
    });
  filters[k].onchange = apply;
}
chip.onclick = () => {
  month = undefined;
  apply();
};
sort.onchange = order;
search.oninput = apply;
document.getElementById("lab-reset")!.onclick = () => {
  month = undefined;
  search.value = "";
  for (const field of Object.values(filters)) field.value = "";
  sort.value = "level";
  apply();
};
apply();
for (const point of board.querySelectorAll<SVGCircleElement>("[data-axis]")) {
  const label = board.querySelector<HTMLButtonElement>(
    'button[data-topic="' + point.dataset.axis + '"]',
  )!;
  point.onclick = () => label.click();
  label.onmouseenter = label.onfocus = () => point.classList.add("highlight");
  label.onmouseleave = label.onblur = () => point.classList.remove("highlight");
}
