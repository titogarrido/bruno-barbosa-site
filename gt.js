/* Dr. Bruno Barbosa · site · Grafite e Tangerina (04/12/2026)
   Script único de todas as páginas. Sem dependências. Toda animação respeita prefers-reduced-motion.
   Partes da home rodam só se a seção existir; o Mapa de Capacidade só na página de ferramentas.
   As calculadoras usam ferramentas/ferramentas.js. */
'use strict';
(() => {
  const doc = document.documentElement;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const ano = $('#ano');
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Menu (celular) ---------- */
  const botao = $('.menu-btn');
  const menu = $('#menu');
  const main = $('main'), rodape = $('footer');
  const marca = $('.topo .marca'), agendarTopo = $('.btn-topo');
  const setMenu = (abrir, devolverFoco = false) => {
    menu.hidden = !abrir;
    botao.setAttribute('aria-expanded', String(abrir));
    botao.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('menu-aberto', abrir);
    [main, rodape, marca, agendarTopo].forEach((el) => { if (el) el.inert = abrir; });
    if (abrir) $('a', menu).focus({ preventScroll: true });
    else if (devolverFoco) botao.focus();
  };
  if (botao && menu) {
    botao.addEventListener('click', () => setMenu(menu.hidden, true));
    menu.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link) return;
      setMenu(false);
      const href = link.getAttribute('href');
      if (href.startsWith('#')) {
        const alvo = $(href);
        if (alvo) { alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); }
      }
    });
    document.addEventListener('keydown', (e) => {
      if (menu.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); setMenu(false, true); }
      if (e.key === 'Tab') {
        const itens = [botao, ...$$('a', menu)];
        const primeiro = itens[0], ultimo = itens.at(-1);
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
      }
    });
    matchMedia('(max-width: 900px)').addEventListener('change', (m) => { if (!m.matches && !menu.hidden) setMenu(false); });
  }

  /* ---------- Revelação ao entrar na tela ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((itens) => {
      for (const it of itens) if (it.isIntersecting) { it.target.classList.add('in'); io.unobserve(it.target); }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    $$('.rv, .ft, .sobre-foto, .b-mapa').forEach((el) => io.observe(el));
  } else $$('.rv, .ft, .sobre-foto, .b-mapa').forEach((el) => el.classList.add('in'));

  /* ---------- Âncoras que abrem <details> ---------- */
  const abreDetalhe = (id) => { const alvo = id && document.getElementById(id); if (alvo?.tagName === 'DETAILS') alvo.open = true; };
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="#"]');
    if (link && link.pathname === location.pathname) abreDetalhe(link.hash.slice(1));
  });

  /* ---------- Home ---------- */
  const hero = $('#inicio');
  const topo = $('#topo');
  const ehHome = document.body.dataset.page === 'inicio';
  if (hero) requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('pronto')));

  // Unidade pedida pelo link (?unidade=heal-itaigara ou ?cidade=salvador): nenhuma informação de saúde na URL.
  const params = new URLSearchParams(location.search);
  const unidade = params.get('unidade'), cidade = params.get('cidade');
  if (unidade || cidade) $$('.unidade').forEach((u) => u.classList.toggle('selected', unidade ? u.id === unidade : u.dataset.city === cidade));

  // Frase do Bruno, palavra por palavra
  const fala = $('[data-palavras]');
  let palavras = [];
  if (fala) {
    const texto = fala.textContent.trim();
    fala.setAttribute('aria-label', texto);
    fala.innerHTML = texto.split(/\s+/).map((p) => `<span class="w" aria-hidden="true">${p}</span>`).join(' ');
    palavras = $$('.w', fala);
  }

  // "Como eu acompanho": prende e corre na horizontal em telas largas
  const cuidado = $('#cuidado.cuidado');
  const trilho = cuidado && $('.trilho', cuidado);
  const janela = cuidado && $('.trilho-janela', cuidado);
  const etapas = cuidado ? $$('.etapa:not(.etapa-fim)', cuidado) : [];
  const contadorN = cuidado && $('.contador-n', cuidado);
  const contadorBarra = cuidado && $('.contador-barra', cuidado);
  const largo = matchMedia('(min-width: 1000px) and (min-height: 640px)');
  let curso = 0;
  const medirCuidado = () => {
    if (!cuidado) return;
    const pin = largo.matches && !calmo;
    cuidado.classList.toggle('pin', pin);
    trilho.style.removeProperty('--x');
    if (!pin) { cuidado.style.removeProperty('--pin-h'); curso = 0; return; }
    curso = Math.max(0, trilho.scrollWidth - innerWidth + parseFloat(getComputedStyle(janela).paddingLeft));
    cuidado.style.setProperty('--pin-h', `${innerHeight + curso}px`);
  };
  const marcaEtapa = (fracao) => {
    const i = Math.min(etapas.length - 1, Math.floor(fracao * etapas.length * 0.999));
    contadorN.textContent = String(i + 1).padStart(2, '0');
    contadorBarra.style.setProperty('--h', ((i + 1) / etapas.length).toFixed(3));
  };
  if (janela) janela.addEventListener('scroll', () => {
    if (cuidado.classList.contains('pin')) return;
    const max = janela.scrollWidth - janela.clientWidth;
    marcaEtapa(max > 0 ? janela.scrollLeft / max : 0);
  }, { passive: true });

  // Histórias
  const hist = $('.hist-trilho');
  let atualizaRelato = () => {};
  if (hist) {
    const setas = $$('.seta');
    const histN = $('.hist-n b');
    const relatos = $$('.relato', hist);
    const passo = () => (relatos[1] ? relatos[1].offsetLeft - relatos[0].offsetLeft : hist.clientWidth);
    const indice = () => Math.round(hist.scrollLeft / passo());
    atualizaRelato = () => {
      const i = indice();
      histN.textContent = String(i + 1).padStart(2, '0');
      setas[0].disabled = i <= 0;
      setas[1].disabled = i >= relatos.length - 1;
    };
    setas.forEach((s) => s.addEventListener('click', () => {
      const i = limita(indice() + Number(s.dataset.dir), 0, relatos.length - 1);
      hist.scrollTo({ left: i * passo(), behavior: calmo ? 'auto' : 'smooth' });
    }));
    hist.addEventListener('scroll', atualizaRelato, { passive: true });
    hist.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') setas[1].click();
      if (e.key === 'ArrowLeft') setas[0].click();
    });
    atualizaRelato();
  }

  // Rolagem: cabeçalho, linha dos 70, frase, trilho, CTA fixo e seção atual
  const agendar = $('#agendar');
  const cta = $('.cta-fixo');
  const lista = $('[data-linha]');
  const itens = lista ? $$('li', lista) : [];
  const links = $$('.nav a').filter((a) => a.hash && a.pathname === location.pathname);
  const secoes = links.map((a) => $(a.hash));
  let pedido = false;
  const quadro = () => {
    pedido = false;
    const y = scrollY, vh = innerHeight;
    if (hero && topo) {
      topo.classList.toggle('solido', y > hero.offsetHeight - 80);
      topo.classList.toggle('rolado', y > 8);
    }
    if (lista && !calmo) {
      const r = lista.getBoundingClientRect();
      lista.style.setProperty('--fill', limita((vh * 0.55 - r.top) / r.height).toFixed(3));
      itens.forEach((li) => li.classList.toggle('on', li.getBoundingClientRect().top < vh * 0.62));
    }
    if (palavras.length && !calmo) {
      const r = fala.getBoundingClientRect();
      const n = Math.round(limita((vh * 0.85 - r.top) / (r.height + vh * 0.35)) * palavras.length);
      palavras.forEach((w, i) => w.classList.toggle('on', i < n));
    }
    if (cuidado && cuidado.classList.contains('pin')) {
      const r = cuidado.getBoundingClientRect();
      const p = limita(-r.top / (cuidado.offsetHeight - vh));
      trilho.style.setProperty('--x', `${(-p * curso).toFixed(1)}px`);
      marcaEtapa(p);
    }
    if (cta && hero && agendar) {
      const a = agendar.getBoundingClientRect();
      cta.classList.toggle('on', y > hero.offsetHeight * 0.8 && a.top > vh * 0.9);
    }
    let atual = -1;
    secoes.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * 0.4) atual = i; });
    links.forEach((a, i) => (i === atual ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  };
  const agenda = () => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } };
  medirCuidado();
  quadro();
  addEventListener('scroll', agenda, { passive: true });
  addEventListener('resize', () => { medirCuidado(); agenda(); atualizaRelato(); });
  addEventListener('load', () => { medirCuidado(); agenda(); });
  largo.addEventListener('change', () => { medirCuidado(); agenda(); });

  /* ---------- Mapa de Capacidade (ferramentas/index.html) ----------
     Autorrelato educativo: a síntese descreve respostas, nunca risco ou diagnóstico. */
  const byId = (id) => document.getElementById(id);
  const dialog = byId('map-dialog');
  let abreMapa = null;
  if (dialog) {
    const form = byId('map-form'), resultado = byId('map-result');
    const agendarHref = agendarTopo?.getAttribute('href') || '../#agendar';
    const dimensoes = [
      { nome: 'Força e movimento', contexto: 'Observe como o movimento participa da sua rotina e quais atividades você gostaria de manter.' },
      { nome: 'Energia', contexto: 'Mudanças persistentes na disposição merecem ser entendidas no contexto da sua saúde e da sua rotina.' },
      { nome: 'Sono e recuperação', contexto: 'Duração e sensação de descanso são pontos para conversar; não identificam, por si só, distúrbios do sono.' },
      { nome: 'Metabolismo', contexto: 'Conhecer seus dados indica acompanhamento, não que eles estejam normais. A interpretação é individual.' },
      { nome: 'Clareza mental', contexto: 'Atenção e percepção de estresse variam com o contexto. Compartilhe mudanças que afetem seu dia a dia.' },
      { nome: 'Hábitos', contexto: 'Pense em mudanças possíveis na sua rotina, com orientação adequada ao seu momento de vida.' }
    ];
    const perguntas = [
      [0, 'Consigo realizar minhas atividades habituais com a força e a mobilidade de que preciso.'],
      [0, 'Incluo atividades de força e movimento na minha rotina.'],
      [1, 'Tenho disposição para o dia a dia e para as atividades de que gosto.'],
      [1, 'Consigo me recuperar do cansaço habitual da minha rotina.'],
      [2, 'Minha rotina permite tempo suficiente e regular para dormir.'],
      [2, 'Costumo acordar com a sensação de descanso.'],
      [3, 'Conheço meus resultados recentes de pressão, glicemia e colesterol.'],
      [3, 'Entendo, com orientação profissional, quais aspectos da minha saúde metabólica precisam de acompanhamento.'],
      [4, 'Consigo manter a atenção nas atividades importantes para mim.'],
      [4, 'Sinto que lido com o estresse do dia a dia de forma sustentável.'],
      [5, 'Minha rotina de alimentação está alinhada ao cuidado que desejo ter comigo.'],
      [5, 'Consigo manter hábitos de cuidado com a saúde de forma consistente.']
    ];
    const escala = ['Discordo totalmente', 'Discordo em parte', 'Nem concordo, nem discordo', 'Concordo em parte', 'Concordo totalmente'];
    const respostas = Array(perguntas.length).fill(null);
    let atual = 0, focoAnterior;
    const tituloInicial = 'Um olhar sobre você.';
    const mostraPergunta = (foco = true) => {
      const [d, texto] = perguntas[atual];
      byId('map-progress').textContent = `Pergunta ${atual + 1} de ${perguntas.length}`;
      byId('map-progress-bar').value = atual + 1;
      byId('map-dimension').textContent = dimensoes[d].nome;
      byId('map-question').textContent = texto;
      const opcoes = byId('map-options');
      opcoes.replaceChildren();
      escala.forEach((rotulo, i) => {
        const linha = document.createElement('label'); linha.className = 'map-option';
        const radio = document.createElement('input');
        radio.type = 'radio'; radio.name = 'map-answer'; radio.value = String(i + 1);
        radio.required = true; radio.checked = respostas[atual] === i + 1;
        const span = document.createElement('span'); span.textContent = rotulo;
        linha.append(radio, span); opcoes.append(linha);
      });
      byId('map-back').disabled = atual === 0;
      byId('map-next').textContent = atual === perguntas.length - 1 ? 'Ver meu mapa →' : 'Próxima →';
      if (foco) byId('map-question').focus({ preventScroll: true });
      dialog.scrollTo({ top: 0, behavior: 'instant' });
    };
    const recomeca = () => { respostas.fill(null); atual = 0; form.hidden = false; resultado.hidden = true; byId('map-title').textContent = tituloInicial; };
    abreMapa = () => {
      if (dialog.open) return;
      focoAnterior = document.activeElement;
      recomeca();
      mostraPergunta(false);
      dialog.showModal(); document.body.style.overflow = 'hidden';
      byId('map-question').focus({ preventScroll: true });
    };
    const mostraResultado = () => {
      form.hidden = true; resultado.hidden = false;
      byId('map-title').textContent = 'Seu Mapa de Capacidade';
      const notas = dimensoes.map((_, d) => perguntas.reduce((soma, q, i) => (q[0] === d ? soma + respostas[i] : soma), 0) / 2);
      const leitura = (n) => (n < 3 ? 'Menos presente no seu relato' : n > 3 ? 'Mais presente no seu relato' : 'Percepção intermediária');
      resultado.innerHTML = '<p class="map-result-intro">Este mapa organiza o que você percebe sobre sua rotina. Ele não mede sua saúde nem estima seu risco de doença.</p><ul class="map-dimensions">' +
        dimensoes.map((d, i) => `<li><h3>${d.nome}</h3><span class="perception">${leitura(notas[i])}</span><p>${d.contexto}</p></li>`).join('') +
        `</ul><p class="fine">Síntese das duas respostas de cada dimensão, sem nota global. Este questionário não é um instrumento clínico validado. Sintomas novos ou persistentes merecem avaliação independentemente das respostas.</p><div class="result-actions"><a class="button" id="map-schedule" href="${agendarHref}">Levar à consulta <span aria-hidden="true">↗</span></a><button class="text-link" id="map-print" type="button">Salvar / imprimir</button><button class="text-link" id="map-restart" type="button">Refazer</button></div>`;
      byId('map-title').tabIndex = -1; byId('map-title').focus({ preventScroll: true }); dialog.scrollTop = 0;
      byId('map-schedule').addEventListener('click', () => dialog.close());
      byId('map-restart').addEventListener('click', () => { recomeca(); mostraPergunta(); });
      byId('map-print').addEventListener('click', () => { document.body.classList.add('print-map'); print(); });
    };
    byId('open-map').hidden = false;
    byId('open-map').addEventListener('click', abreMapa);
    byId('close-map').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
      document.body.classList.remove('print-map');
      if (location.hash === '#mapa') history.replaceState(null, '', location.pathname + location.search + '#avaliacoes');
      if (focoAnterior?.isConnected) focoAnterior.focus({ preventScroll: true });
    });
    byId('map-options').addEventListener('change', (e) => { respostas[atual] = Number(e.target.value); });
    byId('map-back').addEventListener('click', () => { if (atual > 0) { atual--; mostraPergunta(); } });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity() || !respostas[atual]) return;
      if (atual < perguntas.length - 1) { atual++; mostraPergunta(); }
      else if (respostas.every((v) => Number.isInteger(v) && v >= 1 && v <= 5)) mostraResultado();
    });
    addEventListener('afterprint', () => document.body.classList.remove('print-map'));
  }

  /* ---------- Links antigos ----------
     Seções que saíram da home em 18/10/2026 seguem para a página nova; ids antigos da home viram os novos. */
  const calculadoras = { imc: 'percentual-gordura', gordura: 'percentual-gordura', ger: 'gasto-energetico', sono: 'qualidade-sono', cardio: 'saude-cardiometabolica', proteina: 'proteina', futuro: 'capacidade-funcional' };
  const mudaram = {
    avaliacoes: 'ferramentas/#avaliacoes', mapa: 'ferramentas/#mapa',
    pilares: 'acompanhamento/', equipe: 'acompanhamento/#faq', faq: 'acompanhamento/#faq',
    'faq-primeira': 'acompanhamento/#faq-primeira', visao: 'sobre/',
    'como-cuido': '#cuidado', encerramento: '#agendar'
  };
  const rota = () => {
    const id = location.hash.slice(1);
    if (ehHome) {
      const chave = id.replace('calc-', '');
      if (id.startsWith('calc-') && calculadoras[chave]) { location.replace(`ferramentas/${calculadoras[chave]}.html`); return; }
      if (mudaram[id] && !document.getElementById(id)) { location.replace(mudaram[id]); return; }
    }
    if (id === 'mapa' && abreMapa) abreMapa();
    abreDetalhe(id);
  };
  addEventListener('hashchange', rota);
  rota();
})();
