import { IsraeliDrugItem } from '../data/drugArsenal';
import {
  DrugTrace,
  FiredVetoRecord,
  PrimaryOptionId,
  TableMatchRecord
} from '../explain/traceTypes';
import { evaluateDoseTierTable } from '../tables/doseTierTable';
import { evaluateProgestogenPairingTable } from '../tables/progestogenPairingTable';
import { evaluateRegimenTable } from '../tables/regimenTable';
import { RoutePreference } from '../types';
import {
  ArsenalDrugVetoRule,
  ClinicalContext,
  OptionVetoRule,
  ResolvedTablesContext,
  RouteFactorRule
} from './ruleTypes';

const SUM_03 = 'knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md';
const SUM_04 = 'knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md';
const SUM_05 = 'knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md';
const SUM_06 = 'knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md';
const SUM_08 = 'knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md';
const SUM_09 = 'knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md';
const SUM_10 = 'knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md';

// ============================================================================
// 1. ROUTE RESTRICTION & PREFERENCE RULES (Single Source of Truth)
// ============================================================================
export const ROUTE_FACTOR_RULES: RouteFactorRule[] = [
  {
    id: 'ROUTE_VTE_THROMBOPHILIA_MANDATORY_TD',
    level: 'MANDATORY_TRANSDERMAL',
    modifiable: false,
    guidelineCitation: 'BMS VTE Guideline / Red Whale 08',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.vte.mandatoryTransdermal,
    factsUsed: (ctx) => ({
      vteRiskTier: ctx.vte.riskLevel,
      vteFactors: ctx.vte.factors.join('; ')
    }),
    rationaleHebrew: (ctx) =>
      `סיכון קרישתי/VTE (${ctx.vte.factors.join(', ')}) – מתן פומי נפסל, מוצג מתן עורי בלבד.`
  },
  {
    id: 'ROUTE_BMI_30_MANDATORY_TD',
    level: 'MANDATORY_TRANSDERMAL',
    modifiable: true,
    unblockHintHebrew: 'ירידה ב-BMI מתחת ל-30 מסירה את חסימת הבטיחות הפקקתית על אסטרוגן פומי (אם אין גורמי סיכון נוספים).',
    guidelineCitation: 'NICE NG23 2024 / BMS VTE Guideline',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.data.bmi >= 30,
    factsUsed: (ctx) => ({ bmi: ctx.data.bmi }),
    rationaleHebrew: (ctx) =>
      `BMI ≥ 30 (${ctx.data.bmi}) – מתן פומי נפסל למניעת הכפלת סיכון פקקתי.`
  },
  {
    id: 'ROUTE_MIGRAINE_WITH_AURA_MANDATORY_TD',
    level: 'MANDATORY_TRANSDERMAL',
    modifiable: false,
    guidelineCitation: 'BMS Migraine & HRT / Red Whale 04',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.data.medicalHistory.migraineWithAura,
    factsUsed: () => ({ migraineWithAura: true }),
    rationaleHebrew: () => 'מיגרנה עם אאורה – אסטרוגן פומי נפסל; מוצגים תכשירים עוריים יציבים בלבד.'
  },
  {
    id: 'ROUTE_MIGRAINE_WITHOUT_AURA_PREFER_TD',
    level: 'PREFER_TRANSDERMAL',
    modifiable: false,
    guidelineCitation: 'BMS Migraine & HRT / Red Whale 04',
    knowledgeSource: SUM_03,
    when: (ctx) =>
      !ctx.data.medicalHistory.migraineWithAura && ctx.data.medicalHistory.migraineWithoutAura,
    factsUsed: () => ({ migraineWithoutAura: true }),
    rationaleHebrew: () => 'מיגרנה ללא אאורה – מתן עורי מועדף לשמירה על רמות אסטרדיול יציבות.'
  },
  {
    id: 'ROUTE_HYPERTRIGLYCERIDEMIA_MANDATORY_TD',
    level: 'MANDATORY_TRANSDERMAL',
    modifiable: true,
    unblockHintHebrew: 'איזון רמות הטריגליצרידים מתחת ל-200 מ"ג/ד"ל.',
    guidelineCitation: 'BMS Metabolic Risk / Cho 2023',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.data.medicalHistory.hypertriglyceridemiaOver200,
    factsUsed: () => ({ hypertriglyceridemiaOver200: true }),
    rationaleHebrew: () =>
      'היפרטריגליצרידמיה (TG ≥ 200 mg/dL) – מתן פומי נפסל (סכנת פנקראטיטיס); עורי בלבד.'
  },
  {
    id: 'ROUTE_MASLD_OR_GALLSTONES_MANDATORY_TD',
    level: 'MANDATORY_TRANSDERMAL',
    modifiable: false,
    guidelineCitation: 'NICE NG23 / Red Whale 03',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.data.medicalHistory.fattyLiverOrGallstones,
    factsUsed: () => ({ fattyLiverOrGallstones: true }),
    rationaleHebrew: () => 'כבד שומני (MASLD) או אבני מרה – אסטרוגן פומי נפסל; מתן עורי בלבד.'
  },
  {
    id: 'ROUTE_BARIATRIC_OR_MALABSORPTION_MANDATORY_TD',
    level: 'MANDATORY_TRANSDERMAL',
    modifiable: false,
    guidelineCitation: 'BMS Malabsorption & GLP-1 Guidance',
    knowledgeSource: SUM_09,
    when: (ctx) => ctx.data.medicalHistory.malabsorptionOrBariatricSurgery,
    factsUsed: () => ({ malabsorptionOrBariatricSurgery: true }),
    rationaleHebrew: () => 'ניתוח בריאטרי / תת-ספיגה – מתן פומי נפסל; מתן עורי בלבד.'
  },
  {
    id: 'ROUTE_DRUG_INTERACTION_FORCES_TD',
    level: 'MANDATORY_TRANSDERMAL',
    modifiable: true,
    unblockHintHebrew: 'תלוי בטיפול התרופתי הקבוע היוצר אינטראקציית מעבר ראשון בכבד (כגון למוטריג׳ין / משרני אנזימים).',
    guidelineCitation: 'Red Whale Drug Interactions 14',
    knowledgeSource: SUM_09,
    when: (ctx) => ctx.interactions.some((i) => i.forcesTransdermalEstrogen),
    factsUsed: (ctx) => ({
      interactingDrugs: ctx.interactions
        .filter((i) => i.forcesTransdermalEstrogen)
        .map((i) => i.drugName)
        .join(', ')
    }),
    rationaleHebrew: (ctx) =>
      `אינטראקציה תרופתית (${ctx.interactions
        .filter((i) => i.forcesTransdermalEstrogen)
        .map((i) => i.drugName)
        .join(', ')}) הפוסלת אסטרוגן פומי.`
  },
  {
    id: 'ROUTE_CARDIOMETABOLIC_PREVENT_AGE_SMOKING',
    level: 'PREFER_TRANSDERMAL',
    modifiable: true,
    unblockHintHebrew: 'איזון לחץ דם / הפסקת עישון מפחיתים סיכון קרדיו-מטבולי (בגיל ≥60 או סוכרת/אירוע עבר מתן עורי נותר מחייב).',
    guidelineCitation: 'AHA PREVENT 2026 / BMS Post-MI 2024 / Cho 2023',
    knowledgeSource: SUM_05,
    when: (ctx) =>
      ctx.prevent.mhtTrafficLight === 'YELLOW' ||
      ctx.prevent.mhtTrafficLight === 'POST_EVENT' ||
      ctx.data.medicalHistory.hypertensionStatus !== 'NONE' ||
      ctx.data.medicalHistory.diabetesStatus !== 'NONE' ||
      ctx.data.isSmoker ||
      ctx.data.age >= 60,
    escalatesToMandatory: (ctx) =>
      ctx.data.age >= 60 ||
      ctx.prevent.mhtTrafficLight === 'POST_EVENT' ||
      ctx.data.medicalHistory.diabetesStatus === 'DIABETES' ||
      ctx.data.medicalHistory.hypertensionStatus === 'UNCONTROLLED',
    factsUsed: (ctx) => ({
      age: ctx.data.age,
      preventTrafficLight: ctx.prevent.mhtTrafficLight,
      hypertensionStatus: ctx.data.medicalHistory.hypertensionStatus,
      diabetesStatus: ctx.data.medicalHistory.diabetesStatus,
      isSmoker: ctx.data.isSmoker
    }),
    rationaleHebrew: () =>
      'פרופיל קרדיו-מטבולי / גיל / עישון / PREVENT: העדפה חד-משמעית למתן עורי של 17β-Estradiol.'
  },
  {
    id: 'ROUTE_LEVOTHYROXINE_PREFER_TD',
    level: 'PREFER_TRANSDERMAL',
    modifiable: false,
    guidelineCitation: 'Red Whale Drug Interactions 14',
    knowledgeSource: SUM_09,
    when: (ctx) => ctx.data.medications.takingLevothyroxine,
    factsUsed: () => ({ takingLevothyroxine: true }),
    rationaleHebrew: () => 'נטילת לבותירוקסין: מתן עורי מועדף כי אינו מעלה TBG.'
  },
  {
    id: 'ROUTE_HSDD_PRESERVE_FREE_TESTOSTERONE',
    level: 'PREFER_TRANSDERMAL',
    modifiable: false,
    guidelineCitation: 'NICE NG23 2024 / BMS Testosterone / ACOG 2026',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.sym.hasSignificantHsdd,
    factsUsed: (ctx) => ({ hasSignificantHsdd: ctx.sym.hasSignificantHsdd }),
    rationaleHebrew: () =>
      'ירידה בחשק המיני (HSDD): אסטרוגן עורי אינו מעלה SHBG ואינו מפחית טסטוסטרון חופשי.'
  }
];

