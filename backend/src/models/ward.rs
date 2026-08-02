use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Ward {
    pub id: Uuid,
    pub name: String,
    pub ward_type: String,
    pub tenant_id: Option<Uuid>,
    pub total_beds: i64,
    pub available_beds: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Bed {
    pub id: Uuid,
    pub ward_id: Uuid,
    pub bed_number: String,
    pub is_occupied: bool,
    pub patient_id: Option<Uuid>,
    pub tenant_id: Option<Uuid>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct BedWithPatient {
    pub id: Uuid,
    pub ward_id: Uuid,
    pub bed_number: String,
    pub is_occupied: bool,
    pub patient_id: Option<Uuid>,
    pub tenant_id: Option<Uuid>,
    pub patient_name: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssignBedRequest {
    pub patient_id: Option<Uuid>,
}
