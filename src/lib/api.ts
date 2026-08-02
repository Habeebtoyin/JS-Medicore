// Typed API wrapper for Hospital Management System

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string | null;
  bloodType: string | null;
  address: string | null;
  status: 'admitted' | 'outpatient' | 'discharged';
  registeredAt: string;
}

export interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
  specialization: string;
  phone: string;
  email: string;
  status: 'active' | 'on_leave';
  joinedAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  scheduledAt: string;
  reason: string;
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface Ward {
  id: string;
  name: string;
  type: 'general' | 'icu' | 'pediatric' | 'maternity' | 'surgical';
  totalBeds: number;
  availableBeds: number;
}

export interface Bed {
  id: string;
  wardId: string;
  bedNumber: string;
  isOccupied: boolean;
  patientId: string | null;
  patientName: string | null;
}

export interface Bill {
  id: string;
  patientId: string;
  patientName: string;
  totalAmount: number;
  status: 'pending' | 'paid' | 'overdue';
  items: Array<{ description: string; amount: number }>;
  createdAt: string;
  paidAt: string | null;
}

export interface DashboardStats {
  totalPatients: number;
  todayAppointments: number;
  availableBeds: number;
  occupiedBeds: number;
  pendingBills: number;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
}

// ─── Mock data for fallback when backend is unavailable ──────────────────────

export const mockPatients: Patient[] = [
  { id: 'p1', firstName: 'Eleanor', lastName: 'Hartwell', dateOfBirth: '1962-03-14', gender: 'female', phone: '+1 555-0101', email: 'e.hartwell@email.com', bloodType: 'A+', address: '42 Maple St, Springfield', status: 'admitted', registeredAt: '2024-01-10T08:30:00Z' },
  { id: 'p2', firstName: 'Marcus', lastName: 'Chen', dateOfBirth: '1988-07-22', gender: 'male', phone: '+1 555-0102', email: 'm.chen@email.com', bloodType: 'O-', address: '18 Oak Ave, Riverside', status: 'outpatient', registeredAt: '2024-02-05T10:15:00Z' },
  { id: 'p3', firstName: 'Amara', lastName: 'Osei', dateOfBirth: '1975-11-30', gender: 'female', phone: '+1 555-0103', email: null, bloodType: 'B+', address: '7 Pine Rd, Lakewood', status: 'discharged', registeredAt: '2024-02-18T14:00:00Z' },
  { id: 'p4', firstName: 'Thomas', lastName: 'Reinholt', dateOfBirth: '1951-09-08', gender: 'male', phone: '+1 555-0104', email: 't.reinholt@email.com', bloodType: 'AB+', address: '99 Birch Ln, Meadowbrook', status: 'admitted', registeredAt: '2024-03-01T09:00:00Z' },
  { id: 'p5', firstName: 'Sofia', lastName: 'Marquez', dateOfBirth: '1995-05-17', gender: 'female', phone: '+1 555-0105', email: 's.marquez@email.com', bloodType: 'O+', address: '55 Cedar Dr, Hillside', status: 'outpatient', registeredAt: '2024-03-12T11:30:00Z' },
  { id: 'p6', firstName: 'James', lastName: 'Okafor', dateOfBirth: '1979-12-03', gender: 'male', phone: '+1 555-0106', email: 'j.okafor@email.com', bloodType: 'A-', address: '201 Elm St, Brookside', status: 'admitted', registeredAt: '2024-03-20T16:45:00Z' },
  { id: 'p7', firstName: 'Yuki', lastName: 'Tanaka', dateOfBirth: '2001-04-25', gender: 'female', phone: '+1 555-0107', email: 'y.tanaka@email.com', bloodType: 'B-', address: '33 Willow Way, Clearwater', status: 'outpatient', registeredAt: '2024-04-01T08:00:00Z' },
];

