pub mod admin;
pub mod domain;
pub mod workflow;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Module { Hr, Finance, Attendance, Operations, Performance, Training, Recruitment, SelfService }
pub const MODULES: [Module; 8] = [Module::Hr, Module::Finance, Module::Attendance, Module::Operations, Module::Performance, Module::Training, Module::Recruitment, Module::SelfService];

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SourceMode { Manual, Import, Integrated, Hybrid }

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ModuleSetting { pub module: Module, pub enabled: bool }

pub fn defaults() -> Vec<ModuleSetting> {
    MODULES.iter().map(|&module| ModuleSetting { module, enabled: matches!(module, Module::Hr | Module::Finance) }).collect()
}
pub fn enabled(settings: &[ModuleSetting], module: Module) -> bool {
    settings.iter().any(|s| s.module == module && s.enabled)
}
#[derive(Debug, PartialEq, Eq)]
pub enum PolicyError { DisabledModule, MissingPermission, MissingIntegration }
pub fn authorize(settings: &[ModuleSetting], target: Module, permitted: bool) -> Result<(), PolicyError> {
    if !permitted { return Err(PolicyError::MissingPermission); }
    if !enabled(settings, target) { return Err(PolicyError::DisabledModule); }
    Ok(())
}
pub fn validate_source(settings: &[ModuleSetting], target: Module, mode: SourceMode, source: Option<Module>) -> Result<(), PolicyError> {
    if !enabled(settings, target) { return Err(PolicyError::DisabledModule); }
    if matches!(mode, SourceMode::Integrated | SourceMode::Hybrid) && !source.is_some_and(|m| m != target && enabled(settings, m)) {
        return Err(PolicyError::MissingIntegration);
    }
    Ok(())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn manual_payroll_without_attendance() {
        let s = defaults();
        assert!(!enabled(&s, Module::Attendance));
        assert_eq!(validate_source(&s, Module::Finance, SourceMode::Manual, None), Ok(()));
        assert_eq!(validate_source(&s, Module::Finance, SourceMode::Import, None), Ok(()));
        assert_eq!(validate_source(&s, Module::Finance, SourceMode::Integrated, Some(Module::Attendance)), Err(PolicyError::MissingIntegration));
    }
    #[test] fn deny_disabled_and_unauthorized() {
        let s = defaults();
        assert_eq!(authorize(&s, Module::Attendance, true), Err(PolicyError::DisabledModule));
        assert_eq!(authorize(&s, Module::Hr, false), Err(PolicyError::MissingPermission));
        assert_eq!(authorize(&s, Module::Hr, true), Ok(()));
    }
}
