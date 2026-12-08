-- RTX GAME: weekly reset of the EXISTING chat table only.
-- No tables or extensions are created by this script.
-- Requires pg_cron to already be enabled.
-- Runs Sunday at 03:00 UTC. DELETE is intentionally used so row-level DELETE
-- events can be observed by Realtime clients (unlike TRUNCATE).

do $setup$
begin
  -- Remove the known earlier daily cleanup job, if it exists.
  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'rtx-game-daily-chat-cleanup';

  -- Scheduling with the same job name replaces its existing schedule.
  perform cron.schedule(
    'rtx-game-weekly-chat-reset',
    '0 3 * * 0',
    $weekly$delete from public.messages;$weekly$
  );
end
$setup$;

-- Verify:
-- select jobid, jobname, schedule, active
-- from cron.job
-- where jobname = 'rtx-game-weekly-chat-reset';
