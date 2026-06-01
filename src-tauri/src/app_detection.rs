#[cfg(target_os = "windows")]
pub fn get_foreground_app() -> Result<String, Box<dyn std::error::Error>> {
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;

    unsafe {
        let hwnd = windows_sys::Win32::UI::WindowsAndMessaging::GetForegroundWindow();
        if hwnd.is_null() {
            return Ok("Unknown".to_string());
        }

        let mut title: [u16; 512] = [0; 512];
        let len = windows_sys::Win32::UI::WindowsAndMessaging::GetWindowTextW(
            hwnd,
            title.as_mut_ptr(),
            title.len() as i32,
        );

        if len == 0 {
            return Ok("Unknown".to_string());
        }

        let title = OsString::from_wide(&title[..len as usize])
            .to_string_lossy()
            .to_string();

        let app_name = extract_app_name(&title);
        Ok(app_name)
    }
}

#[cfg(not(target_os = "windows"))]
pub fn get_foreground_app() -> Result<String, Box<dyn std::error::Error>> {
    Ok("Unknown".to_string())
}

fn extract_app_name(title: &str) -> String {
    let known_apps = [
        "Blender",
        "Figma",
        "Visual Studio Code",
        "VS Code",
        "DaVinci Resolve",
        "Adobe Premiere",
        "Adobe Photoshop",
        "Adobe Illustrator",
        "Unity",
        "Unreal Editor",
    ];

    for app in &known_apps {
        if title.to_lowercase().contains(&app.to_lowercase()) {
            if *app == "Visual Studio Code" {
                return "VS Code".to_string();
            }
            return app.to_string();
        }
    }

    if let Some(dash_pos) = title.rfind(" - ") {
        let after_dash = title[dash_pos + 3..].trim();
        if !after_dash.is_empty() {
            return after_dash.to_string();
        }
    }

    if let Some(dash_pos) = title.rfind(" — ") {
        let after_dash = title[dash_pos + 3..].trim();
        if !after_dash.is_empty() {
            return after_dash.to_string();
        }
    }

    title.to_string()
}
