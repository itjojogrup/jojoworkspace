// Generate PostgreSQL plan checks without running business mutations.
fn main() {
    let mut test = serde_json::json!({"name":"Example","code":"TEST","company":"1","brand":"1","position":"1","division":"1","location":"1","zone":"Asia/Pontianak","exitDate":"2025-01-01","exitReason":"1","revision":"1","reason":"Test","join":"2024-01-01","employment":"PKWT","description":"Test","count":"1","id":"1","from":"Applied","to":"Screening"});
    let mut checks = vec![];
    for op in [
        "read", "brand", "company", "location", "division", "position", "reason", "create", "edit",
        "exit", "job", "stage",
    ] {
        test["action"] = op.into();
        let stmt = workspace_core::admin::statement(&test).unwrap();
        checks.push(format!(
            "EXPLAIN {}",
            stmt.replace("$1", "repeat('0',64)")
                .replace("$2", &format!("'{}'", test))
        ));
    }
    println!("{}", serde_json::to_string(&checks).unwrap());
}
