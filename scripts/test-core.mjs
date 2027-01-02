import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const sanitizer = await server.ssrLoadModule('/src/utils/privacySanitizer.ts');
  const parser = await server.ssrLoadModule('/src/utils/statementParser.ts');
  const loans = await server.ssrLoadModule('/src/utils/loans.ts');
  const financeAI = await server.ssrLoadModule('/src/utils/financeIntelligence.ts');
  const cycleAI = await server.ssrLoadModule('/src/utils/cycleIntelligence.ts');
  const lock = await server.ssrLoadModule('/src/utils/privacyLock.ts');

  // 1. Privacy sanitizer & audit
  const dirty =
    'Titular: Juan Perez IBAN ES6621000418401234567891 DNI 12345678Z tarjeta 416598******2301 tel 612345678 email test@example.com Transferencia a Maria Lopez';
  const cleaned = sanitizer.sanitizeFinanceText(dirty, {
    strictPersonalNames: true,
    extraPrivateTerms: ['Juan Perez'],
  });
  assert.ok(cleaned.redactedCount >= 5, `Expected >=5 redactions, got ${cleaned.redactedCount}`);
  assert.ok(!cleaned.text.includes('ES6621000418401234567891'));
  assert.ok(!cleaned.text.includes('12345678Z'));
  assert.ok(!cleaned.text.includes('test@example.com'));
  assert.ok(!cleaned.text.includes('612345678'));
  assert.ok(!cleaned.text.includes('Juan Perez'));
  assert.ok(!cleaned.text.includes('Maria Lopez'));
  const auditClean = sanitizer.auditFinancialTextsForPii([cleaned.text], ['Juan Perez']);
  assert.equal(auditClean.clean, true, `Sanitized text should audit clean: ${JSON.stringify(auditClean.counts)}`);

  const auditDirty = sanitizer.auditFinancialTextsForPii(['IBAN ES6621000418401234567891']);
  assert.equal(auditDirty.clean, false, 'Raw IBAN must fail audit');

  // 2. Statement parser & 3-tier deduplication
  const bbvaPdfSample = [
    'Últimos movimientos',
    'Fecha Concepto Importe Saldo',
    '28/12/2026 Mercadona Madrid ES -45,60 € 1.200,40 €',
    'Fecha valor 28/12/2026 Pago con tarjeta',
    '27/12/2026 Traspaso programa tu cuenta -5,00 € 1.246,00 €',
    'Fecha valor 27/12/2026 Trp redondeo tarjeta 4603321059465008',
  ].join('\n');
  const bbvaRes = parser.parseStatementLines(bbvaPdfSample, 'A', undefined, 'personal', []);
  assert.equal(bbvaRes.format, 'bbva');
  assert.equal(bbvaRes.drafts.length, 2);
  const merc = bbvaRes.drafts.find((d) => d.title.includes('Mercadona'));
  const trp = bbvaRes.drafts.find((d) => d.title.includes('Traspaso'));
  assert.equal(merc?.amount, 45.6);
  assert.equal(merc?.direction, 'expense');
  assert.equal(trp?.isInternalTransfer, true);

  const existing = [
    {
      id: 'e1',
      title: 'Mercadona Madrid',
      amount: 45.6,
      category: 'supermercado',
      paidBy: 'A',
      splitType: '50_50',
      splitPercentA: 50,
      date: '2026-12-28',
      createdAt: '2026-12-28T00:00:00Z',
      fundingSource: 'personal',
    },
    {
      id: 'e2',
      title: 'Lidl Vallecas',
      amount: 22.1,
      category: 'supermercado',
      paidBy: 'A',
      splitType: '50_50',
      splitPercentA: 50,
      date: '2026-12-20',
      createdAt: '2026-12-20T00:00:00Z',
      fundingSource: 'personal',
      merchant: 'Lidl',
    },
    {
      id: 'e3',
      title: 'Transferencia cuenta conjunta',
      amount: 500,
      category: 'otros',
      paidBy: 'A',
      splitType: '50_50',
      splitPercentA: 50,
      date: '2026-12-10',
      createdAt: '2026-12-10T00:00:00Z',
      fundingSource: 'joint',
    },
  ];
  const deduped = parser.markPossibleDuplicates(
    [
      { ...merc, id: 'd1', date: '2026-12-28', title: 'Mercadona Madrid ES', amount: 45.6, fundingSource: 'personal' },
      { ...merc, id: 'd2', date: '2026-12-22', title: 'Pago tarjeta Lidl Vallecas', amount: 22.1, merchant: 'Lidl', fundingSource: 'personal' },
      { ...merc, id: 'd3', date: '2026-12-12', title: 'Recarga Revolut', amount: 500, fundingSource: 'personal' },
      { ...merc, id: 'd4', date: '2026-12-15', title: 'Farmacia Central', amount: 14.2, fundingSource: 'personal' },
    ],
    existing
  );
  assert.equal(deduped[0].duplicateReason, 'exact');
  assert.equal(deduped[1].duplicateReason, 'fuzzy_window');
  assert.equal(deduped[2].duplicateReason, 'cross_account_mirror');
  assert.equal(deduped[3].possibleDuplicate, false);

  // 3. Loans math engine
  const french = loans.calculateFrenchMonthlyPayment(10000, 7.5, 48);
  assert.ok(Math.abs(french - 241.79) < 0.02);
  assert.equal(loans.calculateFrenchMonthlyPayment(1200, 0, 12), 100);
  const trap = loans.computeLoanSummary({
    id: 't1',
    name: 'Card',
    loanType: 'credit_card',
    scope: 'personal',
    isPrivate: true,
    ownerUserId: 'A',
    fundingSource: 'personal',
    initialAmount: 3000,
    remainingBalance: 2400,
    annualInterestRate: 24,
    monthlyPayment: 48,
    paymentDay: 5,
    creditLimit: 3000,
    startDate: '2025-01-01',
    paidInstallments: 4,
    active: true,
    createdAt: '2025-01-01T00:00:00Z',
  });
  assert.equal(trap.revolvingTrap, true);
  assert.equal(trap.utilizationPct, 80);

  // 4. Finance Intelligence (projection, price hike, hormiga, PII-free brief)
  const ref = new Date(2026, 11, 20); // 20 Dec 2026
  const sampleExp = [
    // Price hike on streaming (+25%)
    { id: 'h1', title: 'StreamPlus', merchant: 'StreamPlus', amount: 10, category: 'ocio', paidBy: 'A', splitType: '50_50', splitPercentA: 50, date: '2026-09-10', createdAt: '2026-09-10T00:00:00Z', expenseScope: 'household' },
    { id: 'h2', title: 'StreamPlus', merchant: 'StreamPlus', amount: 10, category: 'ocio', paidBy: 'A', splitType: '50_50', splitPercentA: 50, date: '2026-10-10', createdAt: '2026-10-10T00:00:00Z', expenseScope: 'household' },
    { id: 'h3', title: 'StreamPlus', merchant: 'StreamPlus', amount: 10, category: 'ocio', paidBy: 'A', splitType: '50_50', splitPercentA: 50, date: '2026-11-10', createdAt: '2026-11-10T00:00:00Z', expenseScope: 'household' },
    { id: 'h4', title: 'StreamPlus', merchant: 'StreamPlus', amount: 15, category: 'ocio', paidBy: 'A', splitType: '50_50', splitPercentA: 50, date: '2026-12-10', createdAt: '2026-12-10T00:00:00Z', expenseScope: 'household' },
    // Gastos hormiga (6x <= 12 €)
    ...Array.from({ length: 6 }, (_, i) => ({
      id: `a${i}`, title: 'Cafe', amount: 4.5, category: 'ocio', paidBy: 'A', splitType: '50_50', splitPercentA: 50,
      date: `2026-12-${String(i + 1).padStart(2, '0')}`, createdAt: '2026-12-01T00:00:00Z', expenseScope: 'household',
    })),
  ];
  const fiReport = financeAI.analyzeFinanceIntelligence(
    sampleExp,
    [],
    'A',
    'household',
    'es-ES',
    (n) => `${n.toFixed(2)} €`,
    ref
  );
  assert.ok(fiReport.insights.some((i) => i.kind === 'hike'), 'Should detect StreamPlus price hike');
  assert.ok(fiReport.insights.some((i) => i.kind === 'hormiga'), 'Should detect gastos hormiga');
  assert.ok(fiReport.anonymizedBriefText.length > 40, 'Should generate PII-free anonymized brief');
  assert.equal(sanitizer.auditFinancialTextsForPii([fiReport.anonymizedBriefText]).clean, true);

  // 5. Cycle Intelligence (weighted length, pre-period symptom alert, menopause trend)
  const regularCfg = {
    enabled: true,
    stage: 'regular',
    ownerUserId: 'B',
    lastPeriodStart: '2026-11-25',
    cycleLength: 28,
    periodLength: 5,
    privacy: { shareSymptoms: true, shareNotes: false },
    periodHistory: [
      { id: 'p1', startDate: '2026-09-29', endDate: '2026-10-03' },
      { id: 'p2', startDate: '2026-10-27', endDate: '2026-10-31' },
      { id: 'p3', startDate: '2026-11-25', endDate: '2026-11-29' },
    ],
    dailyLogs: {
      '2026-09-27': { symptoms: ['fatiga'] },
      '2026-10-25': { symptoms: ['fatiga'] },
      '2026-11-23': { symptoms: ['fatiga'] },
    },
  };
  const coach = cycleAI.computeSmartCycleCoach(regularCfg, 'es-ES', new Date(2026, 11, 21));
  assert.ok(coach.weightedCycleLength >= 28 && coach.weightedCycleLength <= 30);
  assert.ok(coach.personalSymptomAlerts.some((a) => a.symptomId === 'fatiga'));

  const menoCfg = {
    ...regularCfg,
    stage: 'menopause',
    dailyLogs: {
      '2026-12-10': { symptoms: ['sofocos'] },
      '2026-12-15': { symptoms: ['sofocos'] },
    },
  };
  const menoCoach = cycleAI.computeSmartCycleCoach(menoCfg, 'es-ES', new Date(2026, 11, 21));
  assert.ok(menoCoach.wellnessTrend30d && menoCoach.wellnessTrend30d.topSymptoms[0].id === 'sofocos');

  // 6. Privacy lock salted SHA-256 PIN verification
  const creds = await lock.createPinCredentials('4829');
  assert.equal(await lock.verifyPin('4829', creds), true);
  assert.equal(await lock.verifyPin('0000', creds), false);
  assert.notEqual(creds.pinHash, '4829');

  // 7. Safe AI payload shield & day-1 quotas
  const aiSvc = await server.ssrLoadModule('/src/services/aiAssistant.ts');
  const safeAi = aiSvc.prepareSafeAiPayload(
    'IBAN ES6621000418401234567891 DNI 12345678Z Pago de Ana Perez total 245.50',
    ['Ana Perez']
  );
  assert.equal(safeAi.safe, true);
  assert.ok(!safeAi.text.includes('ES6621000418401234567891'));
  assert.ok(!safeAi.text.includes('12345678Z'));
  assert.ok(!safeAi.text.includes('Ana Perez'));
  const todayRef = new Date(2026, 11, 31);
  const qByok = aiSvc.getAiQuotaStatus('byok', { date: '2026-12-31', used: 39 }, todayRef);
  assert.equal(qByok.limit, 40);
  assert.equal(qByok.remaining, 1);
  assert.equal(aiSvc.canConsumeAiQuota('byok', { date: '2026-12-31', used: 40 }, todayRef), false);
  const qLtd = aiSvc.getAiQuotaStatus('limited', { date: '2026-12-31', used: 8 }, todayRef);
  assert.equal(qLtd.limit, 8);
  assert.equal(qLtd.remaining, 0);
  assert.equal(aiSvc.canConsumeAiQuota('limited', { date: '2026-12-31', used: 8 }, todayRef), false);

  // 8. APK semver comparison
  const appUpd = await server.ssrLoadModule('/src/services/appUpdate.ts');
  assert.equal(appUpd.isNewerVersion('1.25.0', '1.24.0'), true);
  assert.equal(appUpd.isNewerVersion('1.24.0', '1.24.0'), false);
  assert.equal(appUpd.isNewerVersion('1.23.9', '1.24.0'), false);

  // 9. Shopping recently used item appears immediately
  const shopSug = await server.ssrLoadModule('/src/utils/shoppingSuggestions.ts');
  const sugList = shopSug.computeShoppingSuggestions(
    [
      {
        id: 'shop-1',
        name: 'Leche entera',
        emoji: '🥛',
        category: 'lacteos',
        note: '',
        inCart: false,
        addedBy: 'A',
        updatedAt: todayRef.toISOString(),
        buyCount: 1,
        lastBoughtAt: todayRef.toISOString(),
      },
    ],
    todayRef,
    8
  );
  assert.equal(sugList.length, 1);
  assert.equal(sugList[0].item.id, 'shop-1');

  // 10. Bring v3 catalog (14 categories, 0 duplicates, SVG integrity, visual coherence)
  const fsMod = await import('node:fs');
  const matcher = await server.ssrLoadModule('/src/utils/shoppingMatcher.ts');
  const catalogMod = await server.ssrLoadModule('/src/data/defaultCatalog.ts');
  const catMeta = await server.ssrLoadModule('/src/data/shoppingCategories.ts');
  const svgFiles = [
    'src/components/ui/ProductGlyph.tsx',
    'src/components/ui/glyphs/dairyAndMeatGlyphs.tsx',
    'src/components/ui/glyphs/pantryAndProduceGlyphs.tsx',
    'src/components/ui/glyphs/homeAndCareGlyphs.tsx',
  ];
  const definedSvgs = new Set();
  for (const sf of svgFiles) {
    const src = fsMod.readFileSync(sf, 'utf8');
    for (const m of src.matchAll(/^\s*'([a-z0-9-]+)':\s*\{/gm)) {
      definedSvgs.add(`svg:${m[1]}`);
    }
  }

  const catalog = catalogMod.DEFAULT_SHOPPING_CATALOG;
  assert.ok(catalog.length >= 1200, `Expected >=1200 catalog items, got ${catalog.length}`);
  assert.equal(catMeta.SHOPPING_CATEGORY_ORDER.length, 14);
  const validCatSet = new Set(catMeta.SHOPPING_CATEGORY_ORDER);
  const catCounts = {};
  for (const c of catMeta.SHOPPING_CATEGORY_ORDER) catCounts[c] = 0;

  const seenIds = new Set();
  const seenNames = new Set();
  const normKey = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const brokenSvgs = [];
  const yellowCheeseIcons = new Set([
    '🧀',
    'svg:queso-lonchas-amarillo',
    'svg:queso-lonchas-cheddar',
    'svg:queso-agujeros',
    'svg:queso-manchego',
    'svg:queso-parmesano',
    'svg:queso-bola-roja',
    'svg:queso-cheddar-rallado',
  ]);
  const whiteCheeseRe =
    /\b(de mano|telita|guayanes|llanero|burgos|crema|ricotta|requeson|feta|mozzarella|burrata|cabra|brie|mascarpone|quark|halloumi|paneer|fresco)\b/;

  const byName = new Map();
  for (const item of catalog) {
    assert.ok(validCatSet.has(item.category), `Invalid category: ${item.category}`);
    assert.ok(!seenIds.has(item.clientId), `Duplicate clientId: ${item.clientId}`);
    const nk = normKey(item.name);
    assert.ok(!seenNames.has(nk), `Duplicate item name: ${item.name}`);
    seenIds.add(item.clientId);
    seenNames.add(nk);
    catCounts[item.category]++;
    byName.set(item.name, item);

    if (item.emoji.startsWith('svg:') && !definedSvgs.has(item.emoji)) {
      brokenSvgs.push(`${item.name}:${item.emoji}`);
    }

    // Visual coherence assertions
    if (item.category === 'leche_queso' && nk.includes('queso')) {
      if (nk.includes('rallad')) {
        assert.ok(
          ['svg:queso-rallado', 'svg:queso-parmesano-rallado', 'svg:queso-cheddar-rallado'].includes(
            item.emoji
          ),
          `Grated cheese must use grated icon: ${item.name} -> ${item.emoji}`
        );
      } else if (nk.includes('en lonchas')) {
        assert.ok(
          ['svg:queso-lonchas-amarillo', 'svg:queso-lonchas-cheddar'].includes(item.emoji),
          `Sliced cheese must use sliced icon: ${item.name} -> ${item.emoji}`
        );
      } else if (whiteCheeseRe.test(nk)) {
        assert.ok(
          !yellowCheeseIcons.has(item.emoji),
          `White cheese must NOT use yellow icon: ${item.name} -> ${item.emoji}`
        );
      }
    }
    if (item.category === 'carne_pescado') {
      if (nk.includes('carne picada') || nk.includes('carne molida')) {
        assert.ok(
          ['svg:carne-picada', 'svg:carne-picada-ave'].includes(item.emoji),
          `Minced meat must use ground meat icon: ${item.name} -> ${item.emoji}`
        );
      }
      if (/\b(pollo|pavo|ternera|cerdo)\b/.test(nk)) {
        assert.ok(
          !item.emoji.startsWith('svg:pescado-'),
          `Meat/poultry must NOT use fish icon: ${item.name} -> ${item.emoji}`
        );
      }
    }
  }
  assert.equal(catCounts.propios, 0, 'propios category must start empty');
  for (const c of catMeta.SHOPPING_CATEGORY_ORDER) {
    if (c !== 'propios') assert.ok(catCounts[c] > 0, `Category ${c} must not be empty`);
  }

  for (const entry of matcher.ICON_CATALOG) {
    if (entry.emoji.startsWith('svg:') && !definedSvgs.has(entry.emoji)) {
      brokenSvgs.push(`icon:${entry.label}:${entry.emoji}`);
    }
  }
  assert.deepEqual(brokenSvgs, [], `Missing SVG specs: ${brokenSvgs.join(', ')}`);

  assert.equal(byName.get('Manzana roja')?.emoji, '🍎');
  assert.equal(byName.get('Manzana verde')?.emoji, '🍏');
  assert.equal(byName.get('Leche condensada')?.emoji, 'svg:leche-condensada');
  assert.equal(byName.get('Leche entera')?.emoji, 'svg:leche-entera');
  assert.equal(byName.get('Espaguetis')?.emoji, 'svg:pasta-larga');
  assert.equal(byName.get('Macarrones / penne')?.emoji, 'svg:pasta-corta');
  assert.equal(byName.get('Pastillas de lavavajillas')?.emoji, 'svg:pastillas-lavavajillas');
  assert.equal(byName.get('Detergente ropa blanca')?.emoji, 'svg:detergente');
  assert.equal(matcher.suggestProductMeta('Servilletas').emoji, 'svg:servilletas');
  assert.equal(matcher.suggestProductMeta('Queso manchego').emoji, 'svg:queso-manchego');

  // 11. Adaptive period length, early period end & check-in reminder
  const cycleMod = await server.ssrLoadModule('/src/utils/cycle.ts');
  const adaptiveCycle = {
    enabled: true,
    stage: 'regular',
    ownerId: 'B',
    lastPeriodStart: '2026-12-27',
    cycleLength: 28,
    periodLength: 5,
    privacy: { shareSymptoms: true, shareNotes: false },
    dailyLogs: {},
    periodHistory: [
      { id: 'p1', startDate: '2026-10-04', endDate: '2026-10-07', periodDays: 4 },
      { id: 'p2', startDate: '2026-11-01', endDate: '2026-11-03', periodDays: 3 },
      { id: 'p3', startDate: '2026-11-29', endDate: '2026-12-02', periodDays: 4 },
      { id: 'p4', startDate: '2026-12-27' },
    ],
  };
  const autoPeriodLen = cycleMod.getEffectivePeriodLength(adaptiveCycle, new Date(2026, 11, 30));
  assert.equal(autoPeriodLen, 4);

  // Day 4 (Dec 30) while period still open with avg 4 => menstrual, no prompt yet
  const statusOpen = cycleMod.calculateCycleStatus(adaptiveCycle, new Date(2026, 11, 30));
  assert.equal(statusOpen.phase.id, 'menstrual');
  const checkInDay4 = cycleMod.evaluatePeriodEndCheckIn(adaptiveCycle, new Date(2026, 11, 30));
  assert.equal(checkInDay4.isPeriodOpen, true);
  assert.equal(checkInDay4.shouldPromptEndCheckIn, false);
  assert.equal(checkInDay4.nextReminderDateISO, '2026-12-31');

  // Day 5 (Dec 31 = expectedDays + 1) with no update => prompt check-in
  const checkInDay5 = cycleMod.evaluatePeriodEndCheckIn(adaptiveCycle, new Date(2026, 11, 31));
  assert.equal(checkInDay5.shouldPromptEndCheckIn, true);

  // Day 5 with explicit bleeding logged today => silence prompt until tomorrow
  const stillBleedingCycle = {
    ...adaptiveCycle,
    dailyLogs: { '2026-12-31': { date: '2026-12-31', symptoms: [], note: '', isPeriodDay: true } },
  };
  const checkInBleeding = cycleMod.evaluatePeriodEndCheckIn(stillBleedingCycle, new Date(2026, 11, 31));
  assert.equal(checkInBleeding.shouldPromptEndCheckIn, false);
  assert.equal(checkInBleeding.nextReminderDateISO, '2027-01-01');

  // Closed at day 3 (endDate = Dec 29) => day 4 transitions immediately to follicular & stops prompting
  const closedEarlyCycle = {
    ...adaptiveCycle,
    periodHistory: [
      ...adaptiveCycle.periodHistory.slice(0, 3),
      { id: 'p4', startDate: '2026-12-27', endDate: '2026-12-29', periodDays: 3 },
    ],
  };
  const statusClosed = cycleMod.calculateCycleStatus(closedEarlyCycle, new Date(2026, 11, 30));
  assert.equal(statusClosed.phase.id, 'follicular');
  const checkInClosed = cycleMod.evaluatePeriodEndCheckIn(closedEarlyCycle, new Date(2026, 11, 31));
  assert.equal(checkInClosed.isPeriodOpen, false);
  assert.equal(checkInClosed.shouldPromptEndCheckIn, false);

  console.log('NEXO_CORE_TESTS_PASSED', {
    redactions: cleaned.redactedCount,
    dedupTiers: deduped.map((d) => d.duplicateReason ?? 'new'),
    french,
    healthScore: fiReport.healthScore,
    weightedCycle: coach.weightedCycleLength,
    symptomAlerts: coach.personalSymptomAlerts.length,
    aiQuotas: { byokLimit: qByok.limit, limitedLimit: qLtd.limit },
    recentSuggestions: sugList.length,
    catalogCount: catalogMod.DEFAULT_SHOPPING_CATALOG.length,
    svgCount: definedSvgs.size,
    autoPeriodLen,
  });
} finally {
  await server.close();
}
