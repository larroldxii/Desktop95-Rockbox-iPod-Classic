//! A small web server that only this PC can reach. It serves the editor and answers its requests.

use crate::{check, link, platform, presets, startup, store};
use serde_json::{json, Value};
use std::error::Error;
use std::io::Read;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tiny_http::{Header, Method, Request, Response, Server};

const LIMIT: u64 = 32 << 20;

pub struct App {
    pub url: String,
    last: Arc<Mutex<Instant>>,
}

impl App {
    /// Time since the editor was last heard from.
    pub fn idle(&self) -> Duration {
        self.last.lock().unwrap().elapsed()
    }
}

pub fn start() -> Result<App, Box<dyn Error + Send + Sync>> {
    let mut key = [0u8; 16];
    getrandom::fill(&mut key).map_err(|e| e.to_string())?;
    let token: String = key.iter().map(|b| format!("{b:02x}")).collect();
    let server = Arc::new(Server::http("127.0.0.1:0")?);
    let host = server.server_addr().to_string();
    let last = Arc::new(Mutex::new(Instant::now()));
    let url = format!("http://{host}/?t={token}");
    for _ in 0..3 {
        let (server, host, token, last) = (server.clone(), host.clone(), token.clone(), last.clone());
        std::thread::spawn(move || loop {
            if let Ok(request) = server.recv() {
                serve(request, &host, &token, &last);
            }
        });
    }
    Ok(App { url, last })
}

fn asset(path: &str) -> Option<(&'static str, &'static [u8])> {
    Some(match path {
        "/" | "/index.html" => ("text/html; charset=utf-8", include_bytes!("../../core/index.html")),
        "/style.css" => ("text/css; charset=utf-8", include_bytes!("../../core/style.css")),
        "/template.js" => ("text/javascript; charset=utf-8", include_bytes!("../../core/template.js")),
        "/host.js" => ("text/javascript; charset=utf-8", include_bytes!("../../core/host.js")),
        "/app.js" => ("text/javascript; charset=utf-8", include_bytes!("../../core/app.js")),
        "/app-icon.png" => ("image/png", include_bytes!("../../core/app-icon.png")),
        _ => return None,
    })
}

fn send(request: Request, status: u16, kind: &str, body: Vec<u8>) {
    let header = |k: &str, v: &str| Header::from_bytes(k, v).expect("plain ASCII header");
    let answer = Response::from_data(body)
        .with_status_code(status)
        .with_header(header("Content-Type", kind))
        .with_header(header("Cache-Control", "no-store"));
    let _ = request.respond(answer); // the window may be gone already
}

fn serve(mut request: Request, host: &str, token: &str, last: &Mutex<Instant>) {
    let sent = |name: &'static str| {
        request.headers().iter().find(|h| h.field.equiv(name)).map(|h| h.value.as_str().to_owned())
    };
    if sent("Host").as_deref() != Some(host) {
        return send(request, 403, "text/plain", b"wrong host".to_vec());
    }
    let path = request.url().split('?').next().unwrap_or("").to_owned();
    let Some(method) = path.strip_prefix("/api/") else {
        return match asset(&path) {
            Some((kind, body)) => send(request, 200, kind, body.to_vec()),
            None => send(request, 404, "text/plain", b"not found".to_vec()),
        };
    };
    if *request.method() != Method::Post || sent("X-Token").as_deref() != Some(token) {
        return send(request, 403, "text/plain", b"not allowed".to_vec());
    }
    *last.lock().unwrap() = Instant::now();
    let mut body = Vec::new();
    let result = match request.as_reader().take(LIMIT).read_to_end(&mut body) {
        Ok(_) => api(method, &body),
        Err(e) => Err(e.into()),
    };
    let (status, value) = match result {
        Ok(v) => (200, v),
        Err(e) => (400, json!({ "error": e.to_string() })),
    };
    send(request, status, "application/json", value.to_string().into_bytes());
}

/// Where new versions come out.
const RELEASES: &str = "https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest";

fn api(method: &str, body: &[u8]) -> Result<Value, store::Error> {
    let q: store::Request = serde_json::from_slice(body).map_err(|e| store::Error::Told(e.to_string()))?;
    let value = match method {
        "ping" => return Ok(json!(true)),
        "find" => serde_json::to_value(platform::find_devices()),
        "check" => serde_json::to_value(check::run()),
        "themes" => serde_json::to_value(store::list_themes(&store::rockbox(&q.dev)?)?),
        "read" => serde_json::to_value(store::read_theme(&store::rockbox(&q.dev)?, &q.theme)?),
        "save" => {
            store::save_theme(&store::rockbox(&q.dev)?, &platform::user_folder(platform::Folder::Documents), &q)?;
            return Ok(json!(true));
        }
        "copy-theme" => {
            store::copy_theme(&store::rockbox(&q.dev)?, &q.theme, &q.name)?;
            return Ok(json!(true));
        }
        "rename-theme" => {
            store::rename_theme(&store::rockbox(&q.dev)?, &q.theme, &q.name)?;
            return Ok(json!(true));
        }
        "drop-theme" => {
            store::delete_theme(&store::rockbox(&q.dev)?, &platform::user_folder(platform::Folder::Documents), &q.theme)?;
            return Ok(json!(true));
        }
        "backups" => serde_json::to_value(store::list_backups(&platform::user_folder(platform::Folder::Documents))?),
        "backup" => serde_json::to_value(store::read_backup(&platform::user_folder(platform::Folder::Documents), &q.name)?),
        "file" => serde_json::to_value(store::save_file(&platform::user_folder(platform::Folder::Downloads), &q.name, &q.data)?),
        "builds" => serde_json::to_value(startup::builds()),
        "startup" => serde_json::to_value(startup::read(&store::rockbox(&q.dev)?)?),
        "keep-startup" => {
            startup::write(&store::rockbox(&q.dev)?, &q.data.0)?;
            return Ok(json!(true));
        }
        "open-link" => {
            let Some(url) = check::link(&q.name) else { return Err(store::Error::Told("unknown page".into())) };
            platform::open_link(url)?;
            return Ok(json!(true));
        }
        "open-releases" => {
            platform::open_link(RELEASES)?;
            return Ok(json!(true));
        }
        "fetch" => serde_json::to_value(store::Bytes(link::fetch(&q.url)?)),
        "presets" => serde_json::to_value(presets::list(&presets::folder(&q.kind))?),
        "preset" => return presets::read(&presets::folder(&q.kind), &q.name),
        "keep-preset" => {
            presets::keep(&presets::folder(&q.kind), &q.name, &q.preset)?;
            return Ok(json!(true));
        }
        "drop-preset" => {
            presets::delete(&presets::folder(&q.kind), &q.name)?;
            return Ok(json!(true));
        }
        _ => return Err(store::Error::Told("unknown request".into())),
    };
    value.map_err(|e| store::Error::Told(e.to_string()))
}
