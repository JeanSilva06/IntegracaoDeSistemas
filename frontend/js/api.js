export const API = 'http://localhost:3000';

function getToken(){
  return localStorage.getItem('erp_token') || '';
}

export async function api(path, { method='GET', body, headers } = {}){
  const r = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': getToken() ? `Bearer ${getToken()}` : '',
      ...(headers||{})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!r.ok) {
    let msg = 'Erro na API';
    try { const j = await r.json(); msg = j.error || msg; } catch {}
    throw new Error(msg);
  }
  return r.status === 204 ? null : r.json();
}
