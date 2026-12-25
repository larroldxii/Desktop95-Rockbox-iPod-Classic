//! What the app needs from the computer: a window, the connected players and the user's folders.

use serde::Serialize;
use std::path::Path;

#[derive(Serialize)]
pub struct Device {
    pub id: String,
    pub label: String,
}

/// A connected iPod, with or without Rockbox.
pub struct Drive {
    pub id: String,
    pub label: String,
    /// The file system, such as "FAT32", or empty if unknown.
    pub format: String,
    pub read_only: bool,
}

/// Drives with Rockbox on them.
pub fn find_devices() -> Vec<Device> {
    let with_rockbox = drives().0.into_iter().filter(|d| Path::new(&d.id).join(".rockbox").is_dir());
    with_rockbox.map(|d| Device { id: d.id, label: d.label }).collect()
}

/// Rockbox's folder, or the one Apple's own firmware keeps the music in.
fn is_ipod(root: &Path) -> bool {
    [".rockbox", "iPod_Control"].iter().any(|dir| root.join(dir).is_dir())
}

#[derive(Clone, Copy)]
pub enum Folder {
    Documents,
    Downloads,
}

pub use imp::*;

#[cfg(windows)]
mod imp {
    use super::{is_ipod, Drive, Folder};
    use std::path::{Path, PathBuf};
    use std::process::Command;
    use std::{env, io, ptr};
    use windows_sys::Win32::Foundation::{ERROR_UNRECOGNIZED_VOLUME, SYSTEMTIME};
    use windows_sys::Win32::System::SystemServices::FILE_READ_ONLY_VOLUME;
    use windows_sys::Win32::Storage::FileSystem::{GetDriveTypeW, GetLogicalDrives, GetVolumeInformationW};
    use windows_sys::Win32::System::Com::{CoInitializeEx, CoTaskMemFree, CoUninitialize, COINIT_APARTMENTTHREADED};
    use windows_sys::Win32::System::Diagnostics::Debug::{SetErrorMode, SEM_FAILCRITICALERRORS};
    use windows_sys::Win32::System::SystemInformation::GetLocalTime;
    use windows_sys::Win32::UI::Shell::{FOLDERID_Documents, FOLDERID_Downloads, SHGetKnownFolderPath, ShellExecuteW};
    use windows_sys::Win32::UI::WindowsAndMessaging::{MessageBoxW, MB_ICONERROR, SW_SHOWNORMAL};

    const DRIVE_REMOVABLE: u32 = 2;
    const DRIVE_FIXED: u32 = 3;

