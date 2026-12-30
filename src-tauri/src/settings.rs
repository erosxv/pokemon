use serde::{Deserialize, Serialize};
use std::{fs, path::Path};

pub const MAX_CHANNELS: usize = 10;

/// Única coisa que o app grava além dos perfis do WebView2. Não contém nenhum segredo.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    /// Canais da Twitch, em ordem de prioridade
    pub channels: Vec<String>,
    /// Coleta automática de pontos do canal e drops. Desligada por padrão.
    pub auto_collect: bool,
}

/// Aceita `nome`, `@nome` ou link da Twitch e devolve só o nome do canal
pub fn parse_channel(input: &str) -> Result<String, String> {
    let lower = input.trim().to_ascii_lowercase();
    let mut s = lower.as_str();
    for prefix in ["https://", "http://", "www.", "m."] {
        s = s.strip_prefix(prefix).unwrap_or(s);
    }
    s = s.strip_prefix("twitch.tv/").unwrap_or(s);
    s = s.strip_prefix('@').unwrap_or(s);
    s = s.split(['?', '#']).next().unwrap_or("").trim_end_matches('/');

    const RESERVED: [&str; 8] = [
        "directory", "drops", "settings", "search", "downloads", "videos", "inventory", "login",
    ];
    let valid = (3..=25).contains(&s.len())
        && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
        && !RESERVED.contains(&s);
    if valid {
        Ok(s.to_string())
    } else {
        Err(format!("Canal da Twitch inválido: {}", input.trim()))
    }
}

impl Settings {
    pub fn normalized(self) -> Result<Self, String> {
        let mut channels = Vec::new();
        for raw in self.channels.iter().filter(|c| !c.trim().is_empty()) {
            let name = parse_channel(raw)?;
            if !channels.contains(&name) {
                channels.push(name);
            }
        }
        if channels.len() > MAX_CHANNELS {
            return Err(format!("Use no máximo {} canais", MAX_CHANNELS));
        }
        Ok(Self { channels, ..self })
    }

    /// Arquivo ausente ou inválido volta ao padrão seguro (sem canais, coleta desligada)
    pub fn load(path: &Path) -> Self {
        fs::read(path)
            .ok()
            .and_then(|bytes| serde_json::from_slice::<Self>(&bytes).ok())
            .and_then(|s| s.normalized().ok())
            .unwrap_or_default()
    }

    pub fn save(&self, path: &Path) -> Result<(), String> {
        if let Some(dir) = path.parent() {
            fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        }
        let bytes = serde_json::to_vec_pretty(self).map_err(|e| e.to_string())?;
        let tmp = path.with_extension("json.tmp");
        fs::write(&tmp, bytes).map_err(|e| e.to_string())?;
        fs::rename(&tmp, path).map_err(|e| e.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn aceita_nome_e_link() {
        for s in ["Canal_1", "@canal_1", "https://www.twitch.tv/canal_1/", "m.twitch.tv/Canal_1?x=1"] {
            assert_eq!(parse_channel(s).unwrap(), "canal_1");
        }
    }

    #[test]
    fn recusa_outros_enderecos() {
        for s in [
            "https://kick.com/canal", "https://twitch.tv.evil.com/canal", "twitch.tv/directory",
            "javascript:alert(1)", "canal/videos", "a", "\"};alert(1)//",
        ] {
            assert!(parse_channel(s).is_err(), "{s}");
        }
    }

    #[test]
    fn padrao_seguro_e_ida_e_volta() {
        let path = std::env::temp_dir().join(format!("pg-{}.json", std::process::id()));
        let _ = fs::remove_file(&path);
        assert_eq!(Settings::load(&path), Settings::default());
        assert!(!Settings::default().auto_collect);
        let s = Settings { channels: vec!["A_b".into(), "a_b".into(), " ".into()], auto_collect: true }
            .normalized()
            .unwrap();
        assert_eq!(s.channels, ["a_b"]);
        s.save(&path).unwrap();
        assert_eq!(Settings::load(&path), s);
        fs::write(&path, b"lixo").unwrap();
        assert_eq!(Settings::load(&path), Settings::default());
        let _ = fs::remove_file(&path);
    }
}
