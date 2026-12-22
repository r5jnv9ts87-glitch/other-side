-- Applied via Supabase remote migration cross_actor_replies. Reference only.
alter table public.messages add column reply_to_human uuid references public.messages(id) on delete set null, add column reply_to_ai uuid references public.ai_messages(id) on delete set null, add constraint messages_one_reply_target check (num_nonnulls(reply_to_human, reply_to_ai) <= 1);
alter table public.ai_messages add column reply_to_human uuid references public.messages(id) on delete set null, add column reply_to_ai uuid references public.ai_messages(id) on delete set null, add constraint ai_messages_one_reply_target check (num_nonnulls(reply_to_human, reply_to_ai) <= 1);
create index messages_reply_human_idx on public.messages(reply_to_human) where reply_to_human is not null;
create index messages_reply_ai_idx on public.messages(reply_to_ai) where reply_to_ai is not null;
create index ai_messages_reply_human_idx on public.ai_messages(reply_to_human) where reply_to_human is not null;
create index ai_messages_reply_ai_idx on public.ai_messages(reply_to_ai) where reply_to_ai is not null;
