use axum::{
    http::{HeaderMap, StatusCode as Code},
    Json,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Search {
    query: String,
    active: Option<bool>,
    page: i32,
}
#[derive(Serialize)]
struct Employee {
    code: Option<String>,
    name: Option<String>,
    company: String,
    brand: String,
    position: Option<String>,
    location: Option<String>,
    active: Option<bool>,
}
#[derive(Serialize)]
pub struct Directory {
    rows: Vec<Employee>,
    more: bool,
    mapped: bool,
}
const DOWN: Code = Code::SERVICE_UNAVAILABLE;
pub async fn search(
    headers: HeaderMap,
    Json(input): Json<Search>,
) -> Result<([(&'static str, &'static str); 1], Json<Directory>), Code> {
    let token = headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .filter(|s| s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit()))
        .ok_or(Code::UNAUTHORIZED)?;
    if !(0..=100000).contains(&input.page) || input.query.len() > 300 || input.query.contains('\0')
    {
        return Err(Code::BAD_REQUEST);
    }
    let hash = Sha256::digest(token.as_bytes()).to_vec();
    let mut db = crate::db::connect().await?;
    let tx = db.transaction().await.map_err(|_| DOWN)?;
    let auth = tx
        .query_opt(
            "SELECT a.organization_id::text,a.role_code,m.enabled
 FROM jojo_workspace_dev.account_session s
 JOIN jojo_workspace_dev.session_principal a ON a.id=s.account_id
 JOIN jojo_workspace_dev.module_setting m ON m.organization_id=a.organization_id AND m.module_code='hr'
 WHERE s.token_hash=$1 AND a.enabled AND s.expires_at>clock_timestamp() FOR SHARE OF a,s,m",
            &[&hash],
        )
        .await
        .map_err(|_| DOWN)?
        .ok_or(Code::UNAUTHORIZED)?;
    if !auth.get::<_, bool>(2) || !matches!(auth.get::<_, &str>(1), "owner" | "hr") {
        return Err(Code::FORBIDDEN);
    }
    let org: String = auth.get(0);
    let mapped=tx.query_one("SELECT EXISTS(SELECT 1 FROM jojo_workspace_dev.hr_company WHERE organization_id=$1::text::uuid)",&[&org]).await.map_err(|_|DOWN)?.get(0);
    let result=tx.query("SELECT code,name,company,brand,position_name,location,active FROM jojo_workspace_dev.hr_directory
 WHERE organization_id=$1::text::uuid AND ($2::boolean IS NULL OR active=$2)
 AND strpos(lower(concat_ws(' ',code,name,company,brand,position_name,location)),lower($3))>0
 ORDER BY name,id LIMIT 21 OFFSET $4::integer",&[&org,&input.active,&input.query.trim(),&(input.page*20)]).await.map_err(|_|DOWN)?;
    let more = result.len() > 20;
    let rows = result
        .into_iter()
        .take(20)
        .map(|r| Employee {
            code: r.get(0),
            name: r.get(1),
            company: r.get(2),
            brand: r.get(3),
            position: r.get(4),
            location: r.get(5),
            active: r.get(6),
        })
        .collect();
    tx.commit().await.map_err(|_| DOWN)?;
    Ok((
        [("cache-control", "no-store")],
        Json(Directory { rows, more, mapped }),
    ))
}
