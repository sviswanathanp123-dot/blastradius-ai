import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

import { runGuard } from './guard';
const resolver = new Resolver();

// ---------- Fallback demo data (used only if live search fails completely) ----------
const mockBlastRadiusData = {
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

// ---------- Keyword extraction + simple synonym expansion ----------
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'from', 'with', 'that', 'this', 'are', 'was', 'were', 'will', 'have', 'has',
  'task', 'reduce', 'increase', 'change', 'update', 'make', 'need', 'needs', 'please', 'issue',
  'time', 'into', 'than', 'then', 'when', 'what', 'your', 'their', 'there', 'about', 'should',
]);

// Words that mean "something similar" in a software-performance context.
const SYNONYMS = {
  loading: ['timeout', 'latency', 'delay', 'wait'],
  slow: ['timeout', 'latency', 'delay'],
  speed: ['timeout', 'latency'],
  faster: ['timeout', 'latency'],
  timeout: ['latency', 'wait', 'delay'],
  response: ['timeout', 'latency'],
  wait: ['timeout', 'delay'],
};

function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  let out = node.text || '';
  if (Array.isArray(node.content)) out += ' ' + node.content.map(adfToText).join(' ');
  return out;
}

function extractKeywords(text) {
  const words = (text.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !STOP_WORDS.has(w));
  return [...new Set(words)].slice(0, 8);
}

function expandTerms(keywords) {
  const all = new Set(keywords);
  keywords.forEach((k) => (SYNONYMS[k] || []).forEach((s) => all.add(s)));
  return [...all].slice(0, 12);
}

function cleanExcerpt(s) {
  return (s || '').replace(/@@@(end)?hl@@@/g, '').replace(/\s+/g, ' ').trim();
}

function overlapCount(text, terms) {
  const t = text.toLowerCase();
  return terms.filter((term) => t.includes(term)).length;
}

// ---------- Atlassian calls ----------
async function getIssue(key) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}?fields=summary,description`);
  if (!res.ok) throw new Error(`Jira issue fetch failed: ${res.status}`);
  const data = await res.json();
  return {
    summary: data.fields.summary || '',
    description: adfToText(data.fields.description),
  };
}

async function searchConfluence(terms) {
  const one = async (t) => {
    const cql = `type = page AND text ~ "${t}"`;
    const params = new URLSearchParams({ cql, limit: '10', excerpt: 'highlight' });
    const res = await api.asUser().requestConfluence(route`/wiki/rest/api/search?${params}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`Confluence search failed: ${res.status} ${await res.text()}`);
    const data = await res.json();
    return (data.results || []).map((r) => ({
      title: r.title || (r.content && r.content.title) || 'Untitled page',
      excerpt: cleanExcerpt(r.excerpt),
    }));
  };
  const lists = await Promise.all(terms.map((t) => one(t).catch((e) => { console.error('Confluence term search error:', e.message); return []; })));
  const seen = new Map();
  lists.flat().forEach((d) => { if (!seen.has(d.title)) seen.set(d.title, d); });
  return [...seen.values()];
}

async function searchIncidents(terms, currentKey) {
  const jql = `(${terms.map((t) => `text ~ "${t}"`).join(' OR ')}) AND key != ${currentKey} ORDER BY created DESC`;
  const params = new URLSearchParams({ jql, fields: 'summary,description', maxResults: '10' });
  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?${params}`);
  if (!res.ok) throw new Error(`Jira search failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return (data.issues || []).map((i) => ({
    key: i.key,
    title: i.fields.summary || '',
    description: adfToText(i.fields.description),
  }));
}

