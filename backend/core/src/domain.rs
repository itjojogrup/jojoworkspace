//! Generic domain primitives; no company-specific policies or credentials.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ValidationError { InvalidRange, NegativeAmount, Overflow, InvalidTransition, Forbidden, MissingEvidence }

pub mod hr {
    use super::ValidationError;
    pub fn validate_period(start: i64, end: Option<i64>) -> Result<(), ValidationError> {
        if end.is_some_and(|e| e < start) { Err(ValidationError::InvalidRange) } else { Ok(()) }
    }
}
pub mod finance {
    use super::ValidationError;
    /// Integer minor units. Tax and statutory contributions must be calculated by a separate policy.
    pub fn net_amount(earnings: &[i64], deductions: &[i64]) -> Result<i64, ValidationError> {
        fn total(values: &[i64]) -> Result<i64, ValidationError> {
            values.iter().try_fold(0i64, |acc, &v| {
                if v < 0 { return Err(ValidationError::NegativeAmount); }
                acc.checked_add(v).ok_or(ValidationError::Overflow)
            })
        }
        total(earnings)?.checked_sub(total(deductions)?).ok_or(ValidationError::Overflow)
    }
}
pub mod attendance {
    use super::ValidationError;
    /// Inputs are UTC epoch seconds from trusted records.
    pub fn elapsed_seconds(start: i64, end: i64) -> Result<i64, ValidationError> {
        if end < start { return Err(ValidationError::InvalidRange); }
        end.checked_sub(start).ok_or(ValidationError::Overflow)
    }
}
pub mod operations {
    use super::ValidationError;
    /// Returns attainment in basis points; no implicit cap at 100%.
    pub fn attainment(actual: u64, target: u64) -> Result<u64, ValidationError> {
        if target == 0 { return Err(ValidationError::InvalidRange); }
        u64::try_from(u128::from(actual) * 10_000 / u128::from(target)).map_err(|_| ValidationError::Overflow)
    }
}
pub mod performance {
    use super::ValidationError;
    /// Scores and weights are basis points; weights must total 100%.
    pub fn weighted_score(items: &[(u32,u32)]) -> Result<u32, ValidationError> {
        let (sum,weight) = items.iter().try_fold((0u64,0u64), |(s,w), &(score,weight)| {
            if score > 10_000 || weight > 10_000 { return Err(ValidationError::InvalidRange); }
            Ok((s.checked_add(u64::from(score)*u64::from(weight)).ok_or(ValidationError::Overflow)?,
                w.checked_add(u64::from(weight)).ok_or(ValidationError::Overflow)?))
        })?;
        if weight != 10_000 { return Err(ValidationError::InvalidRange); }
        Ok((sum / weight) as u32)
    }
}
pub mod training {
    pub fn competency_gap(required: u32, assessed: u32) -> u32 { required.saturating_sub(assessed) }
}
pub mod recruitment {
    use super::ValidationError;
    /// Evidence must be obtained from the database in the same transaction as hiring.
    pub fn validate_hiring(accepted_offer: bool, authorized: bool) -> Result<(), ValidationError> {
        if !authorized { return Err(ValidationError::Forbidden); }
        if !accepted_offer { return Err(ValidationError::MissingEvidence); }
        Ok(())
    }
}
pub mod self_service {
    /// IDs must come from authenticated identity and persisted resource ownership.
    pub fn owns_resource(employee: u64, owner: u64) -> bool { employee != 0 && employee == owner }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn hr_period() { assert!(hr::validate_period(5,Some(4)).is_err()); }
    #[test] fn payroll_net() { assert_eq!(finance::net_amount(&[1000,200],&[300]),Ok(900)); assert!(finance::net_amount(&[i64::MAX,1],&[]).is_err()); }
    #[test] fn overnight() { assert_eq!(attendance::elapsed_seconds(86300,86500),Ok(200)); }
    #[test] fn target() { assert_eq!(operations::attainment(120,100),Ok(12000)); assert!(operations::attainment(1,0).is_err()); }
    #[test] fn weighted() { assert_eq!(performance::weighted_score(&[(8000,5000),(10000,5000)]),Ok(9000)); assert!(performance::weighted_score(&[(8000,5000)]).is_err()); }
    #[test] fn gap() { assert_eq!(training::competency_gap(3,5),0); }
    #[test] fn hiring() { assert!(recruitment::validate_hiring(false,true).is_err()); }
    #[test] fn ownership() { assert!(!self_service::owns_resource(0,0)); assert!(!self_service::owns_resource(1,2)); }
}
