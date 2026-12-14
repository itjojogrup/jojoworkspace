use axum::http::StatusCode as Code;
use tokio_postgres::{Client, NoTls};
fn failure(_: tokio_postgres::Error) -> Code {
    Code::SERVICE_UNAVAILABLE
}
pub async fn connect() -> Result<Client, Code> {
    if let Ok(url) = std::env::var("WORKSPACE_DATABASE_URL") {
        if !url.is_empty() {
            let mut config = url.parse::<tokio_postgres::Config>().map_err(failure)?;
            config.ssl_mode(tokio_postgres::config::SslMode::Require);
            let tls = native_tls::TlsConnector::new().map_err(|_| Code::SERVICE_UNAVAILABLE)?;
            let (db, conn) = config
                .connect(postgres_native_tls::MakeTlsConnector::new(tls))
                .await
                .map_err(failure)?;
            tokio::spawn(async move {
                let _ = conn.await;
            });
            return Ok(db);
        }
    }
    let password = std::env::var("MODULE_DB_PASSWORD")
        .ok()
        .filter(|s| !s.is_empty())
        .ok_or(Code::SERVICE_UNAVAILABLE)?;
    let (db, conn) = tokio_postgres::Config::new()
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
    Ok(db)
}
