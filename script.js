// === INICIALIZAÇÃO DO BANCO DE DADOS LOCAL (Simulação) ===
function initDatabase() {
    if (!localStorage.getItem('bmprime_db')) {
        const initialData = {
            clientes:[
                { id: 1, nome: "Carlos Andrade", cpf: "123.456.789-00", cep: "01001-000" }
            ],
            equipe:[
                { id: 1, nome: "Roberto Almeida", cpf: "987.654.321-11", creci: "123456", dob: "1985-05-20" }
            ],
            vendas:[
                { id: 1, projeto: "Residencial Prime", local: "Zona Sul", tipo: "Apartamento", metragem: "85m²", valor: 1320000, entrada: 396000, corretorId: 1, clienteId: 1, status: "Fechado" }
            ]
        };
        localStorage.setItem('bmprime_db', JSON.stringify(initialData));
    }
}

function getDB() { return JSON.parse(localStorage.getItem('bmprime_db')); }
function saveDB(data) { localStorage.setItem('bmprime_db', JSON.stringify(data)); }

initDatabase(); // Executa ao abrir o site

// === NAVEGAÇÃO DE TELAS (SPA) ===
const menuLinks = document.querySelectorAll('.menu a');
const views = document.querySelectorAll('.view-section');
const headerTitle = document.getElementById('header-title');
const headerSubtitle = document.getElementById('header-subtitle');
const headerIcon = document.getElementById('header-icon');

const titles = {
    'view-dashboard': { t: 'Dashboard Executivo', s: 'Visão geral de performance', i: 'ph-squares-four' },
    'view-vendas': { t: 'Central de Vendas', s: 'Gerenciamento de contratos e propostas', i: 'ph-receipt' },
    'view-clientes': { t: 'Gestão de Clientes', s: 'Carteira de compradores', i: 'ph-users' },
    'view-equipe': { t: 'Equipe de Corretores', s: 'Desempenho e cadastros', i: 'ph-users-three' }
};

menuLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('data-target');
        if(!targetId) return;

        // Atualiza botões do menu
        menuLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');

        // Altera a tela exibida
        views.forEach(v => v.classList.remove('active'));
        document.getElementById(targetId).classList.add('active');

        // Atualiza o Cabeçalho
        headerTitle.innerText = titles[targetId].t;
        headerSubtitle.innerText = titles[targetId].s;
        headerIcon.className = `ph ${titles[targetId].i}`;

        // Recarrega os dados da tela específica
        if(targetId === 'view-clientes') renderClientes();
        if(targetId === 'view-equipe') renderEquipe();
        if(targetId === 'view-vendas') renderVendas();
    });
});

// === RENDERIZAÇÃO DE DADOS NAS TABELAS ===
function renderClientes() {
    const db = getDB();
    const tbody = document.querySelector('#table-clientes tbody');
    tbody.innerHTML = '';
    db.clientes.forEach(cli => {
        tbody.innerHTML += `<tr><td><i class="ph ph-user gold" style="color:#D4AF37; margin-right:8px;"></i>${cli.nome}</td><td>${cli.cpf}</td><td>${cli.cep}</td></tr>`;
    });
}

function renderEquipe() {
    const db = getDB();
    const tbody = document.querySelector('#table-equipe tbody');
    tbody.innerHTML = '';
    db.equipe.forEach(eq => {
        tbody.innerHTML += `<tr><td><i class="ph ph-identification-card gold" style="color:#D4AF37; margin-right:8px;"></i>${eq.nome}</td><td>${eq.cpf}</td><td>${eq.creci || 'N/A'}</td><td>${eq.dob.split('-').reverse().join('/')}</td></tr>`;
    });
}

