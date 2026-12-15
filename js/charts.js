const MarketCharts = (() => {
  function renderPriceChart(history, isPositive) {
    const lineEl = document.getElementById('chartLinePath');
    const areaEl = document.getElementById('chartAreaPath');
    const svgEl = document.getElementById('priceChartSvg');
    if (!lineEl || !areaEl || !svgEl || !Array.isArray(history) || history.length < 2) return;

    const width = 420;
    const height = 150;
    const padX = 10;
    const padY = 14;

    const minVal = Math.min(...history);
    const maxVal = Math.max(...history);
    const span = maxVal - minVal || 1;

    const points = history.map((val, idx) => {
      const x = padX + (idx / (history.length - 1)) * (width - padX * 2);
      const norm = (val - minVal) / span;
      const y = height - padY - norm * (height - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    lineEl.setAttribute('points', points.join(' '));
    const strokeColor = isPositive ? '#38ef7d' : '#ff6b6b';
    lineEl.setAttribute('stroke', strokeColor);

    const firstPt = points[0].split(',');
    const lastPt = points[points.length - 1].split(',');
    const areaD = `M ${firstPt[0]},${height - padY} L ${points.join(' L ')} L ${lastPt[0]},${height - padY} Z`;
    areaEl.setAttribute('d', areaD);
    areaEl.setAttribute('fill', isPositive ? 'rgba(56, 239, 125, 0.22)' : 'rgba(255, 107, 107, 0.22)');
  }

  return { renderPriceChart };
})();