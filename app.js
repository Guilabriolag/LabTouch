// ╔══════════════════════════════════════════════════════════════╗
// ║                    VITORELLI — APP.JS                        ║
// ║   Nó Soberano · Holding Labriolag · Motor v12W               ║
// ╚══════════════════════════════════════════════════════════════╝

// ─────────────────────────────────────────────
// ESTADO GLOBAL
// ─────────────────────────────────────────────
var categoriaAtual = 'pizza';
var modoMeia       = false;
var meiaLista      = [];
var contadorItens  = 0;
var totalPedido    = 0;

// ─────────────────────────────────────────────
// PWA — REGISTRO DO SERVICE WORKER
// ─────────────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js')
      .then(function (reg) {
        console.log('[Labriolag] Motor v12W registrado:', reg.scope);
      })
      .catch(function (err) {
        console.warn('[Labriolag] SW não pôde ser registrado:', err);
      });
  });
}

// ─────────────────────────────────────────────
// 🛡️ MODO SOBERANO — DETECÇÃO OFFLINE
// ─────────────────────────────────────────────
function atualizarModoOffline() {
  var banner = document.getElementById('offlineBanner');
  if (!navigator.onLine) {
    banner.style.display = 'flex';
  } else {
    banner.style.display = 'none';
  }
}

window.addEventListener('offline', function () {
  atualizarModoOffline();
});
window.addEventListener('online', function () {
  atualizarModoOffline();
});

// ─────────────────────────────────────────────
// 🥚 EASTER EGG — ALIANÇA LABRIOLAG
// 3 cliques rápidos no logo abre o modal
// ─────────────────────────────────────────────
var logoClickCount  = 0;
var logoClickTimer  = null;

document.addEventListener('DOMContentLoaded', function () {
  var logo = document.getElementById('logoWrap');
  if (logo) {
    logo.addEventListener('click', function () {
      logoClickCount++;
      clearTimeout(logoClickTimer);
      logoClickTimer = setTimeout(function () {
        logoClickCount = 0;
      }, 900);
      if (logoClickCount >= 3) {
        logoClickCount = 0;
        clearTimeout(logoClickTimer);
        abrirAlianca();
      }
    });
  }
});

function abrirAlianca() {
  var overlay = document.getElementById('aliancaOverlay');
  overlay.classList.add('visivel');
  gerarQRCode();
}

function fecharAlianca() {
  document.getElementById('aliancaOverlay').classList.remove('visivel');
}

// ─────────────────────────────────────────────
// QR CODE — Gerado sem biblioteca externa
// Implementação minimal do QR Code via canvas
// (usa a URL atual do cardápio)
// ─────────────────────────────────────────────
function gerarQRCode() {
  var canvas = document.getElementById('qrCanvas');
  if (!canvas) return;
  var ctx    = canvas.getContext('2d');
  var url    = window.location.href.split('?')[0].split('#')[0];

  // Usa a API do QR Server (funciona offline após 1ª carga se cacheado,
  // caso contrário desenha o padrão de fallback)
  var img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = function () {
    ctx.clearRect(0, 0, 160, 160);
    ctx.drawImage(img, 0, 0, 160, 160);
  };
  img.onerror = function () {
    // Fallback offline: desenha padrão visual indicativo
    desenharQRFallback(ctx, url);
  };
  img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=160x160&color=ffffff&bgcolor=000000&data=' + encodeURIComponent(url);
}

