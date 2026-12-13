-- Casa Marina v14.4：刪除「小小習慣花園」的後台資料（Habits、HabitLogs）
-- 在 Supabase 後台 → SQL Editor 執行。請「先上線 v14.4 網站」再執行，
-- 避免舊版網頁又寫入新的習慣紀錄。
-- 一次只執行一個步驟：選取該步驟的文字後按 Run。

-- ───────── 步驟 1：先看會刪掉多少筆（不會改任何資料）─────────
select 'cm_live_records' as table_name, sheet_name, count(*) as rows
from public.cm_live_records
where sheet_name in ('Habits', 'HabitLogs')
group by sheet_name
union all
select 'cm_legacy_import', sheet_name, count(*)
from public.cm_legacy_import
where sheet_name in ('Habits', 'HabitLogs')
group by sheet_name
order by 1, 2;

-- 順便確認沒有其他專門存習慣的資料表（正常應該沒有結果）
select table_name
from information_schema.tables
where table_schema = 'public' and table_name ilike '%habit%';

-- ───────── 步驟 2（建議）：備份 ─────────
-- 執行後，在下方結果區右上角按「Export」→「CSV」下載保存。
select 'cm_live_records' as source, sheet_name, source_id, payload
from public.cm_live_records
where sheet_name in ('Habits', 'HabitLogs')
union all
select 'cm_legacy_import', sheet_name, source_id, payload
from public.cm_legacy_import
where sheet_name in ('Habits', 'HabitLogs');

-- ───────── 步驟 3：刪除（無法復原，請確認已備份）─────────
begin;
delete from public.cm_live_records  where sheet_name in ('Habits', 'HabitLogs');
delete from public.cm_legacy_import where sheet_name in ('Habits', 'HabitLogs');
commit;

-- ───────── 步驟 4：確認已清空（兩個數字都應該是 0）─────────
select
  (select count(*) from public.cm_live_records  where sheet_name in ('Habits', 'HabitLogs')) as live_left,
  (select count(*) from public.cm_legacy_import where sheet_name in ('Habits', 'HabitLogs')) as legacy_left;
