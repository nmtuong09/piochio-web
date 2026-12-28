#![forbid(unsafe_code)]
#![cfg_attr(not(test), deny(clippy::unwrap_used))]

use std::process::ExitCode;
use std::sync::Arc;

use app_host::{AppState, Config, PgLookup, router};
use object_store::local::LocalFileSystem;

#[tokio::main]
async fn main() -> ExitCode {
    tracing_subscriber::fmt()
        .json()
        .with_max_level(tracing::Level::INFO)
        .init();
    match run().await {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("app-host không khởi động được: {message}");
            ExitCode::FAILURE
        }
    }
}

async fn run() -> Result<(), String> {
    let config = Config::from_vars(|name| std::env::var(name).ok())?;
    let lookup = PgLookup::connect_lazy(&config.database_url)?;
    let store = LocalFileSystem::new_with_prefix(&config.storage_dir)
        .map_err(|error| format!("STORAGE_DIR không dùng được: {error}"))?;
    let app = router(AppState::new(
        Arc::new(lookup),
        Arc::new(store),
        &config.app_origin,
        &config.preview_secret,
    )?);

    let listener = tokio::net::TcpListener::bind(("0.0.0.0", config.port))
        .await
        .map_err(|error| format!("PORT {}: {error}", config.port))?;
    tracing::info!(port = config.port, "app-host đang nghe");
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown())
        .await
        .map_err(|error| error.to_string())
}

/// Trong container tiến trình là PID 1, không tự xử lý thì `docker stop` phải chờ hết hạn.
async fn shutdown() {
    #[cfg(unix)]
    {
        use tokio::signal::unix::{SignalKind, signal};
        if let Ok(mut terminate) = signal(SignalKind::terminate()) {
            tokio::select! {
                _ = terminate.recv() => {}
                _ = tokio::signal::ctrl_c() => {}
            }
            return;
        }
    }
    let _ = tokio::signal::ctrl_c().await;
}
