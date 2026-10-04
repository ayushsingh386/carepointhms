
-- ENUMS
create type public.app_role as enum ('admin','receptionist','doctor','nurse','lab_technician','pharmacist','billing');
create type public.appointment_status as enum ('scheduled','checked_in','waiting','in_consultation','completed','cancelled','no_show');
create type public.lab_status as enum ('ordered','sample_collected','processing','completed');
create type public.bed_status as enum ('available','occupied','maintenance');
create type public.invoice_status as enum ('unpaid','partially_paid','paid','cancelled');
create type public.payment_method as enum ('cash','card','upi','bank_transfer');
create type public.rx_status as enum ('pending','dispensed','cancelled');
create type public.admission_status as enum ('requested','admitted','discharged','cancelled');

-- PROFILES & ROLES
create table public.profiles (
  id uuid primary key,
  full_name text not null,
  email text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.profiles to authenticated; grant all on public.profiles to service_role;
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles r join public.profiles p on p.id=r.user_id
    where r.user_id=_user_id and r.role=_role and p.is_active)
$$;
create or replace function public.has_any_role(_user_id uuid, _roles public.app_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles r join public.profiles p on p.id=r.user_id
    where r.user_id=_user_id and p.is_active and (r.role='admin' or r.role = any(_roles)))
$$;
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles r join public.profiles p on p.id=r.user_id
    where r.user_id=_user_id and p.is_active)
$$;

create policy "staff read profiles" on public.profiles for select to authenticated using (public.is_staff(auth.uid()) or id = auth.uid());
create policy "read own role or admin" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

-- MASTER DATA
create table public.departments (id uuid primary key default gen_random_uuid(), name text not null unique, created_at timestamptz not null default now());
create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  department_id uuid references public.departments(id),
  specialization text,
  phone text,
  consultation_fee numeric(10,2) not null default 500,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.services (id uuid primary key default gen_random_uuid(), name text not null, category text not null default 'other', price numeric(10,2) not null default 0, created_at timestamptz not null default now());
create table public.lab_tests (id uuid primary key default gen_random_uuid(), name text not null unique, price numeric(10,2) not null default 0, reference_range text, created_at timestamptz not null default now());
create table public.medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null, generic_name text, manufacturer text, batch_number text,
  expiry_date date not null, stock_quantity integer not null default 0 check (stock_quantity >= 0),
  selling_price numeric(10,2) not null default 0, reorder_level integer not null default 10,
  created_at timestamptz not null default now()
);
create table public.wards (id uuid primary key default gen_random_uuid(), name text not null unique, daily_rate numeric(10,2) not null default 1000, created_at timestamptz not null default now());
create table public.beds (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null references public.wards(id) on delete cascade,
  room text not null, bed_number text not null,
  status public.bed_status not null default 'available',
  unique (ward_id, room, bed_number)
);

-- PATIENTS
create sequence public.uhid_seq start 1001;
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  uhid text not null unique default ('UH' || lpad(nextval('public.uhid_seq')::text, 6, '0')),
  full_name text not null, date_of_birth date, gender text, phone text, email text, address text,
  blood_group text, allergies text, medical_history text,
  emergency_contact_name text, emergency_contact_phone text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.patients (phone);
create index on public.patients (lower(full_name));

-- APPOINTMENTS
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  doctor_id uuid not null references public.doctors(id),
  department_id uuid references public.departments(id),
  appointment_date date not null, appointment_time time not null,
  reason text, notes text,
  status public.appointment_status not null default 'scheduled',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create unique index appointments_no_double_booking on public.appointments (doctor_id, appointment_date, appointment_time) where status not in ('cancelled','no_show');

-- INVOICES (declared early for FK)
create sequence public.invoice_seq start 1;
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique default ('INV-' || lpad(nextval('public.invoice_seq')::text, 6, '0')),
  patient_id uuid not null references public.patients(id),
  subtotal numeric(12,2) not null default 0, discount numeric(12,2) not null default 0, tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0, amount_paid numeric(12,2) not null default 0,
  status public.invoice_status not null default 'unpaid',
  notes text, created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  category text not null default 'other', description text not null,
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null default 0 check (unit_price >= 0),
  created_at timestamptz not null default now()
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id),
  amount numeric(12,2) not null check (amount > 0),
  method public.payment_method not null,
  reference text, recorded_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- CLINICAL
