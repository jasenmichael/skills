# Stacks

How to create each package inside `src/<name>/` so it fits the workspace: generator, build output in `build/<name>/`, and the scripts the mise tasks call. Check the generator's current docs before running it (`source-driven-development`); flags change.

The mise tasks run from the package folder. Node tasks call `pnpm run --if-present <lint|test|build>`, so the package's `package.json` needs those scripts.

## nuxt

```sh
pnpm dlx nuxi@latest init src/<name> --packageManager pnpm --gitInit false
```

- Build output: in `nuxt.config.ts` set `nitro: { output: { dir: '../../build/<name>' } }`.
- Scripts: add `"lint"` (eslint via `@nuxt/eslint`) and `"test"` (vitest).
- UI components: shadcn-vue (`pnpm dlx shadcn-vue@latest init`), which creates `components.json` and activates the `vue` profile.

## vue-vite

```sh
pnpm create vue@latest src/<name>
```

- Build output: `build: { outDir: '../../build/<name>', emptyOutDir: true }` in `vite.config.ts`.
- UI components: shadcn-vue, as above.

## react-vite

```sh
pnpm create vite@latest src/<name> --template react-ts
```

- Build output: `build: { outDir: '../../build/<name>', emptyOutDir: true }`.
- UI components: shadcn/ui (`pnpm dlx shadcn@latest init`), which creates `components.json` and activates the `react` profile.

## next

```sh
pnpm create next-app@latest src/<name> --ts --eslint --app --use-pnpm --skip-install
```

- Build output: `distDir: '../../build/<name>'` in `next.config.*`.
- UI components: shadcn/ui, as above.

## ts-library

```sh
mkdir -p src/<name> && cd src/<name> && pnpm init
```

- Add TypeScript, a bundler (`tsdown` or `tsup`) with `--out-dir ../../build/<name>`, and vitest.
- Publishing: set `"files"` and `"exports"` to the built output, and define `[tasks.publish]` in `mise.toml` (workspace-release).

## node

A node service or CLI. Same as ts-library, plus a `"dev"` script.

## rust

```sh
cargo new src/<name>            # add --lib for a library
```

- Build output: the mise tasks set `CARGO_TARGET_DIR` to `build/<name>`.
- Version: `VERSION` is written into `[package] version` in `Cargo.toml`.
- A `rust-toolchain.toml` may live in `src/<name>/`.

## python

```sh
uv init src/<name>              # add --lib for a library
```

- Build output: the mise build task runs `uv build --out-dir` into `build/<name>`.
- Version: `VERSION` is written into `[project] version` in `pyproject.toml`.
- Add `ruff` and `pytest` as dev dependencies (`uv add --dev ruff pytest`).

## go

```sh
mkdir -p src/<name> && cd src/<name> && go mod init github.com/<owner>/<repo>/src/<name>
```

- Build output: the mise build task writes binaries to `build/<name>/`.
- Version: Go has no manifest version; inject it at build time (`-ldflags "-X main.version=$(cat ../../VERSION)"`).

## other

Create `src/<name>/` by hand and add `lint:<name>`, `test:<name>` and `build:<name>` tasks to `mise.toml`.
