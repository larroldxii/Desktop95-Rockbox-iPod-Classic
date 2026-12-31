//! Reading and writing themes in the iPod's .rockbox folder.

use crate::platform;
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::{Deserialize, Deserializer, Serialize, Serializer};
use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::io::{self, Cursor, Write};
use std::path::{Path, PathBuf};

/// The app's own folder in Documents.
pub const FOLDER: &str = "Desktop95";
/// What it was called up to version 1.6.0.
const OLD_FOLDER: &str = "Desktop95 Customizer";

/// Bytes that travel as base64 text in JSON.
#[derive(Default)]
pub struct Bytes(pub Vec<u8>);

impl<'de> Deserialize<'de> for Bytes {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        let s = String::deserialize(d)?;
        STANDARD.decode(s).map(Bytes).map_err(serde::de::Error::custom)
    }
}

impl Serialize for Bytes {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_str(&STANDARD.encode(&self.0))
    }
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Request {
    pub dev: String,
    pub theme: String,
    pub name: String,
    pub over: bool,
    pub files: BTreeMap<String, Bytes>,
    pub data: Bytes,
    pub url: String,
    /// "packs" for icon packs, "draft" for the design being worked on, anything else for presets.
    pub kind: String,
    pub preset: serde_json::Value,
}

#[derive(Serialize)]
pub struct Themes {
    /// Every theme name in use, whoever made it.
    pub all: BTreeSet<String>,
    /// Themes made from Desktop95. Only those can be opened or overwritten.
    pub ours: BTreeSet<String>,
    /// The one the iPod had on when it was last switched off or connected.
    pub used: Option<String>,
}

#[derive(Debug)]
pub enum Error {
    Told(String),
    Io(io::Error),
}

impl From<io::Error> for Error {
    fn from(e: io::Error) -> Self {
        Error::Io(e)
    }
}

impl std::fmt::Display for Error {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        match self {
            Error::Told(s) => f.write_str(s),
            Error::Io(e) if e.kind() == io::ErrorKind::PermissionDenied => {
                write!(f, "Windows didn't allow writing there. Check that the iPod isn't write-protected. ({e})")
            }
            Error::Io(e) if e.kind() == io::ErrorKind::NotFound => f.write_str(
                "The iPod or the theme can't be found any more. Reconnect the iPod and press Look again.",
            ),
            Error::Io(e) if e.kind() == io::ErrorKind::StorageFull => {
                f.write_str("The iPod is full. Delete something from it and save again.")
            }
            Error::Io(e) => write!(f, "{e}"),
        }
    }
}

pub fn told<T>(s: &str) -> Result<T, Error> {
    Err(Error::Told(s.into()))
}

/// The .rockbox folder of a device, but only for one that find_devices offers.
pub fn rockbox(dev: &str) -> Result<PathBuf, Error> {
    match platform::find_devices().into_iter().find(|d| d.id == dev) {
        Some(d) => Ok(Path::new(&d.id).join(".rockbox")),
        None => told("The iPod isn't connected any more. Reconnect it and press Look again."),
    }
}

pub fn valid_name(s: &str) -> bool {
    s.len() <= 41
        && s.starts_with(|c: char| c.is_ascii_alphanumeric())
        && s.chars().all(|c| c.is_ascii_alphanumeric() || " _-".contains(c))
}

fn is_ours(rb: &Path, theme: &str) -> bool {
    let wps = rb.join("wps");
    valid_name(theme)
        && [format!("{theme}.sbs"), format!("{theme}.wps"), format!("{theme}/icon-files.bmp"), format!("{theme}/wallpaper.bmp")]
            .iter()
            .all(|p| wps.join(p).is_file())
}

/// File names in a folder, empty if there is no such folder.
pub fn names(dir: &Path) -> io::Result<Vec<String>> {
    match fs::read_dir(dir) {
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(vec![]),
        Err(e) => Err(e),
        Ok(entries) => entries.map(|e| Ok(e?.file_name().to_string_lossy().into_owned())).collect(),
    }
}

