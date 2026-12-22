/**
 * محرك نماذج تعلّم الآلة (ML Models) بدون مكتبات خارجية.
 * منطق رياضي صرف بلا React وبلا استيراد من @/ ليقبل الاختبار المستقل.
 */

export interface DataPoint {
  x: number;
  y: number;
  label: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export type DatasetKind = 'blobs' | 'circles' | 'moons' | 'xor' | 'spiral';
export type ActivationKind = 'tanh' | 'relu' | 'sigmoid';

/** مولّد أرقام شبه عشوائية حتمي (Mulberry32) يعطي قيما في [0, 1). */
export function rng(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u1 = Math.max(1e-12, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function clampCoord(v: number): number {
  return Math.max(-1, Math.min(1, v));
}

/** توليد مجموعات بيانات صناعية ثنائية الأبعاد ببذرة ثابتة. */
export function makeData(
  kind: DatasetKind,
  n: number,
  noise: number,
  seed: number,
  numClasses: 2 | 3 = 2,
): DataPoint[] {
  const count = Math.max(2, Math.floor(n));
  const rand = rng(seed);
  const sigma = Math.max(0, noise);
  const pts: DataPoint[] = [];

  if (kind === 'blobs') {
    const centers: Point2D[] =
      numClasses === 3
        ? [
            { x: -0.52, y: -0.4 },
            { x: 0.52, y: -0.35 },
            { x: 0.0, y: 0.52 },
          ]
        : [
            { x: -0.45, y: -0.35 },
            { x: 0.45, y: 0.35 },
          ];
    for (let i = 0; i < count; i++) {
      const label = i % centers.length;
      const c = centers[label];
      pts.push({
        x: clampCoord(c.x + gaussian(rand) * (0.16 + sigma * 0.4)),
        y: clampCoord(c.y + gaussian(rand) * (0.16 + sigma * 0.4)),
        label,
      });
    }
    return pts;
  }

  if (kind === 'circles') {
    const radii = numClasses === 3 ? [0.24, 0.56, 0.84] : [0.34, 0.78];
    for (let i = 0; i < count; i++) {
      const label = i % radii.length;
      const angle = rand() * Math.PI * 2;
      const r = radii[label] + gaussian(rand) * (0.05 + sigma * 0.25);
      pts.push({
        x: clampCoord(r * Math.cos(angle)),
        y: clampCoord(r * Math.sin(angle)),
        label,
      });
    }
    return pts;
  }

  if (kind === 'moons') {
    for (let i = 0; i < count; i++) {
      const label = i % 2;
      const angle = rand() * Math.PI;
      const baseX = label === 0 ? Math.cos(angle) * 0.55 - 0.2 : 0.2 - Math.cos(angle) * 0.55;
      const baseY = label === 0 ? Math.sin(angle) * 0.52 - 0.08 : -Math.sin(angle) * 0.52 + 0.16;
      pts.push({
        x: clampCoord(baseX + gaussian(rand) * (0.05 + sigma * 0.25)),
        y: clampCoord(baseY + gaussian(rand) * (0.05 + sigma * 0.25)),
        label,
      });
    }
    return pts;
  }

  if (kind === 'xor') {
    const quads: { x: number; y: number; label: number }[] = [
      { x: -0.48, y: -0.48, label: 0 },
      { x: 0.48, y: 0.48, label: 0 },
      { x: -0.48, y: 0.48, label: 1 },
      { x: 0.48, y: -0.48, label: 1 },
    ];
    for (let i = 0; i < count; i++) {
      const q = quads[i % 4];
      pts.push({
        x: clampCoord(q.x + gaussian(rand) * (0.14 + sigma * 0.3)),
        y: clampCoord(q.y + gaussian(rand) * (0.14 + sigma * 0.3)),
        label: q.label,
      });
    }
    return pts;
  }

  // spiral
  const arms = numClasses === 3 ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const label = i % arms;
    const armIndex = Math.floor(i / arms);
    const perArm = Math.max(1, Math.ceil(count / arms));
    const t = (armIndex / perArm) * 0.85 + 0.08;
    const angle = t * Math.PI * 3.2 + (label * Math.PI * 2) / arms;
    const r = t * 0.9;
    pts.push({
      x: clampCoord(r * Math.cos(angle) + gaussian(rand) * (0.03 + sigma * 0.22)),
      y: clampCoord(r * Math.sin(angle) + gaussian(rand) * (0.03 + sigma * 0.22)),
      label,
    });
  }
  return pts;
}

/** تقسيم البيانات إلى تدريب واختبار ببذرة ثابتة. */
export function split<T>(data: readonly T[], ratio: number, seed: number): { train: T[]; test: T[] } {
  const copy = [...data];
  const rand = rng(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  if (copy.length <= 1) return { train: copy, test: [] };
  const clamped = Math.max(0.1, Math.min(0.95, ratio));
  const cut = Math.max(1, Math.min(copy.length - 1, Math.round(copy.length * clamped)));
  return {
    train: copy.slice(0, cut),
    test: copy.slice(cut),
  };
}

/** خوارزمية أقرب k جيران (k-Nearest Neighbors). */
export function knn(train: readonly DataPoint[], k: number) {
  const kSafe = Math.max(1, Math.min(Math.floor(k), Math.max(1, train.length)));
  const numClasses = Math.max(2, train.reduce((m, p) => Math.max(m, p.label + 1), 0));

  const proba = (x: number, y: number): number[] => {
    if (train.length === 0) return Array.from({ length: numClasses }, () => 1 / numClasses);
    const dists = train.map((p) => {
      const dx = p.x - x;
      const dy = p.y - y;
      return { d: dx * dx + dy * dy, label: p.label };
    });
    dists.sort((a, b) => a.d - b.d);
    const counts = new Array<number>(numClasses).fill(0);
    for (let i = 0; i < kSafe; i++) {
      const lbl = dists[i].label;
      if (lbl >= 0 && lbl < numClasses) counts[lbl] += 1;
    }
    return counts.map((c) => c / kSafe);
  };

  const predict = (x: number, y: number): number => {
    const probs = proba(x, y);
    let best = 0;
    for (let i = 1; i < probs.length; i++) {
      if (probs[i] > probs[best]) best = i;
    }
    return best;
  };

  const predictAll = (pts: readonly Point2D[]) => pts.map((p) => predict(p.x, p.y));

  return { k: kSafe, numClasses, predict, proba, predictAll };
}

function softmax(logits: number[]): number[] {
  const maxVal = Math.max(...logits);
  const exps = logits.map((z) => Math.exp(Math.max(-30, Math.min(30, z - maxVal))));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / sum);
}

/** الانحدار اللوجستي (ثنائي أو متعدد الفئات باستخدام Softmax) بتدريب تدريجي. */
export function logisticRegression(
  train: readonly DataPoint[],
  options: { lr?: number; epochs?: number; seed?: number; numClasses?: number } = {},
) {
  const lr = options.lr ?? 0.35;
  const epochs = options.epochs ?? 80;
  const inferred = train.reduce((m, p) => Math.max(m, p.label + 1), 0);
  const numClasses = Math.max(2, options.numClasses ?? inferred);
  const rand = rng(options.seed ?? 42);

  // weights[c] = [wx, wy, b]
  const weights: [number, number, number][] = Array.from({ length: numClasses }, () => [
    (rand() - 0.5) * 0.4,
    (rand() - 0.5) * 0.4,
    0,
  ]);

  const history: { epoch: number; loss: number; accuracy: number }[] = [];

  const proba = (x: number, y: number): number[] => {
    const logits = weights.map(([wx, wy, b]) => wx * x + wy * y + b);
    return softmax(logits);
  };

  const predict = (x: number, y: number): number => {
    const probs = proba(x, y);
    let best = 0;
    for (let i = 1; i < probs.length; i++) {
      if (probs[i] > probs[best]) best = i;
    }
    return best;
  };

  const trainStep = (batch: readonly DataPoint[] = train, rate = lr): { loss: number; accuracy: number } => {
    if (batch.length === 0) return { loss: 0, accuracy: 0 };
    const grad: [number, number, number][] = Array.from({ length: numClasses }, () => [0, 0, 0]);
    let totalLoss = 0;
    let correct = 0;

    for (const p of batch) {
      const probs = proba(p.x, p.y);
      const cls = Math.max(0, Math.min(numClasses - 1, p.label));
      totalLoss += -Math.log(Math.max(1e-9, probs[cls]));
      let pred = 0;
      for (let c = 1; c < numClasses; c++) if (probs[c] > probs[pred]) pred = c;
      if (pred === cls) correct += 1;

      for (let c = 0; c < numClasses; c++) {
        const err = probs[c] - (c === cls ? 1 : 0);
        grad[c][0] += err * p.x;
        grad[c][1] += err * p.y;
        grad[c][2] += err;
      }
    }

    const n = batch.length;
    const reg = 1e-4;
    for (let c = 0; c < numClasses; c++) {
      weights[c][0] -= rate * (grad[c][0] / n + reg * weights[c][0]);
      weights[c][1] -= rate * (grad[c][1] / n + reg * weights[c][1]);
      weights[c][2] -= rate * (grad[c][2] / n);
    }

    const stepResult = { loss: totalLoss / n, accuracy: correct / n };
    history.push({ epoch: history.length + 1, ...stepResult });
    return stepResult;
  };

  for (let e = 0; e < epochs; e++) {
    trainStep(train, lr);
  }

  return {
    numClasses,
    weights,
    history,
    proba,
    predict,
    predictAll: (pts: readonly Point2D[]) => pts.map((p) => predict(p.x, p.y)),
    trainStep,
  };
}

export interface DecisionTreeNode {
  leaf: boolean;
  prediction: number;
  counts: number[];
  feature?: 0 | 1;
  threshold?: number;
  left?: DecisionTreeNode;
  right?: DecisionTreeNode;
}

function giniImpurity(labels: number[], numClasses: number): number {
  if (labels.length === 0) return 0;
  const counts = new Array<number>(numClasses).fill(0);
  for (const l of labels) if (l >= 0 && l < numClasses) counts[l] += 1;
  let sumSq = 0;
  for (const c of counts) {
    const p = c / labels.length;
    sumSq += p * p;
  }
  return 1 - sumSq;
}

/** شجرة القرار الثنائية (Decision Tree CART) بمعيار Gini. */
export function decisionTree(train: readonly DataPoint[], maxDepth: number) {
  const depthLimit = Math.max(0, Math.min(12, Math.floor(maxDepth)));
  const numClasses = Math.max(2, train.reduce((m, p) => Math.max(m, p.label + 1), 0));

  const build = (pts: readonly DataPoint[], depth: number): DecisionTreeNode => {
    const counts = new Array<number>(numClasses).fill(0);
    for (const p of pts) if (p.label >= 0 && p.label < numClasses) counts[p.label] += 1;
    let majority = 0;
    for (let c = 1; c < numClasses; c++) if (counts[c] > counts[majority]) majority = c;

    const pure = counts.filter((c) => c > 0).length <= 1;
    if (pts.length <= 1 || depth >= depthLimit || pure) {
      return { leaf: true, prediction: majority, counts };
    }

    let bestGain = 0;
    let bestFeature: 0 | 1 = 0;
    let bestThreshold = 0;
    let bestLeft: DataPoint[] = [];
    let bestRight: DataPoint[] = [];
    const parentGini = giniImpurity(pts.map((p) => p.label), numClasses);

    for (const feat of [0, 1] as const) {
      const sorted = [...pts].sort((a, b) => (feat === 0 ? a.x - b.x : a.y - b.y));
      for (let i = 0; i < sorted.length - 1; i++) {
        const v1 = feat === 0 ? sorted[i].x : sorted[i].y;
        const v2 = feat === 0 ? sorted[i + 1].x : sorted[i + 1].y;
        if (Math.abs(v2 - v1) < 1e-7) continue;
        const thresh = (v1 + v2) / 2;
        const left = sorted.slice(0, i + 1);
        const right = sorted.slice(i + 1);
        const g =
          (left.length / sorted.length) * giniImpurity(left.map((p) => p.label), numClasses) +
          (right.length / sorted.length) * giniImpurity(right.map((p) => p.label), numClasses);
        const gain = parentGini - g;
        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = feat;
          bestThreshold = thresh;
          bestLeft = left;
          bestRight = right;
        }
      }
    }

    if (bestGain <= 1e-7 || bestLeft.length === 0 || bestRight.length === 0) {
      return { leaf: true, prediction: majority, counts };
    }

    return {
      leaf: false,
      prediction: majority,
      counts,
      feature: bestFeature,
      threshold: bestThreshold,
      left: build(bestLeft, depth + 1),
      right: build(bestRight, depth + 1),
    };
  };

  const root = build(train, 0);

  const predict = (x: number, y: number): number => {
    let node = root;
    while (!node.leaf && node.left && node.right && node.threshold !== undefined) {
      const val = node.feature === 0 ? x : y;
      node = val <= node.threshold ? node.left : node.right;
    }
    return node.prediction;
  };

  const proba = (x: number, y: number): number[] => {
    let node = root;
    while (!node.leaf && node.left && node.right && node.threshold !== undefined) {
      const val = node.feature === 0 ? x : y;
      node = val <= node.threshold ? node.left : node.right;
    }
    const sum = node.counts.reduce((a, b) => a + b, 0) || 1;
    return node.counts.map((c) => c / sum);
  };

  return {
    root,
    maxDepth: depthLimit,
    numClasses,
    predict,
    proba,
    predictAll: (pts: readonly Point2D[]) => pts.map((p) => predict(p.x, p.y)),
  };
}

/** شبكة عصبية متعددة الطبقات (MLP) مع الانتشار العكسي (Back-propagation). */
export interface MlpConfig {
  layers: number[];
  activation?: ActivationKind;
  seed?: number;
}

export function mlp({ layers, activation = 'tanh', seed = 7 }: MlpConfig) {
  if (layers.length < 2) {
    throw new Error('MLP requires at least input and output layers');
  }
  const rand = rng(seed);
  const numLayers = layers.length;

  // weights[l][j][i] = weight from neuron i in layer l to neuron j in layer l+1
  const weights: number[][][] = [];
  const biases: number[][] = [];

  for (let l = 0; l < numLayers - 1; l++) {
    const fanIn = layers[l];
    const fanOut = layers[l + 1];
    const scale = Math.sqrt(2 / (fanIn + fanOut));
    const wMat: number[][] = [];
    const bVec: number[] = [];
    for (let j = 0; j < fanOut; j++) {
      const row: number[] = [];
      for (let i = 0; i < fanIn; i++) {
        row.push(gaussian(rand) * scale);
      }
      wMat.push(row);
      bVec.push(0);
    }
    weights.push(wMat);
    biases.push(bVec);
  }

  const act = (z: number): number => {
    if (activation === 'relu') return z > 0 ? z : 0;
    if (activation === 'sigmoid') return 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
    return Math.tanh(z);
  };

  const actDeriv = (z: number, a: number): number => {
    if (activation === 'relu') return z > 0 ? 1 : 0;
    if (activation === 'sigmoid') return a * (1 - a);
    return 1 - a * a;
  };

  const forward = (input: readonly number[]) => {
    const activations: number[][] = [[...input]];
    const pre: number[][] = [[...input]];

    for (let l = 0; l < weights.length; l++) {
      const prev = activations[l];
      const wMat = weights[l];
      const bVec = biases[l];
      const zVec: number[] = [];
      for (let j = 0; j < wMat.length; j++) {
        let sum = bVec[j];
        for (let i = 0; i < prev.length; i++) {
          sum += wMat[j][i] * prev[i];
        }
        zVec.push(sum);
      }
      pre.push(zVec);

      const isOutput = l === weights.length - 1;
      if (isOutput) {
        if (zVec.length === 1) {
          const p = 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, zVec[0]))));
          activations.push([p]);
        } else {
          activations.push(softmax(zVec));
        }
      } else {
        activations.push(zVec.map(act));
      }
    }

    return { activations, pre, output: activations[activations.length - 1] };
  };

  const proba = (x: number, y: number): number[] => {
    const { output } = forward([x, y]);
    if (output.length === 1) return [1 - output[0], output[0]];
    return output;
  };

  const predict = (x: number, y: number): number => {
    const probs = proba(x, y);
    let best = 0;
    for (let i = 1; i < probs.length; i++) if (probs[i] > probs[best]) best = i;
    return best;
  };

  const trainStep = (batch: readonly DataPoint[], rate: number): { loss: number; accuracy: number } => {
    if (batch.length === 0) return { loss: 0, accuracy: 0 };

    const gradW: number[][][] = weights.map((m) => m.map((row) => row.map(() => 0)));
    const gradB: number[][] = biases.map((b) => b.map(() => 0));

    let totalLoss = 0;
    let correct = 0;
    const outDim = layers[layers.length - 1];

    for (const sample of batch) {
      const { activations, pre, output } = forward([sample.x, sample.y]);

      // Output layer delta (cross-entropy + sigmoid/softmax simplifies cleanly to yHat - y)
      const deltas: number[][] = new Array(weights.length);
      const lastDelta: number[] = [];

      if (outDim === 1) {
        const target = sample.label > 0 ? 1 : 0;
        const p = Math.max(1e-9, Math.min(1 - 1e-9, output[0]));
        totalLoss += -(target * Math.log(p) + (1 - target) * Math.log(1 - p));
        if ((p >= 0.5 ? 1 : 0) === target) correct += 1;
        lastDelta.push(output[0] - target);
      } else {
        const cls = Math.max(0, Math.min(outDim - 1, sample.label));
        totalLoss += -Math.log(Math.max(1e-9, output[cls]));
        let pred = 0;
        for (let c = 1; c < outDim; c++) if (output[c] > output[pred]) pred = c;
        if (pred === cls) correct += 1;
        for (let c = 0; c < outDim; c++) {
          lastDelta.push(output[c] - (c === cls ? 1 : 0));
        }
      }
      deltas[weights.length - 1] = lastDelta;

      // Hidden layers back-propagation
      for (let l = weights.length - 2; l >= 0; l--) {
        const nextW = weights[l + 1];
        const nextDelta = deltas[l + 1];
        const curZ = pre[l + 1];
        const curA = activations[l + 1];
        const curDelta: number[] = [];
        for (let j = 0; j < curA.length; j++) {
          let err = 0;
          for (let k = 0; k < nextDelta.length; k++) {
            err += nextW[k][j] * nextDelta[k];
          }
          curDelta.push(err * actDeriv(curZ[j], curA[j]));
        }
        deltas[l] = curDelta;
      }

      // Accumulate gradients
      for (let l = 0; l < weights.length; l++) {
        const aPrev = activations[l];
        const dCur = deltas[l];
        for (let j = 0; j < dCur.length; j++) {
          gradB[l][j] += dCur[j];
          for (let i = 0; i < aPrev.length; i++) {
            gradW[l][j][i] += dCur[j] * aPrev[i];
          }
        }
      }
    }

    const n = batch.length;
    const l2 = 1e-4;
    for (let l = 0; l < weights.length; l++) {
      for (let j = 0; j < weights[l].length; j++) {
        biases[l][j] -= rate * (gradB[l][j] / n);
        for (let i = 0; i < weights[l][j].length; i++) {
          weights[l][j][i] -= rate * (gradW[l][j][i] / n + l2 * weights[l][j][i]);
        }
      }
    }

    return { loss: totalLoss / n, accuracy: correct / n };
  };

  return {
    layers: [...layers],
    activation,
    weights,
    biases,
    forward,
    proba,
    predict,
    predictAll: (pts: readonly Point2D[]) => pts.map((p) => predict(p.x, p.y)),
    trainStep,
  };
}