// ---------- Build the response in the exact shape the frontend expects ----------
function buildResponse(issueKey, issue, docs, incidents, terms) {
  const summaryText = issue.summary.toLowerCase(); const ticketText = `${issue.summary} ${issue.description}`.toLowerCase();

  const rankedDocs = docs
    .map((d) => ({ ...d, score: overlapCount(`${d.title} ${d.excerpt}`, terms) + overlapCount(d.title, terms) * 2 + (/\b(adr|policy|rule|standard|guideline)\b/i.test(d.title) ? 6 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
  const rankedInc = incidents
    .map((i) => ({ ...i, score: overlapCount(`${i.title} ${i.description}`, terms) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  // Find a "different words, same meaning" pair (e.g. ticket says "loading", rule says "timeout")
  let jiraPhrase = null;
  let rulePhrase = null;
  const docText = rankedDocs.map((d) => `${d.title} ${d.excerpt}`).join(' ').toLowerCase();
  for (const [word, syns] of Object.entries(SYNONYMS)) {
    if (!summaryText.includes(word)) continue;
    const hit = syns.find((s) => docText.includes(s) && !summaryText.includes(s));
    if (hit) { jiraPhrase = word; rulePhrase = hit; break; }
  }

  const bonus = Math.min(15, (rankedDocs[0] ? rankedDocs[0].score : 0) * 3);
  let riskScore = 8;
  if (rankedDocs.length) riskScore += 45;
  if (rankedInc.length) riskScore += 30;
  if (rankedDocs.length || rankedInc.length) riskScore += bonus;
  riskScore = Math.min(97, riskScore);

  const riskLevel =
    riskScore >= 70 ? 'HIGH RISK · STOP MERGE' : riskScore >= 40 ? 'MEDIUM RISK · REVIEW FIRST' : 'LOW RISK · SAFE TO MERGE';

  const nodes = [
    {
      id: 'issue',
      position: { x: 270, y: 150 },
      data: {
        label: `${issueKey} · Current Task`,
        subtitle: `"${issue.summary}"`,
        category: 'PR',
        status: `Pre-Merge Check · Risk ${riskScore}%`,
        details: issue.description || issue.summary,
        remediation: rankedDocs.length
          ? 'Review the matched rules below with your Tech Lead before merging.'
          : 'No conflicting rules found. Safe to proceed.',
      },
    },
  ];
  const edges = [];

  rankedDocs.forEach((d, idx) => {
    const id = `doc-${idx}`;
    nodes.push({
      id,
      position: { x: 20, y: 10 + idx * 110 },
      data: {
        label: `Senior Rule · ${d.title}`,
        subtitle: d.excerpt.slice(0, 80),
        category: 'ADR',
        status: 'RULE MATCH',
        details: d.excerpt || d.title,
        remediation: 'Follow this rule, or get Tech Lead approval before changing the behaviour it protects.',
      },
    });
    edges.push({
      id: `e-${id}`,
      source: 'issue',
      target: id,
      label: rulePhrase ? `Meaning Match: ${jiraPhrase} ≈ ${rulePhrase}` : 'Related rule',
      animated: true,
      style: { stroke: '#ef4444', strokeWidth: 2 },
    });
  });

  rankedInc.forEach((i, idx) => {
    const id = `inc-${idx}`;
    nodes.push({
      id,
      position: { x: 20, y: 250 + idx * 110 },
      data: {
        label: `Past Issue · ${i.key}`,
        subtitle: i.title.slice(0, 80),
        category: 'INCIDENT',
        status: 'SIMILAR PAST ISSUE',
        details: i.description || i.title,
        remediation: 'Check what went wrong last time before repeating a similar change.',
      },
    });
    edges.push({
      id: `e-${id}`,
      source: 'issue',
      target: id,
      label: 'Similar Past Issue',
      animated: true,
      style: { stroke: '#f97316', strokeWidth: 2 },
    });
  });

  let summary;
  if (rankedDocs.length || rankedInc.length) {
    summary =
      `Found ${rankedDocs.length} related rule(s) and ${rankedInc.length} similar past issue(s)` +
      (rankedDocs[0] ? `, including "${rankedDocs[0].title}"` : '') +
      '. Review them before merging.';
  } else {
    summary = 'No related rules or past incidents were found for this task.';
  }

  return {
    source: 'live',
    issueKey,
    prTitle: `Task: ${issue.summary}`,
    riskScore,
    riskLevel,
    semanticMatch: {
      jiraPhrase: jiraPhrase ? `"${jiraPhrase}"` : '"(no synonym match)"',
      rulePhrase: rulePhrase ? `"${rulePhrase}"` : '"(no synonym match)"',
      confidence: rulePhrase ? 'Synonym Match' : 'Keyword Match',
    },
    summary,
    nodes,
    edges,
  };
}

resolver.define('getBlastRadius', async (req) => {
  const ctxKey = req.context && req.context.extension && req.context.extension.issue && req.context.extension.issue.key;
  const issueKey = ctxKey || (req.payload && req.payload.issueKey) || 'UNKNOWN';
  try {
    const issue = await getIssue(issueKey);
    const keywords = extractKeywords(`${issue.summary} ${issue.description}`);
    const terms = expandTerms(keywords);
    console.log(`[BlastRadius] ${issueKey} keywords=${keywords.join(',')} terms=${terms.join(',')}`);

    const [docs, incidents] = await Promise.all([
      searchConfluence(terms).catch((e) => { console.error('Confluence search error:', e.message); return []; }),
      searchIncidents(terms, issueKey).catch((e) => { console.error('Jira search error:', e.message); return []; }),
    ]);
    console.log(`[BlastRadius] docs=${docs.length} incidents=${incidents.length}`);
    return buildResponse(issueKey, issue, docs, incidents, terms);
  } catch (e) {
    console.error('BlastRadius live lookup failed, using demo data:', e.message);
    return { ...mockBlastRadiusData, source: 'mock', issueKey };
  }
});

resolver.define('triggerBlastRadiusGuard', async (req) => runGuard(req));

export const handler = resolver.getDefinitions();
export const analyzeRisk = async (payload) => {
  const issueKey = (payload && payload.issueKey) || 'UNKNOWN';
  console.log(`[BlastRadius][agent] analyzeRisk issueKey=${issueKey}`);
  try {
    const issue = await getIssue(issueKey);
    const keywords = extractKeywords(`${issue.summary} ${issue.description}`);
    const terms = expandTerms(keywords);
    const [docs, incidents] = await Promise.all([
      searchConfluence(terms).catch(() => []),
      searchIncidents(terms, issueKey).catch(() => []),
    ]);
    const r = buildResponse(issueKey, issue, docs, incidents, terms);
    console.log(`[BlastRadius][agent] terms=${terms.join(',')} docs=${docs.length} incidents=${incidents.length} rules=${r.nodes.filter((n) => n.data.category === 'ADR').map((n) => n.data.label).join(' | ')}`);
    return {
      issueKey,
      task: issue.summary,
      riskScore: r.riskScore,
      riskLevel: r.riskLevel,
      summary: r.summary,
      violatedRules: r.nodes
        .filter((n) => n.data.category === 'ADR')
        .map((n) => ({ rule: n.data.label, text: n.data.details })),
      similarPastIssues: r.nodes
        .filter((n) => n.data.category === 'INCIDENT')
        .map((n) => ({ issue: n.data.label, text: n.data.details })),
    };
  } catch (e) {
    console.error('[BlastRadius][agent] failed:', e.message);
    return { issueKey, error: 'Could not analyse this ticket: ' + e.message };
  }
};