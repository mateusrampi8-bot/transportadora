const DB_KEY = 'transportadora_db';

function loadDB() {
    const data = localStorage.getItem(DB_KEY);
    if (data) return JSON.parse(data);
    return { cavalos: [], carretas: [], manutencaoVeiculos: [], manutencaoPneus: [] };
}

function saveDB(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

let currentPage = 'dashboard';

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.getAttribute('data-page');
            navigateTo(page);
        });
    });
    navigateTo('dashboard');
});

function navigateTo(page) {
    currentPage = page;
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-page') === page);
    });

    const titles = {
        'dashboard': 'Dashboard',
        'cavalos': 'Cavalos',
        'carretas': 'Carretas',
        'manutencao-veiculos': 'Manutenção de Veículos',
        'manutencao-pneus': 'Manutenção de Pneus'
    };
    document.getElementById('page-title').textContent = titles[page] || page;

    const renders = {
        'dashboard': renderDashboard,
        'cavalos': renderCavalos,
        'carretas': renderCarretas,
        'manutencao-veiculos': renderManutencaoVeiculos,
        'manutencao-pneus': renderManutencaoPneus
    };

    if (renders[page]) renders[page]();
}

function renderDashboard() {
    const db = loadDB();
    const cavalosAtivos = db.cavalos.filter(c => c.status === 'ativo').length;
    const carretasAtivas = db.carretas.filter(c => c.status === 'ativo').length;
    const manutPendentes = db.manutencaoVeiculos.filter(m => m.status === 'pendente').length;
    const pneusPendentes = db.manutencaoPneus.filter(m => m.status === 'pendente').length;

    document.getElementById('page-content').innerHTML = `
        <div class="stats-grid">
            <div class="stat-card success">
                <div class="stat-value">${cavalosAtivos}</div>
                <div class="stat-label">Cavalos Ativos</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${carretasAtivas}</div>
                <div class="stat-label">Carretas Ativas</div>
            </div>
            <div class="stat-card warning">
                <div class="stat-value">${manutPendentes}</div>
                <div class="stat-label">Manutenções Pendentes</div>
            </div>
            <div class="stat-card danger">
                <div class="stat-value">${pneusPendentes}</div>
                <div class="stat-label">Pneus Pendentes</div>
            </div>
        </div>

        <div class="section">
            <div class="section-header">
                <h2>Últimas Manutenções de Veículos</h2>
            </div>
            ${db.manutencaoVeiculos.length === 0
                ? '<div class="empty-state"><p>Nenhuma manutenção registrada</p><span>Cadastre manutenções na seção correspondente</span></div>'
                : `<table><thead><tr><th>Veículo</th><th>Tipo</th><th>Data</th><th>Status</th></tr></thead><tbody>
                    ${db.manutencaoVeiculos.slice(-5).reverse().map(m => `<tr>
                        <td>${m.veiculoPlaca}</td>
                        <td>${m.tipoManutencao}</td>
                        <td>${formatDate(m.data)}</td>
                        <td><span class="badge badge-${m.status === 'concluida' ? 'done' : m.status === 'em-andamento' ? 'in-progress' : 'pending'}">${statusLabel(m.status)}</span></td>
                    </tr>`).join('')}
                </tbody></table>`
            }
        </div>

        <div class="section">
            <div class="section-header">
                <h2>Últimas Manutenções de Pneus</h2>
            </div>
            ${db.manutencaoPneus.length === 0
                ? '<div class="empty-state"><p>Nenhuma manutenção de pneu registrada</p><span>Cadastre manutenções na seção correspondente</span></div>'
                : `<table><thead><tr><th>Veículo</th><th>Posição</th><th>Serviço</th><th>Data</th><th>Status</th></tr></thead><tbody>
                    ${db.manutencaoPneus.slice(-5).reverse().map(m => `<tr>
                        <td>${m.veiculoPlaca}</td>
                        <td>${m.posicaoPneu}</td>
                        <td>${m.tipoServico}</td>
                        <td>${formatDate(m.data)}</td>
                        <td><span class="badge badge-${m.status === 'concluida' ? 'done' : m.status === 'em-andamento' ? 'in-progress' : 'pending'}">${statusLabel(m.status)}</span></td>
                    </tr>`).join('')}
                </tbody></table>`
            }
        </div>
    `;
}

