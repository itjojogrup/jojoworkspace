use argon2::{password_hash::SaltString, Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use axum::{
    http::{HeaderMap, StatusCode as Code},
    Json,
};
use rand_core::{OsRng, RngCore};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tokio::sync::Semaphore;
static SLOTS: Semaphore = Semaphore::const_new(4);
#[derive(Deserialize)]
pub struct Login {
    email: String,
    password: String,
}
#[derive(Serialize)]
pub struct Session {
    token: String,
}
const DOWN: Code = Code::SERVICE_UNAVAILABLE;
pub async fn login(
    Json(input): Json<Login>,
) -> Result<([(&'static str, &'static str); 1], Json<Session>), Code> {
    let email = input.email.trim().to_lowercase();
    if email.len() > 254 || input.password.len() > 512 || input.password.is_empty() {
        return Err(Code::UNAUTHORIZED);
    }
    let permit = SLOTS.try_acquire().map_err(|_| Code::TOO_MANY_REQUESTS)?;
    let mut db = crate::db::connect().await?;
    let tx = db.transaction().await.map_err(|_| DOWN)?;
    let row=tx.query_opt("SELECT account_uuid::text,password_hash FROM jojo_workspace_dev.users WHERE lower(trim(email))=$1 AND is_active=1 AND organization_id IS NOT NULL AND password_hash LIKE '$argon2id$%' AND (locked_until IS NULL OR locked_until<=now()) FOR UPDATE",&[&email]).await.map_err(|_|DOWN)?;
    let hash = row.as_ref().map(|r| r.get::<_, String>(1));
    let valid = tokio::task::spawn_blocking(move || {
        let _permit = permit;
        let algo = Argon2::default();
        if let Some(encoded) = hash {
            PasswordHash::new(&encoded)
                .is_ok_and(|h| algo.verify_password(input.password.as_bytes(), &h).is_ok())
        } else {
            let _ =
                algo.hash_password(input.password.as_bytes(), &SaltString::generate(&mut OsRng));
            false
        }
    })
    .await
    .map_err(|_| DOWN)?;
    let id: String = row.ok_or(Code::UNAUTHORIZED)?.get(0);
    if !valid {
        tx.execute("UPDATE jojo_workspace_dev.users SET failed=(failed+1)%5, locked_until=CASE WHEN failed>=4 THEN now()+interval '15 minutes' END WHERE account_uuid=$1::text::uuid",&[&id]).await.map_err(|_|DOWN)?;
        tx.commit().await.map_err(|_| DOWN)?;
        return Err(Code::UNAUTHORIZED);
    }
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    let token: String = bytes.iter().map(|b| format!("{b:02x}")).collect();
    let digest = Sha256::digest(token.as_bytes()).to_vec();
    tx.execute(
        "UPDATE jojo_workspace_dev.users SET last_login_at=now() AT TIME ZONE 'UTC',failed=0,locked_until=NULL WHERE account_uuid=$1::text::uuid",
        &[&id],
    )
    .await
    .map_err(|_| DOWN)?;
    tx.execute("DELETE FROM jojo_workspace_dev.account_session WHERE account_id=$1::text::uuid AND expires_at<=now()",&[&id]).await.map_err(|_|DOWN)?;
    tx.execute("INSERT INTO jojo_workspace_dev.account_session VALUES($1,$2::text::uuid,now()+interval '30 minutes')",&[&digest,&id]).await.map_err(|_|DOWN)?;
    tx.commit().await.map_err(|_| DOWN)?;
    Ok(([("cache-control", "no-store")], Json(Session { token })))
}
pub async fn logout(headers: HeaderMap) -> Result<Code, Code> {
    let token = headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .ok_or(Code::UNAUTHORIZED)?;
    let digest = Sha256::digest(token.as_bytes()).to_vec();
    crate::db::connect()
        .await?
        .execute(
            "DELETE FROM jojo_workspace_dev.account_session WHERE token_hash=$1",
            &[&digest],
        )
        .await
        .map_err(|_| DOWN)?;
    Ok(Code::NO_CONTENT)
}
