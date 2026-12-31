//! What the setup check needs to know about the iPod. It only reads. The editor puts it into words.

use crate::{platform, startup};
use serde::Serialize;
use std::fs;
use std::path::Path;

/// Pages the editor may open, by name, so nothing else can be opened from it.
const LINKS: [(&str, &str); 3] = [
    ("rockbox", "https://www.rockbox.org/wiki/RockboxUtility.html"),
    ("fat32", "https://www.rockbox.org/wiki/IpodConversionToFAT32.html"),
    ("help", "https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic#how-to"),
];

pub fn link(name: &str) -> Option<&'static str> {
    LINKS.iter().find(|(n, _)| *n == name).map(|(_, url)| *url)
}

#[derive(Serialize)]
pub struct Check {
    pub ipods: Vec<Ipod>,
    /// A drive is connected that Windows can't read, as with an iPod that was set up on a Mac.
    pub unreadable: bool,
}

#[derive(Serialize)]
pub struct Ipod {
    pub id: String,
    pub label: String,
    /// The file system, such as "FAT32", or empty if unknown.
    pub format: String,
    pub read_only: bool,
    #[serde(flatten)]
    pub rockbox: Rockbox,
}

#[derive(Serialize, Default, Debug, PartialEq)]
pub struct Rockbox {
    pub rockbox: bool,
    /// Rockbox's name for the player it was made for, such as "ipod6g".
    pub target: String,
    pub version: String,
    /// "good", "missing" or "damaged" (which includes one for another player).
    pub program: &'static str,
    /// Whether the program is the app's own build, for full-screen startup pictures.
    pub full: bool,
    /// Whether the app has such a build for this Rockbox.
    pub fits: bool,
    /// Rockbox writes these files itself, so they show that it has run.
    pub started: bool,
}

pub fn run() -> Check {
    let (drives, unreadable) = platform::drives();
    let ipods = drives.into_iter().map(|d| Ipod { rockbox: look(Path::new(&d.id)), id: d.id, label: d.label, format: d.format, read_only: d.read_only });
    Check { ipods: ipods.collect(), unreadable }
}

pub fn look(root: &Path) -> Rockbox {
    let rb = root.join(".rockbox");
    if !rb.is_dir() {
        return Rockbox::default();
    }
    let info = fs::read(rb.join("rockbox-info.txt")).unwrap_or_default();
    let info = String::from_utf8_lossy(&info);
    let value = |name: &str| info.lines().find_map(|l| l.strip_prefix(name)).unwrap_or_default().trim().to_owned();
    let (program, full) = startup::state(&rb);
    Rockbox {
        rockbox: true,
        target: value("Target:"),
        version: value("Version:"),
        program,
        full,
        fits: startup::fits(&rb),
        started: ["playername.txt", "config.cfg", ".resume.cfg", ".playlist_control"].iter().any(|f| rb.join(f).is_file()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::store::write_file;

    #[test]
    fn the_check_sees_what_is_on_the_ipod() {
        let root = std::env::temp_dir().join(format!("d95-check-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        assert_eq!(look(&root), Rockbox::default());
        let rb = root.join(".rockbox");
        fs::create_dir_all(&rb).unwrap();
        assert_eq!(look(&root), Rockbox { rockbox: true, program: "missing", ..Default::default() });
        write_file(&rb.join("rockbox-info.txt"), b"Target: ipod6g\r\nTarget id: 71\r\nVersion: 4.0\r\n").unwrap();
        write_file(&rb.join("rockbox.ipod"), b"not a program").unwrap();
        write_file(&rb.join("config.cfg"), b"").unwrap();
        let seen = look(&root);
        assert_eq!((seen.target.as_str(), seen.version.as_str(), seen.program, seen.full, seen.started), ("ipod6g", "4.0", "damaged", false, true));
        write_file(&rb.join("rockbox.ipod"), include_bytes!("../../core/startup/ip6g.ipod")).unwrap();
        let seen = look(&root);
        assert_eq!((seen.program, seen.full, seen.fits), ("good", true, true));
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn only_known_pages_open() {
        assert!(link("rockbox").is_some_and(|url| url.starts_with("https://www.rockbox.org/")));
        assert_eq!(link("https://example.com"), None);
    }
}
