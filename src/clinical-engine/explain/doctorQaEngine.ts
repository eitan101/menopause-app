import { deepCloneStage1 } from '../visitWorkflowEngine';
import { formulateTreatment } from '../treatmentEngine';
import { Stage1Data } from '../types';
import {
  DecisionTrace,
  DrugTrace,
  FactSnapshot,
  FiredScoreRecord,
  FiredVetoRecord,
  OptionTrace,
  PrimaryOptionId,
  TableMatchRecord
} from './traceTypes';

export interface FormattedFactItem {
  key: string;
  labelHebrew: string;
  valueText: string;
}

const FACT_LABELS_HEBREW: Record<string, string> = {
  age: 'גיל המטופלת',
  bmi: 'BMI',
  strawStage: 'שלב STRAW+10',
  hadHysterectomy: 'כריתת רחם',
  hadBsoOrRrso: 'כריתת שחלות דו-צדדית (BSO/RRSO)',
  hadEndometriosis: 'היסטוריה של אנדומטריוזיס',
  cervixConserved: 'צוואר רחם שמור',
  needsEndometrialProtection: 'נדרשת הגנה על רירית הרחם',
  monthsSinceLastPeriod: 'חודשים מהווסת האחרונה',
  cyclePattern: 'דפוס מחזור',
  systemicMhtContraindicated: 'התווית נגד ל-MHT סיסטמי',
  mhtBlocked: 'חסימת מסלול הורמונלי סיסטמי',
  preventTrafficLight: 'רמזור סיכון AHA PREVENT',
  mandatoryTransdermal: 'חובת מתן עורי',
  preferTransdermal: 'העדפה קלינית למתן עורי',
  routePreference: 'החלטת ציר מתן',
  estrogenDoseTier: 'מדרגת מינון אסטרוגן',
  regimenType: 'סוג משטר רחמי',
  takingGlp1: 'נטילת זריקות GLP-1/GIP',
  takingEnzymeInducers: 'נטילת משרני אנזימי כבד',
  takingLevothyroxine: 'נטילת לבותירוקסין',
  takingTamoxifen: 'נטילת טמוקסיפן',
  takingAromataseInhibitors: 'נטילת מעכב ארומטאז',
  takingAceArbOrPotassiumSparing: 'נטילת ACEi/ARB/אשלגן',
  peanutOrSoyAllergy: 'אלרגיה לבוטנים או סויה',
  patchAdhesiveSensitivity: 'רגישות לדבק מדבקות',
  breastCancerHistory: 'היסטוריה אישית של סרטן שד',
  breastCancerReceptor: 'סטטוס קולטנים בשד',
  migraineWithAura: 'מיגרנה עם אאורה',
  migraineWithoutAura: 'מיגרנה ללא אאורה',
  hypertriglyceridemiaOver200: 'טריגליצרידים ≥ 200',
  fattyLiverOrGallstones: 'כבד שומני / אבני מרה',
  malabsorptionOrBariatricSurgery: 'ניתוח בריאטרי / תת-ספיגה',
  chronicKidneyDiseaseOrSolitaryKidney: 'אי-ספיקת כליות / כליה בודדת',
  hypertensionStatus: 'סטטוס לחץ דם',
  bpSystolic: 'ל"ד סיסטולי',
  bpDiastolic: 'ל"ד דיאסטולי',
  diabetesStatus: 'סטטוס סוכרת',
  isSmoker: 'עישון פעיל',
  lftStatus: 'תפקודי כבד (LFTs)',
  activeLiverDiseaseOrPorphyria: 'מחלת כבד פעילה / פורפיריה',
  liverBlocked: 'חסימה כבדית',
  hormoneAttitude: 'גישת המטופלת להורמונים',
  preferredRoute: 'ציר מתן מועדף על המטופלת',
  hasSignificantSleepIssue: 'הפרעת שינה משמעותית',
  hasSignificantHsdd: 'ירידה משמעותית בחשק המיני (HSDD)',
  hasSignificantMoodOrFog: 'תסמיני מצב רוח/חרדה/ערפול משמעותיים',
  hasModerateSevereVms: 'גלי חום בדרגה בינונית-קשה',
  bleedingIntensity: 'עוצמת דימום ווסתי',
  cbcStatus: 'סטטוס ספירת דם',
  hasFibroidsOrAdenomyosis: 'שרירנים / אדנומיוזיס',
  endometrialRiskTier: 'דרגת סיכון לרירית הרחם (BMS)',
  needsContraception: 'צורך פעיל במניעת הריון',
  mirenaValidForMhtEndometrium: 'מירנה בתוקף ≤5 שנים ל-MHT',
  vteRiskTier: 'דרגת סיכון פקקתי (VTE)',
  vteFactors: 'גורמי סיכון פקקתיים',
  interactingDrugs: 'תרופות באינטראקציה',
  meningiomaHistory: 'היסטוריה של מנינגיומה'
};

