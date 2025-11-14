import { api } from './api.js';

async function carregarProdutos(){
  const data = await api('/produtos');
  const tbody = document.getElementById('tblProdutos');
  tbody.innerHTML = data.map(p =>
    `<tr><td>${p.id}</td><td>${p.nome}</td><td>R$ ${Number(p.preco).toFixed(2)}</td><td>${p.qtd}</td><td>${p.qtd_min}</td></tr>`
  ).join('');
}

document.addEventListener('view:changed', (e)=>{
  if(e.detail === 'produtos') carregarProdutos();
});

// --------- FIX: trava de reenvio ----------
let salvando = false;

document.getElementById('formProduto').addEventListener('submit', async (e)=>{
  e.preventDefault();
  if (salvando) return;          // evita 2 chamadas
  salvando = true;

  const btn = e.submitter;       // botão que enviou o form
  if (btn) btn.disabled = true;

  const nome  = document.getElementById('prdNome').value.trim();
  const desc  = document.getElementById('prdDesc').value.trim();
  const preco = Number(document.getElementById('prdPreco').value);
  const qtd   = Number(document.getElementById('prdQtd').value);
  const qtdMin= Number(document.getElementById('prdMin').value || 0);
  const msg   = document.getElementById('prdMsg'); msg.textContent='';

  try{
    await api('/produtos', { method:'POST', body:{ nome, descricao: desc, preco, qtd, qtd_min: qtdMin }});
    document.querySelector('#modalProduto .btn-close').click();
    await carregarProdutos();
    e.target.reset();
  }catch(err){
    msg.textContent = err.message;
  }finally{
    salvando = false;
    if (btn) btn.disabled = false;
  }
});
