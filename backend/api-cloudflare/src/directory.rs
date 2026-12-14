use serde::Deserialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use worker::*;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Search {
    query: String,
    active: Option<bool>,
    page: i32,
}

async fn query(env: &Env, body: Value) -> Result<Value> {
    let url = env.secret("WORKSPACE_DATABASE_URL")?.to_string();
    let host = env.var("NEON_DEV_HOST")?.to_string();
    let parsed = Url::parse(&url)?;
    if !matches!(parsed.scheme(), "postgres" | "postgresql")
        || parsed.host_str() != Some(host.as_str())
        || !host.ends_with(".neon.tech")
        || parsed.path() != "/neondb"
        || parsed.username() == "neondb_owner"
        || parsed.password().is_none()
    {
        return Err(Error::RustError("invalid dev binding".into()));
    }
    let (_, domain) = host
        .split_once('.')
        .ok_or_else(|| Error::RustError("invalid host".into()))?;
    let headers = Headers::new();
    headers.set("Neon-Connection-String", &url)?;
    headers.set("Content-Type", "application/json")?;
    headers.set("Neon-Array-Mode", "false")?;
    headers.set("Neon-Raw-Text-Output", "false")?;
    let mut init = RequestInit::new();
    init.with_method(Method::Post)
        .with_redirect(RequestRedirect::Manual)
        .with_headers(headers)
        .with_body(Some(body.to_string().into()));
    let req = Request::new_with_init(&format!("https://api.{domain}/sql"), &init)?;
    let mut res = Fetch::Request(req).send().await?;
    if res.status_code() != 200 {
        return Err(Error::RustError("db unavailable".into()));
    }
    res.json().await
}

pub async fn search(mut req: Request, ctx: RouteContext<()>) -> Result<Response> {
    let auth = req.headers().get("authorization")?.unwrap_or_default();
    let Some(token) = auth
        .strip_prefix("Bearer ")
        .filter(|s| s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit()))
    else {
        return Response::error("Unauthorized", 401);
    };
    let Ok(input) = req.json::<Search>().await else {
        return Response::error("Invalid request", 400);
    };
    if !(0..=100000).contains(&input.page) || input.query.len() > 300 || input.query.contains('\0')
    {
        return Response::error("Invalid request", 400);
    }
    let hash = format!("{:x}", Sha256::digest(token.as_bytes()));
    let Ok(data) = query(&ctx.env,json!({"query":include_str!("directory.sql"),"params":[hash,input.active.map(|b|b.to_string()),input.query.trim(),(input.page*20).to_string()]})).await else {
        return Response::error("Directory unavailable", 503);
    };
    let Some(results) = data["rows"].as_array() else {
        return Response::error("Directory unavailable", 503);
    };
    let Some(row) = results.first() else {
        return Response::error("Unauthorized", 401);
    };
    if row["permitted"] != true {
        return Response::error("Forbidden", 403);
    }
    let Some(rows) = row["employees"].as_array() else {
        return Response::error("Directory unavailable", 503);
    };
    let mut response = Response::from_json(
        &json!({"rows":&rows[..rows.len().min(20)],"more":rows.len()>20,"mapped":row["mapped"]}),
    )?;
    response.headers_mut().set("Cache-Control", "no-store")?;
    Ok(response)
}

pub async fn admin(mut req: Request, ctx: RouteContext<()>) -> Result<Response> {
    let auth = req.headers().get("authorization")?.unwrap_or_default();
    let Some(token) = auth
        .strip_prefix("Bearer ")
        .filter(|s| s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit()))
    else {
        return Response::error("Unauthorized", 401);
    };
    let Ok(data) = req.json::<Value>().await else {
        return Response::error("Invalid input", 400);
    };
    let Some(sql) = workspace_core::admin::statement(&data) else {
        return Response::error("Invalid operation", 400);
    };
    let hash = format!("{:x}", Sha256::digest(token.as_bytes()));
    let Ok(result) = query(
        &ctx.env,
        json!({"query":sql,"params":[hash,data.to_string()]}),
    )
    .await
    else {
        return Response::error("Unavailable", 503);
    };
    let Some(payload) = result["rows"][0]["payload"].as_str() else {
        return Response::error("Forbidden or stale", 403);
    };
    let Ok(value) = serde_json::from_str::<Value>(payload) else {
        return Response::error("Unavailable", 503);
    };
    let mut res = Response::from_json(&value)?;
    res.headers_mut().set("Cache-Control", "no-store")?;
    Ok(res)
}
