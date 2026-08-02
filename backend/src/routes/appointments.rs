use axum::{
    extract::{Extension, Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use serde_json::json;
use uuid::Uuid;

use crate::{
    auth::Claims,
    error::{AppError, AppResult},
    models::{
        Appointment, AppointmentQuery, AppointmentWithNames, CreateAppointmentRequest,
        UpdateAppointmentRequest,
    },
    state::AppState,
};

pub async fn list_appointments(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Query(params): Query<AppointmentQuery>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let date_filter = params
        .date
        .as_deref()
        .and_then(|d| d.parse::<chrono::NaiveDate>().ok());

    // Column order in SELECT must exactly match AppointmentWithNames field order:
    // id, patient_id, doctor_id, scheduled_at, reason, notes, status, created_at, tenant_id,
    // patient_name, doctor_name
    let appointments = sqlx::query_as::<_, AppointmentWithNames>(
        "SELECT \
           a.id, \
           a.patient_id, \
           a.doctor_id, \
           a.scheduled_at, \
           a.reason, \
           a.notes, \
           a.status, \
           a.created_at, \
           a.tenant_id, \
           (p.first_name || ' ' || p.last_name) AS patient_name, \
           (d.first_name || ' ' || d.last_name) AS doctor_name \
         FROM appointments a \
         JOIN patients p ON p.id = a.patient_id \
         JOIN doctors  d ON d.id = a.doctor_id \
         WHERE a.tenant_id = $1 \
           AND ($2::DATE IS NULL OR a.scheduled_at::date = $2::DATE) \
           AND ($3::UUID IS NULL OR a.doctor_id = $3) \
           AND ($4::TEXT IS NULL OR a.status = $4) \
         ORDER BY a.scheduled_at ASC",
    )
    .bind(tenant_id)
    .bind(date_filter)
    .bind(params.doctor_id)
    .bind(params.status.as_deref())
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(json!({ "success": true, "data": appointments })))
}

pub async fn create_appointment(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Json(body): Json<CreateAppointmentRequest>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    if body.reason.trim().is_empty() {
        return Err(AppError::BadRequest("reason is required".to_string()));
    }

    // Verify patient belongs to this tenant
    let patient_ok: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM patients WHERE id = $1 AND tenant_id = $2)",
    )
    .bind(body.patient_id)
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;
    if !patient_ok {
        return Err(AppError::NotFound(format!(
            "Patient {} not found",
            body.patient_id
        )));
    }

    // Verify doctor belongs to this tenant
    let doctor_ok: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM doctors WHERE id = $1 AND tenant_id = $2)",
    )
    .bind(body.doctor_id)
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;
    if !doctor_ok {
        return Err(AppError::NotFound(format!(
            "Doctor {} not found",
            body.doctor_id
        )));
    }

    let appt = sqlx::query_as::<_, Appointment>(
        "INSERT INTO appointments (tenant_id, patient_id, doctor_id, scheduled_at, reason, notes) \
         VALUES ($1, $2, $3, $4, $5, $6) \
         RETURNING id, patient_id, doctor_id, scheduled_at, reason, notes, status, created_at, tenant_id",
    )
    .bind(tenant_id)
    .bind(body.patient_id)
    .bind(body.doctor_id)
    .bind(body.scheduled_at)
    .bind(body.reason.trim())
    .bind(body.notes.as_deref().map(str::trim))
    .fetch_one(&state.pool)
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({ "success": true, "data": appt })),
    ))
}

pub async fn update_appointment(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
    Json(body): Json<UpdateAppointmentRequest>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    if let Some(ref status) = body.status {
        if !["scheduled", "completed", "cancelled"].contains(&status.as_str()) {
            return Err(AppError::BadRequest(
                "status must be 'scheduled', 'completed', or 'cancelled'".to_string(),
            ));
        }
    }

    let appt = sqlx::query_as::<_, Appointment>(
        "UPDATE appointments SET \
           status       = COALESCE($1, status), \
           notes        = COALESCE($2, notes), \
           scheduled_at = COALESCE($3, scheduled_at), \
           reason       = COALESCE($4, reason) \
         WHERE id = $5 AND tenant_id = $6 \
         RETURNING id, patient_id, doctor_id, scheduled_at, reason, notes, status, created_at, tenant_id",
    )
    .bind(body.status.as_deref())
    .bind(body.notes.as_deref())
    .bind(body.scheduled_at)
    .bind(body.reason.as_deref())
    .bind(id)
    .bind(tenant_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Appointment {} not found", id)))?;

    Ok(Json(json!({ "success": true, "data": appt })))
}

pub async fn delete_appointment(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let result =
        sqlx::query("DELETE FROM appointments WHERE id = $1 AND tenant_id = $2")
            .bind(id)
            .bind(tenant_id)
            .execute(&state.pool)
            .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Appointment {} not found", id)));
    }

    Ok(Json(json!({ "success": true })))
}
