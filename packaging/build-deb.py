#!/usr/bin/env python3
"""Build an architecture-independent Debian package for OQ."""

from __future__ import annotations

import io
import re
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"


def read_version() -> str:
    cargo = (ROOT / "Cargo.toml").read_text()
    match = re.search(r'^version = "([^"]+)"$', cargo, re.MULTILINE)
    if not match:
        raise SystemExit("Could not read the app version from Cargo.toml.")
    return match.group(1)


def add_tar_file(archive: tarfile.TarFile, source: Path, arcname: str) -> None:
    archive.add(source, arcname=arcname, recursive=True)


def make_tar_gz(entries: list[tuple[Path, str]]) -> bytes:
    output = io.BytesIO()
    with tarfile.open(fileobj=output, mode="w:gz", format=tarfile.GNU_FORMAT) as archive:
        for source, arcname in entries:
            add_tar_file(archive, source, arcname)
    return output.getvalue()


def ar_member(name: str, data: bytes, mode: int = 0o100644) -> bytes:
    header = (
        f"{name:<16}"
        f"{0:<12}"
        f"{0:<6}"
        f"{0:<6}"
        f"{format(mode, 'o'):<8}"
        f"{len(data):<10}"
        "`\n"
    ).encode("ascii")
    if len(header) != 60:
        raise ValueError(f"Invalid ar header for {name}")
    return header + data + (b"\n" if len(data) % 2 else b"")


def main() -> None:
    version = read_version()
    DIST.mkdir(exist_ok=True)
    data_entries = [(ROOT / name, f"./opt/open-quantum/{name}") for name in (
        "index.html", "app.js", "motor.js", "aiff.js", "QuantumRust.js", "LICENSE"
    )]
    data_entries.extend([
        (ROOT / "assets", "./opt/open-quantum/assets"),
        (ROOT / "packaging/debian/open-quantum", "./usr/bin/open-quantum"),
        (ROOT / "packaging/debian/open-quantum.desktop", "./usr/share/applications/open-quantum.desktop"),
        (ROOT / "assets/open-quantum-logo.svg", "./usr/share/icons/hicolor/scalable/apps/open-quantum.svg"),
    ])

    control = (
        "Package: open-quantum\n"
        f"Version: {version}\n"
        "Section: graphics\n"
        "Priority: optional\n"
        "Architecture: all\n"
        "Maintainer: Open Quantum contributors\n"
        "Depends: xdg-utils\n"
        "Recommends: chromium | firefox-esr\n"
        "Description: OQ music-reactive particle visualizer\n"
        " OQ is an offline visualizer using Canvas, Web Audio, and a bundled\n"
        " Rust and WebAssembly engine. It opens in the default web browser.\n"
    )
    control_file = DIST / ".open-quantum-control"
    control_file.write_text(control)
    control_data = make_tar_gz([(control_file, "./control")])
    control_file.unlink()

    package = (
        b"!<arch>\n"
        + ar_member("debian-binary", b"2.0\n")
        + ar_member("control.tar.gz", control_data)
        + ar_member("data.tar.gz", make_tar_gz(data_entries))
    )
    output = DIST / f"open-quantum_{version}_all.deb"
    output.write_bytes(package)
    print(f"Created {output}")


if __name__ == "__main__":
    main()