function renderCavalos() {
    const db = loadDB();
    const content = document.getElementById('page-content');

    content.innerHTML = `
        <div class="section">
            <div class="section-header">
                <h2>Cavalos Cadastrados</h2>
                <button class="btn btn-primary" onclick="openCavaloModal()">+ Novo Cavalo</button>
            </div>
            <div class="filters">
                <input type="text" id="filter-cavalo" placeholder="Buscar por placa ou modelo..." oninput="filterCavalos()">
                <select id="filter-cavalo-status" onchange="filterCavalos()">
                    <option value="">Todos os status</option>
                    <option value="ativo">Ativo</option>
                    <option value="inativo">Inativo</option>
                    <option value="manutencao">Em Manutenção</option>
                </select>
            </div>
            <div id="cavalos-table">
                ${renderCavalosTable(db.cavalos)}
            </div>
        </div>
    `;
}

function renderCavalosTable(cavalos) {
    if (cavalos.length === 0) {
        return '<div class="empty-state"><p>Nenhum cavalo cadastrado</p><span>Clique em "Novo Cavalo" para começar</span></div>';
    }
    return `<table><thead><tr><th>Placa</th><th>Modelo</th><th>Marca</th><th>Ano</th><th>Cor</th><th>Km Atual</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        ${cavalos.map(c => `<tr>
            <td><strong>${c.placa}</strong></td>
            <td>${c.modelo}</td>
            <td>${c.marca}</td>
            <td>${c.ano}</td>
            <td>${c.cor}</td>
            <td>${Number(c.kmAtual).toLocaleString('pt-BR')} km</td>
            <td><span class="badge badge-${c.status === 'ativo' ? 'active' : c.status === 'manutencao' ? 'maintenance' : 'inactive'}">${statusLabel(c.status)}</span></td>
            <td class="actions-cell">
                <button class="btn btn-warning btn-sm" onclick="openCavaloModal('${c.id}')">Editar</button>
                <button class="btn btn-danger btn-sm" onclick="deleteCavalo('${c.id}')">Excluir</button>
            </td>
        </tr>`).join('')}
    </tbody></table>`;
}

function filterCavalos() {
    const db = loadDB();
    const search = document.getElementById('filter-cavalo').value.toLowerCase();
    const statusFilter = document.getElementById('filter-cavalo-status').value;

    let filtered = db.cavalos;
    if (search) {
        filtered = filtered.filter(c => c.placa.toLowerCase().includes(search) || c.modelo.toLowerCase().includes(search));
    }
    if (statusFilter) {
        filtered = filtered.filter(c => c.status === statusFilter);
    }
    document.getElementById('cavalos-table').innerHTML = renderCavalosTable(filtered);
}

function openCavaloModal(id) {
    const db = loadDB();
    const cavalo = id ? db.cavalos.find(c => c.id === id) : null;
    const isEdit = !!cavalo;

    document.getElementById('modal-title').textContent = isEdit ? 'Editar Cavalo' : 'Novo Cavalo';
    document.getElementById('modal-body').innerHTML = `
        <form id="form-cavalo" onsubmit="saveCavalo(event, '${id || ''}')">
            <div class="form-group">
                <label>Placa *</label>
                <input type="text" id="cavalo-placa" required value="${cavalo ? cavalo.placa : ''}" placeholder="ABC1D23" maxlength="7">
            </div>
            <div class="form-group">
                <label>Modelo *</label>
                <input type="text" id="cavalo-modelo" required value="${cavalo ? cavalo.modelo : ''}" placeholder="FH 540">
            </div>
            <div class="form-group">
                <label>Marca *</label>
                <input type="text" id="cavalo-marca" required value="${cavalo ? cavalo.marca : ''}" placeholder="Volvo">
            </div>
            <div class="form-group">
                <label>Ano *</label>
                <input type="number" id="cavalo-ano" required value="${cavalo ? cavalo.ano : ''}" placeholder="2023" min="1990" max="2030">
            </div>
            <div class="form-group">
                <label>Cor</label>
                <input type="text" id="cavalo-cor" value="${cavalo ? cavalo.cor : ''}" placeholder="Branco">
            </div>
            <div class="form-group">
                <label>Km Atual</label>
                <input type="number" id="cavalo-km" value="${cavalo ? cavalo.kmAtual : ''}" placeholder="0" min="0">
            </div>
            <div class="form-group">
                <label>Status</label>
                <select id="cavalo-status">
                    <option value="ativo" ${cavalo && cavalo.status === 'ativo' ? 'selected' : ''}>Ativo</option>
                    <option value="inativo" ${cavalo && cavalo.status === 'inativo' ? 'selected' : ''}>Inativo</option>
                    <option value="manutencao" ${cavalo && cavalo.status === 'manutencao' ? 'selected' : ''}>Em Manutenção</option>
                </select>
            </div>
            <div class="form-group">
                <label>Observações</label>
                <textarea id="cavalo-obs">${cavalo ? cavalo.observacoes || '' : ''}</textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
                <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar' : 'Cadastrar'}</button>
            </div>
        </form>
    `;
    openModal();
}