export function resolveTablesAndRoute(ctx: ClinicalContext): {
  resolved: ResolvedTablesContext;
  tableMatches: {
    doseTier: TableMatchRecord;
    regimen: TableMatchRecord;
    progestogenPairing: TableMatchRecord;
    routeDecision: TableMatchRecord;
  };
  routeRestrictionFactors: FiredVetoRecord[];
} {
  const doseEval = evaluateDoseTierTable(ctx);
  const regEval = evaluateRegimenTable(ctx);
  const progEval = evaluateProgestogenPairingTable({
    ctx,
    estrogenDoseTier: doseEval.outcome.estrogenDoseTier,
    regimenType: regEval.outcome.regimenType
  });

  const routeRationale: string[] = [];
  const routeRestrictionFactors: FiredVetoRecord[] = [];
  let mandatoryTransdermal = false;
  let preferTransdermal = false;

  for (const rule of ROUTE_FACTOR_RULES) {
    if (!rule.when(ctx)) continue;
    const isMandatory =
      rule.level === 'MANDATORY_TRANSDERMAL' || Boolean(rule.escalatesToMandatory?.(ctx));
    if (isMandatory) {
      mandatoryTransdermal = true;
    } else {
      preferTransdermal = true;
    }
    const rationale = rule.rationaleHebrew(ctx);
    routeRationale.push(rationale);
    routeRestrictionFactors.push({
      ruleId: rule.id,
      domain: isMandatory ? 'ROUTE_MANDATORY_TRANSDERMAL' : 'ROUTE_PREFER_TRANSDERMAL',
      modifiable: rule.modifiable,
      reasonHebrew: rationale,
      unblockHintHebrew: rule.unblockHintHebrew,
      guidelineCitation: rule.guidelineCitation,
      knowledgeSource: rule.knowledgeSource,
      factsUsed: rule.factsUsed(ctx)
    });
  }

  let routePreference: RoutePreference = 'ORAL_OR_TRANSDERMAL';
  let routeRowId = 'ROUTE_R4_ORAL_OR_TRANSDERMAL_ALLOWED';
  let routeTitle = 'אפשרות למתן עורי או פומי';
  let routeSummary = 'מתן עורי או פומי מותר (ORAL_OR_TRANSDERMAL)';

  if (ctx.mhtBlocked) {
    routePreference = 'NON_HORMONAL_ONLY';
    routeRowId = 'ROUTE_R1_NON_HORMONAL_ONLY';
    routeTitle = 'מסלול לא-הורמונלי בלבד';
    routeSummary = 'לא-הורמונלי בלבד (NON_HORMONAL_ONLY)';
  } else if (mandatoryTransdermal) {
    routePreference = 'TRANSDERMAL_MANDATORY';
    routeRowId = 'ROUTE_R2_TRANSDERMAL_MANDATORY';
    routeTitle = 'חובת מתן עורי בלבד (איסור מתן פומי)';
    routeSummary = 'חובת מתן עורי בלבד (TRANSDERMAL_MANDATORY)';
  } else if (preferTransdermal) {
    routePreference = 'TRANSDERMAL_PREFERRED';
    routeRowId = 'ROUTE_R3_TRANSDERMAL_PREFERRED';
    routeTitle = 'העדפה קלינית למתן עורי';
    routeSummary = 'העדפה למתן עורי (TRANSDERMAL_PREFERRED)';
  } else {
    routeRationale.push(
      'אישה מתחת לגיל 60 ללא גורמי סיכון פקקתיים, מטבוליים או אינטראקציות – ניתן לבחור מתן עורי או פומי.'
    );
  }

  const routeDecision: TableMatchRecord = {
    tableId: 'ROUTE_PREFERENCE_TABLE',
    rowId: routeRowId,
    titleHebrew: routeTitle,
    outcomeSummaryHebrew: routeSummary,
    guidelineCitation: 'NICE NG23 2024 / BMS / AHA PREVENT',
    knowledgeSource: SUM_03,
    factsUsed: {
      mhtBlocked: ctx.mhtBlocked,
      mandatoryTransdermal,
      preferTransdermal,
      activeRouteFactorsCount: routeRestrictionFactors.length
    }
  };

  return {
    resolved: {
      ...ctx,
      estrogenDoseTier: doseEval.outcome.estrogenDoseTier,
      estrogenDoseTierReasonHebrew: doseEval.outcome.estrogenDoseTierReasonHebrew,
      isHighEstrogenTier: progEval.outcome.isHighEstrogenTier,
      estrogelDoseText: doseEval.outcome.estrogelDoseText,
      evorelDoseText: doseEval.outcome.evorelDoseText,
      utrogestanContinuousDose: progEval.outcome.utrogestanContinuousDose,
      utrogestanSequentialDose: progEval.outcome.utrogestanSequentialDose,
      regimenType: regEval.outcome.regimenType,
      regimenHebrewTitle: regEval.outcome.regimenHebrewTitle,
      mandatoryTransdermal,
      preferTransdermal,
      routePreference,
      routeRationale
    },
    tableMatches: {
      doseTier: doseEval.trace,
      regimen: regEval.trace,
      progestogenPairing: progEval.trace,
      routeDecision
    },
    routeRestrictionFactors
  };
}

