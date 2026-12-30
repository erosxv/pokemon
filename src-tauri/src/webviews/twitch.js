// Roda SOMENTE em www.twitch.tv. As páginas do jogo não recebem script algum.
// - Em segundo plano: mantém aberto o primeiro canal da sua lista que estiver ao vivo.
// - Coleta (pontos e drops): só com autoCollect ligado pelo usuário.
// - Não esconde nem bloqueia nada da página, inclusive anúncios.
(function () {
  if (location.hostname !== 'www.twitch.tv') return;

  const TICK_MS = 20000;
  const OFFLINE_TICKS = 4; // ~80 s sem live antes de tentar o próximo canal
  const ALL_OFFLINE_TICKS = 15; // ~5 min de espera quando nenhum canal está ao vivo
  const COLLECT_EVERY_MS = 15 * 60 * 1000;
  const MEMORY_LIMIT = 1024 * 1024 * 1024;
  const RELOAD_MIN_AGE_MS = 10 * 60 * 1000;
  const INVENTORY = '/drops/inventory';
  const startedAt = Date.now();

  let cfg = window.__PG_CONFIG || { channels: [], autoCollect: false, background: false };
  window.__pgApply = function (next) { cfg = next; };

  const get = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const set = function (k, v) {
    try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, String(v)); } catch (e) {}
  };

  try {
    localStorage.setItem('video-quality', JSON.stringify({ default: '160p30' }));
  } catch (e) {}

  const channelUrl = function (name) { return 'https://www.twitch.tv/' + name; };
  const currentPage = function () { return location.pathname.replace(/^\/|\/$/g, '').toLowerCase(); };
  const wantedIndex = function () { return (Number(get('pgIndex')) || 0) % cfg.channels.length; };

  // Canal offline pode tocar uma gravação: numa live a duração é infinita (ou um número gigante)
  const isLive = function (v) {
    return !!v && !v.paused && v.readyState >= 2 && (v.duration === Infinity || v.duration > 200000);
  };

  // Só resgata se foi o próprio app que abriu o inventário
  if (location.pathname.indexOf(INVENTORY) === 0 && get('pgReturn')) {
    setTimeout(function () {
      if (cfg.autoCollect) {
        document.querySelectorAll('button').forEach(function (b) {
          if (/^(claim( now)?|resgatar( agora)?)$/i.test((b.textContent || '').trim())) b.click();
        });
      }
      const back = get('pgReturn');
      set('pgReturn', null);
      setTimeout(function () { location.href = channelUrl(back); }, 5000);
    }, 10000);
  }

  function collect(page) {
    const icon = document.querySelector('.claimable-bonus__icon');
    const button = icon && icon.closest('button');
    if (button) button.click();

    if (!cfg.background) return false;
    const last = Number(get('pgLastCollect')) || 0;
    if (!last) { set('pgLastCollect', Date.now()); return false; }
    if (Date.now() - last < COLLECT_EVERY_MS) return false;
    set('pgLastCollect', Date.now());
    set('pgReturn', page);
    location.href = 'https://www.twitch.tv' + INVENTORY;
    return true;
  }

  let offline = 0;
  setInterval(function () {
    const page = currentPage();
    if (page.indexOf('drops') === 0) return;
    const onList = cfg.channels.indexOf(page) !== -1;

    // Painel aberto: quem navega é você
    if (cfg.background && cfg.channels.length) {
      const wanted = cfg.channels[wantedIndex()];
      // Raid, diretório ou lista alterada: volta para o canal escolhido
      if (page !== wanted) { location.href = channelUrl(wanted); return; }

      const v = document.querySelector('video');
      if (v) {
        v.muted = true;
        if (v.paused) v.play().catch(function () {});
      }
      if (isLive(v)) {
        offline = 0;
        set('pgTried', 0);
      } else {
        offline++;
        const tried = Number(get('pgTried')) || 0;
        const allTried = tried + 1 >= cfg.channels.length;
        if (offline >= (allTried ? ALL_OFFLINE_TICKS : OFFLINE_TICKS)) {
          set('pgTried', allTried ? 0 : tried + 1);
          set('pgIndex', (wantedIndex() + 1) % cfg.channels.length);
          location.href = channelUrl(cfg.channels[wantedIndex()]);
        }
        return;
      }

      // Sem bloquear anúncios a página pode acumular memória: recarrega antes de travar
      const mem = performance.memory && performance.memory.usedJSHeapSize;
      if (mem > MEMORY_LIMIT && Date.now() - startedAt > RELOAD_MIN_AGE_MS) {
        location.reload();
        return;
      }
    }

    if (cfg.autoCollect && onList) collect(page);
  }, TICK_MS);
})();
