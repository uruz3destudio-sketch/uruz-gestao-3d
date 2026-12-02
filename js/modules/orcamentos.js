import { getSupabase } from '../config/supabaseConfig.js';

let insumosCache = [];
let orcamentosList = [];
let currentPhotoBase64 = null;
let editingOrcamentoId = null;

export async function renderOrcamentosModule(container) {
    currentPhotoBase64 = null;
    editingOrcamentoId = null;

    container.innerHTML = `
        <div class="module-container">
            <!-- Cabeçalho -->
            <div class="module-header" style="margin-bottom: 1.25rem; padding-bottom: 1rem;">
                <div class="header-left">
                    <button class="btn-back" id="btn-close-orcamentos" title="Voltar ao Menu">
                        <i class="ph-bold ph-arrow-left"></i>
                    </button>
                    <div class="module-title-group">
                        <h1>Calculadora & Orçamentos</h1>
                        <p>Filamentos, pesos e tempos configurados diretamente dentro de cada variação</p>
                    </div>
                </div>
            </div>

            <!-- Área Principal Compacta -->
            <div class="calc-layout">
                
                <!-- Coluna Esquerda: Parâmetros Compactos -->
                <div class="calc-panel">
                    <!-- Barra de aviso de edição -->
                    <div class="edit-mode-banner hidden" id="edit-orc-banner">
                        <span><i class="ph-bold ph-pencil-simple"></i> Editando: <strong id="edit-orc-name"></strong></span>
                        <button type="button" class="btn-secondary" id="btn-cancel-edit-orc" style="padding: 3px 10px; font-size: 0.75rem;">Cancelar</button>
                    </div>

                    <div class="panel-section-title">
                        <div class="title-left"><i class="ph-duotone ph-cube"></i> Projeto & Referência</div>
                    </div>

                    <div class="project-photo-row">
                        <div class="calc-field">
                            <label>Nome da Peça / Projeto *</label>
                            <input type="text" id="orc-projeto" placeholder="Ex: Sheriff Woody">
                        </div>
                        <div class="calc-field">
                            <label>Foto da Peça (Opcional)</label>
                            <label class="photo-upload-compact" for="orc-foto-input" title="Clique para anexar foto">
                                <div class="photo-preview-mini" id="foto-preview-box">
                                    <i class="ph-duotone ph-camera-plus"></i>
                                </div>
                                <span id="foto-status-title">Anexar foto...</span>
                                <input type="file" id="orc-foto-input" accept="image/*" hidden>
                            </label>
                        </div>
                    </div>

                    <!-- Seção Unificada: Variações + Filamentos Internos -->
                    <div class="panel-section-title">
                        <div class="title-left"><i class="ph-duotone ph-arrows-out-simple"></i> Variações, Filamentos & Tempo</div>
                    </div>

                    <div class="variacoes-container" id="variacoes-list"></div>

                    <button type="button" class="btn-add-filament" id="btn-add-variacao">
                        <i class="ph-bold ph-plus-circle"></i> Adicionar Nova Variação (ex: 22cm, 30cm)
                    </button>

                    <div class="panel-section-title">
                        <div class="title-left"><i class="ph-duotone ph-sliders"></i> Lote, Custos & Margem</div>
                    </div>
                    <div class="calc-grid-3">
                        <div class="calc-field">
                            <label>Quantidade</label>
                            <input type="number" id="orc-qtd" value="1" min="1">
                        </div>
                        <div class="calc-field">
                            <label>Perda / Purga (%)</label>
                            <input type="number" id="orc-perda" value="10" min="0" max="200">
                        </div>
                        <div class="calc-field">
                            <label>Hora Máq. (R$/h)</label>
                            <input type="number" id="orc-hora-maq" value="2.50" min="0" step="0.10">
                        </div>
                    </div>

                    <div class="calc-grid-3" style="margin-bottom: 0;">
                        <div class="calc-field">
                            <label>Extras (R$)</label>
                            <input type="number" id="orc-extras" value="0.00" min="0" step="0.50">
                        </div>
                        <div class="calc-field">
                            <label>Taxas (%)</label>
                            <input type="number" id="orc-taxa" value="0" min="0" max="100" step="0.5">
                        </div>
                        <div class="calc-field">
                            <label>Lucro (%)</label>
                            <input type="number" id="orc-lucro" value="150" min="0" step="5">
                        </div>
                    </div>
                </div>

                <!-- Coluna Direita: Resultado em Tempo Real -->
                <div class="result-panel">
                    <div class="panel-section-title">
                        <div class="title-left"><i class="ph-duotone ph-receipt"></i> Resumo de Valores</div>
                    </div>

                    <div class="breakdown-list">
                        <div class="breakdown-item">
                            <span>Material (<span id="res-peso-total">0g</span> + perda):</span>
                            <strong id="res-custo-mat">R$ 0,00</strong>
                        </div>
                        <div class="breakdown-item">
                            <span>Máquina & Energia:</span>
                            <strong id="res-custo-maq">R$ 0,00</strong>
                        </div>
                        <div class="breakdown-item">
                            <span>Acabamento / Extras:</span>
                            <strong id="res-custo-ext">R$ 0,00</strong>
                        </div>
                        <div class="breakdown-divider"></div>
                        <div class="breakdown-item">
                            <span>Custo de Produção:</span>
                            <strong id="res-custo-total" style="color: var(--text-primary);">R$ 0,00</strong>
                        </div>
                        <div class="breakdown-item">
                            <span>Taxas:</span>
                            <strong id="res-taxas">R$ 0,00</strong>
                        </div>
                    </div>

                    <!-- Exibição Destaque (1 Variação) -->
                    <div class="price-highlight-box" id="single-price-box">
                        <span id="lbl-single-var-name">Preço Sugerido</span>
                        <div class="final-price" id="res-preco-final">R$ 0,00</div>
                        <div class="unit-price" id="res-preco-unitario">R$ 0,00 por unidade</div>
                    </div>

                    <!-- Exibição Lista (2 ou mais Variações) -->
                    <div class="variations-result-list hidden" id="variations-price-box"></div>

                    <div class="profit-badge">
                        <span id="lbl-lucro-resumo">Lucro Líquido:</span>
                        <strong id="res-lucro-liquido">R$ 0,00</strong>
                    </div>

                    <div class="result-actions">
                        <button type="button" class="btn-primary" id="btn-salvar-orcamento">
                            <i class="ph-bold ph-floppy-disk"></i>
                            <span id="lbl-btn-salvar">Salvar & Gerar Imagem</span>
                        </button>
                        <button type="button" class="btn-whatsapp" id="btn-copiar-zap">
                            <i class="ph-bold ph-whatsapp-logo"></i>
                            Copiar Texto WhatsApp
                        </button>
                    </div>
                </div>

            </div>

            <!-- Histórico de Orçamentos -->
            <div class="history-section">
                <div class="panel-section-title">
                    <div class="title-left"><i class="ph-duotone ph-clock-counter-clockwise"></i> Orçamentos Salvos</div>
                </div>
                <div class="orcamentos-list" id="orcamentos-list"></div>
            </div>
        </div>

        <!-- Modal de Visualização e Download da Imagem Quadrada (1:1) -->
        <div class="modal-overlay hidden" id="modal-quote-image">
            <div class="modal-box quote-image-modal">
                <div class="modal-header" style="margin-bottom: 0.85rem;">
                    <h2>Cartão de Orçamento</h2>
                    <button class="btn-icon" id="btn-close-quote-img"><i class="ph-bold ph-x"></i></button>
                </div>

                <!-- Área Quadrada 1:1 que será convertida em PNG -->
                <div class="quote-capture-card" id="quote-capture-area"></div>

                <div class="modal-actions" style="margin-top: 1rem;">
                    <button type="button" class="btn-secondary" id="btn-fechar-preview">Fechar</button>
                    <button type="button" class="btn-primary" id="btn-download-png">
                        <i class="ph-bold ph-download-simple"></i>
                        Baixar Imagem PNG
                    </button>
                </div>
            </div>
        </div>
    `;

    await loadInsumosCache();
    addVariationCard('15 cm', 4.5, [{ insumo_id: null, peso_g: 85 }]);
    bindOrcamentosEvents(container);
    calculatePrice();
    await loadOrcamentosHistory();
}

