export function requireAuth(){
  const t = localStorage.getItem('erp_token');
  if(!t) window.location.href = 'index.html';
}

export function logout(){
  localStorage.removeItem('erp_token');
  localStorage.removeItem('erp_user');
  window.location.href = 'index.html';
}
