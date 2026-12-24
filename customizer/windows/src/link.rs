//! Downloads the picture behind a link the user pasted.

use crate::store::{told, Error};
use std::time::Duration;
use ureq::tls::{RootCerts, TlsConfig, TlsProvider};

const LIMIT: u64 = 20 << 20;

pub fn fetch(url: &str) -> Result<Vec<u8>, Error> {
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return told("That isn't a link to a website. It should start with https://");
    }
    // Windows' own TLS and certificates, so the app trusts what the PC trusts.
    let tls = TlsConfig::builder().provider(TlsProvider::NativeTls).root_certs(RootCerts::PlatformVerifier).build();
    let agent = ureq::Agent::config_builder()
        .tls_config(tls)
        .timeout_global(Some(Duration::from_secs(30)))
        .user_agent("Mozilla/5.0 (compatible; Desktop95-Customizer)")
        .build()
        .new_agent();
    let answer = agent.get(url).header("Accept", "image/*,*/*;q=0.5").call();
    let mut answer = answer.map_err(|e| Error::Told(explain(&e)))?;
    let kind = answer.headers().get("content-type").and_then(|v| v.to_str().ok()).unwrap_or("").to_ascii_lowercase();
    if kind.starts_with("text/html") {
        return told("That link opens a web page, not a picture. Copy the address of the picture itself.");
    }
    answer.body_mut().with_config().limit(LIMIT).read_to_vec().map_err(|e| Error::Told(explain(&e)))
}

fn explain(e: &ureq::Error) -> String {
    use ureq::Error::*;
    match e {
        StatusCode(404 | 410) => "There is no picture at that link any more.".into(),
        StatusCode(code) => format!("The website refused to give the picture ({code}). Save the picture and use Choose picture instead."),
        BodyExceedsLimit(_) => "That picture is too big. The limit is 20 MB.".into(),
        Timeout(_) => "The website took too long to answer. Try again.".into(),
        HostNotFound => "That website can't be found. Check the link and your internet connection.".into(),
        _ => format!("The picture couldn't be downloaded. Check the link and your internet connection. ({e})"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::thread;

    /// A small website: /pic is a picture, /moved leads to it, /page is a web page, /big is too much.
    fn site() -> String {
        let server = tiny_http::Server::http("127.0.0.1:0").unwrap();
        let url = format!("http://{}", server.server_addr());
        thread::spawn(move || {
            for request in server.incoming_requests() {
                let header = |k: &str, v: &str| tiny_http::Header::from_bytes(k, v).unwrap();
                let (code, head, body) = match request.url() {
                    "/pic" => (200, header("Content-Type", "image/png"), b"picture".to_vec()),
                    "/moved" => (302, header("Location", "/pic"), vec![]),
                    "/page" => (200, header("Content-Type", "text/html; charset=utf-8"), b"<html>".to_vec()),
                    "/big" => (200, header("Content-Type", "image/png"), vec![0; LIMIT as usize + 1]),
                    _ => (404, header("Content-Type", "text/plain"), vec![]),
                };
                let _ = request.respond(tiny_http::Response::from_data(body).with_status_code(code).with_header(head));
            }
        });
        url
    }

    #[test]
    fn only_pictures_come_back() {
        let site = site();
        assert_eq!(fetch(&format!("{site}/pic")).unwrap(), b"picture");
        assert_eq!(fetch(&format!("{site}/moved")).unwrap(), b"picture");
        for (path, says) in [("page", "web page"), ("gone", "no picture"), ("big", "too big")] {
            let error = fetch(&format!("{site}/{path}")).unwrap_err().to_string();
            assert!(error.contains(says), "{path}: {error}");
        }
        assert!(fetch("file:///etc/passwd").is_err());
    }
}
