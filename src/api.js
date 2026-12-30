import { fetchAuthSession } from 'aws-amplify/auth';
import outputs from '../amplify_outputs.json';

export async function api(action, data = {}) {
  const { tokens } = await fetchAuthSession();
  const res = await fetch(`${outputs.custom.apiUrl}/files`, {
    method: 'POST',
    headers: { authorization: `Bearer ${tokens.idToken}`, 'content-type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || `Request failed (${res.status})`);
  return res.json();
}

export async function download(name, versionId) {
  const { url } = await api('download', { name, versionId });
  window.location.assign(url);
}