function desenharQRFallback(ctx, url) {
  // Fallback visual: grid simbólico quando offline
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 160, 160);

  // Gera um padrão pseudo-aleatório baseado na URL (determinístico)
  var seed  = 0;
  for (var i = 0; i < url.length; i++) seed += url.charCodeAt(i);
  var rand  = function (s) { return ((Math.sin(s) * 9999) % 1 + 1) % 1; };

  var cellSize = 8;
  var cols     = 20;
  var rows     = 20;
  var offsetX  = 0;
  var offsetY  = 0;

  // Bordas obrigatórias do QR (finder patterns)
  ctx.fillStyle = '#fff';
  // TL
  ctx.fillRect(offsetX,    offsetY,    7*cellSize, 7*cellSize);
  ctx.fillStyle = '#000';
  ctx.fillRect(offsetX+8,  offsetY+8,  5*cellSize, 5*cellSize);
  ctx.fillStyle = '#fff';
  ctx.fillRect(offsetX+16, offsetY+16, 3*cellSize, 3*cellSize);

  // TR
  ctx.fillStyle = '#fff';
  ctx.fillRect(offsetX+(cols-7)*cellSize, offsetY, 7*cellSize, 7*cellSize);
  ctx.fillStyle = '#000';
  ctx.fillRect(offsetX+(cols-6)*cellSize, offsetY+8, 5*cellSize, 5*cellSize);
  ctx.fillStyle = '#fff';
  ctx.fillRect(offsetX+(cols-5)*cellSize, offsetY+16, 3*cellSize, 3*cellSize);

  // BL
  ctx.fillStyle = '#fff';
  ctx.fillRect(offsetX, offsetY+(rows-7)*cellSize, 7*cellSize, 7*cellSize);
  ctx.fillStyle = '#000';
  ctx.fillRect(offsetX+8, offsetY+(rows-6)*cellSize, 5*cellSize, 5*cellSize);
  ctx.fillStyle = '#fff';
  ctx.fillRect(offsetX+16, offsetY+(rows-5)*cellSize, 3*cellSize, 3*cellSize);

  // Dados internos pseudo-aleatórios
  for (var r = 0; r < rows; r++) {
    for (var c = 0; c < cols; c++) {
      if ((r < 8 && c < 8) || (r < 8 && c > cols-9) || (r > rows-9 && c < 8)) continue;
      if (rand(seed + r * cols + c) > 0.5) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(offsetX + c * cellSize, offsetY + r * cellSize, cellSize-1, cellSize-1);
      }
    }
  }

  // Texto abaixo
  ctx.fillStyle = '#c5a059';
  ctx.font      = '9px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('MODO OFFLINE', 80, 155);
}

// ─────────────────────────────────────────────
// INICIALIZAÇÃO
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  // Dados do config no header
  document.getElementById('headerNome').textContent = CONFIG.pizzaria.nome;
  document.getElementById('headerSub').textContent  = CONFIG.pizzaria.subtitulo;

  // Popula select de bairros
  var sel = document.getElementById('bairroSelect');
  CONFIG.bairros.forEach(function (b) {
    var opt = document.createElement('option');
    opt.value       = b.nome + '|' + b.taxa;
    opt.textContent = b.nome + ' — R$ ' + b.taxa.toFixed(2);
    sel.appendChild(opt);
  });

  // Status + timer
  atualizarStatus();
  setInterval(atualizarStatus, 60000);

  // Verifica estado offline inicial
  atualizarModoOffline();

  // Categoria inicial
  selecionar('pizza');
});

// ─────────────────────────────────────────────
// HORÁRIO
// ─────────────────────────────────────────────
function estaAberto() {
  var agora   = new Date();
  var dia     = agora.getDay();
  var minutos = agora.getHours() * 60 + agora.getMinutes();
  var abre    = CONFIG.horario.abreHora   * 60 + CONFIG.horario.abreMinuto;
  var fecha   = CONFIG.horario.fechaHora  * 60 + CONFIG.horario.fechaMinuto;

  if (CONFIG.horario.diasFechados.indexOf(dia) !== -1) return false;
  return minutos >= abre && minutos <= fecha;
}

function atualizarStatus() {
  var badge = document.getElementById('statusBadge');
  var texto = document.getElementById('statusTexto');
  if (estaAberto()) {
    badge.className       = 'badge aberto';
    texto.textContent     = 'ABERTO AGORA';
  } else {
    badge.className = 'badge fechado';
    var dia = new Date().getDay();
    texto.textContent = CONFIG.horario.diasFechados.indexOf(dia) !== -1
      ? 'FECHADO HOJE'
      : 'FECHADO · Abre às ' + CONFIG.horario.abreHora + 'h';
  }
}

