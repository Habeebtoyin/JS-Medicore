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
    models::{CreatePatientRequest, Patient, PatientQuery, UpdatePatientRequest},
    state::AppState,
};

pub async fn list_patients(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Query(params): Query<PatientQuery>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let page = params.page.unwrap_or(1).max(1);
    let limit = params.limit.unwrap_or(20).min(100).max(1);
    let offset = (page - 1) * limit;
    let search = params.search.unwrap_or_default();

    let (patients, total): (Vec<Patient>, i64) = if search.is_empty() {
        let p = sqlx::query_as::<_, Patient>(
            "SELECT id, first_name, last_name, date_of_birth, gender, phone, email, \
                    blood_type, address, status, registered_at, tenant_id \
             FROM patients \
             WHERE tenant_id = $1 \
             ORDER BY registered_at DESC \
             LIMIT $2 OFFSET $3",
        )
        .bind(tenant_id)
        .bind(limit)
        .bind(offset)
        .fetch_all(&state.pool)
        .await?;

        let t: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM patients WHERE tenant_id = $1")
                .bind(tenant_id)
                .fetch_one(&state.pool)
                .await?;

        (p, t)
    } else {
        let pattern = format!("%{}%", search.to_lowercase());

        let p = sqlx::query_as::<_, Patient>(
            "SELECT id, first_name, last_name, date_of_birth, gender, phone, email, \
                    blood_type, address, status, registered_at, tenant_id \
             FROM patients \
             WHERE tenant_id = $1 \
               AND (LOWER(first_name) LIKE $2 \
                    OR LOWER(last_name) LIKE $2 \
                    OR LOWER(phone) LIKE $2 \
                    OR LOWER(COALESCE(email, '')) LIKE $2) \
             ORDER BY registered_at DESC \
             LIMIT $3 OFFSET $4",
        )
        .bind(tenant_id)
        .bind(&pattern)
        .bind(limit)
        .bind(offset)
        .fetch_all(&state.pool)
        .await?;

        let t: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM patients \
             WHERE tenant_id = $1 \
               AND (LOWER(first_name) LIKE $2 \
                    OR LOWER(last_name) LIKE $2 \
                    OR LOWER(phone) LIKE $2 \
                    OR LOWER(COALESCE(email, '')) LIKE $2)",
        )
        .bind(tenant_id)
        .bind(&pattern)
        .fetch_one(&state.pool)
        .await?;

        (p, t)
    };

    Ok(Json(json!({
        "success": true,
        "data": patients,
        "meta": {
            "total": total,
            "page": page,
            "limit": limit,
            "totalPages": (total as f64 / limit as f64).ceil() as i64
        }
    })))
}

pub async fn create_patient(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Json(body): Json<CreatePatientRequest>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    if body.first_name.trim().is_empty() {
        return Err(AppError::BadRequest("firstName is required".to_string()));
    }
    if body.last_name.trim().is_empty() {
        return Err(AppError::BadRequest("lastName is required".to_string()));
    }
    if body.phone.trim().is_empty() {
        return Err(AppError::BadRequest("phone is required".to_string()));
    }
    let gender = body.gender.to_lowercase();
    if !["male", "female", "other"].contains(&gender.as_str()) {
        return Err(AppError::BadRequest(
            "gender must be 'male', 'female', or 'other'".to_string(),
        ));
    }

    let patient = sqlx::query_as::<_, Patient>(
        "INSERT INTO patients \
           (tenant_id, first_name, last_name, date_of_birth, gender, phone, email, blood_type, address) \
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) \
         RETURNING id, first_name, last_name, date_of_birth, gender, phone, email, \
                   blood_type, address, status, registered_at, tenant_id",
    )
    .bind(tenant_id)
    .bind(body.first_name.trim())
    .bind(body.last_name.trim())
    .bind(body.date_of_birth)
    .bind(&gender)
    .bind(body.phone.trim())
    .bind(body.email.as_deref().map(str::trim))
    .bind(body.blood_type.as_deref().map(str::trim))
    .bind(body.address.as_deref().map(str::trim))
    .fetch_one(&state.pool)
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({ "success": true, "data": patient })),
    ))
}

pub async fn get_patient(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let patient = sqlx::query_as::<_, Patient>(
        "SELECT id, first_name, last_name, date_of_birth, gender, phone, email, \
                blood_type, address, status, registered_at, tenant_id \
         FROM patients \
         WHERE id = $1 AND tenant_id = $2",
    )
    .bind(id)
    .bind(tenant_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Patient {} not found", id)))?;

    Ok(Json(json!({ "success": true, "data": patient })))
}

pub async fn update_patient(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
    Json(body): Json<UpdatePatientRequest>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    if let Some(ref status) = body.status {
        if !["admitted", "outpatient", "discharged"].contains(&status.as_str()) {
            return Err(AppError::BadRequest(
                "status must be 'admitted', 'outpatient', or 'discharged'".to_string(),
            ));
        }
    }
    if let Some(ref gender) = body.gender {
        if !["male", "female", "other"].contains(&gender.as_str()) {
            return Err(AppError::BadRequest(
                "gender must be 'male', 'female', or 'other'".to_string(),
            ));
        }
    }

    let patient = sqlx::query_as::<_, Patient>(
        "UPDATE patients SET \
           first_name    = COALESCE($1, first_name), \
           last_name     = COALESCE($2, last_name), \
           date_of_birth = COALESCE($3, date_of_birth), \
           gender        = COALESCE($4, gender), \
           phone         = COALESCE($5, phone), \
           email         = COALESCE($6, email), \
           blood_type    = COALESCE($7, blood_type), \
           address       = COALESCE($8, address), \
           status        = COALESCE($9, status) \
         WHERE id = $10 AND tenant_id = $11 \
         RETURNING id, first_name, last_name, date_of_birth, gender, phone, email, \
                   blood_type, address, status, registered_at, tenant_id",
    )
    .bind(body.first_name.as_deref())
    .bind(body.last_name.as_deref())
    .bind(body.date_of_birth)
    .bind(body.gender.as_deref())
    .bind(body.phone.as_deref())
    .bind(body.email.as_deref())
    .bind(body.blood_type.as_deref())
    .bind(body.address.as_deref())
    .bind(body.status.as_deref())
    .bind(id)
    .bind(tenant_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Patient {} not found", id)))?;

    Ok(Json(json!({ "success": true, "data": patient })))
}

pub async fn delete_patient(
    State(state): State<AppState>,
    Extension(claims): Extension<Claims>,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Bad tenant".to_string()))?;

    let result = sqlx::query("DELETE FROM patients WHERE id = $1 AND tenant_id = $2")
        .bind(id)
        .bind(tenant_id)
        .execute(&state.pool)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Patient {} not found", id)));
    }

    Ok(Json(json!({ "success": true })))
}
