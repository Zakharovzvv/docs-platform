export default {
  name: "Проба", title: "Документация Пробы", url: "https://docs.example.org", content: "docs", out: "build/site",
  base: "/docs/", static: ["static"], favicon: "/icon.svg", forbidden: ["secret\\.example"],
  help: [
    { icon: "support", text: "Нужна помощь?", title: "Поддержка", href: "https://support.example.org" },
    { icon: "news", text: "Посмотрите", title: "список изменений", href: "/docs/guide/" },
    { icon: "talk", text: "Вопросы?", title: "Свяжитесь с нами", href: "https://example.org/contact" },
  ],
  footer: [{ title: "example.org", href: "https://example.org" }],
  menu: [{ title: "Начало", pages: ["guide/index", { title: "Задачи", pages: ["guide/second"] }] }],
};