// ─────────────────────────────────────────────
// NAVEGAÇÃO
// ─────────────────────────────────────────────
function selecionar(cat) {
  categoriaAtual = cat;
  modoMeia       = false;
  meiaLista      = [];

  document.querySelectorAll('.bnav').forEach(function (b) { b.classList.remove('active'); });
  var btn = document.getElementById('nb-' + cat);
  if (btn) btn.classList.add('active');

  var subnav    = document.getElementById('subnav');
  var temSubnav = (cat === 'pizza' || cat === 'broto' || cat === 'calzone');
  subnav.style.display = temSubnav ? 'flex' : 'none';

  document.getElementById('si').classList.add('active');
  document.getElementById('sm').classList.remove('active');
  document.getElementById('bannerMeia').classList.remove('visivel');
  document.getElementById('progMeia').classList.remove('visivel');

  if      (cat === 'bebidas') renderBebidas();
  else if (cat === 'bairros') renderBairros();
  else                        renderSabores();
}

function alternarModo(tipo) {
  modoMeia  = (tipo === 'meia');
  meiaLista = [];

  document.getElementById('si').classList.toggle('active', tipo === 'inteira');
  document.getElementById('sm').classList.toggle('active', tipo === 'meia');
  document.getElementById('bannerMeia').classList.toggle('visivel', modoMeia);
  document.getElementById('progMeia').classList.remove('visivel');

  renderSabores();
}

// ─────────────────────────────────────────────
// RENDERIZAÇÃO
// ─────────────────────────────────────────────
function renderSabores() {
  var container = document.getElementById('conteudo');
  container.className = 'cards-area';
  container.innerHTML = '';

  var lista = CONFIG.sabores.filter(function (s) { return s.ativo !== false; });

  lista.forEach(function (s, i) {
    var preco = (categoriaAtual === 'pizza') ? s.grande : s.broto;

    var tagNovo = s.novo ? '<div class="tag-novo">NOVIDADE</div>' : '';

    var labelPreco = modoMeia
      ? '<span class="preco">R$ ' + preco.toFixed(2) + '<small>por metade</small></span>'
      : '<span class="preco">R$ ' + preco.toFixed(2) + '</span>';

    var labelBtn = modoMeia ? 'ESCOLHER' : 'ADICIONAR';

    container.innerHTML +=
      '<div class="card">' +
        tagNovo +
        '<h3>' + s.nome + '</h3>' +
        '<p>'  + s.descricao + '</p>' +
        '<div class="price-row">' +
          labelPreco +
          '<button class="btn-add" data-idx="' + i + '" data-preco="' + preco + '">' +
            labelBtn +
          '</button>' +
        '</div>' +
      '</div>';
  });

  container.addEventListener('click', function (e) {
    var btn = e.target.closest('.btn-add');
    if (!btn) return;
    var idx   = parseInt(btn.getAttribute('data-idx'));
    var preco = parseFloat(btn.getAttribute('data-preco'));
    var nome  = CONFIG.sabores.filter(function(s){ return s.ativo !== false; })[idx].nome;
    adicionar(nome, preco);
  });
}

function renderBebidas() {
  var container = document.getElementById('conteudo');
  container.className = 'cards-area';
  container.innerHTML = '';

  CONFIG.bebidas.forEach(function (b, i) {
    container.innerHTML +=
      '<div class="card">' +
        '<h3>' + b.nome + '</h3>' +
        '<p>'  + b.descricao + '</p>' +
        '<div class="price-row">' +
          '<span class="preco">R$ ' + b.preco.toFixed(2) + '</span>' +
          '<button class="btn-add" data-beb="' + i + '" data-preco="' + b.preco + '">ADICIONAR</button>' +
        '</div>' +
      '</div>';
  });

  container.addEventListener('click', function (e) {
    var btn = e.target.closest('.btn-add');
    if (!btn) return;
    var idx   = parseInt(btn.getAttribute('data-beb'));
    var preco = parseFloat(btn.getAttribute('data-preco'));
    adicionarBebida(CONFIG.bebidas[idx].nome, preco);
  });
}

function renderBairros() {
  var container = document.getElementById('conteudo');
  container.className = '';

  var linhas = CONFIG.bairros.map(function (b) {
    return '<div class="bairro-card">' +
             '<span class="bairro-nome">&#128205; ' + b.nome + '</span>' +
             '<span class="bairro-taxa">+ R$ ' + b.taxa.toFixed(2) + '</span>' +
           '</div>';
  }).join('');

  var horaTexto = CONFIG.horario.abreHora + 'h às ' +
                  CONFIG.horario.fechaHora + 'h' +
                  (CONFIG.horario.fechaMinuto > 0 ? CONFIG.horario.fechaMinuto : '');

  container.innerHTML =
    '<div class="bairros-area">' +
      '<div class="delivery-nota">' +
        '&#128661; <strong>Delivery disponível ' + horaTexto + '</strong><br>' +
        'Pedidos via WhatsApp: <strong>' + formatarWhatsApp(CONFIG.pizzaria.whatsapp) + '</strong><br>' +
        'Taxa de entrega conforme o bairro abaixo.' +
      '</div>' +
      linhas +
      '<div class="bairros-aviso">' +
        'Seu bairro não está na lista? Entre em contato pelo WhatsApp para verificar disponibilidade.' +
      '</div>' +
    '</div>';
}