function renderVendas() {
    const db = getDB();
    const tbody = document.querySelector('#table-vendas tbody');
    tbody.innerHTML = '';
    
    db.vendas.forEach(ven => {
        const corretor = db.equipe.find(e => e.id == ven.corretorId)?.nome || "Desconhecido";
        const statusClass = ven.status === 'Fechado' ? 'status-fechado' : 'status-proposta';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${ven.projeto}</strong></td>
            <td>${ven.tipo}</td>
            <td>${ven.metragem}</td>
            <td>R$ ${parseFloat(ven.valor).toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
            <td>${corretor}</td>
            <td><span class="status-badge ${statusClass}">${ven.status}</span></td>
        `;
        // Ao clicar na linha, abre os detalhes da venda
        row.onclick = () => abrirDetalhesVenda(ven.id);
        tbody.appendChild(row);
    });
}

// === CONTROLE DE MODAIS (POP-UPS) ===
function openModal(id) { 
    document.getElementById(id).classList.add('active'); 
    // Se for o modal de vendas, carrega automaticamente clientes e corretores nos Selects
    if(id === 'modal-add-venda') preencherSelectsVenda();
}
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

// === FUNÇÕES DE CADASTRO ===

// 1. Salvar Cliente
document.getElementById('form-cliente').addEventListener('submit', (e) => {
    e.preventDefault();
    const db = getDB();
    const novoCliente = {
        id: Date.now(),
        nome: document.getElementById('cli-nome').value,
        cpf: document.getElementById('cli-cpf').value,
        cep: document.getElementById('cli-cep').value
    };
    db.clientes.push(novoCliente);
    saveDB(db);
    closeModal('modal-add-cliente');
    document.getElementById('form-cliente').reset();
    renderClientes();
});

// 2. Salvar Corretor
document.getElementById('form-equipe').addEventListener('submit', (e) => {
    e.preventDefault();
    const db = getDB();
    const novoCorretor = {
        id: Date.now(),
        nome: document.getElementById('eq-nome').value,
        cpf: document.getElementById('eq-cpf').value,
        creci: document.getElementById('eq-creci').value,
        dob: document.getElementById('eq-nascimento').value
    };
    db.equipe.push(novoCorretor);
    saveDB(db);
    closeModal('modal-add-equipe');
    document.getElementById('form-equipe').reset();
    renderEquipe();
});

// 3. Sistema de Vendas (Linkando Corretor e Cliente)
let vendaTemporaria = {}; // Guarda os dados do form 1 antes de confirmar o status

function preencherSelectsVenda() {
    const db = getDB();
    const selCli = document.getElementById('ven-cliente');
    const selCor = document.getElementById('ven-corretor');
    
    selCli.innerHTML = '<option value="">Selecione um Cliente</option>';
    db.clientes.forEach(c => selCli.innerHTML += `<option value="${c.id}">${c.nome}</option>`);
    
    selCor.innerHTML = '<option value="">Selecione um Corretor</option>';
    db.equipe.forEach(e => selCor.innerHTML += `<option value="${e.id}">${e.nome}</option>`);
}

document.getElementById('form-venda').addEventListener('submit', (e) => {
    e.preventDefault();
    // Armazena no objeto temporário
    vendaTemporaria = {
        id: Date.now(),
        projeto: document.getElementById('ven-projeto').value,
        local: document.getElementById('ven-local').value,
        tipo: document.getElementById('ven-tipo').value,
        metragem: document.getElementById('ven-metragem').value,
        valor: parseFloat(document.getElementById('ven-valor').value),
        entrada: parseFloat(document.getElementById('ven-entrada').value),
        clienteId: document.getElementById('ven-cliente').value,
        corretorId: document.getElementById('ven-corretor').value
    };
    // Fecha tela 1 e abre a pergunta de Status (Tela 2)
    closeModal('modal-add-venda');
    openModal('modal-status-venda');
});

function finalizarVenda() {
    vendaTemporaria.status = document.getElementById('ven-status-final').value;
    const db = getDB();
    db.vendas.push(vendaTemporaria);
    saveDB(db);
    
    closeModal('modal-status-venda');
    document.getElementById('form-venda').reset();
    renderVendas();
}

// 4. Exibir Detalhes da Venda com Cálculo de Financiamento
function abrirDetalhesVenda(vendaId) {
    const db = getDB();
    const venda = db.vendas.find(v => v.id === vendaId);
    const cliente = db.clientes.find(c => c.id == venda.clienteId);
    const corretor = db.equipe.find(e => e.id == venda.corretorId);

    // Matemáticas de financiamento
    const valorFinanciado = venda.valor - venda.entrada;
    const porcentagemAprovacao = ((valorFinanciado / venda.valor) * 100).toFixed(1);

    const container = document.getElementById('detalhes-conteudo');
    container.innerHTML = `
        <div class="detalhe-item"><span>Projeto</span><strong><i class="ph ph-buildings"></i> ${venda.projeto} (${venda.tipo} - ${venda.metragem})</strong></div>
        <div class="detalhe-item"><span>Localização</span><strong><i class="ph ph-map-pin"></i> ${venda.local}</strong></div>
        <div class="detalhe-item"><span>Cliente Comprador</span><strong><i class="ph ph-user"></i> ${cliente.nome} (CPF: ${cliente.cpf})</strong></div>
        <div class="detalhe-item"><span>Corretor Responsável</span><strong><i class="ph ph-identification-card"></i> ${corretor.nome}</strong></div>
        <div class="detalhe-item"><span>Valor Total</span><strong><i class="ph ph-currency-dollar"></i> R$ ${venda.valor.toLocaleString('pt-BR', {minimumFractionDigits:2})}</strong></div>
        <div class="detalhe-item"><span>Entrada Paga</span><strong><i class="ph ph-wallet"></i> R$ ${venda.entrada.toLocaleString('pt-BR', {minimumFractionDigits:2})}</strong></div>
        <div class="detalhe-item"><span>Status Atual</span><strong><i class="ph ph-info"></i> ${venda.status}</strong></div>
        
        <div class="detalhe-item" style="background-color: var(--bg-hover); border-color: var(--accent-gold);">
            <span>Análise de Financiamento</span>
            <strong>
                <i class="ph ph-chart-pie-slice"></i> ${porcentagemAprovacao}% a Financiar
                <div class="tooltip-container">
                    <i class="ph ph-question"></i>
                    <span class="tooltip-text">
                        <b>Cálculo Financeiro:</b><br>
                        Valor do Imóvel: R$ ${venda.valor.toLocaleString('pt-BR')}<br>
                        (-) Entrada: R$ ${venda.entrada.toLocaleString('pt-BR')}<br>
                        <b>(=) Saldo a Financiar: R$ ${valorFinanciado.toLocaleString('pt-BR')}</b><br>
                        <i>O cliente precisa de ${porcentagemAprovacao}% de aprovação bancária.</i>
                    </span>
                </div>
            </strong>
        </div>
    `;
    openModal('modal-detalhe-venda');
}

// Inicializa gráficos do Dashboard (Mantido da Rodada 1)
const ctxBar = document.getElementById('barChart').getContext('2d');
new Chart(ctxBar, {
    type: 'bar',
    data: { labels:['Nov/24', 'Dez/24', 'Jan/25', 'Fev/25', 'Mar/25', 'Abr/25'], datasets:[{ label: 'VGV (R$)', data:[1.8, 2.1, 2.4, 2.7, 2.8, 3.3], backgroundColor: '#D4AF37', borderRadius: 4 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { grid: { color: '#2D3342'} }, x: { grid: { display: false } } } }
});

const ctxDonut = document.getElementById('donutChart').getContext('2d');
new Chart(ctxDonut, {
    type: 'doughnut',
    data: { labels:['Vendidos', 'Em Negociação', 'Proposta'], datasets: [{ data:[80, 14, 6], backgroundColor:['#D4AF37', '#4A4A4A', '#8B949E'], borderWidth: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '75%', plugins: { legend: { position: 'right', labels: { color: '#FFF' } } } }
});