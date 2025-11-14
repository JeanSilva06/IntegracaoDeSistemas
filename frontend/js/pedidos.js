import { api } from './api.js';

const divItens = document.getElementById('itensPedido');
let idx = 0;

let cacheClientes = [];
let cacheProdutos = [];

async function carregarLookups() {
  const [clientes, produtos] = await Promise.all([
    api('/clientes'),
    api('/produtos')
  ]);
  cacheClientes = clientes;
  cacheProdutos = produtos;

  const dlc = document.getElementById('clientesList');
  dlc.innerHTML = clientes.map(c =>
    `<option value="${c.id}" label="${c.nome} (${c.email})"></option>`
  ).join('');

  const dlp = document.getElementById('produtosList');
  dlp.innerHTML = produtos.map(p =>
    `<option value="${p.id}" label="${p.nome} — R$ ${Number(p.preco).toFixed(2)} | estoque: ${p.qtd}"></option>`
  ).join('');
}

function addItem(produtoId = '', qtd = 1) {
  const row = document.createElement('div');
  row.className = 'row g-2 align-items-end mb-2';
  row.innerHTML = `
    <div class="col-12 col-md-6">
      <label class="form-label">Produto</label>
      <input class="form-control" data-field="produtoId"
             list="produtosList" placeholder="Digite para buscar produto" value="${produtoId}">
    </div>
    <div class="col-6 col-md-3">
      <label class="form-label">Qtd</label>
      <input class="form-control" data-field="qtd" type="number" min="1" value="${qtd}">
    </div>
    <div class="col-6 col-md-3">
      <button class="btn btn-outline-danger w-100" data-action="remove">Remover</button>
    </div>
  `;
  row.querySelector('[data-action="remove"]').onclick = () => row.remove();
  divItens.appendChild(row);
}

document.getElementById('btnAddItem').onclick = () => addItem();

/* ===================== LISTAR PEDIDOS (com lupa + lixeira) ===================== */
async function listarPedidos() {
  const data = await api('/pedidos');
  const tbody = document.getElementById('tblPedidos');

  tbody.innerHTML = data.map(p => {
    const status = String(p.status || '').toUpperCase();

    const btnVer = `
      <button class="btn btn-outline-secondary btn-sm me-1" data-action="ver" data-id="${p.id}" title="Ver itens">
        <i class="bi bi-search"></i>
      </button>`;

    const btnDel = status === 'PENDENTE' ? `
      <button class="btn btn-outline-danger btn-sm" data-action="del" data-id="${p.id}" title="Excluir pedido">
        <i class="bi bi-trash"></i>
      </button>` : '';

    return `
      <tr>
        <td>${p.id}</td>
        <td>${p.cliente_nome}</td>
        <td>R$ ${Number(p.total).toFixed(2)}</td>
        <td>${p.status}</td>
        <td>${btnVer}${btnDel}</td>
      </tr>`;
  }).join('');

  // delegação de eventos
  tbody.querySelectorAll('[data-action="ver"]').forEach(btn => {
    btn.onclick = () => abrirDetalhes(Number(btn.dataset.id));
  });
  tbody.querySelectorAll('[data-action="del"]').forEach(btn => {
    btn.onclick = () => excluirPedido(Number(btn.dataset.id));
  });
}

/* ===================== VER DETALHES ===================== */
async function abrirDetalhes(id) {
  try {
    const pedido = await api(`/pedidos/${id}`);
    document.getElementById('pedidoTitulo').textContent =
      `Pedido #${pedido.id} — ${pedido.cliente_nome} (${pedido.status})`;

    const tbody = document.getElementById('tblItensPedido');
    tbody.innerHTML = (pedido.itens || []).map((it, i) => {
      const preco = Number(it.preco || 0);
      const qtd   = Number(it.qtd || 0);
      const subtotal = preco * qtd;
      return `<tr>
        <td>${i + 1}</td>
        <td>${it.produto_nome || it.produto_id}</td>
        <td class="text-end">R$ ${preco.toFixed(2)}</td>
        <td class="text-end">${qtd}</td>
        <td class="text-end">R$ ${subtotal.toFixed(2)}</td>
      </tr>`;
    }).join('');

    document.getElementById('pedidoTotal').textContent =
      `R$ ${Number(pedido.total || 0).toFixed(2)}`;

    const modal = new bootstrap.Modal(document.getElementById('modalPedido'));
    modal.show();
  } catch (err) {
    alert(err.message || 'Falha ao carregar detalhes do pedido');
  }
}

/* ===================== EXCLUIR PEDIDO (PENDENTE) ===================== */
async function excluirPedido(id) {
  if (!confirm(`Excluir o pedido #${id}? O estoque será estornado e a fatura (se aberta) será cancelada.`)) return;
  try {
    await api(`/pedidos/${id}`, { method: 'DELETE' });
    await listarPedidos();
  } catch (err) {
    alert(err.message || 'Não foi possível excluir o pedido');
  }
}

/* ===================== CRIAR PEDIDO ===================== */
document.getElementById('btnCriarPedido').onclick = async () => {
  const msg = document.getElementById('pedidoMsg'); msg.textContent = '';

  const clienteId = Number(document.getElementById('pedidoClienteId').value);
  if (!clienteId || !cacheClientes.find(c => c.id === clienteId)) {
    msg.textContent = 'Selecione um cliente válido.';
    return;
  }

  const itens = [...divItens.querySelectorAll('.row')].map(r => {
    const produtoId = Number(r.querySelector('[data-field="produtoId"]').value);
    const qtd       = Number(r.querySelector('[data-field="qtd"]').value);
    return { produtoId, qtd };
  }).filter(x => x.produtoId && x.qtd > 0);

  if (itens.length === 0) {
    msg.textContent = 'Adicione pelo menos um item.';
    return;
  }

  for (const it of itens) {
    if (!cacheProdutos.find(p => p.id === it.produtoId)) {
      msg.textContent = `Produto ${it.produtoId} inválido.`;
      return;
    }
  }

  try {
    const res = await api('/pedidos', { method: 'POST', body: { clienteId, itens } });
    msg.textContent = `Pedido ${res.pedidoId} criado! Total R$ ${res.total.toFixed(2)}.`;
    divItens.innerHTML = '';
    document.getElementById('pedidoClienteId').value = '';
    addItem();
    await listarPedidos();
  } catch (err) {
    msg.textContent = err.message;
  }
};

/* ===================== HOOK DA VIEW ===================== */
document.addEventListener('view:changed', async (e) => {
  if (e.detail === 'pedidos') {
    await carregarLookups();
    await listarPedidos();
    if (!divItens.firstChild) addItem();
  }
});
