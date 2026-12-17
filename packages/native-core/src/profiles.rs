use crate::models::CompilerProfile;
use std::sync::OnceLock;

static PROFILES: OnceLock<Vec<CompilerProfile>> = OnceLock::new();

/// Single source of truth shared with TypeScript via packages/config/data/compiler-profiles.json.
pub fn compiler_profiles() -> &'static [CompilerProfile] {
    PROFILES
        .get_or_init(|| {
            let json = include_str!("../../config/data/compiler-profiles.json");
            serde_json::from_str(json).expect("compiler-profiles.json must be valid")
        })
        .as_slice()
}

pub fn profile(id: &str) -> Option<&'static CompilerProfile> {
    compiler_profiles().iter().find(|item| item.id == id)
}

pub fn build_args(
    profile_id: &str,
    standard: &str,
    extra_args: &[String],
    custom_flags: &str,
) -> Vec<String> {
    let profile = profile(profile_id);
    let mut args: Vec<String> = match profile {
        Some(item) if item.id == "custom" => tokenize_flags(custom_flags),
        Some(item) => item.args.clone(),
        None => Vec::new(),
    };
    let standard_flag = format!("-std={standard}");
    if !args.contains(&standard_flag) {
        args.push(standard_flag);
    }
    args.extend(extra_args.iter().cloned());
    args
}

pub fn tokenize_flags(input: &str) -> Vec<String> {
    let mut result = Vec::new();
    let mut current = String::new();
    let mut quote: Option<char> = None;
    for ch in input.chars() {
        match ch {
            '"' | '\'' if quote.is_none() => quote = Some(ch),
            '"' | '\'' if quote == Some(ch) => quote = None,
            c if c.is_whitespace() && quote.is_none() => {
                if !current.is_empty() {
                    result.push(std::mem::take(&mut current));
                }
            }
            c => current.push(c),
        }
    }
    if !current.is_empty() {
        result.push(current);
    }
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loads_shared_profiles_and_builds_args() {
        assert_eq!(compiler_profiles().len(), 5);
        let args = build_args("learning", "c++17", &["-DLOCAL".into()], "");
        assert!(args.contains(&"-g".to_string()));
        assert!(args.contains(&"-std=c++17".to_string()));
        assert!(args.contains(&"-DLOCAL".to_string()));
    }

    #[test]
    fn custom_profile_uses_user_flags() {
        let args = build_args("custom", "c++17", &[], "-O2 -DX=\"1 2\"");
        assert!(args.contains(&"-O2".to_string()));
        assert!(args.contains(&"-DX=1 2".to_string()));
    }
}
