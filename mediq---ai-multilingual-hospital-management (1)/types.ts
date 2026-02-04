
export type Language = 'en' | 'hi' | 'mr' | 'ta';

export enum UserRole {
  PATIENT = 'patient',
  DOCTOR = 'doctor'
}

export enum AppointmentStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum HealthStatus {
  GOOD = 'Good',
  FAIR = 'Fair',
  SERIOUS = 'Serious',
  CRITICAL = 'Critical'
}

export interface User {
  id: string;
  name: string;
  phone?: string;
  role: UserRole;
  username?: string; // For doctors
}

export interface TriageResult {
  specialization: string;
  urgency: 'Low' | 'Med' | 'High';
  explanation: string;
  prepQuestions: string[];
}

export interface Prescription {
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  notes: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  type: 'text' | 'prescription';
  prescriptionData?: Prescription;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  timeSlot: string;
  symptoms: string;
  triage?: TriageResult;
  status: AppointmentStatus;
  healthStatus: HealthStatus;
  messages: Message[];
}

export interface PharmacyResult {
  name: string;
  description: string;
  usage: string;
  sideEffects: string;
  precautions: string;
}
