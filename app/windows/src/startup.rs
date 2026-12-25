//! The picture Rockbox shows while it starts. It is part of Rockbox's program file, .rockbox/rockbox.ipod.
//!
//! The editor swaps the picture; this file makes sure that nothing else can change, and keeps a copy of the original.
//!
//! Rockbox's own picture is a strip. For one that fills the screen, the app brings its own builds of Rockbox 4.0
//! (see rockbox/README.md), which take the place of the program file as a whole. The official one stays on the iPod.

use crate::store::{told, write_file, Bytes, Error};
use serde::Serialize;
use std::fs;
use std::path::Path;

const PROGRAM: &str = "rockbox.ipod";
const ORIGINAL: &str = "Desktop95-startup-original.ipod";
/// 320 x 98 pixels of two bytes, and the whole screen.
const STRIP: usize = 320 * 98 * 2;
const SCREEN: usize = 320 * 240 * 2;
/// The version the full-screen builds are made from. Its other files, such as the codecs, stay as they are.
const VERSION: &str = "4.0";
/// A 4-byte checksum and a 4-letter model name come before the program.
const HEADER: usize = 8;

#[derive(Serialize)]
pub struct Startup {
    now: Bytes,
    kept: Option<Bytes>,
    /// The build with a full-screen picture for this iPod.
    full: Bytes,
}

const CLASSIC: &[u8] = include_bytes!("../../core/startup/ip6g.ipod");
const VIDEO: &[u8] = include_bytes!("../../core/startup/ipvd.ipod");

fn full_build(program: &[u8]) -> &'static [u8] {
    match &program[4..HEADER] {
        b"ip6g" => CLASSIC,
        _ => VIDEO,
    }
}

/// Both full-screen builds and their license, for a theme that is shared as a zip.
#[derive(Serialize)]
pub struct Builds {
    ip6g: Bytes,
    ipvd: Bytes,
    license: Bytes,
}

pub fn builds() -> Builds {
    Builds { ip6g: Bytes(CLASSIC.to_vec()), ipvd: Bytes(VIDEO.to_vec()), license: Bytes(include_bytes!("../../core/startup/COPYING").to_vec()) }
}

pub fn read(rb: &Path) -> Result<Startup, Error> {
    let now = program(rb)?;
    let full = Bytes(full_build(&now).to_vec());
    Ok(Startup { now: Bytes(now), kept: fs::read(rb.join(ORIGINAL)).ok().map(Bytes), full })
}

fn program(rb: &Path) -> Result<Vec<u8>, Error> {
    match fs::read(rb.join(PROGRAM)) {
        Ok(data) if sound(&data) => Ok(data),
        Ok(_) => told("Rockbox's program file on this iPod is damaged or not for an iPod. Install Rockbox again first."),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => told("Rockbox's program file, rockbox.ipod, isn't on this iPod."),
        Err(e) => Err(e.into()),
    }
}