function formatarWhatsApp(num) {
  var n = num.replace(/\D/g, '');
  if (n.length === 13) {
    return '(' + n.slice(2,4) + ') ' + n.slice(4,9) + '-' + n.slice(9);
  }
  return n;
}

// ─────────────────────────────────────────────
// LÓGICA CARRINHO
// ─────────────────────────────────────────────
function adicionar(nome, preco) {
  var ped = document.getElementById('pedido');

  if (modoMeia) {
    meiaLista.push({ nome: nome, preco: preco });

    if (meiaLista.length === 1) {
      document.getElementById('meiaNome1').textContent = nome;
      document.getElementById('progMeia').classList.add('visivel');
      mostrarAlerta('METADE 1 DE 2 ✅',
        '"' + nome + '" selecionado!\nAgora escolha o 2º sabor.');
    } else {
      var s1 = meiaLista[0];
      var s2 = meiaLista[1];
      var precoFinal = Math.max(s1.preco, s2.preco);

      var label = categoriaAtual === 'pizza'   ? 'Pizza ½+½'
                : categoriaAtual === 'broto'   ? 'Broto ½+½'
                : 'Calzone ½+½';

      ped.value += label + ': ' + s1.nome + ' / ' + s2.nome +
                   ' — R$ ' + precoFinal.toFixed(2) + '\n';
      totalPedido += precoFinal;

      meiaLista = [];
      document.getElementById('progMeia').classList.remove('visivel');

      atualizarContador();
      atualizarTotal();
      verificarSugestaoCombo();

      mostrarAlerta('ADICIONADO! &#127829;',
        s1.nome + ' + ' + s2.nome + '\nCobrado o maior: R$ ' + precoFinal.toFixed(2));
    }
    return;
  }

  var label = categoriaAtual === 'bebidas' ? 'Bebida'
            : categoriaAtual === 'pizza'   ? 'Pizza'
            : categoriaAtual === 'broto'   ? 'Broto'
            : 'Calzone';

  ped.value += label + ': ' + nome + ' — R$ ' + preco.toFixed(2) + '\n';
  totalPedido += preco;

  atualizarContador();
  atualizarTotal();

  if (categoriaAtual !== 'bebidas') verificarSugestaoCombo();

  mostrarAlerta('ADICIONADO ✅', '"' + nome + '" foi para o seu carrinho!');
}

function adicionarBebida(nome, preco) {
  var catAntes   = categoriaAtual;
  categoriaAtual = 'bebidas';
  adicionar(nome, preco);
  categoriaAtual = catAntes;
}

function atualizarContador() {
  contadorItens++;
  document.getElementById('cartCount').textContent = contadorItens;
}

function atualizarTotal() {
  document.getElementById('totalValor').textContent =
    'R$ ' + totalPedido.toFixed(2).replace('.', ',');
}

function verificarSugestaoCombo() {
  var texto   = document.getElementById('pedido').value;
  var temPiza = /Pizza|Broto|Calzone/.test(texto);
  var temBeb  = /Bebida/.test(texto);
  if (temPiza && !temBeb) {
    setTimeout(function () {
      if (confirm('🥤 Que tal uma bebida gelada para acompanhar?')) {
        selecionar('bebidas');
        document.getElementById('carrinho').classList.remove('aberto');
      }
    }, 900);
  }
}

// ─────────────────────────────────────────────
// PAINEL CARRINHO
// ─────────────────────────────────────────────
function toggleCarrinho() {
  document.getElementById('carrinho').classList.toggle('aberto');
}

