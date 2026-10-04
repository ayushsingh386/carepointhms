
do $$
declare f text;
begin
  foreach f in array array['has_role(uuid, public.app_role)','has_any_role(uuid, public.app_role[])','is_staff(uuid)','dispense_prescription(uuid)','restock_medicine(uuid, integer)','admit_patient(uuid, uuid)','authorize_discharge_billing(uuid)','patient_balance(uuid)','discharge_patient(uuid)','generate_patient_invoice(uuid)','recalc_invoice(uuid)','invoice_items_guard()','invoice_items_after()','payments_guard()','payments_after()','audit_trigger()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
  end loop;
  foreach f in array array['recalc_invoice(uuid)','invoice_items_guard()','invoice_items_after()','payments_guard()','payments_after()','audit_trigger()'] loop
    execute format('revoke execute on function public.%s from authenticated', f);
  end loop;
end $$;
