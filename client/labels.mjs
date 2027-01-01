// Texts of the reader in every language it knows. The build and the browser use the same file.
export const LABELS = {
  ru: {
    short: "RU", name: "Русский",
    documentation: "Документация", skip: "К содержанию", menu: "Меню", sections: "Разделы", pages: "Страницы",
    search: "Поиск", searchWide: "Найти в документации", query: "Что найти?", found: "Найденное", close: "Закрыть", image: "Изображение",
    theme: "Сменить тему", contents: "На этой странице", neighbours: "Соседние страницы", previous: "Назад", next: "Дальше", help: "Помощь",
    filter: "Раздел", all: "Все", feed: "Подписаться (RSS)", copyPage: "Скопировать для ИИ", openMarkdown: "Открыть Markdown", copy: "Скопировать", copyCode: "Скопировать код", copied: "Скопировано", notCopied: "Не удалось",
    anchor: (text) => `Ссылка на раздел «${text}»`,
    llms: ["LLM?", "Прочитайте llms.txt"],
    empty: "Введите слово, название раздела или действие", nothing: (query) => `По запросу «${query}» ничего не найдено`, broken: "Поиск не загрузился. Обновите страницу",
    missing: { title: "Страница не найдена", heading: "Такой страницы нет", text: "Проверьте адрес или найдите нужное по словам.", home: "На главную" },
  },
  en: {
    short: "EN", name: "English",
    documentation: "Documentation", skip: "Skip to content", menu: "Menu", sections: "Sections", pages: "Pages",
    search: "Search", searchWide: "Search the documentation", query: "What are you looking for?", found: "Results", close: "Close", image: "Image",
    theme: "Change theme", contents: "On this page", neighbours: "Nearby pages", previous: "Previous", next: "Next", help: "Help",
    filter: "Section", all: "All", feed: "Subscribe (RSS)", copyPage: "Copy for AI", openMarkdown: "Open Markdown", copy: "Copy", copyCode: "Copy code", copied: "Copied", notCopied: "Could not copy",
    anchor: (text) => `Link to the section “${text}”`,
    llms: ["LLM?", "Read llms.txt"],
    empty: "Type a word, the name of a section, or an action", nothing: (query) => `Nothing found for “${query}”`, broken: "The search did not load. Refresh the page",
    missing: { title: "Page not found", heading: "There is no such page", text: "Check the address or search for what you need.", home: "Go to the home page" },
  },
};