/** الانحدار الخطي (Linear Regression) بالنزول الاشتقاقي مع سجل كل حقبة. */
export interface LinearRegressionStep {
  epoch: number;
  w: number;
  b: number;
  mse: number;
}

export function linearRegression(
  points: readonly Point2D[],
  options: { lr?: number; epochs?: number; initialW?: number; initialB?: number } = {},
) {
  const lr = options.lr ?? 0.1;
  const epochs = Math.max(1, Math.floor(options.epochs ?? 60));
  let w = options.initialW ?? 0;
  let b = options.initialB ?? 0;
  let diverged = false;

  const evalMse = (curW: number, curB: number) => {
    if (points.length === 0) return 0;
    let sum = 0;
    for (const p of points) {
      const err = curW * p.x + curB - p.y;
      sum += err * err;
    }
    return sum / points.length;
  };

  const history: LinearRegressionStep[] = [{ epoch: 0, w, b, mse: evalMse(w, b) }];

  for (let e = 1; e <= epochs; e++) {
    if (points.length === 0) break;
    let dw = 0;
    let db = 0;
    for (const p of points) {
      const err = w * p.x + b - p.y;
      dw += (2 / points.length) * err * p.x;
      db += (2 / points.length) * err;
    }
    const nextW = w - lr * dw;
    const nextB = b - lr * db;
    const mse = evalMse(nextW, nextB);

    if (!Number.isFinite(nextW) || !Number.isFinite(nextB) || !Number.isFinite(mse) || mse > 1e6) {
      diverged = true;
      w = Math.max(-1e3, Math.min(1e3, Number.isFinite(nextW) ? nextW : w));
      b = Math.max(-1e3, Math.min(1e3, Number.isFinite(nextB) ? nextB : b));
      history.push({ epoch: e, w, b, mse: Math.min(1e6, Number.isFinite(mse) ? mse : 1e6) });
      break;
    }
    w = nextW;
    b = nextB;
    history.push({ epoch: e, w, b, mse });
  }

  return {
    w,
    b,
    diverged,
    history,
    predict: (x: number) => w * x + b,
  };
}