async function loadInsumosCache() {
    const supabase = getSupabase();
    if (supabase) {
        const { data } = await supabase.from('insumos').select('*').order('material');
        if (data) insumosCache = data;
    } else {
        const saved = localStorage.getItem('uruz_insumos');
        insumosCache = saved ? JSON.parse(saved) : [];
    }
}

function buildInsumoOptionsHTML() {
    if (insumosCache.length === 0) {
        return `<option value="manual" data-custo="120" data-nome="Filamento Padrão">Padrão Manual (R$ 120,00 / kg)</option>`;
    }
    return insumosCache.map(item => `
        <option value="${item.id}" data-custo="${item.custo_base}" data-nome="${item.material} ${item.cor}">
            ${item.material} • ${item.cor} (${item.marca}) — R$ ${Number(item.custo_base).toFixed(2)}/kg
        </option>
    `).join('') + `<option value="manual" data-custo="120" data-nome="Outro Filamento">Outro Material (R$ 120,00 / kg)</option>`;
}

// Adiciona uma linha de filamento (Cor + Peso g) dentro de uma variação específica
function addFilamentToVariation(filListEl, selectedInsumoId = null, pesoG = 30) {
    const row = document.createElement('div');
    row.className = 'var-filamento-row';

    row.innerHTML = `
        <select class="fil-select">
            ${buildInsumoOptionsHTML()}
        </select>
        <input type="number" class="fil-peso" value="${pesoG}" min="0.1" step="0.1" placeholder="Peso (g)" title="Peso em gramas">
        <button type="button" class="btn-icon delete btn-remove-fil" title="Remover cor">
            <i class="ph ph-trash"></i>
        </button>
    `;

    if (selectedInsumoId) {
        row.querySelector('.fil-select').value = selectedInsumoId;
    }

    row.querySelector('.fil-select').addEventListener('change', calculatePrice);
    row.querySelector('.fil-peso').addEventListener('input', calculatePrice);
    row.querySelector('.btn-remove-fil').addEventListener('click', () => {
        if (filListEl.children.length > 1) {
            row.remove();
            calculatePrice();
        } else {
            alert('Cada variação precisa ter pelo menos 1 filamento.');
        }
    });

    filListEl.appendChild(row);
    calculatePrice();
}

