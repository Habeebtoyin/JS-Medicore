use axum::{extract::State, response::IntoResponse, Json};
use sqlx::Row;
use uuid::Uuid;

use crate::{
    auth::Claims,
    error::{AppError, AppResult},
    models::CreateUserRequest,
    state::AppState,
};

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProvisionRequest {
    pub admin_secret: String,
    pub hospital_name: String,
    pub hospital_slug: String,
    pub plan: Option<String>,
    pub admin_email: String,
    pub admin_password: String,
    pub admin_first_name: String,
    pub admin_last_name: String,
}

/// POST /api/admin/provision
/// Protected by ADMIN_SECRET env var (not JWT) — this is a dev/ops tool.
pub async fn provision_hospital(
    State(state): State<AppState>,
    Json(body): Json<ProvisionRequest>,
) -> AppResult<impl IntoResponse> {
    let admin_secret = std::env::var("ADMIN_SECRET")
        .unwrap_or_else(|_| "devonly-change-in-production".to_string());

    if body.admin_secret != admin_secret {
        return Err(AppError::Unauthorized("Invalid admin secret".to_string()));
    }

    // Validate slug: lowercase alphanumeric + hyphens only
    let slug = body.hospital_slug.to_lowercase();
    if slug.is_empty() || !slug.chars().all(|c| c.is_alphanumeric() || c == '-') {
        return Err(AppError::BadRequest(
            "Slug must be lowercase letters, numbers, and hyphens only".to_string(),
        ));
    }
    if body.admin_password.len() < 6 {
        return Err(AppError::BadRequest(
            "Password must be at least 6 characters".to_string(),
        ));
    }
    if body.hospital_name.trim().is_empty() {
        return Err(AppError::BadRequest("hospitalName is required".to_string()));
    }
    if body.admin_email.trim().is_empty() {
        return Err(AppError::BadRequest("adminEmail is required".to_string()));
    }

    let plan = body.plan.unwrap_or_else(|| "standard".to_string());

    // Create tenant
    let tenant_row = sqlx::query(
        "INSERT INTO tenants (name, slug, plan) \
         VALUES ($1, $2, $3) \
         RETURNING id, name, slug, plan",
    )
    .bind(body.hospital_name.trim())
    .bind(&slug)
    .bind(&plan)
    .fetch_one(&state.pool)
    .await?;

    let tenant_id: Uuid = tenant_row
        .try_get("id")
        .map_err(|_| AppError::InternalError("Failed to read tenant id".to_string()))?;
    let tenant_name: String = tenant_row
        .try_get("name")
        .map_err(|_| AppError::InternalError("Failed to read tenant name".to_string()))?;
    let tenant_slug: String = tenant_row
        .try_get("slug")
        .map_err(|_| AppError::InternalError("Failed to read tenant slug".to_string()))?;
    let tenant_plan: String = tenant_row
        .try_get("plan")
        .map_err(|_| AppError::InternalError("Failed to read tenant plan".to_string()))?;

    // Hash password
    let hash = bcrypt::hash(&body.admin_password, bcrypt::DEFAULT_COST)
        .map_err(|e| AppError::InternalError(format!("Password hashing failed: {}", e)))?;

    // Create first admin user
    let user_row = sqlx::query(
        "INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role) \
         VALUES ($1, $2, $3, $4, $5, 'admin') \
         RETURNING id, email, first_name, last_name, role",
    )
    .bind(tenant_id)
    .bind(body.admin_email.trim().to_lowercase())
    .bind(&hash)
    .bind(body.admin_first_name.trim())
    .bind(body.admin_last_name.trim())
    .fetch_one(&state.pool)
    .await?;

    let user_id: Uuid = user_row
        .try_get("id")
        .map_err(|_| AppError::InternalError("Failed to read user id".to_string()))?;
    let user_email: String = user_row
        .try_get("email")
        .map_err(|_| AppError::InternalError("Failed to read user email".to_string()))?;
    let first_name: String = user_row
        .try_get("first_name")
        .map_err(|_| AppError::InternalError("Failed to read first_name".to_string()))?;
    let last_name: String = user_row
        .try_get("last_name")
        .map_err(|_| AppError::InternalError("Failed to read last_name".to_string()))?;
    let role: String = user_row
        .try_get("role")
        .map_err(|_| AppError::InternalError("Failed to read role".to_string()))?;

    Ok(Json(serde_json::json!({
        "success": true,
        "data": {
            "tenant": {
                "id":   tenant_id.to_string(),
                "name": tenant_name,
                "slug": tenant_slug,
                "plan": tenant_plan,
            },
            "adminUser": {
                "id":        user_id.to_string(),
                "email":     user_email,
                "firstName": first_name,
                "lastName":  last_name,
                "role":      role,
            },
            "loginUrl": "/api/auth/login",
            "message": format!(
                "Hospital '{}' created. Login with {} + your password.",
                tenant_name, user_email
            )
        }
    })))
}

