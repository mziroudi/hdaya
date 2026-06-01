use std::path::PathBuf;
use std::process::{Command, Stdio};

use std::io::Write;

fn sidecar_dir() -> Result<PathBuf, String> {
    let cwd = std::env::current_dir().map_err(|e| e.to_string())?;

    let candidates = [
        cwd.join("sidecar"),
        cwd.join("../sidecar"),
        cwd.join("../../sidecar"),
    ];

    for dir in &candidates {
        if dir.join("index.js").is_file() {
            return Ok(dir.canonicalize().unwrap_or_else(|_| dir.clone()));
        }
    }

    Err(
        "MCP sidecar not found. Run `npm install` in the project's sidecar/ folder.".into(),
    )
}

fn run_sidecar(payload: serde_json::Value) -> Result<String, String> {
    let dir = sidecar_dir()?;
    let script = dir.join("index.js");

    let mut child = Command::new("node")
        .current_dir(&dir)
        .arg(script)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start node for MCP sidecar: {e}"))?;

    if let Some(mut stdin) = child.stdin.take() {
        let body = payload.to_string();
        stdin
            .write_all(body.as_bytes())
            .map_err(|e| format!("Failed to write to MCP sidecar: {e}"))?;
    }

    let output = child.wait_with_output().map_err(|e| e.to_string())?;

    if !output.stderr.is_empty() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        if !stderr.trim().is_empty() {
            eprintln!("MCP sidecar stderr: {stderr}");
        }
    }

    let stdout = String::from_utf8(output.stdout).map_err(|e| e.to_string())?;
    let stderr = String::from_utf8_lossy(&output.stderr);

    if stdout.trim().is_empty() {
        let detail = stderr.trim();
        if detail.is_empty() {
            return Err(
                "MCP server returned no output. Check command and args (one path per line on Windows)."
                    .into(),
            );
        }
        let snippet: String = detail.chars().take(600).collect();
        return Err(format!("MCP server failed: {snippet}"));
    }

    if let Ok(json) = serde_json::from_str::<serde_json::Value>(&stdout) {
        if let Some(err) = json.get("error").and_then(|v| v.as_str()) {
            return Err(err.to_string());
        }
    }

    Ok(stdout)
}

#[tauri::command]
pub fn execute_mcp_action(
    server_command: String,
    server_args: Vec<String>,
    tool_name: String,
    tool_args: String,
) -> Result<String, String> {
    let payload = serde_json::json!({
        "mode": "callTool",
        "serverCommand": server_command,
        "serverArgs": server_args,
        "toolName": tool_name,
        "toolArgs": tool_args,
    });
    run_sidecar(payload)
}

#[tauri::command]
pub fn list_mcp_tools(server_command: String, server_args: Vec<String>) -> Result<String, String> {
    let payload = serde_json::json!({
        "mode": "listTools",
        "serverCommand": server_command,
        "serverArgs": server_args,
    });
    run_sidecar(payload)
}
