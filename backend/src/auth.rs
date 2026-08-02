use axum::{
    extract::{Request, State},
    http::header,
    middleware::Next,
    response::Response,
    Json,
};
use chrono::Utc;
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use sqlx::Row;
use uuid::Uuid;

use crate::{
    error::{AppError, AppResult},
    state::AppState,
};

/// JWT Claims — embedded in every token
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Claims {
    pub sub: String,          // user UUID as string
    pub tenant_id: String,    // tenant UUID as string
    pub role: String,
    pub email: String,
    pub tenant_name: String,
    pub tenant_slug: String,
    pub first_name: String,
    pub last_name: String,
    pub exp: usize,
    pub iat: usize,
}

#[derive(Debug, Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

/// Create a signed JWT
pub fn create_token(claims: &Claims, secret: &str) -> Result<String, AppError> {
    encode(
        &Header::default(),
        claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )
    .map_err(|e| AppError::InternalError(format!("Token creation failed: {}", e)))
}

/// Verify and decode a JWT
pub fn verify_token(token: &str, secret: &str) -> Result<Claims, AppError> {
    decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_bytes()),
        &Validation::default(),
    )
    .map(|data| data.claims)
    .map_err(|_| AppError::Unauthorized("Invalid or expired token".to_string()))
}

/// Axum middleware — runs before every protected route handler.
/// Extracts JWT from: Authorization: Bearer <token>  OR  Cookie: token=<value>
pub async fn auth_middleware(
    State(state): State<AppState>,
    mut req: Request,
    next: Next,
) -> Result<Response, AppError> {
    // 1. Try Authorization header
    let token = req
        .headers()
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .map(|s| s.to_string())
        // 2. Fall back to Cookie header
        .or_else(|| {
            req.headers()
                .get(header::COOKIE)
                .and_then(|v| v.to_str().ok())
                .and_then(|cookies| {
                    cookies.split(';').find_map(|c| {
                        let trimmed = c.trim();
                        trimmed.strip_prefix("token=").map(|v| v.to_string())
                    })
                })
        });

    let token =
        token.ok_or_else(|| AppError::Unauthorized("Authentication required".to_string()))?;

    let claims = verify_token(&token, &state.jwt_secret)?;

    // Inject claims into request extensions so handlers can extract them
    req.extensions_mut().insert(claims);

    Ok(next.run(req).await)
}

/// POST /api/auth/login
pub async fn login(
    State(state): State<AppState>,
    Json(body): Json<LoginRequest>,
) -> AppResult<impl axum::response::IntoResponse> {
    if body.email.trim().is_empty() || body.password.trim().is_empty() {
        return Err(AppError::BadRequest(
            "Email and password are required".to_string(),
        ));
    }

    // Look up user + tenant in one JOIN — runtime query (no compile-time DB needed)
    let row = sqlx::query(
        "SELECT \
           u.id          AS user_id, \
           u.email, \
           u.password_hash, \
           u.first_name, \
           u.last_name, \
           u.role, \
           u.is_active   AS user_active, \
           t.id          AS tenant_id, \
           t.name        AS tenant_name, \
           t.slug        AS tenant_slug, \
           t.is_active   AS tenant_active \
         FROM users u \
         JOIN tenants t ON t.id = u.tenant_id \
         WHERE LOWER(u.email) = LOWER($1) \
         LIMIT 1",
    )
    .bind(body.email.trim())
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::Unauthorized("Invalid email or password".to_string()))?;

    let user_active: bool = row
        .try_get("user_active")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;
    let tenant_active: bool = row
        .try_get("tenant_active")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;

    if !user_active {
        return Err(AppError::Unauthorized("Account is disabled".to_string()));
    }
    if !tenant_active {
        return Err(AppError::Unauthorized(
            "Hospital account is inactive".to_string(),
        ));
    }

    let password_hash: String = row
        .try_get("password_hash")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;

    // Verify password with bcrypt
    let valid = bcrypt::verify(body.password.as_str(), &password_hash)
        .map_err(|e| AppError::InternalError(format!("Password check failed: {}", e)))?;
    if !valid {
        return Err(AppError::Unauthorized("Invalid email or password".to_string()));
    }

    let user_id: Uuid = row
        .try_get("user_id")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;
    let tenant_id: Uuid = row
        .try_get("tenant_id")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;
    let email: String = row
        .try_get("email")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;
    let first_name: String = row
        .try_get("first_name")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;
    let last_name: String = row
        .try_get("last_name")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;
    let role: String = row
        .try_get("role")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;
    let tenant_name: String = row
        .try_get("tenant_name")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;
    let tenant_slug: String = row
        .try_get("tenant_slug")
        .map_err(|_| AppError::InternalError("DB read error".to_string()))?;

    let now = Utc::now().timestamp() as usize;
    let claims = Claims {
        sub: user_id.to_string(),
        tenant_id: tenant_id.to_string(),
        role: role.clone(),
        email: email.clone(),
        tenant_name: tenant_name.clone(),
        tenant_slug: tenant_slug.clone(),
        first_name: first_name.clone(),
        last_name: last_name.clone(),
        exp: now + 8 * 3600, // 8-hour session
        iat: now,
    };

    let token = create_token(&claims, &state.jwt_secret)?;

    Ok(Json(serde_json::json!({
        "success": true,
        "data": {
            "token": token,
            "user": {
                "id":        user_id.to_string(),
                "email":     email,
                "firstName": first_name,
                "lastName":  last_name,
                "role":      role,
            },
            "tenant": {
                "id":   tenant_id.to_string(),
                "name": tenant_name,
                "slug": tenant_slug,
            }
        }
    })))
}

/// GET /api/auth/me — returns current user info decoded from token (no DB needed)
pub async fn me(
    axum::extract::Extension(claims): axum::extract::Extension<Claims>,
) -> AppResult<impl axum::response::IntoResponse> {
    Ok(Json(serde_json::json!({
        "success": true,
        "data": {
            "user": {
                "id":        claims.sub,
                "email":     claims.email,
                "firstName": claims.first_name,
                "lastName":  claims.last_name,
                "role":      claims.role,
            },
            "tenant": {
                "id":   claims.tenant_id,
                "name": claims.tenant_name,
                "slug": claims.tenant_slug,
            }
        }
    })))
}
