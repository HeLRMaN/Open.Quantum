# OQ

OQ is a local music-reactive particle visualizer built with Rust, WebAssembly, Canvas, and Web Audio. Its logo combines the OQ monogram with the Open Quantum wordmark. It keeps the original Forma and Música local sections, the fixed `Open Quantum · by HEL'RMAN` signature, and the original typography. The menu footer links to [FKN-RMAN on Instagram](https://www.instagram.com/fkn.rman), labeled `fkn.rman`, with an inline icon. The control panel remains visible. It has a particle-count slider and no color controls or fullscreen button.

The GitHub repository is named `Open.Quantum`; the application name is `OQ`, with `Open Quantum` as its logo wordmark. The local project folder is `Open Quantum`; the separate JavaScript edition remains in its own private folder.

Copyright © 2026 HEL'RMAN. This project is licensed under the GNU General Public License v3.0 only. See [LICENSE](LICENSE). The menu footer displays the copyright holder, license identifier, warranty notice, and a link to the full license text.

## Run

Open `index.html` in a recent Chrome or Chromium browser. No server, Internet connection, or Rust installation is needed for normal use: `QuantumRust.js` contains the prebuilt WebAssembly engine. Use the two image buttons to choose PNG, JPEG, or WebP shapes, adjust the A → B mix and particle count (2,500–50,000), and choose a local audio track. Drag the canvas to rotate it; press Space to trigger a pulse.

## Installers

Release builds include a macOS installer package and an architecture-independent Debian package. On macOS, download and open `OpenQuantum_<version>_macOS.pkg` to install **Open Quantum.app** in Applications. The app opens the included offline project in the default browser. On Debian, install `open-quantum_<version>_all.deb` with `sudo apt install ./open-quantum_<version>_all.deb`, then launch **OQ - OpenQuantum** from the application menu. A desktop browser is required.

Build the installers from the repository root with `./packaging/build-macos.sh` on macOS and `python3 packaging/build-deb.py` on any system with Python 3. The generated release files are written to `dist/`; attach them to a GitHub Release rather than committing generated packages. The macOS package is unsigned and may require approval in macOS Privacy & Security settings before the first launch.

## Rust implementation

`src/lib.rs` is a dependency-free Rust crate compiled to `wasm32-unknown-unknown`. Rust performs per-particle 3D projection and frequency-band energy calculations. `motor.js` prepares image shapes and transfers particle data to WebAssembly memory; `app.js` owns Canvas drawing, controls, and Web Audio playback. The Rust engine supports up to 50,000 particles.

## Build

Requirements: Rust/Cargo, rustup with `rust-src` (or the `wasm32-unknown-unknown` target), and Python 3. From this directory run:

```sh
./compilar.sh
cargo test --offline
```

The script builds offline and embeds the resulting module in `QuantumRust.js`, allowing the browser to open the project directly from disk.

## Project separation

The JavaScript edition is maintained separately and is not included in this repository. This repository contains only the Rust/WebAssembly edition and its assets.
