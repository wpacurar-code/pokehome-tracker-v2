# Pokehome Tracker

Track which Pokémon you have registered in Pokémon HOME, box by box.

**[Open the tracker](https://pokehome-tracker-v2.vercel.app/)**

Pokémon and their forms are sorted into 64 boxes across nine regions. Every box is six columns by five rows, the same as in the game.

- Click a Pokémon to register it. Click again to unregister it.
- Use the National tab to see every region, or open one region at a time.
- Search by name to jump straight to a Pokémon.

Progress saves automatically, only in your browser. There is no account. Clearing the site's data erases your progress, and Safari erases it after 7 days away.

## Development

Built with Vue, TypeScript and Vite. Requires Node 24 (24.15 or later), or 26 and later.

```sh
npm install
npm run dev        # start the dev server
npm run check      # types, lint and unit tests
npm run build      # production build in dist/
```

The browser tests need Playwright's browsers once:

```sh
npx playwright install chromium webkit
npm run test:e2e
```

## Adding a Pokémon

1. Add its `id` and `name` to the right box in `src/data/dex.json`. The order in the file is the order in the box, with at most 30 per box.
2. Add its picture as `public/sprites/v1/<id>.webp` at 160 × 160, and as `public/sprites/v1-small/<id>.webp` at 80 × 80, both with a transparent background.
3. Add its `id` in the same place in `tests/fixtures/layout.json`, and update the total in `tests/unit/dex.test.ts`. These tests keep Pokémon from moving by accident.

Browsers keep pictures for a year. To replace one, rename the sprite folders to `v2` and `v2-small` and update their paths in `src/data/dex.ts`, `tests/unit/dex.test.ts` and `README.md`.

## Disclaimer

This is an unofficial fan project, not affiliated with Nintendo, Game Freak or The Pokémon Company. Pokémon and its images belong to their respective owners.

## License

The code is under the [MIT License](LICENSE). It does not cover the Pokémon images or names.
