import { PrimaryOptionId } from '../explain/traceTypes';
import { OptionScoreRule } from './ruleTypes';

const SUM_03 = 'knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md';
const SUM_04 = 'knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md';
const SUM_05 = 'knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md';
const SUM_06 = 'knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md';
const SUM_07 = 'knowledge/summaries/07-poi-early-menopause-and-contraception.md';
const SUM_08 = 'knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md';
const SUM_09 = 'knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md';
const SUM_10 = 'knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md';

export const OPTION_BASE_SCORES: Record<PrimaryOptionId, { base: number; rationaleHebrew: string }> = {
  opt_transdermal_gel_body_identical: {
    base: 93,
    rationaleHebrew:
      'ציון בסיס לקו ראשון עורי זהה-ביולוגית (17β-Estradiol בג׳ל או מדבקה עוקף כבד + פרוגסטרון מיקרוני Utrogestan).'
  },
  opt_mirena_plus_transdermal_e2: {
    base: 88,
    rationaleHebrew:
      'ציון בסיס לשילוב הגנת רירית תוך-רחמית ישירה ל-5 שנים (מירנה 52 מ"ג) + אסטרדיול עורי (Estrogel / Evorel).'
  },
  opt_transdermal_e2_plus_duphaston: {
    base: 87,
    rationaleHebrew:
      'ציון בסיס לאסטרדיול עורי (Estrogel / Evorel) + דופסטון (דידרוגסטרון אינו מרדים, פרופיל בטיחות קרוב לפרוגסטרון מיקרוני).'
  },
  opt_evorel_conti_patch: {
    base: 86,
    rationaleHebrew:
      'ציון בסיס למדבקה משולבת רציפה אוורל קונטי (אסטרדיול + NETA דרך העור ללא כדור יומי).'
  },
  opt_oral_mht_regimen: {
    base: 82,
    rationaleHebrew:
      'ציון בסיס לנטילה פומית מועדפת (17β-Estradiol + דידרוגסטרון בפמוסטון, או אסטרופם/פרוגינובה).'
  },
  opt_oral_activelle_eviana: {
    base: 76,
    rationaleHebrew:
      'ציון בסיס למשטר פומי משולב רציף מבוסס NETA (Activelle 1/0.5 או מינון אולטרה-נמוך Eviana 0.5/0.1).'
  },
  opt_oral_novofem_cyclic: {
    base: 76,
    rationaleHebrew:
      'ציון בסיס למשטר פומי משולב ציקלי לפרי-מנופאוזה (Novofem 1/1 או Progyluton).'
  },
  opt_oral_angeliq: {
    base: 75,
    rationaleHebrew:
      'ציון בסיס לטבליה פומית רציפה אנג׳ליק (אסטרדיול 1 מ"ג + דרוספירנון 2 מ"ג אנטי-מינרלוקורטיקואידי).'
  },
  opt_duavive_progestogen_free: {
    base: 74,
    rationaleHebrew:
      'ציון בסיס לקומפלקס TSEC פומי נטול-פרוגסטוגן (Duavive – CE 0.45mg + Bazedoxifene 20mg).'
  },
  opt_oral_livial_tibolone: {
    base: 71,
    rationaleHebrew:
      'ציון בסיס לטיבולון 2.5 מ"ג פומי (Livial – STEAR עם פעילות אסטרוגנית, פרוגסטוגנית ואנדרוגנית קלה).'
  },
  opt_nonhormonal_nk3_veoza: {
    base: 73,
    rationaleHebrew: 'ציון בסיס לחוסם קולטן NK3 ייעודי לא-הורמונלי (Veoza 45mg).'
  },
  opt_nonhormonal_snri_ssri: {
    base: 65,
    rationaleHebrew:
      'ציון בסיס לטיפול לא-הורמונלי מוכח ב-SNRI/SSRI (Venlafaxine / Escitalopram).'
  },
  opt_nonhormonal_gabapentin_oxy_cbt: {
    base: 58,
    rationaleHebrew: 'ציון בסיס לגאבאפנטין לילי + פרוטוקול CBT-MENOS.'
  }
};

