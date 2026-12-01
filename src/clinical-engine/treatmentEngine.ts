import { buildClinicalContext } from './context/buildClinicalContext';
import { ISRAELI_DRUG_ARSENAL } from './data/drugArsenal';
import { DecisionTrace } from './explain/traceTypes';
import { buildHolisticCareSuite } from './holisticLifestyleEngine';
import {
  buildLocalGsmOptions,
  evaluateSystemicOptionsAndTrace
} from './options/candidateCatalog';
import {
  evaluateArsenalDrugsWithTrace,
  resolveTablesAndRoute
} from './rules/routeAndDrugVetoRules';
import {
  Stage1Data,
  Stage2Recommendations,
  TestosteroneHsddOption
} from './types';

export function buildStage3TestosteroneOption(
  data: Stage1Data,
  persistentHsddInFollowUp: boolean
): TestosteroneHsddOption | undefined {
  const hasBreastCaOrEndocrineTx =
    data.medicalHistory.breastCancerHistory ||
    data.medications.takingTamoxifen ||
    data.medications.takingAromataseInhibitors;
  const liverBlocked =
    data.medicalHistory.activeLiverDiseaseOrPorphyria || data.lftStatus === 'ABNORMAL';

  if (hasBreastCaOrEndocrineTx || liverBlocked || !persistentHsddInFollowUp) {
    return undefined;
  }

  return {
    id: 'hsdd_transdermal_testosterone',
    recommended: true,
    titleHebrew:
      'ניסיון טיפולי בטסטוסטרון עורי במינון נשי פיזיולוגי (עבור HSDD עמיד במעקב לאחר מיצוי אסטרוגן + GSM)',
    brandAndDoseHebrew:
      'ג׳ל טסטוסטרון 1% המשווק בישראל (AndroGel 50mg / Testomax במינון נשי Off-label: ~5 מ"ג ליום = טיפה בגודל אפונה; שקיק 50 מ"ג מספיק ל-8–10 ימים)',
    scheduleHebrew:
      'ניסיון מוגדר של 3–6 חודשים במריחה יומית על עור נקי ויבש בירך החיצונית או השוק התחתונה',
    prerequisitesHebrew: [
      'וידוא שהאסטרוגן הסיסטמי ניתן דרך העור (ג׳ל/מדבקה) – אסטרוגן פומי מעלה SHBG ומפחית טסטוסטרון חופשי!',
      'וידוא שטופלו יובש/כאב נרתיקי (GSM), הפרעות שינה ותרופות הפוגעות בחשק (כגון SSRI/SNRI) בטרם הוספת טסטוסטרון (NICE 2024 / BMS / IMS).'
    ],
    prosHebrew: [
      'הטיפול התרופתי המבוסס היחיד לשיפור חשק מיני ב-HSDD הנמשך למרות איזון אסטרוגני מיטבי (בפוסט-מנופאוזה ולאחר BSO/RRSO).'
    ],
    monitoringProtocolHebrew: [
      'בדיקת דם ל-Total Testosterone ו-SHBG לפני תחילת הטיפול (בסיס).',
      'בדיקת דם חוזרת כעבור 3–6 שבועות ובהמשך כל 6–12 חודשים לוודא שהרמה נותרת בטווח הפיזיולוגי הנשי.',
      'הערכת תגובה קלינית בתום 3–6 חודשים: להפסיק אם אין שיפור בחשק המיני או אם מופיעים אקנה/שיעור יתר (ולשים לב להעדר מידע בטיחות לבבי/אונקולוגי ארוך-טווח מעבר לניסיון מבוקר).'
    ],
    patientInstructionsHebrew:
      'טיפול ב-HSDD במעקב: מרחי טיפה קטנה בגודל אפונה של ג׳ל טסטוסטרון (אנדרוג׳ל / טסטומקס – שקיק אחד של 50 מ"ג מספיק ל-8 עד 10 ימים!) על עור נקי בירך החיצונית/שוק מדי יום, שטפי ידיים מיד במים וסבון, ובצעי בדיקת דם לרמת טסטוסטרון ו-SHBG בעוד 4–6 שבועות.'
  };
}

