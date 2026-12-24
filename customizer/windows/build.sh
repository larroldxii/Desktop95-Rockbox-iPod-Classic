#!/bin/sh
# Builds the Windows app from Linux: rustup target add x86_64-pc-windows-gnu; Ubuntu package gcc-mingw-w64-x86-64. usage: build.sh <out.exe>
set -e
cd "$(dirname "$0")"; cargo build --release --locked --target x86_64-pc-windows-gnu
cp target/x86_64-pc-windows-gnu/release/desktop95-customizer.exe "$1"
