import { api } from './api.js';

async function carregarClientes(){
  const data = await api('/clientes');
  const tbody = document.getElementById('tblClientes');
  tbody.innerHTML = data.map(c =>
    `<tr><td>${c.id}</td><td>${c.nome}</td><td>${c.email}</td></tr>`
  ).join('');
}

document.addEventListener('view:changed', (e)=>{
  if(e.detail === 'clientes') carregarClientes();
});

// criar
document.getElementById('formCliente').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const nome = document.getElementById('cliNome').value.trim();
  const email= document.getElementById('cliEmail').value.trim();
  const msg  = document.getElementById('cliMsg');
  msg.textContent = '';
  try{
    await api('/clientes', { method:'POST', body:{ nome, email }});
    document.querySelector('#modalCliente .btn-close').click();
    await carregarClientes();
    e.target.reset();
  }catch(err){ msg.textContent = err.message; }
});
