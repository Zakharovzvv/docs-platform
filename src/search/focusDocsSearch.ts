const searchInputSelector = [
  'nav input[type="search"]',
  'nav input[role="searchbox"]',
  'nav input[aria-label*="search" i]',
  'nav input[aria-label*="поиск" i]',
].join(', ');

function focusDocsSearch() {
  const searchInput = document.querySelector<HTMLInputElement>(searchInputSelector);

  if (!searchInput) {
    return;
  }

  searchInput.focus();
  searchInput.select();
}

function localizeDocsSearch() {
  document.querySelectorAll<HTMLInputElement>(searchInputSelector).forEach((searchInput) => {
    searchInput.placeholder = 'Поиск';
    searchInput.setAttribute('aria-label', 'Поиск');
  });
}

if (typeof window !== 'undefined') {
  localizeDocsSearch();
  window.addEventListener('DOMContentLoaded', localizeDocsSearch);
  new MutationObserver(localizeDocsSearch).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  window.addEventListener('docs-platform:focus-docs-search', focusDocsSearch);
}
