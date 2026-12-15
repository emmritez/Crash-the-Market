const MarketState = (() => {
  const STORAGE_KEY = 'crash_the_market_v1';

  const WISDOM_TIPS = [
    'Never put 100% of your capital into one volatile stock—diversification cushions sudden market crashes.',
    'Intraday trading thrives on discipline: set clear profit targets and cut losses early before session close.',
    'Sudden breaking news or macro shocks can trigger sharp drawdowns—check "Present" catalysts before buying.',
    'Past rally or past crash shows how a stock behaves under stress, not a guarantee of future returns.',
    'Keep cash reserves ready during market panics—disciplined buyers often find value after steep drops.'
  ];

  const defaultState = () => ({
    isAdmin: false,
    adminCash: 9999999999,
    cash: 100000,
    holdings: {}, // { [symbol]: { qty, avgPrice, mode } }
    realizedPnl: 0,
    soundEnabled: true,
    tradingMode: 'delivery', // 'delivery' | 'intraday'
    activeExchange: 'IN',
    selectedSymbol: 'RELI-IN',
    ppfTab: 'past',
    wisdomIndex: 0
  });

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return { ...defaultState(), ...JSON.parse(raw) };
    } catch (_) {
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function getEffectiveCash() {
    return state.isAdmin ? state.adminCash : state.cash;
  }

  function formatCashDisplay() {
    if (state.isAdmin) return '₹∞ (Admin)';
    return '₹' + Number(state.cash).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  function formatMoney(num) {
    return '₹' + Number(num || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function spendCash(amount) {
    if (state.isAdmin) return true;
    if (state.cash < amount) return false;
    state.cash = Number((state.cash - amount).toFixed(2));
    save();
    return true;
  }

  function addCash(amount) {
    if (state.isAdmin) {
      save();
      return;
    }
    state.cash = Number((state.cash + amount).toFixed(2));
    save();
  }

  function toggleAdmin() {
    state.isAdmin = !state.isAdmin;
    if (state.isAdmin && !state.adminCash) {
      state.adminCash = 9999999999;
    }
    save();
    return state.isAdmin;
  }

  function nextWisdom() {
    state.wisdomIndex = (state.wisdomIndex + 1) % WISDOM_TIPS.length;
    save();
    return WISDOM_TIPS[state.wisdomIndex];
  }

  return {
    get: () => state,
    save,
    getEffectiveCash,
    formatCashDisplay,
    formatMoney,
    spendCash,
    addCash,
    toggleAdmin,
    nextWisdom,
    WISDOM_TIPS
  };
})();