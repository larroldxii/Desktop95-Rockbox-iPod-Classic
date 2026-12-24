# Desktop95 for iPod Classic

A Windows 95 look for the iPod Classic running [Rockbox](https://www.rockbox.org), and two apps to customize it: one for Windows (Rust) and one for Android (Kotlin).

![The customizer app](screenshots/app.png)

In the apps you can change the wallpaper, icons, icon names, highlight color and a monochrome filter, and pick from six list styles and six CD Player screens. Save the result as a new theme or overwrite one, so the iPod can hold many variations.

![List styles](screenshots/list-styles.png)
![CD Player styles](screenshots/cd-player-styles.png)

## Download

Get the newest version from the [Releases page](https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest). The same files are also here:

- [Windows setup](downloads/Desktop95-Customizer-1.5.3-Setup.exe) (1.5.3): installs the app with a Start menu entry and an uninstaller. No administrator rights needed.
- [Windows app without setup](downloads/Desktop95-Customizer-1.5.3.exe) (1.5.3): just run it.
- [Android app](downloads/Desktop95-Customizer-1.5.3.apk) (1.5.3)
- [Desktop95 theme](downloads/Desktop95-theme.zip) on its own: unzip it onto the iPod's main folder, then choose it in Settings > Theme Settings > Browse Theme Files.

The iPod needs Rockbox installed first. The apps come from an unknown publisher as far as Windows and Android can tell, so both may warn before running them.

## Status

Tested in the Rockbox 4.0 iPod simulator (target `ipod6g`, 320x240), with the editor tested in Chrome on Linux. Not yet confirmed on a real iPod, Windows PC or Android phone.

## What's here

- `theme/build.py`: builds the Desktop95 theme.
- `styles/lists/lists.py`, `styles/players/players.py`: the extra list and CD Player styles.
- `customizer/core/`: the editor (HTML and JavaScript), shared by both apps. `template.js` is generated.
- `customizer/windows/`: the Windows app. `customizer/android/`: the Android app.

## Building

You need Python 3 with Pillow, ImageMagick, and a Rockbox source checkout with its font tool built (`tools/convbdf`).

```sh
python3 theme/build.py ROCKBOX
python3 styles/lists/lists.py ROCKBOX
python3 styles/players/players.py ROCKBOX
python3 customizer/gen.py theme/out/.rockbox ROCKBOX styles/lists styles/players
sh customizer/windows/build.sh /full/path/out.exe /full/path/setup.exe
KOTLIN_HOME=... KEYSTORE_PASSWORD=... sh customizer/android/build.sh /full/path/key.jks /full/path/out.apk
```

- The Windows app is cross-compiled from Linux. `cargo test` in `customizer/windows` covers the saving rules.
- Use Kotlin 1.9.25: the 2.x library doesn't work with the dex tool used here.
- The APK signing key is not in this repository. Phones only accept an update signed with the same key, and `versionCode` has to go up each release.

## License

The project's own code, including the artwork it draws, is under the [MIT license](LICENSE). Fonts and other parts made by others keep their own licenses, listed in [NOTICE.md](NOTICE.md).
