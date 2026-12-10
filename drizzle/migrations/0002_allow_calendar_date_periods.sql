ALTER TABLE public.certificate_entries DROP CONSTRAINT certificate_entries_entry_period_check;
ALTER TABLE public.certificate_entries ADD CONSTRAINT certificate_entries_entry_period_check
  CHECK (entry_period ~ '^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$');