/** التجميع بخوارزمية k-means مع حفظ جميع الخطوات ومخطط المرفق. */
export interface KMeansStep {
  iter: number;
  centroids: Point2D[];
  assignments: number[];
  inertia: number;
}

export function kmeans(points: readonly Point2D[], k: number, seed: number, maxIter = 20) {
  const kSafe = Math.max(1, Math.min(Math.floor(k), Math.max(1, points.length)));
  if (points.length === 0) {
    return { centroids: [], assignments: [], inertia: 0, steps: [] as KMeansStep[] };
  }
  const rand = rng(seed);
  // Deterministic k-means++ style initialization
  const centroids: Point2D[] = [];
  const firstIdx = Math.floor(rand() * points.length);
  centroids.push({ x: points[firstIdx].x, y: points[firstIdx].y });

  while (centroids.length < kSafe) {
    const dists = points.map((p) => {
      let best = Infinity;
      for (const c of centroids) {
        const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
        if (d < best) best = d;
      }
      return best;
    });
    const total = dists.reduce((a, b) => a + b, 0);
    if (total <= 1e-12) {
      const idx = centroids.length % points.length;
      centroids.push({ x: points[idx].x, y: points[idx].y });
    } else {
      let r = rand() * total;
      let chosen = points.length - 1;
      for (let i = 0; i < dists.length; i++) {
        r -= dists[i];
        if (r <= 0) {
          chosen = i;
          break;
        }
      }
      centroids.push({ x: points[chosen].x, y: points[chosen].y });
    }
  }

  const assignPoints = (curCentroids: readonly Point2D[]) => {
    let inertia = 0;
    const assignments = points.map((p) => {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < curCentroids.length; c++) {
        const d = (p.x - curCentroids[c].x) ** 2 + (p.y - curCentroids[c].y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      inertia += bestD;
      return best;
    });
    return { assignments, inertia };
  };

  const steps: KMeansStep[] = [];
  let curCentroids = centroids.map((c) => ({ ...c }));
  let { assignments, inertia } = assignPoints(curCentroids);
  steps.push({ iter: 0, centroids: curCentroids.map((c) => ({ ...c })), assignments: [...assignments], inertia });

  for (let iter = 1; iter <= maxIter; iter++) {
    const nextCentroids: Point2D[] = [];
    let moved = 0;

    for (let c = 0; c < kSafe; c++) {
      let sx = 0;
      let sy = 0;
      let cnt = 0;
      for (let i = 0; i < points.length; i++) {
        if (assignments[i] === c) {
          sx += points[i].x;
          sy += points[i].y;
          cnt += 1;
        }
      }
      if (cnt > 0) {
        const nx = sx / cnt;
        const ny = sy / cnt;
        moved += Math.hypot(nx - curCentroids[c].x, ny - curCentroids[c].y);
        nextCentroids.push({ x: nx, y: ny });
      } else {
        nextCentroids.push({ ...curCentroids[c] });
      }
    }

    curCentroids = nextCentroids;
    const res = assignPoints(curCentroids);
    assignments = res.assignments;
    inertia = res.inertia;
    steps.push({ iter, centroids: curCentroids.map((c) => ({ ...c })), assignments: [...assignments], inertia });
    if (moved < 1e-4) break;
  }

  return { centroids: curCentroids, assignments, inertia, steps };
}

export function elbowCurve(points: readonly Point2D[], maxK = 6, seed = 11): { k: number; inertia: number }[] {
  const limit = Math.min(maxK, Math.max(1, points.length));
  const out: { k: number; inertia: number }[] = [];
  for (let k = 1; k <= limit; k++) {
    out.push({ k, inertia: kmeans(points, k, seed + k).inertia });
  }
  return out;
}

/** مصفوفة الالتباس (Confusion Matrix): الصفوف = الفعلي، الأعمدة = المتوقَّع. */
export function confusion(actual: readonly number[], predicted: readonly number[]) {
  const n = Math.min(actual.length, predicted.length);
  const labelSet = new Set<number>();
  for (let i = 0; i < n; i++) {
    labelSet.add(actual[i]);
    labelSet.add(predicted[i]);
  }
  if (labelSet.size === 0) {
    return { labels: [0, 1], matrix: [[0, 0], [0, 0]] };
  }
  const labels = Array.from(labelSet).sort((a, b) => a - b);
  const idxMap = new Map(labels.map((l, i) => [l, i]));
  const matrix = labels.map(() => labels.map(() => 0));
  for (let i = 0; i < n; i++) {
    const r = idxMap.get(actual[i]);
    const c = idxMap.get(predicted[i]);
    if (r !== undefined && c !== undefined) matrix[r][c] += 1;
  }
  return { labels, matrix };
}

export interface ClassMetrics {
  label: number;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface ClassificationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  perClass: ClassMetrics[];
}

/** حساب الدقة (Accuracy) والضبط (Precision) والاستدعاء (Recall) وF1 بأمان حتى لو غابت فئة. */
export function metrics(
  actual: readonly number[],
  predicted: readonly number[],
  positiveClass?: number,
): ClassificationMetrics {
  const n = Math.min(actual.length, predicted.length);
  if (n === 0) {
    return { accuracy: 0, precision: 0, recall: 0, f1: 0, perClass: [] };
  }

  let correct = 0;
  for (let i = 0; i < n; i++) if (actual[i] === predicted[i]) correct += 1;
  const accuracy = correct / n;

  const { labels, matrix } = confusion(actual, predicted);
  const perClass: ClassMetrics[] = labels.map((label, idx) => {
    const tp = matrix[idx][idx];
    let rowSum = 0;
    let colSum = 0;
    for (let j = 0; j < labels.length; j++) {
      rowSum += matrix[idx][j];
      colSum += matrix[j][idx];
    }
    const precision = colSum > 0 ? tp / colSum : 0;
    const recall = rowSum > 0 ? tp / rowSum : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    return { label, precision, recall, f1, support: rowSum };
  });

  // For binary classification or explicit positiveClass, report that class; otherwise macro average
  const targetIdx =
    positiveClass !== undefined
      ? perClass.findIndex((c) => c.label === positiveClass)
      : labels.length === 2 && labels.includes(1)
        ? perClass.findIndex((c) => c.label === 1)
        : -1;

  if (targetIdx >= 0) {
    const c = perClass[targetIdx];
    return { accuracy, precision: c.precision, recall: c.recall, f1: c.f1, perClass };
  }

  const k = perClass.length || 1;
  return {
    accuracy,
    precision: perClass.reduce((s, c) => s + c.precision, 0) / k,
    recall: perClass.reduce((s, c) => s + c.recall, 0) / k,
    f1: perClass.reduce((s, c) => s + c.f1, 0) / k,
    perClass,
  };
}

/** شجرة قرار للجداول المخصّصة من بيانات الطالب مع توليد قواعد عربية مقروءة. */
export interface TabularRow {
  id: string;
  features: number[];
  label: string;
}

export interface TabularTreeNode {
  leaf: boolean;
  label: string;
  count: number;
  featureIndex?: number;
  threshold?: number;
  left?: TabularTreeNode;
  right?: TabularTreeNode;
}

export function trainTabularTree(
  rows: readonly TabularRow[],
  featureNames: readonly string[],
  maxDepth = 3,
) {
  const uniqueLabels = Array.from(new Set(rows.map((r) => r.label.trim()).filter(Boolean)));
  const labelToIdx = new Map(uniqueLabels.map((l, i) => [l, i]));
  const numClasses = Math.max(1, uniqueLabels.length);

  const build = (subset: readonly TabularRow[], depth: number): TabularTreeNode => {
    const counts = new Map<string, number>();
    for (const r of subset) counts.set(r.label, (counts.get(r.label) ?? 0) + 1);
    let bestLabel = subset[0]?.label ?? 'غير مصنّف';
    let bestCount = 0;
    for (const [lbl, cnt] of counts.entries()) {
      if (cnt > bestCount) {
        bestCount = cnt;
        bestLabel = lbl;
      }
    }

    if (subset.length <= 1 || depth >= maxDepth || counts.size <= 1) {
      return { leaf: true, label: bestLabel, count: subset.length };
    }

    const parentGini = giniImpurity(
      subset.map((r) => labelToIdx.get(r.label) ?? 0),
      numClasses,
    );
    let bestGain = 0;
    let bestFeat = 0;
    let bestThresh = 0;
    let bestLeft: TabularRow[] = [];
    let bestRight: TabularRow[] = [];

    for (let f = 0; f < featureNames.length; f++) {
      const sorted = [...subset].sort((a, b) => (a.features[f] ?? 0) - (b.features[f] ?? 0));
      for (let i = 0; i < sorted.length - 1; i++) {
        const v1 = sorted[i].features[f] ?? 0;
        const v2 = sorted[i + 1].features[f] ?? 0;
        if (Math.abs(v2 - v1) < 1e-7) continue;
        const thresh = (v1 + v2) / 2;
        const left = sorted.slice(0, i + 1);
        const right = sorted.slice(i + 1);
        const g =
          (left.length / sorted.length) *
            giniImpurity(left.map((r) => labelToIdx.get(r.label) ?? 0), numClasses) +
          (right.length / sorted.length) *
            giniImpurity(right.map((r) => labelToIdx.get(r.label) ?? 0), numClasses);
        const gain = parentGini - g;
        if (gain > bestGain) {
          bestGain = gain;
          bestFeat = f;
          bestThresh = thresh;
          bestLeft = left;
          bestRight = right;
        }
      }
    }

    if (bestGain <= 1e-7 || bestLeft.length === 0 || bestRight.length === 0) {
      return { leaf: true, label: bestLabel, count: subset.length };
    }

    return {
      leaf: false,
      label: bestLabel,
      count: subset.length,
      featureIndex: bestFeat,
      threshold: bestThresh,
      left: build(bestLeft, depth + 1),
      right: build(bestRight, depth + 1),
    };
  };

  const root = build(rows, 0);

  const predict = (features: readonly number[]): { label: string; path: string[] } => {
    let node = root;
    const path: string[] = [];
    while (!node.leaf && node.left && node.right && node.featureIndex !== undefined && node.threshold !== undefined) {
      const fname = featureNames[node.featureIndex] ?? `ميزة ${node.featureIndex + 1}`;
      const val = features[node.featureIndex] ?? 0;
      const t = +node.threshold.toFixed(1);
      if (val <= node.threshold) {
        path.push(`${fname} (${val}) ≤ ${t}`);
        node = node.left;
      } else {
        path.push(`${fname} (${val}) > ${t}`);
        node = node.right;
      }
    }
    return { label: node.label, path };
  };

  const rules: string[] = [];
  const collect = (node: TabularTreeNode, conditions: string[]) => {
    if (node.leaf || node.featureIndex === undefined || node.threshold === undefined || !node.left || !node.right) {
      const condText = conditions.length > 0 ? `إذا كان ${conditions.join(' و')}` : 'في جميع الحالات';
      rules.push(`${condText} ← النتيجة: «${node.label}» (${node.count} عينات).`);
      return;
    }
    const fname = featureNames[node.featureIndex] ?? `ميزة ${node.featureIndex + 1}`;
    const t = +node.threshold.toFixed(1);
    collect(node.left, [...conditions, `${fname} أقل أو يساوي ${t}`]);
    collect(node.right, [...conditions, `${fname} أكبر من ${t}`]);
  };
  collect(root, []);

  return { root, predict, rules };
}
