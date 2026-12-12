import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { runExperimentScheduler } from "@/lib/scheduler";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = params.id;
    const exp = await queryOne(`
      SELECT 
        e.*,
        u.full_name as creator_name,
        u.email as creator_email,
        CASE
          WHEN NOW() < e.start_time THEN 'SCHEDULED'
          WHEN NOW() >= e.start_time AND NOW() <= e.end_time THEN 'ACTIVE'
          ELSE 'COMPLETED'
        END as calculated_status
      FROM experiments e
      LEFT JOIN users u ON e.user_id = u.id
      WHERE e.id = $1
    `, [id]);

    if (!exp) {
      return NextResponse.json({ error: "Experiment not found" }, { status: 404 });
    }

    const assignedNodes = await query(
      `SELECT n.* 
       FROM nodes n 
       JOIN experiment_nodes en ON en.node_id = n.node_id 
       WHERE en.experiment_id = $1`,
      [id]
    );

    const deployments = await query(
      `SELECT * FROM deployments WHERE experiment_id = $1 ORDER BY started_at DESC`,
      [id]
    );

    return NextResponse.json({ experiment: exp, assignedNodes, deployments });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = params.id;

    // Free nodes
    await query(`UPDATE nodes SET current_experiment_id = NULL, status = 'IDLE' WHERE current_experiment_id = $1`, [id]);
    
    // Delete experiment
    await query(`DELETE FROM experiments WHERE id = $1`, [id]);

    await runExperimentScheduler(true);

    return NextResponse.json({ message: "Experiment deleted successfully" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