/// "Name.cfg" gives ("Name", "cfg") for the three kinds of theme file.
fn theme_file(name: &str) -> Option<(&str, String)> {
    let (stem, ext) = name.rsplit_once('.')?;
    let ext = ext.to_ascii_lowercase();
    ["cfg", "wps", "sbs"].contains(&ext.as_str()).then_some((stem, ext))
}

pub fn list_themes(rb: &Path) -> Result<Themes, Error> {
    let _ = finish(rb); // what can't be finished now is tried again before the next change
    let mut out = Themes { all: BTreeSet::new(), ours: BTreeSet::new(), used: used_theme(rb) };
    for dir in ["themes", "wps"] {
        for name in names(&rb.join(dir))?.iter().filter(|n| !n.starts_with('.')) {
            let stem = match theme_file(name) {
                Some((stem, ext)) => {
                    if dir == "themes" && ext == "cfg" && is_ours(rb, stem) {
                        out.ours.insert(stem.into());
                    }
                    stem
                }
                None => name,
            };
            out.all.insert(stem.into());
        }
    }
    Ok(out)
}

fn used_theme(rb: &Path) -> Option<String> {
    let settings = String::from_utf8_lossy(&fs::read(rb.join("config.cfg")).ok()?).into_owned();
    let path = settings.lines().find_map(|l| l.strip_prefix("sbs:"))?.trim().to_owned();
    path.strip_prefix("/.rockbox/wps/")?.strip_suffix(".sbs").map(str::to_owned)
}

pub fn read_theme(rb: &Path, theme: &str) -> Result<BTreeMap<String, Bytes>, Error> {
    if !is_ours(rb, theme) {
        return told("This theme wasn't made from Desktop95.");
    }
    let mut out = BTreeMap::new();
    out.insert("sbs".into(), Bytes(fs::read(rb.join("wps").join(format!("{theme}.sbs")))?));
    let pictures = rb.join("wps").join(theme);
    for name in names(&pictures)? {
        if let Some(stem) = name.strip_suffix(".bmp").filter(|s| {
            let s = s.strip_prefix("color-").unwrap_or(s);
            s == "wallpaper" || s.starts_with("icon-")
        }) {
            out.insert(stem.into(), Bytes(fs::read(pictures.join(&name))?));
        }
    }
    Ok(out)
}

/// Whether the editor may write this path when it saves a theme: only that theme's files, its font and its notes.
fn may_write(path: &str, theme: &str) -> bool {
    fn plain(s: &str, end: &str) -> bool {
        s.strip_suffix(end)
            .is_some_and(|s| !s.is_empty() && s.chars().all(|c| c.is_ascii_alphanumeric() || c == '-'))
    }
    if path == format!("themes/{theme}.cfg") || path == format!("wps/{theme}.sbs") || path == format!("wps/{theme}.wps") {
        return true;
    }
    if let Some(name) = path.strip_prefix(&format!("wps/{theme}/")) {
        return plain(name, ".bmp") || ["popups.d95", "menu.d95"].contains(&name);
    }
    path.strip_prefix("fonts/").is_some_and(|n| plain(n, ".fnt"))
        || path.strip_prefix("docs/Desktop95-").is_some_and(|n| plain(n, ".txt"))
}

pub fn save_theme(rb: &Path, documents: &Path, q: &Request) -> Result<(), Error> {
    let theme = q.theme.as_str();
    if !valid_name(theme) {
        return told("That theme name can't be used.");
    }
    if let Some(p) = q.files.keys().find(|p| !may_write(p, theme)) {
        return Err(Error::Told(format!("Unexpected file in the theme: {p}")));
    }
    if q.over {
        if !is_ours(rb, theme) {
            return told("This theme wasn't made from Desktop95, so it won't be overwritten.");
        }
        backup(rb, documents, theme)
            .map_err(|e| Error::Told(format!("The old theme couldn't be backed up, so nothing was changed. ({e})")))?;
    } else if list_themes(rb)?.all.iter().any(|n| n.eq_ignore_ascii_case(theme)) {
        return told("There is already a theme with that name on this iPod.");
    }
    let files = q.files.iter().map(|(path, data)| (path.clone(), data.0.as_slice()));
    Ok(put_theme(rb, theme, files)?)
}

