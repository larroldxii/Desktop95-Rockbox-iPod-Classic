# Desktop95 for iPod Classic and iPod Video

A Windows 95 look for the iPod Classic and the 5th gen iPod (iPod Video) running [Rockbox](https://www.rockbox.org), and two Desktop95 apps to customize it: one for Windows (Rust) and one for Android (Kotlin).

![The Desktop95 app](screenshots/app.png)

In the apps you can change the wallpaper, icons, icon names, highlight color and a monochrome filter, and pick from eight color schemes (or make your own), six list styles, six CD Player screens, three lock screens, three icon packs and four pictures for the USB screen. What moves on the iPod, such as the level meters, moves in the preview too. Text can be any color, and lists and icon names come in two sizes. There is undo and redo for everything. Pictures come from a file or an image link. Presets keep whole designs in the app, and your own icons can be kept as a pack. A preset can be shared as one `.desktop95` file that others open in their app. Save the result as a new theme or overwrite one, so the iPod can hold many variations. The Save tab shows the Desktop95 themes on the iPod with a preview, and can open, rename, copy or delete them. Themes from elsewhere are left alone, and a backup is kept before anything is deleted or overwritten.

![Color schemes](screenshots/color-schemes.png)
![Icon packs](screenshots/icon-packs.png)

The Hi-Fi level meters follow the music on each side and the volume, here turned down and up again:

![Hi-Fi level meters](screenshots/hifi-meters.gif)
![Text color and size](screenshots/text-options.png)

![List styles](screenshots/list-styles.png)
![CD Player styles](screenshots/cd-player-styles.png)

![The four USB pictures, each in another list style](screenshots/usb-screen.png)

## Lock screen

Flip the hold switch and the iPod shows a Windows 95 style lock screen: a message with the song that is playing, a large clock, or a screen saver. It can also be turned off.

![The three lock screens](screenshots/lock-screens.png)

On the CD Player screen this works with any Rockbox 4.0. Menus and lists are drawn by Rockbox itself, so there it needs the custom build of Rockbox that comes with the full-screen startup picture (below). With normal Rockbox their taskbar says "iPod locked" instead. The theme sets "Backlight on Hold" to Normal, because Rockbox otherwise turns the screen off as soon as the switch is on.

## Startup screen

The apps can also replace the logo Rockbox shows while it starts, with one of three designs or a picture of your own. The Desktop 95 logo and a "Starting iPod" window can each be turned on or off over any of them. It comes in two sizes.

![The logo and the Starting iPod window over a design and over a picture](screenshots/startup-options.png)

**Full screen** needs Rockbox 4.0 on the iPod. The app swaps Rockbox's program file, `.rockbox/rockbox.ipod`, for a [custom build of Rockbox 4.0](app/rockbox/README.md) that comes with it. The bar in the "Starting iPod" window really fills up while Rockbox starts, and the lock screen works everywhere. The build differs from normal Rockbox 4.0 only in those things and the version name. **This custom build has been tested in simulators only, not yet on a real iPod.**

![The progress bar filling up](screenshots/startup-bar.gif)

![Full-screen startup](screenshots/startup-full-screen.png)

**Strip** keeps your own Rockbox and changes only the logo inside that file, and its checksum.

![Startup strips](screenshots/startup-screens.png)

The app checks the result before it replaces the file, and the bootloader isn't touched. The original stays on the iPod as `Desktop95-startup-original.ipod`, and "Use Rockbox logo" brings it back. Copy `rockbox.ipod` to your computer before the first change. Updating Rockbox brings back its own logo.

If the iPod doesn't start: hold Menu and Select until it restarts, then hold Select and Play for disk mode. Connect it, open the hidden `.rockbox` folder, delete `rockbox.ipod`, and rename `Desktop95-startup-original.ipod` to `rockbox.ipod`.

## Download

Get the newest version from the [Releases page](https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest). The same files are also here:

- [Windows setup](downloads/Desktop95-2.4.0-Setup.exe) (2.4.0): installs the app with a Start menu entry and an uninstaller. No administrator rights needed.
- [Windows app without setup](downloads/Desktop95-2.4.0.exe) (2.4.0): just run it.
- [Android app](downloads/Desktop95-2.4.0.apk) (2.4.0)
- [Rockbox changes](downloads/Rockbox-4.0-Desktop95-source.zip): the source patch, build script and license for the custom Rockbox. The rest of the source is [Rockbox at tag v4.0-final](https://github.com/Rockbox/rockbox/tree/v4.0-final), also attached to the release.
- [Desktop95 theme](downloads/Desktop95-theme.zip) on its own: unzip it onto the iPod's main folder, then choose it in Settings > Theme Settings > Browse Theme Files.

The iPod needs Rockbox installed first. The apps come from an unknown publisher as far as Windows and Android can tell, so both may warn before running them.

When the app starts it asks GitHub for the newest version number, and tells you if there is a newer one. Nothing about you or your iPod is sent.

## Status

Tested in the Rockbox 4.0 simulators of both iPods (targets `ipod6g` and `ipodvideo`, 320x240), with the editor tested in Chrome on Linux. The startup screen was tested on Rockbox 4.0 program files built from source. A saved theme has been seen running on a real iPod Classic. The custom Rockbox, the Windows app and the Android app are not yet confirmed on real devices.

## What's here

- `theme/build.py`: builds the Desktop95 theme. `theme/usb.py` draws the USB pictures.
- `styles/lists/lists.py`, `styles/players/players.py`: the extra list and CD Player styles.
- `styles/locks/locks.py`: the lock screens. `styles/startup/startup.py`: the startup pictures. `styles/packs/packs.py`: the icon packs.
- `app/core/`: the editor (HTML and JavaScript), shared by both apps. `template.js` is generated.
- `app/rockbox/`: the change to Rockbox 4.0 for full-screen startup pictures, the progress bar and the lock screen, and its build script. The two builds are in `app/core/startup/`.
- `app/windows/`: the Windows app. `app/android/`: the Android app.

## Building

You need Python 3 with Pillow, ImageMagick, and a Rockbox source checkout with its font tool built (`tools/convbdf`).

```sh
python3 theme/build.py ROCKBOX        # the theme on its own, theme/Desktop95-theme.zip
python3 styles/packs/packs.py
export D95_ROLES=1                    # for the app: a stand-in color for each part that color schemes change
python3 theme/build.py ROCKBOX
python3 styles/lists/lists.py ROCKBOX
python3 styles/players/players.py ROCKBOX
python3 styles/locks/locks.py ROCKBOX
python3 styles/startup/startup.py ROCKBOX
python3 app/gen.py theme/out-roles/.rockbox ROCKBOX styles/lists styles/players styles/startup styles/packs styles/locks
sh app/windows/build.sh /full/path/out.exe /full/path/setup.exe
KOTLIN_HOME=... KEYSTORE_PASSWORD=... sh app/android/build.sh /full/path/key.jks /full/path/out.apk
```

- The Windows app is cross-compiled from Linux. `cargo test` in `app/windows` covers the saving, preset, link and startup rules.
- The custom Rockbox builds are included. To rebuild them, see [app/rockbox/README.md](app/rockbox/README.md), then run `gen.py` again.
- Use Kotlin 1.9.25: the 2.x library doesn't work with the dex tool used here.
- The APK signing key is not in this repository. Phones only accept an update signed with the same key, and `versionCode` has to go up each release.

## License

The project's own code, including the artwork it draws, is under the [MIT license](LICENSE). The custom Rockbox builds are under the [GNU GPL, version 2 or later](licenses/Rockbox-GPL-2.0.txt). Fonts and other parts made by others keep their own licenses, listed in [NOTICE.md](NOTICE.md).
