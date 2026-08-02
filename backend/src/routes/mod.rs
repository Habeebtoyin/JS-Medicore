pub mod admin;
pub mod appointments;
pub mod billing;
pub mod dashboard;
pub mod doctors;
pub mod health;
pub mod patients;
pub mod wards;

use axum::{
    middleware,
    routing::{delete, get, post, put},
    Router,
};

use crate::{auth, state::AppState};

pub fn create_router(state: AppState) -> Router {
    // Public routes — no JWT required
    let public = Router::new()
        .route("/health", get(health::health_handler))
        .route("/api/auth/login", post(auth::login))
        .route("/api/admin/provision", post(admin::provision_hospital));

    // Protected routes — JWT middleware applied to all
    let protected = Router::new()
        .route("/api/auth/me", get(auth::me))
        .route("/api/dashboard/stats", get(dashboard::get_stats))
        // Patients
        .route(
            "/api/patients",
            get(patients::list_patients).post(patients::create_patient),
        )
        .route(
            "/api/patients/:id",
            get(patients::get_patient)
                .put(patients::update_patient)
                .delete(patients::delete_patient),
        )
        // Doctors
        .route(
            "/api/doctors",
            get(doctors::list_doctors).post(doctors::create_doctor),
        )
        .route(
            "/api/doctors/:id",
            get(doctors::get_doctor)
                .put(doctors::update_doctor)
                .delete(doctors::delete_doctor),
        )
        // Appointments
        .route(
            "/api/appointments",
            get(appointments::list_appointments).post(appointments::create_appointment),
        )
        .route(
            "/api/appointments/:id",
            put(appointments::update_appointment).delete(appointments::delete_appointment),
        )
        // Wards & Beds
        .route("/api/wards", get(wards::list_wards))
        .route("/api/wards/:id/beds", get(wards::get_ward_beds))
        .route("/api/beds/:id", put(wards::assign_bed))
        // Billing
        .route(
            "/api/bills",
            get(billing::list_bills).post(billing::create_bill),
        )
        .route("/api/bills/:id", get(billing::get_bill))
        .route("/api/bills/:id/pay", put(billing::pay_bill))
        // Admin — JWT protected, role checked inside handlers
        .route(
            "/api/admin/users",
            get(admin::list_users).post(admin::add_user),
        )
        .layer(middleware::from_fn_with_state(
            state.clone(),
            auth::auth_middleware,
        ));

    Router::new()
        .merge(public)
        .merge(protected)
        .with_state(state)
}