    pub fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain([0]).collect()
    }

    fn from_wide(s: &[u16]) -> String {
        String::from_utf16_lossy(&s[..s.iter().position(|c| *c == 0).unwrap_or(s.len())])
    }

    /// Returns false if this PC can't show the window. Otherwise returns only once the window is closed.
    pub fn show_window(url: &str) -> bool {
        use tao::event::{Event, WindowEvent};
        use tao::event_loop::{ControlFlow, EventLoopBuilder};
        use tao::platform::run_return::EventLoopExtRunReturn;
        use tao::platform::windows::IconExtWindows;
        use tao::window::{Icon, WindowBuilder};

        if !crate::webview2::prepare() || wry::webview_version().is_err() {
            return false;
        }
        let mut events = EventLoopBuilder::new().build();
        let window = WindowBuilder::new()
            .with_title("Desktop95")
            .with_inner_size(tao::dpi::LogicalSize::new(1104.0, 720.0))
            .with_min_inner_size(tao::dpi::LogicalSize::new(420.0, 520.0))
            .with_window_icon(Icon::from_resource(1, None).ok())
            .build(&events);
        let Ok(window) = window else { return false };
        let mut context = wry::WebContext::new(Some(data_folder()));
        let home = url.split('?').next().unwrap_or(url).to_owned();
        let view = wry::WebViewBuilder::new_with_web_context(&mut context)
            .with_url(url)
            .with_navigation_handler(move |to| to.starts_with(&home))
            .build(&window);
        let Ok(_view) = view else { return false };
        events.run_return(|event, _, flow| {
            *flow = ControlFlow::Wait;
            if let Event::WindowEvent { event: WindowEvent::CloseRequested, .. } = event {
                *flow = ControlFlow::Exit;
            }
        });
        true
    }

    pub fn data_folder() -> PathBuf {
        env::var_os("LOCALAPPDATA").map(PathBuf::from).unwrap_or_else(env::temp_dir).join("Desktop95")
    }

    pub fn open_browser(url: &str) -> io::Result<()> {
        for v in ["ProgramFiles(x86)", "ProgramFiles"] {
            let edge = Path::new(&env::var_os(v).unwrap_or_default()).join(r"Microsoft\Edge\Application\msedge.exe");
            if edge.is_file() {
                return Command::new(edge).arg(format!("--app={url}")).arg("--window-size=1120,760").spawn().map(drop);
            }
        }
        open_link(url)
    }

    /// In the browser the user normally uses.
    pub fn open_link(url: &str) -> io::Result<()> {
        // SAFETY: the strings end in 0 and outlive the call, and the rest may be null.
        let done = unsafe {
            let com = CoInitializeEx(ptr::null(), COINIT_APARTMENTTHREADED as u32) >= 0;
            let done = ShellExecuteW(ptr::null_mut(), wide("open").as_ptr(), wide(url).as_ptr(), ptr::null(), ptr::null(), SW_SHOWNORMAL);
            if com {
                CoUninitialize();
            }
            done as usize
        };
        // Up to 32 means an error.
        if done > 32 { Ok(()) } else { Err(io::Error::other("Windows couldn't open the browser.")) }
    }

    pub fn show_error(s: &str) {
        // SAFETY: both strings end in 0 and outlive the call.
        unsafe { MessageBoxW(ptr::null_mut(), wide(s).as_ptr(), wide("Desktop95").as_ptr(), MB_ICONERROR) };
    }

    /// The connected iPods, and whether there is also a removable drive that Windows can't read.
    pub fn drives() -> (Vec<Drive>, bool) {
        // SAFETY: no pointers. Stops "insert a disk" pop-ups for empty card readers.
        let letters = unsafe {
            SetErrorMode(SEM_FAILCRITICALERRORS);
            GetLogicalDrives()
        };
        let (mut found, mut unreadable) = (vec![], false);
        for i in (2..26u8).filter(|i| letters >> i & 1 == 1) {
            let letter = (b'A' + i) as char;
            let root = format!("{letter}:\\");
            let path = wide(&root);
            // SAFETY: the path ends in 0.
            let kind = unsafe { GetDriveTypeW(path.as_ptr()) };
            if ![DRIVE_REMOVABLE, DRIVE_FIXED].contains(&kind) {
                continue;
            }
            let (mut name, mut format, mut flags) = ([0u16; 64], [0u16; 64], 0u32);
            // SAFETY: the path ends in 0, the buffers are passed with their lengths, and the rest may be null.
            let ok = unsafe {
                GetVolumeInformationW(path.as_ptr(), name.as_mut_ptr(), name.len() as u32, ptr::null_mut(), ptr::null_mut(), &mut flags, format.as_mut_ptr(), format.len() as u32)
            } != 0;
            let error = io::Error::last_os_error().raw_os_error();
            if !ok && kind == DRIVE_REMOVABLE && error == Some(ERROR_UNRECOGNIZED_VOLUME as i32) {
                unreadable = true;
            }
            if !is_ipod(Path::new(&root)) {
                continue;
            }
            let name = if ok { from_wide(&name) } else { String::new() };
            let name = if name.is_empty() { "iPod" } else { &name };
            found.push(Drive {
                label: format!("{name} ({letter}:)"),
                id: root,
                format: if ok { from_wide(&format) } else { String::new() },
                read_only: ok && flags & FILE_READ_ONLY_VOLUME != 0,
            });
        }
        (found, unreadable)
    }

    pub fn user_folder(folder: Folder) -> PathBuf {
        let (id, name) = match folder {
            Folder::Documents => (FOLDERID_Documents, "Documents"),
            Folder::Downloads => (FOLDERID_Downloads, "Downloads"),
        };
        let mut p: *mut u16 = ptr::null_mut();
        // SAFETY: on success Windows returns a string ending in 0. It is copied, then freed as documented.
        unsafe {
            let ok = SHGetKnownFolderPath(&id, 0, ptr::null_mut(), &mut p) == 0 && !p.is_null();
            let found = ok.then(|| {
                let len = (0..).take_while(|i| *p.add(*i) != 0).count();
                PathBuf::from(<std::ffi::OsString as std::os::windows::ffi::OsStringExt>::from_wide(std::slice::from_raw_parts(p, len)))
            });
            CoTaskMemFree(p as _);
            found
        }
        .unwrap_or_else(|| PathBuf::from(env::var_os("USERPROFILE").unwrap_or_default()).join(name))
    }

    /// Local time for file names, such as "2026-12-24 143500".
    pub fn timestamp() -> String {
        // SAFETY: SYSTEMTIME is plain numbers, and the call fills it in.
        let t = unsafe {
            let mut t: SYSTEMTIME = std::mem::zeroed();
            GetLocalTime(&mut t);
            t
        };
        format!("{:04}-{:02}-{:02} {:02}{:02}{:02}", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond)
    }
}

/// Stand-ins so the editor and the file handling can be tested away from Windows.
/// D95_IPOD is a folder that plays the iPod, D95_HOME one that holds Documents and Downloads.
#[cfg(not(windows))]
mod imp {
    use super::{is_ipod, Drive, Folder};
    use std::path::{Path, PathBuf};
    use std::{env, io};

    pub fn show_window(_: &str) -> bool {
        false
    }

    pub fn open_browser(_: &str) -> io::Result<()> {
        Err(io::Error::other("start with --serve"))
    }

    pub fn open_link(_: &str) -> io::Result<()> {
        Ok(())
    }

    pub fn show_error(s: &str) {
        eprintln!("{s}");
    }

    pub fn drives() -> (Vec<Drive>, bool) {
        let there = env::var("D95_IPOD").ok().filter(|d| is_ipod(Path::new(d)));
        let drive = |id| Drive { id, label: "Test iPod".into(), format: "FAT32".into(), read_only: false };
        (there.into_iter().map(drive).collect(), false)
    }

    pub fn user_folder(folder: Folder) -> PathBuf {
        let name = match folder {
            Folder::Documents => "Documents",
            Folder::Downloads => "Downloads",
        };
        PathBuf::from(env::var_os("D95_HOME").unwrap_or_default()).join(name)
    }

    pub fn timestamp() -> String {
        let t = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default();
        t.as_secs().to_string()
    }
}