/// Where a theme is put together. Rockbox doesn't show names that start with a dot.
const STAGE: &str = ".desktop95-new";
/// The pictures that a new version of a theme takes the place of, until it is complete.
const OLD: &str = ".desktop95-old";
/// The last file in STAGE. It holds the theme's name, and for a renamed theme a second line with the old one.
const READY: &str = "ready";

/// Writes a complete theme next to the others, then moves it into place. If the app is closed or the cable is pulled
/// before it is complete, the iPod keeps what it had. After that, `finish` does the rest the next time.
fn put_theme<'a>(rb: &Path, theme: &str, files: impl Iterator<Item = (String, &'a [u8])>) -> io::Result<()> {
    finish(rb)?;
    let (stage, pictures) = (rb.join(STAGE), format!("wps/{theme}/"));
    fs::create_dir_all(stage.join("pictures"))?;
    for (path, data) in files {
        let place = match (path.strip_prefix(&pictures), path.strip_prefix("wps/").or(path.strip_prefix("themes/")).and_then(theme_file)) {
            (Some(name), _) => stage.join("pictures").join(name),
            (_, Some((_, kind))) => stage.join(kind),
            _ => rb.join(path), // fonts and notes, which themes share
        };
        write_file(&place, data)?;
    }
    write_file(&stage.join(READY), theme.as_bytes())?;
    finish(rb)
}

/// Moves a complete theme from STAGE into place, or clears away one that never got complete. Every step can be repeated.
fn finish(rb: &Path) -> io::Result<()> {
    let (stage, old, wps) = (rb.join(STAGE), rb.join(OLD), rb.join("wps"));
    if !stage.is_dir() {
        return Ok(());
    }
    let ready = fs::read_to_string(stage.join(READY)).unwrap_or_default();
    let (theme, from) = ready.split_once('\n').unwrap_or((&ready, ""));
    if !valid_name(theme) || !(from.is_empty() || valid_name(from)) {
        return fs::remove_dir_all(&stage);
    }
    fs::create_dir_all(rb.join("themes"))?;
    fs::create_dir_all(&wps)?;
    let new = if from.is_empty() { stage.join("pictures") } else { wps.join(from) };
    let place = wps.join(theme);
    if new.is_dir() {
        if place.is_dir() {
            move_to(&place, &old)?;
        }
        move_to(&new, &place)?;
    }
    for kind in ["sbs", "wps", "cfg"] {
        let (file, folder) = (stage.join(kind), if kind == "cfg" { "themes" } else { "wps" });
        if file.is_file() {
            move_to(&file, &rb.join(folder).join(format!("{theme}.{kind}")))?;
        }
        if !from.is_empty() {
            gone(fs::remove_file(rb.join(folder).join(format!("{from}.{kind}"))))?;
        }
    }
    // Anything the person put into the theme's folder stays.
    for name in names(&old)?.iter().filter(|n| !may_write(&format!("wps/{theme}/{n}"), theme) && !place.join(n).exists()) {
        move_to(&old.join(name), &place.join(name))?;
    }
    gone(fs::remove_dir_all(&old))?;
    fs::remove_dir_all(&stage)
}

/// Windows refuses to move files that a virus scanner or File Explorer is just looking at, so this waits a little.
fn move_to(from: &Path, to: &Path) -> io::Result<()> {
    for _ in 0..30 {
        match fs::rename(from, to) {
            Err(e) if e.kind() == io::ErrorKind::PermissionDenied || e.raw_os_error() == Some(32) => {
                std::thread::sleep(std::time::Duration::from_millis(100));
            }
            done => return done,
        }
    }
    fs::rename(from, to)
}

fn gone(r: io::Result<()>) -> io::Result<()> {
    r.or_else(|e| if e.kind() == io::ErrorKind::NotFound { Ok(()) } else { Err(e) })
}

