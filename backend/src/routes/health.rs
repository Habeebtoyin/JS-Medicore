use axum::{http::StatusCode, response::IntoResponse, Json};
use serde_json::json;

pub async fn health_handler() -> impl IntoResponse {
    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "service": "hospital-management-api",
            "version": "1.0.0"
        })),
    )
}