export const mockDoctors: Doctor[] = [
  { id: 'd1', firstName: 'Dr. Rebecca', lastName: 'Novak', specialization: 'Cardiology', phone: '+1 555-0201', email: 'r.novak@hospital.com', status: 'active', joinedAt: '2019-06-15T00:00:00Z' },
  { id: 'd2', firstName: 'Dr. Samuel', lastName: 'Adeyemi', specialization: 'Neurology', phone: '+1 555-0202', email: 's.adeyemi@hospital.com', status: 'active', joinedAt: '2020-01-20T00:00:00Z' },
  { id: 'd3', firstName: 'Dr. Li', lastName: 'Wei', specialization: 'Pediatrics', phone: '+1 555-0203', email: 'l.wei@hospital.com', status: 'on_leave', joinedAt: '2018-09-10T00:00:00Z' },
  { id: 'd4', firstName: 'Dr. Anna', lastName: 'Kowalski', specialization: 'General Surgery', phone: '+1 555-0204', email: 'a.kowalski@hospital.com', status: 'active', joinedAt: '2021-03-05T00:00:00Z' },
  { id: 'd5', firstName: 'Dr. Marcus', lastName: 'Thornton', specialization: 'Orthopedics', phone: '+1 555-0205', email: 'm.thornton@hospital.com', status: 'active', joinedAt: '2017-11-28T00:00:00Z' },
  { id: 'd6', firstName: 'Dr. Priya', lastName: 'Sharma', specialization: 'Obstetrics', phone: '+1 555-0206', email: 'p.sharma@hospital.com', status: 'active', joinedAt: '2022-07-01T00:00:00Z' },
];

export const mockAppointments: Appointment[] = [
  { id: 'a1', patientId: 'p1', patientName: 'Eleanor Hartwell', doctorId: 'd1', doctorName: 'Dr. Rebecca Novak', scheduledAt: new Date().toISOString(), reason: 'Routine cardiac follow-up', notes: 'Patient reports mild palpitations', status: 'scheduled', createdAt: new Date().toISOString() },
  { id: 'a2', patientId: 'p2', patientName: 'Marcus Chen', doctorId: 'd2', doctorName: 'Dr. Samuel Adeyemi', scheduledAt: new Date().toISOString(), reason: 'Migraine consultation', notes: null, status: 'completed', createdAt: new Date().toISOString() },
  { id: 'a3', patientId: 'p3', patientName: 'Amara Osei', doctorId: 'd4', doctorName: 'Dr. Anna Kowalski', scheduledAt: new Date().toISOString(), reason: 'Post-surgical review', notes: 'Wound healing well', status: 'completed', createdAt: new Date().toISOString() },
  { id: 'a4', patientId: 'p4', patientName: 'Thomas Reinholt', doctorId: 'd1', doctorName: 'Dr. Rebecca Novak', scheduledAt: new Date(Date.now() + 86400000).toISOString(), reason: 'ECG reading review', notes: null, status: 'scheduled', createdAt: new Date().toISOString() },
  { id: 'a5', patientId: 'p5', patientName: 'Sofia Marquez', doctorId: 'd6', doctorName: 'Dr. Priya Sharma', scheduledAt: new Date(Date.now() + 86400000).toISOString(), reason: 'Prenatal check-up', notes: '28 weeks', status: 'scheduled', createdAt: new Date().toISOString() },
  { id: 'a6', patientId: 'p6', patientName: 'James Okafor', doctorId: 'd5', doctorName: 'Dr. Marcus Thornton', scheduledAt: new Date(Date.now() - 86400000).toISOString(), reason: 'Knee replacement consult', notes: 'X-rays ordered', status: 'cancelled', createdAt: new Date().toISOString() },
];

export const mockWards: Ward[] = [
  { id: 'w1', name: 'General Ward A', type: 'general', totalBeds: 20, availableBeds: 7 },
  { id: 'w2', name: 'Intensive Care Unit', type: 'icu', totalBeds: 8, availableBeds: 2 },
  { id: 'w3', name: 'Pediatric Ward', type: 'pediatric', totalBeds: 12, availableBeds: 5 },
  { id: 'w4', name: 'Maternity Ward', type: 'maternity', totalBeds: 10, availableBeds: 4 },
  { id: 'w5', name: 'Surgical Recovery', type: 'surgical', totalBeds: 15, availableBeds: 6 },
];

