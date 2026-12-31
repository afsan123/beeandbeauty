-- Outside Dhaka the delivery charge is paid first; the team records when it arrives.
alter table public.orders add column advance_received_at timestamptz;
