//! Generic workflow primitives. Permission and scope must come from authenticated server state.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum State { Draft, Pending, Approved, Rejected, Executed, Cancelled }
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action { Submit, Approve, Reject, Execute, Cancel }
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Error { Forbidden, SelfApproval, InvalidTransition, StaleVersion, VersionOverflow }

/// Single-step workflow only. Persist via compare-and-swap and audit in one transaction.
pub fn transition(state: State, action: Action, permitted: bool, actor: u64, requester: u64, version: u64, expected: u64) -> Result<(State,u64),Error> {
    if !permitted || actor == 0 || requester == 0 { return Err(Error::Forbidden); }
    if version != expected { return Err(Error::StaleVersion); }
    if matches!(action, Action::Approve | Action::Reject) && actor == requester { return Err(Error::SelfApproval); }
    let next = match (state,action) {
        (State::Draft,Action::Submit) => State::Pending,
        (State::Pending,Action::Approve) => State::Approved,
        (State::Pending,Action::Reject) => State::Rejected,
        (State::Approved,Action::Execute) => State::Executed,
        (State::Draft | State::Pending,Action::Cancel) => State::Cancelled,
        _ => return Err(Error::InvalidTransition),
    };
    Ok((next,version.checked_add(1).ok_or(Error::VersionOverflow)?))
}
#[derive(Debug,Clone,PartialEq,Eq)]
pub struct Scope { pub organization_id: String, pub location_id: Option<u64> }
pub fn scope_allows(grant: &Scope, resource: &Scope) -> bool {
    !grant.organization_id.is_empty() && grant.organization_id == resource.organization_id &&
    match grant.location_id { None => true, Some(id) => resource.location_id == Some(id) }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn approve() { assert_eq!(transition(State::Pending,Action::Approve,true,2,1,3,3),Ok((State::Approved,4))); }
    #[test] fn self_approval() { assert_eq!(transition(State::Pending,Action::Approve,true,1,1,0,0),Err(Error::SelfApproval)); }
    #[test] fn stale() { assert_eq!(transition(State::Pending,Action::Approve,true,2,1,3,2),Err(Error::StaleVersion)); }
    #[test] fn terminal() { assert_eq!(transition(State::Executed,Action::Cancel,true,2,1,3,3),Err(Error::InvalidTransition)); }
    #[test] fn forbidden() { assert_eq!(transition(State::Pending,Action::Approve,false,2,1,3,3),Err(Error::Forbidden)); }
    #[test] fn isolation() {
        let g=Scope{organization_id:"a".into(),location_id:Some(5)};
        assert!(scope_allows(&g,&g));
        assert!(!scope_allows(&g,&Scope{organization_id:"b".into(),location_id:Some(5)}));
        assert!(!scope_allows(&g,&Scope{organization_id:"a".into(),location_id:None}));
        assert!(!scope_allows(&g,&Scope{organization_id:"a".into(),location_id:Some(6)}));
    }
}