export function formatFactSnapshotHebrew(facts: FactSnapshot): FormattedFactItem[] {
  const out: FormattedFactItem[] = [];
  for (const [key, rawVal] of Object.entries(facts)) {
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;
    const labelHebrew = FACT_LABELS_HEBREW[key] || key;
    let valueText: string;
    if (typeof rawVal === 'boolean') {
      valueText = rawVal ? 'כן' : 'לא';
    } else {
      valueText = String(rawVal);
    }
    out.push({ key, labelHebrew, valueText });
  }
  return out;
}

export interface OptionExplanationResult {
  kind: 'OPTION_EXPLANATION';
  trace: OptionTrace;
  rankPosition?: number;
  matchedTables: TableMatchRecord[];
  positiveModifiers: FiredScoreRecord[];
  negativeModifiers: FiredScoreRecord[];
  zeroNoteModifiers: FiredScoreRecord[];
}

export function explainOptionDecision(
  decisionTrace: DecisionTrace,
  optionId: PrimaryOptionId
): OptionExplanationResult {
  const optTrace = decisionTrace.options[optionId];
  const eligibleOrdered = Object.values(decisionTrace.options)
    .filter((o) => o.status === 'ELIGIBLE')
    .sort((a, b) => b.finalScore - a.finalScore);
  const idx = eligibleOrdered.findIndex((o) => o.optionId === optionId);

  const nonBase = optTrace.scoreLedger.filter((s) => s.uiBucket !== 'BASE');
  return {
    kind: 'OPTION_EXPLANATION',
    trace: optTrace,
    rankPosition: idx >= 0 ? idx + 1 : undefined,
    matchedTables: [
      decisionTrace.tableMatches.regimen,
      decisionTrace.tableMatches.doseTier,
      decisionTrace.tableMatches.progestogenPairing,
      decisionTrace.tableMatches.routeDecision
    ],
    positiveModifiers: nonBase.filter((s) => s.delta > 0),
    negativeModifiers: nonBase.filter((s) => s.delta < 0),
    zeroNoteModifiers: nonBase.filter((s) => s.delta === 0)
  };
}

export interface ExcludedExplanationResult {
  kind: 'EXCLUDED_EXPLANATION';
  focusedDrug?: DrugTrace;
  focusedOption?: OptionTrace;
  allVetoedOptions: OptionTrace[];
  allVetoedDrugs: DrugTrace[];
  gateBlockingRules: FiredVetoRecord[];
  systemicContraindications: FiredVetoRecord[];
}

export function explainExclusions(
  decisionTrace: DecisionTrace,
  targetId?: string
): ExcludedExplanationResult {
  const focusedOption =
    targetId && targetId in decisionTrace.options
      ? decisionTrace.options[targetId as PrimaryOptionId]
      : undefined;
  const focusedDrug =
    targetId && targetId in decisionTrace.arsenalDrugs
      ? decisionTrace.arsenalDrugs[targetId]
      : undefined;

  return {
    kind: 'EXCLUDED_EXPLANATION',
    focusedDrug,
    focusedOption,
    allVetoedOptions: Object.values(decisionTrace.options).filter((o) => o.status === 'VETOED'),
    allVetoedDrugs: Object.values(decisionTrace.arsenalDrugs).filter((d) => d.status === 'VETOED'),
    gateBlockingRules: decisionTrace.gateBlockingRules,
    systemicContraindications: decisionTrace.systemicContraindications
  };
}

