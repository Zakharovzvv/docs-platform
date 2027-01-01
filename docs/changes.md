# List of changes

`docs-platform changes` describes releases for users. Nobody writes or approves entries by hand.

1. It finds the tags `vX.Y.Z` after the last described release and the coming version from `--next`, and the merges that each of them shipped.
2. Codex reads the code in a read-only sandbox and writes entries in Russian and English.
3. A script checks the languages, links, sections and sources. A second run of Codex checks each entry against the code.
4. Rejected entries go back to the writer, three attempts in all. What is still not confirmed stays out and is named in the report.
5. The entries go into the data file. The page, its filter and the feed `changes.xml` are made from it at the build.

If Codex does not answer, the command keeps the releases it has finished and ends with an error. The next run goes on from there.

## Connect a product

```js
changes: {
  data: "changes.json",        // next to the config, kept in Git
  after: "2.10.0",             // the last release described by hand, its tag must exist
  readers: "librarians and administrators",
  sections: { Документы: "Documents", Вики: "Wiki" },
  ignore: "^chore: release",   // optional, subjects of merges that are never described
},
```

A product of several programs lists them instead of `after`. Each has its own tags and may be in a repository next to this one:

```js
  components: [
    { name: "Engine", tag: "engine-v", after: "5.4.0", paths: ["!docs-site", "!monitor"] },
    { name: "Monitor", tag: "monitor-v", after: "2.20.0", paths: ["monitor"] },
    { name: "Processes", tag: "processes-v", after: "5.4.0", repo: "../../../processes" },
  ],
```

`paths` start at the top of the repository, `!` leaves a folder out. `repo` is relative to the config. `--next` is only for a product of one program.

Put `{% changes /%}` on a line of its own in the page of every language. Older versions written by hand may follow it.

In CI, check out the release branch with all tags and run:

```bash
docs-platform changes docs.config.mjs --next "$VERSION" --reuse earlier.json
```

`--reuse` names an earlier data file. A release with the same commits is taken from it without the model. `--head` describes
up to a given commit instead of `HEAD`.

The runner needs Codex CLI with a signed-in account. `CODEX_BIN` names the program if it is neither on `PATH` nor inside ChatGPT for macOS.

To correct a published entry, edit the data file. Described releases are not written again.
