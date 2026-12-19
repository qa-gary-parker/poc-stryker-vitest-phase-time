Build a small TypeScript utility library in this folder.

- Write the source in `src/`, with every function exported from `src/index.ts`. No runtime dependencies.
- Write the tests in `tests/`, in files named `*.test.ts`, with Vitest. Write the suite you would ship with this library.
- Do not change `package.json` or `vitest.config.ts`.
- Run the suite with `npm test`. Every test must pass.

The library:

- `chunk<T>(items: T[], size: number): T[][]` splits an array into chunks of `size`. The last chunk can be shorter. It throws a `RangeError` when `size` is not a positive integer.
- `range(start: number, end: number, step = 1): number[]` returns the numbers from `start` (included) to `end` (excluded). A negative `step` counts down. It throws a `RangeError` when `step` is 0.
- `binarySearch(sorted: number[], target: number): number` returns the index of `target` in an ascending array, or -1.
- `gcd(a: number, b: number): number` returns the greatest common divisor of two integers. The result is never negative. It throws a `TypeError` when an argument is not an integer.
- `mergeIntervals(intervals: [number, number][]): [number, number][]` merges intervals that overlap or touch, and returns them sorted by start. It does not change its input.
- `dedupeBy<T>(items: T[], key: (item: T) => unknown): T[]` keeps the first item for each key, in the original order.
- `wrapText(text: string, width: number): string[]` wraps text into lines of at most `width` characters. It breaks at spaces, and splits a word that is longer than `width`. It throws a `RangeError` when `width` is less than 1.
- `slugify(text: string): string` returns a lower-case URL slug: letters and digits, with one hyphen between words, and no hyphen at either end. It removes accents.
- `formatBytes(bytes: number, decimals = 1): string` formats a byte count with base 1024 and the units B, KB, MB, GB and TB, for example `1.5 KB`. It throws a `RangeError` on a negative or non-finite count.
- `parseDuration(text: string): number` parses durations such as `500ms`, `45s`, `1h30m` and `2d 4h` into milliseconds. The units are `ms`, `s`, `m`, `h` and `d`. It throws a `SyntaxError` on any other input.
- `retryDelays(attempts: number, baseMs: number, capMs: number): number[]` returns one delay for each attempt: `baseMs` doubled each time, and never more than `capMs`.
- `paginate(total: number, pageSize: number, page: number)` returns `{ page, pages, from, to, hasPrev, hasNext }`. `page` is clamped to the valid range. `from` and `to` are the 1-based positions of the first and last item on the page, and both are 0 when `total` is 0.
- `class LruCache<K, V>` with `constructor(capacity: number)`, `get(key)`, `set(key, value)`, `has(key)`, `delete(key)` and a `size` getter. `get` and `set` mark a key as most recently used. `set` on a full cache removes the least recently used key. `has` does not change the order.
