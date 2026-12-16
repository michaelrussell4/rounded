/**
 * Rounded — 7-Point Da Vinci Compass (Heptagon SVG Radar)
 * Renders breadth & depth across the Seven Arts with subtle classical drafting geometry.
 */
window.RoundedRadar = (function () {
  function polarToCartesian(cx, cy, r, angleRad) {
    return {
      x: cx + r * Math.cos(angleRad),
      y: cy + r * Math.sin(angleRad)
    };
  }

  function render(pillars, pillarScores) {
    const size = 380;
    const cx = size / 2;
    const cy = size / 2;
    const maxR = 122;
    const n = pillars.length;
    const levels = 4; // Apprentice, Journeyman, Craftsman, Master

    // Outer subtle Vitruvian drafting circles
    let svg = `<svg class="compass-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Seven Arts Mastery Compass">`;
    svg += `<defs>
      <radialGradient id="compassFill" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#a67f38" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#3b4f3a" stop-opacity="0.48" />
      </radialGradient>
    </defs>`;

    // Outer reference ring & subtle degree ticks
    svg += `<circle cx="${cx}" cy="${cy}" r="${maxR + 14}" fill="none" stroke="#d7cebe" stroke-width="1" stroke-dasharray="3 4" />`;
    svg += `<circle cx="${cx}" cy="${cy}" r="${maxR + 18}" fill="none" stroke="#c8a258" stroke-opacity="0.35" stroke-width="0.75" />`;

    // Concentric heptagon rings (tiers 1..4)
    for (let lvl = 1; lvl <= levels; lvl++) {
      const r = (maxR / levels) * lvl;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
        const p = polarToCartesian(cx, cy, r, angle);
        pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      svg += `<polygon points="${pts.join(" ")}" fill="${lvl % 2 === 0 ? "rgba(59,79,58,0.03)" : "none"}" stroke="${lvl === levels ? "#bfb39d" : "#ddd4c5"}" stroke-width="${lvl === levels ? 1.25 : 0.9}" />`;
    }

    // Spokes & Labels
    const dataPoints = [];
    for (let i = 0; i < n; i++) {
      const pillar = pillars[i];
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const outer = polarToCartesian(cx, cy, maxR, angle);
      const labelPos = polarToCartesian(cx, cy, maxR + 34, angle);

      svg += `<line x1="${cx}" y1="${cy}" x2="${outer.x.toFixed(1)}" y2="${outer.y.toFixed(1)}" stroke="#d7cebe" stroke-width="1" />`;

      // Value 0..100 mapped onto radius (minimum tiny hub so polygon is always visible)
      const pct = Math.max(0, Math.min(100, pillarScores[pillar.id] || 0));
      const valR = Math.max(8, (pct / 100) * maxR);
      const dp = polarToCartesian(cx, cy, valR, angle);
      dataPoints.push(dp);

      const anchor =
        Math.abs(labelPos.x - cx) < 12 ? "middle" : labelPos.x > cx ? "start" : "end";

      svg += `<text x="${labelPos.x.toFixed(1)}" y="${(labelPos.y - 2).toFixed(1)}" text-anchor="${anchor}" fill="#1e231e" font-family="EB Garamond, Georgia, serif" font-size="13.5" font-weight="600">${pillar.shortName}</text>`;
      svg += `<text x="${labelPos.x.toFixed(1)}" y="${(labelPos.y + 12).toFixed(1)}" text-anchor="${anchor}" fill="#6c7269" font-family="JetBrains Mono, monospace" font-size="10">${Math.round(pct)}%</text>`;
    }

    // Filled mastery polygon
    const polyPts = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    svg += `<polygon points="${polyPts}" fill="url(#compassFill)" stroke="#3b4f3a" stroke-width="2" stroke-linejoin="round" />`;

    // Brass vertex dots
    for (const p of dataPoints) {
      svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#fbf8f2" stroke="#a67f38" stroke-width="2" />`;
    }

    // Center compass rose hub
    svg += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="#a67f38" />`;
    svg += `</svg>`;
    return svg;
  }

  return { render };
})();