// Adiciona um bloco de variação completo (Nome + Horas + Lista de Filamentos)
function addVariationCard(nome = '', horas = 4.0, filamentos = [{ insumo_id: null, peso_g: 80 }]) {
    const list = document.getElementById('variacoes-list');
    const card = document.createElement('div');
    card.className = 'variacao-card';

    card.innerHTML = `
        <div class="var-card-top">
            <input type="text" class="var-nome" value="${nome}" placeholder="Tamanho / Variação (ex: 15 cm)">
            <input type="number" class="var-horas" value="${horas}" min="0.1" step="0.1" placeholder="Horas (h)" title="Tempo de impressão em horas">
            <button type="button" class="btn-icon delete btn-remove-var" title="Remover variação">
                <i class="ph ph-trash"></i>
            </button>
        </div>
        <div class="var-filamentos-list"></div>
        <button type="button" class="btn-add-fil-inside">
            <i class="ph-bold ph-plus"></i> Cor / Filamento nesta variação
        </button>
    `;

    const filListEl = card.querySelector('.var-filamentos-list');

    filamentos.forEach(f => {
        addFilamentToVariation(filListEl, f.insumo_id || null, f.peso_g || 50);
    });

    card.querySelector('.var-nome').addEventListener('input', calculatePrice);
    card.querySelector('.var-horas').addEventListener('input', calculatePrice);

    card.querySelector('.btn-add-fil-inside').addEventListener('click', () => {
        addFilamentToVariation(filListEl, null, 25);
    });

    card.querySelector('.btn-remove-var').addEventListener('click', () => {
        if (list.children.length > 1) {
            card.remove();
            calculatePrice();
        } else {
            alert('Mantenha pelo menos 1 variação no orçamento.');
        }
    });

    list.appendChild(card);
    calculatePrice();
}

