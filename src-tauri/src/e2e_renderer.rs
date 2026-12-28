//! Renderer error capture for end-to-end runs.
//!
//! The capture is an initialization script rather than something the test
//! runner injects: the runner's injection is lost on `browser.refresh()`,
//! whereas Tauri runs this script at the start of every document. Compiled in
//! only with the `e2e` feature, so a released build carries none of it.

use tauri::plugin::TauriPlugin;
use tauri::{plugin::Builder, Runtime};

/// The capture script. It defines `window.__gitcanvasE2EErrors`.
const CAPTURE_SCRIPT: &str = include_str!("e2e_renderer_errors.js");

/// Plugin that installs the capture script in every document.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("e2e-renderer")
        .js_init_script(CAPTURE_SCRIPT.to_owned())
        .build()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_capture_script_is_installed_as_an_init_script() {
        // Building the plugin with the script is what registers it.
        let _plugin: TauriPlugin<tauri::Wry> = init();
        assert!(CAPTURE_SCRIPT.contains("__gitcanvasE2EErrors"));
        let source = include_str!("e2e_renderer.rs");
        assert!(source.contains(".js_init_script(CAPTURE_SCRIPT"));
    }
}