export const OPTION_SCORE_RULES: OptionScoreRule[] = [
  // =========================================================================
  // 1. Unified Transdermal Estradiol (Estrogel / Evorel) + Utrogestan (or E2 only)
  // =========================================================================
  {
    id: 'SCR_TD_UTRO_AGE_60_CAUTION',
    optionId: 'opt_transdermal_gel_body_identical',
    delta: () => -19,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 2024 / BMS Timing Hypothesis',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.data.age >= 60,
    factsUsed: (ctx) => ({ age: ctx.data.age }),
    explanationHebrew: (ctx) =>
      `גיל ${ctx.data.age} (≥60): התחלת טיפול הורמונלי סיסטמי לראשונה מדורגת מתחת לקו הלא-הורמונלי וניתנת במינון נמוך בהחלטה משותפת.`
  },
  {
    id: 'SCR_TD_UTRO_DUPHASTON_SUBSTITUTION_NOTE',
    optionId: 'opt_transdermal_gel_body_identical',
    delta: () => 0,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS Progestogen Selection / ד"ר סרבניק',
    knowledgeSource: SUM_04,
    when: (ctx) => ctx.needsEndometrialProtection && ctx.blocksUtrogestan,
    factsUsed: (ctx) => ({
      peanutOrSoyAllergy: ctx.data.medicalHistory.peanutOrSoyAllergy,
      priorUtrogestanFailed: Boolean(ctx.utrogestanFailed)
    }),
    explanationHebrew: () => 'הותאם אוטומטית עם דופסטון פומי (ללא אוטרוגסטן שנפסל עבור המטופלת).'
  },
  {
    id: 'SCR_TD_UTRO_GLP1_ORAL_PROG_ABSORPTION_PENALTY',
    optionId: 'opt_transdermal_gel_body_identical',
    delta: () => -16,
    uiBucket: 'CON',
    pushToCardField: 'CON',
    guidelineCitation: 'BMS Consensus on GLP-1 & Oral HRT Progestogens 2024',
    knowledgeSource: SUM_09,
    when: (ctx) =>
      ctx.needsEndometrialProtection && !ctx.blocksUtrogestan && ctx.data.medications.takingGlp1,
    factsUsed: (ctx) => ({
      takingGlp1: ctx.data.medications.takingGlp1,
      needsEndometrialProtection: ctx.needsEndometrialProtection
    }),
    explanationHebrew: () =>
      'תחת זריקות GLP-1 ספיגת כדור פרוגסטרון פומי עלולה להיפגע – מומלץ להעדיף התקן מירנה או מדבקה משולבת (Evorel Conti בפוסט-מנופאוזה)!'
  },
  {
    id: 'SCR_TD_UTRO_PRIOR_ORAL_SUBOPTIMAL_ADVANTAGE',
    optionId: 'opt_transdermal_gel_body_identical',
    delta: () => 5,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'Red Whale Switching & Titrating HRT 06 / Case 1',
    knowledgeSource: SUM_10,
    when: (ctx) => Boolean(ctx.oralSuboptimal),
    factsUsed: (ctx) => ({
      priorOralDrug: ctx.oralSuboptimal?.customName || ctx.oralSuboptimal?.treatmentKey,
      stopCategory: ctx.oralSuboptimal?.stopReasonCategory
    }),
    explanationHebrew: (ctx) =>
      `נותן מענה ישיר לתגובה החלקית תחת ${
        ctx.oralSuboptimal?.customName || 'טיפול פומי במינון קבוע'
      }: מאפשר טיטרציית אסטרדיול עורי גמישה ללא מעבר ראשון בכבד וללא העלאת SHBG.`
  },
  {
    id: 'SCR_TD_UTRO_SLEEP_GABA_SYNERGY',
    optionId: 'opt_transdermal_gel_body_identical',
    delta: () => 4,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'ACOG CPG 13 (2026) / ד"ר סרבניק',
    knowledgeSource: SUM_04,
    when: (ctx) =>
      ctx.sym.hasSignificantSleepIssue && !ctx.blocksUtrogestan && ctx.needsEndometrialProtection,
    factsUsed: (ctx) => ({
      hasSignificantSleepIssue: ctx.sym.hasSignificantSleepIssue,
      sleepSymptomSeverity: ctx.data.symptoms['7']?.severity
    }),
    explanationHebrew: () => 'נותן מענה ישיר להפרעות השינה שדורגו בחשיבות גבוהה (נטילת אוטרוגסטן בערב).'
  },
  {
    id: 'SCR_TD_UTRO_MIGRAINE_STEADY_SERUM_E2',
    optionId: 'opt_transdermal_gel_body_identical',
    delta: () => 3,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS Migraine & HRT / Red Whale 04',
    knowledgeSource: SUM_03,
    when: (ctx) =>
      ctx.data.medicalHistory.migraineWithAura || ctx.data.medicalHistory.migraineWithoutAura,
    factsUsed: (ctx) => ({
      migraineWithAura: ctx.data.medicalHistory.migraineWithAura,
      migraineWithoutAura: ctx.data.medicalHistory.migraineWithoutAura
    }),
    explanationHebrew: () =>
      'מתן אסטרדיול עורי (בייחוד מדבקת Evorel או ג׳ל יומי קבוע) שומר על רמות אסטרדיול יציבות ומפחית טריגרים למיגרנה.'
  },
  {
    id: 'SCR_TD_UTRO_PATCH_DISQUALIFIED_GEL_ONLY_NOTE',
    optionId: 'opt_transdermal_gel_body_identical',
    delta: () => 3,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'Red Whale Troubleshooting HRT 04',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.patchDisqualified && !ctx.gelFailed,
    factsUsed: (ctx) => ({
      patchAdhesiveSensitivity: ctx.data.medicalHistory.patchAdhesiveSensitivity,
      priorPatchFailed: Boolean(ctx.patchFailed)
    }),
    explanationHebrew: () => 'הותאם לג׳ל אסטרוג׳ל בלבד ללא חשיפה לדבק מדבקות.'
  },

  // =========================================================================
  // 2. Mirena 52mg IUS + Transdermal Estradiol (Estrogel / Evorel)
  // =========================================================================
  {
    id: 'SCR_MIRENA_AGE_60_CAUTION',
    optionId: 'opt_mirena_plus_transdermal_e2',
    delta: () => -18,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 2024 / BMS Timing Hypothesis',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.data.age >= 60,
    factsUsed: (ctx) => ({ age: ctx.data.age }),
    explanationHebrew: (ctx) => `גיל ${ctx.data.age} (≥60): עדיפות ראשונית לקו לא-הורמונלי.`
  },
  {
    id: 'SCR_MIRENA_ALREADY_IN_PLACE_VALID',
    optionId: 'opt_mirena_plus_transdermal_e2',
    delta: () => 11,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS / FSRH 5-Year Mirena Endometrial Rule',
    knowledgeSource: SUM_04,
    when: (ctx) =>
      ctx.data.contraception.currentMethod === 'MIRENA_52MG' &&
      ctx.contraceptionEval.mirenaValidForMhtEndometrium,
    factsUsed: (ctx) => ({
      currentMethod: ctx.data.contraception.currentMethod,
      mirenaInsertionDate: ctx.data.contraception.mirenaInsertionDate,
      mirenaValidForMhtEndometrium: true
    }),
    explanationHebrew: () => 'למטופלת כבר קיים התקן מירנה תקף (≤5 שנים) – ניתן להוסיף אסטרדיול עורי מיד!'
  },
  {
    id: 'SCR_MIRENA_EXPIRED_REPLACEMENT_CONTINUITY',
    optionId: 'opt_mirena_plus_transdermal_e2',
    delta: () => 9,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS / FSRH 5-Year Mirena Endometrial Rule / Case 7',
    knowledgeSource: SUM_04,
    when: (ctx) =>
      ctx.data.contraception.currentMethod === 'MIRENA_52MG' &&
      !ctx.contraceptionEval.mirenaValidForMhtEndometrium,
    factsUsed: (ctx) => ({
      currentMethod: ctx.data.contraception.currentMethod,
      mirenaInsertionDate: ctx.data.contraception.mirenaInsertionDate,
      mirenaValidForMhtEndometrium: false
    }),
    explanationHebrew: () =>
      'החלפת המירנה שפגה תוקף (>5 שנים) תשיב מיד שליטה בדימומים והגנת רירית מלאה!'
  },
  {
    id: 'SCR_MIRENA_DUAL_CONTRACEPTION_BENEFIT',
    optionId: 'opt_mirena_plus_transdermal_e2',
    delta: () => 8,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'FSRH Perimenopausal Contraception / Red Whale',
    knowledgeSource: SUM_07,
    when: (ctx) => ctx.contraceptionEval.needsContraception,
    factsUsed: (ctx) => ({ needsContraception: ctx.contraceptionEval.needsContraception }),
    explanationHebrew: () => 'נותן מענה מלא גם לצורך הפעיל במניעת הריון בפרי-מנופאוזה.'
  },
  {
    id: 'SCR_MIRENA_HEAVY_BLEEDING_ANEMIA_FIBROIDS',
    optionId: 'opt_mirena_plus_transdermal_e2',
    delta: () => 8,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'NICE NG88 Heavy Menstrual Bleeding / BMS',
    knowledgeSource: SUM_04,
    when: (ctx) =>
      ctx.data.bleedingIntensity === 'HEAVY' ||
      ctx.data.cbcStatus === 'ANEMIA' ||
      ctx.data.medicalHistory.hasFibroidsOrAdenomyosis,
    factsUsed: (ctx) => ({
      bleedingIntensity: ctx.data.bleedingIntensity,
      cbcStatus: ctx.data.cbcStatus,
      hasFibroidsOrAdenomyosis: ctx.data.medicalHistory.hasFibroidsOrAdenomyosis
    }),
    explanationHebrew: () => 'בחירת הזהב לדימום ווסתי כבד / שרירנים / אנמיה.'
  },
  {
    id: 'SCR_MIRENA_BYPASS_GI_GLP1_INDUCERS_BARIATRIC',
    optionId: 'opt_mirena_plus_transdermal_e2',
    delta: () => 10,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS GLP-1 & Enzyme Inducers Statement / Red Whale 14',
    knowledgeSource: SUM_09,
    when: (ctx) =>
      ctx.data.medications.takingGlp1 ||
      ctx.data.medications.takingEnzymeInducers ||
      ctx.data.medicalHistory.malabsorptionOrBariatricSurgery,
    factsUsed: (ctx) => ({
      takingGlp1: ctx.data.medications.takingGlp1,
      takingEnzymeInducers: ctx.data.medications.takingEnzymeInducers,
      malabsorptionOrBariatricSurgery: ctx.data.medicalHistory.malabsorptionOrBariatricSurgery
    }),
    explanationHebrew: () =>
      'עוקף לחלוטין בעיית ספיגה של פרוגסטוגן פומי תחת GLP-1 / משרני אנזימים / בריאטריה!'
  },
  {
    id: 'SCR_MIRENA_HIGH_ENDOMETRIAL_RISK_PROTECTION',
    optionId: 'opt_mirena_plus_transdermal_e2',
    delta: () => 6,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS Management of Unscheduled Bleeding 2024',
    knowledgeSource: SUM_04,
    when: (ctx) => ctx.endoRisk.riskTier === 'HIGH',
    factsUsed: (ctx) => ({
      endometrialRiskTier: ctx.endoRisk.riskTier,
      bmi: ctx.data.bmi
    }),
    explanationHebrew: () => 'הגנה מרבית בסיכון אנדומטריאלי מוגבר (BMI גבוה / PCOS / סוכרת).'
  },

  // =========================================================================
  // 3. Transdermal E2 (Estrogel / Evorel) + Oral Duphaston (10mg)
  // =========================================================================
  {
    id: 'SCR_DUPHASTON_AGE_60_CAUTION',
    optionId: 'opt_transdermal_e2_plus_duphaston',
    delta: () => -18,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 2024 / BMS Timing Hypothesis',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.data.age >= 60,
    factsUsed: (ctx) => ({ age: ctx.data.age }),
    explanationHebrew: (ctx) => `גיל ${ctx.data.age} (≥60): עדיפות ראשונית לקו לא-הורמונלי.`
  },
  {
    id: 'SCR_DUPHASTON_GLP1_ORAL_ABSORPTION_PENALTY',
    optionId: 'opt_transdermal_e2_plus_duphaston',
    delta: () => -15,
    uiBucket: 'CON',
    pushToCardField: 'CON',
    guidelineCitation: 'BMS GLP-1 & Oral Progestogens 2024',
    knowledgeSource: SUM_09,
    when: (ctx) => ctx.data.medications.takingGlp1,
    factsUsed: () => ({ takingGlp1: true }),
    explanationHebrew: () =>
      'תחת זריקות GLP-1 ספיגת פרוגסטוגן פומי (לרבות דופסטון) עלולה להיפגע – מומלץ להעדיף התקן מירנה או אוורל קונטי.'
  },
  {
    id: 'SCR_DUPHASTON_PRIOR_ORAL_SUBOPTIMAL_ADVANTAGE',
    optionId: 'opt_transdermal_e2_plus_duphaston',
    delta: () => 5,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'Red Whale Switching HRT 06',
    knowledgeSource: SUM_10,
    when: (ctx) => Boolean(ctx.oralSuboptimal),
    factsUsed: (ctx) => ({ priorOralSuboptimal: Boolean(ctx.oralSuboptimal) }),
    explanationHebrew: () =>
      'משלב אסטרדיול עורי ניתן לטיטרציה עם דידרוגסטרון (ללא מעבר ראשון של אסטרוגן בכבד וללא העלאת SHBG).'
  },

  // =========================================================================
  // 4. Evorel Conti Combined Transdermal Patch
  // =========================================================================
  {
    id: 'SCR_EVOREL_CONTI_AGE_60_CAUTION',
    optionId: 'opt_evorel_conti_patch',
    delta: () => -17,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 2024',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.data.age >= 60,
    factsUsed: (ctx) => ({ age: ctx.data.age }),
    explanationHebrew: (ctx) => `גיל ${ctx.data.age} (≥60): עדיפות ראשונית לקו לא-הורמונלי.`
  },
  {
    id: 'SCR_EVOREL_CONTI_GLP1_OR_SOY_BYPASS_BONUS',
    optionId: 'opt_evorel_conti_patch',
    delta: () => 6,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS GLP-1 Statement 2024 / Evorel Conti SmPC',
    knowledgeSource: SUM_09,
    when: (ctx) => ctx.data.medications.takingGlp1 || ctx.blocksUtrogestan,
    factsUsed: (ctx) => ({
      takingGlp1: ctx.data.medications.takingGlp1,
      blocksUtrogestan: ctx.blocksUtrogestan
    }),
    explanationHebrew: () =>
      'מספק גם אסטרדיול וגם פרוגסטין (NETA) דרך העור במדבקה אחת – עוקף בעיית ספיגה במעי תחת GLP-1 וללא סויה/בוטנים!'
  },

  // =========================================================================
  // 5. Oral Femoston / Estrofem / Progynova
  // =========================================================================
  {
    id: 'SCR_ORAL_TRANSDERMAL_PREFERRED_PENALTY',
    optionId: 'opt_oral_mht_regimen',
    delta: () => -16,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 / BMS / ACOG SHBG & TBG',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.routePreference === 'TRANSDERMAL_PREFERRED',
    factsUsed: (ctx) => ({
      routePreference: ctx.routePreference,
      takingLevothyroxine: ctx.data.medications.takingLevothyroxine,
      hasSignificantHsdd: ctx.sym.hasSignificantHsdd
    }),
    explanationHebrew: (ctx) =>
      `קיימת העדפה קלינית למתן עורי על פני פומי (${ctx.routeRationale.join('; ')}).`
  },
  {
    id: 'SCR_ORAL_PRIOR_SUBOPTIMAL_PENALTY',
    optionId: 'opt_oral_mht_regimen',
    delta: () => -14,
    uiBucket: 'CON',
    pushToCardField: 'CON',
    guidelineCitation: 'Red Whale Switching HRT 06 / Case 1',
    knowledgeSource: SUM_10,
    when: (ctx) => Boolean(ctx.oralSuboptimal),
    factsUsed: (ctx) => ({
      priorOralDrug: ctx.oralSuboptimal?.customName || ctx.oralSuboptimal?.treatmentKey,
      reasonStopped: ctx.oralSuboptimal?.reasonStopped
    }),
    explanationHebrew: (ctx) =>
      `בניסיון קודם תחת ${
        ctx.oralSuboptimal?.customName || 'טבליה פומית במינון קבוע'
      } הושגה הקלה חלקית בלבד (${
        ctx.oralSuboptimal?.reasonStopped
      }) – אף שאין התווית נגד רפואית, מתן עורי עדיף לטיטרציית מינון ושימור טסטוסטרון חופשי.`
  },

  // =========================================================================
  // 6. Oral Activelle / Eviana (Continuous Combined NETA)
  // =========================================================================
  {
    id: 'SCR_ACTIVELLE_TRANSDERMAL_PREFERRED_PENALTY',
    optionId: 'opt_oral_activelle_eviana',
    delta: () => -16,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 / BMS SHBG & VTE',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.routePreference === 'TRANSDERMAL_PREFERRED',
    factsUsed: (ctx) => ({ routePreference: ctx.routePreference }),
    explanationHebrew: () => 'מתן עורי מועדף קלינית על פני טבליה פומית משולבת.'
  },
  {
    id: 'SCR_ACTIVELLE_PRIOR_SUBOPTIMAL_PENALTY',
    optionId: 'opt_oral_activelle_eviana',
    delta: () => -14,
    uiBucket: 'CON',
    pushToCardField: 'CON',
    guidelineCitation: 'Red Whale Switching HRT 06 / Case 1',
    knowledgeSource: SUM_10,
    when: (ctx) => Boolean(ctx.oralSuboptimal),
    factsUsed: (ctx) => ({ priorOralDrug: ctx.oralSuboptimal?.customName }),
    explanationHebrew: (ctx) =>
      `בניסיון קודם תחת ${ctx.oralSuboptimal?.customName || 'טבליה פומית'} דווחה הקלה חלקית בלבד – מעבר לאסטרדיול עורי ניתן לטיטרציה מועדף.`
  },

  // =========================================================================
  // 7. Oral Novofem / Progyluton (Sequential Combined for Perimenopause)
  // =========================================================================
  {
    id: 'SCR_NOVOFEM_TRANSDERMAL_PREFERRED_PENALTY',
    optionId: 'opt_oral_novofem_cyclic',
    delta: () => -16,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 / BMS',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.routePreference === 'TRANSDERMAL_PREFERRED',
    factsUsed: (ctx) => ({ routePreference: ctx.routePreference }),
    explanationHebrew: () => 'מתן עורי מועדף קלינית על פני מתן פומי.'
  },

  // =========================================================================
  // 8. Oral Angeliq (1mg E2 + 2mg Drospirenone)
  // =========================================================================
  {
    id: 'SCR_ANGELIQ_TRANSDERMAL_PREFERRED_PENALTY',
    optionId: 'opt_oral_angeliq',
    delta: () => -16,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 / BMS',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.routePreference === 'TRANSDERMAL_PREFERRED',
    factsUsed: (ctx) => ({ routePreference: ctx.routePreference }),
    explanationHebrew: () => 'מתן עורי מועדף קלינית על פני מתן פומי.'
  },
  {
    id: 'SCR_ANGELIQ_CONTROLLED_HTN_ANTI_MINERALOCORTICOID',
    optionId: 'opt_oral_angeliq',
    delta: () => 4,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'Angeliq SmPC / ד"ר סרבניק',
    knowledgeSource: SUM_04,
    when: (ctx) => ctx.data.medicalHistory.hypertensionStatus === 'CONTROLLED',
    factsUsed: (ctx) => ({ hypertensionStatus: ctx.data.medicalHistory.hypertensionStatus }),
    explanationHebrew: () =>
      'דרוספירנון בעל פעילות אנטי-מינרלוקורטיקואידית קלה המסייעת בהפחתת אגירת נוזלים.'
  },

  // =========================================================================
  // 9. Duavive (Progestogen-Free TSEC: CE 0.45mg + Bazedoxifene 20mg)
  // =========================================================================
  {
    id: 'SCR_DUAVIVE_MENINGIOMA_OR_PROG_INTOLERANCE_PROMOTION',
    optionId: 'opt_duavive_progestogen_free',
    delta: () => 10,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'EMA / BMS Progestogen-Free TSEC Option',
    knowledgeSource: SUM_06,
    when: (ctx) =>
      ctx.meningiomaBlocksProgestogen ||
      Boolean(ctx.blocksUtrogestan && ctx.duphastonFailed),
    factsUsed: (ctx) => ({
      meningiomaHistory: ctx.data.medicalHistory.meningiomaHistory,
      multipleProgestogenIntolerance: Boolean(ctx.blocksUtrogestan && ctx.duphastonFailed)
    }),
    explanationHebrew: (ctx) =>
      ctx.meningiomaBlocksProgestogen
        ? 'נבחר כפתרון ההורמונלי המוביל נטול-הפרוגסטוגן עקב היסטוריה של מנינגיומה!'
        : 'מקודם כפתרון נטול-פרוגסטוגן עקב אי-סבילות מתועדת לפרוגסטוגנים פומיים.'
  },
  {
    id: 'SCR_DUAVIVE_TRANSDERMAL_PREFERRED_PENALTY',
    optionId: 'opt_duavive_progestogen_free',
    delta: () => -16,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 / BMS VTE',
    knowledgeSource: SUM_03,
    when: (ctx) => !ctx.meningiomaBlocksProgestogen && ctx.routePreference === 'TRANSDERMAL_PREFERRED',
    factsUsed: (ctx) => ({ routePreference: ctx.routePreference }),
    explanationHebrew: () => 'מתן עורי של 17β-Estradiol מועדף על פני אסטרוגן מצומד פומי.'
  },

  // =========================================================================
  // 10. Oral Livial (Tibolone 2.5mg – STEAR)
  // =========================================================================
  {
    id: 'SCR_LIVIAL_HSDD_ANDROGENIC_BENEFIT',
    optionId: 'opt_oral_livial_tibolone',
    delta: () => 5,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS / Red Whale Types of HRT 03',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.sym.hasSignificantHsdd,
    factsUsed: () => ({ hasSignificantHsdd: true }),
    explanationHebrew: () =>
      'לטיבולון פעילות אנדרוגנית קלה והפחתת SHBG העשויות לתרום לשיפור החשק המיני בפוסט-מנופאוזה.'
  },
  {
    id: 'SCR_LIVIAL_TRANSDERMAL_PREFERRED_PENALTY',
    optionId: 'opt_oral_livial_tibolone',
    delta: () => -14,
    uiBucket: 'CON',
    pushToCardField: 'NONE',
    guidelineCitation: 'NICE NG23 / BMS',
    knowledgeSource: SUM_03,
    when: (ctx) => ctx.routePreference === 'TRANSDERMAL_PREFERRED',
    factsUsed: (ctx) => ({ routePreference: ctx.routePreference }),
    explanationHebrew: () => 'קו שני לאחר אסטרדיול עורי זהה-ביולוגית.'
  },

  // =========================================================================
  // 11. Veoza 45mg (Fezolinetant – Non-Hormonal NK3 Antagonist)
  // =========================================================================
  {
    id: 'SCR_VEOZA_PROMOTED_WHEN_MHT_BLOCKED_OR_AGE_60',
    optionId: 'opt_nonhormonal_nk3_veoza',
    delta: () => 21,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'NONE',
    guidelineCitation: 'BMS Consensus Non-Hormonal Treatments 2026 / ACOG 2026',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.mhtBlocked || ctx.data.age >= 60,
    factsUsed: (ctx) => ({ mhtBlocked: ctx.mhtBlocked, age: ctx.data.age }),
    explanationHebrew: () => 'קידום לקו ראשון מוביל כאשר MHT סיסטמי נפסל או בגיל ≥60.'
  },
  {
    id: 'SCR_VEOZA_REASON_MHT_BLOCKED',
    optionId: 'opt_nonhormonal_nk3_veoza',
    delta: () => 0,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS Non-Hormonal 2026',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.mhtBlocked,
    factsUsed: (ctx) => ({ mhtBlocked: ctx.mhtBlocked }),
    explanationHebrew: () => 'בחירה לא-הורמונלית יעילה וממוקדת עבור מטופלת שבה MHT סיסטמי נפסל.'
  },
  {
    id: 'SCR_VEOZA_REASON_AGE_60',
    optionId: 'opt_nonhormonal_nk3_veoza',
    delta: () => 0,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'AHA PREVENT / BMS 2026',
    knowledgeSource: SUM_05,
    when: (ctx) => ctx.data.age >= 60,
    factsUsed: (ctx) => ({ age: ctx.data.age }),
    explanationHebrew: () => 'מועדף בגיל ≥60 וסיכון קרדיו-וסקולרי מוגבר ללא סיכון פקקתי.'
  },
  {
    id: 'SCR_VEOZA_MODERATE_SEVERE_VMS_BONUS',
    optionId: 'opt_nonhormonal_nk3_veoza',
    delta: () => 3,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'NONE',
    guidelineCitation: 'SKYLIGHT Trials / ACOG CPG 13 (2026)',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.sym.hasModerateSevereVms,
    factsUsed: (ctx) => ({ hasModerateSevereVms: ctx.sym.hasModerateSevereVms }),
    explanationHebrew: () => 'יעילות ממוקדת ומהירה לגלי חום בדרגה בינונית-קשה.'
  },

  // =========================================================================
  // 12. Venlafaxine XR / Escitalopram (Non-Hormonal SNRI / SSRI)
  // =========================================================================
  {
    id: 'SCR_SSRI_PROMOTED_MHT_BLOCKED_OR_AGE_60',
    optionId: 'opt_nonhormonal_snri_ssri',
    delta: () => 25,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'NONE',
    guidelineCitation: 'BMS Non-Hormonal Treatments 2026 / ACOG 2026',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.mhtBlocked || ctx.data.age >= 60,
    factsUsed: (ctx) => ({ mhtBlocked: ctx.mhtBlocked, age: ctx.data.age }),
    explanationHebrew: () => 'קידום כקו לא-הורמונלי מבוסס כאשר MHT חסום או בגיל ≥60.'
  },
  {
    id: 'SCR_SSRI_BREAST_CA_TAMOXIFEN_CYP2D6_SAFE',
    optionId: 'opt_nonhormonal_snri_ssri',
    delta: () => 6,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS Non-Hormonal 2026 / Red Whale Drug Interactions 14',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.hasBreastCaOrEndocrineTx,
    factsUsed: (ctx) => ({
      breastCancerHistory: ctx.data.medicalHistory.breastCancerHistory,
      takingTamoxifen: ctx.data.medications.takingTamoxifen,
      takingAromataseInhibitors: ctx.data.medications.takingAromataseInhibitors
    }),
    explanationHebrew: () => 'בחירה בטוחה ומוכחת במטופלות סרטן שד ונוטלות טמוקסיפן.'
  },
  {
    id: 'SCR_SSRI_MOOD_ANXIETY_DUAL_BENEFIT',
    optionId: 'opt_nonhormonal_snri_ssri',
    delta: () => 4,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'ACOG CPG 13 (2026) / BMS Non-Hormonal 2026',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.sym.hasSignificantMoodOrFog,
    factsUsed: (ctx) => ({ hasSignificantMoodOrFog: ctx.sym.hasSignificantMoodOrFog }),
    explanationHebrew: () => 'נותן מענה משולב לגלי החום ולתסמיני מצב הרוח/החרדה.'
  },

  // =========================================================================
  // 13. Gabapentin Nocte / Oxybutynin + CBT-MENOS
  // =========================================================================
  {
    id: 'SCR_GABA_PROMOTED_MHT_BLOCKED',
    optionId: 'opt_nonhormonal_gabapentin_oxy_cbt',
    delta: () => 26,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'NONE',
    guidelineCitation: 'BMS Non-Hormonal Treatments 2026 / NICE NG23',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.mhtBlocked,
    factsUsed: (ctx) => ({ mhtBlocked: ctx.mhtBlocked }),
    explanationHebrew: () => 'קידום כחלופה לא-הורמונלית בטוחה כאשר MHT חסום.'
  },
  {
    id: 'SCR_GABA_NIGHT_SWEATS_SLEEP_BENEFIT',
    optionId: 'opt_nonhormonal_gabapentin_oxy_cbt',
    delta: () => 6,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'ACOG CPG 13 (2026) / BMS Non-Hormonal 2026',
    knowledgeSource: SUM_08,
    when: (ctx) => ctx.sym.hasSignificantSleepIssue,
    factsUsed: (ctx) => ({ hasSignificantSleepIssue: ctx.sym.hasSignificantSleepIssue }),
    explanationHebrew: () => 'גאבאפנטין בנטילת ערב יעיל במיוחד להזעות לילה ויקיצות מרובות.'
  },
  {
    id: 'SCR_GABA_OXYBUTYNIN_UNDER_65_URINARY_URGENCY',
    optionId: 'opt_nonhormonal_gabapentin_oxy_cbt',
    delta: () => 4,
    uiBucket: 'MATCH_REASON',
    pushToCardField: 'MATCH_REASON',
    guidelineCitation: 'BMS Non-Hormonal 2026',
    knowledgeSource: SUM_08,
    when: (ctx) =>
      !ctx.oxybutyninFailed && ctx.data.age < 65 && (ctx.data.symptoms['14']?.severity || 0) >= 2,
    factsUsed: (ctx) => ({
      age: ctx.data.age,
      urinarySymptomSeverity: ctx.data.symptoms['14']?.severity || 0
    }),
    explanationHebrew: () => 'אוקסיבוטינין (נוביטרופן) מספק מענה משולב להזעת יתר ולדחיפות במתן שתן.'
  }
];
