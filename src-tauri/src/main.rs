use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::OnceLock;
use tauri::{AppHandle, Emitter, Manager, WindowEvent};
use tauri_plugin_shell::process::CommandChild;

static SERVER_CHILD: OnceLock<tokio::sync::Mutex<Option<CommandChild>>> = OnceLock::new();

fn get_server_child() -> &'static tokio::sync::Mutex<Option<CommandChild>> {
    SERVER_CHILD.get_or_init(|| tokio::sync::Mutex::new(None))
}

#[tauri::command]
async fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
async fn get_data_dir(app: AppHandle) -> Result<String, String> {
    let path = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .to_string_lossy()
        .to_string();
    Ok(path)
}

async fn start_nextjs_server(app: &AppHandle) -> Result<u16, String> {
    let port = 3000;
    let standalone_path = get_standalone_path(app)?;

    let server_js = standalone_path.join("server.js");
    if !server_js.exists() {
        return Err(format!(
            "Next.js standalone server not found at: {}",
            server_js.display()
        ));
    }

    let data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?;

    std::fs::create_dir_all(&data_dir).map_err(|e| e.to_string())?;

    let db_path = data_dir.join("collectibles.db");
    let collectibles_dir = data_dir.join("collectibles");
    std::fs::create_dir_all(&collectibles_dir).map_err(|e| e.to_string())?;

    let mut child = Command::new("node")
        .arg("server.js")
        .current_dir(&standalone_path)
        .env("PORT", port.to_string())
        .env("HOSTNAME", "127.0.0.1")
        .env("DATABASE_PATH", db_path.to_string_lossy().to_string())
        .env("NODE_ENV", "production")
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start Next.js server: {}", e))?;

    let child_stdout = child.stdout.take();
    let child_stderr = child.stderr.take();

    let app_handle = app.clone();
    if let Some(stdout) = child_stdout {
        tauri::async_runtime::spawn(async move {
            use std::io::{BufRead, BufReader};
            let reader = BufReader::new(stdout);
            for line in reader.lines() {
                if let Ok(line) = line {
                    println!("[Next.js] {}", line);
                    let _ = app_handle.emit("nextjs-log", line);
                }
            }
        });
    }

    let app_handle = app.clone();
    if let Some(stderr) = child_stderr {
        tauri::async_runtime::spawn(async move {
            use std::io::{BufRead, BufReader};
            let reader = BufReader::new(stderr);
            for line in reader.lines() {
                if let Ok(line) = line {
                    eprintln!("[Next.js ERROR] {}", line);
                    let _ = app_handle.emit("nextjs-error", line);
                }
            }
        });
    }

    let command_child = tauri_plugin_shell::process::CommandChild::new(child);
    let mut guard = get_server_child().lock().await;
    *guard = Some(command_child);

    tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;

    Ok(port)
}

fn get_standalone_path(app: &AppHandle) -> Result<PathBuf, String> {
    let resource_dir = app
        .path()
        .resource_dir()
        .map_err(|e| e.to_string())?;

    let standalone_path = resource_dir.join(".next").join("standalone");
    if standalone_path.exists() {
        return Ok(standalone_path);
    }

    let alt_path = resource_dir.join("app").join(".next").join("standalone");
    if alt_path.exists() {
        return Ok(alt_path);
    }

    Err(format!(
        "Standalone Next.js build not found. Expected at: {} or {}",
        standalone_path.display(),
        alt_path.display()
    ))
}

async fn stop_nextjs_server() {
    let mut guard = get_server_child().lock().await;
    if let Some(mut child) = guard.take() {
        let _ = child.kill().await;
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_global_shortcut::init())
        .plugin(tauri_plugin_positioner::init())
        .invoke_handler(tauri::generate_handler![
            get_app_version,
            get_data_dir
        ])
        .setup(|app| {
            let app_handle = app.handle().clone();

            tauri::async_runtime::spawn(async move {
                if let Err(e) = start_nextjs_server(&app_handle).await {
                    eprintln!("Failed to start Next.js server: {}", e);
                } else {
                    let _ = app_handle.emit("server-ready", 3000u16);
                }
            });

            let window = app.get_webview_window("main").unwrap();
            window.on_window_event(move |event| {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    tauri::async_runtime::spawn(async move {
                        stop_nextjs_server().await;
                        std::process::exit(0);
                    });
                }
            });

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|_app_handle, event| match event {
            tauri::RunEvent::ExitRequested { api, .. } => {
                api.prevent_exit();
                tauri::async_runtime::block_on(stop_nextjs_server());
            }
            _ => {}
        });
}