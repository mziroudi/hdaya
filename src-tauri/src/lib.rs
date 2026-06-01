mod screenshot;
mod app_detection;
mod mcp;

use tauri::{
    Emitter, Manager,
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};

#[tauri::command]
fn take_screenshot() -> Result<String, String> {
    screenshot::capture_screen().map_err(|e| e.to_string())
}

#[tauri::command]
fn get_active_app() -> Result<String, String> {
    app_detection::get_foreground_app().map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .build(),
        )
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![
            take_screenshot,
            get_active_app,
            mcp::execute_mcp_action,
            mcp::list_mcp_tools,
        ])
        .setup(|app| {
            let handle = app.handle().clone();

            // Build tray menu
            let show_i = MenuItem::with_id(app, "show", "Show / Hide", true, None::<&str>)?;
            let settings_i = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &settings_i, &quit_i])?;

            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .tooltip("Hdaya — AI Desktop Tutor")
                .on_menu_event(move |app_handle, event| {
                    match event.id.as_ref() {
                        "show" => {
                            if let Some(w) = app_handle.get_webview_window("overlay") {
                                if w.is_visible().unwrap_or(false) {
                                    w.hide().ok();
                                } else {
                                    w.show().ok();
                                    w.set_focus().ok();
                                    app_handle.emit("overlay-shown", ()).ok();
                                }
                            }
                        }
                        "settings" => {
                            if let Some(w) = app_handle.get_webview_window("overlay") {
                                w.show().ok();
                                w.set_focus().ok();
                            }
                            app_handle.emit("open-settings", ()).ok();
                        }
                        "quit" => {
                            app_handle.exit(0);
                        }
                        _ => {}
                    }
                })
                .build(app)?;

            // Register global shortcut
            let shortcut = Shortcut::new(Some(Modifiers::CONTROL), Code::Space);
            let h = handle.clone();
            app.global_shortcut().on_shortcut(shortcut, move |_app, _shortcut, event| {
                if event.state == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                    if let Some(window) = h.get_webview_window("overlay") {
                        if window.is_visible().unwrap_or(false) {
                            window.hide().ok();
                        } else {
                            window.show().ok();
                            window.set_focus().ok();
                            h.emit("hotkey-triggered", ()).ok();
                        }
                    }
                }
            })?;

            // Hide overlay on startup
            if let Some(window) = app.get_webview_window("overlay") {
                window.hide().ok();
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