export interface ComparisonExplanationResult {
  kind: 'COMPARISON_EXPLANATION';
  optionA: OptionTrace;
  optionB: OptionTrace;
  scoreDelta: number;
  baseDelta: number;
  summaryHeadlineHebrew: string;
  keyDifferentiatorsHebrew: string[];
}

export function explainComparison(
  decisionTrace: DecisionTrace,
  optionAId: PrimaryOptionId,
  optionBId: PrimaryOptionId
): ComparisonExplanationResult {
  const optionA = decisionTrace.options[optionAId];
  const optionB = decisionTrace.options[optionBId];

  if (optionA.status === 'ELIGIBLE' && optionB.status === 'VETOED') {
    return {
      kind: 'COMPARISON_EXPLANATION',
      optionA,
      optionB,
      scoreDelta: optionA.finalScore,
      baseDelta: optionA.baseScore - optionB.baseScore,
      summaryHeadlineHebrew: `${optionA.titleHebrew} כשר ובטוח (${optionA.finalScore}%), בעוד ש-${optionB.titleHebrew} נפסל רפואית עבור המטופלת.`,
      keyDifferentiatorsHebrew: optionB.vetoes.map(
        (v) => `סיבת פסילת ${optionB.titleHebrew}: ${v.reasonHebrew} [${v.ruleId}]`
      )
    };
  }

  if (optionA.status === 'VETOED' && optionB.status === 'ELIGIBLE') {
    return {
      kind: 'COMPARISON_EXPLANATION',
      optionA,
      optionB,
      scoreDelta: -optionB.finalScore,
      baseDelta: optionA.baseScore - optionB.baseScore,
      summaryHeadlineHebrew: `${optionB.titleHebrew} כשר ובטוח (${optionB.finalScore}%), בעוד ש-${optionA.titleHebrew} נפסל רפואית.`,
      keyDifferentiatorsHebrew: optionA.vetoes.map(
        (v) => `סיבת פסילת ${optionA.titleHebrew}: ${v.reasonHebrew} [${v.ruleId}]`
      )
    };
  }

  const scoreDelta = optionA.finalScore - optionB.finalScore;
  const baseDelta = optionA.baseScore - optionB.baseScore;
  const diffs: string[] = [];

  if (baseDelta !== 0) {
    diffs.push(
      `פער ניקוד בסיס בטיחותי: ${optionA.titleHebrew} מתחיל ב-${optionA.baseScore} לעומת ${optionB.baseScore} ב-${optionB.titleHebrew} (${baseDelta > 0 ? '+' : ''}${baseDelta} נק׳).`
    );
  }

  for (const s of optionA.scoreLedger.filter((r) => r.uiBucket !== 'BASE' && r.delta !== 0)) {
    diffs.push(
      `${optionA.titleHebrew} קיבל ${s.delta > 0 ? '+' : ''}${s.delta} נק׳: ${s.explanationHebrew} (${s.guidelineCitation}).`
    );
  }
  for (const s of optionB.scoreLedger.filter((r) => r.uiBucket !== 'BASE' && r.delta !== 0)) {
    diffs.push(
      `${optionB.titleHebrew} קיבל ${s.delta > 0 ? '+' : ''}${s.delta} נק׳: ${s.explanationHebrew} (${s.guidelineCitation}).`
    );
  }

  return {
    kind: 'COMPARISON_EXPLANATION',
    optionA,
    optionB,
    scoreDelta,
    baseDelta,
    summaryHeadlineHebrew:
      scoreDelta >= 0
        ? `${optionA.titleHebrew} (${optionA.finalScore}%) מדורג מעל ${optionB.titleHebrew} (${optionB.finalScore}%) בפער של ${scoreDelta} נקודות.`
        : `${optionB.titleHebrew} (${optionB.finalScore}%) מדורג מעל ${optionA.titleHebrew} (${optionA.finalScore}%) בפער של ${Math.abs(scoreDelta)} נקודות.`,
    keyDifferentiatorsHebrew: diffs
  };
}