function saveCavalo(e, id) {
    e.preventDefault();
    const db = loadDB();
    const data = {
        placa: document.getElementById('cavalo-placa').value.toUpperCase(),
        modelo: document.getElementById('cavalo-modelo').value,
        marca: document.getElementById('cavalo-marca').value,
        ano: document.getElementById('cavalo-ano').value,
        cor: document.getElementById('cavalo-cor').value,
        kmAtual: document.getElementById('cavalo-km').value || '0',
        status: document.getElementById('cavalo-status').value,
        observacoes: document.getElementById('cavalo-obs').value
    };

    if (id) {
        const idx = db.cavalos.findIndex(c => c.id === id);
        if (idx !== -1) db.cavalos[idx] = { ...db.cavalos[idx], ...data };
    } else {
        data.id = generateId();
        data.dataCadastro = new Date().toISOString();
        db.cavalos.push(data);
    }

    saveDB(db);
    closeModal();
    renderCavalos();
}

function deleteCavalo(id) {
    if (!confirm('Deseja realmente excluir este cavalo?')) return;
    const db = loadDB();
    db.cavalos = db.cavalos.filter(c => c.id !== id);
    saveDB(db);
    renderCavalos();
}

function renderCarretas() {
    const db = loadDB();
    const content = document.getElementById('page-content');

    content.innerHTML = `
        <div class="section">
            <div class="section-header">
                <h2>Carretas Cadastradas</h2>
                <button class="btn btn-primary" onclick="openCarretaModal()">+ Nova Carreta</button>
            </div>
            <div class="filters">
                <input type="text" id="filter-carreta" placeholder="Buscar por placa ou tipo..." oninput="filterCarretas()">
                <select id="filter-carreta-status" onchange="filterCarretas()">
                    <option value="">Todos os status</option>
                    <option value="ativo">Ativa</option>
                    <option value="inativo">Inativa</option>
                    <option value="manutencao">Em Manutenção</option>
                </select>
            </div>
            <div id="carretas-table">
                ${renderCarretasTable(db.carretas)}
            </div>
        </div>
    `;
}

function renderCarretasTable(carretas) {
    if (carretas.length === 0) {
        return '<div class="empty-state"><p>Nenhuma carreta cadastrada</p><span>Clique em "Nova Carreta" para começar</span></div>';
    }
    return `<table><thead><tr><th>Placa</th><th>Tipo</th><th>Marca</th><th>Ano</th><th>Eixos</th><th>Capacidade (t)</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        ${carretas.map(c => `<tr>
            <td><strong>${c.placa}</strong></td>
            <td>${c.tipo}</td>
            <td>${c.marca}</td>
            <td>${c.ano}</td>
            <td>${c.eixos}</td>
            <td>${c.capacidade}</td>
            <td><span class="badge badge-${c.status === 'ativo' ? 'active' : c.status === 'manutencao' ? 'maintenance' : 'inactive'}">${statusLabel(c.status)}</span></td>
            <td class="actions-cell">
                <button class="btn btn-warning btn-sm" onclick="openCarretaModal('${c.id}')">Editar</button>
                <button class="btn btn-danger btn-sm" onclick="deleteCarreta('${c.id}')">Excluir</button>
            </td>
        </tr>`).join('')}
    </tbody></table>`;
}

function filterCarretas() {
    const db = loadDB();
    const search = document.getElementById('filter-carreta').value.toLowerCase();
    const statusFilter = document.getElementById('filter-carreta-status').value;

    let filtered = db.carretas;
    if (search) {
        filtered = filtered.filter(c => c.placa.toLowerCase().includes(search) || c.tipo.toLowerCase().includes(search));
    }
    if (statusFilter) {
        filtered = filtered.filter(c => c.status === statusFilter);
    }
    document.getElementById('carretas-table').innerHTML = renderCarretasTable(filtered);
}