// ============================================================================
// 2. SYSTEMIC CANDIDATE OPTION VETO RULES (13 Unified PrimaryOptionIds)
// ============================================================================
const ALL_HORMONAL_OPTION_IDS: PrimaryOptionId[] = [
  'opt_transdermal_gel_body_identical',
  'opt_mirena_plus_transdermal_e2',
  'opt_transdermal_e2_plus_duphaston',
  'opt_evorel_conti_patch',
  'opt_oral_mht_regimen',
  'opt_oral_activelle_eviana',
  'opt_oral_novofem_cyclic',
  'opt_oral_angeliq',
  'opt_duavive_progestogen_free',
  'opt_oral_livial_tibolone'
];

const PROGESTOGEN_CONTAINING_OPTION_IDS: PrimaryOptionId[] = [
  'opt_transdermal_gel_body_identical',
  'opt_mirena_plus_transdermal_e2',
  'opt_transdermal_e2_plus_duphaston',
  'opt_evorel_conti_patch',
  'opt_oral_mht_regimen',
  'opt_oral_activelle_eviana',
  'opt_oral_novofem_cyclic',
  'opt_oral_angeliq',
  'opt_oral_livial_tibolone'
];

const ALL_ORAL_HORMONAL_OPTION_IDS: PrimaryOptionId[] = [
  'opt_oral_mht_regimen',
  'opt_oral_activelle_eviana',
  'opt_oral_novofem_cyclic',
  'opt_oral_angeliq',
  'opt_duavive_progestogen_free',
  'opt_oral_livial_tibolone'
];

const UTERUS_REQUIRED_COMBINED_OPTION_IDS: PrimaryOptionId[] = [
  'opt_mirena_plus_transdermal_e2',
  'opt_transdermal_e2_plus_duphaston',
  'opt_evorel_conti_patch',
  'opt_oral_activelle_eviana',
  'opt_oral_novofem_cyclic',
  'opt_oral_angeliq',
  'opt_duavive_progestogen_free'
];

const POSTMENOPAUSE_ONLY_OPTION_IDS: PrimaryOptionId[] = [
  'opt_evorel_conti_patch',
  'opt_oral_activelle_eviana',
  'opt_oral_angeliq',
  'opt_duavive_progestogen_free',
  'opt_oral_livial_tibolone'
];

