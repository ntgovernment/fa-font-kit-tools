# Using the loader

[Docs index](README.md) · [Overview](overview.md) · [Output layout](output-layout.md)

`faKit` is exported from [`src/faKit.client.ts`](../src/faKit.client.ts) and compiled to [`dist/lib/faKit.client.js`](../dist/lib/faKit.client.js). The file is an ES module. Import it; a classic script tag does not create a global `faKit`.

```html
<script type="module">
  import { faKit } from "/assets/fa-font-kit/dist/lib/faKit.client.js";

  faKit("00b1b3bcf8");
</script>
```

By default, the loader resolves the published `dist/` URL from `import.meta.url`, assuming the module is in `dist/lib/`. If a bundler moves or combines the module, set `fallbackBase` explicitly to the published `dist/` URL.

```js
faKit("00b1b3bcf8", {
  fallbackBase: "/assets/fa-font-kit/dist",
  fallbackFile: "all.css",
  debugLevel: 2,
});
```

## Arguments

```ts
faKit(kitID: string, opts?: {
  fallbackBase?: string;
  fallbackFile?: "all.min.css" | "all.css" | "fontawesome.min.css" | "fontawesome.css";
  debugLevel?: 0 | 1 | 2;
}): void
```

| Argument | Role |
| --- | --- |
| `kitID` | Font Awesome kit token, for example `41b791824a` |
| `opts.fallbackBase` | URL prefix for `kit-versions.json` and `kit-{token}/`. Defaults to the parent of the module's directory. Omit a trailing slash when overriding it |
| `opts.fallbackFile` | Stylesheet file inside `kit-{token}/`. Defaults to `all.min.css`; the build copies the listed files when the kit package contains them |
| `opts.debugLevel` | `0` (default) disables logs; `1` logs successful loads; `2` also logs fallback checks and errors |

At debug level `1` or `2`:

- `Fontawesome cdn loaded` when `document.fonts.load` returns at least one face
- `Fontawesome fallback loaded` from the stylesheet `onload` handler

At debug level `2` only:

- `call fontawesome fallback` when the fallback check starts, not when the stylesheet is loaded
- `Fontawesome fallback kit version not found` when `kit-versions.json` cannot be read or does not list the token
- The font error and `Load Fontawesome fallback` when the font load rejects or returns no faces

## What the call does

1. Appends this script to `document.head`:

   `https://kit.fontawesome.com/{kitID}.js` with `crossorigin="anonymous"`.

2. Starts the font check once the HTML has been parsed. While `document.readyState` is `"loading"`, that work waits for `DOMContentLoaded`. When `readyState` is already `"interactive"` or `"complete"`, including a module script and any call made after `DOMContentLoaded`, it starts immediately.

3. Waits for `document.fonts.ready`. That promise stays pending while the document is still loading, stylesheets are pending, or layout might still request a font. Chrome does not fulfill it until the window `load` event has finished.

4. Fetches `{fallbackBase}/kit-versions.json`. The body is a map of major version to kit tokens:

   ```json
   {
     "6": ["41b791824a"],
     "7": ["00b1b3bcf8"]
   }
   ```

5. Uses the first major key whose array includes `kitID`. Fetches that fail, non-OK responses, and a token that is not listed all stop the fallback. The CDN script tag from step 1 stays in the page.

6. Calls `document.fonts.load` with `1px "Font Awesome {major} Pro"`. The family name always uses the Pro suffix. A non-empty result is treated as a successful CDN load. A rejected promise or empty result adds:

   ```html
   <link rel="stylesheet" href="{fallbackBase}/kit-{kitID}/{fallbackFile}">
   ```

The loader does not listen for the kit script's own `load` or `error` events. `fonts.load` is what decides between the CDN face and the local stylesheet.

A kit version of `latest` is stored as major `5`, so the probe string is `Font Awesome 5 Pro`. See [version keys](output-layout.md#version-keys).

## Fallback files the stylesheet needs

The `all*` and `fontawesome*` files in `dist/kit-{token}/` reference webfonts at `../fa-versions/{version}/webfonts/`. Publish the whole `dist/` tree, not only the `kit-{token}` folder. The URL shape is described in [Output layout](output-layout.md).

## Next

- [Building kits](building-kits.md)
- [GitHub Action](github-action.md)
