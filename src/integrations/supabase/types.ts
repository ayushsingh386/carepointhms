export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admissions: {
        Row: {
          admitted_at: string | null
          bed_billed_until: string | null
          bed_id: string | null
          billing_authorized: boolean
          created_at: string
          created_by: string | null
          diagnosis: string | null
          discharged_at: string | null
          doctor_id: string
          id: string
          patient_id: string
          reason: string | null
          status: Database["public"]["Enums"]["admission_status"]
          ward_id: string | null
        }
        ComputedFields: never
        Insert: {
          admitted_at?: string | null
          bed_billed_until?: string | null
          bed_id?: string | null
          billing_authorized?: boolean
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          discharged_at?: string | null
          doctor_id: string
          id?: string
          patient_id: string
          reason?: string | null
          status?: Database["public"]["Enums"]["admission_status"]
          ward_id?: string | null
        }
        Update: {
          admitted_at?: string | null
          bed_billed_until?: string | null
          bed_id?: string | null
          billing_authorized?: boolean
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          discharged_at?: string | null
          doctor_id?: string
          id?: string
          patient_id?: string
          reason?: string | null
          status?: Database["public"]["Enums"]["admission_status"]
          ward_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admissions_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "beds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          created_at: string
          created_by: string | null
          department_id: string | null
          doctor_id: string
          id: string
          notes: string | null
          patient_id: string
          reason: string | null
          status: Database["public"]["Enums"]["appointment_status"]
        }
        ComputedFields: never
        Insert: {
          appointment_date: string
          appointment_time: string
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          doctor_id: string
          id?: string
          notes?: string | null
          patient_id: string
          reason?: string | null
          status?: Database["public"]["Enums"]["appointment_status"]
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          doctor_id?: string
          id?: string
          notes?: string | null
          patient_id?: string
          reason?: string | null
          status?: Database["public"]["Enums"]["appointment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "appointments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: string | null
          entity: string
          entity_id: string | null
          id: string
          user_id: string | null
          user_role: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: string | null
          entity: string
          entity_id?: string | null
          id?: string
          user_id?: string | null
          user_role?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: string | null
          entity?: string
          entity_id?: string | null
          id?: string
          user_id?: string | null
          user_role?: string | null
        }
        Relationships: []
      }
      beds: {
        Row: {
          bed_number: string
          id: string
          room: string
          status: Database["public"]["Enums"]["bed_status"]
          ward_id: string
        }
        ComputedFields: never
        Insert: {
          bed_number: string
          id?: string
          room: string
          status?: Database["public"]["Enums"]["bed_status"]
          ward_id: string
        }
        Update: {
          bed_number?: string
          id?: string
          room?: string
          status?: Database["public"]["Enums"]["bed_status"]
          ward_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beds_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      consultations: {
        Row: {
          appointment_id: string | null
          chief_complaint: string | null
          created_at: string
          created_by: string | null
          diagnosis: string | null
          doctor_id: string
          examination: string | null
          follow_up_date: string | null
          id: string
          invoice_id: string | null
          notes: string | null
          patient_id: string
          symptoms: string | null
          treatment_plan: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          chief_complaint?: string | null
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          doctor_id: string
          examination?: string | null
          follow_up_date?: string | null
          id?: string
          invoice_id?: string | null
          notes?: string | null
          patient_id: string
          symptoms?: string | null
          treatment_plan?: string | null
        }
        Update: {
          appointment_id?: string | null
          chief_complaint?: string | null
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          doctor_id?: string
          examination?: string | null
          follow_up_date?: string | null
          id?: string
          invoice_id?: string | null
          notes?: string | null
          patient_id?: string
          symptoms?: string | null
          treatment_plan?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consultations_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      discharges: {
        Row: {
          admission_id: string
          created_at: string
          created_by: string | null
          doctor_id: string | null
          final_diagnosis: string
          follow_up_date: string | null
          follow_up_instructions: string | null
          hospital_course: string | null
          id: string
          medicines: string | null
          patient_id: string
          treatment_provided: string | null
        }
        ComputedFields: never
        Insert: {
          admission_id: string
          created_at?: string
          created_by?: string | null
          doctor_id?: string | null
          final_diagnosis: string
          follow_up_date?: string | null
          follow_up_instructions?: string | null
          hospital_course?: string | null
          id?: string
          medicines?: string | null
          patient_id: string
          treatment_provided?: string | null
        }
        Update: {
          admission_id?: string
          created_at?: string
          created_by?: string | null
          doctor_id?: string | null
          final_diagnosis?: string
          follow_up_date?: string | null
          follow_up_instructions?: string | null
          hospital_course?: string | null
          id?: string
          medicines?: string | null
          patient_id?: string
          treatment_provided?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discharges_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: true
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discharges_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discharges_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          consultation_fee: number
          created_at: string
          department_id: string | null
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          specialization: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          consultation_fee?: number
          created_at?: string
          department_id?: string | null
          full_name: string
          id?: string
          is_active?: boolean
          phone?: string | null
          specialization?: string | null
          user_id?: string | null
        }
        Update: {
          consultation_fee?: number
          created_at?: string
          department_id?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          specialization?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctors_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctors_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          invoice_id: string
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description: string
          id?: string
          invoice_id: string
          quantity?: number
          unit_price?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paid: number
          created_at: string
          created_by: string | null
          discount: number
          id: string
          invoice_number: string
          notes: string | null
          patient_id: string
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number
          tax: number
          total: number
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          created_at?: string
          created_by?: string | null
          discount?: number
          id?: string
          invoice_number?: string
          notes?: string | null
          patient_id: string
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax?: number
          total?: number
        }
        Update: {
          amount_paid?: number
          created_at?: string
          created_by?: string | null
          discount?: number
          id?: string
          invoice_number?: string
          notes?: string | null
          patient_id?: string
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_orders: {
        Row: {
          completed_at: string | null
          consultation_id: string | null
          created_at: string
          created_by: string | null
          doctor_id: string
          id: string
          invoice_id: string | null
          order_number: string
          patient_id: string
          reference_range: string | null
          remarks: string | null
          result: string | null
          sample_collected_at: string | null
          status: Database["public"]["Enums"]["lab_status"]
          technician_id: string | null
          test_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          consultation_id?: string | null
          created_at?: string
          created_by?: string | null
          doctor_id: string
          id?: string
          invoice_id?: string | null
          order_number?: string
          patient_id: string
          reference_range?: string | null
          remarks?: string | null
          result?: string | null
          sample_collected_at?: string | null
          status?: Database["public"]["Enums"]["lab_status"]
          technician_id?: string | null
          test_id: string
        }
        Update: {
          completed_at?: string | null
          consultation_id?: string | null
          created_at?: string
          created_by?: string | null
          doctor_id?: string
          id?: string
          invoice_id?: string | null
          order_number?: string
          patient_id?: string
          reference_range?: string | null
          remarks?: string | null
          result?: string | null
          sample_collected_at?: string | null
          status?: Database["public"]["Enums"]["lab_status"]
          technician_id?: string | null
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_orders_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "lab_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_tests: {
        Row: {
          created_at: string
          id: string
          name: string
          price: number
          reference_range: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          price?: number
          reference_range?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          price?: number
          reference_range?: string | null
        }
        Relationships: []
      }
      medicines: {
        Row: {
          batch_number: string | null
          created_at: string
          expiry_date: string
          generic_name: string | null
          id: string
          manufacturer: string | null
          name: string
          reorder_level: number
          selling_price: number
          stock_quantity: number
        }
        ComputedFields: never
        Insert: {
          batch_number?: string | null
          created_at?: string
          expiry_date: string
          generic_name?: string | null
          id?: string
          manufacturer?: string | null
          name: string
          reorder_level?: number
          selling_price?: number
          stock_quantity?: number
        }
        Update: {
          batch_number?: string | null
          created_at?: string
          expiry_date?: string
          generic_name?: string | null
          id?: string
          manufacturer?: string | null
          name?: string
          reorder_level?: number
          selling_price?: number
          stock_quantity?: number
        }
        Relationships: []
      }
      nursing_notes: {
        Row: {
          admission_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          admission_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          note: string
          patient_id: string
        }
        Update: {
          admission_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nursing_notes_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nursing_notes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          allergies: string | null
          blood_group: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          full_name: string
          gender: string | null
          id: string
          medical_history: string | null
          phone: string | null
          uhid: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          allergies?: string | null
          blood_group?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name: string
          gender?: string | null
          id?: string
          medical_history?: string | null
          phone?: string | null
          uhid?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          allergies?: string | null
          blood_group?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          medical_history?: string | null
          phone?: string | null
          uhid?: string
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          invoice_id: string
          method: Database["public"]["Enums"]["payment_method"]
          recorded_by: string | null
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          invoice_id: string
          method: Database["public"]["Enums"]["payment_method"]
          recorded_by?: string | null
          reference?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          invoice_id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          recorded_by?: string | null
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      pharmacy_transactions: {
        Row: {
          created_at: string
          id: string
          kind: string
          medicine_id: string
          performed_by: string | null
          prescription_id: string | null
          quantity: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          medicine_id: string
          performed_by?: string | null
          prescription_id?: string | null
          quantity: number
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          medicine_id?: string
          performed_by?: string | null
          prescription_id?: string | null
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "pharmacy_transactions_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pharmacy_transactions_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_items: {
        Row: {
          dosage: string | null
          duration: string | null
          frequency: string | null
          id: string
          instructions: string | null
          medicine_id: string
          prescription_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          dosage?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          instructions?: string | null
          medicine_id: string
          prescription_id: string
          quantity?: number
        }
        Update: {
          dosage?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          instructions?: string | null
          medicine_id?: string
          prescription_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "prescription_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_items_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          admission_id: string | null
          consultation_id: string | null
          created_at: string
          created_by: string | null
          dispensed_at: string | null
          dispensed_by: string | null
          doctor_id: string
          id: string
          invoice_id: string | null
          patient_id: string
          rx_number: string
          status: Database["public"]["Enums"]["rx_status"]
        }
        ComputedFields: never
        Insert: {
          admission_id?: string | null
          consultation_id?: string | null
          created_at?: string
          created_by?: string | null
          dispensed_at?: string | null
          dispensed_by?: string | null
          doctor_id: string
          id?: string
          invoice_id?: string | null
          patient_id: string
          rx_number?: string
          status?: Database["public"]["Enums"]["rx_status"]
        }
        Update: {
          admission_id?: string | null
          consultation_id?: string | null
          created_at?: string
          created_by?: string | null
          dispensed_at?: string | null
          dispensed_by?: string | null
          doctor_id?: string
          id?: string
          invoice_id?: string | null
          patient_id?: string
          rx_number?: string
          status?: Database["public"]["Enums"]["rx_status"]
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id: string
          is_active?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
        }
        Relationships: []
      }
      services: {
        Row: {
          category: string
          created_at: string
          id: string
          name: string
          price: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          name: string
          price?: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          name?: string
          price?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vitals: {
        Row: {
          admission_id: string | null
          blood_pressure: string | null
          consultation_id: string | null
          created_at: string
          id: string
          patient_id: string
          pulse: number | null
          recorded_by: string | null
          respiratory_rate: number | null
          spo2: number | null
          temperature: number | null
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          admission_id?: string | null
          blood_pressure?: string | null
          consultation_id?: string | null
          created_at?: string
          id?: string
          patient_id: string
          pulse?: number | null
          recorded_by?: string | null
          respiratory_rate?: number | null
          spo2?: number | null
          temperature?: number | null
          weight?: number | null
        }
        Update: {
          admission_id?: string | null
          blood_pressure?: string | null
          consultation_id?: string | null
          created_at?: string
          id?: string
          patient_id?: string
          pulse?: number | null
          recorded_by?: string | null
          respiratory_rate?: number | null
          spo2?: number | null
          temperature?: number | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vitals_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vitals_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vitals_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      wards: {
        Row: {
          created_at: string
          daily_rate: number
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_rate?: number
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          daily_rate?: number
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admit_patient: {
        Args: { _admission: string; _bed: string }
        Returns: undefined
      }
      authorize_discharge_billing: {
        Args: { _admission: string }
        Returns: undefined
      }
      discharge_patient: { Args: { _admission: string }; Returns: undefined }
      dispense_prescription: { Args: { _rx: string }; Returns: undefined }
      generate_patient_invoice: { Args: { _patient: string }; Returns: string }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      patient_balance: { Args: { _patient: string }; Returns: number }
      recalc_invoice: { Args: { _id: string }; Returns: undefined }
      restock_medicine: {
        Args: { _med: string; _qty: number }
        Returns: undefined
      }
    }
    Enums: {
      admission_status: "requested" | "admitted" | "discharged" | "cancelled"
      app_role:
        | "admin"
        | "receptionist"
        | "doctor"
        | "nurse"
        | "lab_technician"
        | "pharmacist"
        | "billing"
      appointment_status:
        | "scheduled"
        | "checked_in"
        | "waiting"
        | "in_consultation"
        | "completed"
        | "cancelled"
        | "no_show"
      bed_status: "available" | "occupied" | "maintenance"
      invoice_status: "unpaid" | "partially_paid" | "paid" | "cancelled"
      lab_status: "ordered" | "sample_collected" | "processing" | "completed"
      payment_method: "cash" | "card" | "upi" | "bank_transfer"
      rx_status: "pending" | "dispensed" | "cancelled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      admission_status: ["requested", "admitted", "discharged", "cancelled"],
      app_role: [
        "admin",
        "receptionist",
        "doctor",
        "nurse",
        "lab_technician",
        "pharmacist",
        "billing",
      ],
      appointment_status: [
        "scheduled",
        "checked_in",
        "waiting",
        "in_consultation",
        "completed",
        "cancelled",
        "no_show",
      ],
      bed_status: ["available", "occupied", "maintenance"],
      invoice_status: ["unpaid", "partially_paid", "paid", "cancelled"],
      lab_status: ["ordered", "sample_collected", "processing", "completed"],
      payment_method: ["cash", "card", "upi", "bank_transfer"],
      rx_status: ["pending", "dispensed", "cancelled"],
    },
  },
} as const
