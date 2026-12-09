import { invoke } from '@forge/bridge';
import { mockBlastRadiusData } from './mockData';

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

export async function fetchBlastRadius(issueKey = 'PAY-204') {
  try {
    return await withTimeout(invoke('getBlastRadius', { issueKey }), 8000);
  } catch (e) {
    console.warn('Forge backend not reachable, using mock data:', e);
    return mockBlastRadiusData;
  }
}

export async function triggerGuardAgent(issueKey = 'PAY-204') {
  try {
    return await withTimeout(invoke('triggerBlastRadiusGuard', { issueKey }), 8000);
  } catch (e) {
    console.warn('Forge backend not reachable, using mock result:', e);
    return {
      success: true,
      blockedPr: 'PR #189',
      subtaskKey: 'CORE-413',
      message: 'PR #189 Blocked · Sub-task CORE-413 assigned to Tech Lead',
    };
  }
}