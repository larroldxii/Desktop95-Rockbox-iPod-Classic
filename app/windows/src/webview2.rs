//! Finds Microsoft's WebView2 loader without needing its DLL next to the .exe.
//!
//! The MinGW build of the webview2 crates imports WebView2Loader.dll, and Windows would refuse to start an .exe
//! that has no such file beside it. So Microsoft's DLL travels inside the .exe, is unpacked to the app's data folder,
//! and the two functions wry needs from it are defined here and passed on.

use crate::platform::{data_folder, wide};
use std::ffi::c_void;
use std::sync::OnceLock;
use std::{fs, mem, process, ptr};
use windows_sys::Win32::Foundation::HMODULE;
use windows_sys::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};

const DLL: &[u8] = include_bytes!("../webview2/WebView2Loader.dll");
const E_FAIL: i32 = 0x8000_4005_u32 as i32;

type Create = unsafe extern "system" fn(*const u16, *const u16, *mut c_void, *mut c_void) -> i32;
type Version = unsafe extern "system" fn(*const u16, *mut *mut u16) -> i32;

struct Loader {
    create: Create,
    version: Version,
}

static LOADER: OnceLock<Option<Loader>> = OnceLock::new();

/// Unpacks and loads the DLL. Returns false if that isn't possible.
pub fn prepare() -> bool {
    LOADER.get_or_init(load).is_some()
}

fn load() -> Option<Loader> {
    let folder = data_folder();
    let path = folder.join("WebView2Loader.dll");
    if !fs::read(&path).is_ok_and(|have| have == DLL) {
        fs::create_dir_all(&folder).ok()?;
        let fresh = folder.join(format!("WebView2Loader-{}.tmp", process::id()));
        fs::write(&fresh, DLL).ok()?;
        fs::rename(&fresh, &path).ok()?;
    }
    // SAFETY: the DLL is Microsoft's, just compared byte for byte, and these are its documented signatures.
    unsafe {
        let dll: HMODULE = LoadLibraryW(wide(path.to_str()?).as_ptr());
        if dll.is_null() {
            return None;
        }
        let create = GetProcAddress(dll, c"CreateCoreWebView2EnvironmentWithOptions".as_ptr().cast())?;
        let version = GetProcAddress(dll, c"GetAvailableCoreWebView2BrowserVersionString".as_ptr().cast())?;
        Some(Loader { create: mem::transmute::<_, Create>(create), version: mem::transmute::<_, Version>(version) })
    }
}

/// # Safety
/// Same contract as Microsoft's function of this name.
#[no_mangle]
pub unsafe extern "system" fn CreateCoreWebView2EnvironmentWithOptions(
    browser: *const u16,
    data: *const u16,
    options: *mut c_void,
    done: *mut c_void,
) -> i32 {
    match LOADER.get_or_init(load) {
        Some(l) => (l.create)(browser, data, options, done),
        None => E_FAIL,
    }
}

/// # Safety
/// Same contract as Microsoft's function of this name.
#[no_mangle]
pub unsafe extern "system" fn GetAvailableCoreWebView2BrowserVersionString(browser: *const u16, version: *mut *mut u16) -> i32 {
    match LOADER.get_or_init(load) {
        Some(l) => (l.version)(browser, version),
        None => {
            *version = ptr::null_mut();
            E_FAIL
        }
    }
}
