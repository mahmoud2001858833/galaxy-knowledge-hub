/**
 * Shared English verbs dataset (108 irregular + 24 regular = 132 verbs).
 * Pure TypeScript module — no React imports, no path aliases.
 */

export interface VerbEntry {
  base: string;
  past: string;
  pp: string;
  ing: string;
  s: string;
  ar: string;
  irregular: boolean;
}

export const VERBS: VerbEntry[] = [
  // ── Irregular verbs (108) ─────────────────────────────────────────────
  { base: 'arise', past: 'arose', pp: 'arisen', ing: 'arising', s: 'arises', ar: 'ينشأ / يظهر', irregular: true },
  { base: 'awake', past: 'awoke', pp: 'awoken', ing: 'awaking', s: 'awakes', ar: 'يستيقظ', irregular: true },
  { base: 'be', past: 'was/were', pp: 'been', ing: 'being', s: 'is', ar: 'يكون', irregular: true },
  { base: 'bear', past: 'bore', pp: 'borne', ing: 'bearing', s: 'bears', ar: 'يتحمّل', irregular: true },
  { base: 'beat', past: 'beat', pp: 'beaten', ing: 'beating', s: 'beats', ar: 'يهزم / يضرب', irregular: true },
  { base: 'become', past: 'became', pp: 'become', ing: 'becoming', s: 'becomes', ar: 'يصبح', irregular: true },
  { base: 'begin', past: 'began', pp: 'begun', ing: 'beginning', s: 'begins', ar: 'يبدأ', irregular: true },
  { base: 'bend', past: 'bent', pp: 'bent', ing: 'bending', s: 'bends', ar: 'يثني', irregular: true },
  { base: 'bet', past: 'bet', pp: 'bet', ing: 'betting', s: 'bets', ar: 'يراهن', irregular: true },
  { base: 'bind', past: 'bound', pp: 'bound', ing: 'binding', s: 'binds', ar: 'يربط / يقيّد', irregular: true },
  { base: 'bite', past: 'bit', pp: 'bitten', ing: 'biting', s: 'bites', ar: 'يعضّ', irregular: true },
  { base: 'bleed', past: 'bled', pp: 'bled', ing: 'bleeding', s: 'bleeds', ar: 'ينزف', irregular: true },
  { base: 'blow', past: 'blew', pp: 'blown', ing: 'blowing', s: 'blows', ar: 'ينفخ / تهبّ', irregular: true },
  { base: 'break', past: 'broke', pp: 'broken', ing: 'breaking', s: 'breaks', ar: 'يكسر', irregular: true },
  { base: 'breed', past: 'bred', pp: 'bred', ing: 'breeding', s: 'breeds', ar: 'يربّي / يتكاثر', irregular: true },
  { base: 'bring', past: 'brought', pp: 'brought', ing: 'bringing', s: 'brings', ar: 'يجلب / يحضر', irregular: true },
  { base: 'broadcast', past: 'broadcast', pp: 'broadcast', ing: 'broadcasting', s: 'broadcasts', ar: 'يبثّ / يذيع', irregular: true },
  { base: 'build', past: 'built', pp: 'built', ing: 'building', s: 'builds', ar: 'يبني', irregular: true },
  { base: 'burst', past: 'burst', pp: 'burst', ing: 'bursting', s: 'bursts', ar: 'ينفجر', irregular: true },
  { base: 'buy', past: 'bought', pp: 'bought', ing: 'buying', s: 'buys', ar: 'يشتري', irregular: true },
  { base: 'catch', past: 'caught', pp: 'caught', ing: 'catching', s: 'catches', ar: 'يمسك', irregular: true },
  { base: 'choose', past: 'chose', pp: 'chosen', ing: 'choosing', s: 'chooses', ar: 'يختار', irregular: true },
  { base: 'cling', past: 'clung', pp: 'clung', ing: 'clinging', s: 'clings', ar: 'يتشبّث', irregular: true },
  { base: 'come', past: 'came', pp: 'come', ing: 'coming', s: 'comes', ar: 'يأتي', irregular: true },
  { base: 'cost', past: 'cost', pp: 'cost', ing: 'costing', s: 'costs', ar: 'يكلّف', irregular: true },
  { base: 'creep', past: 'crept', pp: 'crept', ing: 'creeping', s: 'creeps', ar: 'يزحف', irregular: true },
  { base: 'cut', past: 'cut', pp: 'cut', ing: 'cutting', s: 'cuts', ar: 'يقطع / يقصّ', irregular: true },
  { base: 'deal', past: 'dealt', pp: 'dealt', ing: 'dealing', s: 'deals', ar: 'يتعامل', irregular: true },
  { base: 'dig', past: 'dug', pp: 'dug', ing: 'digging', s: 'digs', ar: 'يحفر', irregular: true },
  { base: 'do', past: 'did', pp: 'done', ing: 'doing', s: 'does', ar: 'يفعل', irregular: true },
  { base: 'draw', past: 'drew', pp: 'drawn', ing: 'drawing', s: 'draws', ar: 'يرسم / يسحب', irregular: true },
  { base: 'drink', past: 'drank', pp: 'drunk', ing: 'drinking', s: 'drinks', ar: 'يشرب', irregular: true },
  { base: 'drive', past: 'drove', pp: 'driven', ing: 'driving', s: 'drives', ar: 'يقود', irregular: true },
  { base: 'eat', past: 'ate', pp: 'eaten', ing: 'eating', s: 'eats', ar: 'يأكل', irregular: true },
  { base: 'fall', past: 'fell', pp: 'fallen', ing: 'falling', s: 'falls', ar: 'يسقط', irregular: true },
  { base: 'feed', past: 'fed', pp: 'fed', ing: 'feeding', s: 'feeds', ar: 'يطعم', irregular: true },
  { base: 'feel', past: 'felt', pp: 'felt', ing: 'feeling', s: 'feels', ar: 'يشعر', irregular: true },
  { base: 'fight', past: 'fought', pp: 'fought', ing: 'fighting', s: 'fights', ar: 'يقاتل / يكافح', irregular: true },
  { base: 'find', past: 'found', pp: 'found', ing: 'finding', s: 'finds', ar: 'يجد', irregular: true },
  { base: 'flee', past: 'fled', pp: 'fled', ing: 'fleeing', s: 'flees', ar: 'يفرّ / يهرب', irregular: true },
  { base: 'fly', past: 'flew', pp: 'flown', ing: 'flying', s: 'flies', ar: 'يطير', irregular: true },
  { base: 'forbid', past: 'forbade', pp: 'forbidden', ing: 'forbidding', s: 'forbids', ar: 'يمنع / يحرّم', irregular: true },
  { base: 'forget', past: 'forgot', pp: 'forgotten', ing: 'forgetting', s: 'forgets', ar: 'ينسى', irregular: true },
  { base: 'forgive', past: 'forgave', pp: 'forgiven', ing: 'forgiving', s: 'forgives', ar: 'يسامح', irregular: true },
  { base: 'freeze', past: 'froze', pp: 'frozen', ing: 'freezing', s: 'freezes', ar: 'يتجمّد', irregular: true },
  { base: 'get', past: 'got', pp: 'got', ing: 'getting', s: 'gets', ar: 'يحصل على', irregular: true },
  { base: 'give', past: 'gave', pp: 'given', ing: 'giving', s: 'gives', ar: 'يعطي', irregular: true },
  { base: 'go', past: 'went', pp: 'gone', ing: 'going', s: 'goes', ar: 'يذهب', irregular: true },
  { base: 'grind', past: 'ground', pp: 'ground', ing: 'grinding', s: 'grinds', ar: 'يطحن', irregular: true },
  { base: 'grow', past: 'grew', pp: 'grown', ing: 'growing', s: 'grows', ar: 'ينمو / يزرع', irregular: true },
  { base: 'hang', past: 'hung', pp: 'hung', ing: 'hanging', s: 'hangs', ar: 'يعلّق', irregular: true },
  { base: 'have', past: 'had', pp: 'had', ing: 'having', s: 'has', ar: 'يملك / يتناول', irregular: true },
  { base: 'hear', past: 'heard', pp: 'heard', ing: 'hearing', s: 'hears', ar: 'يسمع', irregular: true },
  { base: 'hide', past: 'hid', pp: 'hidden', ing: 'hiding', s: 'hides', ar: 'يخفي / يختبئ', irregular: true },
  { base: 'hit', past: 'hit', pp: 'hit', ing: 'hitting', s: 'hits', ar: 'يضرب', irregular: true },
  { base: 'hold', past: 'held', pp: 'held', ing: 'holding', s: 'holds', ar: 'يمسك / يعقد', irregular: true },
  { base: 'hurt', past: 'hurt', pp: 'hurt', ing: 'hurting', s: 'hurts', ar: 'يؤذي / يؤلم', irregular: true },
  { base: 'keep', past: 'kept', pp: 'kept', ing: 'keeping', s: 'keeps', ar: 'يحفظ / يبقي', irregular: true },
  { base: 'kneel', past: 'knelt', pp: 'knelt', ing: 'kneeling', s: 'kneels', ar: 'يركع / يجثو', irregular: true },
  { base: 'know', past: 'knew', pp: 'known', ing: 'knowing', s: 'knows', ar: 'يعرف', irregular: true },
  { base: 'lay', past: 'laid', pp: 'laid', ing: 'laying', s: 'lays', ar: 'يضع', irregular: true },
  { base: 'lead', past: 'led', pp: 'led', ing: 'leading', s: 'leads', ar: 'يقود / يرشد', irregular: true },
  { base: 'leave', past: 'left', pp: 'left', ing: 'leaving', s: 'leaves', ar: 'يغادر / يترك', irregular: true },
  { base: 'lend', past: 'lent', pp: 'lent', ing: 'lending', s: 'lends', ar: 'يقرض / يعير', irregular: true },
  { base: 'let', past: 'let', pp: 'let', ing: 'letting', s: 'lets', ar: 'يسمح / يدع', irregular: true },
  { base: 'lie', past: 'lay', pp: 'lain', ing: 'lying', s: 'lies', ar: 'يستلقي', irregular: true },
  { base: 'light', past: 'lit', pp: 'lit', ing: 'lighting', s: 'lights', ar: 'يشعل / يضيء', irregular: true },
  { base: 'lose', past: 'lost', pp: 'lost', ing: 'losing', s: 'loses', ar: 'يفقد / يخسر', irregular: true },
  { base: 'make', past: 'made', pp: 'made', ing: 'making', s: 'makes', ar: 'يصنع', irregular: true },
  { base: 'mean', past: 'meant', pp: 'meant', ing: 'meaning', s: 'means', ar: 'يعني / يقصد', irregular: true },
  { base: 'meet', past: 'met', pp: 'met', ing: 'meeting', s: 'meets', ar: 'يقابل', irregular: true },
  { base: 'mistake', past: 'mistook', pp: 'mistaken', ing: 'mistaking', s: 'mistakes', ar: 'يخطئ في التمييز', irregular: true },
  { base: 'overcome', past: 'overcame', pp: 'overcome', ing: 'overcoming', s: 'overcomes', ar: 'يتغلّب على', irregular: true },
  { base: 'pay', past: 'paid', pp: 'paid', ing: 'paying', s: 'pays', ar: 'يدفع مالاً', irregular: true },
  { base: 'put', past: 'put', pp: 'put', ing: 'putting', s: 'puts', ar: 'يضع', irregular: true },
  { base: 'quit', past: 'quit', pp: 'quit', ing: 'quitting', s: 'quits', ar: 'يقلع عن / يترك', irregular: true },
  { base: 'read', past: 'read', pp: 'read', ing: 'reading', s: 'reads', ar: 'يقرأ', irregular: true },
  { base: 'ride', past: 'rode', pp: 'ridden', ing: 'riding', s: 'rides', ar: 'يركب', irregular: true },
  { base: 'ring', past: 'rang', pp: 'rung', ing: 'ringing', s: 'rings', ar: 'يرنّ', irregular: true },
  { base: 'rise', past: 'rose', pp: 'risen', ing: 'rising', s: 'rises', ar: 'يرتفع / يشرق', irregular: true },
  { base: 'run', past: 'ran', pp: 'run', ing: 'running', s: 'runs', ar: 'يركض / يدير', irregular: true },
  { base: 'say', past: 'said', pp: 'said', ing: 'saying', s: 'says', ar: 'يقول', irregular: true },
  { base: 'see', past: 'saw', pp: 'seen', ing: 'seeing', s: 'sees', ar: 'يرى', irregular: true },
  { base: 'seek', past: 'sought', pp: 'sought', ing: 'seeking', s: 'seeks', ar: 'يسعى / يبحث', irregular: true },
  { base: 'sell', past: 'sold', pp: 'sold', ing: 'selling', s: 'sells', ar: 'يبيع', irregular: true },
  { base: 'send', past: 'sent', pp: 'sent', ing: 'sending', s: 'sends', ar: 'يرسل', irregular: true },
  { base: 'set', past: 'set', pp: 'set', ing: 'setting', s: 'sets', ar: 'يضبط / يضع', irregular: true },
  { base: 'shake', past: 'shook', pp: 'shaken', ing: 'shaking', s: 'shakes', ar: 'يهزّ / يصافح', irregular: true },
  { base: 'shine', past: 'shone', pp: 'shone', ing: 'shining', s: 'shines', ar: 'يلمع / يشرق', irregular: true },
  { base: 'shoot', past: 'shot', pp: 'shot', ing: 'shooting', s: 'shoots', ar: 'يطلق النار / يصوّر', irregular: true },
  { base: 'show', past: 'showed', pp: 'shown', ing: 'showing', s: 'shows', ar: 'يعرض / يُري', irregular: true },
  { base: 'shrink', past: 'shrank', pp: 'shrunk', ing: 'shrinking', s: 'shrinks', ar: 'ينكمش', irregular: true },
  { base: 'shut', past: 'shut', pp: 'shut', ing: 'shutting', s: 'shuts', ar: 'يغلق', irregular: true },
  { base: 'sing', past: 'sang', pp: 'sung', ing: 'singing', s: 'sings', ar: 'يغنّي', irregular: true },
  { base: 'sink', past: 'sank', pp: 'sunk', ing: 'sinking', s: 'sinks', ar: 'يغرق', irregular: true },
  { base: 'sit', past: 'sat', pp: 'sat', ing: 'sitting', s: 'sits', ar: 'يجلس', irregular: true },
  { base: 'sleep', past: 'slept', pp: 'slept', ing: 'sleeping', s: 'sleeps', ar: 'ينام', irregular: true },
  { base: 'slide', past: 'slid', pp: 'slid', ing: 'sliding', s: 'slides', ar: 'ينزلق', irregular: true },
  { base: 'speak', past: 'spoke', pp: 'spoken', ing: 'speaking', s: 'speaks', ar: 'يتكلّم', irregular: true },
  { base: 'spend', past: 'spent', pp: 'spent', ing: 'spending', s: 'spends', ar: 'ينفق / يقضي وقتاً', irregular: true },
  { base: 'spin', past: 'spun', pp: 'spun', ing: 'spinning', s: 'spins', ar: 'يدور / يغزل', irregular: true },
  { base: 'split', past: 'split', pp: 'split', ing: 'splitting', s: 'splits', ar: 'ينقسم / يشقّ', irregular: true },
  { base: 'spread', past: 'spread', pp: 'spread', ing: 'spreading', s: 'spreads', ar: 'ينتشر / ينشر', irregular: true },
  { base: 'spring', past: 'sprang', pp: 'sprung', ing: 'springing', s: 'springs', ar: 'يقفز / ينبع', irregular: true },
  { base: 'stand', past: 'stood', pp: 'stood', ing: 'standing', s: 'stands', ar: 'يقف', irregular: true },
  { base: 'steal', past: 'stole', pp: 'stolen', ing: 'stealing', s: 'steals', ar: 'يسرق', irregular: true },
  { base: 'stick', past: 'stuck', pp: 'stuck', ing: 'sticking', s: 'sticks', ar: 'يلتصق / يغرس', irregular: true },
  { base: 'sting', past: 'stung', pp: 'stung', ing: 'stinging', s: 'stings', ar: 'يلسع', irregular: true },
  { base: 'strike', past: 'struck', pp: 'struck', ing: 'striking', s: 'strikes', ar: 'يضرب / يصطدم', irregular: true },
  { base: 'swear', past: 'swore', pp: 'sworn', ing: 'swearing', s: 'swears', ar: 'يقسم / يحلف', irregular: true },
  { base: 'sweep', past: 'swept', pp: 'swept', ing: 'sweeping', s: 'sweeps', ar: 'يكنس', irregular: true },
  { base: 'swim', past: 'swam', pp: 'swum', ing: 'swimming', s: 'swims', ar: 'يسبح', irregular: true },
  { base: 'swing', past: 'swung', pp: 'swung', ing: 'swinging', s: 'swings', ar: 'يتأرجح', irregular: true },
  { base: 'take', past: 'took', pp: 'taken', ing: 'taking', s: 'takes', ar: 'يأخذ', irregular: true },
  { base: 'teach', past: 'taught', pp: 'taught', ing: 'teaching', s: 'teaches', ar: 'يعلّم / يدرّس', irregular: true },
  { base: 'tear', past: 'tore', pp: 'torn', ing: 'tearing', s: 'tears', ar: 'يمزّق', irregular: true },
  { base: 'tell', past: 'told', pp: 'told', ing: 'telling', s: 'tells', ar: 'يخبر', irregular: true },
  { base: 'think', past: 'thought', pp: 'thought', ing: 'thinking', s: 'thinks', ar: 'يفكّر / يعتقد', irregular: true },
  { base: 'throw', past: 'threw', pp: 'thrown', ing: 'throwing', s: 'throws', ar: 'يرمي', irregular: true },
  { base: 'understand', past: 'understood', pp: 'understood', ing: 'understanding', s: 'understands', ar: 'يفهم', irregular: true },
  { base: 'wake', past: 'woke', pp: 'woken', ing: 'waking', s: 'wakes', ar: 'يستيقظ / يوقظ', irregular: true },
  { base: 'wear', past: 'wore', pp: 'worn', ing: 'wearing', s: 'wears', ar: 'يرتدي / يلبس', irregular: true },
  { base: 'weave', past: 'wove', pp: 'woven', ing: 'weaving', s: 'weaves', ar: 'ينسج', irregular: true },
  { base: 'weep', past: 'wept', pp: 'wept', ing: 'weeping', s: 'weeps', ar: 'يبكي', irregular: true },
  { base: 'win', past: 'won', pp: 'won', ing: 'winning', s: 'wins', ar: 'يفوز / يربح', irregular: true },
  { base: 'withdraw', past: 'withdrew', pp: 'withdrawn', ing: 'withdrawing', s: 'withdraws', ar: 'ينسحب / يسحب', irregular: true },
  { base: 'write', past: 'wrote', pp: 'written', ing: 'writing', s: 'writes', ar: 'يكتب', irregular: true },

  // ── Regular verbs (24) ────────────────────────────────────────────────
  { base: 'answer', past: 'answered', pp: 'answered', ing: 'answering', s: 'answers', ar: 'يجيب', irregular: false },
  { base: 'ask', past: 'asked', pp: 'asked', ing: 'asking', s: 'asks', ar: 'يسأل / يطلب', irregular: false },
  { base: 'call', past: 'called', pp: 'called', ing: 'calling', s: 'calls', ar: 'يتصل / ينادي', irregular: false },
  { base: 'carry', past: 'carried', pp: 'carried', ing: 'carrying', s: 'carries', ar: 'يحمل', irregular: false },
  { base: 'clean', past: 'cleaned', pp: 'cleaned', ing: 'cleaning', s: 'cleans', ar: 'ينظّف', irregular: false },
  { base: 'close', past: 'closed', pp: 'closed', ing: 'closing', s: 'closes', ar: 'يغلق', irregular: false },
  { base: 'cook', past: 'cooked', pp: 'cooked', ing: 'cooking', s: 'cooks', ar: 'يطبخ', irregular: false },
  { base: 'enjoy', past: 'enjoyed', pp: 'enjoyed', ing: 'enjoying', s: 'enjoys', ar: 'يستمتع', irregular: false },
  { base: 'finish', past: 'finished', pp: 'finished', ing: 'finishing', s: 'finishes', ar: 'ينهي', irregular: false },
  { base: 'fix', past: 'fixed', pp: 'fixed', ing: 'fixing', s: 'fixes', ar: 'يصلح', irregular: false },
  { base: 'help', past: 'helped', pp: 'helped', ing: 'helping', s: 'helps', ar: 'يساعد', irregular: false },
  { base: 'listen', past: 'listened', pp: 'listened', ing: 'listening', s: 'listens', ar: 'يستمع', irregular: false },
  { base: 'live', past: 'lived', pp: 'lived', ing: 'living', s: 'lives', ar: 'يعيش', irregular: false },
  { base: 'open', past: 'opened', pp: 'opened', ing: 'opening', s: 'opens', ar: 'يفتح', irregular: false },
  { base: 'paint', past: 'painted', pp: 'painted', ing: 'painting', s: 'paints', ar: 'يرسم / يدهن', irregular: false },
  { base: 'plan', past: 'planned', pp: 'planned', ing: 'planning', s: 'plans', ar: 'يخطّط', irregular: false },
  { base: 'plant', past: 'planted', pp: 'planted', ing: 'planting', s: 'plants', ar: 'يزرع', irregular: false },
  { base: 'play', past: 'played', pp: 'played', ing: 'playing', s: 'plays', ar: 'يلعب', irregular: false },
  { base: 'repair', past: 'repaired', pp: 'repaired', ing: 'repairing', s: 'repairs', ar: 'يصلح / يرمّم', irregular: false },
  { base: 'start', past: 'started', pp: 'started', ing: 'starting', s: 'starts', ar: 'يبدأ', irregular: false },
  { base: 'stop', past: 'stopped', pp: 'stopped', ing: 'stopping', s: 'stops', ar: 'يتوقف', irregular: false },
  { base: 'study', past: 'studied', pp: 'studied', ing: 'studying', s: 'studies', ar: 'يدرس', irregular: false },
  { base: 'visit', past: 'visited', pp: 'visited', ing: 'visiting', s: 'visits', ar: 'يزور', irregular: false },
  { base: 'watch', past: 'watched', pp: 'watched', ing: 'watching', s: 'watches', ar: 'يشاهد', irregular: false },
  { base: 'work', past: 'worked', pp: 'worked', ing: 'working', s: 'works', ar: 'يعمل', irregular: false },
];

export function findVerb(base: string): VerbEntry | undefined {
  const key = base.trim().toLowerCase();
  return VERBS.find((v) => v.base === key);
}

/** Synthesize regular forms if a caller passes a verb not in VERBS. */
export function resolveVerb(verb: VerbEntry | string): VerbEntry {
  if (typeof verb !== 'string') return verb;
  const found = findVerb(verb);
  if (found) return found;
  const b = verb.trim().toLowerCase();
  const endsConsonantY = /[^aeiou]y$/.test(b);
  const endsSibilant = /(s|sh|ch|x|z|o)$/.test(b);
  const past = b.endsWith('e') ? `${b}d` : endsConsonantY ? `${b.slice(0, -1)}ied` : `${b}ed`;
  const ing = b.endsWith('ie')
    ? `${b.slice(0, -2)}ying`
    : b.endsWith('e') && !b.endsWith('ee')
      ? `${b.slice(0, -1)}ing`
      : `${b}ing`;
  const s = endsConsonantY ? `${b.slice(0, -1)}ies` : endsSibilant ? `${b}es` : `${b}s`;
  return { base: b, past, pp: past, ing, s, ar: b, irregular: false };
}