export const mockBeds: Bed[] = [
  { id: 'b1', wardId: 'w1', bedNumber: 'A-01', isOccupied: true, patientId: 'p1', patientName: 'Eleanor Hartwell' },
  { id: 'b2', wardId: 'w1', bedNumber: 'A-02', isOccupied: false, patientId: null, patientName: null },
  { id: 'b3', wardId: 'w1', bedNumber: 'A-03', isOccupied: true, patientId: 'p4', patientName: 'Thomas Reinholt' },
  { id: 'b4', wardId: 'w1', bedNumber: 'A-04', isOccupied: false, patientId: null, patientName: null },
  { id: 'b5', wardId: 'w1', bedNumber: 'A-05', isOccupied: true, patientId: 'p6', patientName: 'James Okafor' },
  { id: 'b6', wardId: 'w2', bedNumber: 'ICU-01', isOccupied: true, patientId: 'p1', patientName: 'Eleanor Hartwell' },
  { id: 'b7', wardId: 'w2', bedNumber: 'ICU-02', isOccupied: false, patientId: null, patientName: null },
];

export const mockBills: Bill[] = [
  { id: 'bill1', patientId: 'p1', patientName: 'Eleanor Hartwell', totalAmount: 4850.00, status: 'pending', items: [{ description: 'ICU Stay (3 days)', amount: 3600 }, { description: 'Cardiac Monitoring', amount: 850 }, { description: 'Medication', amount: 400 }], createdAt: '2024-03-15T09:00:00Z', paidAt: null },
  { id: 'bill2', patientId: 'p2', patientName: 'Marcus Chen', totalAmount: 1200.00, status: 'paid', items: [{ description: 'Neurology Consultation', amount: 450 }, { description: 'MRI Scan', amount: 750 }], createdAt: '2024-02-20T10:30:00Z', paidAt: '2024-02-22T14:00:00Z' },
  { id: 'bill3', patientId: 'p3', patientName: 'Amara Osei', totalAmount: 8200.00, status: 'paid', items: [{ description: 'Surgical Procedure', amount: 5500 }, { description: 'Anesthesia', amount: 1200 }, { description: 'Hospital Stay (2 days)', amount: 1500 }], createdAt: '2024-02-18T14:00:00Z', paidAt: '2024-03-01T11:00:00Z' },
  { id: 'bill4', patientId: 'p4', patientName: 'Thomas Reinholt', totalAmount: 2750.00, status: 'overdue', items: [{ description: 'Cardiology Consultation', amount: 550 }, { description: 'ECG & Stress Test', amount: 900 }, { description: 'Hospital Stay (1 day)', amount: 1300 }], createdAt: '2024-01-30T08:00:00Z', paidAt: null },
  { id: 'bill5', patientId: 'p5', patientName: 'Sofia Marquez', totalAmount: 650.00, status: 'pending', items: [{ description: 'Prenatal Consultation', amount: 350 }, { description: 'Ultrasound', amount: 300 }], createdAt: '2024-03-12T11:30:00Z', paidAt: null },
  { id: 'bill6', patientId: 'p6', patientName: 'James Okafor', totalAmount: 3100.00, status: 'overdue', items: [{ description: 'Orthopedic Consultation', amount: 600 }, { description: 'X-Ray Series', amount: 500 }, { description: 'Hospital Stay (2 days)', amount: 2000 }], createdAt: '2024-02-28T16:45:00Z', paidAt: null },
];

export const mockDashboardStats: DashboardStats = {
  totalPatients: 247,
  todayAppointments: 18,
  availableBeds: 24,
  occupiedBeds: 41,
  pendingBills: 12,
};

// ─── API fetch wrapper ────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    credentials: 'include',
    ...options,
  });
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined') {
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    const res = await apiFetch<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats');
    return res.data;
  } catch {
    return mockDashboardStats;
  }
}

// ─── Patients ─────────────────────────────────────────────────────────────────

export async function getPatients(): Promise<{ patients: Patient[]; meta: PaginatedMeta }> {
  try {
    const res = await apiFetch<{ success: boolean; data: Patient[]; meta: PaginatedMeta }>('/api/patients');
    return { patients: res.data, meta: res.meta };
  } catch {
    return { patients: mockPatients, meta: { total: mockPatients.length, page: 1, limit: 20 } };
  }
}

export async function getPatient(id: string): Promise<Patient | null> {
  try {
    const res = await apiFetch<{ success: boolean; data: Patient }>(`/api/patients/${id}`);
    return res.data;
  } catch {
    return mockPatients.find((p) => p.id === id) ?? null;
  }
}

