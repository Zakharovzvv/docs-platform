export default {
  name: "Проба", title: "Документация Пробы", url: "https://docs.example.org", content: "docs", out: "build/site",
  base: "/docs/", static: ["static"], favicon: "/icon.svg", forbidden: ["secret\\.example"],
  menu: [{ title: "Начало", pages: ["guide/index", { title: "Задачи", pages: ["guide/second"] }] }],
};
