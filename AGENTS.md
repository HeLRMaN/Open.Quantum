# Repository Guidelines

## Project Structure

This repository contains the OQ local visualizer, branded with the Open Quantum wordmark. `src/lib.rs` is the Rust/WebAssembly projection and audio-energy engine. `app.js` manages browser controls, Canvas drawing, and Web Audio. `motor.js` prepares image shapes and transfers particle data to WebAssembly. `aiff.js` decodes local AIFF audio. `index.html` defines the UI; `assets/` contains the starter shapes and images. `QuantumRust.js` is the generated WebAssembly bundle. The separate JavaScript Quantum edition is not part of this repository.

## Build and Run

Open `index.html` in Chrome or Chromium to run the prebuilt application locally without a server or Internet connection. To rebuild the engine, install Rust/Cargo, rustup with `rust-src` or the `wasm32-unknown-unknown` target, and Python 3, then run:

```sh
./compilar.sh
cargo test --offline
```

The build script compiles Rust offline and embeds the WebAssembly output in `QuantumRust.js`. Commit the regenerated bundle with any Rust engine changes.

Build release installers with `./packaging/build-macos.sh` on macOS and `python3 packaging/build-deb.py` for Debian. Keep generated packages in ignored `dist/` and attach them to releases rather than committing them.

## Style and Changes

Use four spaces for Rust and JavaScript indentation. Keep source comments and repository documentation in English. Prefer descriptive `snake_case` names in Rust and `camelCase` names in JavaScript. Avoid adding network dependencies; the app is designed to work from a local file. Preserve the GPL-3.0-only notice, copyright text, and license link in the app footer.

## Tests and Review

Run `cargo test --offline` after changing `src/lib.rs`, then open `index.html` in Chromium to check visible changes, image A/B loading, particle count, local audio, and the Instagram and license links. There is no coverage threshold. Report the browser and reproduction steps for defects.

## Commits and Contributions

Use short imperative commit subjects such as `Add particle count control`. In pull requests, summarize behavior changes, list build or test commands and results, link related issues, and include a screenshot for visible UI changes. Do not include the separate private JavaScript project.
