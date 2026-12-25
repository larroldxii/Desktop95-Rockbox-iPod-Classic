#!/bin/sh
# Builds the Windows app from Linux: rustup target add x86_64-pc-windows-gnu; Ubuntu packages gcc-mingw-w64-x86-64, zip and nsis.
# usage: build.sh <out.zip> <setup.exe>   (full paths; the zip runs without setup)
set -e
cd "$(dirname "$0")"; cargo build --release --locked --target x86_64-pc-windows-gnu
B=$(mktemp -d); mkdir $B/Desktop95; cp target/x86_64-pc-windows-gnu/release/desktop95.exe $B/Desktop95/Desktop95.exe; cp webview2/WebView2Loader.dll $B/Desktop95/
rm -f "$1"; (cd $B; zip -qr9X "$1" Desktop95)
makensis -V2 -DAPP="$B/Desktop95/Desktop95.exe" -DOUT="$2" -DVERSION="$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1)" setup.nsi
