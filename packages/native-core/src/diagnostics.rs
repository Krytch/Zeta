use crate::models::Diagnostic;
use regex::Regex;

pub fn parse_diagnostics(text: &str) -> Vec<Diagnostic> {
    let Ok(regex) = Regex::new(
        r"(?m)^(.*?):(\d+):(\d+):\s*(fatal error|error|warning|note|info):\s*(.*)$",
    ) else {
        return Vec::new();
    };
    regex
        .captures_iter(text)
        .filter_map(|captures| {
            let severity = captures.get(4)?.as_str();
            let severity = if severity == "fatal error" { "error" } else { severity };
            Some(Diagnostic {
                severity: severity.to_string(),
                file: captures.get(1)?.as_str().trim().to_string(),
                line: captures.get(2)?.as_str().parse().unwrap_or(0),
                column: captures.get(3)?.as_str().parse().unwrap_or(0),
                message: captures.get(5)?.as_str().trim().to_string(),
                raw: captures.get(0)?.as_str().to_string(),
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_gcc_style_diagnostics() {
        let text = "main.cpp:7:5: error: 'x' was not declared\nmain.cpp:2:1: warning: unused variable\n";
        let parsed = parse_diagnostics(text);
        assert_eq!(parsed.len(), 2);
        assert_eq!(parsed[0].severity, "error");
        assert_eq!(parsed[0].line, 7);
        assert_eq!(parsed[1].severity, "warning");
    }
}
