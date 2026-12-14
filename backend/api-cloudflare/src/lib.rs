mod directory;
use worker::*;
#[event(fetch)]
pub async fn main(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    Router::new()
        .post_async("/hr/admin", directory::admin)
        .post_async("/employees/search", directory::search)
        .get("/health", |_, _| Response::ok("ok"))
        .get("/catalog/defaults", |_, _| {
            Response::from_json(&workspace_core::defaults())
        })
        .run(req, env)
        .await
}
