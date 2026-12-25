use maraichage::config::Config;
use maraichage::content::CourseCatalog;
use maraichage::db::Db;
use maraichage::{build_router, AppState};
use std::sync::Arc;
use tokio::net::TcpListener;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_ansi(std::env::var_os("NO_COLOR").is_none())
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("maraichage=info,tower_http=info")),
        )
        .init();

    let config = Config::from_env().unwrap_or_else(|e| {
        eprintln!("Erreur de configuration: {e}");
        std::process::exit(1);
    });

    let catalog = CourseCatalog::load().unwrap_or_else(|e| {
        eprintln!("Erreur de chargement du cours: {e}");
        std::process::exit(1);
    });

    let db = Db::open(&config.db_path).unwrap_or_else(|e| {
        eprintln!("Erreur SQLite: {e}");
        std::process::exit(1);
    });
    if let Ok(purged) = db.cleanup_expired_sessions() {
        if purged > 0 {
            tracing::info!("Sessions expirées nettoyées au démarrage : {purged}");
        }
    }

    tracing::info!(
        "Cours chargé : {} chapitres publiés sur {} modules",
        catalog.published_order.len(),
        catalog.modules.len()
    );

    let cleanup_db = db.clone();
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(6 * 3600));
        interval.tick().await;
        loop {
            interval.tick().await;
            if let Err(e) = cleanup_db.cleanup_expired_sessions_async().await {
                tracing::error!("Erreur lors du nettoyage des sessions expirées: {e}");
            }
        }
    });

    let bind_addr = config.bind_addr;
    let state = AppState {
        config: Arc::new(config),
        db,
        catalog: Arc::new(catalog),
        auth_limiter: maraichage::AuthRateLimiter::default(),
    };

    let app = build_router(state);
    let listener = TcpListener::bind(bind_addr).await.unwrap_or_else(|e| {
        eprintln!("Impossible d'écouter sur {bind_addr}: {e}");
        std::process::exit(1);
    });

    tracing::info!("Serveur maraîchage prêt sur http://{bind_addr}");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("Erreur fatale du serveur HTTP");
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut sig) =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            sig.recv().await;
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
    tracing::info!("Arrêt propre du serveur…");
}