export async function createPatient(body: Omit<Patient, 'id' | 'status' | 'registeredAt'>): Promise<Patient> {
  const res = await apiFetch<{ success: boolean; data: Patient }>('/api/patients', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return res.data;
}

export async function updatePatient(id: string, body: Partial<Patient>): Promise<Patient> {
  const res = await apiFetch<{ success: boolean; data: Patient }>(`/api/patients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return res.data;
}

// ─── Doctors ──────────────────────────────────────────────────────────────────

export async function getDoctors(): Promise<Doctor[]> {
  try {
    const res = await apiFetch<{ success: boolean; data: Doctor[] }>('/api/doctors');
    return res.data;
  } catch {
    return mockDoctors;
  }
}

export async function getDoctor(id: string): Promise<Doctor | null> {
  try {
    const res = await apiFetch<{ success: boolean; data: Doctor }>(`/api/doctors/${id}`);
    return res.data;
  } catch {
    return mockDoctors.find((d) => d.id === id) ?? null;
  }
}

export async function createDoctor(body: Omit<Doctor, 'id' | 'status' | 'joinedAt'>): Promise<Doctor> {
  const res = await apiFetch<{ success: boolean; data: Doctor }>('/api/doctors', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return res.data;
}

// ─── Appointments ─────────────────────────────────────────────────────────────

export async function getAppointments(params?: { date?: string; doctorId?: string; status?: string }): Promise<Appointment[]> {
  try {
    const qs = new URLSearchParams();
    if (params?.date) qs.set('date', params.date);
    if (params?.doctorId) qs.set('doctorId', params.doctorId);
    if (params?.status) qs.set('status', params.status);
    const res = await apiFetch<{ success: boolean; data: Appointment[] }>(`/api/appointments?${qs}`);
    return res.data;
  } catch {
    return mockAppointments;
  }
}

export async function createAppointment(body: { patientId: string; doctorId: string; scheduledAt: string; reason: string; notes?: string }): Promise<Appointment> {
  const res = await apiFetch<{ success: boolean; data: Appointment }>('/api/appointments', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return res.data;
}

export async function updateAppointment(id: string, body: { status: 'scheduled' | 'completed' | 'cancelled' }): Promise<Appointment> {
  const res = await apiFetch<{ success: boolean; data: Appointment }>(`/api/appointments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return res.data;
}

// ─── Wards ────────────────────────────────────────────────────────────────────

export async function getWards(): Promise<Ward[]> {
  try {
    const res = await apiFetch<{ success: boolean; data: Ward[] }>('/api/wards');
    return res.data;
  } catch {
    return mockWards;
  }
}

export async function getWardBeds(wardId: string): Promise<Bed[]> {
  try {
    const res = await apiFetch<{ success: boolean; data: Bed[] }>(`/api/wards/${wardId}/beds`);
    return res.data;
  } catch {
    return mockBeds.filter((b) => b.wardId === wardId);
  }
}

export async function updateBed(bedId: string, body: { patientId: string | null }): Promise<Bed> {
  const res = await apiFetch<{ success: boolean; data: Bed }>(`/api/beds/${bedId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return res.data;
}

// ─── Bills ────────────────────────────────────────────────────────────────────

export async function getBills(): Promise<Bill[]> {
  try {
    const res = await apiFetch<{ success: boolean; data: Bill[] }>('/api/bills');
    return res.data;
  } catch {
    return mockBills;
  }
}

export async function getBill(id: string): Promise<Bill | null> {
  try {
    const res = await apiFetch<{ success: boolean; data: Bill }>(`/api/bills/${id}`);
    return res.data;
  } catch {
    return mockBills.find((b) => b.id === id) ?? null;
  }
}

export async function createBill(body: { patientId: string; items: Array<{ description: string; amount: number }> }): Promise<Bill> {
  const res = await apiFetch<{ success: boolean; data: Bill }>('/api/bills', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return res.data;
}

export async function payBill(id: string): Promise<Bill> {
  const res = await apiFetch<{ success: boolean; data: Bill }>(`/api/bills/${id}/pay`, {
    method: 'PUT',
  });
  return res.data;
}
