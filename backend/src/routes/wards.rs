use axum::{
    extract::{Extension, Path, State},
    response::IntoResponse,
    Json,
};
use serde_json::json;
use sqlx::Row;
use uuid::Uuid;

use crate::{
    auth::Claims,
    error::{AppError, AppResult},
    models::{AssignBedRequest, BedWithPatient, Ward},
    state::AppState,
};

pub async fn list_wards(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    // Column order must match Ward struct:
    // id, name, ward_type, tenant_id, total_beds, available_beds
    let wards = sqlx::query_as::<_, Ward>(
        "SELECT \
           w.id, \
           w.name, \
           w.ward_type, \
           w.tenant_id, \
           COUNT(b.id)                                      AS total_beds, \
           COUNT(b.id) FILTER (WHERE NOT b.is_occupied)     AS available_beds \
         FROM wards w \
         LEFT JOIN beds b ON b.ward_id = w.id \
         WHERE w.tenant_id = $1 \
         GROUP BY w.id, w.name, w.ward_type, w.tenant_id \
         ORDER BY w.name ASC",
    )
    .bind(tenant_id)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(json!({ "success": true, "data": wards })))
}

pub async fn get_ward_beds(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(ward_id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let ward_exists: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM wards WHERE id = $1 AND tenant_id = $2)",
    )
    .bind(ward_id)
    .bind(tenant_id)
    .fetch_one(&state.pool)
    .await?;

    if !ward_exists {
        return Err(AppError::NotFound(format!("Ward {} not found", ward_id)));
    }

    // Column order must match BedWithPatient struct:
    // id, ward_id, bed_number, is_occupied, patient_id, tenant_id, patient_name
    let beds = sqlx::query_as::<_, BedWithPatient>(
        "SELECT \
           b.id, \
           b.ward_id, \
           b.bed_number, \
           b.is_occupied, \
           b.patient_id, \
           b.tenant_id, \
           CASE WHEN p.id IS NOT NULL \
                THEN p.first_name || ' ' || p.last_name \
                ELSE NULL \
           END AS patient_name \
         FROM beds b \
         LEFT JOIN patients p ON p.id = b.patient_id \
         WHERE b.ward_id = $1 AND b.tenant_id = $2 \
         ORDER BY b.bed_number ASC",
    )
    .bind(ward_id)
    .bind(tenant_id)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(json!({ "success": true, "data": beds })))
}

pub async fn assign_bed(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(bed_id): Path<Uuid>,
    Json(body): Json<AssignBedRequest>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let is_occupied = body.patient_id.is_some();

    if let Some(pid) = body.patient_id {
        let patient_ok: bool = sqlx::query_scalar(
            "SELECT EXISTS(SELECT 1 FROM patients WHERE id = $1 AND tenant_id = $2)",
        )
        .bind(pid)
        .bind(tenant_id)
        .fetch_one(&state.pool)
        .await?;
        if !patient_ok {
            return Err(AppError::NotFound(format!("Patient {} not found", pid)));
        }

        let dup: bool = sqlx::query_scalar(
            "SELECT EXISTS(SELECT 1 FROM beds WHERE patient_id = $1 AND id != $2 AND tenant_id = $3)",
        )
        .bind(pid)
        .bind(bed_id)
        .bind(tenant_id)
        .fetch_one(&state.pool)
        .await?;
        if dup {
            return Err(AppError::Conflict(
                "Patient is already assigned to another bed".to_string(),
            ));
        }
    }

    let row = sqlx::query(
        "UPDATE beds \
         SET patient_id = $1, is_occupied = $2 \
         WHERE id = $3 AND tenant_id = $4 \
         RETURNING id, ward_id, bed_number, is_occupied, patient_id, tenant_id",
    )
    .bind(body.patient_id)
    .bind(is_occupied)
    .bind(bed_id)
    .bind(tenant_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Bed {} not found", bed_id)))?;

    Ok(Json(json!({
        "success": true,
        "data": {
            "id":         row.try_get::<Uuid, _>("id").unwrap_or(bed_id).to_string(),
            "wardId":     row.try_get::<Uuid, _>("ward_id").ok().map(|u: Uuid| u.to_string()),
            "bedNumber":  row.try_get::<String, _>("bed_number").unwrap_or_default(),
            "isOccupied": row.try_get::<bool, _>("is_occupied").unwrap_or(false),
            "patientId":  row.try_get::<Option<Uuid>, _>("patient_id").ok().flatten().map(|u: Uuid| u.to_string()),
        }
    })))
}
