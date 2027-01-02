# Rockbox for Desktop95: full-screen startup, progress bar, startup sound, lock screen, message windows, letter wheel, track info windows, added main menu items

`../core/startup/ip6g.ipod` (iPod Classic) and `ipvd.ipod` (5th gen iPod) are builds of Rockbox 4.0, and `ip6g-dev.ipod` and `ipvd-dev.ipod` are builds of the Rockbox development version of 30 December 2026. All were changed in December 2026 for Desktop95:

- `apps/main.c`: a logo as tall as the screen fills it, without the version text.
- `apps/bitmaps/native`: a 320x240 picture in place of the 320x98 logo.
- `apps/main.c`: a progress bar on that picture, drawn block by block while Rockbox starts. The app writes where it goes after the text `Desktop95 bar 1`. While the disk is scanned, the bar goes on slowly in place of the words Scanning disk.
- `apps/main.c`: a short sound when the startup is done, played like Rockbox's own beeps. The app writes its notes after the text `Desktop95 snd 1`, and without notes there is no sound. It never goes over a quarter of full scale (-12 dB), follows the user's volume, and stops getting louder above -20 dB.
- `apps/gui/statusbar-skinned.c`: when the hold switch moves, the whole screen is drawn again, lists included, so a theme can have a lock screen.
- `apps/gui/skin_engine/skin_tokens.c`: the theme tag `%mr`, the hold switch of a remote control, answers for the main switch on players without a remote. Themes can tell from it that this build is running.
- `apps/gui/popups.c` (new), used by `yesno.c`, `splash.c`, `list.c`, `viewport.c`, `statusbar-skinned.c` and `skin_engine.c`: yes/no questions and short messages appear as small windows. Their pictures come from the theme, in `popups.d95` in its `.rockbox/wps` folder. With a theme that doesn't have that file, questions and messages look as in normal Rockbox.
- `apps/gui/popups.c` too, used by `keyboard.c`, `screens.c`, `list.c` and `skin_render.c`: a small window with a wheel of letters in place of the on-screen keyboard, and windows for track info and Properties. They come from the theme's `popups.d95` as well. Your own keyboard files (`.kbd`) and plugins with their own letters still get Rockbox's keyboard.
- `apps/root_menu.c`: up to five more items in the main menu, which open a game or an app, a folder, or a song, playlist or other file, set the sleep timer, or turn the iPod off. They come from the theme, in `menu.d95` in its `.rockbox/wps` folder, and the setting `root menu order` says where they go. Without that file the main menu is as in normal Rockbox.
- The version is called `4.0-Desktop95`, or `13a4ff189b-261230-Desktop95`.

Nothing else is changed. `full-screen-startup.patch` holds the whole change to 4.0, and `full-screen-startup-dev.patch` the one to the development version. The app only swaps the picture, the numbers of the progress bar, the notes of the sound and the checksum.

Rockbox is Copyright the Rockbox contributors and is free software under the GNU General Public License, version 2 or later (`COPYING`). It comes with no warranty. These builds are not made or supported by the Rockbox project.

Source: https://github.com/Rockbox/rockbox, tag `v4.0-final` or commit `13a4ff189b521dac30e00b8c6f218b04bcb35278`, plus the patch here.

## Which build an iPod gets

The program file has to fit the codecs and plugins that are already on the iPod. So the app only puts the 4.0 build on an iPod with Rockbox 4.0.

The development version changes nearly every day, but what counts are two interfaces, one for codecs and one for plugins. Rockbox only opens a codec or plugin if its interface has the same number as the program's and isn't larger. The app reads both from the iPod, out of `codecs/mpa.codec` and `rocks/viewers/properties.rock`, and compares them with `dev.json`, before it puts the development build there. Versions from before 30 November 2026 don't fit, because the plugin interface last changed without a new number the day before.

When a later development version changes an interface, this build doesn't fit it, and the app says so and changes nothing. Then the build has to be made again from a newer commit.

GitHub checks this on Mondays and Thursdays (`.github/workflows/rockbox-fit.yml`, which runs `check.py`), against Rockbox's newest daily build. If a build doesn't fit, it opens an issue that says which iPod and which version, and closes it once both fit. A failed run only means that the check couldn't be done, for example because a download failed. To run it by hand: Actions, Rockbox fit, **Run workflow**. `check.py` has the app's rule once more, so change both together. GitHub turns the schedule off after 60 days without activity in the repository, and the Actions tab can turn it on again.

## Build

`sh build.sh release <Rockbox source> <empty work folder>` writes both program files of 4.0 and `offsets.json`, which says where the picture is. With `dev` in place of `release` it does the same for the development version, and writes `dev.json`.

The compiler is Rockbox's own choice, arm-elf-eabi-gcc 4.9.4 for 4.0 and 9.5.0 for the development version, with its patch from `tools/toolchain-patches`. `tools/rockboxdev.sh` makes it. For these builds, binutils was Ubuntu's 2.42 instead of 2.26.1 and 2.38.

## Going back

In the app: Wallpaper, Startup screen, **Use Rockbox logo**. By hand, with the iPod connected: in the hidden folder `.rockbox`, delete `rockbox.ipod`, then rename `Desktop95-startup-original.ipod` to `rockbox.ipod`.

If the iPod doesn't start: hold Menu and Select until it restarts, then hold Select and Play for disk mode, connect it, and do the same.
