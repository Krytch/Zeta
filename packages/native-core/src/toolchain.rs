use crate::models::ToolchainInfo;
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::process::Command;

const TOOLS: &[(&str, &str)] = &[
    ("gcc", "GCC C compiler"),
    ("g++", "GNU C++ compiler"),
    ("clang", "Clang C compiler"),
    ("clang++", "Clang C++ compiler"),
    ("gdb", "GNU Debugger"),
    ("lldb", "LLDB Debugger"),
    ("clangd", "clang language server"),
    ("cmake", "CMake"),
    ("ninja", "Ninja build"),
    ("make", "Make"),
    ("python", "Python interpreter"),
    ("python3", "Python 3 interpreter"),
    ("py", "Python launcher"),
];

fn path_entries() -> Vec<PathBuf> {
    let raw = std::env::var_os("PATH").unwrap_or_default();
    let split = if cfg!(windows) { ';' } else { ':' };
    raw.to_string_lossy()
        .split(split)
        .filter(|part| !part.is_empty())
        .map(PathBuf::from)
        .collect()
}

fn executable_names(name: &str) -> Vec<String> {
    if !cfg!(windows) {
        return vec![name.to_string()];
    }
    let pathext = std::env::var("PATHEXT")
        .unwrap_or_else(|_| ".COM;.EXE;.BAT;.CMD".to_string())
        .to_uppercase();
    let mut names = vec![name.to_string()];
    for ext in pathext.split(';').filter(|e| !e.is_empty()) {
        names.push(format!("{name}{}", ext.to_lowercase()));
    }
    names
}

pub fn find_on_path(name: &str) -> Option<PathBuf> {
    let names = executable_names(name);
    for directory in path_entries() {
        for candidate in &names {
            let path = directory.join(candidate);
            if path.is_file() {
                return Some(path);
            }
        }
    }
    None
}

fn version_of(path: &Path) -> Option<String> {
    let output = Command::new(path).arg("--version").output().ok()?;
    if !output.status.success() {
        return None;
    }
    let text = String::from_utf8_lossy(&output.stdout);
    let first = text.lines().next().unwrap_or_default().trim();
    if first.is_empty() {
        return None;
    }
    Some(first.to_string())
}

fn compatibility(kind: &str, version: &str) -> (bool, Option<String>) {
    let major = version
        .split(|c: char| !c.is_ascii_digit())
        .find(|part| !part.is_empty())
        .and_then(|part| part.parse::<u32>().ok());
    let minor = {
        let mut nums = version
            .split(|c: char| !c.is_ascii_digit())
            .filter(|part| !part.is_empty())
            .filter_map(|part| part.parse::<u32>().ok());
        let _maj = nums.next();
        nums.next()
    };
    match kind {
        "gcc" | "g++" => match major {
            Some(value) if value >= 7 => (true, None),
            Some(_) => (false, Some("Phiên bản GCC quá cũ cho C++17 đầy đủ.".into())),
            None => (false, Some("Không đọc được phiên bản GCC.".into())),
        },
        "clang" | "clang++" => match major {
            Some(value) if value >= 6 => (true, None),
            _ => (false, Some("Không xác định được phiên bản Clang tương thích.".into())),
        },
        "python" | "python3" | "py" => match (major, minor) {
            (Some(maj), Some(min)) if maj > 3 || (maj == 3 && min >= 10) => (true, None),
            (Some(maj), Some(_min)) if maj >= 4 => (true, None),
            (Some(maj), Some(min)) => (
                false,
                Some(format!("Cần Python >= 3.10 (tìm thấy {maj}.{min}).")),
            ),
            _ => (false, Some("Không đọc được phiên bản Python.".into())),
        },
        "clangd" | "gdb" | "lldb" | "cmake" | "ninja" | "make" => (!version.is_empty(), None),
        _ => (false, Some("Công cụ không được hỗ trợ.".into())),
    }
}

pub fn detect_toolchains(configured_paths: &HashSet<String>) -> Vec<ToolchainInfo> {
    TOOLS
        .iter()
        .map(|(kind, name)| {
            let explicit = configured_paths.iter().find(|path| {
                let lower = path.to_lowercase();
                lower.contains(&format!("{kind}.exe")) || lower.ends_with(kind)
            });
            let path = explicit
                .map(PathBuf::from)
                .or_else(|| find_on_path(kind));
            match path {
                Some(path) if path.is_file() => {
                    let version = version_of(&path).unwrap_or_else(|| "unknown".into());
                    let (compatible, note) = compatibility(kind, &version);
                    ToolchainInfo {
                        kind: (*kind).to_string(),
                        name: (*name).to_string(),
                        version,
                        path: path.to_string_lossy().to_string(),
                        available: true,
                        compatible,
                        configured: explicit.is_some(),
                        note,
                    }
                }
                _ => ToolchainInfo {
                    kind: (*kind).to_string(),
                    name: (*name).to_string(),
                    version: String::new(),
                    path: String::new(),
                    available: false,
                    compatible: false,
                    configured: false,
                    note: Some("Không tìm thấy trên PATH. Cài MSYS2 UCRT64 hoặc tự cấu hình đường dẫn.".into()),
                },
            }
        })
        .collect()
}

pub fn compiler_is_usable(path: &str) -> Result<(), String> {
    if path.is_empty() {
        return Err("Chưa chọn compiler.".into());
    }
    let path = Path::new(path);
    if !path.is_file() {
        return Err(format!("Không tìm thấy compiler tại {}", path.display()));
    }
    let version = version_of(path).ok_or_else(|| "Không chạy được compiler đã chọn.".to_string())?;
    let (compatible, note) = compatibility("g++", &version);
    if compatible {
        Ok(())
    } else {
        Err(note.unwrap_or_else(|| "Compiler không tương thích.".into()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_real_gpp_on_this_machine() {
        let found = find_on_path("g++").expect("g++ must be installed for these integration tests");
        let version = version_of(&found).expect("g++ --version must work");
        assert!(version.contains("g++") || version.contains("GCC"));
        assert!(compiler_is_usable(&found.to_string_lossy()).is_ok());
    }

    #[test]
    fn maps_old_gcc_as_incompatible() {
        let (ok, note) = compatibility("g++", "g++ (GCC) 4.8.1");
        assert!(!ok);
        assert!(note.is_some());
    }
}
