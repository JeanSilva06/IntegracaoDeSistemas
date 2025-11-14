import { requireAuth, logout } from './auth.js';
requireAuth();

const user = JSON.parse(localStorage.getItem('erp_user') || '{}');
document.getElementById('userInfo').textContent = `${user?.nome || ''} (${user?.perfil || ''})`;
document.getElementById('btnSair').addEventListener('click', logout);

// troca de views
const links = document.querySelectorAll('[data-view]');
const sections = {
  clientes: document.getElementById('view-clientes'),
  produtos: document.getElementById('view-produtos'),
  pedidos:  document.getElementById('view-pedidos'),
  faturas:  document.getElementById('view-faturas'),
};
links.forEach(l=>{
  l.addEventListener('click', ()=>{
    links.forEach(x=>x.classList.remove('active'));
    l.classList.add('active');
    Object.values(sections).forEach(s=>s.classList.add('d-none'));
    sections[l.dataset.view].classList.remove('d-none');
    document.dispatchEvent(new CustomEvent('view:changed', { detail: l.dataset.view }));
  });
});

// dispara carregamento da primeira view
document.dispatchEvent(new CustomEvent('view:changed', { detail: 'clientes' }));
