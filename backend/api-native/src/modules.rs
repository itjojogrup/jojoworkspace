use axum::{
    http::{HeaderMap, StatusCode as Code},
    Json,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tokio_postgres::{Error, NoTls};

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Change {
    revision: i64,
    active: Vec<String>,
    mode: String,
}
#[derive(Serialize)]
pub struct View {
    organization: String,
    revision: i64,
    active: Vec<String>,
    mode: String,
    manage: bool,
}
type Reply = Result<([(&'static str, &'static str); 1], Json<View>), Code>;

pub async fn read(headers: HeaderMap) -> Reply {
    handle(headers, None).await
}
pub async fn write(headers: HeaderMap, Json(change): Json<Change>) -> Reply {
    handle(headers, Some(change)).await
}

fn failure(e: Error) -> Code {
    if e.code() == Some(&tokio_postgres::error::SqlState::CHECK_VIOLATION) {
        Code::CONFLICT
    } else {
        Code::SERVICE_UNAVAILABLE
    }
}
async fn handle(headers: HeaderMap, change: Option<Change>) -> Reply {
    let token = headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .filter(|v| v.len() == 64 && v.bytes().all(|b| b.is_ascii_hexdigit()))
        .ok_or(Code::UNAUTHORIZED)?;
    let hash = Sha256::digest(token.as_bytes()).to_vec();
    let password = std::env::var("MODULE_DB_PASSWORD")
        .ok()
        .filter(|s| !s.is_empty())
        .ok_or(Code::SERVICE_UNAVAILABLE)?;
    let (mut db, conn) = tokio_postgres::Config::new()
        .host(&std::env::var("MODULE_DB_HOST").unwrap_or_else(|_| "db".into()))
        .port(
            std::env::var("MODULE_DB_PORT")
                .unwrap_or_else(|_| "5432".into())
                .parse()
                .map_err(|_| Code::SERVICE_UNAVAILABLE)?,
        )
        .user("workspace")
        .dbname("workspace")
        .password(password)
        .connect(NoTls)
        .await
        .map_err(failure)?;
    tokio::spawn(async move {
        let _ = conn.await;
    });
    let tx = db.transaction().await.map_err(failure)?;
    let row = tx
        .query_opt(
            "SELECT o.id::text,o.name,o.module_revision,s.actor_id::text,s.can_manage
 FROM workspace_core.module_session s JOIN workspace_core.organization o ON o.id=s.organization_id
 WHERE s.token_hash=$1 AND s.expires_at>clock_timestamp() FOR UPDATE OF o FOR SHARE OF s",
            &[&hash],
        )
        .await
        .map_err(failure)?
        .ok_or(Code::UNAUTHORIZED)?;
    let org: String = row.get(0);
    let actor: String = row.get(3);
    let mut view = View {
        organization: row.get(1),
        revision: row.get(2),
        manage: row.get(4),
        active: vec![],
        mode: "manual".into(),
    };
    let mut known = vec![];
    for r in tx.query("SELECT module_code,enabled FROM workspace_core.module_setting WHERE organization_id=$1::text::uuid ORDER BY module_code",&[&org]).await.map_err(failure)? {
 let code:String=r.get(0);
 if r.get::<_,bool>(1){view.active.push(code.clone());}
 known.push(code);
 }
    if let Some(src)=tx.query_opt("SELECT mode,source_module FROM workspace_core.source_setting WHERE organization_id=$1::text::uuid AND target_module='finance' AND data_key='overtime'",&[&org]).await.map_err(failure)?{
 view.mode=src.get(0);
 if src.get::<_,Option<String>>(1).is_some_and(|s|s!="attendance"){return Err(Code::CONFLICT);}
 }
    if let Some(mut next) = change {
        if !view.manage {
            return Err(Code::FORBIDDEN);
        }
        if view.revision != next.revision {
            return Err(Code::CONFLICT);
        }
        next.active.sort();
        if next.active.windows(2).any(|w| w[0] == w[1])
            || next.active.iter().any(|id| !known.contains(id))
        {
            return Err(Code::BAD_REQUEST);
        }
        let on = |id: &str| next.active.iter().any(|s| s == id);
        let source = match next.mode.as_str() {
            "manual" | "import" => None,
            "integrated" | "hybrid" if on("attendance") => Some("attendance"),
            _ => return Err(Code::BAD_REQUEST),
        };
        // Enable sources before connecting. Disconnect integrations before disabling sources.
        tx.execute("UPDATE workspace_core.module_setting SET enabled=true WHERE organization_id=$1::text::uuid AND NOT enabled AND module_code=ANY($2)",&[&org,&next.active]).await.map_err(failure)?;
        if next.mode != view.mode {
            if !on("finance") && !view.active.iter().any(|s| s == "finance") {
                return Err(Code::CONFLICT);
            }
            tx.execute("INSERT INTO workspace_core.source_setting VALUES ($1::text::uuid,'finance','overtime',$2,$3)
 ON CONFLICT(organization_id,target_module,data_key) DO UPDATE SET mode=excluded.mode,source_module=excluded.source_module",&[&org,&next.mode,&source]).await.map_err(failure)?;
        }
        tx.execute("UPDATE workspace_core.module_setting SET enabled=false WHERE organization_id=$1::text::uuid AND enabled AND NOT(module_code=ANY($2))",&[&org,&next.active]).await.map_err(failure)?;
        tx.execute("UPDATE workspace_core.organization SET module_revision=module_revision+1 WHERE id=$1::text::uuid",&[&org]).await.map_err(failure)?;
        view.revision += 1;
        view.mode = next.mode;
        view.active = next.active;
        tx.execute("INSERT INTO workspace_core.module_audit(organization_id,revision,actor_id,active,overtime_mode) VALUES($1::text::uuid,$2,$3::text::uuid,$4,$5)",&[&org,&view.revision,&actor,&view.active,&view.mode]).await.map_err(failure)?;
    }
    tx.commit().await.map_err(failure)?;
    Ok(([("cache-control", "no-store")], Json(view)))
}