function openCarretaModal(id) {
    const db = loadDB();
    const carreta = id ? db.carretas.find(c => c.id === id) : null;
    const isEdit = !!carreta;

    document.getElementById('modal-title').textContent = isEdit ? 'Editar Carreta' : 'Nova Carreta';
    document.getElementById('modal-body').innerHTML = `
        <form id="form-carreta" onsubmit="saveCarreta(event, '${id || ''}')">
            <div class="form-group">
                <label>Placa *</label>
                <input type="text" id="carreta-placa" required value="${carreta ? carreta.placa : ''}" placeholder="ABC1D23" maxlength="7">
            </div>
            <div class="form-group">
                <label>Tipo *</label>
                <select id="carreta-tipo" required>
                    <option value="Plataforma" ${carreta && carreta.tipo === 'Plataforma' ? 'selected' : ''}>Plataforma</option>
                    <option value="Baú" ${carreta && carreta.tipo === 'Baú' ? 'selected' : ''}>Baú</option>
                    <option value="Sider" ${carreta && carreta.tipo === 'Sider' ? 'selected' : ''}>Sider</option>
                    <option value="Tanque" ${carreta && carreta.tipo === 'Tanque' ? 'selected' : ''}>Tanque</option>
                    <option value="Cegonha" ${carreta && carreta.tipo === 'Cegonha' ? 'selected' : ''}>Cegonha</option>
                    <option value="Graneleiro" ${carreta && carreta.tipo === 'Graneleiro' ? 'selected' : ''}>Graneleiro</option>
                    <option value="Refrigerado" ${carreta && carreta.tipo === 'Refrigerado' ? 'selected' : ''}>Refrigerado</option>
                </select>
            </div>
            <div class="form-group">
                <label>Marca *</label>
                <input type="text" id="carreta-marca" required value="${carreta ? carreta.marca : ''}" placeholder="Randon">
            </div>
            <div class="form-group">
                <label>Ano *</label>
                <input type="number" id="carreta-ano" required value="${carreta ? carreta.ano : ''}" placeholder="2023" min="1990" max="2030">
            </div>
            <div class="form-group">
                <label>Número de Eixos</label>
                <input type="number" id="carreta-eixos" value="${carreta ? carreta.eixos : ''}" placeholder="3" min="1" max="10">
            </div>
            <div class="form-group">
                <label>Capacidade (toneladas)</label>
                <input type="number" id="carreta-capacidade" value="${carreta ? carreta.capacidade : ''}" placeholder="30" step="0.1" min="0">
            </div>
            <div class="form-group">
                <label>Status</label>
                <select id="carreta-status">
                    <option value="ativo" ${carreta && carreta.status === 'ativo' ? 'selected' : ''}>Ativa</option>
                    <option value="inativo" ${carreta && carreta.status === 'inativo' ? 'selected' : ''}>Inativa</option>
                    <option value="manutencao" ${carreta && carreta.status === 'manutencao' ? 'selected' : ''}>Em Manutenção</option>
                </select>
            </div>
            <div class="form-group">
                <label>Observações</label>
                <textarea id="carreta-obs">${carreta ? carreta.observacoes || '' : ''}</textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
                <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar' : 'Cadastrar'}</button>
            </div>
        </form>
    `;
    openModal();
}

function saveCarreta(e, id) {
    e.preventDefault();
    const db = loadDB();
    const data = {
        placa: document.getElementById('carreta-placa').value.toUpperCase(),
        tipo: document.getElementById('carreta-tipo').value,
        marca: document.getElementById('carreta-marca').value,
        ano: document.getElementById('carreta-ano').value,
        eixos: document.getElementById('carreta-eixos').value || '3',
        capacidade: document.getElementById('carreta-capacidade').value || '0',
        status: document.getElementById('carreta-status').value,
        observacoes: document.getElementById('carreta-obs').value
    };

    if (id) {
        const idx = db.carretas.findIndex(c => c.id === id);
        if (idx !== -1) db.carretas[idx] = { ...db.carretas[idx], ...data };
    } else {
        data.id = generateId();
        data.dataCadastro = new Date().toISOString();
        db.carretas.push(data);
    }

    saveDB(db);
    closeModal();
    renderCarretas();
}

function deleteCarreta(id) {
    if (!confirm('Deseja realmente excluir esta carreta?')) return;
    const db = loadDB();
    db.carretas = db.carretas.filter(c => c.id !== id);
    saveDB(db);
    renderCarretas();
}

