# Rockbox 4.0 with a full-screen startup picture

`../core/startup/ip6g.ipod` (iPod Classic) and `ipvd.ipod` (5th gen iPod) are builds of Rockbox 4.0, changed in December 2026 for Desktop95:

- `apps/main.c`: a logo as tall as the screen fills it, without the version text.
- `apps/bitmaps/native`: a 320x240 picture in place of the 320x98 logo.
- The version is called `4.0-Desktop95`.

Nothing else is changed. `full-screen-startup.patch` holds the whole change. The app only swaps the picture and the checksum.

Rockbox is Copyright the Rockbox contributors and is free software under the GNU General Public License, version 2 or later (`COPYING`). It comes with no warranty. These builds are not made or supported by the Rockbox project.

Source: https://github.com/Rockbox/rockbox, tag `v4.0-final`, plus the patch here.

## Build

`sh build.sh <Rockbox source at that tag> <empty work folder>` writes both program files and `offsets.json`, which says where the picture is.

The compiler is Rockbox's own choice for 4.0, arm-elf-eabi-gcc 4.9.4 with its patch from `tools/toolchain-patches`. `tools/rockboxdev.sh` makes it. For these builds, binutils was Ubuntu's 2.42 instead of 2.26.1.

## Going back

In the app: Wallpaper, Startup screen, **Use Rockbox logo**. By hand, with the iPod connected: in the hidden folder `.rockbox`, delete `rockbox.ipod`, then rename `Desktop95-startup-original.ipod` to `rockbox.ipod`.

If the iPod doesn't start: hold Menu and Select until it restarts, then hold Select and Play for disk mode, connect it, and do the same.
