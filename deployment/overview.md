Wrapper plugin that formats Java code via a native build of
[google-java-format](https://github.com/google/google-java-format).

Formats `.java` files on Linux (`x86_64`, `aarch64`), macOS (`aarch64`), and
Windows (`x86_64`).

> **Warning:** This is a process plugin. Using this will cause the CLI to
> download, run, and communicate with a separate process that is not sandboxed
> (unlike Wasm plugins).

## Install and setup

In your project's directory with a dprint.json file, run:

```shellsession
dprint add google-java-format
```

This will update your config file to have an entry for the plugin. Then
optionally specify a `"googleJavaFormat"` property to add configuration:

```jsonc
{
  "googleJavaFormat": {
    // google-java-format's config goes here
  },
  "plugins": [
    // run `dprint add google-java-format` to add the latest plugin reference here
  ]
}
```