export interface RegimenAndDoseExplanationResult {
  kind: 'REGIMEN_AND_DOSE_EXPLANATION';
  tables: {
    regimen: TableMatchRecord;
    doseTier: TableMatchRecord;
    progestogenPairing: TableMatchRecord;
    routeDecision: TableMatchRecord;
  };
  routeRestrictionFactors: FiredVetoRecord[];
}

export function explainRegimenAndDose(
  decisionTrace: DecisionTrace
): RegimenAndDoseExplanationResult {
  return {
    kind: 'REGIMEN_AND_DOSE_EXPLANATION',
    tables: decisionTrace.tableMatches,
    routeRestrictionFactors: decisionTrace.routeRestrictionFactors
  };
}

// ============================================================================
// DETERMINISTIC WHAT-IF COUNTERFACTUAL SANDBOX & SENSITIVITY ENGINE
// ============================================================================
export interface WhatIfOverrides {
  withoutGlp1?: boolean;
  bmiUnder30?: boolean;
  normalizeBpAndLft?: boolean;
  validMirenaInPlace?: boolean;
  postmenopausalOver12Months?: boolean;
  clearPendingGateWorkup?: boolean;
}

export interface CounterfactualDiffItem {
  id: string;
  scenarioLabelHebrew: string;
  previousTopTitle: string;
  newTopTitle: string;
  topChanged: boolean;
  newlyUnblockedOptions: string[];
  newlyUnblockedDrugs: string[];
  scoreShifts: Array<{
    optionId: string;
    titleHebrew: string;
    before: number;
    after: number;
    delta: number;
  }>;
}

export function applyWhatIfOverrides(baseData: Stage1Data, overrides: WhatIfOverrides): Stage1Data {
  const next = deepCloneStage1(baseData);

  if (overrides.withoutGlp1) {
    next.medications.takingGlp1 = false;
    next.medications.glp1RecentInitOrDoseEscalation = false;
  }
  if (overrides.bmiUnder30 && next.bmi >= 30) {
    next.bmi = 26.5;
    next.weightKg = Math.round(26.5 * Math.pow((next.heightCm || 165) / 100, 2));
  }
  if (overrides.normalizeBpAndLft) {
    if (next.medicalHistory.hypertensionStatus === 'UNCONTROLLED' || next.medicalHistory.hypertensionStatus === 'SEVERE_OVER_180_110') {
      next.medicalHistory.hypertensionStatus = 'CONTROLLED';
    }
    if (next.bpSystolic >= 140) next.bpSystolic = 124;
    if (next.bpDiastolic >= 90) next.bpDiastolic = 78;
    if (next.lftStatus === 'ABNORMAL') next.lftStatus = 'NORMAL';
  }
  if (overrides.validMirenaInPlace) {
    next.contraception.currentMethod = 'MIRENA_52MG';
    next.contraception.mirenaInsertionDate = new Date().toISOString().slice(0, 10);
  }
  if (overrides.postmenopausalOver12Months) {
    next.cyclePattern = 'AMENORRHEA_OVER_12_MONTHS';
    next.monthsSinceLastPeriod = Math.max(14, next.monthsSinceLastPeriod);
  }
  if (overrides.clearPendingGateWorkup) {
    next.medicalHistory.uninvestigatedAbnormalBleeding = false;
    if (next.mammographyStatus === 'ABNORMAL_SUSPECTED') {
      next.mammographyStatus = 'UP_TO_DATE_NORMAL';
    }
    if (next.papHpvStatus === 'ABNORMAL_SUSPECTED') {
      next.papHpvStatus = 'UP_TO_DATE_NORMAL';
    }
  }

  return next;
}

