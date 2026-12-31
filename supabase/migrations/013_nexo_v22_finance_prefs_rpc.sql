-- Nexo v22: RPC atómica para fusionar households.finance_prefs sin pisar cambios concurrentes
-- (actualByMonth, paidMonths, prioridades, categoryBudgets, bankAccounts).

create or replace function public.merge_household_finance_prefs(
  p_household_id uuid,
  p_patch jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_cur jsonb;
  v_merged jsonb;
  v_cur_ja jsonb;
  v_patch_ja jsonb;
  v_merged_ja jsonb;
  v_cur_prios jsonb;
  v_patch_prios jsonb;
  v_merged_prios jsonb := '[]'::jsonb;
  v_elem jsonb;
  v_existing jsonb;
  v_merged_elem jsonb;
  v_merged_paid jsonb;
  v_cur_accts jsonb;
  v_patch_accts jsonb;
  v_merged_accts jsonb;
begin
  if not public.is_household_member(p_household_id) then
    raise exception 'Not authorized';
  end if;

  select coalesce(finance_prefs, '{}'::jsonb)
    into v_cur
    from public.households
   where id = p_household_id
   for update;

  if v_cur is null then
    raise exception 'Household not found';
  end if;

  v_merged := v_cur || coalesce(p_patch, '{}'::jsonb);

  -- 1. Deep-merge categoryBudgets
  if jsonb_typeof(p_patch -> 'categoryBudgets') = 'object' then
    v_merged := jsonb_set(
      v_merged,
      '{categoryBudgets}',
      coalesce(v_cur -> 'categoryBudgets', '{}'::jsonb) || (p_patch -> 'categoryBudgets'),
      true
    );
  end if;

  -- 2. Deep-merge jointAccount (actualByMonth / paidMonths / monthlyTargetByUser)
  if jsonb_typeof(p_patch -> 'jointAccount') = 'object' then
    v_cur_ja := coalesce(v_cur -> 'jointAccount', '{}'::jsonb);
    v_patch_ja := p_patch -> 'jointAccount';
    v_merged_ja := v_cur_ja || v_patch_ja;

    if jsonb_typeof(v_patch_ja -> 'monthlyTargetByUser') = 'object' then
      v_merged_ja := jsonb_set(
        v_merged_ja,
        '{monthlyTargetByUser}',
        coalesce(v_cur_ja -> 'monthlyTargetByUser', '{}'::jsonb) || (v_patch_ja -> 'monthlyTargetByUser'),
        true
      );
    end if;

    if jsonb_typeof(v_patch_ja -> 'monthlyTargetDayByUser') = 'object' then
      v_merged_ja := jsonb_set(
        v_merged_ja,
        '{monthlyTargetDayByUser}',
        coalesce(v_cur_ja -> 'monthlyTargetDayByUser', '{}'::jsonb) || (v_patch_ja -> 'monthlyTargetDayByUser'),
        true
      );
    end if;

    if jsonb_typeof(v_patch_ja -> 'priorities') = 'array' then
      v_cur_prios := case
        when jsonb_typeof(v_cur_ja -> 'priorities') = 'array' then v_cur_ja -> 'priorities'
        else '[]'::jsonb
      end;
      v_patch_prios := v_patch_ja -> 'priorities';

      for v_elem in select * from jsonb_array_elements(v_patch_prios)
      loop
        select elem
          into v_existing
          from jsonb_array_elements(v_cur_prios) as elem
         where elem ->> 'id' = v_elem ->> 'id'
         limit 1;

        if v_existing is not null then
          v_merged_elem := v_existing || v_elem;

          -- Fusionar actualByMonth sin perder meses actualizados por la pareja
          if jsonb_typeof(v_existing -> 'actualByMonth') = 'object'
             and jsonb_typeof(v_elem -> 'actualByMonth') = 'object' then
            v_merged_elem := jsonb_set(
              v_merged_elem,
              '{actualByMonth}',
              (v_existing -> 'actualByMonth') || (v_elem -> 'actualByMonth'),
              true
            );
          end if;

          -- Fusionar paidMonths (unión ordenada de meses sin duplicados)
          if jsonb_typeof(v_existing -> 'paidMonths') = 'array'
             or jsonb_typeof(v_elem -> 'paidMonths') = 'array' then
            select coalesce(jsonb_agg(distinct val order by val), '[]'::jsonb)
              into v_merged_paid
              from (
                select jsonb_array_elements_text(
                  case when jsonb_typeof(v_existing -> 'paidMonths') = 'array' then v_existing -> 'paidMonths' else '[]'::jsonb end
                ) as val
                union
                select jsonb_array_elements_text(
                  case when jsonb_typeof(v_elem -> 'paidMonths') = 'array' then v_elem -> 'paidMonths' else '[]'::jsonb end
                ) as val
              ) t;
            v_merged_elem := jsonb_set(v_merged_elem, '{paidMonths}', v_merged_paid, true);
          end if;
        else
          v_merged_elem := v_elem;
        end if;

        v_merged_prios := v_merged_prios || jsonb_build_array(v_merged_elem);
      end loop;

      v_merged_ja := jsonb_set(v_merged_ja, '{priorities}', v_merged_prios, true);
    end if;

    v_merged := jsonb_set(v_merged, '{jointAccount}', v_merged_ja, true);
  end if;

  -- 3. Deep-merge bankAccounts by id (conservando cuentas concurrentes y max lastImportedDate)
  if jsonb_typeof(p_patch -> 'bankAccounts') = 'array' then
    v_cur_accts := case
      when jsonb_typeof(v_cur -> 'bankAccounts') = 'array' then v_cur -> 'bankAccounts'
      else '[]'::jsonb
    end;
    v_patch_accts := p_patch -> 'bankAccounts';
    v_merged_accts := '[]'::jsonb;

    -- Primero actualizar o insertar las cuentas que vienen en el parche
    for v_elem in select * from jsonb_array_elements(v_patch_accts)
    loop
      select elem
        into v_existing
        from jsonb_array_elements(v_cur_accts) as elem
       where elem ->> 'id' = v_elem ->> 'id'
       limit 1;

      if v_existing is not null then
        v_merged_elem := v_existing || v_elem;
        if (v_existing ->> 'lastImportedDate') is not null
           and ((v_elem ->> 'lastImportedDate') is null or (v_existing ->> 'lastImportedDate') > (v_elem ->> 'lastImportedDate')) then
          v_merged_elem := jsonb_set(v_merged_elem, '{lastImportedDate}', to_jsonb(v_existing ->> 'lastImportedDate'), true);
        end if;
      else
        v_merged_elem := v_elem;
      end if;

      v_merged_accts := v_merged_accts || jsonb_build_array(v_merged_elem);
    end loop;

    -- Conservar cualquier otra cuenta guardada previamente en paralelo que no esté en el parche
    for v_existing in select * from jsonb_array_elements(v_cur_accts)
    loop
      if not exists (
        select 1 from jsonb_array_elements(v_patch_accts) as pe
         where pe ->> 'id' = v_existing ->> 'id'
      ) then
        v_merged_accts := v_merged_accts || jsonb_build_array(v_existing);
      end if;
    end loop;

    v_merged := jsonb_set(v_merged, '{bankAccounts}', v_merged_accts, true);
  end if;

  update public.households
     set finance_prefs = v_merged,
         updated_at = now()
   where id = p_household_id;

  return v_merged;
end;
$$;

grant execute on function public.merge_household_finance_prefs(uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
