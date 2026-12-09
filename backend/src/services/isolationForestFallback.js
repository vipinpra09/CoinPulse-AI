const FEATURE_LABELS = {
  abs_change_24h: '24h Price Movement Magnitude (%)',
  percent_change_24h: '24h Price Change (%)',
  percent_change_7d: '7d Price Change (%)',
  vol_mcap_ratio: 'Volume-to-Market-Cap Ratio',
  log_volume_24h: '24h Trading Volume (log1p)',
  volume_change_24h: '24h Volume Change (%)',
};

const FEATURE_KEYS = Object.keys(FEATURE_LABELS);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function safeNum(val) {
  if (val === null || val === undefined) return NaN;
  const n = Number(val);
  return Number.isFinite(n) ? n : NaN;
}

function avgPathLength(n) {
  if (n <= 1) return 0;
  if (n === 2) return 1;
  const euler = 0.5772156649;
  return 2 * (Math.log(n - 1) + euler) - (2 * (n - 1)) / n;
}

function buildTree(points, depth, maxDepth, rng) {
  if (depth >= maxDepth || points.length <= 1) {
    return { size: points.length };
  }
  const dims = points[0].length;
  const featureIdx = Math.floor(rng() * dims);
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const p of points) {
    if (p[featureIdx] < minVal) minVal = p[featureIdx];
    if (p[featureIdx] > maxVal) maxVal = p[featureIdx];
  }
  if (maxVal === minVal) {
    return { size: points.length };
  }
  const splitVal = minVal + rng() * (maxVal - minVal);
  const left = [];
  const right = [];
  for (const p of points) {
    if (p[featureIdx] < splitVal) left.push(p);
    else right.push(p);
  }
  return {
    featureIdx,
    splitVal,
    left: buildTree(left, depth + 1, maxDepth, rng),
    right: buildTree(right, depth + 1, maxDepth, rng),
  };
}

function pathLength(point, node, depth) {
  if (node.size !== undefined) {
    return depth + avgPathLength(node.size);
  }
  if (point[node.featureIdx] < node.splitVal) {
    return pathLength(point, node.left, depth + 1);
  }
  return pathLength(point, node.right, depth + 1);
}

function classifyLabel(unusual, isAnomaly) {
  if (!isAnomaly) return 'Normal market behavior';
  const names = new Set(unusual.map((u) => u.feature));
  const hasVol = names.has('log_volume_24h') || names.has('volume_change_24h');
  const hasPrice =
    names.has('abs_change_24h') || names.has('percent_change_24h') || names.has('percent_change_7d');
  const hasRatio = names.has('vol_mcap_ratio');
  const groups = [hasVol, hasPrice, hasRatio].filter(Boolean).length;

  if (groups >= 2) return 'Multiple unusual indicators';
  if (hasRatio) return 'Unusual volume-to-market-cap ratio';
  if (hasVol) return 'Unusual volume activity';
  if (hasPrice) return 'Unusual price movement';
  return 'Statistical outlier';
}

function buildExplanation(symbol, isAnomaly, unusual, score) {
  if (!isAnomaly) {
    return `${symbol} falls within typical cross-market statistical ranges for this snapshot (Isolation Forest score: ${score.toFixed(3)}).`;
  }
  if (unusual.length === 0) {
    return `${symbol} was flagged as a multivariate statistical outlier by Isolation Forest (score: ${score.toFixed(3)}), indicating an unusual combination of market metrics.`;
  }
  const parts = unusual.slice(0, 3).map((u) => {
    const dirWord = u.direction === 'high' ? 'above' : 'below';
    const zStr = u.zScore !== null ? `${Math.abs(u.zScore).toFixed(1)}σ ${dirWord} peer mean` : dirWord;
    return `${u.label} (${zStr})`;
  });
  return `${symbol} was flagged as a statistical outlier (score: ${score.toFixed(3)}) driven by ${parts.join(', ')}. This reflects unusual observed activity, not a prediction of future price direction.`;
}

