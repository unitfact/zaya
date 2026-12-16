#!/usr/bin/env bash
# Bumps the app version in tauri.conf.json / Cargo.toml / Cargo.lock, commits,
# tags vX.Y.Z and pushes. The GitHub Actions workflow builds and publishes only on tags.
#
# Usage: scripts/release.sh 0.3.0
set -euo pipefail
cd "$(dirname "$0")/.."

version="${1:-}"
version="${version#v}"
if [ -z "$version" ]; then
  echo "Usage: $0 X.Y.Z" >&2
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree is not clean; commit or stash changes first." >&2
  exit 1
fi

python3 - "$version" <<'PY'
import json
import pathlib
import re
import sys

version = sys.argv[1]
if not re.fullmatch(r"\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]+)?", version):
    sys.exit(f"Invalid version: {version}")

conf_path = pathlib.Path("src-tauri/tauri.conf.json")
conf = json.loads(conf_path.read_text())
conf["version"] = version
conf_path.write_text(json.dumps(conf, ensure_ascii=False, indent=2) + "\n")

cargo_path = pathlib.Path("src-tauri/Cargo.toml")
cargo = cargo_path.read_text()
cargo, count = re.subn(r'(?m)^version\s*=\s*"[^"]*"', f'version = "{version}"', cargo, count=1)
if count != 1:
    sys.exit("Could not update version in src-tauri/Cargo.toml")
cargo_path.write_text(cargo)

lock_path = pathlib.Path("src-tauri/Cargo.lock")
lock = lock_path.read_text()
lock, count = re.subn(
    r'(name = "zaya-speech"\nversion = ")[^"]*(")',
    rf"\g<1>{version}\g<2>",
    lock,
    count=1,
)
if count != 1:
    sys.exit("Could not update version in src-tauri/Cargo.lock")
lock_path.write_text(lock)
print(f"Updated version to {version}")
PY

if ! git diff --quiet -- src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock; then
  git add src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock
  git commit -m "Release v$version"
else
  echo "Version is already $version; tagging current HEAD"
fi

git tag -a "v$version" -m "Zaya Speech v$version"
git push origin HEAD
git push origin "v$version"
echo "Pushed v$version — GitHub Actions will build and deploy the site."
