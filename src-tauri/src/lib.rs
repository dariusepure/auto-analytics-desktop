mod car_specs;

use std::fs;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::path::PathBuf;
use std::time::{Duration, Instant};
use serde::{Deserialize, Serialize};
use tauri::Manager;
use tauri_plugin_opener::OpenerExt;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct FirebaseConfigPayload {
    api_key: String,
    auth_domain: String,
    project_id: String,
    app_id: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct GoogleAuthResult {
    id_token: String,
    access_token: Option<String>,
}

fn build_auth_html(cfg: &FirebaseConfigPayload) -> String {
    let config_json = serde_json::json!({
        "apiKey": cfg.api_key,
        "authDomain": cfg.auth_domain,
        "projectId": cfg.project_id,
        "appId": cfg.app_id,
    })
    .to_string();

    format!(
        r#"<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Auto Analytics - Google Sign-In</title>
  <style>
    body {{
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      background: #0b1120;
      color: #f8fafc;
    }}
    .card {{
      background: #131c31;
      border: 1px solid #23304c;
      border-radius: 18px;
      padding: 32px;
      max-width: 400px;
      width: 90%;
      text-align: center;
      box-shadow: 0 8px 30px rgba(0,0,0,0.35);
    }}
    h2 {{ margin: 0 0 10px 0; font-size: 22px; }}
    p {{ color: #94a3b8; font-size: 14px; line-height: 1.5; margin: 0; }}
    button {{
      margin-top: 20px;
      padding: 12px 22px;
      border-radius: 9999px;
      border: none;
      background: #1a73e8;
      color: #fff;
      font-weight: 700;
      font-size: 14px;
      cursor: pointer;
    }}
    button:hover {{ background: #2563eb; }}
    .err {{ color: #fca5a5; margin-top: 12px; font-size: 13px; word-break: break-word; }}
  </style>
  <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js"></script>
</head>
<body>
  <div class="card">
    <h2 id="title">Auto Analytics</h2>
    <p id="status">Click below to sign in with your Google account.</p>
    <button id="btn">Continue with Google</button>
    <div id="err" class="err"></div>
  </div>
  <script>
    const firebaseConfig = {config_json};
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({{ prompt: 'select_account' }});

    const statusEl = document.getElementById('status');
    const titleEl = document.getElementById('title');
    const btnEl = document.getElementById('btn');
    const errEl = document.getElementById('err');

    async function sendResult(payload) {{
      await fetch('/callback', {{
        method: 'POST',
        headers: {{ 'Content-Type': 'application/json' }},
        body: JSON.stringify(payload),
      }});
    }}

    async function finishSignIn(result) {{
      const cred = result.credential;
      if (!cred || !cred.idToken) {{
        throw new Error('Google did not return an ID token.');
      }}
      await sendResult({{
        idToken: cred.idToken,
        accessToken: cred.accessToken || null,
      }});
      titleEl.textContent = 'Signed in!';
      statusEl.textContent = 'You can close this tab and return to Auto Analytics.';
      btnEl.style.display = 'none';
      setTimeout(() => window.close(), 300);
    }}

    async function startPopup() {{
      errEl.textContent = '';
      btnEl.disabled = true;
      btnEl.textContent = 'Signing in...';
      statusEl.textContent = 'Complete Google Sign-In in the popup window...';
      try {{
        const result = await auth.signInWithPopup(provider);
        await finishSignIn(result);
      }} catch (e) {{
        errEl.textContent = e && e.message ? e.message : String(e);
        btnEl.disabled = false;
        btnEl.textContent = 'Continue with Google';
        btnEl.style.display = 'inline-block';
      }}
    }}

    btnEl.addEventListener('click', startPopup);
  </script>
</body>
</html>"#
    )
}

fn read_http_request(stream: &mut std::net::TcpStream) -> Option<(String, String, String)> {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
    let mut buf = Vec::new();
    let mut chunk = [0u8; 4096];
    let header_end;
    loop {
        match stream.read(&mut chunk) {
            Ok(0) => return None,
            Ok(n) => {
                buf.extend_from_slice(&chunk[..n]);
                if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
                    header_end = pos + 4;
                    break;
                }
                if buf.len() > 65536 {
                    return None;
                }
            }
            Err(_) => return None,
        }
    }

    let headers = String::from_utf8_lossy(&buf[..header_end]).to_string();
    let mut lines = headers.lines();
    let first_line = lines.next()?;
    let mut parts = first_line.split_whitespace();
    let method = parts.next()?.to_string();
    let path = parts.next()?.to_string();

    let content_length = headers
        .lines()
        .find_map(|line| {
            let lower = line.to_ascii_lowercase();
            lower
                .strip_prefix("content-length:")
                .and_then(|v| v.trim().parse::<usize>().ok())
        })
        .unwrap_or(0);

    while buf.len() < header_end + content_length {
        match stream.read(&mut chunk) {
            Ok(0) => break,
            Ok(n) => buf.extend_from_slice(&chunk[..n]),
            Err(_) => break,
        }
    }

    let body_end = (header_end + content_length).min(buf.len());
    let body = String::from_utf8_lossy(&buf[header_end..body_end]).to_string();
    Some((method, path, body))
}

#[tauri::command]
async fn google_auth(
    app: tauri::AppHandle,
    config: FirebaseConfigPayload,
) -> Result<GoogleAuthResult, String> {
    let listener = TcpListener::bind("127.0.0.1:0")
        .map_err(|e| format!("Failed to start local auth server: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| format!("Failed to read auth server port: {e}"))?
        .port();
    listener
        .set_nonblocking(true)
        .map_err(|e| format!("Failed to configure auth server: {e}"))?;

    let html = build_auth_html(&config);
    let auth_url = format!("http://localhost:{port}/");

    app.opener()
        .open_url(&auth_url, None::<&str>)
        .map_err(|e| format!("Failed to open browser: {e}"))?;

    let result = tauri::async_runtime::spawn_blocking(move || -> Result<GoogleAuthResult, String> {
        use std::sync::{
            atomic::{AtomicBool, Ordering},
            mpsc, Arc,
        };

        let (tx, rx) = mpsc::channel::<Result<GoogleAuthResult, String>>();
        let done = Arc::new(AtomicBool::new(false));
        let done_accept = Arc::clone(&done);
        let html = Arc::new(html);
        let deadline = Instant::now() + Duration::from_secs(180);

        std::thread::spawn(move || {
            while !done_accept.load(Ordering::Relaxed) && Instant::now() < deadline {
                match listener.accept() {
                    Ok((mut stream, _)) => {
                        let tx = tx.clone();
                        let html = Arc::clone(&html);
                        let done_conn = Arc::clone(&done_accept);
                        std::thread::spawn(move || {
                            if let Some((method, path, body)) = read_http_request(&mut stream) {
                                if method == "OPTIONS" {
                                    let resp = "HTTP/1.1 204 No Content\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\nConnection: close\r\n\r\n";
                                    let _ = stream.write_all(resp.as_bytes());
                                    let _ = stream.flush();
                                } else if path == "/favicon.ico" {
                                    let resp = "HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n";
                                    let _ = stream.write_all(resp.as_bytes());
                                    let _ = stream.flush();
                                } else if method == "POST" && path.starts_with("/callback") {
                                    let parsed: serde_json::Value =
                                        serde_json::from_str(&body).unwrap_or_default();
                                    let resp = "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nAccess-Control-Allow-Origin: *\r\nContent-Length: 11\r\nConnection: close\r\n\r\n{\"ok\":true}";
                                    let _ = stream.write_all(resp.as_bytes());
                                    let _ = stream.flush();

                                    done_conn.store(true, Ordering::Relaxed);
                                    if let Some(id_token) =
                                        parsed.get("idToken").and_then(|v| v.as_str())
                                    {
                                        let access_token = parsed
                                            .get("accessToken")
                                            .and_then(|v| v.as_str())
                                            .map(|s| s.to_string());
                                        let _ = tx.send(Ok(GoogleAuthResult {
                                            id_token: id_token.to_string(),
                                            access_token,
                                        }));
                                    } else {
                                        let err_msg = parsed
                                            .get("error")
                                            .and_then(|v| v.as_str())
                                            .unwrap_or("Google Sign-In failed.")
                                            .to_string();
                                        let _ = tx.send(Err(err_msg));
                                    }
                                } else {
                                    let resp = format!(
                                        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                                        html.len(),
                                        html
                                    );
                                    let _ = stream.write_all(resp.as_bytes());
                                    let _ = stream.flush();
                                }
                            }
                        });
                    }
                    Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                        std::thread::sleep(Duration::from_millis(15));
                    }
                    Err(e) => {
                        let _ = tx.send(Err(format!("Auth server error: {e}")));
                        break;
                    }
                }
            }
        });

        let wait_res = rx.recv_timeout(Duration::from_secs(180));
        done.store(true, Ordering::Relaxed);
        match wait_res {
            Ok(res) => res,
            Err(_) => Err("Google Sign-In timed out.".to_string()),
        }
    })
    .await
    .map_err(|e| format!("Auth task failed: {e}"))?;

    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_focus();
    }

    result
}

fn cache_file_path(app: &tauri::AppHandle, key: &str) -> Result<PathBuf, String> {
    let safe_key: String = key
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .collect();
    if safe_key.is_empty() {
        return Err("Invalid cache key.".to_string());
    }
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?
        .join("cache");
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create cache dir: {e}"))?;
    Ok(dir.join(format!("{safe_key}.json")))
}

#[tauri::command]
fn read_local_cache(app: tauri::AppHandle, key: String) -> Result<Option<String>, String> {
    let path = cache_file_path(&app, &key)?;
    if !path.exists() {
        return Ok(None);
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("Failed to read cache: {e}"))?;
    Ok(Some(content))
}

#[tauri::command]
fn write_local_cache(app: tauri::AppHandle, key: String, value: String) -> Result<(), String> {
    let path = cache_file_path(&app, &key)?;
    fs::write(&path, value).map_err(|e| format!("Failed to write cache: {e}"))?;
    Ok(())
}

#[tauri::command]
fn delete_local_cache(app: tauri::AppHandle, key: String) -> Result<(), String> {
    let path = cache_file_path(&app, &key)?;
    if path.exists() {
        fs::remove_file(&path).map_err(|e| format!("Failed to delete cache: {e}"))?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(car_specs::CarSpecsState::default())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            google_auth,
            read_local_cache,
            write_local_cache,
            delete_local_cache,
            car_specs::specs_get_brands,
            car_specs::specs_get_models,
            car_specs::specs_load_model
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