/// Copies a theme to a name that isn't in use yet.
pub fn copy_theme(rb: &Path, from: &str, to: &str) -> Result<(), Error> {
    let cfg = cfg_for(rb, from, to)?;
    let mut files = vec![];
    for path in theme_files(rb, from)? {
        files.push((path.replacen(&format!("wps/{from}"), &format!("wps/{to}"), 1), fs::read(rb.join(&path))?));
    }
    files.push((format!("themes/{to}.cfg"), cfg.into_bytes()));
    Ok(put_theme(rb, to, files.iter().map(|(path, data)| (path.clone(), data.as_slice())))?)
}

/// Checks both names, and returns the settings file for the new one.
fn cfg_for(rb: &Path, from: &str, to: &str) -> Result<String, Error> {
    if !is_ours(rb, from) {
        return told("This theme wasn't made from Desktop95, so the app leaves it alone.");
    }
    if !valid_name(to) {
        return told("That theme name can't be used.");
    }
    if list_themes(rb)?.all.iter().any(|n| n.eq_ignore_ascii_case(to)) {
        return told("There is already a theme with that name on this iPod.");
    }
    let place = |name: &str| format!("/.rockbox/wps/{name}.");
    let cfg = String::from_utf8_lossy(&fs::read(rb.join(format!("themes/{from}.cfg")))?).replace(&place(from), &place(to));
    if !cfg.contains(&format!("{}sbs", place(to))) || !cfg.contains(&format!("{}wps", place(to))) {
        return told("This theme's settings file was changed by hand, so the app can't copy or rename it. Open it and save it as a new theme.");
    }
    Ok(cfg)
}

/// Moves the folder with the pictures as a whole, so nothing in it is written again.
pub fn rename_theme(rb: &Path, from: &str, to: &str) -> Result<(), Error> {
    let cfg = cfg_for(rb, from, to)?;
    finish(rb)?;
    let stage = rb.join(STAGE);
    for kind in ["sbs", "wps"] {
        write_file(&stage.join(kind), &fs::read(rb.join(format!("wps/{from}.{kind}")))?)?;
    }
    write_file(&stage.join("cfg"), cfg.as_bytes())?;
    write_file(&stage.join(READY), format!("{to}\n{from}").as_bytes())?;
    Ok(finish(rb)?)
}

/// Keeps a backup first, the same as before overwriting.
pub fn delete_theme(rb: &Path, documents: &Path, theme: &str) -> Result<(), Error> {
    if !is_ours(rb, theme) {
        return told("This theme wasn't made from Desktop95, so it won't be deleted.");
    }
    backup(rb, documents, theme)
        .map_err(|e| Error::Told(format!("The theme couldn't be backed up, so it wasn't deleted. ({e})")))?;
    Ok(remove_files(rb, theme)?)
}

/// A theme's skins and pictures, without its .cfg.
fn theme_files(rb: &Path, theme: &str) -> io::Result<Vec<String>> {
    let pictures = rb.join("wps").join(theme);
    let mut files = vec![format!("wps/{theme}.sbs"), format!("wps/{theme}.wps")];
    files.extend(names(&pictures)?.into_iter().filter(|n| pictures.join(n).is_file()).map(|n| format!("wps/{theme}/{n}")));
    Ok(files)
}

fn remove_files(rb: &Path, theme: &str) -> io::Result<()> {
    gone(fs::remove_file(rb.join(format!("themes/{theme}.cfg"))))?;
    for path in theme_files(rb, theme)? {
        gone(fs::remove_file(rb.join(path)))?;
    }
    let _ = fs::remove_dir(rb.join("wps").join(theme)); // only goes if it is empty
    Ok(())
}

pub fn write_file(path: &Path, data: &[u8]) -> io::Result<()> {
    if fs::read(path).is_ok_and(|old| old == data) {
        return Ok(());
    }
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let mut f = fs::File::create(path)?;
    f.write_all(data)?;
    f.sync_all() // on the iPod's disk before the app says "Saved"
}

