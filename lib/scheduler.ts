import { query } from "./db";

let lastRunTime = 0;

/**
 * Runs the experiment and node status scheduler.
 * Automatically throttled to avoid hitting the DB unnecessarily if called repeatedly.
 */
export async function runExperimentScheduler(force = false): Promise<{ updated: boolean; message: string }> {
  const now = Date.now();
  // Throttle to at most once every 5 seconds unless forced
  if (!force && now - lastRunTime < 5000) {
    return { updated: false, message: "Throttled" };
  }
  lastRunTime = now;

  try {
    const isoNow = new Date().toISOString();

    // 1. Check for Active Experiments (start_time <= now <= end_time)
    const activeExperiments = await query<{ id: number; name: string }>(
      `SELECT id, name FROM experiments WHERE start_time <= $1 AND end_time >= $1`,
      [isoNow]
    );

    for (const exp of activeExperiments) {
      // Find assigned nodes
      const expNodes = await query<{ node_id: string }>(
        `SELECT node_id FROM experiment_nodes WHERE experiment_id = $1`,
        [exp.id]
      );
      for (const en of expNodes) {
        await query(
          `UPDATE nodes SET status = 'BUSY', current_experiment_id = $1, updated_at = NOW()
           WHERE node_id = $2`,
          [exp.id, en.node_id]
        );
      }
    }

    // 2. Check for Completed Experiments (now > end_time)
    // Free any nodes still assigned to completed experiments
    const completedExperiments = await query<{ id: number; name: string }>(
      `SELECT id, name FROM experiments WHERE end_time < $1`,
      [isoNow]
    );

    for (const exp of completedExperiments) {
      await query(
        `UPDATE nodes 
         SET status = CASE WHEN last_heartbeat > NOW() - INTERVAL '2 minutes' THEN 'IDLE' ELSE 'OFFLINE' END,
             current_experiment_id = NULL,
             updated_at = NOW()
         WHERE current_experiment_id = $1`,
        [exp.id]
      );
    }

    // 3. Check Heartbeat Timeouts (mark nodes with no heartbeat in past 2 mins as OFFLINE)
    await query(
      `UPDATE nodes 
       SET status = 'OFFLINE', updated_at = NOW() 
       WHERE (last_heartbeat IS NULL OR last_heartbeat < NOW() - INTERVAL '2 minutes') 
         AND status != 'OFFLINE' 
         AND current_experiment_id IS NULL`
    );

    return { updated: true, message: "Scheduler evaluated successfully" };
  } catch (err: any) {
    console.error("Scheduler error:", err.message);
    return { updated: false, message: err.message };
  }
}
