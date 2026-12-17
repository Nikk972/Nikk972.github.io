-- =====================================================================
-- NEXUS ARENA · aggiornamento 06: Sfida RT senza domande già viste
-- da NESSUNO dei due giocatori. Si può rilanciare. Va dopo il 03.
-- =====================================================================
drop function if exists public.get_questions(text, text, jsonb, text[]);
create or replace function public.get_questions(p_name text, p_secret text, p_plan jsonb, p_exclude text[] default '{}', p_with text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  me public.players; pid text; pids text[] := '{}'; other text; t text := btrim(coalesce(p_with, '')); e jsonb; n integer; total integer := 0;
  sec text; cats text[]; diffs smallint[]; picked text[]; more text[];
  chosen text[] := '{}'; cycled text[] := '{}'; excl text[] := coalesce(p_exclude, '{}');
begin
  if coalesce(btrim(p_name), '') <> '' then
    me := public._auth(p_name, p_secret);
    pid := me.player_id;
    pids := array[pid];
    -- Sfida RT: si escludono anche le domande già viste dall'avversario
    if t <> '' then
      if t ~ '^#?[0-9]{5}$' then
        select player_id into other from public.players where tag = replace(t, '#', '')::integer;
      else
        select player_id into other from public.players where lower(name) = lower(t);
      end if;
      if other is not null and other <> pid then pids := pids || other; end if;
    end if;
  end if;
  if p_plan is null or jsonb_typeof(p_plan) <> 'array' or jsonb_array_length(p_plan) > 40 then raise exception 'BAD_PLAN'; end if;
  if array_length(excl, 1) > 400 then excl := excl[1:400]; end if;
  for e in select * from jsonb_array_elements(p_plan) loop
    n := least(greatest(coalesce((e ->> 'n')::integer, 0), 0), 60);
    total := total + n;
    if total > 300 then raise exception 'BAD_PLAN'; end if;
    continue when n = 0;
    sec := coalesce(e ->> 'section', 'quiz');
    cats := case when jsonb_typeof(e -> 'categories') = 'array' and jsonb_array_length(e -> 'categories') > 0
                 then array(select jsonb_array_elements_text(e -> 'categories')) end;
    diffs := case when jsonb_typeof(e -> 'difficulty') = 'array' and jsonb_array_length(e -> 'difficulty') > 0
                  then array(select (jsonb_array_elements_text(e -> 'difficulty'))::smallint) end;
    picked := array(
      select q.id from public.questions q
      where q.active and q.section = sec
        and (cats is null or q.category = any(cats)) and (diffs is null or q.difficulty = any(diffs))
        and not (q.id = any(chosen)) and not (q.id = any(excl))
        and (pid is null or not exists (select 1 from public.seen_questions s where s.player_id = any(pids) and s.question_id = q.id))
      order by random() limit n);
    if coalesce(array_length(picked, 1), 0) < n then
      -- domande finite per questo filtro: si completa con quelle viste da più tempo
      more := array(
        select q.id from public.questions q
        left join lateral (select max(x.seen_at) as seen_at from public.seen_questions x
                           where x.question_id = q.id and x.player_id = any(pids)) s on true
        where q.active and q.section = sec
          and (cats is null or q.category = any(cats)) and (diffs is null or q.difficulty = any(diffs))
          and not (q.id = any(chosen)) and not (q.id = any(picked))
        order by (q.id = any(excl)), s.seen_at asc nulls first, random()
        limit n - coalesce(array_length(picked, 1), 0));
      if pid is not null then
        -- e il giro ricomincia: si azzera la memoria di questo gruppo
        delete from public.seen_questions s using public.questions q
          where s.player_id = pid and q.id = s.question_id and q.section = sec
            and (cats is null or q.category = any(cats)) and (diffs is null or q.difficulty = any(diffs));
        cycled := cycled || coalesce(cats, array[sec]);
      end if;
      picked := picked || more;
    end if;
    chosen := chosen || picked;
  end loop;
  return jsonb_build_object(
    'questions', coalesce((select jsonb_agg(public._q_json(q) order by array_position(chosen, q.id))
                           from public.questions q where q.id = any(chosen)), '[]'::jsonb),
    'cycled', to_jsonb(cycled));
end; $$;

revoke all on function public.get_questions(text, text, jsonb, text[], text) from public;
grant execute on function public.get_questions(text, text, jsonb, text[], text) to anon;
notify pgrst, 'reload schema';