fn backup(rb: &Path, documents: &Path, theme: &str) -> Result<(), Box<dyn std::error::Error>> {
    let files = [vec![format!("themes/{theme}.cfg")], theme_files(rb, theme)?].concat();
    let mut zip = zip::ZipWriter::new(Cursor::new(Vec::new()));
    for f in files {
        zip.start_file(format!(".rockbox/{f}"), zip::write::SimpleFileOptions::default())?;
        zip.write_all(&fs::read(rb.join(&f))?)?;
    }
    let data = zip.finish()?.into_inner();
    let folder = documents.join(FOLDER).join("Backups");
    write_file(&free_name(&folder, &format!("{theme} {}", platform::timestamp()), "zip"), &data)?;
    Ok(())
}

#[derive(Serialize)]
pub struct Backup {
    pub name: String,
    pub theme: String,
}

/// The theme in a backup, by the .cfg in it.
fn theme_in<R: io::Read + io::Seek>(zip: &zip::ZipArchive<R>) -> Option<String> {
    zip.file_names()
        .find_map(|n| n.strip_prefix(".rockbox/themes/")?.strip_suffix(".cfg").filter(|t| valid_name(t)))
        .map(str::to_owned)
}

/// The zips that `backup` made, newest first.
pub fn list_backups(documents: &Path) -> Result<Vec<Backup>, Error> {
    let folder = documents.join(FOLDER).join("Backups");
    let mut found = vec![];
    for name in names(&folder)?.into_iter().filter(|n| n.ends_with(".zip")) {
        let path = folder.join(&name);
        let made = fs::metadata(&path).and_then(|m| m.modified()).ok();
        let theme = fs::File::open(&path).ok().and_then(|f| zip::ZipArchive::new(f).ok()).and_then(|z| theme_in(&z));
        if let Some(theme) = theme {
            found.push((made, Backup { name, theme }));
        }
    }
    found.sort_by(|(a, x), (b, y)| b.cmp(a).then_with(|| y.name.cmp(&x.name)));
    Ok(found.into_iter().map(|(_, b)| b).collect())
}

/// The files in a backup, by their path in .rockbox. The editor puts them back with `save_theme`, which checks every path.
pub fn read_backup(documents: &Path, name: &str) -> Result<BTreeMap<String, Bytes>, Error> {
    let folder = documents.join(FOLDER).join("Backups");
    if !names(&folder)?.iter().any(|n| n == name && n.ends_with(".zip")) {
        return told("This backup can't be found any more.");
    }
    let damaged = || Error::Told("This backup is damaged.".into());
    let mut zip = zip::ZipArchive::new(fs::File::open(folder.join(name))?).map_err(|_| damaged())?;
    let mut out = BTreeMap::new();
    for i in 0..zip.len() {
        let mut file = zip.by_index(i).map_err(|_| damaged())?;
        let Some(path) = file.name().strip_prefix(".rockbox/").filter(|_| file.is_file()).map(str::to_owned) else { continue };
        let mut data = vec![];
        io::copy(&mut file, &mut data).map_err(|_| damaged())?;
        out.insert(path, Bytes(data));
    }
    Ok(out)
}

/// Moves presets and backups over from the folder older versions used. Nothing is replaced, and what can't be moved stays.
pub fn adopt_old_folder(documents: &Path) {
    let (old, new) = (documents.join(OLD_FOLDER), documents.join(FOLDER));
    for part in ["Presets", "Backups"] {
        let (from, to) = (old.join(part), new.join(part));
        let files = names(&from).unwrap_or_default();
        if !files.is_empty() && fs::create_dir_all(&to).is_ok() {
            for name in files.iter().filter(|n| to.join(n).symlink_metadata().is_err()) {
                let _ = fs::rename(from.join(name), to.join(name));
            }
        }
        let _ = fs::remove_dir(&from); // only goes if it is empty
    }
    let _ = fs::remove_dir(&old);
}

/// folder/base.kind, or "base (2).kind" and so on if that is taken.
fn free_name(folder: &Path, base: &str, kind: &str) -> PathBuf {
    let mut path = folder.join(format!("{base}.{kind}"));
    let mut n = 2;
    while path.symlink_metadata().is_ok() {
        path = folder.join(format!("{base} ({n}).{kind}"));
        n += 1;
    }
    path
}

