---
Agents: treat this file as READ ONLY - DO NOT EDIT
---

# Fontawesom kit tools

Font Awesome kit loader with local kit accurate fallback.

TLDR - [Implementation details](#implementation-details)

## What is this for?

Fontawesome provides a cdn loader for your font kits.
Which you typically place in a script tag in te head.

We have a requirement that we have a local fallback if that happens to fail to load.

This has led to multiple solutions some of which are working fine some of which don't.

**What's new?**

This new set of tools will provide a single place to call the kit and setup a fallback which points to the same kit files sourced from the kits own custom npm package.

## What work is required to implement on a site

### Setup a gitbridge to this repo

Ideally this would be at a top level that multiple sites can use.

At site you would use the `faKit.client.js` in head or file loaded in head.

```html
<head>
  <script type="module">
    import { faKit } from "/gitbridge-path/dist/faKit.client.js";
    faKit("kitid");
  </script>
</head>
```

That will add a script tag per the normal fontawesome directions.

Then it will use the browsers fonts api to detect if the font has loaded or not. When fonts are ready and if the fontawesom font doesnt work it will then
add a link to the fallback css.

The fallback will be the same kit icons.

### Kit setup

For the fallback to work the kit needs to have the package feature enabled in its settings.

### Repo kit updates

When a kit is create or updated we need to run a github action in the repo.

This will install the kit and move the required files to dist.

It will then commit and send a pull rewuest to the gitbridge via webhook.

## Implementation details

### Preparation

For each site of the shared / inherited system:
Set any variables that may result in the old font familly still being referenced.
Example - for ntgcentral and intranets edit the variables.scss
```
$AU-font-icons: var(--fa-family-default, "Font Awesome 5 Pro");
```
The process may differ in other scopes. 

Also styles like these help prevent flash of unstyled
Note: this already exists for NTG design system on dev as fa-fouc-prevention.css
```
[class*="fa-"],
a.dropdown,
.ntgc-btn--tertiary {
    &::before {
        min-width: var(--fa-width, 1.25em);
        visibility: visible;
    }
    html:not(.fa-loaded):not(.fa-loading) &::before {
        animation: faVisibilityFallback 1s;
    }
    html.fa-loading &::before {
        visibility: hidden;
    }
    html.fa-loaded &::before {
        visibility: visible;
    }
}

@keyframes faVisibilityFallback {
    0%, 99% {
        visibility: hidden;
    }
}

.sr-only {
    border: 0;
    clip: rect(0,0,0,0);
    height: 1px;
    margin: -1px;
    overflow: hidden;
    padding: 0;
    position: absolute;
    width: 1px;
  }
```

0. Obviously setup the kit and enable package feature then run the action on this repo
1. Setup gitbridge to this repo (most cases will already exist at top shared level)
2. Safeedit the head and footerjs nesters
3. Remove old setup for fontawesom in those nesters
4. Add the following to the head (yes its js in head, this is the best place for it in this use case)
   ```
   <script type="module">
     import { faKit } from "/gitbridge-path/dist/faKit.client.js";
     faKit("kitid");
   </script>
   ```
5. Confirm it loads the icons and (most) icons work
6. Block the fontawesom cdn and test that the icons fallback works
   - In inspector go to Network
   - Find where to block and block `https://ka-p.fontawesome.com`
   - refesh
   - check icons work
   - network items to confirm it was our fallback css
7. Update any possible custom classes that we bypassing normal usage
   these will be any broken looking item when other icons seem fine.
   7.1.
    Thhis should have been covered in prep work.
    Change the sass variable to use the css var
    `$AU-font-icons: var(--fa-family-default, "Font Awesome 5 Pro");`
   7.2.
    If 7.1 didnt fix all...
    This may take a while but will reduce overtime as we cover usecases.
    Example:
    ```
    .profile-firstname::before {
      font-family: "Font Awesome 5 Pro";
      content: "";
      position: absolute;
      right: 6px;
      top: 2px;
      font-size: 0.75rem;
      font-weight: 600;
    }
    ```
    The content value should be fine, we just need to update the static fontname with `var(--fa-family-default)`
    > Note: sometimes a better fix would be to stop using this technique where used and replace with normal fontawesome usage of an <i> with class.

[Detailed Documentation](./docs/README.md)