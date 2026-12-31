//! Designs and icon packs kept in the app: one file each in Documents\\Desktop95\\Presets and Icon packs.
//! The design being worked on is kept the same way, in Draft.

use crate::platform;
use crate::store::{names, told, valid_name, write_file, Error, FOLDER};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Serialize)]
pub struct Preset {
    pub name: String,
    /// A small picture of the design, as a data: address.
    pub thumb: String,
}

pub fn folder(kind: &str) -> PathBuf {
    platform::user_folder(platform::Folder::Documents).join(FOLDER).join(match kind {
        "packs" => "Icon packs",
        "draft" => "Draft",
        _ => "Presets",
    })
}

fn file(dir: &Path, name: &str) -> Result<PathBuf, Error> {
    if !valid_name(name) {
        return told("That preset name can't be used.");
    }
    Ok(dir.join(format!("{name}.json")))
}

pub fn list(dir: &Path) -> Result<Vec<Preset>, Error> {
    #[derive(Deserialize)]
    struct Head {
        thumb: String,
    }
    let mut found = Vec::new();
    for entry in names(dir)? {
        let Some(name) = entry.strip_suffix(".json").filter(|n| valid_name(n)) else { continue };
        let head = fs::read(dir.join(&entry)).ok().and_then(|d| serde_json::from_slice::<Head>(&d).ok());
        found.push(Preset { name: name.into(), thumb: head.map(|h| h.thumb).unwrap_or_default() });
    }
    found.sort_by_key(|p| p.name.to_lowercase());
    Ok(found)
}

pub fn read(dir: &Path, name: &str) -> Result<Value, Error> {
    let data = fs::read(file(dir, name)?).map_err(|_| Error::Told("This preset can't be found any more.".into()))?;
    serde_json::from_slice(&data).map_err(|_| Error::Told("This preset is damaged.".into()))
}

/// Written next to the old one first, so a full disk can't destroy a preset that was fine.
pub fn keep(dir: &Path, name: &str, preset: &Value) -> Result<(), Error> {
    let path = file(dir, name)?;
    let fresh = path.with_extension("tmp");
    write_file(&fresh, preset.to_string().as_bytes())?;
    Ok(fs::rename(&fresh, &path)?)
}

pub fn delete(dir: &Path, name: &str) -> Result<(), Error> {
    Ok(fs::remove_file(file(dir, name)?)?)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn presets_are_kept_replaced_and_deleted() {
        let dir = std::env::temp_dir().join(format!("d95-presets-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        assert!(list(&dir).unwrap().is_empty());
        keep(&dir, "Night Hills", &json!({"thumb": "a", "design": {"mono": 1}})).unwrap();
        keep(&dir, "Night Hills", &json!({"thumb": "b", "design": {"mono": 2}})).unwrap();
        keep(&dir, "alpha", &json!({"thumb": "c", "design": {}})).unwrap();
        fs::write(dir.join("Broken.json"), "{").unwrap();
        fs::write(dir.join("notes.txt"), "x").unwrap();
        let have: Vec<_> = list(&dir).unwrap().into_iter().map(|p| (p.name, p.thumb)).collect();
        assert_eq!(have, [("alpha", "c"), ("Broken", ""), ("Night Hills", "b")].map(|(a, b)| (a.to_string(), b.to_string())));
        assert_eq!(read(&dir, "Night Hills").unwrap()["design"]["mono"], 2);
        assert!(read(&dir, "Broken").is_err() && read(&dir, "None").is_err());
        assert!(keep(&dir, "../x", &json!({})).is_err() && delete(&dir, "..").is_err());
        delete(&dir, "Night Hills").unwrap();
        assert_eq!(list(&dir).unwrap().len(), 2);
    }
}
