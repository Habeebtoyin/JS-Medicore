use axum::{extract::State, response::IntoResponse, Json};
use serde_json::json;
use uuid::Uuid;

use crate::{
    auth::Claims,
    error::{AppError, AppResult},
    state::AppState,
};

pub async fn get_stats(
    State(state): State<AppState>,
    axum::extract::Extension(claims): axum::extract::Extension<Claims>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let total_patients: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM patients WHERE tenant_id = $1")
            .bind(tenant_id)
            .fetch_one(&state.pool)
            .await?;

    let today_appointments: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM appointments WHERE tenant_id = $1 AND scheduled_at::date = CURRENT_DATE",
    )
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;

    let available_beds: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM beds WHERE tenant_id = $1 AND is_occupied = FALSE",
    )
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;

    let occupied_beds: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM beds WHERE tenant_id = $1 AND is_occupied = TRUE",
    )
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;

    let pending_bills: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM bills WHERE tenant_id = $1 AND status = 'pending'",
    )
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;

    let admitted_patients: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM patients WHERE tenant_id = $1 AND status = 'admitted'",
    )
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;

    let active_doctors: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM doctors WHERE tenant_id = $1 AND status = 'active'",
    )
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;

    Ok(Json(json!({
        "success": true,
        "data": {
            "totalPatients":     total_patients,
            "todayAppointments": today_appointments,
            "availableBeds":     available_beds,
            "occupiedBeds":      occupied_beds,
            "pendingBills":      pending_bills,
            "admittedPatients":  admitted_patients,
            "activeDoctors":     active_doctors,
        }
    })))
}
