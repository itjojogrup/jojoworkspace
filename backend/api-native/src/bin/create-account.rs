#[path = "../db.rs"]
mod db;
use argon2::{password_hash::SaltString, Argon2, PasswordHasher};
#[tokio::main]
async fn main() -> Result<(), String> {
    let args: Vec<_> = std::env::args().collect();
    if args.len() != 4 {
        return Err(
            "Usage: create-account ORGANIZATION_UUID EMAIL ROLE (password via stdin)".into(),
        );
    }
    let mut input = String::new();
    std::io::stdin()
        .read_line(&mut input)
        .map_err(|_| "Cannot read password")?;
    let password = input.trim_end_matches(['\r', '\n']);
    if !(12..=512).contains(&password.len()) {
        return Err("Use 12–512 bytes".into());
    }
    let hash = Argon2::default()
        .hash_password(
            password.as_bytes(),
            &SaltString::generate(&mut rand_core::OsRng),
        )
        .map_err(|_| "Hash failed")?
        .to_string();
    let db = db::connect().await.map_err(|_| "Connection failed")?;
    db.execute("INSERT INTO jojo_workspace_dev.users(organization_id,email,role_id,password_hash,name) VALUES($1::text::uuid,lower(trim($2)),(SELECT id FROM jojo_workspace_dev.roles WHERE code=$3),$4,left(trim($2),120))",&[&args[1],&args[2],&args[3],&hash]).await.map_err(|_|"Account creation failed. Check organization, unique email, role and permissions.")?;
    println!("Account created");
    Ok(())
}