export function computeCounterfactualDiff(
  baseData: Stage1Data,
  overrides: WhatIfOverrides,
  scenarioLabelHebrew = 'סימולציית מה-אם מותאמת'
): CounterfactualDiffItem {
  const baseline = formulateTreatment(baseData);
  const modifiedData = applyWhatIfOverrides(baseData, overrides);
  const alt = formulateTreatment(modifiedData);

  const prevTop = baseline.rankedOptions[0];
  const nextTop = alt.rankedOptions[0];

  const newlyUnblockedOptions = Object.values(alt.decisionTrace.options)
    .filter(
      (opt) =>
        opt.status === 'ELIGIBLE' &&
        baseline.decisionTrace.options[opt.optionId]?.status === 'VETOED'
    )
    .map((opt) => opt.titleHebrew);

  const newlyUnblockedDrugs = Object.values(alt.decisionTrace.arsenalDrugs)
    .filter(
      (d) =>
        d.status === 'ELIGIBLE' &&
        baseline.decisionTrace.arsenalDrugs[d.drugId]?.status === 'VETOED'
    )
    .map((d) => d.hebrewName);

  const scoreShifts: Array<{
    optionId: string;
    titleHebrew: string;
    before: number;
    after: number;
    delta: number;
  }> = [];
  for (const opt of alt.rankedOptions) {
    const prevOpt = baseline.rankedOptions.find((p) => p.id === opt.id);
    if (prevOpt && prevOpt.rankScore !== opt.rankScore) {
      scoreShifts.push({
        optionId: opt.id,
        titleHebrew: opt.titleHebrew,
        before: prevOpt.rankScore,
        after: opt.rankScore,
        delta: opt.rankScore - prevOpt.rankScore
      });
    }
  }

  return {
    id: scenarioLabelHebrew,
    scenarioLabelHebrew,
    previousTopTitle: prevTop?.titleHebrew || 'ללא',
    newTopTitle: nextTop?.titleHebrew || 'ללא',
    topChanged: prevTop?.id !== nextTop?.id,
    newlyUnblockedOptions,
    newlyUnblockedDrugs,
    scoreShifts
  };
}

export function scanAutomaticCounterfactuals(baseData: Stage1Data): CounterfactualDiffItem[] {
  const candidateProbes: Array<{ label: string; when: boolean; patch: WhatIfOverrides }> = [
    {
      label: 'אילו המטופלת לא הייתה נוטלת זריקת GLP-1',
      when: baseData.medications.takingGlp1,
      patch: { withoutGlp1: true }
    },
    {
      label: 'אילו ה-BMI ירד מתחת ל-30',
      when: baseData.bmi >= 30,
      patch: { bmiUnder30: true }
    },
    {
      label: 'אילו לחץ הדם ותפקודי הכבד (LFTs) יאוזנו לנורמה',
      when:
        baseData.lftStatus === 'ABNORMAL' ||
        baseData.medicalHistory.hypertensionStatus === 'UNCONTROLLED' ||
        baseData.medicalHistory.hypertensionStatus === 'SEVERE_OVER_180_110' ||
        baseData.bpSystolic >= 140,
      patch: { normalizeBpAndLft: true }
    },
    {
      label: 'אילו יותקן/יוחלף התקן מירנה 52 מ"ג תקף (≤5 שנים)',
      when:
        !baseData.hadHysterectomy &&
        (baseData.contraception.currentMethod !== 'MIRENA_52MG' ||
          Boolean(baseData.contraception.mirenaInsertionDate)),
      patch: { validMirenaInPlace: true }
    },
    {
      label: 'לאחר השלמת 12 חודשי אל-ווסת (מעבר לפוסט-מנופאוזה)',
      when:
        baseData.monthsSinceLastPeriod < 12 &&
        baseData.cyclePattern !== 'AMENORRHEA_OVER_12_MONTHS' &&
        !baseData.hadBsoOrRrso,
      patch: { postmenopausalOver12Months: true }
    }
  ];

  const meaningful: CounterfactualDiffItem[] = [];
  for (const probe of candidateProbes) {
    if (!probe.when) continue;
    const diff = computeCounterfactualDiff(baseData, probe.patch, probe.label);
    if (
      diff.topChanged ||
      diff.newlyUnblockedOptions.length > 0 ||
      diff.newlyUnblockedDrugs.length > 0 ||
      diff.scoreShifts.some((s) => Math.abs(s.delta) >= 8)
    ) {
      meaningful.push(diff);
    }
  }
  return meaningful;
}
