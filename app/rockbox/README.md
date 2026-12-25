# Rockbox 4.0 for Desktop95: full-screen startup, progress bar, startup sound, lock screen, message windows, letter wheel, track info windows, added main menu items

`../core/startup/ip6g.ipod` (iPod Classic) and `ipvd.ipod` (5th gen iPod) are builds of Rockbox 4.0, changed in December 2026 for Desktop95:

- `apps/main.c`: a logo as tall as the screen fills it, without the version text.
- `apps/bitmaps/native`: a 320x240 picture in place of the 320x98 logo.
- `apps/main.c`: a progress bar on that picture, drawn block by block while Rockbox starts. The app writes where it goes after the text `Desktop95 bar 1`. While the disk is scanned, the bar goes on slowly in place of the words Scanning disk.
- `apps/main.c`: a short sound when the startup is done, played like Rockbox's own beeps. The app writes its notes after the text `Desktop95 snd 1`, and without notes there is no sound. It never goes over a quarter of full scale (-12 dB), follows the user's volume, and stops getting louder above -20 dB.
- `apps/gui/statusbar-skinned.c`: when the hold switch moves, the whole screen is drawn again, lists included, so a theme can have a lock screen.
- `apps/gui/skin_engine/skin_tokens.c`: the theme tag `%mr`, the hold switch of a remote control, answers for the main switch on players without a remote. Themes can tell from it that this build is running.
- `apps/gui/popups.c` (new), used by `yesno.c`, `splash.c`, `list.c`, `viewport.c`, `statusbar-skinned.c` and `skin_engine.c`: yes/no questions and short messages appear as small windows. Their pictures come from the theme, in `popups.d95` in its `.rockbox/wps` folder. With a theme that doesn't have that file, questions and messages look as in normal Rockbox.
- `apps/gui/popups.c` too, used by `keyboard.c`, `screens.c`, `list.c` and `skin_render.c`: a small window with a wheel of letters in place of the on-screen keyboard, and windows for track info and Properties. They come from the theme's `popups.d95` as well. Your own keyboard files (`.kbd`) and plugins with their own letters still get Rockbox's keyboard.
- `apps/root_menu.c`: up to five more items in the main menu, which open a game or an app, a folder, or a song, playlist or other file, set the sleep timer, or turn the iPod off. They come from the theme, in `menu.d95` in its `.rockbox/wps` folder, and the setting `root menu order` says where they go. Without that file the main menu is as in normal Rockbox.
- The version is called `4.0-Desktop95`.

Nothing else is changed. `full-screen-startup.patch` holds the whole change. The app only swaps the picture, the numbers of the progress bar, the notes of the sound and the checksum.

Rockbox is Copyright the Rockbox contributors and is free software under the GNU General Public License, version 2 or later (`COPYING`). It comes with no warranty. These builds are not made or supported by the Rockbox project.

Source: https://github.com/Rockbox/rockbox, tag `v4.0-final`, plus the patch here.

## Build

`sh build.sh <Rockbox source at that tag> <empty work folder>` writes both program files and `offsets.json`, which says where the picture is.

The compiler is Rockbox's own choice for 4.0, arm-elf-eabi-gcc 4.9.4 with its patch from `tools/toolchain-patches`. `tools/rockboxdev.sh` makes it. For these builds, binutils was Ubuntu's 2.42 instead of 2.26.1.

## Going back

In the app: Wallpaper, Startup screen, **Use Rockbox logo**. By hand, with the iPod connected: in the hidden folder `.rockbox`, delete `rockbox.ipod`, then rename `Desktop95-startup-original.ipod` to `rockbox.ipod`.

If the iPod doesn't start: hold Menu and Select until it restarts, then hold Select and Play for disk mode, connect it, and do the same.
