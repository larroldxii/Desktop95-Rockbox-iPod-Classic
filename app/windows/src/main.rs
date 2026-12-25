//! Desktop95 for Windows: shows the shared editor (../core) in a window and gives it access to the iPod.
#![windows_subsystem = "windows"]

mod check;
mod link;
mod platform;
mod presets;
mod server;
mod startup;
mod store;
#[cfg(windows)]
mod webview2;

use std::time::Duration;

fn main() {
    store::adopt_old_folder(&platform::user_folder(platform::Folder::Documents));
    let app = match server::start() {
        Ok(app) => app,
        Err(e) => return platform::show_error(&format!("The app could not start: {e}")),
    };
    if std::env::args().nth(1).as_deref() == Some("--serve") {
        // for testing: no window
        println!("{}", app.url);
        loop {
            std::thread::park();
        }
    }
    if platform::show_window(&app.url) {
        return;
    }
    // No WebView2 on this PC: use a browser window, and stop when it has been closed.
    if platform::open_browser(&app.url).is_err() {
        return platform::show_error("The app needs Microsoft Edge or another browser to show its window.");
    }
    while app.idle() < Duration::from_secs(150) {
        std::thread::sleep(Duration::from_secs(5));
    }
}
