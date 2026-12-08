import api, { route } from '@forge/api';

function adf(text) {
  return { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

export async function runGuard(req) {
  const issue = req.context && req.context.extension && req.context.extension.issue;
  const issueKey = (issue && issue.key) || (req.payload && req.payload.issueKey);
  if (!issueKey) {
    return { success: false, blockedPr: 'N/A', subtaskKey: 'N/A', message: 'Could not find the current ticket key.' };
  }
  const projectKey = issueKey.split('-')[0];
  let commented = false;
  let labeled = false;
  let alertKey = null;

  // 1) Warning comment on the current ticket
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        body: adf(
          'BlastRadius AI warning: this change may break an architecture rule or repeat a past incident. ' +
            'Do not merge until a Tech Lead reviews it.'
        ),
      }),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    commented = true;
  } catch (e) {
    console.error('Guard: comment failed:', e.message);
  }

  // 2) Label the ticket as blocked
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ update: { labels: [{ add: 'blocked-by-blastradius' }] } }),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    labeled = true;
  } catch (e) {
    console.error('Guard: label failed:', e.message);
  }

  // 3) Alert ticket for the Tech Lead
  for (const typeName of ['Task', 'Bug']) {
    try {
      const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          fields: {
            project: { key: projectKey },
            issuetype: { name: typeName },
            summary: `[Tech Lead review needed] ${issueKey} flagged by BlastRadius AI`,
            description: adf(
              `BlastRadius AI flagged ${issueKey} as high risk. ` +
                'It may conflict with an architecture rule or repeat a past incident. Please review before it is merged.'
            ),
          },
        }),
      });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      const data = await res.json();
      alertKey = data.key;
      break;
    } catch (e) {
      console.error(`Guard: alert ticket (${typeName}) failed:`, e.message);
    }
  }

  const parts = [];
  if (commented) parts.push('warning comment added');
  if (labeled) parts.push('ticket labelled blocked-by-blastradius');
  if (alertKey) parts.push(`alert ticket ${alertKey} created for the Tech Lead`);
  const success = parts.length > 0;
  return {
    success,
    blockedPr: issueKey,
    subtaskKey: alertKey || 'N/A',
    message: success ? `${issueKey} blocked: ${parts.join(', ')}.` : 'Could not block the ticket. Check forge logs.',
  };
}