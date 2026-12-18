// The menu of the project: [{ title, pages: ["start/index", { title, pages: [...] }] }]

/** Turns the menu into sections with groups of pages and reports pages that are missing from it or do not exist. */
export function buildMenu(menu, pages, home, problems) {
  const seen = new Set([home]);
  const sections = menu.map(({ title, pages: items }) => {
    const groups = [];
    const page = (id) => {
      if (!pages.has(id)) problems.push(`меню: нет страницы ${id}`);
      else if (seen.has(id)) problems.push(`меню: страница ${id} указана дважды`);
      seen.add(id);
      return pages.get(id);
    };
    for (const item of items) {
      if (typeof item === "object") groups.push({ title: item.title, pages: item.pages.map(page).filter(Boolean) });
      else {
        if (!groups.length || groups.at(-1).title) groups.push({ pages: [] });
        const found = page(item);
        if (found) groups.at(-1).pages.push(found);
      }
    }
    return { title, groups };
  });
  for (const id of pages.keys()) if (!seen.has(id)) problems.push(`меню: страница ${id} никуда не добавлена`);
  if (menu.length > 5) problems.push("меню: в верхней строке больше пяти пунктов");

  const order = sections.flatMap((section) => section.groups.flatMap((group) => group.pages.map((page) => ({ page, section, group }))));
  order.forEach((entry, i) => {
    entry.page.section = entry.section;
    entry.page.group = entry.group;
    entry.page.previous = order[i - 1]?.page;
    entry.page.next = order[i + 1]?.page;
  });
  return sections;
}