function calculatePrice() {
    const params = {
        qtd: Math.max(1, Number(document.getElementById('orc-qtd').value) || 1),
        perdaPct: Number(document.getElementById('orc-perda').value) || 0,
        horaMaq: Number(document.getElementById('orc-hora-maq').value) || 0,
        extras: Number(document.getElementById('orc-extras').value) || 0,
        taxaPct: Number(document.getElementById('orc-taxa').value) || 0,
        lucroPct: Number(document.getElementById('orc-lucro').value) || 0
    };

    const varCards = document.querySelectorAll('.variacao-card');
    const variacoesCalculadas = [];

    varCards.forEach((card, idx) => {
        const nome = card.querySelector('.var-nome').value.trim() || `Opção ${idx + 1}`;
        const horas = Number(card.querySelector('.var-horas').value) || 0;

        let pesoVarG = 0;
        let custoMatBaseVar = 0;
        const filamentosDaVar = [];

        card.querySelectorAll('.var-filamento-row').forEach(fRow => {
            const sel = fRow.querySelector('.fil-select');
            const peso = Number(fRow.querySelector('.fil-peso').value) || 0;
            const opt = sel.options[sel.selectedIndex];
            const custoKg = opt ? Number(opt.getAttribute('data-custo')) : 120;
            const matNome = opt ? opt.getAttribute('data-nome') : 'Filamento';

            pesoVarG += peso;
            custoMatBaseVar += (peso / 1000) * custoKg;

            filamentosDaVar.push({
                insumo_id: sel.value !== 'manual' ? sel.value : null,
                nome: matNome,
                peso_g: peso,
                custo_kg: custoKg
            });
        });

        // Cálculos da variação
        const custoMaterialComPerda = custoMatBaseVar * (1 + params.perdaPct / 100);
        const custoMaquina = horas * params.horaMaq;
        const custoProducaoTotal = (custoMaterialComPerda + custoMaquina + params.extras) * params.qtd;
        const valorComLucro = custoProducaoTotal * (1 + params.lucroPct / 100);

        const divisorTaxa = Math.max(0.1, 1 - (params.taxaPct / 100));
        const precoFinal = valorComLucro / divisorTaxa;
        const valorTaxas = precoFinal - valorComLucro;
        const lucroLiquido = valorComLucro - custoProducaoTotal;
        const precoUnitario = precoFinal / params.qtd;

        variacoesCalculadas.push({
            nome,
            peso_g: Number(pesoVarG.toFixed(1)),
            tempo_horas: horas,
            filamentos: filamentosDaVar,
            custo_mat_perda: custoMaterialComPerda * params.qtd,
            custo_maq_total: custoMaquina * params.qtd,
            custo_ext_total: params.extras * params.qtd,
            custo_producao: Number(custoProducaoTotal.toFixed(2)),
            valor_taxas: valorTaxas,
            preco_final: Number(precoFinal.toFixed(2)),
            preco_unitario: Number(precoUnitario.toFixed(2)),
            lucro_liquido: Number(lucroLiquido.toFixed(2))
        });
    });

    const singleBox = document.getElementById('single-price-box');
    const varBox = document.getElementById('variations-price-box');

    const primeira = variacoesCalculadas[0] || {
        nome: 'Padrão',
        peso_g: 0,
        tempo_horas: 0,
        filamentos: [],
        custo_mat_perda: 0,
        custo_maq_total: 0,
        custo_ext_total: 0,
        custo_producao: 0,
        valor_taxas: 0,
        preco_final: 0,
        preco_unitario: 0,
        lucro_liquido: 0
    };

    if (variacoesCalculadas.length > 1) {
        singleBox.classList.add('hidden');
        varBox.classList.remove('hidden');

        varBox.innerHTML = variacoesCalculadas.map(v => `
            <div class="var-res-item">
                <span>${v.nome} <small style="color:var(--text-secondary);">(${v.peso_g}g • ${v.tempo_horas}h)</small></span>
                <strong>${formatBRL(v.preco_final)}</strong>
            </div>
        `).join('');

        const minLucro = Math.min(...variacoesCalculadas.map(v => v.lucro_liquido));
        const maxLucro = Math.max(...variacoesCalculadas.map(v => v.lucro_liquido));
        document.getElementById('lbl-lucro-resumo').textContent = 'Lucro Líquido (Variações):';
        document.getElementById('res-lucro-liquido').textContent = minLucro === maxLucro
            ? formatBRL(minLucro)
            : `${formatBRL(minLucro)} a ${formatBRL(maxLucro)}`;
    } else {
        singleBox.classList.remove('hidden');
        varBox.classList.add('hidden');

        document.getElementById('lbl-single-var-name').textContent = `Preço Sugerido (${primeira.nome})`;
        document.getElementById('res-preco-final').textContent = formatBRL(primeira.preco_final);
        document.getElementById('res-preco-unitario').textContent = `${formatBRL(primeira.preco_unitario)} por unidade (${params.qtd}x)`;
        document.getElementById('lbl-lucro-resumo').textContent = 'Lucro Líquido:';
        document.getElementById('res-lucro-liquido').textContent = formatBRL(primeira.lucro_liquido);
    }

    document.getElementById('res-peso-total').textContent = `${primeira.peso_g}g`;
    document.getElementById('res-custo-mat').textContent = formatBRL(primeira.custo_mat_perda);
    document.getElementById('res-custo-maq').textContent = formatBRL(primeira.custo_maq_total);
    document.getElementById('res-custo-ext').textContent = formatBRL(primeira.custo_ext_total);
    document.getElementById('res-custo-total').textContent = formatBRL(primeira.custo_producao);
    document.getElementById('res-taxas').textContent = formatBRL(primeira.valor_taxas);

    // Lista única de nomes de materiais usados em todas as variações
    const nomesUnicos = [...new Set(variacoesCalculadas.flatMap(v => v.filamentos.map(f => f.nome)))];
    const resumoMateriais = nomesUnicos.join(' + ');

    return {
        items: primeira.filamentos,
        variacoes: variacoesCalculadas,
        resumoMateriais,
        pesoTotalG: primeira.peso_g,
        custoProducaoTotal: primeira.custo_producao,
        precoFinal: primeira.preco_final,
        precoUnitario: primeira.preco_unitario,
        qtd: params.qtd,
        horas: primeira.tempo_horas,
        lucroPct: params.lucroPct
    };
}