/// POST /api/admin/users — add a staff user to the caller's tenant (admin-only, JWT protected)
pub async fn add_user(
    State(state): State<AppState>,
    axum::extract::Extension(claims): axum::extract::Extension<Claims>,
    Json(body): Json<CreateUserRequest>,
) -> AppResult<impl IntoResponse> {
    if claims.role != "admin" && claims.role != "super_admin" {
        return Err(AppError::Forbidden(
            "Only admins can add users".to_string(),
        ));
    }

    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Invalid tenant in token".to_string()))?;

    if body.email.trim().is_empty() {
        return Err(AppError::BadRequest("email is required".to_string()));
    }
    if body.first_name.trim().is_empty() {
        return Err(AppError::BadRequest("firstName is required".to_string()));
    }
    if body.last_name.trim().is_empty() {
        return Err(AppError::BadRequest("lastName is required".to_string()));
    }
    if body.password.len() < 6 {
        return Err(AppError::BadRequest(
            "Password must be at least 6 characters".to_string(),
        ));
    }

    let role = body.role.unwrap_or_else(|| "staff".to_string());
    if !["admin", "doctor", "staff", "billing"].contains(&role.as_str()) {
        return Err(AppError::BadRequest(
            "Role must be admin, doctor, staff, or billing".to_string(),
        ));
    }

    let hash = bcrypt::hash(&body.password, bcrypt::DEFAULT_COST)
        .map_err(|e| AppError::InternalError(format!("Password hashing failed: {}", e)))?;

    let user_row = sqlx::query(
        "INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role) \
         VALUES ($1, $2, $3, $4, $5, $6) \
         RETURNING id, email, first_name, last_name, role",
    )
    .bind(tenant_id)
    .bind(body.email.trim().to_lowercase())
    .bind(&hash)
    .bind(body.first_name.trim())
    .bind(body.last_name.trim())
    .bind(&role)
    .fetch_one(&state.pool)
    .await?;

    let user_id: Uuid = user_row
        .try_get("id")
        .map_err(|_| AppError::InternalError("Failed to read user id".to_string()))?;
    let user_email: String = user_row
        .try_get("email")
        .map_err(|_| AppError::InternalError("Failed to read user email".to_string()))?;
    let first_name: String = user_row
        .try_get("first_name")
        .map_err(|_| AppError::InternalError("Failed to read first_name".to_string()))?;
    let last_name: String = user_row
        .try_get("last_name")
        .map_err(|_| AppError::InternalError("Failed to read last_name".to_string()))?;
    let user_role: String = user_row
        .try_get("role")
        .map_err(|_| AppError::InternalError("Failed to read role".to_string()))?;

    Ok(Json(serde_json::json!({
        "success": true,
        "data": {
            "id":        user_id.to_string(),
            "email":     user_email,
            "firstName": first_name,
            "lastName":  last_name,
            "role":      user_role,
        }
    })))
}

/// GET /api/admin/users — list all users in the caller's tenant (admin-only)
pub async fn list_users(
    State(state): State<AppState>,
    axum::extract::Extension(claims): axum::extract::Extension<Claims>,
) -> AppResult<impl IntoResponse> {
    if claims.role != "admin" && claims.role != "super_admin" {
        return Err(AppError::Forbidden(
            "Only admins can list users".to_string(),
        ));
    }

    let tenant_id = Uuid::parse_str(&claims.tenant_id)
        .map_err(|_| AppError::InternalError("Invalid tenant in token".to_string()))?;

    let rows = sqlx::query(
        "SELECT id, email, first_name, last_name, role, is_active \
         FROM users \
         WHERE tenant_id = $1 \
         ORDER BY created_at ASC",
    )
    .bind(tenant_id)
    .fetch_all(&state.pool)
    .await?;

    let data: Vec<_> = rows
        .iter()
        .map(|r| {
            serde_json::json!({
                "id":        r.try_get::<Uuid, _>("id").map(|u| u.to_string()).unwrap_or_default(),
                "email":     r.try_get::<String, _>("email").unwrap_or_default(),
                "firstName": r.try_get::<String, _>("first_name").unwrap_or_default(),
                "lastName":  r.try_get::<String, _>("last_name").unwrap_or_default(),
                "role":      r.try_get::<String, _>("role").unwrap_or_default(),
                "isActive":  r.try_get::<bool, _>("is_active").unwrap_or(true),
            })
        })
        .collect();

    Ok(Json(serde_json::json!({ "success": true, "data": data })))
}