export function formulateTreatment(data: Stage1Data): Stage2Recommendations & { decisionTrace: DecisionTrace } {
  // Layer 1: Canonical Clinical Context (calculators & derived phenotypes computed once)
  const baseCtx = buildClinicalContext(data);

  // Layer 2 & 3a: Decision Tables (DoseTier, Regimen, Progestogen Pairing) & Route Restriction Rules
  const { resolved, tableMatches, routeRestrictionFactors } = resolveTablesAndRoute(baseCtx);

  // Layer 3b, 4 & 5: Option Veto Rules + Additive Scoring Rules + Israeli Product Card Presentation
  const { rankedOptions, optionTraces, excludedReasonsAudit } =
    evaluateSystemicOptionsAndTrace(resolved);

  // Unified Israeli Drug Arsenal Trace (shared with getEligibleArsenalForPatient)
  const { arsenalTraces } = evaluateArsenalDrugsWithTrace(ISRAELI_DRUG_ARSENAL, resolved, {
    includeStage3FollowUpDrugs: false
  });

  // Local GSM Options & Stepwise HSDD Guidance
  const localGsmOptions = buildLocalGsmOptions(resolved, excludedReasonsAudit);

  const testosteroneOption: TestosteroneHsddOption | undefined = undefined;
  let hsddStepwiseNoteHebrew: string | undefined;
  if (resolved.sym.hasSignificantHsdd && !resolved.hasBreastCaOrEndocrineTx && !resolved.liverBlocked) {
    hsddStepwiseNoteHebrew =
      'גישה דו-שלבית לתלונת ירידה בחשק המיני (HSDD – לפי NICE 2024, BMS, IMS ו-ACOG 2026): בשלב הראשון (שלב 2) אין מתחילים טסטוסטרון סיסטמי, אלא מתעדפים אסטרדיול עורי (שאינו מעלה SHBG ואינו מפחית טסטוסטרון חופשי – בניגוד לאסטרוגן פומי!) יחד עם טיפול מקומי ביובש/כאב נרתיקי (GSM) ואיזון שינה. בביקור המעקב (שלב 3), במידה שירידת החשק המיני ממשיכה להטריד למרות איזון אסטרוגני ומקומי מיטבי – תוצע הוספת ניסיון מבוקר של 3–6 חודשים בטסטוסטרון עורי במינון נשי (~5 מ"ג/יום).';
  }

  const holisticCare = buildHolisticCareSuite(data);

  const bleedingOrUterinePoint = resolved.mhtBlocked
    ? !data.hadHysterectomy &&
      (data.monthsSinceLastPeriod >= 12 || data.cyclePattern === 'AMENORRHEA_OVER_12_MONTHS')
      ? 'מעקב גינקולוגי: הטיפול הלא-הורמונלי אינו גורם לדימום ווסתי – כל הופעת דימום נרתיקי מחייבת בדיקת רופא/ת נשים.'
      : 'ניטור בטיחות: יש להקפיד על בדיקות המעקב והסקר המותאמות אישית שהוגדרו עבורך.'
    : resolved.needsEndometrialProtection
    ? resolved.endoRisk.riskTier === 'HIGH'
      ? 'דימומים תחת טיפול הורמונלי: בשל גורמי סיכון לרירית הרחם, יש לדווח לרופא/ה על כל הופעת דימום בלתי צפוי לצורך בדיקת אולטרסאונד נרתיקי (TVS).'
      : 'דימומים תחת טיפול הורמונלי: הכתמות קלות שכיחות ב-3–6 החודשים הראשונים; יש לדווח אם מופיע דימום כבד, ממושך או חדש לאחר חצי שנה.'
    : 'לאחר כריתת רחם: הטיפול מבוסס על אסטרוגן בלבד ללא צורך בפרוגסטוגן וללא דימום צפוי (בכל הופעת הכתמה/דמם חריג יש לפנות לבדיקה).';

  const patientExpectationPoints: string[] = [
    'ציר זמן לשיפור: הקלה ראשונית בגלי חום ושינה מתחילה תוך 1–4 שבועות (תחת ויוזה לרוב כבר בשבוע הראשון, ותחת MHT או SSRI/SNRI תוך 2–4 שבועות), והשפעה מלאה מוערכת בביקור מעקב כעבור 3 חודשים.',
    bleedingOrUterinePoint,
    resolved.contraceptionEval.needsContraception
      ? `מניעת הריון: טיפול הורמונלי לגיל המעבר (HRT) אינו מונע הריון! ${resolved.contraceptionEval.contraceptionRuleHebrew}`
      : '',
    resolved.boneRisk.riskTier !== 'LOW' ? resolved.boneRisk.guidanceHebrew : ''
  ].filter(Boolean);

  const topOption = rankedOptions[0];
  const emrSummaryText = [
    `סיכום ייעוץ גיל המעבר – ${data.fullName || 'מטופלת'} (גיל ${data.age})`,
    `שלב STRAW+10: ${resolved.straw.hebrewName} (${resolved.straw.code})`,
    `ציון חומרה IMS: ${resolved.sym.totalSeverityScore}/76 (${resolved.sym.activeSymptomCount} תסמינים פעילים)`,
    resolved.prevent.hasCompleteLabInputs
      ? `סיכון קרדיו-וסקולרי AHA PREVENT: 10y Total CVD ${resolved.prevent.risk10YearTotalCvd}% | ASCVD ${resolved.prevent.risk10YearAscvd}%`
      : '',
    `משטר מומלץ: ${resolved.regimenHebrewTitle} | אופציה מדורגת #1: ${topOption?.titleHebrew || ''}`
  ]
    .filter(Boolean)
    .join('\n');

  const decisionTrace: DecisionTrace = {
    contextSummary: {
      age: data.age,
      bmi: data.bmi,
      strawStage: resolved.straw.stage,
      strawHebrewName: resolved.straw.hebrewName,
      needsEndometrialProtection: resolved.needsEndometrialProtection,
      isPostmenopausalOver1Year: resolved.isPostmenopausalOver1Year,
      systemicMhtContraindicated: resolved.gate.systemicMhtContraindicated,
      preventTrafficLight: resolved.prevent.mhtTrafficLight,
      routePreference: resolved.routePreference,
      regimenType: resolved.regimenType,
      estrogenDoseTier: resolved.estrogenDoseTier
    },
    tableMatches,
    gateBlockingRules: resolved.gate.firedGateRules || [],
    systemicContraindications: resolved.gate.firedContraindicationRules || [],
    routeRestrictionFactors,
    options: optionTraces,
    arsenalDrugs: arsenalTraces
  };

  return {
    regimenType: resolved.regimenType,
    regimenHebrewTitle: resolved.regimenHebrewTitle,
    estrogenDoseTier: resolved.estrogenDoseTier,
    estrogenDoseTierReasonHebrew: resolved.estrogenDoseTierReasonHebrew,
    routePreference: resolved.routePreference,
    routeRationale: resolved.routeRationale,
    rankedOptions,
    excludedReasonsAudit,
    localGsmOptions,
    testosteroneOption,
    hsddStepwiseNoteHebrew,
    holisticCare,
    patientExpectationPoints,
    followUpIntervalMonths: 3,
    emrSummaryText,
    decisionTrace
  };
}
