use axum::{
    extract::{Extension, Path, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use serde_json::json;
use uuid::Uuid;

use crate::{
    auth::Claims,
    error::{AppError, AppResult},
    models::{CreateDoctorRequest, Doctor, UpdateDoctorRequest},
    state::AppState,
};

pub async fn list_doctors(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let doctors = sqlx::query_as::<_, Doctor>(
        "SELECT id, first_name, last_name, specialization, phone, email, status, joined_at, tenant_id \
         FROM doctors \
         WHERE tenant_id = $1 \
         ORDER BY last_name ASC, first_name ASC",
    )
    .bind(tenant_id)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(json!({ "success": true, "data": doctors })))
}

pub async fn create_doctor(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Json(body): Json<CreateDoctorRequest>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    if body.first_name.trim().is_empty() {
        return Err(AppError::BadRequest("firstName is required".to_string()));
    }
    if body.last_name.trim().is_empty() {
        return Err(AppError::BadRequest("lastName is required".to_string()));
    }
    if body.email.trim().is_empty() {
        return Err(AppError::BadRequest("email is required".to_string()));
    }
    if body.specialization.trim().is_empty() {
        return Err(AppError::BadRequest("specialization is required".to_string()));
    }
    if body.phone.trim().is_empty() {
        return Err(AppError::BadRequest("phone is required".to_string()));
    }

    let doctor = sqlx::query_as::<_, Doctor>(
        "INSERT INTO doctors (tenant_id, first_name, last_name, specialization, phone, email) \
         VALUES ($1, $2, $3, $4, $5, $6) \
         RETURNING id, first_name, last_name, specialization, phone, email, status, joined_at, tenant_id",
    )
    .bind(tenant_id)
    .bind(body.first_name.trim())
    .bind(body.last_name.trim())
    .bind(body.specialization.trim())
    .bind(body.phone.trim())
    .bind(body.email.trim().to_lowercase())
    .fetch_one(&state.pool)
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({ "success": true, "data": doctor })),
    ))
}

pub async fn get_doctor(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let doctor = sqlx::query_as::<_, Doctor>(
        "SELECT id, first_name, last_name, specialization, phone, email, status, joined_at, tenant_id \
         FROM doctors \
         WHERE id = $1 AND tenant_id = $2",
    )
    .bind(id)
    .bind(tenant_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Doctor {} not found", id)))?;

    Ok(Json(json!({ "success": true, "data": doctor })))
}

pub async fn update_doctor(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
    Json(body): Json<UpdateDoctorRequest>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    if let Some(ref status) = body.status {
        if !["active", "on_leave"].contains(&status.as_str()) {
            return Err(AppError::BadRequest(
                "status must be 'active' or 'on_leave'".to_string(),
            ));
        }
    }

    let doctor = sqlx::query_as::<_, Doctor>(
        "UPDATE doctors SET \
           first_name     = COALESCE($1, first_name), \
           last_name      = COALESCE($2, last_name), \
           specialization = COALESCE($3, specialization), \
           phone          = COALESCE($4, phone), \
           email          = COALESCE($5, email), \
           status         = COALESCE($6, status) \
         WHERE id = $7 AND tenant_id = $8 \
         RETURNING id, first_name, last_name, specialization, phone, email, status, joined_at, tenant_id",
    )
    .bind(body.first_name.as_deref())
    .bind(body.last_name.as_deref())
    .bind(body.specialization.as_deref())
    .bind(body.phone.as_deref())
    .bind(body.email.as_deref())
    .bind(body.status.as_deref())
    .bind(id)
    .bind(tenant_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Doctor {} not found", id)))?;

    Ok(Json(json!({ "success": true, "data": doctor })))
}

pub async fn delete_doctor(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let result = sqlx::query("DELETE FROM doctors WHERE id = $1 AND tenant_id = $2")
        .bind(id)
        .bind(tenant_id)
        .execute(&state.pool)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Doctor {} not found", id)));
    }

    Ok(Json(json!({ "success": true })))
}