export const OPTION_VETO_RULES: OptionVetoRule[] = [
  {
    id: 'VETO_OPT_SYSTEMIC_MHT_CONTRAINDICATED_OR_RED_PREVENT',
    targetOptions: ALL_HORMONAL_OPTION_IDS,
    modifiable: false,
    guidelineCitation: 'NICE NG23 2024 / AHA PREVENT / BMS',
    knowledgeSource: SUM_06,
    when: (ctx) => ctx.mhtBlocked,
    factsUsed: (ctx) => ({
      systemicMhtContraindicated: ctx.gate.systemicMhtContraindicated,
      preventTrafficLight: ctx.prevent.mhtTrafficLight
    }),
    reasonHebrew: (ctx) =>
      ctx.gate.systemicMhtContraindicated
        ? `טיפול הורמונלי סיסטמי נפסל עקב התווית נגד רפואית: ${ctx.gate.contraindicationNotices.join(' | ')}`
        : 'טיפול הורמונלי סיסטמי נפסל עקב סיכון קרדיו-וסקולרי גבוה מאוד במחשבון AHA PREVENT (רמזור אדום).'
  },
  {
    id: 'VETO_OPT_MENINGIOMA_BLOCKS_PROGESTOGEN_REGIMENS',
    targetOptions: PROGESTOGEN_CONTAINING_OPTION_IDS,
    modifiable: false,
    guidelineCitation: 'EMA / BMS Progestogen & Meningioma Guidance',
    knowledgeSource: SUM_06,
    when: (ctx) => ctx.meningiomaBlocksProgestogen,
    factsUsed: (ctx) => ({
      meningiomaHistory: ctx.data.medicalHistory.meningiomaHistory,
      needsEndometrialProtection: ctx.needsEndometrialProtection
    }),
    reasonHebrew: () =>
      'בהיסטוריה של מנינגיומה עם רחם שמור נמנעים ממתן פרוגסטוגנים או טיבולון (קולטני PR במנינגיומה); מועדפים דואביב (ללא פרוגסטוגן) או טיפול לא-הורמונלי.'
  },
  {
    id: 'VETO_OPT_ORAL_MHT_MANDATORY_TRANSDERMAL',
    targetOptions: ALL_ORAL_HORMONAL_OPTION_IDS,
    modifiable: true,
    unblockHintHebrew: 'מתן פומי מותר רק בהעדר גורמי סיכון פקקתיים, BMI ≥ 30, מיגרנה עם אאורה, גיל ≥60, סוכרת, ל"ד לא מאוזן או אינטראקציות כבדיות.',
    guidelineCitation: 'NICE NG23 2024 / BMS VTE Guideline',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.routePreference === 'TRANSDERMAL_MANDATORY',
    factsUsed: (ctx) => ({
      routePreference: ctx.routePreference,
      bmi: ctx.data.bmi,
      age: ctx.data.age,
      vteMandatoryTransdermal: ctx.vte.mandatoryTransdermal
    }),
    reasonHebrew: (ctx) =>
      `תכשיר הורמונלי פומי סונן בשל חובת מתן עורי: ${ctx.routeRationale.join(' | ')}`
  },
  {
    id: 'VETO_OPT_COMBINED_REGIMEN_UNNECESSARY_NO_UTERUS',
    targetOptions: UTERUS_REQUIRED_COMBINED_OPTION_IDS,
    modifiable: false,
    guidelineCitation: 'BMS Regimens / NICE NG23',
    knowledgeSource: SUM_03,
    when: (ctx) => !ctx.needsEndometrialProtection,
    factsUsed: (ctx) => ({
      hadHysterectomy: ctx.data.hadHysterectomy,
      hadEndometriosis: ctx.data.medicalHistory.hadEndometriosis,
      cervixConserved: Boolean(ctx.data.cervixConserved)
    }),
    reasonHebrew: () =>
      'לאחר כריתת רחם ללא אנדומטריוזיס שיורי אין צורך בפרוגסטוגן/בזדוקסיפן משולב – ניתן אסטרוגן בלבד (ללא תוספת סיכון לשד).'
  },
  {
    id: 'VETO_OPT_CONTINUOUS_REGIMEN_REQUIRES_POSTMENOPAUSE_12M',
    targetOptions: POSTMENOPAUSE_ONLY_OPTION_IDS,
    modifiable: true,
    unblockHintHebrew: 'מסלול רציף זה ייפתח לאחר השלמת 12 חודשי אל-ווסת (פוסט-מנופאוזה); בפרי-מנופאוזה נדרש משטר ציקלי או מירנה.',
    guidelineCitation: 'BMS Regimens & Unscheduled Bleeding 2024',
    knowledgeSource: SUM_03,
    when: (ctx) => !ctx.isPostmenopausalOver1Year,
    factsUsed: (ctx) => ({
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod,
      cyclePattern: ctx.data.cyclePattern
    }),
    reasonHebrew: () =>
      'משטר רציף ללא הפסקה (או טיבולון / דואביב) מיועד לפוסט-מנופאוזה בלבד (>12 חודשי אל-ווסת); מתן בפרי-מנופאוזה גורם לדימומים בלתי צפויים.'
  },
  {
    id: 'VETO_OPT_NOVOFEM_CYCLIC_SUPERSEDED_IN_POSTMENOPAUSE',
    targetOptions: ['opt_oral_novofem_cyclic'],
    modifiable: false,
    guidelineCitation: 'BMS Regimens 2024 / Red Whale 05',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.isPostmenopausalOver1Year,
    factsUsed: (ctx) => ({
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod,
      cyclePattern: ctx.data.cyclePattern
    }),
    reasonHebrew: () =>
      'בפוסט-מנופאוזה (>12 חודשי אל-ווסת) מעדיפים משטרים רציפים ללא דמם גמילה חודשי (כגון Femoston Conti / Activelle / Eviana / Angeliq) על פני נובופם הציקלי.'
  },
  {
    id: 'VETO_OPT_BOTH_TRANSDERMAL_VEHICLES_DISQUALIFIED',
    targetOptions: [
      'opt_transdermal_gel_body_identical',
      'opt_mirena_plus_transdermal_e2',
      'opt_transdermal_e2_plus_duphaston'
    ],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    when: (ctx) => ctx.bothTransdermalVehiclesDisqualified,
    factsUsed: (ctx) => ({
      priorGelFailed: Boolean(ctx.gelFailed),
      patchDisqualified: ctx.patchDisqualified
    }),
    reasonHebrew: () =>
      'שני תכשירי האסטרדיול העוריים (Estrogel ו-Evorel) סוננו עקב אי-סבילות/רגישות מתועדת בטיפולי עבר.',
    auditLogMessage: (ctx) =>
      `ג׳ל אסטרוג׳ל ומדבקות אוורל סוננו שניהם עקב ניסיון עבר שהופסק (${ctx.gelFailed?.reasonStopped || ''}).`
  },
  {
    id: 'VETO_OPT_BOTH_ORAL_PROGESTOGENS_FAILED_FOR_TRANSDERMAL',
    targetOptions: ['opt_transdermal_gel_body_identical'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_04,
    when: (ctx) =>
      ctx.needsEndometrialProtection && ctx.blocksUtrogestan && Boolean(ctx.duphastonFailed),
    factsUsed: (ctx) => ({
      blocksUtrogestan: ctx.blocksUtrogestan,
      duphastonFailed: Boolean(ctx.duphastonFailed)
    }),
    reasonHebrew: () =>
      'גם אוטרוגסטן וגם דופסטון נפסלו עבור המטופלת – ברחם שמור מועדף התקן מירנה 52 מ"ג או מדבקה משולבת אוורל קונטי.'
  },
  {
    id: 'VETO_OPT_DUPHASTON_PRIOR_INTOLERANCE',
    targetOptions: ['opt_transdermal_e2_plus_duphaston'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    when: (ctx) => Boolean(ctx.duphastonFailed),
    factsUsed: (ctx) => ({ priorDuphastonStopped: ctx.duphastonFailed?.reasonStopped }),
    reasonHebrew: (ctx) =>
      `דופסטון (Duphaston) סונן עקב אי-סבילות בטיפול עבר (${ctx.duphastonFailed?.reasonStopped}).`,
    auditLogMessage: (ctx) =>
      `Duphaston סונן עקב ניסיון עבר שהופסק (${ctx.duphastonFailed?.reasonStopped}).`
  },
  {
    id: 'VETO_OPT_DUPHASTON_MERGED_INTO_PRIMARY_TD_WHEN_UTROGESTAN_BLOCKED',
    targetOptions: ['opt_transdermal_e2_plus_duphaston'],
    modifiable: false,
    guidelineCitation: 'מניעת כפילות כרטיסים כאשר אוטרוגסטן נפסל',
    knowledgeSource: SUM_04,
    when: (ctx) => ctx.blocksUtrogestan && !ctx.duphastonFailed,
    factsUsed: (ctx) => ({
      peanutOrSoyAllergy: ctx.data.medicalHistory.peanutOrSoyAllergy,
      priorUtrogestanFailed: Boolean(ctx.utrogestanFailed)
    }),
    reasonHebrew: () =>
      'מאחר שאוטרוגסטן נפסל עבור המטופלת, דופסטון (Duphaston 10mg) הוצב אוטומטית כפרוגסטוגן בכרטיס האסטרדיול העורי הראשי.'
  },
  {
    id: 'VETO_OPT_EVOREL_CONTI_INSUFFICIENT_FOR_HIGH_POI_DOSE',
    targetOptions: ['opt_evorel_conti_patch'],
    modifiable: false,
    guidelineCitation: 'ASRM/ESHRE POI 2024 / BMS Proportional Dosing',
    knowledgeSource: SUM_04,
    when: (ctx) => ctx.isHighEstrogenTier,
    factsUsed: (ctx) => ({ estrogenDoseTier: ctx.estrogenDoseTier, age: ctx.data.age }),
    reasonHebrew: () =>
      'ב-POI / מנופאוזה מוקדמת (<45) נדרש מינון אסטרדיול פיזיולוגי גבוה (75–100 מק"ג מדבקה או 2–4 מנות ג׳ל) עם הכפלת פרוגסטוגן, ולא מדבקת Evorel Conti במינון 50 מק"ג קבוע.'
  },
  {
    id: 'VETO_OPT_EVOREL_CONTI_SENSITIVITY_OR_PRIOR_INTOLERANCE',
    targetOptions: ['opt_evorel_conti_patch'],
    modifiable: true,
    unblockHintHebrew: 'העדפת ג׳ל אסטרדיול עורי ללא דבק מדבקה.',
    guidelineCitation: 'Red Whale Troubleshooting HRT 04 / Cases',
    knowledgeSource: SUM_10,
    when: (ctx) => ctx.evorelContiDisqualified,
    factsUsed: (ctx) => ({
      patchAdhesiveSensitivity: ctx.data.medicalHistory.patchAdhesiveSensitivity,
      priorEvorelContiStopped: ctx.evorelContiFailed?.reasonStopped
    }),
    reasonHebrew: () =>
      'מדבקת אוורל קונטי (Evorel Conti) סוננה עקב רגישות לדבק מדבקות או אי-סבילות בטיפול קודם.'
  },
  {
    id: 'VETO_OPT_MIRENA_PRIOR_INTOLERANCE',
    targetOptions: ['opt_mirena_plus_transdermal_e2'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    when: (ctx) =>
      !ctx.mhtBlocked &&
      !ctx.meningiomaBlocksProgestogen &&
      ctx.needsEndometrialProtection &&
      Boolean(ctx.mirenaFailed),
    factsUsed: (ctx) => ({ priorMirenaStoppedReason: ctx.mirenaFailed?.reasonStopped }),
    reasonHebrew: (ctx) =>
      `התקן מירנה סונן עקב ניסיון עבר שהופסק (${ctx.mirenaFailed?.reasonStopped}).`,
    auditLogMessage: (ctx) =>
      `התקן מירנה סונן עקב ניסיון עבר שהופסק (${ctx.mirenaFailed?.reasonStopped}).`
  },
  {
    id: 'VETO_OPT_ORAL_FEMOSTON_OR_E2_PRIOR_INTOLERANCE',
    targetOptions: ['opt_oral_mht_regimen'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    when: (ctx) =>
      ctx.needsEndometrialProtection
        ? Boolean(ctx.oralFemostonFailed)
        : Boolean(ctx.estrofemFailed && ctx.progynovaFailed),
    factsUsed: (ctx) => ({
      oralFemostonStopped: ctx.oralFemostonFailed?.reasonStopped,
      estrofemStopped: ctx.estrofemFailed?.reasonStopped,
      progynovaStopped: ctx.progynovaFailed?.reasonStopped
    }),
    reasonHebrew: (ctx) =>
      ctx.needsEndometrialProtection
        ? `פמוסטון (Femoston) סונן עקב ניסיון עבר שהופסק (${ctx.oralFemostonFailed?.reasonStopped}).`
        : 'אסטרופם ופרוגינובה סוננו עקב אי-סבילות בטיפול עבר.',
    auditLogMessage: (ctx) =>
      !ctx.mhtBlocked && ctx.routePreference !== 'TRANSDERMAL_MANDATORY' && ctx.oralFemostonFailed
        ? `Femoston סונן עקב ניסיון עבר שהופסק (${ctx.oralFemostonFailed?.reasonStopped}).`
        : undefined
  },
  {
    id: 'VETO_OPT_ORAL_ACTIVELLE_EVIANA_PRIOR_INTOLERANCE',
    targetOptions: ['opt_oral_activelle_eviana'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    when: (ctx) => Boolean(ctx.activelleFailed && ctx.evianaFailed),
    factsUsed: (ctx) => ({
      activelleStopped: ctx.activelleFailed?.reasonStopped,
      evianaStopped: ctx.evianaFailed?.reasonStopped
    }),
    reasonHebrew: () => 'אקטיבל ואוויאנה סוננו עקב אי-סבילות בטיפול עבר.'
  },
  {
    id: 'VETO_OPT_ORAL_NOVOFEM_PROGYLUTON_PRIOR_INTOLERANCE',
    targetOptions: ['opt_oral_novofem_cyclic'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    when: (ctx) => Boolean(ctx.novofemFailed && ctx.progylutonFailed),
    factsUsed: (ctx) => ({
      novofemStopped: ctx.novofemFailed?.reasonStopped,
      progylutonStopped: ctx.progylutonFailed?.reasonStopped
    }),
    reasonHebrew: () => 'נובופם ופרוגילוטון סוננו עקב אי-סבילות בטיפול עבר.'
  },
  {
    id: 'VETO_OPT_ANGELIQ_RENAL_OR_POTASSIUM_OR_PRIOR_FAIL',
    targetOptions: ['opt_oral_angeliq'],
    modifiable: false,
    guidelineCitation: 'Angeliq SmPC / Red Whale Drug Interactions 14',
    knowledgeSource: SUM_09,
    when: (ctx) => ctx.ckdOrAceArb || Boolean(ctx.angeliqFailed),
    factsUsed: (ctx) => ({
      chronicKidneyDiseaseOrSolitaryKidney: ctx.data.medicalHistory.chronicKidneyDiseaseOrSolitaryKidney,
      takingAceArbOrPotassiumSparing: ctx.data.medications.takingAceArbOrPotassiumSparing,
      priorAngeliqFailed: Boolean(ctx.angeliqFailed)
    }),
    reasonHebrew: (ctx) =>
      ctx.angeliqFailed
        ? `אנג׳ליק סונן עקב אי-סבילות בטיפול עבר (${ctx.angeliqFailed.reasonStopped}).`
        : 'אנג׳ליק (מכיל דרוספירנון אנטי-מינרלוקורטיקואידי) נפסל באי-ספיקת כליות / כליה בודדת או בשילוב ACEi / ARB / משתנים משמרי אשלגן מחשש להיפרקלמיה.'
  },
  {
    id: 'VETO_OPT_DUAVIVE_PRIOR_INTOLERANCE',
    targetOptions: ['opt_duavive_progestogen_free'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    when: (ctx) => Boolean(ctx.duaviveFailed),
    factsUsed: (ctx) => ({ duaviveStopped: ctx.duaviveFailed?.reasonStopped }),
    reasonHebrew: (ctx) => `דואביב סונן עקב ניסיון עבר שהופסק (${ctx.duaviveFailed?.reasonStopped}).`
  },
  {
    id: 'VETO_OPT_LIVIAL_AGE_60_OR_PRIOR_INTOLERANCE',
    targetOptions: ['opt_oral_livial_tibolone'],
    modifiable: false,
    guidelineCitation: 'NICE NG23 / Livial SmPC (LIFT Study)',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.data.age >= 60 || Boolean(ctx.livialFailed),
    factsUsed: (ctx) => ({ age: ctx.data.age, priorLivialFailed: Boolean(ctx.livialFailed) }),
    reasonHebrew: (ctx) =>
      ctx.livialFailed
        ? `ליביאל סונן עקב ניסיון עבר שהופסק (${ctx.livialFailed.reasonStopped}).`
        : 'ליביאל (טיבולון 2.5 מ"ג) נפסל להתחלה בגיל ≥60 עקב עלייה בסיכון לשבץ מוחי.'
  },
  {
    id: 'VETO_OPT_VEOZA_LIVER_OR_ABNORMAL_LFT',
    targetOptions: ['opt_nonhormonal_nk3_veoza'],
    modifiable: true,
    unblockHintHebrew: 'בירור וחזרת תפקודי הכבד (ALT/AST < 2x ULN ובילירובין תקין) לנורמה.',
    guidelineCitation: 'משרד הבריאות / EMA Veoza Hepatotoxicity Alert 2025',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.liverBlocked,
    factsUsed: (ctx) => ({
      activeLiverDiseaseOrPorphyria: ctx.data.medicalHistory.activeLiverDiseaseOrPorphyria,
      lftStatus: ctx.data.lftStatus
    }),
    reasonHebrew: () => 'ויוזה (Veoza – חוסם NK3) סוננה עקב מחלת כבד או תפקודי כבד חריגים.',
    auditLogMessage: () => 'ויוזה (Veoza – חוסם NK3) סוננה עקב מחלת כבד או תפקודי כבד חריגים.'
  },
  {
    id: 'VETO_OPT_VEOZA_PRIOR_INTOLERANCE',
    targetOptions: ['opt_nonhormonal_nk3_veoza'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    when: (ctx) => !ctx.liverBlocked && Boolean(ctx.veozaFailed),
    factsUsed: (ctx) => ({ priorVeozaStoppedReason: ctx.veozaFailed?.reasonStopped }),
    reasonHebrew: (ctx) => `ויוזה סוננה עקב ניסיון עבר שהופסק (${ctx.veozaFailed?.reasonStopped}).`,
    auditLogMessage: (ctx) => `ויוזה סוננה עקב ניסיון עבר שהופסק (${ctx.veozaFailed?.reasonStopped}).`
  },
  {
    id: 'VETO_OPT_SSRI_SNRI_PRIOR_INTOLERANCE',
    targetOptions: ['opt_nonhormonal_snri_ssri'],
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_08,
    when: (ctx) => Boolean(ctx.ssriFailed),
    factsUsed: (ctx) => ({ priorSsriStoppedReason: ctx.ssriFailed?.reasonStopped }),
    reasonHebrew: (ctx) =>
      `ונלפקסין ואציטלופרם סוננו עקב אי-סבילות מתועדת לשניהם (${ctx.ssriFailed?.reasonStopped}).`,
    auditLogMessage: (ctx) => `SSRI/SNRI סוננו עקב ניסיון עבר שהופסק (${ctx.ssriFailed?.reasonStopped}).`
  }
];

// ============================================================================
// 3. ISRAELI DRUG ARSENAL VETO RULES (Shared by drugArsenal.ts & DecisionTrace!)
// ============================================================================
const SYSTEMIC_HORMONAL_DRUG_CATEGORIES: IsraeliDrugItem['category'][] = [
  'ESTROGEN_TRANSDERMAL',
  'ESTROGEN_ORAL',
  'PROGESTOGEN',
  'COMBINED_TRANSDERMAL',
  'COMBINED_ORAL',
  'TSEC_TIBOLONE'
];

export const ARSENAL_DRUG_VETO_RULES: ArsenalDrugVetoRule[] = [
  {
    id: 'VETO_DRUG_SYSTEMIC_MHT_BLOCKED',
    domain: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: false,
    guidelineCitation: 'NICE NG23 2024 / AHA PREVENT / BMS',
    knowledgeSource: SUM_06,
    appliesToDrug: (drug) => SYSTEMIC_HORMONAL_DRUG_CATEGORIES.includes(drug.category),
    when: (ctx) => ctx.mhtBlocked,
    factsUsed: (ctx) => ({
      systemicMhtContraindicated: ctx.gate.systemicMhtContraindicated,
      preventTrafficLight: ctx.prevent.mhtTrafficLight
    }),
    reasonHebrew: (ctx) =>
      ctx.gate.systemicMhtContraindicated
        ? `תכשיר הורמונלי סיסטמי נפסל עקב התווית נגד: ${ctx.gate.contraindicationNotices.join(' | ')}`
        : 'תכשיר הורמונלי סיסטמי נפסל עקב סיכון קרדיו-וסקולרי גבוה במחשבון AHA PREVENT (רמזור אדום).'
  },
  {
    id: 'VETO_DRUG_MENINGIOMA_BLOCKS_PROGESTOGENS',
    domain: 'DRUG_VETO',
    modifiable: false,
    guidelineCitation: 'EMA / BMS Meningioma & Progestogens',
    knowledgeSource: SUM_06,
    appliesToDrug: (drug) =>
      ['PROGESTOGEN', 'COMBINED_TRANSDERMAL', 'COMBINED_ORAL'].includes(drug.category) ||
      drug.id === 'livial',
    when: (ctx) => ctx.meningiomaBlocksProgestogen,
    factsUsed: () => ({ meningiomaHistory: true }),
    reasonHebrew: () =>
      'בהיסטוריה של מנינגיומה נמנעים מתכשירים המכילים פרוגסטוגנים או טיבולון (קולטני PR במנינגיומה).'
  },
  {
    id: 'VETO_DRUG_ORAL_HORMONE_MANDATORY_TRANSDERMAL',
    domain: 'ROUTE_MANDATORY_TRANSDERMAL',
    modifiable: true,
    unblockHintHebrew: 'התכשיר הוא פומי ונפסל כל עוד קיימת חובת מתן עורי (BMI ≥ 30, סיכון VTE, מיגרנה עם אאורה, גיל ≥60, סוכרת, ל"ד לא מאוזן או אינטראקציה).',
    guidelineCitation: 'NICE NG23 2024 / BMS VTE Guideline',
    knowledgeSource: SUM_05,
    appliesToDrug: (drug) =>
      ['ESTROGEN_ORAL', 'COMBINED_ORAL', 'TSEC_TIBOLONE'].includes(drug.category),
    when: (ctx) => ctx.mandatoryTransdermal,
    factsUsed: (ctx) => ({
      mandatoryTransdermal: ctx.mandatoryTransdermal,
      bmi: ctx.data.bmi,
      age: ctx.data.age
    }),
    reasonHebrew: (ctx) =>
      `תכשיר פומי סונן עקב חובת מתן עורי בפרופיל המטופלת: ${ctx.routeRationale.join(' | ')}`
  },
  {
    id: 'VETO_DRUG_PROGESTOGEN_OR_DUAVIVE_UNNECESSARY_POST_HYSTERECTOMY',
    domain: 'DRUG_VETO',
    modifiable: false,
    guidelineCitation: 'NICE NG23 / BMS Regimens',
    knowledgeSource: SUM_03,
    appliesToDrug: (drug) =>
      ['PROGESTOGEN', 'COMBINED_TRANSDERMAL', 'COMBINED_ORAL'].includes(drug.category) ||
      drug.id === 'duavive',
    when: (ctx) => !ctx.needsEndometrialProtection,
    factsUsed: (ctx) => ({
      hadHysterectomy: ctx.data.hadHysterectomy,
      hadEndometriosis: ctx.data.medicalHistory.hadEndometriosis,
      cervixConserved: Boolean(ctx.data.cervixConserved)
    }),
    reasonHebrew: () =>
      'לאחר כריתת רחם ללא אנדומטריוזיס שיורי אין צורך בפרוגסטוגן, בתכשיר משולב או בדואביב (ניתן אסטרוגן בלבד).'
  },
  {
    id: 'VETO_DRUG_CONTINUOUS_POSTMENOPAUSE_ONLY_UNDER_12M',
    domain: 'DRUG_VETO',
    modifiable: true,
    unblockHintHebrew: 'התכשיר מיועד לפוסט-מנופאוזה וייפתח לאחר השלמת 12 חודשי אל-ווסת (בפרי-מנופאוזה נדרש משטר ציקלי או מירנה).',
    guidelineCitation: 'BMS Regimens 2024 / SmPC',
    knowledgeSource: SUM_03,
    appliesToDrug: (drug) =>
      ['evorel_conti', 'activelle_eviana_novofem', 'angeliq', 'duavive', 'intrarosa'].includes(
        drug.id
      ),
    when: (ctx) => !ctx.isPostmenopausalOver1Year,
    factsUsed: (ctx) => ({
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod,
      cyclePattern: ctx.data.cyclePattern
    }),
    reasonHebrew: (_ctx, drug) =>
      drug.id === 'intrarosa'
        ? 'אינטררוזה (פראסטרון נרתיקי) מאושרת לפוסט-מנופאוזה בלבד (>12 חודשים מהווסת האחרונה).'
        : `${drug.hebrewName} הוא תכשיר רציף ללא הפסקה המיועד לפוסט-מנופאוזה בלבד (>12 חודשים מהווסת האחרונה) למניעת דימומים לא סדירים.`
  },
  {
    id: 'VETO_DRUG_NOVOFEM_CYCLIC_SUPERSEDED_IN_POSTMENOPAUSE',
    domain: 'DRUG_VETO',
    modifiable: false,
    guidelineCitation: 'BMS Regimens 2024',
    knowledgeSource: SUM_03,
    appliesToDrug: (drug) => drug.id === 'novofem',
    when: (ctx) => ctx.isPostmenopausalOver1Year,
    factsUsed: (ctx) => ({
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod,
      cyclePattern: ctx.data.cyclePattern
    }),
    reasonHebrew: () =>
      'נובופם הוא משטר ציקלי לפרי-מנופאוזה הגורם לדמם גמילה חודשי; בפוסט-מנופאוזה (>12 חודשי אל-ווסת) עוברים למשטר רציף ללא דימום (כגון Activelle / Eviana / Femoston Conti).'
  },
  {
    id: 'VETO_DRUG_UTROGESTAN_PEANUT_SOY_OR_INTOLERANCE',
    domain: 'DRUG_VETO',
    modifiable: false,
    guidelineCitation: 'Utrogestan SmPC / ד"ר סרבניק',
    knowledgeSource: SUM_04,
    appliesToDrug: (drug) => drug.id === 'utrogestan',
    when: (ctx) =>
      ctx.data.medicalHistory.peanutOrSoyAllergy || ctx.hardDisqualifiedKeys.has('UTROGESTAN_ORAL'),
    factsUsed: (ctx) => ({
      peanutOrSoyAllergy: ctx.data.medicalHistory.peanutOrSoyAllergy,
      priorUtrogestanFailed: ctx.hardDisqualifiedKeys.has('UTROGESTAN_ORAL')
    }),
    reasonHebrew: (ctx) =>
      ctx.data.medicalHistory.peanutOrSoyAllergy
        ? 'אוטרוגסטן מכיל לציטין סויה – אסור בהחלט באלרגיה לבוטנים או סויה (מוחלף ב-Duphaston או מירנה).'
        : `אוטרוגסטן סונן עקב אי-סבילות בטיפול עבר (${ctx.utrogestanFailed?.reasonStopped}).`
  },
  {
    id: 'VETO_DRUG_PATCH_ADHESIVE_OR_INTOLERANCE',
    domain: 'DRUG_VETO',
    modifiable: true,
    guidelineCitation: 'Red Whale Troubleshooting HRT 04',
    knowledgeSource: SUM_03,
    appliesToDrug: (drug) => drug.route === 'TRANSDERMAL_PATCH',
    when: (ctx, drug) => {
      if (ctx.data.medicalHistory.patchAdhesiveSensitivity || ctx.hardDisqualifiedKeys.has('EVOREL_PATCH')) {
        return true;
      }
      if (drug.id === 'evorel_patch') return ctx.hardDisqualifiedKeys.has('EVOREL_50_100');
      if (drug.id === 'evorel_conti') return ctx.hardDisqualifiedKeys.has('EVOREL_CONTI');
      return false;
    },
    factsUsed: (ctx) => ({
      patchAdhesiveSensitivity: ctx.data.medicalHistory.patchAdhesiveSensitivity,
      priorPatchFailed: Boolean(ctx.patchFailed || ctx.evorelContiFailed)
    }),
    reasonHebrew: () => 'מדבקות עוריות סוננו עקב רגישות לדבק מדבקות או פריחה/אי-סבילות בניסיון קודם.'
  },
  {
    id: 'VETO_DRUG_ANGELIQ_RENAL_OR_POTASSIUM_MEDS',
    domain: 'DRUG_VETO',
    modifiable: false,
    guidelineCitation: 'Angeliq SmPC / Red Whale Drug Interactions 14',
    knowledgeSource: SUM_09,
    appliesToDrug: (drug) => drug.id === 'angeliq',
    when: (ctx) => ctx.ckdOrAceArb,
    factsUsed: (ctx) => ({
      chronicKidneyDiseaseOrSolitaryKidney: ctx.data.medicalHistory.chronicKidneyDiseaseOrSolitaryKidney,
      takingAceArbOrPotassiumSparing: ctx.data.medications.takingAceArbOrPotassiumSparing
    }),
    reasonHebrew: () =>
      'אנג׳ליק (מכיל דרוספירנון אנטי-מינרלוקורטיקואידי) נפסל באי-ספיקת כליות / כליה בודדת או בשילוב תרופות המעלות אשלגן (ACEi/ARB/ספירונולקטון).'
  },
  {
    id: 'VETO_DRUG_LIVIAL_AGE_60_OR_EARLY_TRANSITION',
    domain: 'DRUG_VETO',
    modifiable: false,
    guidelineCitation: 'NICE NG23 / Livial SmPC (LIBERATE / LIFT)',
    knowledgeSource: SUM_03,
    appliesToDrug: (drug) => drug.id === 'livial',
    when: (ctx) => ctx.data.age >= 60 || !ctx.isPostmenopausalOver1Year,
    factsUsed: (ctx) => ({
      age: ctx.data.age,
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod
    }),
    reasonHebrew: (ctx) =>
      ctx.data.age >= 60
        ? 'ליביאל (טיבולון) אינו מומלץ להתחלה בגיל ≥60 עקב עלייה בסיכון לשבץ מוחי.'
        : 'ליביאל מיועד לפוסט-מנופאוזה בלבד (לפחות 12 חודשים מהווסת האחרונה).'
  },
  {
    id: 'VETO_DRUG_VEOZA_LIVER_OR_PRIOR_FAIL',
    domain: 'DRUG_VETO',
    modifiable: true,
    unblockHintHebrew: 'וידוא תפקודי כבד תקינים (ALT/AST < 2x ULN ובילירובין תקין).',
    guidelineCitation: 'משרד הבריאות / EMA Veoza 2025',
    knowledgeSource: SUM_08,
    appliesToDrug: (drug) => drug.id === 'veoza',
    when: (ctx) => ctx.liverBlocked || ctx.hardDisqualifiedKeys.has('VEOZA_NK3'),
    factsUsed: (ctx) => ({
      liverBlocked: ctx.liverBlocked,
      lftStatus: ctx.data.lftStatus,
      priorVeozaFailed: ctx.hardDisqualifiedKeys.has('VEOZA_NK3')
    }),
    reasonHebrew: (ctx) =>
      ctx.liverBlocked
        ? 'ויוזה (Fezolinetant) נפסלה עקב מחלת כבד פעילה או תפקודי כבד חריגים.'
        : `ויוזה סוננה עקב ניסיון עבר שהופסק (${ctx.veozaFailed?.reasonStopped}).`
  },
  {
    id: 'VETO_DRUG_INTRAROSA_OR_TESTO_BREAST_CA_ENDOCRINE',
    domain: 'DRUG_VETO',
    modifiable: false,
    guidelineCitation: 'NICE NG23 2024 / BMS GSM & Breast Cancer',
    knowledgeSource: SUM_08,
    appliesToDrug: (drug) => drug.id === 'intrarosa' || drug.id === 'testosterone_hsdd',
    when: (ctx) => ctx.hasBreastCaOrEndocrineTx,
    factsUsed: (ctx) => ({
      breastCancerHistory: ctx.data.medicalHistory.breastCancerHistory,
      takingTamoxifen: ctx.data.medications.takingTamoxifen,
      takingAromataseInhibitors: ctx.data.medications.takingAromataseInhibitors
    }),
    reasonHebrew: () =>
      'אינטררוזה (DHEA) וטסטוסטרון נפסלים בהיסטוריה של סרטן שד או תחת טיפול אנדוקריני אונקולוגי (טמוקסיפן / מעכב ארומטאז).'
  },
  {
    id: 'VETO_DRUG_VAGINAL_ESTROGEN_AROMATASE_INHIBITOR',
    domain: 'DRUG_VETO',
    modifiable: true,
    unblockHintHebrew: 'מיצוי תכשירי לחות לא-הורמונליים תחילה; שקילת אסטרוגן נרתיקי תחת מעכב ארומטאז מחייבת תיאום מתועד עם האונקולוג/ית (NICE 2024).',
    guidelineCitation: 'NICE NG23 2024 / BMS GSM in Breast Cancer',
    knowledgeSource: SUM_08,
    appliesToDrug: (drug) => drug.id === 'vagifem_ovestin',
    when: (ctx) => ctx.data.medications.takingAromataseInhibitors,
    factsUsed: (ctx) => ({
      takingAromataseInhibitors: ctx.data.medications.takingAromataseInhibitors
    }),
    reasonHebrew: () =>
      'אסטרוגן נרתיקי מקומי אינו מוצג אוטומטית תחת מעכב ארומטאז פעיל (קו ראשון לחות לא-הורמונלית; דורש אישור אונקולוגי פרטני).'
  },
  {
    id: 'VETO_DRUG_TESTOSTERONE_STEPWISE_STAGE3_OR_LIVER',
    domain: 'DRUG_VETO',
    modifiable: true,
    unblockHintHebrew: 'טסטוסטרון עורי נפתח בביקור המעקב (שלב 3) אם HSDD נמשך למרות איזון אסטרדיול עורי וטיפול ב-GSM (ובתנאי שתפקודי הכבד תקינים).',
    guidelineCitation: 'NICE NG23 2024 / BMS / IMS / ACOG 2026',
    knowledgeSource: SUM_08,
    appliesToDrug: (drug) => drug.id === 'testosterone_hsdd',
    when: (ctx, _drug, options) => ctx.liverBlocked || !options?.includeStage3FollowUpDrugs,
    factsUsed: (ctx, _drug, options) => ({
      liverBlocked: ctx.liverBlocked,
      isStage3FollowUp: Boolean(options?.includeStage3FollowUpDrugs)
    }),
    reasonHebrew: (ctx) =>
      ctx.liverBlocked
        ? 'טסטוסטרון נפסל עקב מחלת כבד או הפרעה בתפקודי כבד.'
        : 'טסטוסטרון סיסטמי אינו קו ראשון בשלב התחלת הטיפול (שלב 2) – תחילה מאזנים אסטרדיול עורי + טיפול מקומי ב-GSM, ומעריכים הוספת טסטוסטרון במעקב (שלב 3).'
  },
  {
    id: 'VETO_DRUG_PRIOR_INTOLERANCE_SPECIFIC_PRODUCT',
    domain: 'DRUG_VETO',
    modifiable: true,
    guidelineCitation: 'התאמה להיסטוריית טיפולי עבר של המטופלת',
    knowledgeSource: SUM_10,
    appliesToDrug: () => true,
    when: (ctx, drug) => {
      if (drug.id === 'estrogel') return Boolean(ctx.gelFailed);
      if (drug.id === 'duphaston') return Boolean(ctx.duphastonFailed);
      if (drug.id === 'mirena') return Boolean(ctx.mirenaFailed);
      if (drug.id === 'estrofem') return Boolean(ctx.estrofemFailed);
      if (drug.id === 'progynova') return Boolean(ctx.progynovaFailed);
      if (drug.id === 'femoston_family') {
        return Boolean(
          ctx.hardDisqualifiedKeys.has('ORAL_FEMOSTON') ||
            (ctx.femoston110Failed && ctx.femostonContiFailed) ||
            (ctx.isPostmenopausalOver1Year ? ctx.femostonContiFailed : ctx.femoston110Failed)
        );
      }
      if (drug.id === 'activelle_eviana_novofem') {
        return Boolean(ctx.activelleFailed && ctx.evianaFailed);
      }
      if (drug.id === 'novofem') return Boolean(ctx.novofemFailed);
      if (drug.id === 'angeliq') return Boolean(ctx.angeliqFailed);
      if (drug.id === 'duavive') return Boolean(ctx.duaviveFailed);
      if (drug.id === 'livial') return Boolean(ctx.livialFailed);
      if (drug.id === 'venlafaxine_escitalopram') return Boolean(ctx.ssriFailed);
      if (drug.id === 'gabapentin_oxybutynin') {
        return Boolean(ctx.gabapentinFailed && ctx.oxybutyninFailed);
      }
      if (drug.id === 'vagifem_ovestin') return Boolean(ctx.vagifemFailed && ctx.ovestinFailed);
      if (drug.id === 'intrarosa') return Boolean(ctx.intrarosaFailed);
      return false;
    },
    factsUsed: (_ctx, drug) => ({
      drugId: drug.id,
      disqualifiedByPriorIntolerance: true
    }),
    reasonHebrew: (_ctx, drug) =>
      `${drug.hebrewName} סונן עקב תופעות לוואי או אי-סבילות בניסיון טיפולי קודם שתועד בתיק.`
  }
];

export function evaluateArsenalDrugsWithTrace(
  arsenal: IsraeliDrugItem[],
  ctx: ResolvedTablesContext,
  options?: { includeStage3FollowUpDrugs?: boolean }
): {
  eligibleDrugs: IsraeliDrugItem[];
  arsenalTraces: Record<string, DrugTrace>;
} {
  const eligibleDrugs: IsraeliDrugItem[] = [];
  const arsenalTraces: Record<string, DrugTrace> = {};

  for (const drug of arsenal) {
    const vetoes: FiredVetoRecord[] = [];
    for (const rule of ARSENAL_DRUG_VETO_RULES) {
      if (!rule.appliesToDrug(drug)) continue;
      if (!rule.when(ctx, drug, options)) continue;
      vetoes.push({
        ruleId: rule.id,
        domain: rule.domain,
        modifiable: rule.modifiable,
        reasonHebrew: rule.reasonHebrew(ctx, drug),
        unblockHintHebrew: rule.unblockHintHebrew,
        guidelineCitation: rule.guidelineCitation,
        knowledgeSource: rule.knowledgeSource,
        factsUsed: rule.factsUsed(ctx, drug, options)
      });
    }

    const isVetoed = vetoes.length > 0;
    if (!isVetoed) {
      eligibleDrugs.push(drug);
    }

    arsenalTraces[drug.id] = {
      drugId: drug.id,
      hebrewName: drug.hebrewName,
      brandName: drug.brandName,
      category: drug.category,
      route: drug.route,
      status: isVetoed ? 'VETOED' : 'ELIGIBLE',
      vetoes
    };
  }

  return { eligibleDrugs, arsenalTraces };
}
