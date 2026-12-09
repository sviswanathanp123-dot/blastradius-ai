export const mockBlastRadiusData = {
  issueKey: 'PAY-204',
  prTitle: 'Task: Reduce payment loading time from 30s to 5s',
  riskScore: 88,
  riskLevel: 'HIGH RISK · STOP MERGE',
  semanticMatch: {
    jiraPhrase: '"payment loading time"',
    rulePhrase: '"payment timeout"',
    confidence: '94% Semantic Meaning Match',
  },
  summary:
    'Stop! Even though your task says "loading time", AI matched it to Senior Engineering Rule ADR-009 ("payment timeout must stay 30s"). Lowering it to 5s previously caused a production server crash.',
  nodes: [
    {
      id: 'pr-204',
      position: { x: 270, y: 150 },
      data: {
        label: 'PAY-204 · Junior Task',
        subtitle: '"Reduce payment loading time (5s)"',
        category: 'PR',
        status: 'Pre-Merge Warning · Risk 88%',
        details: 'Modifies payment-gateway/config.ts: changes gateway_wait_limit from 30000ms to 5000ms.',
        remediation: 'Keep timeout at 30s as mandated by ADR-009. Optimize DB query latency instead of lowering gateway timeout.',
      },
    },
    {
      id: 'adr-009',
      position: { x: 20, y: 30 },
      data: {
        label: 'Senior Rule · ADR-009',
        subtitle: '"Payment timeout must be 30s"',
        category: 'ADR',
        status: 'VIOLATED (94% AI Match)',
        details: 'Senior Architect Rule: Setting payment timeout to 5s causes thread-pool exhaustion and server crash. Must remain 30s.',
        remediation: 'Revert gateway_wait_limit back to 30000ms (30 sec) before merging.',
      },
    },
    {
      id: 'inc-402',
      position: { x: 20, y: 270 },
      data: {
        label: 'Past Crash · INC-402',
        subtitle: 'Checkout Server Crash (P1)',
        category: 'INCIDENT',
        status: 'SAME ROOT CAUSE',
        details: 'Previous production outage caused when payment gateway wait time was reduced to 5s during peak traffic.',
        remediation: 'Run load test with slow bank API simulation (12s delay) before touching timeout configs.',
      },
    },
    {
      id: 'epic-19',
      position: { x: 540, y: 150 },
      data: {
        label: 'EPIC-19 · Checkout Stability',
        subtitle: 'Q4 Payment Reliability SLA',
        category: 'EPIC',
        status: 'BLOCKED BY RISK',
        details: '99.95% checkout uptime target will fail if 5s timeout triggers retry storms.',
        remediation: 'Requires Tech Lead sign-off via @BlastRadiusGuard before merge.',
      },
    },
  ],
  edges: [
    { id: 'e1', source: 'pr-204', target: 'adr-009', label: 'Meaning Match: loading time ≈ timeout', animated: true, style: { stroke: '#ef4444', strokeWidth: 2 } },
    { id: 'e2', source: 'pr-204', target: 'inc-402', label: 'Caused Crash Before', animated: true, style: { stroke: '#f97316', strokeWidth: 2 } },
    { id: 'e3', source: 'pr-204', target: 'epic-19', label: 'Threatens SLA', animated: true, style: { stroke: '#eab308', strokeWidth: 2 } },
  ],
};
