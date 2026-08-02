use axum::{
    extract::{Extension, Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use serde_json::json;
use sqlx::Row;
use uuid::Uuid;

use crate::{
    auth::Claims,
    error::{AppError, AppResult},
    models::{Bill, BillQuery, BillWithPatientName, CreateBillRequest},
    state::AppState,
};

pub async fn list_bills(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Query(params): Query<BillQuery>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    // Column order must match BillWithPatientName struct:
    // id, patient_id, total_amount, status, items, created_at, paid_at, tenant_id, patient_name
    let bills = sqlx::query_as::<_, BillWithPatientName>(
        "SELECT \
           b.id, \
           b.patient_id, \
           b.total_amount, \
           b.status, \
           b.items, \
           b.created_at, \
           b.paid_at, \
           b.tenant_id, \
           (p.first_name || ' ' || p.last_name) AS patient_name \
         FROM bills b \
         JOIN patients p ON p.id = b.patient_id \
         WHERE b.tenant_id = $1 \
           AND ($2::TEXT IS NULL OR b.status = $2) \
         ORDER BY b.created_at DESC",
    )
    .bind(tenant_id)
    .bind(params.status.as_deref())
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(json!({ "success": true, "data": bills })))
}

pub async fn create_bill(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Json(body): Json<CreateBillRequest>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    if body.items.is_empty() {
        return Err(AppError::BadRequest(
            "At least one bill item is required".to_string(),
        ));
    }
    for item in &body.items {
        if item.description.trim().is_empty() {
            return Err(AppError::BadRequest(
                "Item description cannot be empty".to_string(),
            ));
        }
        if item.amount < 0.0 {
            return Err(AppError::BadRequest(
                "Item amount cannot be negative".to_string(),
            ));
        }
    }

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

    let total_amount: f64 = body.items.iter().map(|i| i.amount).sum();
    let items_json = serde_json::to_value(&body.items)
        .map_err(|e| AppError::InternalError(format!("Failed to serialize items: {}", e)))?;

    // Column order must match Bill struct:
    // id, patient_id, total_amount, status, items, created_at, paid_at, tenant_id
    let bill = sqlx::query_as::<_, Bill>(
        "INSERT INTO bills (tenant_id, patient_id, total_amount, items) \
         VALUES ($1, $2, $3, $4) \
         RETURNING id, patient_id, total_amount, status, items, created_at, paid_at, tenant_id",
    )
    .bind(tenant_id)
    .bind(body.patient_id)
    .bind(total_amount)
    .bind(items_json)
    .fetch_one(&state.pool)
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({ "success": true, "data": bill })),
    ))
}

pub async fn get_bill(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    // Column order must match Bill struct:
    // id, patient_id, total_amount, status, items, created_at, paid_at, tenant_id
    let bill = sqlx::query_as::<_, Bill>(
        "SELECT id, patient_id, total_amount, status, items, created_at, paid_at, tenant_id \
         FROM bills \
         WHERE id = $1 AND tenant_id = $2",
    )
    .bind(id)
    .bind(tenant_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Bill {} not found", id)))?;

    Ok(Json(json!({ "success": true, "data": bill })))
}

pub async fn pay_bill(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    // Check existence and current status
    let current = sqlx::query("SELECT status FROM bills WHERE id = $1 AND tenant_id = $2")
        .bind(id)
        .bind(tenant_id)
        .fetch_optional(&state.pool)
        .await?
        .ok_or_else(|| AppError::NotFound(format!("Bill {} not found", id)))?;

    let status: String = current
        .try_get("status")
        .map_err(|_| AppError::InternalError("Failed to read bill status".to_string()))?;

    if status == "paid" {
        return Err(AppError::BadRequest("Bill is already paid".to_string()));
    }

    // Column order must match Bill struct:
    // id, patient_id, total_amount, status, items, created_at, paid_at, tenant_id
    let bill = sqlx::query_as::<_, Bill>(
        "UPDATE bills \
         SET status = 'paid', paid_at = NOW() \
         WHERE id = $1 AND tenant_id = $2 \
         RETURNING id, patient_id, total_amount, status, items, created_at, paid_at, tenant_id",
    )
    .bind(id)
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;

    Ok(Json(json!({ "success": true, "data": bill })))
}
