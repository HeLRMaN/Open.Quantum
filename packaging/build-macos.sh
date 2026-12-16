#!/bin/bash
set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
    echo "Build the macOS installer on macOS." >&2
    exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(sed -n 's/^version = "\([^"]*\)"/\1/p' "$ROOT/Cargo.toml" | head -n 1)"
DIST="$ROOT/dist"
STAGING="$(mktemp -d)"
APP="$STAGING/Open Quantum.app"
APP_CONTENTS="$APP/Contents"
APP_RESOURCES="$APP/Contents/Resources/OpenQuantum"
PAYLOAD="$STAGING/payload"
trap 'rm -rf "$STAGING"' EXIT

if [[ -z "$VERSION" ]]; then
    echo "Could not read the app version from Cargo.toml." >&2
    exit 1
fi

mkdir -p "$DIST" "$APP_CONTENTS/MacOS" "$APP_RESOURCES/assets" "$PAYLOAD/Applications"
sed "s/@VERSION@/$VERSION/g" "$ROOT/packaging/macos/Info.plist.in" > "$APP_CONTENTS/Info.plist"
printf 'APPL????' > "$APP_CONTENTS/PkgInfo"
swiftc -O -target arm64-apple-macos12.0 -framework AppKit -o "$STAGING/OQ-arm64" "$ROOT/packaging/macos/main.swift"
swiftc -O -target x86_64-apple-macos12.0 -framework AppKit -o "$STAGING/OQ-x86_64" "$ROOT/packaging/macos/main.swift"
lipo -create "$STAGING/OQ-arm64" "$STAGING/OQ-x86_64" -output "$APP_CONTENTS/MacOS/OQ"

for file in index.html app.js motor.js aiff.js QuantumRust.js LICENSE; do
    ditto --norsrc "$ROOT/$file" "$APP_RESOURCES/$file"
done
for file in 01.png 02.png formas.js open-quantum-logo.svg; do
    ditto --norsrc "$ROOT/assets/$file" "$APP_RESOURCES/assets/$file"
done

/usr/libexec/PlistBuddy -c 'Set :CFBundleDisplayName OQ - OpenQuantum' "$APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleIdentifier org.openquantum.app' "$APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $VERSION" "$APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $VERSION" "$APP/Contents/Info.plist"

ditto --norsrc "$APP" "$PAYLOAD/Applications/Open Quantum.app"
pkgbuild --root "$PAYLOAD" --identifier org.openquantum.desktop --version "$VERSION" --install-location / "$DIST/OpenQuantum_${VERSION}_macOS.pkg"
echo "Created $DIST/OpenQuantum_${VERSION}_macOS.pkg"
