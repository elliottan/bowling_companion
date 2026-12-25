#!/bin/sh
# Xcode Cloud runs this after it clones the repository and before it resolves
# Swift packages (it looks for ci_scripts/ beside App.xcodeproj).
#
# The Capacitor plugins are Swift packages that live in node_modules
# (CapApp-SPM/Package.swift), and the web app the shell carries is built, not
# committed (App/public is ignored). So the clone alone cannot build: this
# installs Node, then does what a developer does before opening Xcode,
# `npm ci` and `npm run build:ios` (ADR-155).
set -eu

# Node 22, which the rest of the project builds with (.github/workflows/ci.yml),
# straight from nodejs.org. Homebrew's Node links to a dozen other Homebrew
# packages, so it can break on this machine with no change here. The official
# build stands alone. To move to a newer one, copy its version and both sums
# from https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt.
NODE_VERSION=22.24.0
case "$(uname -m)" in
  arm64)
    arch=arm64
    sum=3c50870c74752340f1413be9b5005f1b1d71dbbe8e1a890a9425568614a75b5b
    ;;
  *)
    arch=x64
    sum=c31d8e8e0312aa534472f9bbc08745cc00df11ec32038a29a52c34a486478741
    ;;
esac
node_dir="$(mktemp -d)"
curl -fsSL --retry 5 --retry-delay 5 -o "$node_dir/node.tar.gz" \
  "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-darwin-$arch.tar.gz"
echo "$sum  $node_dir/node.tar.gz" | shasum -a 256 -c -
tar -xzf "$node_dir/node.tar.gz" -C "$node_dir" --strip-components 1
export PATH="$node_dir/bin:$PATH"
node --version

cd "$CI_PRIMARY_REPOSITORY_PATH"
npm ci
npm run build:ios