function renderManutencaoVeiculos() {
    const db = loadDB();
    const content = document.getElementById('page-content');
    const veiculos = [...db.cavalos, ...db.carretas];

    content.innerHTML = `
        <div class="section">
            <div class="section-header">
                <h2>Manutenções de Veículos</h2>
                <button class="btn btn-primary" onclick="openManutVeiculoModal()">+ Nova Manutenção</button>
            </div>
            <div class="filters">
                <input type="text" id="filter-manut-veiculo" placeholder="Buscar por placa ou tipo..." oninput="filterManutVeiculos()">
                <select id="filter-manut-veiculo-status" onchange="filterManutVeiculos()">
                    <option value="">Todos os status</option>
                    <option value="pendente">Pendente</option>
                    <option value="em-andamento">Em Andamento</option>
                    <option value="concluida">Concluída</option>
                </select>
            </div>
            <div id="manut-veiculos-table">
                ${renderManutVeiculosTable(db.manutencaoVeiculos)}
            </div>
        </div>
    `;
}

function renderManutVeiculosTable(manutencoes) {
    if (manutencoes.length === 0) {
        return '<div class="empty-state"><p>Nenhuma manutenção cadastrada</p><span>Clique em "Nova Manutenção" para começar</span></div>';
    }
    return `<table><thead><tr><th>Veículo</th><th>Tipo Manutenção</th><th>Descrição</th><th>Oficina</th><th>Data</th><th>Valor (R$)</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        ${manutencoes.map(m => `<tr>
            <td><strong>${m.veiculoPlaca}</strong></td>
            <td>${m.tipoManutencao}</td>
            <td>${m.descricao.length > 40 ? m.descricao.substring(0, 40) + '...' : m.descricao}</td>
            <td>${m.oficina || '-'}</td>
            <td>${formatDate(m.data)}</td>
            <td>${Number(m.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
            <td><span class="badge badge-${m.status === 'concluida' ? 'done' : m.status === 'em-andamento' ? 'in-progress' : 'pending'}">${statusLabel(m.status)}</span></td>
            <td class="actions-cell">
                <button class="btn btn-warning btn-sm" onclick="openManutVeiculoModal('${m.id}')">Editar</button>
                <button class="btn btn-danger btn-sm" onclick="deleteManutVeiculo('${m.id}')">Excluir</button>
            </td>
        </tr>`).join('')}
    </tbody></table>`;
}

function filterManutVeiculos() {
    const db = loadDB();
    const search = document.getElementById('filter-manut-veiculo').value.toLowerCase();
    const statusFilter = document.getElementById('filter-manut-veiculo-status').value;

    let filtered = db.manutencaoVeiculos;
    if (search) {
        filtered = filtered.filter(m => m.veiculoPlaca.toLowerCase().includes(search) || m.tipoManutencao.toLowerCase().includes(search));
    }
    if (statusFilter) {
        filtered = filtered.filter(m => m.status === statusFilter);
    }
    document.getElementById('manut-veiculos-table').innerHTML = renderManutVeiculosTable(filtered);
}

function getVeiculosOptions() {
    const db = loadDB();
    const veiculos = [...db.cavalos.map(c => ({ placa: c.placa, tipo: 'Cavalo' })), ...db.carretas.map(c => ({ placa: c.placa, tipo: 'Carreta' }))];
    return veiculos;
}

function openManutVeiculoModal(id) {
    const db = loadDB();
    const manut = id ? db.manutencaoVeiculos.find(m => m.id === id) : null;
    const isEdit = !!manut;
    const veiculos = getVeiculosOptions();

    document.getElementById('modal-title').textContent = isEdit ? 'Editar Manutenção' : 'Nova Manutenção de Veículo';
    document.getElementById('modal-body').innerHTML = `
        <form id="form-manut-veiculo" onsubmit="saveManutVeiculo(event, '${id || ''}')">
            <div class="form-group">
                <label>Veículo (Placa) *</label>
                <select id="manut-veiculo-placa" required>
                    <option value="">Selecione um veículo</option>
                    ${veiculos.map(v => `<option value="${v.placa}" ${manut && manut.veiculoPlaca === v.placa ? 'selected' : ''}>${v.placa} - ${v.tipo}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Tipo de Manutenção *</label>
                <select id="manut-veiculo-tipo" required>
                    <option value="Preventiva" ${manut && manut.tipoManutencao === 'Preventiva' ? 'selected' : ''}>Preventiva</option>
                    <option value="Corretiva" ${manut && manut.tipoManutencao === 'Corretiva' ? 'selected' : ''}>Corretiva</option>
                    <option value="Preditiva" ${manut && manut.tipoManutencao === 'Preditiva' ? 'selected' : ''}>Preditiva</option>
                </select>
            </div>
            <div class="form-group">
                <label>Descrição *</label>
                <textarea id="manut-veiculo-descricao" required placeholder="Descreva a manutenção realizada">${manut ? manut.descricao : ''}</textarea>
            </div>
            <div class="form-group">
                <label>Oficina</label>
                <input type="text" id="manut-veiculo-oficina" value="${manut ? manut.oficina || '' : ''}" placeholder="Nome da oficina">
            </div>
            <div class="form-group">
                <label>Data *</label>
                <input type="date" id="manut-veiculo-data" required value="${manut ? manut.data : new Date().toISOString().split('T')[0]}">
            </div>
            <div class="form-group">
                <label>Valor (R$)</label>
                <input type="number" id="manut-veiculo-valor" value="${manut ? manut.valor : ''}" placeholder="0.00" step="0.01" min="0">
            </div>
            <div class="form-group">
                <label>Status</label>
                <select id="manut-veiculo-status">
                    <option value="pendente" ${manut && manut.status === 'pendente' ? 'selected' : ''}>Pendente</option>
                    <option value="em-andamento" ${manut && manut.status === 'em-andamento' ? 'selected' : ''}>Em Andamento</option>
                    <option value="concluida" ${manut && manut.status === 'concluida' ? 'selected' : ''}>Concluída</option>
                </select>
            </div>
            <div class="form-group">
                <label>Observações</label>
                <textarea id="manut-veiculo-obs">${manut ? manut.observacoes || '' : ''}</textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
                <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar' : 'Cadastrar'}</button>
            </div>
        </form>
    `;
    openModal();
}

function saveManutVeiculo(e, id) {
    e.preventDefault();
    const db = loadDB();
    const data = {
        veiculoPlaca: document.getElementById('manut-veiculo-placa').value,
        tipoManutencao: document.getElementById('manut-veiculo-tipo').value,
        descricao: document.getElementById('manut-veiculo-descricao').value,
        oficina: document.getElementById('manut-veiculo-oficina').value,
        data: document.getElementById('manut-veiculo-data').value,
        valor: document.getElementById('manut-veiculo-valor').value || '0',
        status: document.getElementById('manut-veiculo-status').value,
        observacoes: document.getElementById('manut-veiculo-obs').value
    };

    if (id) {
        const idx = db.manutencaoVeiculos.findIndex(m => m.id === id);
        if (idx !== -1) db.manutencaoVeiculos[idx] = { ...db.manutencaoVeiculos[idx], ...data };
    } else {
        data.id = generateId();
        data.dataCadastro = new Date().toISOString();
        db.manutencaoVeiculos.push(data);
    }

    saveDB(db);
    closeModal();
    renderManutencaoVeiculos();
}

function deleteManutVeiculo(id) {
    if (!confirm('Deseja realmente excluir esta manutenção?')) return;
    const db = loadDB();
    db.manutencaoVeiculos = db.manutencaoVeiculos.filter(m => m.id !== id);
    saveDB(db);
    renderManutencaoVeiculos();
}

function renderManutencaoPneus() {
    const db = loadDB();
    const content = document.getElementById('page-content');

    content.innerHTML = `
        <div class="section">
            <div class="section-header">
                <h2>Manutenções de Pneus</h2>
                <button class="btn btn-primary" onclick="openManutPneuModal()">+ Nova Manutenção de Pneu</button>
            </div>
            <div class="filters">
                <input type="text" id="filter-manut-pneu" placeholder="Buscar por placa ou serviço..." oninput="filterManutPneus()">
                <select id="filter-manut-pneu-status" onchange="filterManutPneus()">
                    <option value="">Todos os status</option>
                    <option value="pendente">Pendente</option>
                    <option value="em-andamento">Em Andamento</option>
                    <option value="concluida">Concluída</option>
                </select>
            </div>
            <div id="manut-pneus-table">
                ${renderManutPneusTable(db.manutencaoPneus)}
            </div>
        </div>
    `;
}

function renderManutPneusTable(manutencoes) {
    if (manutencoes.length === 0) {
        return '<div class="empty-state"><p>Nenhuma manutenção de pneu cadastrada</p><span>Clique em "Nova Manutenção de Pneu" para começar</span></div>';
    }
    return `<table><thead><tr><th>Veículo</th><th>Posição Pneu</th><th>Marca Pneu</th><th>Medida</th><th>Serviço</th><th>Data</th><th>Valor (R$)</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        ${manutencoes.map(m => `<tr>
            <td><strong>${m.veiculoPlaca}</strong></td>
            <td>${m.posicaoPneu}</td>
            <td>${m.marcaPneu || '-'}</td>
            <td>${m.medidaPneu || '-'}</td>
            <td>${m.tipoServico}</td>
            <td>${formatDate(m.data)}</td>
            <td>${Number(m.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
            <td><span class="badge badge-${m.status === 'concluida' ? 'done' : m.status === 'em-andamento' ? 'in-progress' : 'pending'}">${statusLabel(m.status)}</span></td>
            <td class="actions-cell">
                <button class="btn btn-warning btn-sm" onclick="openManutPneuModal('${m.id}')">Editar</button>
                <button class="btn btn-danger btn-sm" onclick="deleteManutPneu('${m.id}')">Excluir</button>
            </td>
        </tr>`).join('')}
    </tbody></table>`;
}

function filterManutPneus() {
    const db = loadDB();
    const search = document.getElementById('filter-manut-pneu').value.toLowerCase();
    const statusFilter = document.getElementById('filter-manut-pneu-status').value;

    let filtered = db.manutencaoPneus;
    if (search) {
        filtered = filtered.filter(m => m.veiculoPlaca.toLowerCase().includes(search) || m.tipoServico.toLowerCase().includes(search));
    }
    if (statusFilter) {
        filtered = filtered.filter(m => m.status === statusFilter);
    }
    document.getElementById('manut-pneus-table').innerHTML = renderManutPneusTable(filtered);
}

function openManutPneuModal(id) {
    const db = loadDB();
    const manut = id ? db.manutencaoPneus.find(m => m.id === id) : null;
    const isEdit = !!manut;
    const veiculos = getVeiculosOptions();

    document.getElementById('modal-title').textContent = isEdit ? 'Editar Manutenção de Pneu' : 'Nova Manutenção de Pneu';
    document.getElementById('modal-body').innerHTML = `
        <form id="form-manut-pneu" onsubmit="saveManutPneu(event, '${id || ''}')">
            <div class="form-group">
                <label>Veículo (Placa) *</label>
                <select id="manut-pneu-placa" required>
                    <option value="">Selecione um veículo</option>
                    ${veiculos.map(v => `<option value="${v.placa}" ${manut && manut.veiculoPlaca === v.placa ? 'selected' : ''}>${v.placa} - ${v.tipo}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Posição do Pneu *</label>
                <select id="manut-pneu-posicao" required>
                    <option value="">Selecione</option>
                    <option value="Dianteiro Direito" ${manut && manut.posicaoPneu === 'Dianteiro Direito' ? 'selected' : ''}>Dianteiro Direito</option>
                    <option value="Dianteiro Esquerdo" ${manut && manut.posicaoPneu === 'Dianteiro Esquerdo' ? 'selected' : ''}>Dianteiro Esquerdo</option>
                    <option value="Traseiro Externo Direito" ${manut && manut.posicaoPneu === 'Traseiro Externo Direito' ? 'selected' : ''}>Traseiro Externo Direito</option>
                    <option value="Traseiro Interno Direito" ${manut && manut.posicaoPneu === 'Traseiro Interno Direito' ? 'selected' : ''}>Traseiro Interno Direito</option>
                    <option value="Traseiro Externo Esquerdo" ${manut && manut.posicaoPneu === 'Traseiro Externo Esquerdo' ? 'selected' : ''}>Traseiro Externo Esquerdo</option>
                    <option value="Traseiro Interno Esquerdo" ${manut && manut.posicaoPneu === 'Traseiro Interno Esquerdo' ? 'selected' : ''}>Traseiro Interno Esquerdo</option>
                    <option value="Estepe" ${manut && manut.posicaoPneu === 'Estepe' ? 'selected' : ''}>Estepe</option>
                </select>
            </div>
            <div class="form-group">
                <label>Marca do Pneu</label>
                <input type="text" id="manut-pneu-marca" value="${manut ? manut.marcaPneu || '' : ''}" placeholder="Michelin, Goodyear...">
            </div>
            <div class="form-group">
                <label>Medida do Pneu</label>
                <input type="text" id="manut-pneu-medida" value="${manut ? manut.medidaPneu || '' : ''}" placeholder="295/80R22.5">
            </div>
            <div class="form-group">
                <label>Tipo de Serviço *</label>
                <select id="manut-pneu-servico" required>
                    <option value="Troca" ${manut && manut.tipoServico === 'Troca' ? 'selected' : ''}>Troca</option>
                    <option value="Recapagem" ${manut && manut.tipoServico === 'Recapagem' ? 'selected' : ''}>Recapagem</option>
                    <option value="Conserto" ${manut && manut.tipoServico === 'Conserto' ? 'selected' : ''}>Conserto</option>
                    <option value="Calibragem" ${manut && manut.tipoServico === 'Calibragem' ? 'selected' : ''}>Calibragem</option>
                    <option value="Alinhamento" ${manut && manut.tipoServico === 'Alinhamento' ? 'selected' : ''}>Alinhamento</option>
                    <option value="Balanceamento" ${manut && manut.tipoServico === 'Balanceamento' ? 'selected' : ''}>Balanceamento</option>
                </select>
            </div>
            <div class="form-group">
                <label>Data *</label>
                <input type="date" id="manut-pneu-data" required value="${manut ? manut.data : new Date().toISOString().split('T')[0]}">
            </div>
            <div class="form-group">
                <label>Km do Veículo</label>
                <input type="number" id="manut-pneu-km" value="${manut ? manut.kmVeiculo || '' : ''}" placeholder="0" min="0">
            </div>
            <div class="form-group">
                <label>Sulco (mm)</label>
                <input type="number" id="manut-pneu-sulco" value="${manut ? manut.sulco || '' : ''}" placeholder="0.0" step="0.1" min="0">
            </div>
            <div class="form-group">
                <label>Valor (R$)</label>
                <input type="number" id="manut-pneu-valor" value="${manut ? manut.valor : ''}" placeholder="0.00" step="0.01" min="0">
            </div>
            <div class="form-group">
                <label>Status</label>
                <select id="manut-pneu-status">
                    <option value="pendente" ${manut && manut.status === 'pendente' ? 'selected' : ''}>Pendente</option>
                    <option value="em-andamento" ${manut && manut.status === 'em-andamento' ? 'selected' : ''}>Em Andamento</option>
                    <option value="concluida" ${manut && manut.status === 'concluida' ? 'selected' : ''}>Concluída</option>
                </select>
            </div>
            <div class="form-group">
                <label>Observações</label>
                <textarea id="manut-pneu-obs">${manut ? manut.observacoes || '' : ''}</textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
                <button type="submit" class="btn btn-primary">${isEdit ? 'Salvar' : 'Cadastrar'}</button>
            </div>
        </form>
    `;
    openModal();
}

function saveManutPneu(e, id) {
    e.preventDefault();
    const db = loadDB();
    const data = {
        veiculoPlaca: document.getElementById('manut-pneu-placa').value,
        posicaoPneu: document.getElementById('manut-pneu-posicao').value,
        marcaPneu: document.getElementById('manut-pneu-marca').value,
        medidaPneu: document.getElementById('manut-pneu-medida').value,
        tipoServico: document.getElementById('manut-pneu-servico').value,
        data: document.getElementById('manut-pneu-data').value,
        kmVeiculo: document.getElementById('manut-pneu-km').value || '0',
        sulco: document.getElementById('manut-pneu-sulco').value || '',
        valor: document.getElementById('manut-pneu-valor').value || '0',
        status: document.getElementById('manut-pneu-status').value,
        observacoes: document.getElementById('manut-pneu-obs').value
    };

    if (id) {
        const idx = db.manutencaoPneus.findIndex(m => m.id === id);
        if (idx !== -1) db.manutencaoPneus[idx] = { ...db.manutencaoPneus[idx], ...data };
    } else {
        data.id = generateId();
        data.dataCadastro = new Date().toISOString();
        db.manutencaoPneus.push(data);
    }

    saveDB(db);
    closeModal();
    renderManutencaoPneus();
}

function deleteManutPneu(id) {
    if (!confirm('Deseja realmente excluir esta manutenção de pneu?')) return;
    const db = loadDB();
    db.manutencaoPneus = db.manutencaoPneus.filter(m => m.id !== id);
    saveDB(db);
    renderManutencaoPneus();
}

function openModal() {
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
}

document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
});

function formatDate(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
}

function statusLabel(status) {
    const labels = {
        'ativo': 'Ativo',
        'inativo': 'Inativo',
        'manutencao': 'Em Manutenção',
        'pendente': 'Pendente',
        'em-andamento': 'Em Andamento',
        'concluida': 'Concluída'
    };
    return labels[status] || status;
}