function resetCalculatorForm() {
    editingOrcamentoId = null;
    currentPhotoBase64 = null;

    document.getElementById('edit-orc-banner').classList.add('hidden');
    document.getElementById('lbl-btn-salvar').textContent = 'Salvar & Gerar Imagem';
    document.getElementById('orc-projeto').value = '';
    document.getElementById('orc-qtd').value = '1';
    document.getElementById('orc-perda').value = '10';
    document.getElementById('orc-hora-maq').value = '2.50';
    document.getElementById('orc-extras').value = '0.00';
    document.getElementById('orc-taxa').value = '0';
    document.getElementById('orc-lucro').value = '150';

    document.getElementById('foto-preview-box').innerHTML = `<i class="ph-duotone ph-camera-plus"></i>`;
    document.getElementById('foto-status-title').textContent = 'Anexar foto...';

    const varList = document.getElementById('variacoes-list');
    varList.innerHTML = '';
    addVariationCard('15 cm', 4.5, [{ insumo_id: null, peso_g: 85 }]);
}

function bindOrcamentosEvents(container) {
    document.getElementById('btn-close-orcamentos').addEventListener('click', () => {
        container.classList.add('hidden');
        container.innerHTML = '';
    });

    document.getElementById('btn-add-variacao').addEventListener('click', () => {
        const count = document.getElementById('variacoes-list').children.length + 1;
        addVariationCard(`Tamanho ${count}`, 5.0 * count, [{ insumo_id: null, peso_g: 100 * count }]);
    });

    document.getElementById('btn-cancel-edit-orc').addEventListener('click', resetCalculatorForm);

    // Upload e compressão da foto da peça
    document.getElementById('orc-foto-input').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const maxDim = 720;
                let w = img.width;
                let h = img.height;

                if (w > maxDim || h > maxDim) {
                    if (w > h) {
                        h = Math.round((h * maxDim) / w);
                        w = maxDim;
                    } else {
                        w = Math.round((w * maxDim) / h);
                        h = maxDim;
                    }
                }

                canvas.width = w;
                canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);

                currentPhotoBase64 = canvas.toDataURL('image/jpeg', 0.85);

                document.getElementById('foto-preview-box').innerHTML = `<img src="${currentPhotoBase64}" alt="Preview">`;
                document.getElementById('foto-status-title').textContent = file.name;
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });

    // Inputs globais de lote e custos
    const globalInputs = container.querySelectorAll('.calc-panel > .calc-grid-3 input');
    globalInputs.forEach(el => {
        el.addEventListener('input', calculatePrice);
        el.addEventListener('change', calculatePrice);
    });

    // Salvar ou Atualizar Orçamento
    document.getElementById('btn-salvar-orcamento').addEventListener('click', async () => {
        const projeto = document.getElementById('orc-projeto').value.trim();

        if (!projeto) {
            alert('Preencha o Nome da Peça / Projeto antes de salvar.');
            return;
        }

        const calc = calculatePrice();
        const payload = {
            cliente: '-',
            projeto,
            insumo_id: calc.items[0]?.insumo_id || null,
            material_nome: calc.resumoMateriais,
            filamentos_json: calc.items,
            variacoes_json: calc.variacoes,
            foto_url: currentPhotoBase64,
            peso_g: calc.pesoTotalG,
            tempo_horas: calc.horas,
            quantidade: calc.qtd,
            custo_producao: Number(calc.custoProducaoTotal.toFixed(2)),
            margem_lucro: calc.lucroPct,
            preco_final: Number(calc.precoFinal.toFixed(2))
        };

        const supabase = getSupabase();

        if (editingOrcamentoId) {
            if (supabase) {
                const { error } = await supabase
                    .from('orcamentos')
                    .update(payload)
                    .eq('id', editingOrcamentoId);
                if (error) {
                    console.error(error);
                    alert('Erro ao atualizar orçamento no Supabase.');
                    return;
                }
            } else {
                orcamentosList = orcamentosList.map(o =>
                    o.id === editingOrcamentoId ? { ...o, ...payload } : o
                );
                localStorage.setItem('uruz_orcamentos', JSON.stringify(orcamentosList));
            }
        } else {
            payload.status = 'Pendente';
            if (supabase) {
                const { error } = await supabase.from('orcamentos').insert([payload]);
                if (error) {
                    console.error(error);
                    alert('Erro ao salvar no Supabase.');
                    return;
                }
            } else {
                orcamentosList.unshift({ id: Date.now().toString(), created_at: new Date().toISOString(), ...payload });
                localStorage.setItem('uruz_orcamentos', JSON.stringify(orcamentosList));
            }
        }

        openQuoteImageModal(payload);
        resetCalculatorForm();
        await loadOrcamentosHistory();
    });

    // Copiar proposta em texto para WhatsApp
    document.getElementById('btn-copiar-zap').addEventListener('click', () => {
        const projeto = document.getElementById('orc-projeto').value.trim() || 'Peça Personalizada 3D';
        const calc = calculatePrice();

        let textoValores = '';
        if (calc.variacoes.length > 1) {
            textoValores = `• *Opções de Tamanho:*\n` +
                calc.variacoes.map(v => {
                    const mats = v.filamentos.map(f => f.nome).join(' + ');
                    return `   ◦ *${v.nome}* (${mats}): *${formatBRL(v.preco_final)}*`;
                }).join('\n');
        } else {
            const v0 = calc.variacoes[0];
            textoValores = (v0?.nome ? `• *Tamanho / Opção:* ${v0.nome}\n` : '') +
                `• *Quantidade:* ${calc.qtd} un.\n` +
                `• *Valor Unitário:* ${formatBRL(calc.precoUnitario)}\n` +
                `• *Valor Total:* *${formatBRL(calc.precoFinal)}*`;
        }

        const texto = `*ORÇAMENTO - URUZ 3D PRINTING LAB*\n\n` +
            `Segue o orçamento para o seu projeto:\n\n` +
            `• *Projeto:* ${projeto}\n` +
            `• *Materiais:* ${calc.resumoMateriais}\n` +
            `${textoValores}\n\n` +
            `_Qualquer dúvida ou ajuste de tamanho/cor, estou à disposição!_`;

        navigator.clipboard.writeText(texto).then(() => {
            const btn = document.getElementById('btn-copiar-zap');
            const original = btn.innerHTML;
            btn.innerHTML = `<i class="ph-bold ph-check"></i> Proposta Copiada!`;
            setTimeout(() => btn.innerHTML = original, 2000);
        });
    });

    document.getElementById('btn-close-quote-img').addEventListener('click', closeQuoteImageModal);
    document.getElementById('btn-fechar-preview').addEventListener('click', closeQuoteImageModal);
    document.getElementById('btn-download-png').addEventListener('click', downloadQuoteAsPNG);
}

