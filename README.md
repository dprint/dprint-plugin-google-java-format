# dprint-plugin-google-java-format

[![npm version](https://img.shields.io/npm/v/@dprint/google-java-format.svg)](https://www.npmjs.com/package/@dprint/google-java-format)
[![CI](https://github.com/dprint/dprint-plugin-google-java-format/workflows/CI/badge.svg)](https://github.com/dprint/dprint-plugin-google-java-format/actions?query=workflow%3ACI)

Adapter for [google-java-format](https://github.com/google/google-java-format)
for use as a formatting process plugin in
[dprint](https://github.com/dprint/dprint). It formats Java (`.java`) files and
matches the google-java-format CLI's output.

Originally created by [Sargun Vohra](https://github.com/sargunv).

## Install

[Install](https://dprint.dev/install/) and [setup](https://dprint.dev/setup/)
dprint.

Then in your project's directory with a dprint.json file, run:

```shellsession
dprint add google-java-format
```

Note: This is a process plugin that runs a standalone native executable (not
sandboxed like Wasm plugins). You do not need Java or google-java-format
installed on your machine.

## Configuration

Options go under the `googleJavaFormat` key:

```jsonc
{ "googleJavaFormat": { "style": "aosp" } }
```

| Option                | Values                         | Default                           |
| --------------------- | ------------------------------ | --------------------------------- |
| `style`               | `google`, `aosp`               | `google`                          |
| `lineWidth`           | integer                        | global `lineWidth`, else 100      |
| `useTabs`             | boolean                        | global `useTabs`, else `false`    |
| `formatJavadoc`       | boolean                        | `true`                            |
| `reorderModifiers`    | boolean                        | `true`                            |
| `sortImports`         | boolean                        | `true`                            |
| `removeUnusedImports` | boolean                        | `true`                            |
| `reflowLongStrings`   | boolean                        | `true`                            |
| `newLineKind`         | `auto`, `lf`, `crlf`, `system` | global `newLineKind`, else `auto` |

`style` matches the CLI's `--style`, `lineWidth` its `--max-line-length`, and
the other boolean options its `--skip-*` flags. `useTabs` has no CLI equivalent:
it indents with one tab per level, counted as 2 columns in the google style and
4 in aosp.

Like other dprint plugins, `lineWidth`, `useTabs`, and `newLineKind` default to
dprint's global options. If your global `lineWidth` isn't 100, set
`"googleJavaFormat": { "lineWidth": 100 }` to keep google-java-format's default.
The global `indentWidth` doesn't apply: each style sets its own indents.

Range formatting is not supported.

For an overview of the config, see
https://dprint.dev/plugins/google-java-format/config/

## Platforms

Linux (x86_64, aarch64), macOS (aarch64), and Windows (x86_64).

## Performance

Formatting [commons-lang](https://github.com/apache/commons-lang) (630 files)
and [java-system-bindings](https://github.com/sargunv/java-system-bindings) (552
files) with `dprint fmt` on a 32-core Linux machine:

| Setup                                                   | commons-lang | java-system-bindings |
| ------------------------------------------------------- | ------------ | -------------------- |
| dprint-plugin-exec + google-java-format's native binary | 3.8 s        | 1.2 s                |
| dprint-plugin-google-java-format                        | 2.3 s        | 0.43 s               |

## Versioning

This repo automatically upgrades to the latest version of google-java-format
once a day. You can check which version of google-java-format is being used by
looking at `com.google.googlejavaformat:google-java-format` in the
`build.gradle.kts` file in this repo:

https://github.com/dprint/dprint-plugin-google-java-format/blob/main/build.gradle.kts

The version of this plugin does not reflect the version of google-java-format.
Upgrading the plugin may change formatting the same way upgrading
google-java-format would.

## License

MIT OR Apache-2.0. The plugin bundles google-java-format, which is Apache-2.0
(see `GOOGLE_JAVA_FORMAT_LICENSE`).
