#!/bin/sh
# Builds Rockbox with a startup picture that fills the screen, for the iPod Classic and the 5th gen iPod.
# usage: build.sh release|dev <Rockbox source> <empty work folder>
# release: Rockbox 4.0, with arm-elf-eabi-gcc 4.9.4. dev: the development version, with arm-elf-eabi-gcc 9.5.0.
# Needs that compiler (see README.md) on the PATH, git, make, perl, zip, python3
set -e
case $1 in
  release) from=v4.0-final gcc=4.9.4 patch=full-screen-startup.patch end= version=4.0-Desktop95;;
  dev) from=13a4ff189b521dac30e00b8c6f218b04bcb35278 gcc=9.5.0 patch=full-screen-startup-dev.patch end=-dev version=13a4ff189b-261230-Desktop95;;
  *) sed -n 2,5p "$0"; exit 1;;
esac
[ "$(arm-elf-eabi-gcc -dumpversion)" = $gcc ] || { echo "arm-elf-eabi-gcc has to be $gcc"; exit 1; }
here=$(cd "$(dirname "$0")" && pwd); src=$(cd "$2" && pwd); mkdir -p "$3"; work=$(cd "$3" && pwd); out=$here/../core/startup
git -C "$src" worktree add --detach "$work/src" $from 2>/dev/null || { git clone -q "$src" "$work/src"; git -C "$work/src" checkout -q --detach $from; }
cd "$work/src"; git apply --binary "$here/$patch"
export VERSION=$version
for t in ipod6g:ip6g ipodvideo:ipvd; do
  mkdir "$work/${t%:*}"; cd "$work/${t%:*}"
  "$work/src/tools/configure" --target="${t%:*}" --type=n > configure.log
  make -j"$(nproc)" bin > make.log 2>&1
  cp rockbox.ipod "$out/${t#*:}$end.ipod"
  # one plugin and one codec, to see which numbers they and this program have to agree on
  [ -z "$end" ] || make -j"$(nproc)" "$PWD/apps/plugins/properties.rock" "$PWD/lib/rbcodec/codecs/mpa.codec" > fits.log 2>&1
done
python3 "$here/offsets.py" "$work" "$out" "$end"