function openQuoteImageModal(orc) {
    const modal = document.getElementById('modal-quote-image');
    const captureArea = document.getElementById('quote-capture-area');
    const unitario = Number(orc.preco_final) / Math.max(1, Number(orc.quantidade));
    const dataHoje = new Date().toLocaleDateString('pt-BR');

    const materiaisTexto = (orc.filamentos_json && orc.filamentos_json.length > 0)
        ? orc.filamentos_json.map(f => f.nome).join(' • ')
        : (orc.material_nome || 'Filamento 3D');

    const variacoes = orc.variacoes_json || [];
    const multiplasVariacoes = variacoes.length > 1;
    const unicaVariacao = variacoes.length === 1 ? variacoes[0] : null;

    const footerHTML = multiplasVariacoes
        ? `
            <div class="qcard-footer" style="flex-direction: column; align-items: stretch; gap: 6px;">
                <span style="font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.5px; color: #9a9aa6;">Opções de Tamanho & Valores:</span>
                <div class="qcard-variations-grid">
                    ${variacoes.map(v => `
                        <div class="qcard-var-pill">
                            <span>${v.nome}</span>
                            <strong>${formatBRL(v.preco_final)}</strong>
                        </div>
                    `).join('')}
                </div>
            </div>
        `
        : `
            <div class="qcard-footer">
                <div class="qcard-unit">
                    ${unicaVariacao ? `Tamanho: <strong style="color:#f3c478;">${unicaVariacao.nome}</strong> • ` : ''}Unitário: ${formatBRL(unitario)}
                </div>
                <div class="qcard-total-box">
                    <span>Investimento Total</span>
                    <strong>${formatBRL(orc.preco_final)}</strong>
                </div>
            </div>
        `;

    captureArea.innerHTML = `
        <div class="qcard-header">
            <div class="qcard-brand">
                <img src="assets/img/logo-uruz.png" alt="URUZ" onerror="this.style.display='none'">
                <div class="qcard-brand-text">
                    <h4>URUZ 3D</h4>
                    <span>Printing Lab</span>
                </div>
            </div>
            <div class="qcard-badge">Orçamento • ${dataHoje}</div>
        </div>

        <div class="qcard-body">
            ${orc.foto_url ? `
                <div class="qcard-photo-hero">
                    <img src="${orc.foto_url}" alt="Foto da Peça">
                </div>
            ` : ''}
            <div class="qcard-details" style="${!orc.foto_url ? 'margin: auto 0;' : ''}">
                <h3>${orc.projeto}</h3>
                <div class="qcard-specs-inline">
                    <span><strong>Material:</strong> ${materiaisTexto}</span>
                    ${!multiplasVariacoes ? `<span><strong>Qtd:</strong> ${orc.quantidade} un.</span>` : ''}
                    <span><strong>Validade:</strong> 7 dias</span>
                </div>
            </div>
        </div>

        ${footerHTML}
    `;

    modal.classList.remove('hidden');
}

