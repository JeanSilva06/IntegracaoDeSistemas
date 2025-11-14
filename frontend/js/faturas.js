import { api } from './api.js';

async function carregarFaturas(){
  const data = await api('/faturas');
  const tbody = document.getElementById('tblFaturas');
  tbody.innerHTML = data.map(f => {
    const pagar = f.status === 'PENDENTE'
      ? `<button class="btn btn-success btn-sm" data-id="${f.id}" data-action="pagar">Pagar</button>`
      : '';
    return `<tr>
      <td>${f.id}</td><td>${f.pedido_id}</td><td>${f.cliente_nome}</td>
      <td>R$ ${Number(f.valor).toFixed(2)}</td><td>${f.status}</td>
      <td class="d-flex gap-2">${pagar}</td>
    </tr>`;
  }).join('');

  tbody.querySelectorAll('[data-action="pagar"]').forEach(btn=>{
    btn.onclick = async ()=>{
      try{
        await api(`/faturas/${btn.dataset.id}/pagar`, { method:'POST' });
        await carregarFaturas();
      }catch(err){ alert(err.message); }
    };
  });
}

document.addEventListener('view:changed', (e)=>{
  if(e.detail === 'faturas') carregarFaturas();
});
