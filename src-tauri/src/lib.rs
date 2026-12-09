mod mcp;

use std::fs;
use std::sync::Mutex;

/// Reads a text file chosen by the user (open panel, recents, command line).
#[tauri::command]
fn read_text(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| format!("{path}: {e}"))
}

/// Documents (.plm) and exports (PNG, JPG, PDF), written atomically: a temp file next to the target, then a
/// rename, so a failed save never leaves a half-written file. The raw request body is the UTF-8 path, a NUL byte, then the
/// file's bytes: no JSON encoding of megabytes of image data.
#[tauri::command]
fn write_bytes(request: tauri::ipc::Request) -> Result<(), String> {
    let tauri::ipc::InvokeBody::Raw(body) = request.body() else {
        return Err("write_bytes expects a raw body".into());
    };
    let split = body.iter().position(|&b| b == 0).ok_or("write_bytes: no path")?;
    let path = std::str::from_utf8(&body[..split]).map_err(|e| e.to_string())?;
    let tmp = format!("{path}.tmp");
    fs::write(&tmp, &body[split + 1..])
        .and_then(|_| fs::rename(&tmp, path))
        .map_err(|e| format!("{path}: {e}"))
}

/// One upright face of an installed font: `index` is its face in a collection file (.ttc).
#[derive(serde::Serialize)]
struct SystemFont {
    family: String,
    weight: u16,
    path: String,
    index: u32,
}

/// The installed fonts (upright faces only: text has no italic yet; hidden `.` system families left out).
/// Async: scanning the font folders stays off the main thread.
#[tauri::command]
async fn system_fonts() -> Vec<SystemFont> {
    let mut db = fontdb::Database::new();
    db.load_system_fonts();
    db.faces()
        .filter(|f| f.style == fontdb::Style::Normal && f.families.first().is_some_and(|n| !n.0.starts_with('.')))
        .filter_map(|f| match &f.source {
            fontdb::Source::File(path) | fontdb::Source::SharedFile(path, _) => Some(SystemFont {
                family: f.families[0].0.clone(),
                weight: f.weight.0,
                path: path.to_string_lossy().into_owned(),
                index: f.index,
            }),
            fontdb::Source::Binary(_) => None,
        })
        .collect()
}

/// A font file's bytes, as a raw response (no JSON array of numbers).
#[tauri::command]
async fn read_bytes(path: String) -> Result<tauri::ipc::Response, String> {
    fs::read(&path).map(tauri::ipc::Response::new).map_err(|e| format!("{path}: {e}"))
}

/// Help › Plume Documentation: a web page in the default browser. https only: nothing else gets launched.
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    if !url.starts_with("https://") {
        return Err(format!("not a web page: {url}"));
    }
    let opener = if cfg!(target_os = "macos") { "open" } else if cfg!(windows) { "explorer" } else { "xdg-open" };
    std::process::Command::new(opener).arg(&url).spawn().map(|_| ()).map_err(|e| format!("{url}: {e}"))
}

/// A file the Finder asked to open before the window could listen for `open-file` (macOS double-click at launch).
#[derive(Default)]
struct OpenedAtLaunch(Mutex<Option<String>>);

/// `Plume file.svg` / `Plume file.plm` (or a Finder double-click) opens that file at launch.
#[tauri::command]
fn launch_file(opened: tauri::State<OpenedAtLaunch>) -> Option<String> {
    opened.0.lock().unwrap().take().or_else(|| std::env::args().skip(1).find(|a| !a.starts_with('-')))
}

/// GTK 3 ignores the desktop's dark mode (`color-scheme`, read by libadwaita and WebKitGTK), so the title bar and
/// menu bar stayed light around a dark web view. Read it from the settings portal, which also answers unsandboxed apps,
/// and follow its changes. No portal, or "no preference": the GTK theme is left as it is.
#[cfg(target_os = "linux")]
fn follow_dark_mode() {
    use gio::prelude::*;
    use gtk::{glib, prelude::*};
    // 1 = dark, 2 = light, 0 = no preference; nested in variants (`Read` wraps it twice, `SettingChanged` once)
    fn scheme(v: &glib::Variant) -> Option<u32> {
        v.get::<u32>().or_else(|| v.as_variant().and_then(|inner| scheme(&inner)))
    }
    fn apply(scheme: Option<u32>) {
        if let (Some(s @ (1 | 2)), Some(settings)) = (scheme, gtk::Settings::default()) {
            settings.set_gtk_application_prefer_dark_theme(s == 1);
        }
    }
    let Ok(proxy) = gio::DBusProxy::for_bus_sync(
        gio::BusType::Session,
        gio::DBusProxyFlags::DO_NOT_LOAD_PROPERTIES,
        None,
        "org.freedesktop.portal.Desktop",
        "/org/freedesktop/portal/desktop",
        "org.freedesktop.portal.Settings",
        gio::Cancellable::NONE,
    ) else {
        return;
    };
    // `Read` rather than `ReadOne`: older portals (Ubuntu 22.04) only have `Read`
    let args = ("org.freedesktop.appearance", "color-scheme").to_variant();
    if let Ok(reply) = proxy.call_sync("Read", Some(&args), gio::DBusCallFlags::NONE, 1000, gio::Cancellable::NONE) {
        apply(reply.try_child_value(0).as_ref().and_then(scheme));
    }
    proxy.connect_local("g-signal", false, |args| {
        let name = args.get(2)?.get::<String>().ok()?;
        let params = args.get(3)?.get::<glib::Variant>().ok()?;
        let (namespace, key) = (params.try_child_value(0)?.str()?.to_owned(), params.try_child_value(1)?.str()?.to_owned());
        if name == "SettingChanged" && namespace == "org.freedesktop.appearance" && key == "color-scheme" {
            apply(params.try_child_value(2).as_ref().and_then(scheme));
        }
        None
    });
    std::mem::forget(proxy); // listens for the app's whole life
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    if std::env::args().any(|a| a == "--mcp") {
        return mcp::relay(); // launched by an agent: no window, stdio relayed to the running app
    }
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(OpenedAtLaunch::default())
        .manage(mcp::Mcp::default())
        .setup(|_app| {
            #[cfg(target_os = "linux")]
            follow_dark_mode();
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            read_text, write_bytes, launch_file, system_fonts, read_bytes, open_url, mcp::mcp_start, mcp::mcp_stop, mcp::mcp_reply
        ])
        .build(tauri::generate_context!())
        .expect("error while running tauri application")
        .run(|_app, _event| {
            if let tauri::RunEvent::Exit = _event {
                mcp::shutdown(_app); // no `mcp.json` left pointing at a closed port
            }
            // Dock click after the window was closed (hidden, see `closeDocument`): the web view shows it again.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { has_visible_windows: false, .. } = _event {
                use tauri::Emitter;
                let _ = _app.emit("reopen", ());
            }
            // Finder › Open With / double-click on a .plm: stored for `launch_file`, and sent to a running window.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Opened { urls } = _event {
                use tauri::{Emitter, Manager};
                if let Some(path) = urls.iter().find_map(|u| u.to_file_path().ok()) {
                    let path = path.to_string_lossy().into_owned();
                    *_app.state::<OpenedAtLaunch>().0.lock().unwrap() = Some(path.clone());
                    let _ = _app.emit("open-file", path);
                }
            }
        });
}
