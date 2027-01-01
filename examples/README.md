# Examples

Both use the built package, as your project would. In a copy of this repository, build it first:

```bash
npm install --legacy-peer-deps
npm run build
```

## A script

[`all-calendars.mjs`](all-calendars.mjs) writes a date in every calendar:

```bash
node examples/all-calendars.mjs 2027-01-01
```

## A page

[`playground`](playground) converts a date between all calendars, and shows the code for it:

```bash
npm run build:playground
```

Then open `examples/playground/index.html` in a browser. It needs no server.

For React, Vue, Svelte and Next.js, see the [recipes](../docs/recipes.md).