create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments(id),
  patient_id uuid not null references public.patients(id),
  doctor_id uuid not null references public.doctors(id),
  chief_complaint text, symptoms text, examination text, diagnosis text, notes text, treatment_plan text, follow_up_date date,
  invoice_id uuid references public.invoices(id),
  created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create table public.admissions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  doctor_id uuid not null references public.doctors(id),
  ward_id uuid references public.wards(id),
  bed_id uuid references public.beds(id),
  reason text, diagnosis text,
  status public.admission_status not null default 'requested',
  admitted_at timestamptz, discharged_at timestamptz,
  billing_authorized boolean not null default false,
  bed_billed_until timestamptz,
  created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create table public.vitals (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  consultation_id uuid references public.consultations(id),
  admission_id uuid references public.admissions(id),
  blood_pressure text, pulse integer, temperature numeric(4,1), spo2 integer, respiratory_rate integer, weight numeric(5,1),
  recorded_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create sequence public.rx_seq start 1;
create table public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  rx_number text not null unique default ('RX-' || lpad(nextval('public.rx_seq')::text, 6, '0')),
  patient_id uuid not null references public.patients(id),
  doctor_id uuid not null references public.doctors(id),
  consultation_id uuid references public.consultations(id),
  admission_id uuid references public.admissions(id),
  status public.rx_status not null default 'pending',
  dispensed_by uuid, dispensed_at timestamptz,
  invoice_id uuid references public.invoices(id),
  created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create table public.prescription_items (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id),
  dosage text, frequency text, duration text, instructions text,
  quantity integer not null default 1 check (quantity > 0)
);
create sequence public.lab_seq start 1;
create table public.lab_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('LAB-' || lpad(nextval('public.lab_seq')::text, 6, '0')),
  patient_id uuid not null references public.patients(id),
  doctor_id uuid not null references public.doctors(id),
  consultation_id uuid references public.consultations(id),
  test_id uuid not null references public.lab_tests(id),
  status public.lab_status not null default 'ordered',
  result text, reference_range text, remarks text,
  technician_id uuid, sample_collected_at timestamptz, completed_at timestamptz,
  invoice_id uuid references public.invoices(id),
  created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create table public.pharmacy_transactions (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id),
  prescription_id uuid references public.prescriptions(id),
  quantity integer not null, kind text not null default 'dispense',
  performed_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create table public.nursing_notes (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references public.admissions(id),
  patient_id uuid not null references public.patients(id),
  note text not null, created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create table public.discharges (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null unique references public.admissions(id),
  patient_id uuid not null references public.patients(id),
  doctor_id uuid references public.doctors(id),
  final_diagnosis text not null, hospital_course text, treatment_provided text, medicines text,
  follow_up_instructions text, follow_up_date date,
  created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid, user_role text, action text not null, entity text not null, entity_id uuid, details text,
  created_at timestamptz not null default now()
);

-- GRANTS + RLS
do $$
declare t text;
begin
  foreach t in array array['departments','doctors','services','lab_tests','medicines','wards','beds','patients','appointments','invoices','invoice_items','payments','consultations','admissions','vitals','prescriptions','prescription_items','lab_orders','pharmacy_transactions','nursing_notes','discharges','audit_logs'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    if t <> 'audit_logs' then
      execute format('create policy "staff read" on public.%I for select to authenticated using (public.is_staff(auth.uid()))', t);
    end if;
  end loop;
end $$;

create policy "admin read audit" on public.audit_logs for select to authenticated using (public.has_role(auth.uid(),'admin'));

-- admin-managed master data
create policy "admin write" on public.departments for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin write" on public.doctors for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin write" on public.services for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin write" on public.lab_tests for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin write" on public.wards for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin insert beds" on public.beds for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin update beds" on public.beds for update to authenticated using (public.has_role(auth.uid(),'admin') and status <> 'occupied') with check (public.has_role(auth.uid(),'admin') and status <> 'occupied');
create policy "pharmacy insert medicines" on public.medicines for insert to authenticated with check (public.has_any_role(auth.uid(), array['pharmacist']::public.app_role[]));
create policy "pharmacy update medicines" on public.medicines for update to authenticated using (public.has_any_role(auth.uid(), array['pharmacist']::public.app_role[])) with check (public.has_any_role(auth.uid(), array['pharmacist']::public.app_role[]));

create policy "reception insert patients" on public.patients for insert to authenticated with check (public.has_any_role(auth.uid(), array['receptionist']::public.app_role[]));
create policy "reception update patients" on public.patients for update to authenticated using (public.has_any_role(auth.uid(), array['receptionist']::public.app_role[])) with check (public.has_any_role(auth.uid(), array['receptionist']::public.app_role[]));

create policy "create appointments" on public.appointments for insert to authenticated with check (public.has_any_role(auth.uid(), array['receptionist','doctor']::public.app_role[]));
create policy "update appointments" on public.appointments for update to authenticated using (public.has_any_role(auth.uid(), array['receptionist','doctor']::public.app_role[])) with check (public.has_any_role(auth.uid(), array['receptionist','doctor']::public.app_role[]));

create policy "doctor insert consultations" on public.consultations for insert to authenticated with check (public.has_any_role(auth.uid(), array['doctor']::public.app_role[]));
create policy "clinical insert vitals" on public.vitals for insert to authenticated with check (public.has_any_role(auth.uid(), array['doctor','nurse']::public.app_role[]));
create policy "doctor insert rx" on public.prescriptions for insert to authenticated with check (public.has_any_role(auth.uid(), array['doctor']::public.app_role[]));
create policy "doctor insert rx items" on public.prescription_items for insert to authenticated with check (public.has_any_role(auth.uid(), array['doctor']::public.app_role[]));
create policy "doctor insert lab" on public.lab_orders for insert to authenticated with check (public.has_any_role(auth.uid(), array['doctor']::public.app_role[]));
create policy "lab update lab" on public.lab_orders for update to authenticated using (public.has_any_role(auth.uid(), array['lab_technician']::public.app_role[])) with check (public.has_any_role(auth.uid(), array['lab_technician']::public.app_role[]));
create policy "request admissions" on public.admissions for insert to authenticated with check (public.has_any_role(auth.uid(), array['doctor','receptionist']::public.app_role[]) and status = 'requested');
create policy "nurse notes" on public.nursing_notes for insert to authenticated with check (public.has_any_role(auth.uid(), array['nurse','doctor']::public.app_role[]));
create policy "doctor discharge summary" on public.discharges for insert to authenticated with check (public.has_any_role(auth.uid(), array['doctor']::public.app_role[]));

create policy "billing insert invoices" on public.invoices for insert to authenticated with check (public.has_any_role(auth.uid(), array['billing','receptionist']::public.app_role[]));
create policy "billing update invoices" on public.invoices for update to authenticated using (public.has_any_role(auth.uid(), array['billing']::public.app_role[])) with check (public.has_any_role(auth.uid(), array['billing']::public.app_role[]));
create policy "billing insert items" on public.invoice_items for insert to authenticated with check (public.has_any_role(auth.uid(), array['billing','receptionist']::public.app_role[]));
create policy "billing delete items" on public.invoice_items for delete to authenticated using (public.has_any_role(auth.uid(), array['billing','receptionist']::public.app_role[]));
create policy "billing insert payments" on public.payments for insert to authenticated with check (public.has_any_role(auth.uid(), array['billing']::public.app_role[]));

-- TRIGGERS: patients updated_at
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path=public as $$
begin new.updated_at = now(); return new; end $$;
create trigger patients_touch before update on public.patients for each row execute function public.touch_updated_at();

-- lab results immutable once completed
create or replace function public.lab_guard() returns trigger language plpgsql set search_path=public as $$
begin
  if old.status = 'completed' and not public.has_role(auth.uid(),'admin') then
    raise exception 'Completed lab results cannot be changed';
  end if;
  if new.status = 'completed' and old.status <> 'completed' then
    new.completed_at = now();
    if new.result is null or length(trim(new.result)) = 0 then raise exception 'Result is required to complete a lab order'; end if;
  end if;
  if new.status = 'sample_collected' and old.status = 'ordered' then new.sample_collected_at = now(); end if;
  if new.technician_id is null then new.technician_id = auth.uid(); end if;
  return new;
end $$;
create trigger lab_orders_guard before update on public.lab_orders for each row execute function public.lab_guard();

-- invoice totals & lock
create or replace function public.invoice_compute() returns trigger language plpgsql set search_path=public as $$
begin
  if tg_op = 'UPDATE' and old.status = 'paid' and (new.discount <> old.discount or new.tax <> old.tax or new.status = 'cancelled') then
    raise exception 'Paid invoices cannot be edited or cancelled';
  end if;
  if tg_op = 'UPDATE' and old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'Cancelled invoices cannot be reopened';
  end if;
  if tg_op = 'UPDATE' and new.status = 'cancelled' and old.amount_paid > 0 then
    raise exception 'Invoices with payments cannot be cancelled';
  end if;
  new.total = greatest(new.subtotal - new.discount + new.tax, 0);
  if new.status <> 'cancelled' then
    new.status = case when new.amount_paid >= new.total and new.total > 0 then 'paid'
                      when new.amount_paid > 0 then 'partially_paid' else 'unpaid' end;
  end if;
  return new;
end $$;
create trigger invoices_compute before insert or update on public.invoices for each row execute function public.invoice_compute();

create or replace function public.recalc_invoice(_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  update public.invoices set
    subtotal = coalesce((select sum(quantity*unit_price) from public.invoice_items where invoice_id=_id),0),
    amount_paid = coalesce((select sum(amount) from public.payments where invoice_id=_id),0)
  where id=_id;
end $$;

create or replace function public.invoice_items_guard() returns trigger language plpgsql security definer set search_path=public as $$
declare s public.invoice_status; inv uuid;
begin
  inv := coalesce(new.invoice_id, old.invoice_id);
  select status into s from public.invoices where id=inv;
  if s in ('paid','cancelled') then raise exception 'Invoice is % and cannot be modified', s; end if;
  return coalesce(new, old);
end $$;
create trigger invoice_items_guard before insert or update or delete on public.invoice_items for each row execute function public.invoice_items_guard();

create or replace function public.invoice_items_after() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.recalc_invoice(coalesce(new.invoice_id, old.invoice_id)); return null; end $$;
create trigger invoice_items_after after insert or update or delete on public.invoice_items for each row execute function public.invoice_items_after();

create or replace function public.payments_guard() returns trigger language plpgsql security definer set search_path=public as $$
declare inv public.invoices;
begin
  select * into inv from public.invoices where id=new.invoice_id;
  if inv.status = 'cancelled' then raise exception 'Cannot pay a cancelled invoice'; end if;
  if new.amount > (inv.total - inv.amount_paid) + 0.001 then raise exception 'Payment exceeds balance due (%)', inv.total - inv.amount_paid; end if;
  return new;
end $$;
create trigger payments_guard before insert on public.payments for each row execute function public.payments_guard();
create or replace function public.payments_after() returns trigger language plpgsql security definer set search_path=public as $$
begin perform public.recalc_invoice(new.invoice_id); return null; end $$;
create trigger payments_after after insert on public.payments for each row execute function public.payments_after();

-- WORKFLOW RPCs
create or replace function public.dispense_prescription(_rx uuid) returns void language plpgsql security definer set search_path=public as $$
declare it record; rx public.prescriptions;
begin
  if not public.has_any_role(auth.uid(), array['pharmacist']::public.app_role[]) then raise exception 'Not allowed'; end if;
  select * into rx from public.prescriptions where id=_rx for update;
  if rx.status <> 'pending' then raise exception 'Prescription is already %', rx.status; end if;
  for it in select pi.quantity, m.* from public.prescription_items pi join public.medicines m on m.id=pi.medicine_id where pi.prescription_id=_rx for update of m loop
    if it.expiry_date <= current_date then raise exception '% is expired (batch %)', it.name, coalesce(it.batch_number,'-'); end if;
    if it.stock_quantity < it.quantity then raise exception 'Insufficient stock for % (have %, need %)', it.name, it.stock_quantity, it.quantity; end if;
  end loop;
  for it in select pi.quantity, pi.medicine_id from public.prescription_items pi where pi.prescription_id=_rx loop
    update public.medicines set stock_quantity = stock_quantity - it.quantity where id=it.medicine_id;
    insert into public.pharmacy_transactions(medicine_id, prescription_id, quantity, kind) values (it.medicine_id, _rx, it.quantity, 'dispense');
  end loop;
  update public.prescriptions set status='dispensed', dispensed_by=auth.uid(), dispensed_at=now() where id=_rx;
end $$;

create or replace function public.restock_medicine(_med uuid, _qty integer) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.has_any_role(auth.uid(), array['pharmacist']::public.app_role[]) then raise exception 'Not allowed'; end if;
  if _qty <= 0 then raise exception 'Quantity must be positive'; end if;
  update public.medicines set stock_quantity = stock_quantity + _qty where id=_med;
  insert into public.pharmacy_transactions(medicine_id, quantity, kind) values (_med, _qty, 'restock');
end $$;

create or replace function public.admit_patient(_admission uuid, _bed uuid) returns void language plpgsql security definer set search_path=public as $$
declare b public.beds; a public.admissions;
begin
  if not public.has_any_role(auth.uid(), array['receptionist','doctor','nurse']::public.app_role[]) then raise exception 'Not allowed'; end if;
  select * into a from public.admissions where id=_admission for update;
  if a.status <> 'requested' then raise exception 'Admission is already %', a.status; end if;
  if exists (select 1 from public.admissions where patient_id=a.patient_id and status='admitted') then raise exception 'Patient is already admitted'; end if;
  select * into b from public.beds where id=_bed for update;
  if b.status <> 'available' then raise exception 'Bed is not available'; end if;
  update public.beds set status='occupied' where id=_bed;
  update public.admissions set status='admitted', bed_id=_bed, ward_id=b.ward_id, admitted_at=now(), bed_billed_until=now() where id=_admission;
end $$;

create or replace function public.authorize_discharge_billing(_admission uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.has_any_role(auth.uid(), array['billing']::public.app_role[]) then raise exception 'Not allowed'; end if;
  update public.admissions set billing_authorized=true where id=_admission;
end $$;

create or replace function public.patient_balance(_patient uuid) returns numeric language sql stable security definer set search_path=public as $$
  select coalesce(sum(total - amount_paid),0) from public.invoices where patient_id=_patient and status <> 'cancelled'
$$;

create or replace function public.discharge_patient(_admission uuid) returns void language plpgsql security definer set search_path=public as $$
declare a public.admissions;
begin
  if not public.has_any_role(auth.uid(), array['doctor','receptionist']::public.app_role[]) then raise exception 'Not allowed'; end if;
  select * into a from public.admissions where id=_admission for update;
  if a.status <> 'admitted' then raise exception 'Patient is not currently admitted'; end if;
  if not exists (select 1 from public.discharges where admission_id=_admission) then raise exception 'Doctor discharge summary is not completed'; end if;
  if exists (select 1 from public.prescriptions where patient_id=a.patient_id and status='pending' and created_at >= a.created_at) then raise exception 'Pharmacy clearance pending: undispensed prescriptions exist'; end if;
  if not a.billing_authorized then
    if a.bed_billed_until is null or a.bed_billed_until < now() - interval '1 day' then raise exception 'Bed charges are not billed yet. Generate an invoice first'; end if;
    if public.patient_balance(a.patient_id) > 0 then raise exception 'Outstanding balance of % must be cleared or authorized by billing', public.patient_balance(a.patient_id); end if;
  end if;
  update public.admissions set status='discharged', discharged_at=now() where id=_admission;
  update public.beds set status='available' where id=a.bed_id;
end $$;

-- generate invoice from all unbilled services for a patient
create or replace function public.generate_patient_invoice(_patient uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare inv uuid; r record; n int := 0; days int;
begin
  if not public.has_any_role(auth.uid(), array['billing','receptionist']::public.app_role[]) then raise exception 'Not allowed'; end if;
  insert into public.invoices(patient_id) values (_patient) returning id into inv;
  for r in select c.id, d.full_name, d.consultation_fee from public.consultations c join public.doctors d on d.id=c.doctor_id where c.patient_id=_patient and c.invoice_id is null loop
    insert into public.invoice_items(invoice_id, category, description, quantity, unit_price) values (inv,'consultation','Consultation - '||r.full_name,1,r.consultation_fee);
    update public.consultations set invoice_id=inv where id=r.id; n := n+1;
  end loop;
  for r in select l.id, t.name, t.price from public.lab_orders l join public.lab_tests t on t.id=l.test_id where l.patient_id=_patient and l.invoice_id is null loop
    insert into public.invoice_items(invoice_id, category, description, quantity, unit_price) values (inv,'laboratory','Lab - '||r.name,1,r.price);
    update public.lab_orders set invoice_id=inv where id=r.id; n := n+1;
  end loop;
  for r in select p.id, p.rx_number, m.name, pi.quantity, m.selling_price from public.prescriptions p join public.prescription_items pi on pi.prescription_id=p.id join public.medicines m on m.id=pi.medicine_id where p.patient_id=_patient and p.status='dispensed' and p.invoice_id is null loop
    insert into public.invoice_items(invoice_id, category, description, quantity, unit_price) values (inv,'medicine',r.name||' ('||r.rx_number||')',r.quantity,r.selling_price);
    n := n+1;
  end loop;
  update public.prescriptions set invoice_id=inv where patient_id=_patient and status='dispensed' and invoice_id is null;
  for r in select a.id, a.bed_billed_until, w.name, w.daily_rate, (a.status='requested') as pending from public.admissions a join public.wards w on w.id=a.ward_id where a.patient_id=_patient and a.status='admitted' loop
    days := greatest(1, ceil(extract(epoch from (now() - r.bed_billed_until))/86400.0)::int);
    insert into public.invoice_items(invoice_id, category, description, quantity, unit_price) values (inv,'bed','Bed charges - '||r.name,days,r.daily_rate);
    update public.admissions set bed_billed_until = bed_billed_until + (days || ' days')::interval where id=r.id; n := n+1;
  end loop;
  if n = 0 then
    delete from public.invoices where id=inv;
    raise exception 'No unbilled services found for this patient';
  end if;
  return inv;
end $$;

-- AUDIT
create or replace function public.audit_trigger() returns trigger language plpgsql security definer set search_path=public as $$
declare r text; rec jsonb;
begin
  rec := to_jsonb(coalesce(new, old));
  select role::text into r from public.user_roles where user_id=auth.uid() order by role limit 1;
  insert into public.audit_logs(user_id, user_role, action, entity, entity_id, details)
  values (auth.uid(), r,
    case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end,
    tg_table_name, (rec->>'id')::uuid, rec->>'status');
  return null;
end $$;

-- SEED DATA
insert into public.departments(id,name) values
 ('10000000-0000-0000-0000-000000000001','General Medicine'),
 ('10000000-0000-0000-0000-000000000002','Pediatrics'),
 ('10000000-0000-0000-0000-000000000003','Orthopedics'),
 ('10000000-0000-0000-0000-000000000004','Cardiology');
insert into public.doctors(id,full_name,department_id,specialization,phone,consultation_fee) values
 ('20000000-0000-0000-0000-000000000001','Dr. Anita Rao','10000000-0000-0000-0000-000000000001','Internal Medicine','9800000001',500),
 ('20000000-0000-0000-0000-000000000002','Dr. Vikram Mehta','10000000-0000-0000-0000-000000000002','Pediatrician','9800000002',600),
 ('20000000-0000-0000-0000-000000000003','Dr. Sameer Khan','10000000-0000-0000-0000-000000000003','Orthopedic Surgeon','9800000003',800),
 ('20000000-0000-0000-0000-000000000004','Dr. Priya Nair','10000000-0000-0000-0000-000000000004','Cardiologist','9800000004',1000);
insert into public.patients(id,full_name,date_of_birth,gender,phone,email,address,blood_group,allergies,emergency_contact_name,emergency_contact_phone) values
 ('30000000-0000-0000-0000-000000000001','Rahul Sharma','1988-03-12','Male','9811111111','rahul@example.com','12 MG Road, Pune','B+','Penicillin','Neha Sharma','9811111112'),
 ('30000000-0000-0000-0000-000000000002','Sunita Verma','1975-07-22','Female','9822222222',null,'45 Park Street, Kolkata','O+',null,'Raj Verma','9822222223'),
 ('30000000-0000-0000-0000-000000000003','Arjun Patel','2016-11-02','Male','9833333333',null,'7 Ashram Road, Ahmedabad','A+','Peanuts','Kiran Patel','9833333334'),
 ('30000000-0000-0000-0000-000000000004','Meera Iyer','1962-01-30','Female','9844444444','meera@example.com','3 Anna Salai, Chennai','AB+',null,'Ravi Iyer','9844444445'),
 ('30000000-0000-0000-0000-000000000005','Imran Qureshi','1993-09-15','Male','9855555555',null,'22 Hazratganj, Lucknow','O-','Sulfa drugs','Ayesha Qureshi','9855555556');
insert into public.appointments(patient_id,doctor_id,department_id,appointment_date,appointment_time,reason,status) values
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',current_date,'09:30','Fever and body ache','scheduled'),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',current_date,'10:00','Follow-up: hypertension','checked_in'),
 ('30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002',current_date,'10:30','Cough and cold','scheduled'),
 ('30000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000004',current_date,'11:00','Chest discomfort','scheduled'),
 ('30000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000003',current_date + 1,'12:00','Knee pain','scheduled');
insert into public.lab_tests(name,price,reference_range) values
 ('Complete Blood Count (CBC)',350,'Hb 13-17 g/dL; WBC 4-11 x10^9/L'),
 ('Blood Sugar (Fasting)',120,'70-100 mg/dL'),
 ('Lipid Profile',600,'Total cholesterol < 200 mg/dL'),
 ('Liver Function Test',700,'ALT 7-56 U/L'),
 ('Urine Routine',150,'Normal'),
 ('Thyroid Profile (T3/T4/TSH)',550,'TSH 0.4-4.0 mIU/L');
insert into public.medicines(name,generic_name,manufacturer,batch_number,expiry_date,stock_quantity,selling_price,reorder_level) values
 ('Paracetamol 500mg','Paracetamol','Cipla','PCM2401',current_date + 400,500,2,100),
 ('Amoxicillin 500mg','Amoxicillin','Sun Pharma','AMX2402',current_date + 300,200,8,50),
 ('Cetirizine 10mg','Cetirizine','Dr. Reddys','CTZ2403',current_date + 500,300,3,50),
 ('Pantoprazole 40mg','Pantoprazole','Alkem','PAN2404',current_date + 250,8,6,30),
 ('Amlodipine 5mg','Amlodipine','Lupin','AML2405',current_date + 365,150,4,40),
 ('Ibuprofen 400mg','Ibuprofen','Abbott','IBU2406',current_date + 200,120,3,40),
 ('Cough Syrup 100ml','Dextromethorphan','Glenmark','CSY2301',current_date - 10,25,85,10),
 ('Metformin 500mg','Metformin','USV','MET2407',current_date + 450,250,3,60);
insert into public.services(name,category,price) values
 ('Registration Fee','other',100),('Dressing','procedure',250),('ECG','procedure',400),('X-Ray','procedure',600),('Injection Charges','procedure',150);
insert into public.wards(id,name,daily_rate) values
 ('40000000-0000-0000-0000-000000000001','General Ward',1200),
 ('40000000-0000-0000-0000-000000000002','Private Ward',3500),
 ('40000000-0000-0000-0000-000000000003','ICU',8000);
insert into public.beds(ward_id,room,bed_number,status) values
 ('40000000-0000-0000-0000-000000000001','G-101','1','available'),('40000000-0000-0000-0000-000000000001','G-101','2','available'),
 ('40000000-0000-0000-0000-000000000001','G-101','3','available'),('40000000-0000-0000-0000-000000000001','G-102','1','available'),
 ('40000000-0000-0000-0000-000000000001','G-102','2','maintenance'),('40000000-0000-0000-0000-000000000001','G-102','3','available'),
 ('40000000-0000-0000-0000-000000000002','P-201','1','available'),('40000000-0000-0000-0000-000000000002','P-202','1','available'),
 ('40000000-0000-0000-0000-000000000002','P-203','1','available'),
 ('40000000-0000-0000-0000-000000000003','ICU-1','1','available'),('40000000-0000-0000-0000-000000000003','ICU-1','2','available');

-- attach audit triggers after seed
do $$
declare t text;
begin
  foreach t in array array['patients','appointments','consultations','vitals','prescriptions','lab_orders','admissions','invoices','payments','discharges','nursing_notes','medicines','doctors'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_trigger()', t || '_audit', t);
  end loop;
end $$;

revoke execute on function public.recalc_invoice(uuid) from public, anon, authenticated;