/// A theme as a zip, or a design to share.
pub fn save_file(downloads: &Path, name: &str, data: &Bytes) -> Result<PathBuf, Error> {
    let Some((base, kind)) = name.rsplit_once('.').filter(|(b, k)| valid_name(b) && ["zip", "desktop95"].contains(k)) else {
        return told("That name can't be used.");
    };
    let path = free_name(downloads, base, kind);
    write_file(&path, &data.0)?;
    Ok(path)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn setup(tag: &str) -> (PathBuf, PathBuf) {
        let root = std::env::temp_dir().join(format!("d95-{tag}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        let rb = root.join(".rockbox");
        for f in ["themes/Old.cfg", "wps/Old.sbs", "wps/Old.wps", "wps/Old/icon-files.bmp", "wps/Old/wallpaper.bmp", "themes/other.cfg", "wps/other.wps"] {
            write_file(&rb.join(f), b"old").unwrap();
        }
        (rb, root.join("Documents"))
    }

    fn request(theme: &str, over: bool, files: &[&str]) -> Request {
        let files = files.iter().map(|f| (f.to_string(), Bytes(b"new".to_vec()))).collect();
        Request { theme: theme.into(), over, files, ..Default::default() }
    }

    #[test]
    fn only_own_files_may_be_written() {
        for ok in ["themes/A b.cfg", "wps/A b.sbs", "wps/A b/icon-files.bmp", "wps/A b/popups.d95", "wps/A b/menu.d95", "wps/A b/icon-big-x1.bmp", "fonts/15-Adobe-Helvetica.fnt", "docs/Desktop95-font-notice.txt"] {
            assert!(may_write(ok, "A b"), "{ok}");
        }
        for bad in ["themes/B.cfg", "wps/A b/../x.bmp", "wps/A b/x/y.bmp", "wps/A b/x.d95", "../x", "config.cfg", "fonts/../rockbox.fnt", "wps/A b/..\\x.bmp", "/x"] {
            assert!(!may_write(bad, "A b"), "{bad}");
        }
        assert!(!valid_name("../A") && !valid_name("") && !valid_name("a.b") && !valid_name(" a"));
    }

    #[test]
    fn new_theme_never_replaces_one() {
        let (rb, docs) = setup("new");
        assert!(save_theme(&rb, &docs, &request("OLD", false, &["themes/OLD.cfg"])).is_err());
        assert!(save_theme(&rb, &docs, &request("Other", false, &["themes/Other.cfg"])).is_err());
        save_theme(&rb, &docs, &request("New", false, &["themes/New.cfg", "wps/New.sbs"])).unwrap();
        assert_eq!(fs::read(rb.join("themes/New.cfg")).unwrap(), b"new");
        assert_eq!(fs::read(rb.join("themes/Old.cfg")).unwrap(), b"old");
    }

    #[test]
    fn overwrite_keeps_a_backup_and_spares_other_themes() {
        let (rb, docs) = setup("over");
        assert!(save_theme(&rb, &docs, &request("other", true, &["themes/other.cfg"])).is_err());
        save_theme(&rb, &docs, &request("Old", true, &["themes/Old.cfg"])).unwrap();
        assert_eq!(fs::read(rb.join("themes/Old.cfg")).unwrap(), b"new");
        let dir = docs.join("Desktop95/Backups");
        let kept = names(&dir).unwrap();
        assert_eq!(kept.len(), 1);
        let mut zip = zip::ZipArchive::new(fs::File::open(dir.join(&kept[0])).unwrap()).unwrap();
        assert_eq!(zip.len(), 5);
        assert_eq!(io::read_to_string(zip.by_name(".rockbox/themes/Old.cfg").unwrap()).unwrap(), "old");
    }

    #[test]
    fn a_backup_can_be_read_again() {
        let (rb, docs) = setup("restore");
        assert!(list_backups(&docs).unwrap().is_empty());
        write_file(&rb.join("wps/Old/mine.txt"), b"mine").unwrap();
        delete_theme(&rb, &docs, "Old").unwrap();
        assert!(!rb.join("themes/Old.cfg").exists());
        let dir = docs.join("Desktop95/Backups");
        fs::write(dir.join("broken.zip"), b"x").unwrap();
        fs::write(dir.join("notes.txt"), b"x").unwrap();
        let have = list_backups(&docs).unwrap();
        assert_eq!(have.iter().map(|b| b.theme.as_str()).collect::<Vec<_>>(), ["Old"]);
        let mut files = read_backup(&docs, &have[0].name).unwrap();
        assert_eq!(files.len(), 6);
        assert_eq!(files.remove("wps/Old/mine.txt").unwrap().0, b"mine");
        for bad in ["../Backups/broken.zip", "notes.txt", "broken.zip", "none.zip"] {
            assert!(read_backup(&docs, bad).is_err(), "{bad}");
        }
        save_theme(&rb, &docs, &Request { theme: "Old".into(), files, ..Default::default() }).unwrap();
        assert!(is_ours(&rb, "Old"));
        assert_eq!(fs::read(rb.join("wps/Old/wallpaper.bmp")).unwrap(), b"old");
    }

    #[test]
    fn files_get_a_free_name() {
        let (_, docs) = setup("file");
        let save = |name: &str| save_file(&docs, name, &Bytes(b"x".to_vec())).map(|p| p.file_name().unwrap().to_str().unwrap().to_owned());
        assert_eq!(save("Night Hills.desktop95").unwrap(), "Night Hills.desktop95");
        assert_eq!(save("Night Hills.desktop95").unwrap(), "Night Hills (2).desktop95");
        assert_eq!(save("Night Hills-theme.zip").unwrap(), "Night Hills-theme.zip");
        for bad in ["a.exe", "../a.zip", "a", ".zip"] {
            assert!(save(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn the_editor_knows_its_version() {
        assert!(include_str!("../../core/app.js").contains(&format!("const VERSION=\"{}\"", env!("CARGO_PKG_VERSION"))));
    }

    #[test]
    fn themes_are_copied_renamed_and_deleted() {
        let (rb, docs) = setup("manage");
        let cfg = |n: &str| format!("# {n}\nwps: /.rockbox/wps/{n}.wps\nsbs: /.rockbox/wps/{n}.sbs\n");
        assert!(copy_theme(&rb, "Old", "New").is_err()); // its .cfg says nothing about its skins
        assert!(!rb.join("wps/New.sbs").exists());
        fs::write(rb.join("themes/Old.cfg"), cfg("Old")).unwrap();
        for (from, to) in [("other", "New"), ("Old", "../New"), ("Old", "OLD"), ("Old", "Other"), ("Gone", "New")] {
            assert!(copy_theme(&rb, from, to).is_err(), "{from} to {to}");
        }
        copy_theme(&rb, "Old", "New").unwrap();
        assert!(is_ours(&rb, "Old") && is_ours(&rb, "New"));
        let text = fs::read_to_string(rb.join("themes/New.cfg")).unwrap();
        assert!(text.contains("wps/New.wps") && text.contains("wps/New.sbs") && !text.contains("wps/Old"));
        fs::write(rb.join("config.cfg"), "volume: -4\r\nsbs: /.rockbox/wps/New.sbs\r\n").unwrap();
        assert_eq!(list_themes(&rb).unwrap().used.as_deref(), Some("New"));

        rename_theme(&rb, "New", "Newer").unwrap();
        assert!(is_ours(&rb, "Newer") && !rb.join("wps/New").exists() && !rb.join("wps/New.sbs").exists() && !rb.join("themes/New.cfg").exists());

        assert!(delete_theme(&rb, &docs, "other").is_err() && rb.join("themes/other.cfg").exists());
        delete_theme(&rb, &docs, "Newer").unwrap();
        assert_eq!(list_themes(&rb).unwrap().all.into_iter().collect::<Vec<_>>(), ["Old", "other"]);
        assert_eq!(names(&docs.join("Desktop95/Backups")).unwrap().len(), 1);

        fs::remove_dir_all(&docs).unwrap();
        fs::write(&docs, b"a file where the folder should be").unwrap();
        assert!(delete_theme(&rb, &docs, "Old").is_err() && is_ours(&rb, "Old"));
    }

    #[test]
    fn presets_and_backups_of_older_versions_move_over() {
        let (_, docs) = setup("adopt");
        adopt_old_folder(&docs);
        assert!(!docs.join(FOLDER).exists());
        let (old, new) = (docs.join(OLD_FOLDER), docs.join(FOLDER));
        for (f, text) in [("Presets/A.json", "a"), ("Presets/B.json", "old b"), ("Backups/x.zip", "x")] {
            write_file(&old.join(f), text.as_bytes()).unwrap();
        }
        write_file(&new.join("Presets/B.json"), b"new b").unwrap();
        adopt_old_folder(&docs);
        let read = |p: PathBuf| fs::read_to_string(p).unwrap();
        assert_eq!(read(new.join("Presets/A.json")), "a");
        assert_eq!(read(new.join("Presets/B.json")), "new b");
        assert_eq!(read(old.join("Presets/B.json")), "old b");
        assert_eq!(read(new.join("Backups/x.zip")), "x");
        assert!(!old.join("Backups").exists());
    }

    #[test]
    fn no_backup_means_no_overwrite() {
        let (rb, docs) = setup("nobackup");
        fs::write(&docs, b"a file where the folder should be").unwrap();
        assert!(save_theme(&rb, &docs, &request("Old", true, &["themes/Old.cfg"])).is_err());
        assert_eq!(fs::read(rb.join("themes/Old.cfg")).unwrap(), b"old");
    }

    /// Every place where the app could be closed while it saves over a theme: the iPod has the whole old theme or the whole new one.
    #[test]
    fn a_save_that_is_cut_off_leaves_a_whole_theme() {
        let whole = |rb: &Path| -> String {
            let read = |f: &str| fs::read_to_string(rb.join(f)).unwrap();
            let all = ["themes/Old.cfg", "wps/Old.sbs", "wps/Old.wps", "wps/Old/icon-files.bmp", "wps/Old/wallpaper.bmp"].map(read);
            assert!(all.iter().all(|t| *t == all[0]), "{all:?}");
            assert_eq!(read("wps/Old/mine.txt"), "mine");
            assert!(!rb.join(STAGE).exists() && !rb.join(OLD).exists());
            all[0].clone()
        };
        let staged = ["pictures/icon-files.bmp", "pictures/wallpaper.bmp", "sbs", "wps", "cfg", READY];
        // Cut off while the new one is being written: the old one is untouched and the rest is cleared away.
        for n in 0..staged.len() {
            let (rb, _) = setup(&format!("cut{n}"));
            write_file(&rb.join("wps/Old/mine.txt"), b"mine").unwrap();
            for f in &staged[..n] {
                write_file(&rb.join(STAGE).join(f), b"new").unwrap();
            }
            list_themes(&rb).unwrap();
            assert_eq!(whole(&rb), "old");
            fs::remove_dir_all(rb.parent().unwrap()).unwrap();
        }
        // Cut off after any of the moves: the next look at the iPod finishes the new one.
        for n in 0..6 {
            let (rb, _) = setup(&format!("move{n}"));
            write_file(&rb.join("wps/Old/mine.txt"), b"mine").unwrap();
            for f in &staged {
                write_file(&rb.join(STAGE).join(f), if *f == READY { b"Old" } else { b"new" }).unwrap();
            }
            let stage = rb.join(STAGE);
            let moves = [
                (rb.join("wps/Old"), rb.join(OLD)),
                (stage.join("pictures"), rb.join("wps/Old")),
                (stage.join("sbs"), rb.join("wps/Old.sbs")),
                (stage.join("wps"), rb.join("wps/Old.wps")),
                (stage.join("cfg"), rb.join("themes/Old.cfg")),
            ];
            for (from, to) in &moves[..n] {
                fs::rename(from, to).unwrap();
            }
            list_themes(&rb).unwrap();
            assert_eq!(whole(&rb), "new", "after {n} moves");
            fs::remove_dir_all(rb.parent().unwrap()).unwrap();
        }
    }
}
