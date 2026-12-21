# Publishing a project

## 1. Scripts

```json
{
  "scripts": {
    "start": "docs-platform dev docs.config.mjs",
    "build": "docs-platform build docs.config.mjs",
    "diagrams": "docs-platform diagrams docs.config.mjs"
  },
  "dependencies": {
    "@zakharovzvv/docs-platform": "git+https://github.com/Zakharovzvv/docs-platform.git#v2.3.0"
  }
}
```

## 2. Public and internal pages

Use two configs with different `content`, `static` and `out`. The public site is built only from its own
folders, so an inner page cannot get there by mistake. Set `index: false` for the internal one and keep it
behind a sign-in: the option asks search engines not to index the site and protects nothing.

## 3. Image

```dockerfile
FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY --from=build /app/node_modules/@zakharovzvv/docs-platform/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build/public/ /usr/share/nginx/html/
```

`nginx.conf` listens on 8080, returns 404 for unknown pages, caches versioned files for a year and sets a
policy that allows only local files.

## 4. Moving from version 1

- Replace `docusaurus.config.ts` and `sidebars.ts` with `docs.config.mjs`.
- Turn the landing page into `index.md` with `hero` and `cards`.
- Rename `.mdx` to `.md`. Replace components with the tags from [Writing pages](writing.md).
- Run `docs-platform diagrams`, then `build`, and fix what it reports.
