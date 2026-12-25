#!/bin/sh
# Builds Rockbox 4.0 with a startup picture that fills the screen, for the iPod Classic and the 5th gen iPod.
# usage: build.sh <Rockbox source at tag v4.0-final> <empty work folder>
# needs arm-elf-eabi-gcc 4.9.4 (see README.md) on the PATH, git, make, perl, zip, python3
set -e
[ "$(arm-elf-eabi-gcc -dumpversion)" = 4.9.4 ] || { echo "arm-elf-eabi-gcc has to be 4.9.4"; exit 1; }
here=$(cd "$(dirname "$0")" && pwd); src=$(cd "$1" && pwd); mkdir -p "$2"; work=$(cd "$2" && pwd)
git -C "$src" worktree add --detach "$work/src" v4.0-final 2>/dev/null || git clone -q "$src" "$work/src"
cd "$work/src"; git apply --binary "$here/full-screen-startup.patch"
export VERSION=4.0-Desktop95
for t in ipod6g:ip6g ipodvideo:ipvd; do
  mkdir "$work/${t%:*}"; cd "$work/${t%:*}"
  "$work/src/tools/configure" --target="${t%:*}" --type=n > configure.log
  make -j"$(nproc)" bin > make.log 2>&1
  cp rockbox.ipod "$here/../core/startup/${t#*:}.ipod"
done
python3 "$here/offsets.py" "$work" "$here/../core/startup"
