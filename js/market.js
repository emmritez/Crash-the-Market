const MarketEngine = (() => {
  const EXCHANGES = {
    IN:       { label: '🇮🇳 India (NSE / BSE)', mood: 'BULLISH' },
    NASDAQ:   { label: '🇺🇸 Nasdaq (US Tech)', mood: 'VOLATILE' },
    NYSE:     { label: '🗽 NYSE (Global Bluechip)', mood: 'STEADY' },
    SSE:      { label: '🇨🇳 Shanghai (SSE)', mood: 'MIXED' },
    JPX:      { label: '🇯🇵 JPX Tokyo', mood: 'STEADY' },
    EURONEXT: { label: '🇪🇺 Euronext (Europe)', mood: 'BULLISH' }
  };

  const INITIAL_STOCKS = [
    // India (NSE / BSE)
    {
      symbol: 'RELI-IN', ex: 'IN', name: 'Reliance Energy & Retail', sector: 'Energy',
      price: 2940, open: 2900, vol: 0.016,
      past: 'Historically resilient during regional slowdowns with strong retail & energy cash flows; faced sharp pullbacks during global rate spikes.',
      present: 'Trading with steady volume as domestic demand and telecom/energy catalysts stay active.',
      future: 'Bull Case: Strong consumer & energy margins lift momentum. Crash Case: Global risk-off or commodity sell-off pulls index lower. Key Risk: Capex cycle & macro sentiment.'
    },
    {
      symbol: 'TCS-IN', ex: 'IN', name: 'Tata Digital Systems', sector: 'IT Services',
      price: 3890, open: 3860, vol: 0.013,
      past: 'Known for lower drawdowns than high-beta tech during corrections, recovering steadily after global enterprise spending pauses.',
      present: 'Watch global tech budget commentary and currency shifts driving short-term swings.',
      future: 'Bull Case: Enterprise cloud/AI deal wins accelerate. Crash Case: US/EU tech spending freeze sparks sector sell-off. Key Risk: Global client budgets.'
    },
    {
      symbol: 'HDFC-IN', ex: 'IN', name: 'HDFC Royal Bank', sector: 'Banking',
      price: 1680, open: 1665, vol: 0.015,
      past: 'Core banking leader that reacts closely to interest rate cycles and liquidity shifts during market corrections.',
      present: 'Credit growth and margin expectations keep institutional traders active.',
      future: 'Bull Case: Loan growth & stable asset quality drive re-rating. Crash Case: Liquidity crunch or rate shock pressures financials. Key Risk: Credit & rate cycles.'
    },
    // Nasdaq
    {
      symbol: 'NVDA-NQ', ex: 'NASDAQ', name: 'Apex AI Compute', sector: 'Semiconductors',
      price: 1420, open: 1390, vol: 0.028,
      past: 'High-beta leader with massive rally phases followed by steep 20–35% corrections when expectations run hot.',
      present: 'High intraday swings driven by AI data-center demand and valuation sensitivity.',
      future: 'Bull Case: Next-gen chip demand surges further. Crash Case: Valuation reset or supply/order slowdown triggers sharp drop. Key Risk: High volatility & hype cycles.'
    },
    {
      symbol: 'AAPL-NQ', ex: 'NASDAQ', name: 'Cupertino Smart Devices', sector: 'Consumer Tech',
      price: 2240, open: 2215, vol: 0.015,
      past: 'Strong brand loyalty and buybacks cushion long-term trends, though hardware cycles cause periodic pullbacks.',
      present: 'Services growth and ecosystem stickiness balance mixed device headlines.',
      future: 'Bull Case: Upgrade cycle & services expansion lift shares. Crash Case: Consumer slowdown or regulatory headwinds weigh. Key Risk: Hardware demand.'
    },
    // NYSE
    {
      symbol: 'JPM-NY', ex: 'NYSE', name: 'Manhattan Global Bank', sector: 'Banking',
      price: 2110, open: 2095, vol: 0.014,
      past: 'Often acts as a barometer during banking stress and credit cycles, rebounding strongly when macro fear cools.',
      present: 'Market watches yield curve, trading revenue, and loan-loss provisions.',
      future: 'Bull Case: Capital markets & lending stay robust. Crash Case: Credit stress or recession fears hit bank stocks. Key Risk: Macro credit cycle.'
    },
    {
      symbol: 'XOM-NY', ex: 'NYSE', name: 'Titan Crude & Refining', sector: 'Oil & Gas',
      price: 1180, open: 1192, vol: 0.018,
      past: 'Moves tightly with crude oil supply shocks and geopolitical tensions, often diverging from tech stocks.',
      present: 'Energy supply balance and refining spreads drive current price action.',
      future: 'Bull Case: Tight supply & higher crude boost cash flows. Crash Case: Global growth slump cuts energy demand. Key Risk: Commodity price swings.'
    },
    // Shanghai (SSE)
    {
      symbol: 'KWE-SH', ex: 'SSE', name: 'Dragon Heritage Spirits', sector: 'Consumer',
      price: 1750, open: 1730, vol: 0.019,
      past: 'Classic domestic consumption bellwether experiencing sharp stimulus rallies and policy-driven pullbacks.',
      present: 'Domestic retail sentiment and policy signals guide session direction.',
      future: 'Bull Case: Stimulus boosts domestic spending. Crash Case: Weak consumer confidence triggers markdowns. Key Risk: Policy & demand shifts.'
    },
    // JPX Tokyo
    {
      symbol: 'TM-JP', ex: 'JPX', name: 'Nippon Hybrid Motors', sector: 'Automobiles',
      price: 2640, open: 2610, vol: 0.016,
      past: 'Sensitive to yen movement and export demand, showing steady recovery after supply-chain bottlenecks.',
      present: 'Export competitiveness and hybrid/EV mix shape daily moves.',
      future: 'Bull Case: Favorable FX & hybrid demand expand margins. Crash Case: Currency surge or global auto slowdown hurts exports. Key Risk: FX & supply chain.'
    },
    // Euronext
    {
      symbol: 'ASML-EU', ex: 'EURONEXT', name: 'Dutch Lithography Systems', sector: 'Chip Equipment',
      price: 7450, open: 7380, vol: 0.025,
      past: 'High-value capital equipment stock that sees big expansion waves and sharp cyclical order slowdowns.',
      present: 'Global fab expansion plans and export rules drive active trading.',
      future: 'Bull Case: Foundry capex accelerates globally. Crash Case: Order delays or trade restrictions trigger sharp sell-off. Key Risk: Cyclical capex.'
    }
  ];

  let stocks = INITIAL_STOCKS.map(s => ({
    ...s,
    history: [
      Number((s.price * 0.96).toFixed(2)),
      Number((s.price * 0.975).toFixed(2)),
      Number((s.price * 0.97).toFixed(2)),
      Number((s.price * 0.99).toFixed(2)),
      Number((s.price * 0.985).toFixed(2)),
      s.price
    ],
    lastNews: `${s.name} (${s.ex}) trading actively in ${s.sector}.`
  }));

  let latestHeadline = 'Welcome to Crash the Market! Switch exchanges, inspect Past/Present/Future, or test a Crash.';
  let crashActive = false;

  function tickPrices(multiplierBoost = 1) {
    const mode = MarketState.get().tradingMode;
    const modeFactor = mode === 'intraday' ? 1.55 : 1.0;

    stocks.forEach(st => {
      const drift = (Math.random() - 0.485) * st.vol * modeFactor * multiplierBoost;
      const nextPx = Math.max(25, Number((st.price * (1 + drift)).toFixed(2)));
      st.price = nextPx;
      st.history.push(nextPx);
      if (st.history.length > 40) st.history.shift();
    });

    if (typeof App !== 'undefined') App.onMarketTick();
  }

  function triggerCrashEvent() {
    crashActive = true;
    stocks.forEach(st => {
      const drop = 0.05 + Math.random() * 0.11; // 5% to 16% sudden drop
      const nextPx = Math.max(20, Number((st.price * (1 - drop)).toFixed(2)));
      st.price = nextPx;
      st.history.push(nextPx);
      if (st.history.length > 40) st.history.shift();
      st.lastNews = `CRASH SHOCK: ${st.symbol} dropped ${(drop * 100).toFixed(1)}% during sudden market sell-off!`;
    });

    latestHeadline = '🚨 MARKET CRASH ALERT! Sudden risk-off shock hit global & Indian stocks—watch volatility and manage risk!';
    MarketAudio.crash();
    if (typeof App !== 'undefined') {
      App.showCrashAlert(latestHeadline);
      App.onMarketTick();
    }
    setTimeout(() => { crashActive = false; }, 3500);
  }

  function getStocksByExchange(ex) {
    return stocks.filter(s => s.ex === ex);
  }

  function getStock(symbol) {
    return stocks.find(s => s.symbol === symbol) || stocks[0];
  }

  return {
    EXCHANGES,
    getAllStocks: () => stocks,
    getStocksByExchange,
    getStock,
    tickPrices,
    triggerCrashEvent,
    getHeadline: () => latestHeadline,
    isCrashActive: () => crashActive
  };
})();