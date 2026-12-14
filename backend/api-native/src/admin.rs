use axum::{
    http::{HeaderMap, StatusCode as Code},
    Json,
};
use serde_json::Value;
use sha2::{Digest, Sha256};
pub async fn run(
    headers: HeaderMap,
    Json(data): Json<Value>,
) -> Result<([(&'static str, &'static str); 1], Json<Value>), Code> {
    let token = headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .filter(|v| v.len() == 64 && v.bytes().all(|b| b.is_ascii_hexdigit()))
        .ok_or(Code::UNAUTHORIZED)?;
    let hash = format!("{:x}", Sha256::digest(token.as_bytes()));
    let sql = workspace_core::admin::statement(&data).ok_or(Code::BAD_REQUEST)?;
    let row = crate::db::connect()
        .await?
        .query_opt(&sql, &[&hash, &data.to_string()])
        .await
        .map_err(|e| match e.code().map(|c| c.code()) {
            Some("23505") => Code::CONFLICT,
            Some(c) if c.starts_with("22") || c.starts_with("23") => Code::BAD_REQUEST,
            _ => Code::SERVICE_UNAVAILABLE,
        })?
        .ok_or(Code::FORBIDDEN)?;
    let value =
        serde_json::from_str(row.get::<_, &str>(0)).map_err(|_| Code::SERVICE_UNAVAILABLE)?;
    Ok(([("cache-control", "no-store")], Json(value)))
}