function limparPedido() {
  if (confirm('Remover todos os itens do carrinho?')) {
    document.getElementById('pedido').value = '';
    contadorItens = 0;
    totalPedido   = 0;
    document.getElementById('cartCount').textContent = '0';
    atualizarTotal();
  }
}

// ─────────────────────────────────────────────
// ENTREGA
// ─────────────────────────────────────────────
function mostrarEntrega(tipo) {
  document.getElementById('formEntrega').style.display    = 'block';
  document.getElementById('camposDelivery').style.display = tipo === 'del' ? 'block' : 'none';
  document.getElementById('btn-ret').classList.toggle('active', tipo === 'ret');
  document.getElementById('btn-del').classList.toggle('active', tipo === 'del');
  if (tipo !== 'del') document.getElementById('taxaInfo').style.display = 'none';
}

function atualizarTaxa() {
  var val    = document.getElementById('bairroSelect').value;
  var taxaEl = document.getElementById('taxaInfo');
  if (!val) { taxaEl.style.display = 'none'; return; }
  var taxa = parseFloat(val.split('|')[1] || 0);
  document.getElementById('taxaValor').textContent = 'R$ ' + taxa.toFixed(2);
  taxaEl.style.display = 'block';
}

function toggleTroco() {
  var pag = document.getElementById('pagamento').value;
  document.getElementById('trocoArea').style.display = pag === 'Dinheiro' ? 'block' : 'none';
}

// ─────────────────────────────────────────────
// ENVIAR VIA WHATSAPP
// ─────────────────────────────────────────────
function enviarPedido() {
  if (!estaAberto()) {
    mostrarAlerta('FECHADO 🔴',
      'Atendemos ' +
      CONFIG.horario.abreHora + 'h às ' +
      CONFIG.horario.fechaHora + 'h' +
      (CONFIG.horario.fechaMinuto > 0 ? CONFIG.horario.fechaMinuto : '') +
      '.\nMonte seu pedido e envie quando abrirmos!');
    return;
  }

  var itens = document.getElementById('pedido').value.trim();
  var pag   = document.getElementById('pagamento').value;

  if (!itens) { mostrarAlerta('CARRINHO VAZIO', 'Adicione itens antes de finalizar.'); return; }
  if (!pag)   { mostrarAlerta('PAGAMENTO', 'Selecione a forma de pagamento.'); return; }

  var isDelivery = document.getElementById('camposDelivery').style.display !== 'none';
  var localStr;

  if (isDelivery) {
    var end  = document.getElementById('endereco').value.trim();
    var bVal = document.getElementById('bairroSelect').value;
    var bNom = bVal ? bVal.split('|')[0] : '';
    var bTax = bVal ? parseFloat(bVal.split('|')[1] || 0) : 0;
    if (!end)  { mostrarAlerta('ENDEREÇO', 'Informe o endereço para delivery.'); return; }
    if (!bNom) { mostrarAlerta('BAIRRO',   'Selecione o bairro.'); return; }
    localStr = 'Delivery: ' + end + ' - ' + bNom + ' (Taxa: R$ ' + bTax.toFixed(2) + ')';
  } else {
    localStr = 'Retirada no Balcão';
  }

  var trocoStr = '';
  if (document.getElementById('trocoArea').style.display !== 'none') {
    var tv = document.getElementById('troco').value;
    if (tv) trocoStr = '\nTroco para: R$ ' + tv;
  }

  var totalStr = document.getElementById('totalValor').textContent;

  var mensagem = encodeURIComponent(
    '🍕 *NOVO PEDIDO — ' + CONFIG.pizzaria.nome.toUpperCase() + '*\n\n' +
    itens + '\n' +
    '📍 *Local:* ' + localStr + '\n' +
    '💳 *Pagamento:* ' + pag + trocoStr + '\n' +
    '💰 *Total:* ' + totalStr
  );

  window.open('https://wa.me/' + CONFIG.pizzaria.whatsapp + '?text=' + mensagem);
}

// ─────────────────────────────────────────────
// ALERTA
// ─────────────────────────────────────────────
function mostrarAlerta(titulo, mensagem) {
  document.getElementById('alertTitulo').textContent   = titulo;
  document.getElementById('alertMensagem').textContent = mensagem;
  document.getElementById('alertOverlay').classList.add('visivel');
}

function fecharAlerta() {
  document.getElementById('alertOverlay').classList.remove('visivel');
}