function closeQuoteImageModal() {
    document.getElementById('modal-quote-image').classList.add('hidden');
}

async function downloadQuoteAsPNG() {
    const captureArea = document.getElementById('quote-capture-area');
    const btn = document.getElementById('btn-download-png');

    if (typeof html2canvas === 'undefined') {
        alert('Biblioteca de imagem ainda carregando. Aguarde 1 segundo e tente novamente.');
        return;
    }

    const originalText = btn.innerHTML;
    btn.innerHTML = `<i class="ph-bold ph-spinner"></i> Gerando PNG...`;

    try {
        const canvas = await html2canvas(captureArea, {
            backgroundColor: '#09090b',
            scale: 2,
            useCORS: true
        });

        const link = document.createElement('a');
        link.download = `Orcamento-URUZ-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    } catch (err) {
        console.error('Erro ao gerar PNG:', err);
        alert('Não foi possível gerar a imagem.');
    } finally {
        btn.innerHTML = originalText;
    }
}

async function loadOrcamentosHistory() {
    const supabase = getSupabase();
    if (supabase) {
        const { data } = await supabase
            .from('orcamentos')
            .select('*')
            .order('created_at', { ascending: false });
        if (data) orcamentosList = data;
    } else {
        const saved = localStorage.getItem('uruz_orcamentos');
        orcamentosList = saved ? JSON.parse(saved) : [];
    }

    renderOrcamentosList();
}

function renderOrcamentosList() {
    const listEl = document.getElementById('orcamentos-list');
    if (orcamentosList.length === 0) {
        listEl.innerHTML = `<p style="color: var(--text-secondary); grid-column: 1/-1;">Nenhum orçamento salvo ainda.</p>`;
        return;
    }

    listEl.innerHTML = orcamentosList.map(orc => {
        const vars = orc.variacoes_json || [];
        const hasMultipleVars = vars.length > 1;
        const priceDisplay = hasMultipleVars
            ? `${formatBRL(Math.min(...vars.map(v => v.preco_final)))} – ${formatBRL(Math.max(...vars.map(v => v.preco_final)))}`
            : formatBRL(orc.preco_final);

        return `
            <div class="orcamento-card">
                <div class="orc-top">
                    <div style="display:flex; gap:10px; align-items:center;">
                        ${orc.foto_url ? `<img src="${orc.foto_url}" style="width:40px; height:40px; border-radius:8px; object-fit:cover; border:1px solid var(--border-subtle);">` : ''}
                        <div>
                            <h3>${orc.projeto}</h3>
                        </div>
                    </div>
                    <span class="status-pill ${orc.status}" title="Clique para alternar status" onclick="window.toggleOrcamentoStatus('${orc.id}')">
                        ${orc.status}
                    </span>
                </div>
                <div class="orc-specs">
                    <span>${orc.material_nome || 'Filamento'}</span>
                    ${vars.length > 0
                        ? vars.map(v => `<span style="color:var(--gold-light);">${v.nome}: ${formatBRL(v.preco_final)}</span>`).join('')
                        : `<span>${orc.peso_g}g</span><span>${orc.tempo_horas}h</span><span>${orc.quantidade}x</span>`
                    }
                </div>
                <div class="orc-bottom">
                    <div>
                        <span style="display:block; font-size:0.7rem; color:var(--text-muted);">Custo base: ${formatBRL(orc.custo_producao)}</span>
                        <strong>${priceDisplay}</strong>
                    </div>
                    <div class="card-actions">
                        <button class="btn-icon" title="Gerar Imagem PNG" onclick="window.openSavedQuoteImage('${orc.id}')">
                            <i class="ph ph-image"></i>
                        </button>
                        <button class="btn-icon" title="Editar Orçamento" onclick="window.editOrcamento('${orc.id}')">
                            <i class="ph ph-pencil-simple"></i>
                        </button>
                        <button class="btn-icon delete" title="Excluir Orçamento" onclick="window.deleteOrcamento('${orc.id}')">
                            <i class="ph ph-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

window.editOrcamento = (id) => {
    const orc = orcamentosList.find(o => o.id === id);
    if (!orc) return;

    editingOrcamentoId = orc.id;
    currentPhotoBase64 = orc.foto_url || null;

    document.getElementById('edit-orc-banner').classList.remove('hidden');
    document.getElementById('edit-orc-name').textContent = orc.projeto;
    document.getElementById('lbl-btn-salvar').textContent = 'Atualizar Orçamento';

    document.getElementById('orc-projeto').value = orc.projeto;
    document.getElementById('orc-qtd').value = orc.quantidade || 1;
    document.getElementById('orc-lucro').value = orc.margem_lucro || 150;

    if (orc.foto_url) {
        document.getElementById('foto-preview-box').innerHTML = `<img src="${orc.foto_url}" alt="Preview">`;
        document.getElementById('foto-status-title').textContent = 'Foto carregada (clique para trocar)';
    } else {
        document.getElementById('foto-preview-box').innerHTML = `<i class="ph-duotone ph-camera-plus"></i>`;
        document.getElementById('foto-status-title').textContent = 'Anexar foto...';
    }

    // Restaura variações com seus respectivos filamentos internos
    const varList = document.getElementById('variacoes-list');
    varList.innerHTML = '';

    if (orc.variacoes_json && orc.variacoes_json.length > 0) {
        orc.variacoes_json.forEach(v => {
            const fils = (v.filamentos && v.filamentos.length > 0)
                ? v.filamentos
                : [{ insumo_id: orc.insumo_id || null, peso_g: v.peso_g || 80 }];
            addVariationCard(v.nome, v.tempo_horas, fils);
        });
    } else {
        const fallbackFils = (orc.filamentos_json && orc.filamentos_json.length > 0)
            ? orc.filamentos_json
            : [{ insumo_id: orc.insumo_id || null, peso_g: orc.peso_g || 85 }];
        addVariationCard('Padrão', orc.tempo_horas || 4.5, fallbackFils);
    }

    calculatePrice();
    document.getElementById('module-viewer').scrollTo({ top: 0, behavior: 'smooth' });
};

window.openSavedQuoteImage = (id) => {
    const item = orcamentosList.find(o => o.id === id);
    if (item) openQuoteImageModal(item);
};

window.toggleOrcamentoStatus = async (id) => {
    const ordem = ['Pendente', 'Aprovado', 'Recusado'];
    const item = orcamentosList.find(o => o.id === id);
    if (!item) return;

    const nextStatus = ordem[(ordem.indexOf(item.status) + 1) % ordem.length];
    const supabase = getSupabase();

    if (supabase) {
        await supabase.from('orcamentos').update({ status: nextStatus }).eq('id', id);
    } else {
        item.status = nextStatus;
        localStorage.setItem('uruz_orcamentos', JSON.stringify(orcamentosList));
    }

    await loadOrcamentosHistory();
};

window.deleteOrcamento = async (id) => {
    if (!confirm('Remover este orçamento do histórico?')) return;

    const supabase = getSupabase();
    if (supabase) {
        await supabase.from('orcamentos').delete().eq('id', id);
    } else {
        orcamentosList = orcamentosList.filter(o => o.id !== id);
        localStorage.setItem('uruz_orcamentos', JSON.stringify(orcamentosList));
    }

    if (editingOrcamentoId === id) {
        resetCalculatorForm();
    }

    await loadOrcamentosHistory();
};

function formatBRL(value) {
    return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}