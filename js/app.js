const App = (() => {
  const ADMIN_ID = 'admin';
  const ADMIN_PASS = '300890';
  const INTRADAY_SECONDS = 180; // 3-minute fast intraday session

  const GUIDE_CARDS = [
    {
      title: '1. Global & Indian Exchanges',
      text: 'Switch between India (NSE/BSE), Nasdaq, NYSE, Shanghai, JPX Tokyo, and Euronext to see how different sectors react to news and volatility.'
    },
    {
      title: '2. Delivery vs. Intraday',
      text: 'Delivery lets you hold positions across ticks/sessions; Intraday runs a timed fast-paced session and auto/manual squares-off positions before session close.'
    },
    {
      title: '3. Past, Present & Future',
      text: 'Inspect any stock’s past crash/rally behavior, current live catalysts, and educational future scenarios (bull vs. crash case & key risks) before placing an order.'
    },
    {
      title: '4. Market Crashes & Admin Demo',
      text: 'Sudden shocks can drop prices sharply. Authorized admins can use the crown button (👑) to toggle Unlimited Cash mode for demonstrations.'
    }
  ];

  const TRADING_RULES = [
    {
      title: 'Rule 1: Never Go All-In on One Stock',
      text: 'Keep cash reserves and spread capital across different stocks or exchanges so a single company drop or market crash does not wipe out your portfolio.'
    },
    {
      title: 'Rule 2: Understand Volatility Before Buying',
      text: 'High-volatility stocks move faster up and down—great for active practice, but riskier if you buy late during a spike. Check Past & Present tabs first.'
    },
    {
      title: 'Rule 3: Avoid Panic Selling on Red Ticks',
      text: 'Temporary dips and crash alerts test emotions. Decide your plan beforehand instead of selling blindly out of fear or chasing hype at the top.'
    },
    {
      title: 'Rule 4: Respect Intraday Timers & Square-Off',
      text: 'In Intraday mode, prices swing faster and open intraday positions must be squared-off before the session ends so you lock in your virtual result cleanly.'
    },
    {
      title: 'Rule 5: Past Performance Is Not a Guarantee',
      text: 'Past charts and historical behavior help you read trends and stress risk, while Future Outlook is an educational scenario guide—not guaranteed prediction.'
    }
  ];

  let tickTimer = null;
  let intradayTimer = null;
  let intradaySecLeft = INTRADAY_SECONDS;
  let activeLearnTab = 'guide';

  function init() {
    bindExchangeTabs();
    syncModeUI();
    syncHeader();
    renderWatchlist();
    renderInspector();
    renderPortfolio();
    updateWisdomBanner();
    switchLearnTab('guide');

    tickTimer = setInterval(() => {
      MarketEngine.tickPrices(1);
    }, 2200);
  }

  function bindExchangeTabs() {
    const tabs = document.querySelectorAll('#exchangeTabs .ex-btn');
    const st = MarketState.get();
    tabs.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.ex === st.activeExchange);
      btn.addEventListener('click', () => {
        st.activeExchange = btn.dataset.ex;
        const exStocks = MarketEngine.getStocksByExchange(st.activeExchange);
        if (exStocks.length && !exStocks.some(s => s.symbol === st.selectedSymbol)) {
          st.selectedSymbol = exStocks[0].symbol;
        }
        MarketState.save();
        tabs.forEach(b => b.classList.toggle('active', b === btn));
        renderWatchlist();
        renderInspector();
      });
    });
  }

  function toggleSound() {
    const st = MarketState.get();
    st.soundEnabled = !st.soundEnabled;
    MarketState.save();
    syncHeader();
  }

  function handleAdminButtonClick() {
    const st = MarketState.get();
    if (st.isAdmin) {
      MarketState.toggleAdmin();
      MarketAudio.alert();
      syncHeader();
      renderPortfolio();
      updateOrderEstimate();
      alert('Admin Mode OFF: Returned to standard player wallet.');
      return;
    }

    document.getElementById('adminIdInput').value = '';
    document.getElementById('adminPassInput').value = '';
    document.getElementById('adminLoginError').textContent = '';
    openModal('adminLoginModal');
  }

  function submitAdminLogin(e) {
    e.preventDefault();
    const idVal = document.getElementById('adminIdInput').value.trim();
    const passVal = document.getElementById('adminPassInput').value.trim();
    const errEl = document.getElementById('adminLoginError');

    if (idVal === ADMIN_ID && passVal === ADMIN_PASS) {
      if (!MarketState.get().isAdmin) {
        MarketState.toggleAdmin();
      }
      closeModal('adminLoginModal');
      MarketAudio.buy();
      syncHeader();
      renderPortfolio();
      updateOrderEstimate();
      alert('👑 Admin Mode Unlocked! Unlimited Virtual Cash activated.');
    } else {
      errEl.textContent = 'Invalid Admin ID or Password.';
      MarketAudio.crash();
    }
  }

  function switchLearnTab(tab) {
    activeLearnTab = tab === 'rules' ? 'rules' : 'guide';
    const isRules = activeLearnTab === 'rules';
    const guideBtn = document.getElementById('tabGuide');
    const rulesBtn = document.getElementById('tabTradingRules');
    const bodyEl = document.getElementById('learnTabBody');

    if (guideBtn) guideBtn.classList.toggle('active', !isRules);
    if (rulesBtn) rulesBtn.classList.toggle('active', isRules);
    if (!bodyEl) return;

    const cards = isRules ? TRADING_RULES : GUIDE_CARDS;
    bodyEl.innerHTML = cards.map(c => `
      <div class="guide-item">
        <strong>${c.title}</strong>
        <p>${c.text}</p>
      </div>
    `).join('');
  }

  function setTradingMode(mode) {
    const st = MarketState.get();
    st.tradingMode = mode;
    MarketState.save();
    syncModeUI();
    if (mode === 'intraday') {
      startIntradayCountdown();
    } else {
      stopIntradayCountdown();
    }
  }

  function syncModeUI() {
    const mode = MarketState.get().tradingMode;
    const isIntra = mode === 'intraday';
    document.getElementById('btnModeDelivery').classList.toggle('active', !isIntra);
    document.getElementById('btnModeIntraday').classList.toggle('active', isIntra);
    document.getElementById('intradayControls').style.display = isIntra ? 'flex' : 'none';
    document.getElementById('sessionStatusText').textContent = isIntra
      ? 'INTRADAY SESSION • FAST SWINGS'
      : 'DELIVERY MODE • LIVE SIM';
  }

  function startIntradayCountdown() {
    stopIntradayCountdown();
    intradaySecLeft = INTRADAY_SECONDS;
    updateIntradayTimerLabel();
    intradayTimer = setInterval(() => {
      intradaySecLeft -= 1;
      if (intradaySecLeft <= 0) {
        stopIntradayCountdown();
        squareOffIntraday(true);
        return;
      }
      updateIntradayTimerLabel();
    }, 1000);
  }

  function stopIntradayCountdown() {
    if (intradayTimer) {
      clearInterval(intradayTimer);
      intradayTimer = null;
    }
  }

  function updateIntradayTimerLabel() {
    const m = Math.floor(intradaySecLeft / 60);
    const s = intradaySecLeft % 60;
    const el = document.getElementById('intradayTimer');
    if (el) el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function squareOffIntraday(autoEnded = false) {
    const st = MarketState.get();
    let closedCount = 0;

    Object.keys(st.holdings).forEach(sym => {
      const pos = st.holdings[sym];
      if (!pos || pos.qty <= 0) return;
      if (autoEnded || pos.mode === 'intraday' || st.tradingMode === 'intraday') {
        const stock = MarketEngine.getStock(sym);
        const proceeds = Number((pos.qty * stock.price).toFixed(2));
        const pnl = Number(((stock.price - pos.avgPrice) * pos.qty).toFixed(2));
        st.realizedPnl = Number((st.realizedPnl + pnl).toFixed(2));
        MarketState.addCash(proceeds);
        delete st.holdings[sym];
        closedCount += 1;
      }
    });

    MarketState.save();
    MarketAudio.sell();
    syncHeader();
    renderPortfolio();
    updateOrderEstimate();

    if (closedCount > 0) {
      alert(autoEnded
        ? `Intraday session ended: ${closedCount} position(s) squared-off automatically.`
        : `Squared-off ${closedCount} active position(s) at market price.`);
    } else if (!autoEnded) {
      alert('No open positions to square-off.');
    }
  }

  function computeNetWorth() {
    const st = MarketState.get();
    let holdingsVal = 0;
    Object.keys(st.holdings).forEach(sym => {
      const h = st.holdings[sym];
      if (h && h.qty > 0) {
        holdingsVal += h.qty * MarketEngine.getStock(sym).price;
      }
    });
    if (st.isAdmin) return '₹∞';
    return MarketState.formatMoney(st.cash + holdingsVal);
  }

  function syncHeader() {
    const st = MarketState.get();
    document.getElementById('hdrCash').textContent = MarketState.formatCashDisplay();
    document.getElementById('hdrNetWorth').textContent = computeNetWorth();
    document.getElementById('btnSoundToggle').textContent = st.soundEnabled ? '🔊' : '🔇';
    const adminBtn = document.getElementById('btnAdminToggle');
    if (adminBtn) {
      adminBtn.style.background = st.isAdmin ? '#eab308' : '#1a2d66';
      adminBtn.style.color = st.isAdmin ? '#1a1000' : '#ffffff';
      adminBtn.title = st.isAdmin ? 'Admin Active (Click to Exit Admin)' : 'Admin Login';
    }
  }

  function renderWatchlist() {
    const st = MarketState.get();
    const exMeta = MarketEngine.EXCHANGES[st.activeExchange] || { label: st.activeExchange, mood: 'LIVE' };
    document.getElementById('watchlistTitle').textContent = `${exMeta.label} Stocks`;

    const moodChip = document.getElementById('marketMoodChip');
    moodChip.textContent = MarketEngine.isCrashActive() ? 'CRASH ALERT' : exMeta.mood;
    moodChip.className = 'mood-chip ' + (MarketEngine.isCrashActive() ? 'mood-bear' : 'mood-bull');

    const listEl = document.getElementById('stockList');
    const items = MarketEngine.getStocksByExchange(st.activeExchange);
    listEl.innerHTML = '';

    items.forEach(stock => {
      const diffPct = (((stock.price - stock.open) / stock.open) * 100).toFixed(2);
      const isPos = Number(diffPct) >= 0;
      const row = document.createElement('div');
      row.className = 'stock-row' + (stock.symbol === st.selectedSymbol ? ' selected' : '');
      row.innerHTML = `
        <div>
          <div class="stock-sym">${stock.symbol}</div>
          <div class="stock-sub">${stock.name} • ${stock.sector}</div>
        </div>
        <div class="stock-price-col">
          <div class="stock-px">${MarketState.formatMoney(stock.price)}</div>
          <div class="stock-chg ${isPos ? 'pos' : 'neg'}">${isPos ? '+' : ''}${diffPct}%</div>
        </div>
      `;
      row.onclick = () => {
        st.selectedSymbol = stock.symbol;
        MarketState.save();
        renderWatchlist();
        renderInspector();
        updateOrderEstimate();
      };
      listEl.appendChild(row);
    });
  }

  function switchPpfTab(tab) {
    MarketState.get().ppfTab = tab;
    MarketState.save();
    document.querySelectorAll('.ppf-tab').forEach(b => b.classList.toggle('active', b.dataset.ppf === tab));
    renderInspector();
  }

  function renderInspector() {
    const st = MarketState.get();
    const stock = MarketEngine.getStock(st.selectedSymbol);
    const diffPct = (((stock.price - stock.open) / stock.open) * 100).toFixed(2);
    const isPos = Number(diffPct) >= 0;

    document.getElementById('selStockSymbol').textContent = stock.symbol;
    document.getElementById('selStockName').textContent = stock.name;
    document.getElementById('selStockMeta').textContent =
      `${stock.ex} • ${stock.sector} • Volatility: ${(stock.vol * 100).toFixed(1)}%`;

    document.getElementById('selStockPrice').textContent = MarketState.formatMoney(stock.price);
    const chgEl = document.getElementById('selStockChange');
    chgEl.textContent = `${isPos ? '+' : ''}${diffPct}% vs Open`;
    chgEl.className = 'pct-change ' + (isPos ? 'pos' : 'neg');

    MarketCharts.renderPriceChart(stock.history, isPos);

    const ppfBox = document.getElementById('ppfContentBox');
    const tab = st.ppfTab || 'past';
    if (tab === 'past') {
      ppfBox.innerHTML = `<strong>⏪ Past Performance & Stress Behavior</strong><span>${stock.past}</span>`;
    } else if (tab === 'present') {
      ppfBox.innerHTML = `<strong>📍 Present Market & Live Catalyst</strong><span>${stock.present} ${stock.lastNews}</span>`;
    } else {
      ppfBox.innerHTML = `<strong>🔮 Future Scenarios (Educational Simulation)</strong><span>${stock.future}</span>`;
    }

    updateOrderEstimate();
  }

  function stepQty(delta) {
    const inp = document.getElementById('orderQtyInput');
    const cur = Math.max(1, Number(inp.value) || 1);
    inp.value = Math.max(1, cur + delta);
    updateOrderEstimate();
  }

  function updateOrderEstimate() {
    const st = MarketState.get();
    const stock = MarketEngine.getStock(st.selectedSymbol);
    const qty = Math.max(1, Number(document.getElementById('orderQtyInput').value) || 1);
    const held = (st.holdings[stock.symbol] && st.holdings[stock.symbol].qty) || 0;

    document.getElementById('orderEstValue').textContent = MarketState.formatMoney(stock.price * qty);
    document.getElementById('orderHoldingsTag').textContent = `Held: ${held}`;
  }

  function placeOrder(side) {
    const st = MarketState.get();
    const stock = MarketEngine.getStock(st.selectedSymbol);
    const qty = Math.max(1, Number(document.getElementById('orderQtyInput').value) || 1);
    const totalVal = Number((stock.price * qty).toFixed(2));

    if (side === 'BUY') {
      if (!MarketState.spendCash(totalVal)) {
        alert('Insufficient virtual cash! Lower quantity to place this order.');
        return;
      }
      const prev = st.holdings[stock.symbol] || { qty: 0, avgPrice: stock.price, mode: st.tradingMode };
      const newQty = prev.qty + qty;
      const newAvg = ((prev.qty * prev.avgPrice) + totalVal) / newQty;
      st.holdings[stock.symbol] = {
        qty: newQty,
        avgPrice: Number(newAvg.toFixed(2)),
        mode: st.tradingMode
      };
      MarketState.save();
      MarketAudio.buy();
    } else {
      const prev = st.holdings[stock.symbol];
      if (!prev || prev.qty < qty) {
        alert(`You only hold ${prev ? prev.qty : 0} share(s) of ${stock.symbol}.`);
        return;
      }
      const pnl = Number(((stock.price - prev.avgPrice) * qty).toFixed(2));
      st.realizedPnl = Number((st.realizedPnl + pnl).toFixed(2));
      const remQty = prev.qty - qty;
      if (remQty === 0) delete st.holdings[stock.symbol];
      else prev.qty = remQty;

      MarketState.addCash(totalVal);
      MarketState.save();
      MarketAudio.sell();
    }

    syncHeader();
    renderPortfolio();
    updateOrderEstimate();
  }

  function renderPortfolio() {
    const st = MarketState.get();
    const listEl = document.getElementById('portfolioList');
    const keys = Object.keys(st.holdings).filter(k => st.holdings[k] && st.holdings[k].qty > 0);

    let totalUnrealized = 0;

    if (!keys.length) {
      listEl.innerHTML = '<div class="empty-note">No active positions yet. Buy a stock above to start trading!</div>';
    } else {
      listEl.innerHTML = '';
      keys.forEach(sym => {
        const h = st.holdings[sym];
        const stock = MarketEngine.getStock(sym);
        const uPnl = (stock.price - h.avgPrice) * h.qty;
        totalUnrealized += uPnl;
        const isPos = uPnl >= 0;

        const row = document.createElement('div');
        row.className = 'pos-row';
        row.innerHTML = `
          <div>
            <strong>${sym}</strong> <span class="muted-text">(${h.qty} @ ${MarketState.formatMoney(h.avgPrice)} • ${h.mode})</span>
          </div>
          <div class="${isPos ? 'pos' : 'neg'}" style="font-weight:800;">
            ${isPos ? '+' : ''}${MarketState.formatMoney(uPnl)}
          </div>
        `;
        row.onclick = () => {
          st.selectedSymbol = sym;
          st.activeExchange = stock.ex;
          MarketState.save();
          bindExchangeTabs();
          renderWatchlist();
          renderInspector();
        };
        listEl.appendChild(row);
      });
    }

    const pnlChip = document.getElementById('unrealizedPnlChip');
    const combinedPnl = st.realizedPnl + totalUnrealized;
    pnlChip.textContent = `P&L: ${combinedPnl >= 0 ? '+' : ''}${MarketState.formatMoney(combinedPnl)}`;
    pnlChip.className = 'pnl-chip ' + (combinedPnl > 0 ? 'pos' : combinedPnl < 0 ? 'neg' : 'flat');
  }

  function updateWisdomBanner() {
    const el = document.getElementById('marketWisdomText');
    if (el) el.textContent = MarketState.nextWisdom();
  }

  function showCrashAlert(msg) {
    const bar = document.getElementById('newsTickerBar');
    const badge = document.getElementById('tickerBadge');
    const mq = document.getElementById('newsMarquee');
    if (bar) bar.classList.add('crash-alert');
    if (badge) badge.textContent = 'CRASH ALERT';
    if (mq) mq.textContent = msg;
    updateWisdomBanner();
    setTimeout(() => {
      if (bar) bar.classList.remove('crash-alert');
      if (badge) badge.textContent = 'LIVE FEED';
    }, 3600);
  }

  function onMarketTick() {
    syncHeader();
    renderWatchlist();
    renderInspector();
    renderPortfolio();
  }

  function openModal(id) {
    if (id === 'learnModal') switchLearnTab(activeLearnTab);
    document.getElementById(id).classList.add('open');
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('open');
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    toggleSound,
    handleAdminButtonClick,
    submitAdminLogin,
    switchLearnTab,
    setTradingMode,
    squareOffIntraday,
    switchPpfTab,
    stepQty,
    updateOrderEstimate,
    placeOrder,
    showCrashAlert,
    onMarketTick,
    openModal,
    closeModal
  };
})();
