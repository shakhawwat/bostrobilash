/**
 * FAQ Matching & Rule-based Scoring Engine for Bostrobilash Support
 * Handles Bengali, English, and Banglish (phonetic Latin script Bengali).
 */

// Banglish phonetic mapping normalization dictionary
const BANGLISH_SYNONYMS = {
  // Delivery
  'delivery': ['delivery', 'delivary', 'delevari', 'delevery', 'pathano', 'shipping'],
  'charge': ['charge', 'fee', 'khoroch', 'taka', 'daam', 'kost'],
  'koto': ['koto', 'kototaka', 'koto_taka', 'how much'],
  'somoy': ['somoy', 'time', 'din', 'koto_din', 'kobe', 'kobe_pabo', 'late'],
  
  // Order
  'order': ['order', 'ordar', 'odar', 'kena', 'kinbo', 'kenakata'],
  'track': ['track', 'tracking', 'kothay', 'koi', 'sthiti', 'status'],
  'cancel': ['cancel', 'cansel', 'batil', 'bondho', 'rekhe_dibo'],
  
  // Payment
  'payment': ['payment', 'pay', 'taka', 'advance', 'bill', 'cod', 'cash'],
  
  // Product & Size
  'size': ['size', 'sayz', 'map', 'lomba', 'bohor', 'fitting', 'fit'],
  
  // Return / Exchange
  'return': ['return', 'ritarn', 'ferot', 'change', 'bodol', 'exchange'],
  
  // Human Handover
  'agent': ['agent', 'human', 'manush', 'kotha', 'call', 'representative', 'protinidhi', 'shohayota'],
  
  // Memo
  'memo': ['memo', 'receipt', 'invoice', 'chalan', 'slip', 'roshid'],
};

// Normalize input query: lowercase, trim, remove excessive punctuation
function normalizeQuery(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[?!.,;:"'()[\]{}<>\\/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Score FAQ against query
 * @param {string} query - normalized customer message
 * @param {Array<string>} queryTokens - tokens of query
 * @param {object} faq - FAQ document
 * @returns {number} matching score
 */
function calculateFAQScore(query, queryTokens, faq) {
  let score = 0;

  const qBn = normalizeQuery(faq.questionBn);
  const qEn = normalizeQuery(faq.questionEn);
  const keywords = (faq.keywords || []).map((k) => normalizeQuery(k));

  // 1. Exact match on question
  if (query === qBn || query === qEn) {
    return 100 + (faq.priority || 0);
  }

  // 2. Substring match on question
  if (qBn.includes(query) || qEn.includes(query)) {
    score += 40;
  }

  // 3. Keyword matches
  for (const kw of keywords) {
    if (!kw) continue;
    if (query === kw) {
      score += 50;
    } else if (query.includes(kw)) {
      score += 30;
    } else {
      // Check individual keyword tokens
      const kwTokens = kw.split(' ');
      const matchedTokens = kwTokens.filter((t) => queryTokens.includes(t));
      if (matchedTokens.length === kwTokens.length) {
        score += 25;
      } else if (matchedTokens.length > 0) {
        score += 10 * matchedTokens.length;
      }
    }
  }

  // 4. Token overlap with question
  const qBnTokens = qBn.split(' ');
  const qEnTokens = qEn.split(' ');
  for (const token of queryTokens) {
    if (token.length < 2) continue;
    if (qBnTokens.includes(token)) score += 8;
    if (qEnTokens.includes(token)) score += 8;
  }

  // 5. Banglish synonym boost
  for (const [concept, variants] of Object.entries(BANGLISH_SYNONYMS)) {
    const hasVariantInQuery = variants.some((v) => query.includes(v) || queryTokens.includes(v));
    if (hasVariantInQuery) {
      const faqHasConcept =
        qBn.includes(concept) ||
        qEn.includes(concept) ||
        keywords.some((k) => k.includes(concept) || variants.some((v) => k.includes(v)));
      if (faqHasConcept) {
        score += 20;
      }
    }
  }

  // Add small weighting for priority
  score += Math.min(faq.priority || 0, 10);

  return score;
}

/**
 * Match a user query to the best FAQ
 * @param {string} rawQuery
 * @param {Array} faqs
 * @param {number} threshold - Minimum score to consider a confident match (default 25)
 * @returns {object|null}
 */
function matchFAQ(rawQuery, faqs, threshold = 25) {
  const query = normalizeQuery(rawQuery);
  if (!query || !faqs || !faqs.length) return null;

  const queryTokens = query.split(' ').filter(Boolean);

  let bestMatch = null;
  let highestScore = 0;

  for (const faq of faqs) {
    if (!faq.isActive) continue;
    const score = calculateFAQScore(query, queryTokens, faq);
    if (score > highestScore) {
      highestScore = score;
      bestMatch = { faq, score };
    }
  }

  if (bestMatch && highestScore >= threshold) {
    return bestMatch;
  }

  return null;
}

/**
 * Check if the query asks for a human agent
 */
function isHumanAgentRequest(rawQuery) {
  const query = normalizeQuery(rawQuery);
  const agentTriggers = [
    'human',
    'agent',
    'representative',
    'support',
    'live support',
    'kotha bolte chai',
    'kotha bolbo',
    'manush chai',
    'call me',
    'phone',
    'help',
    'admin',
    'protinidhi',
    'প্রতিনিধি',
    'কথা বলতে চাই',
    'মানুষ',
    'এজেন্ট',
    'সাপোর্ট দিন',
  ];

  return agentTriggers.some((t) => query.includes(t));
}

module.exports = {
  normalizeQuery,
  calculateFAQScore,
  matchFAQ,
  isHumanAgentRequest,
};