/// For the setup check: "good", "missing" or "damaged", and whether it is the app's own build.
pub fn state(rb: &Path) -> (&'static str, bool) {
    match fs::read(rb.join(PROGRAM)) {
        Ok(data) if sound(&data) => ("good", find(&data, OURS).is_some()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => ("missing", false),
        _ => ("damaged", false),
    }
}

/// The same check the iPod's bootloader makes, for the iPod Classic (ip6g) and the 5th gen iPod (ipvd).
fn sound(data: &[u8]) -> bool {
    let start: u32 = match data.get(4..HEADER) {
        Some(b"ip6g") => 71,
        Some(b"ipvd") => 5,
        _ => return false,
    };
    let sum = data[HEADER..].iter().fold(start, |sum, b| sum.wrapping_add(u32::from(*b)));
    data[..4] == sum.to_be_bytes()
}

/// Whether two program files are the same apart from one picture.
fn same_program(a: &[u8], b: &[u8], picture: usize) -> bool {
    if a.len() != b.len() || a[4..HEADER] != b[4..HEADER] {
        return false;
    }
    let differs = |i: &usize| a[*i] != b[*i];
    match ((HEADER..a.len()).find(differs), (HEADER..a.len()).rfind(differs)) {
        (Some(first), Some(last)) => last - first < picture,
        _ => true,
    }
}

/// The version text of the app's own builds, older ones included.
const OURS: &[u8] = b"4.0-Desktop95";
/// What comes before the 16 bytes that say where the startup picture's progress bar goes.
const BAR: &[u8] = b"Desktop95 bar 1\0";
/// What comes before the 144 bytes with the notes of the startup sound.
const SOUND: &[u8] = b"Desktop95 snd 1\0";

fn find(data: &[u8], text: &[u8]) -> Option<usize> {
    data.windows(text.len()).position(|part| part == text)
}

/// Whether `data` is the full-screen build, apart from its picture, the place of its progress bar and its sound.
fn is_full_build(full: &[u8], data: &[u8]) -> bool {
    let blank = |program: &[u8]| {
        let mut program = program.to_vec();
        for (text, size) in [(BAR, 16), (SOUND, 144)] {
            if let Some(at) = find(&program, text).map(|at| at + text.len()) {
                program[at..at + size].fill(0);
            }
        }
        program
    };
    full.len() == data.len() && same_program(&blank(full), &blank(data), SCREEN)
}

/// Whether the Rockbox on the iPod is the version that the full-screen builds fit.
fn right_version(rb: &Path) -> bool {
    let info = fs::read_to_string(rb.join("rockbox-info.txt")).unwrap_or_default();
    let version = info.lines().find_map(|line| line.strip_prefix("Version:")).unwrap_or_default().trim();
    let rest = version.trim_start_matches('v').strip_prefix(VERSION);
    rest.is_some_and(|rest| !rest.starts_with(|c: char| c.is_ascii_digit() || c == '.'))
}

pub fn write(rb: &Path, data: &[u8]) -> Result<(), Error> {
    let now = program(rb)?;
    let original = rb.join(ORIGINAL);
    let kept = fs::read(&original).ok().filter(|kept| sound(kept));
    let full = full_build(&now);
    let (was_full, to_full) = (find(&now, OURS).is_some(), is_full_build(full, data));
    let known = if to_full {
        true
    } else if was_full {
        kept.as_ref().is_some_and(|kept| same_program(kept, data, STRIP))
    } else {
        same_program(&now, data, STRIP)
    };
    if !sound(data) || !known {
        return told("The changed program file didn't pass the check, so nothing was changed.");
    }
    if to_full && !was_full && !right_version(rb) {
        return told("A full-screen picture needs Rockbox 4.0, and this iPod has another version. Update Rockbox first, or choose Strip.");
    }
    // A copy from another Rockbox version is of no use any more. The app's own build never counts as an original.
    if !was_full && !kept.is_some_and(|kept| same_program(&kept, &now, STRIP)) {
        checked_write(&original, &now)?;
    }
    // Complete and checked before it takes the old one's place, so a pulled cable can't leave half a program.
    let fresh = rb.join("rockbox-new.ipod");
    checked_write(&fresh, data)?;
    Ok(fs::rename(&fresh, rb.join(PROGRAM))?)
}

fn checked_write(path: &Path, data: &[u8]) -> Result<(), Error> {
    write_file(path, data)?;
    if fs::read(path)? != data {
        return told("The iPod didn't store the file correctly, so Rockbox was left as it was.");
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn build(model: &[u8; 4], start: u32, fill: u8) -> Vec<u8> {
        let body = vec![fill; 200_000];
        let sum = body.iter().fold(start, |s, b| s + u32::from(*b));
        [&sum.to_be_bytes()[..], model, &body].concat()
    }

    fn painted(data: &[u8], at: usize, len: usize) -> Vec<u8> {
        let mut out = data.to_vec();
        out[at..at + len].fill(9);
        let start = if &data[4..8] == b"ip6g" { 71 } else { 5 };
        let sum = out[HEADER..].iter().fold(start, |s, b| s + u32::from(*b));
        out[..4].copy_from_slice(&sum.to_be_bytes());
        out
    }

    #[test]
    fn full_screen_builds_go_on_and_off() {
        for (model, start) in [(b"ip6g", 71), (b"ipvd", 5)] {
            let rb = std::env::temp_dir().join(format!("d95-full-{start}-{}", std::process::id()));
            let _ = fs::remove_dir_all(&rb);
            fs::create_dir_all(&rb).unwrap();
            let official = build(model, start, 1);
            fs::write(rb.join(PROGRAM), &official).unwrap();
            let full = read(&rb).unwrap().full.0;
            assert!(sound(&full) && full[4..8] == model[..]);
            let mine = painted(&full, 300_000, SCREEN);

            for other in ["", "Version: 3.15", "Version: 4.0.1", "Version: 4.01", "Version: abc123-261224"] {
                fs::write(rb.join("rockbox-info.txt"), other).unwrap();
                assert!(write(&rb, &mine).is_err(), "{other}");
            }
            assert_eq!(fs::read(rb.join(PROGRAM)).unwrap(), official);
            fs::write(rb.join("rockbox-info.txt"), "Target: ipod\nVersion: 4.0\nBinary: rockbox.ipod\n").unwrap();
            assert!(write(&rb, &painted(&full, 300_000, SCREEN + 1)).is_err());

            let strip = painted(&official, 1000, STRIP);
            for next in [&mine, &full, &strip, &mine, &official] {
                write(&rb, next).unwrap();
                assert_eq!(&fs::read(rb.join(PROGRAM)).unwrap(), next);
                assert_eq!(fs::read(rb.join(ORIGINAL)).unwrap(), official);
            }

            // The place of the progress bar may change too, but nothing else outside the picture.
            let bar = find(&full, BAR).unwrap() + BAR.len();
            write(&rb, &painted(&mine, bar, 16)).unwrap();
            assert!(write(&rb, &painted(&mine, bar, 17)).is_err());
            // The same goes for the notes of the startup sound.
            let notes = find(&full, SOUND).unwrap() + SOUND.len();
            write(&rb, &painted(&mine, notes, 144)).unwrap();
            assert!(write(&rb, &painted(&mine, notes, 145)).is_err());
            // An older build of the app's own is replaced, and never kept as the original.
            let mut older = painted(&full, 200_000, 50);
            older.truncate(full.len() - 400);
            let older = painted(&older, 200_000, 50);
            fs::write(rb.join(PROGRAM), &older).unwrap();
            write(&rb, &mine).unwrap();
            assert_eq!(fs::read(rb.join(ORIGINAL)).unwrap(), official);

            // Without the original there is nothing safe to go back to.
            write(&rb, &mine).unwrap();
            fs::remove_file(rb.join(ORIGINAL)).unwrap();
            assert!(write(&rb, &official).is_err());
            write(&rb, &full).unwrap();
            assert!(!rb.join(ORIGINAL).exists());
        }
    }

    #[test]
    fn only_a_picture_may_change_and_the_original_is_kept() {
        for (model, start) in [(b"ip6g", 71), (b"ipvd", 5)] {
            let rb = std::env::temp_dir().join(format!("d95-startup-{start}-{}", std::process::id()));
            let _ = fs::remove_dir_all(&rb);
            fs::create_dir_all(&rb).unwrap();
            assert!(read(&rb).is_err());
            let first = build(model, start, 1);
            fs::write(rb.join(PROGRAM), &first).unwrap();

            let mut bad_sum = painted(&first, 1000, STRIP);
            bad_sum[0] ^= 1;
            let shorter = &first[..first.len() - 1];
            for bad in [&painted(&first, 1000, STRIP + 1)[..], &bad_sum, shorter, &build(b"nano", 4, 1), b""] {
                assert!(write(&rb, bad).is_err());
            }
            assert_eq!(fs::read(rb.join(PROGRAM)).unwrap(), first);

            let mine = painted(&first, 1000, STRIP);
            write(&rb, &mine).unwrap();
            assert_eq!(fs::read(rb.join(PROGRAM)).unwrap(), mine);
            assert_eq!(read(&rb).unwrap().kept.unwrap().0, first);
            write(&rb, &painted(&first, 1000, STRIP - 4)).unwrap();
            assert_eq!(fs::read(rb.join(ORIGINAL)).unwrap(), first);
            write(&rb, &first).unwrap();
            assert_eq!(fs::read(rb.join(PROGRAM)).unwrap(), first);
            assert!(!rb.join("rockbox-new.ipod").exists());

            let update = build(model, start, 2);
            fs::write(rb.join(PROGRAM), &update).unwrap();
            write(&rb, &painted(&update, 500, STRIP)).unwrap();
            assert_eq!(fs::read(rb.join(ORIGINAL)).unwrap(), update);
        }
    }
}