export function detectAnomaliesInProcess(assets, contamination = 0.12) {
  const nowIso = new Date().toISOString();

  if (!assets || assets.length === 0) {
    return {
      results: [],
      summary: {
        totalAnalyzed: 0,
        anomalyCount: 0,
        contamination,
        model: 'IsolationForest(n_estimators=100, runtime=nodejs-serverless)',
        methodologyNote: 'No assets provided for analysis.',
        generatedAt: nowIso,
      },
    };
  }

  if (assets.length < 5) {
    return {
      results: assets.map((a) => ({
        symbol: a.symbol,
        name: a.name || a.symbol,
        isAnomaly: false,
        anomalyScore: 0,
        severity: 'normal',
        label: 'Insufficient peer sample',
        explanation: `At least 5 assets are required for cross-sectional Isolation Forest analysis (received ${assets.length}).`,
        unusualFeatures: [],
        timestamp: a.lastUpdated || nowIso,
      })),
      summary: {
        totalAnalyzed: assets.length,
        anomalyCount: 0,
        contamination,
        model: 'IsolationForest (skipped: insufficient sample size)',
        methodologyNote: 'Cross-sectional outlier detection requires at least 5 assets.',
        generatedAt: nowIso,
      },
    };
  }

  const rawRows = assets.map((a) => {
    const marketCap = Math.max(safeNum(a.marketCap) || 0, 0);
    const volume24h = Math.max(safeNum(a.volume24h) || 0, 0);
    const pct24 = safeNum(a.percentChange24h);
    const pct7d = safeNum(a.percentChange7d);
    const volChg = safeNum(a.volumeChange24h);
    const ratio =
      Number.isFinite(safeNum(a.volumeToMarketCapRatio))
        ? Math.max(safeNum(a.volumeToMarketCapRatio), 0)
        : marketCap > 0
          ? volume24h / marketCap
          : 0;

    return {
      symbol: a.symbol,
      name: a.name || a.symbol,
      lastUpdated: a.lastUpdated || nowIso,
      percent_change_24h: pct24,
      abs_change_24h: Number.isFinite(pct24) ? Math.abs(pct24) : NaN,
      percent_change_7d: pct7d,
      vol_mcap_ratio: ratio,
      log_volume_24h: Math.log1p(volume24h),
      volume_change_24h: volChg,
    };
  });

  // Median imputation per feature
  const colMedians = {};
  const colMeans = {};
  const colStds = {};
  const colIqrs = {};

  for (const key of FEATURE_KEYS) {
    const valid = rawRows.map((r) => r[key]).filter((v) => Number.isFinite(v));
    colMedians[key] = median(valid);
  }

  const filledRows = rawRows.map((r) => {
    const copy = { ...r };
    for (const key of FEATURE_KEYS) {
      if (!Number.isFinite(copy[key])) copy[key] = colMedians[key];
    }
    return copy;
  });

  for (const key of FEATURE_KEYS) {
    const vals = filledRows.map((r) => r[key]);
    const sorted = [...vals].sort((a, b) => a - b);
    const q25 = quantile(sorted, 0.25);
    const q75 = quantile(sorted, 0.75);
    colIqrs[key] = q75 - q25 || 1;
    const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
    const variance = vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length;
    colMeans[key] = mean;
    colStds[key] = Math.sqrt(variance) || 0;
  }

  const scaledMatrix = filledRows.map((r) =>
    FEATURE_KEYS.map((k) => (r[k] - colMedians[k]) / colIqrs[k])
  );

  const nTrees = 100;
  const subSampleSize = Math.min(scaledMatrix.length, 256);
  const maxDepth = Math.ceil(Math.log2(subSampleSize));
  const rng = mulberry32(42);
  const trees = [];

  for (let t = 0; t < nTrees; t++) {
    trees.push(buildTree(scaledMatrix, 0, maxDepth, rng));
  }

  const cNorm = avgPathLength(scaledMatrix.length) || 1;
  const scores = scaledMatrix.map((pt) => {
    const avgDepth = trees.reduce((sum, tree) => sum + pathLength(pt, tree, 0), 0) / nTrees;
    return Number(Math.max(0, Math.min(1, 2 ** (-avgDepth / cNorm))).toFixed(4));
  });

  const targetCount = Math.max(1, Math.round(filledRows.length * contamination));
  const sortedIndices = [...scores.keys()].sort((a, b) => scores[b] - scores[a]);
  const anomalyIndexSet = new Set(sortedIndices.slice(0, targetCount));

  const results = filledRows.map((row, idx) => {
    const isAnomaly = anomalyIndexSet.has(idx);
    const anomalyScore = scores[idx];
    const severity = !isAnomaly ? 'normal' : anomalyScore >= 0.62 ? 'high' : 'moderate';

    const unusualFeatures = FEATURE_KEYS.map((key) => {
      const std = colStds[key];
      const zScore = std > 0 ? Number(((row[key] - colMeans[key]) / std).toFixed(2)) : 0;
      return {
        feature: key,
        label: FEATURE_LABELS[key],
        value: Number(row[key].toFixed(6)),
        zScore,
        direction: zScore > 0 ? 'high' : zScore < 0 ? 'low' : 'normal',
      };
    })
      .filter((u) => Math.abs(u.zScore) >= 1.5)
      .sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));

    const label = classifyLabel(unusualFeatures, isAnomaly);
    const explanation = buildExplanation(row.symbol, isAnomaly, unusualFeatures, anomalyScore);

    return {
      symbol: row.symbol,
      name: row.name,
      isAnomaly,
      anomalyScore,
      severity,
      label,
      explanation,
      unusualFeatures,
      timestamp: row.lastUpdated,
    };
  });

  results.sort((a, b) => Number(b.isAnomaly) - Number(a.isAnomaly) || b.anomalyScore - a.anomalyScore);

  return {
    results,
    summary: {
      totalAnalyzed: results.length,
      anomalyCount: targetCount,
      contamination,
      model: 'IsolationForest(n_estimators=100, scaler=RobustScaler, runtime=nodejs-serverless)',
      methodologyNote:
        'Isolation Forest identifies cross-sectional statistical outliers across price movement, trading volume, and volume-to-market-cap ratio. Feature explanations use z-score deviations from the peer group mean. Outliers do not predict future price direction.',
      generatedAt: nowIso,
    },
  };
}
