# Desktop95 for iPod Classic and iPod Video

Make your iPod look like an old computer. Desktop95 is a theme for the iPod Classic and the 5th gen iPod (iPod Video) running [Rockbox](https://www.rockbox.org), with an app for Windows and one for Android to design your own version of it.

**[Download the newest version](https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest)** · [How to](#how-to) · [Tried on a real iPod?](#tried-on-a-real-ipod)

![Choosing a look, a list style, a CD Player and a color scheme in the app, then saving the theme to the iPod](screenshots/app-tour.gif)

## How to

You need an iPod Classic or a 5th gen iPod, its USB cable and a computer.

1. **Put Rockbox on the iPod.** Get [Rockbox Utility](https://www.rockbox.org/wiki/RockboxUtility.html), choose your iPod in it, and install Rockbox 4.0 with its bootloader. The iPod must be in the Windows format, FAT32. One set up on a Mac [has to be changed first](https://www.rockbox.org/wiki/IpodConversionToFAT32.html), which erases it. Back up your music before you start.
2. **Get the app.** On Windows, download the file ending in `Setup.exe` from the [Releases page](https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest). On Android, the one ending in `.apk`, and a USB adapter for the iPod. Both may warn about an unknown publisher.
3. **Connect the iPod and open the Save tab.** The setup check tells you what is still missing, such as Rockbox or the right version, and has a button for each thing you can fix. On Android, tap Find my iPod first and choose the iPod in the list.
4. **Design it.** Pick a wallpaper, icons, styles and colors. The preview shows the iPod's screen, and everything can be undone.
5. **Save it.** Name the theme and press Save to iPod. You can keep as many as you like.
6. **Choose it on the iPod.** Eject the iPod, then open Settings > Theme Settings > Browse Theme Files and pick your theme.

![The setup check in the Save tab, on an iPod without Rockbox](screenshots/setup-check.png)

Want the plain theme without an app? Unzip [Desktop95-theme.zip](https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest/download/Desktop95-theme.zip) onto the iPod's main folder, then do step 6.

**Does Malwarebytes or another antivirus close the app?** The app isn't digitally signed, and changing Rockbox's program file on the iPod can look like ransomware to it. Don't restart the iPod yet. Open `.rockbox` on it and check that `rockbox.ipod` is there. The app keeps your original beside it, as `Desktop95-startup-original.ipod`. You can also put the startup on without the app touching the iPod: use **Share as zip** in the Save tab and copy the files over by hand.

## What you can change

**Nine CD Player screens.** The level meters, the spectrum and the flying songs move on the iPod too. The spectrum follows how loud each side of the song is, not its real tones, because Rockbox themes can't measure those.

![The nine CD Player screens](screenshots/cd-players.gif)

The Hi-Fi level meters follow the music on each side, whatever the volume is. Here a loud part, a quiet one, and one that plays on the left only:

![Hi-Fi level meters](screenshots/hifi-meters.gif)

**Five looks:** Windows 95, 3.1, 98, XP and classic Mac.

![Looks](screenshots/looks.png)

**Twelve color schemes**, or make your own. Match the wallpaper makes one from the colors in your picture.

![Color schemes](screenshots/color-schemes.png)

**Six list styles**

![List styles](screenshots/list-styles.png)

**Three icon packs**, or your own pictures, names and packs.

![Icon packs](screenshots/icon-packs.png)

**Four layouts for the main menu**: rows, icons on the left side, a single row at the bottom, or one big icon at a time.

![The four main menu layouts](screenshots/desktop-layouts.png)

You can hide icons you don't use (Settings always stays), change their order, and add new ones: Cover Flow, a game or an app, recent bookmarks, a folder, a song or playlist, the sleep timer, or turning the iPod off. Layouts, hiding, order and recent bookmarks work with any Rockbox 4.0. The other new icons, up to five, need the custom build of Rockbox that comes with the full-screen startup picture (below), from version 2.12.0 or newer.

**Text** in any color and two sizes.

![Text color and size](screenshots/text-options.png)

**Four pictures for the USB screen**

![The four USB pictures, each in another list style](screenshots/usb-screen.png)

**The Quick Screen** is a small window in your look, instead of Rockbox's plain page. Hold Menu to open it, press a side of the click wheel to change the setting beside that arrow, and press Select to close it. You choose its four settings in the app, and they apply when you pick the theme on the iPod.

![The Quick Screen in five looks and a dark color scheme](screenshots/quick-screen.png)

**Questions and messages** can be small windows too. When the iPod asks something, such as before it deletes a file, the window has two buttons or one line, or stays as Rockbox draws it. Short messages are a window or a balloon at the taskbar, and long jobs show a progress bar. You choose both in the Styles tab. They need the custom build of Rockbox that comes with the full-screen startup picture (below). If you put that on your iPod with version 2.10.0 or older, put it on again, then open and save your theme.

![Questions, messages and a progress bar in different looks](screenshots/messages.png)

**Track info, Properties and the keyboard** are windows as well, with the same custom build. Track info and Properties have tabs, the album cover or a table. To type a name, turn the wheel to a letter and press Select. Back deletes, Next goes on to capitals, numbers, accents and moving in the text, Play is OK and Menu cancels. Both can stay as Rockbox draws them.

![The letter wheel, and track info with tabs, a cover and a table](screenshots/details.png)

![Choosing the four settings in the app](screenshots/quick-screen-app.png)

**Share as zip**, in the Save tab, packs your theme and, if you like, your full-screen startup into one file. Whoever gets it only needs Rockbox 4.0 on an iPod Classic or 5th gen iPod. They copy the files over by hand, with the steps in `READ ME FIRST.txt`, and don't need the app.

There is also a highlight color, a black and white filter, and undo and redo for everything. Pictures come from a file or an image link, and on Windows you can also drop them on the window or paste them. The app keeps what you are working on, and offers it again the next time if you closed it without saving a preset. Presets keep whole designs in the app, and one can be shared as a `.desktop95` file that others open in theirs. The Save tab shows the Desktop95 themes on the iPod and can open, rename, copy or delete them. Themes from elsewhere are left alone, and a backup is kept before anything is deleted or overwritten.

## Lock screen

Flip the hold switch and the iPod shows a Windows 95 style lock screen: a message with the song that is playing, a large clock, or a screen saver. It can also be turned off.

![The three lock screens](screenshots/lock-screens.png)

On the CD Player screen this works with any Rockbox 4.0. Menus and lists are drawn by Rockbox itself, so there it needs the custom build of Rockbox that comes with the full-screen startup picture (below). With normal Rockbox their taskbar says "iPod locked" instead. The theme sets "Backlight on Hold" to Normal, because Rockbox otherwise turns the screen off as soon as the switch is on.

## Startup screen

The apps can also replace the logo Rockbox shows while it starts, with one of three designs or a picture of your own. The Desktop 95 logo and a "Starting iPod" window can each be turned on or off over any of them. It comes in two sizes.

![The logo and the Starting iPod window over a design and over a picture](screenshots/startup-options.png)

**Full screen** needs Rockbox 4.0 on the iPod, or a development version from 30 November 2026 or later. The app swaps Rockbox's program file, `.rockbox/rockbox.ipod`, for a [custom build of the same version](app/rockbox/README.md) that comes with it. The bar in the "Starting iPod" window really fills up while Rockbox starts, the lock screen works everywhere, and questions, messages, track info and the keyboard can be windows. It can also play a short startup sound. The build differs from normal Rockbox only in those things and the version name. **These custom builds have been tested in simulators only, not yet on a real iPod.**

With the development version, keep in mind:

- Builds from before 30 November 2026 don't fit. Update Rockbox first.
- It changes nearly every day, so a later one may stop fitting too. The app checks this before it changes anything, and leaves your iPod as it is if its build doesn't fit. Then look for a new version of Desktop95.
- Updating Rockbox removes the startup, with 4.0 as well. Put it on again afterwards.

![The progress bar filling up](screenshots/startup-bar.gif)

![Full-screen startup](screenshots/startup-full-screen.png)

**The startup sound** is one of three short tunes made for Desktop95: Chime, Soft or Blips, or Off. You can hear them in the app. It plays when Rockbox is done starting and follows the iPod's volume, but stops getting louder at -20 dB, so a high volume setting doesn't make it loud. It needs the full-screen startup. If you put that on your iPod with version 2.6.0 or older, put it on again to get the sound.

**Strip** keeps your own Rockbox and changes only the logo inside that file, and its checksum.

![Startup strips](screenshots/startup-screens.png)

The app checks the result before it replaces the file, and the bootloader isn't touched. The original stays on the iPod as `Desktop95-startup-original.ipod`, and "Use Rockbox logo" brings it back. Copy `rockbox.ipod` to your computer before the first change. Updating Rockbox removes your startup picture, full screen or strip, and brings back its own logo. You can put yours on again in the app.

If the iPod doesn't start: hold Menu and Select until it restarts, then hold Select and Play for disk mode. Connect it, open the hidden `.rockbox` folder, delete `rockbox.ipod`, and rename `Desktop95-startup-original.ipod` to `rockbox.ipod`.

## Tried on a real iPod?

| Part | Simulator or automatic tests | Real device |
| --- | --- | --- |
| A theme saved with the app | Yes, both iPods | Yes, an iPod Classic (Command Prompt list style, own wallpaper) |
| Newer screens: looks, lock screens, Quick Screen, level meters and spectrum | Yes, both iPods | Not confirmed yet |
| 5th gen iPod (iPod Video) | Yes | Not confirmed yet |
| Custom Rockbox: full-screen startup, progress bar, startup sound, lock screen in menus, question, message, track info and keyboard windows | Yes, both iPods | **Not confirmed yet**, the one for the development version included |
| Startup strip | Yes, on program files built from source | Not confirmed yet |
| Windows app | File handling and the editor, on Linux | Not confirmed yet, setup check included |
| Android app | The editor, in a browser | Not confirmed yet, setup check included |

"Simulator" means the Rockbox 4.0 simulators for `ipod6g` and `ipodvideo`, 320x240, and for the custom Rockbox also those of the development version. Tried something that isn't confirmed? Please [open an issue](https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/issues) and say how it went.

## All downloads

Everything is on the [Releases page](https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest):

- The file ending in `Setup.exe`: installs the Windows app with a Start menu entry and an uninstaller. No administrator rights needed.
- The one ending in `no-setup.zip`: the Windows app without setup. Unzip it and run Desktop95.exe. Keep both files together.
- The one ending in `.apk`: the Android app.
- `Rockbox-4.0-Desktop95-source.zip`: the source patches, build script and license for the custom Rockbox. The rest of the source is Rockbox [at tag v4.0-final](https://github.com/Rockbox/rockbox/tree/v4.0-final) and, for the development version, [at commit 13a4ff189b](https://github.com/Rockbox/rockbox/tree/13a4ff189b521dac30e00b8c6f218b04bcb35278), also attached to the release.
- [`Desktop95-theme.zip`](https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest/download/Desktop95-theme.zip): the theme on its own. Unzip it onto the iPod's main folder, then choose it in Settings > Theme Settings > Browse Theme Files.

The setup check never installs or changes Rockbox itself, it only links to the official pages. The apps come from an unknown publisher as far as Windows and Android can tell, so both may warn before running them.

When the app starts it asks GitHub for the newest version number, and tells you if there is a newer one. Nothing about you or your iPod is sent.

## What's here

- `theme/build.py`: builds the Desktop95 theme. `theme/usb.py` draws the USB pictures.
- `styles/lists/lists.py`, `styles/players/players.py`: the extra list and CD Player styles.
- `styles/locks/locks.py`: the lock screens. `styles/startup/startup.py`: the startup pictures. `styles/packs/packs.py`: the icon packs.
- `app/core/`: the editor (HTML and JavaScript), shared by both apps. `template.js` is generated.
- `app/rockbox/`: the changes to Rockbox 4.0 and to its development version for full-screen startup pictures, the progress bar, the startup sound and the lock screen, and its build script. The builds are in `app/core/startup/`.
- `app/windows/`: the Windows app. `app/android/`: the Android app.

## Building

You need Python 3 with Pillow, ImageMagick, and a Rockbox source checkout with its font tool built (`tools/convbdf`).

```sh
sh app/looks.sh ROCKBOX               # the theme on its own (theme/Desktop95-theme.zip), and app/core/template.js with all five looks
sh app/windows/build.sh /full/path/out.zip /full/path/setup.exe
KOTLIN_HOME=... KEYSTORE_PASSWORD=... sh app/android/build.sh /full/path/key.jks /full/path/out.apk
```

- `D95_ROLES=1` gives each part that color schemes change a stand-in color, and `D95_LOOK` (`31`, `98`, `xp`, `mac`) draws another look. Both are set by `app/looks.sh`.
- The Windows app is cross-compiled from Linux. `cargo test` in `app/windows` covers the saving, preset, link and startup rules.
- The custom Rockbox builds are included. To rebuild them, see [app/rockbox/README.md](app/rockbox/README.md), then run `gen.py` again.
- Use Kotlin 1.9.25: the 2.x library doesn't work with the dex tool used here.
- The APK signing key is not in this repository. Phones only accept an update signed with the same key, and `versionCode` has to go up each release.

## License

The project's own code, including the artwork it draws, is under the [MIT license](LICENSE). The custom Rockbox builds are under the [GNU GPL, version 2 or later](licenses/Rockbox-GPL-2.0.txt). Fonts and other parts made by others keep their own licenses, listed in [NOTICE.md](NOTICE.md).
