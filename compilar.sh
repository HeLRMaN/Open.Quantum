#!/bin/bash
set -eu
cd "$(dirname "$0")"
target=wasm32-unknown-unknown
if rustup target list --installed | grep -qx "$target"; then
    cargo build --offline --release --target "$target"
else
    vendor="$(rustc --print sysroot)/lib/rustlib/src/rust/library/vendor"
    RUSTC_BOOTSTRAP=1 cargo build --offline -Zbuild-std=core --target "$target" --release \
        --config 'source.crates-io.replace-with="local"' --config "source.local.directory=\"$vendor\""
fi
python3 - <<'PY'
import base64
from pathlib import Path
wasm = Path('target/wasm32-unknown-unknown/release/quantum_rust.wasm').read_bytes()
Path('QuantumRust.js').write_text("// SPDX-License-Identifier: GPL-3.0-only\n// Copyright (C) 2026 HEL\'RMAN\nconst binarioMotor = '" + base64.b64encode(wasm).decode() + "';\n")
PY
