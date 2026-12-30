fn main() {
    // Com o manifesto, cada comando só responde a quem a capability autorizar
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "toggle_eco_mode",
            "toggle_twitch_drawer",
            "set_overlay_open",
            "reload_all_accounts",
            "get_settings",
            "save_settings",
        ]),
    ))
    .expect("falha no tauri-build");
}
