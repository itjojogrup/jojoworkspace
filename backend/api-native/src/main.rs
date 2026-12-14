mod admin;
mod auth;
mod db;
mod employees;
mod modules;
use axum::{routing::get, Json, Router};
#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/hr/admin", axum::routing::post(admin::run))
        .route("/employees/search", axum::routing::post(employees::search))
        .route(
            "/session",
            axum::routing::post(auth::login).delete(auth::logout),
        )
        .route("/modules", get(modules::read).put(modules::write))
        .route("/health", get(|| async { "ok" }))
        .route(
            "/catalog/defaults",
            get(|| async { Json(workspace_core::defaults()) }),
        );
    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080")
        .await
        .expect("bind API");
    axum::serve(listener, app).await.expect("serve API");
}
