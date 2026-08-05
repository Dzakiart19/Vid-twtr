---
name: Firebase Hosting header rule precedence
description: When multiple firebase.json header globs match the same file, the LAST matching rule in the array wins per header key — not the most specific one.
---

Firebase Hosting's `hosting.headers` array is evaluated in order; if two glob
patterns both match a file and both set the same header key (e.g.
`Cache-Control`), the value from the **later** entry in the array overrides
the earlier one. Specificity of the glob does not matter — only array order.

**Why:** A specific rule like `{"source": "/config.js", "headers": [{"key":
"Cache-Control", "value": "no-store"}]}` placed *before* a broader rule like
`{"source": "**/*.@(js|css)", "headers": [{"key": "Cache-Control", "value":
"public, max-age=3600"}]}` gets silently overridden, because `config.js`
also matches the broader `**/*.js` pattern which comes later. This caused a
runtime-config file (holding an env-specific backend URL, meant to never be
cached) to be cached for an hour, serving stale/wrong values to clients after
redeploys. This mirrors a confirmed firebase-tools behavior (GitHub issue
tracker has multiple reports of "specific no-cache rule overridden by later
`**/*.js` rule").

**How to apply:** When a firebase.json needs a specific-file override (e.g.
`no-store` for a runtime config file) alongside a generic glob for the same
extension, always place the specific override **last** in the `headers`
array so it wins. Don't rely on glob specificity — verify the actual served
header with `curl -sI` against the live URL after every deploy that touches
`firebase.json`.
