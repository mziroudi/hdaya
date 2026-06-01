use base64::{Engine as _, engine::general_purpose::STANDARD};
use std::io::Cursor;

pub fn capture_screen() -> Result<String, Box<dyn std::error::Error>> {
    let screens = xcap::Monitor::all()?;
    let primary = screens
        .into_iter()
        .find(|m| m.is_primary())
        .or_else(|| xcap::Monitor::all().ok()?.into_iter().next())
        .ok_or("No monitor found")?;

    let img = primary.capture_image()?;

    let mut buf = Vec::new();
    img.write_to(&mut Cursor::new(&mut buf), image::ImageFormat::Png)?;

    Ok(STANDARD.encode(&buf))
}
