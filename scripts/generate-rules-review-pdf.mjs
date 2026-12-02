import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const tmpEntry = path.join(os.tmpdir(), `rules_pdf_entry_${Date.now()}.ts`);
const tmpOut = path.join(os.tmpdir(), `rules_pdf_bundle_${Date.now()}.mjs`);
const tmpHtml = path.join(os.tmpdir(), `rules_pdf_doc_${Date.now()}.html`);

fs.writeFileSync(
  tmpEntry,
  `
  export { createBlankStage1Data } from '${path.join(rootDir, 'src/clinical-engine/defaults.ts')}';
  export { buildClinicalContext } from '${path.join(rootDir, 'src/clinical-engine/context/buildClinicalContext.ts')}';
  export { calculateBoneRisk } from '${path.join(rootDir, 'src/clinical-engine/riskCalculators.ts')}';
  export { ISRAELI_DRUG_ARSENAL } from '${path.join(rootDir, 'src/clinical-engine/data/drugArsenal.ts')}';
  export { DOSE_TIER_TABLE } from '${path.join(rootDir, 'src/clinical-engine/tables/doseTierTable.ts')}';
  export { REGIMEN_TABLE } from '${path.join(rootDir, 'src/clinical-engine/tables/regimenTable.ts')}';
  export { PROGESTOGEN_PAIRING_TABLE } from '${path.join(rootDir, 'src/clinical-engine/tables/progestogenPairingTable.ts')}';
  export { SAFETY_GATE_RULES } from '${path.join(rootDir, 'src/clinical-engine/rules/safetyGateRules.ts')}';
  export {
    ROUTE_FACTOR_RULES,
    OPTION_VETO_RULES,
    ARSENAL_DRUG_VETO_RULES,
    resolveTablesAndRoute
  } from '${path.join(rootDir, 'src/clinical-engine/rules/routeAndDrugVetoRules.ts')}';
  export { OPTION_BASE_SCORES, OPTION_SCORE_RULES } from '${path.join(rootDir, 'src/clinical-engine/rules/optionScoringRules.ts')}';
  `
);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Formats clinical Hebrew text for crystal-clear RTL rendering in Chromium PDF:
 * 1. Replaces comparison symbols (<, >, <=, >=) adjacent to Hebrew words with unambiguous Hebrew words
 *    so Unicode BiDi glyph mirroring never makes >= look like <= in RTL!
 * 2. Protects Latin clinical formulas (BMI >= 30, TG >= 200 mg/dL, ALT/AST < 2x ULN, <30 ng/mL)
 *    and pure-Latin parentheticals inside <bdi dir="ltr">...</bdi>.
 */
function formatClinicalHebrewHtml(raw) {
  let s = String(raw ?? '');

  // Tokenize Latin technical formulas before escaping
  const ltrTokens = [];
  const pushLtr = (expr) => {
    const idx = ltrTokens.length;
    ltrTokens.push(expr);
    return `@@LTR_${idx}@@`;
  };

  s = s
    .replace(/BMI\s*≥\s*30/g, () => pushLtr('BMI ≥ 30'))
    .replace(/TG\s*≥\s*200\s*mg\/dL/g, () => pushLtr('TG ≥ 200 mg/dL'))
    .replace(/ALT\/AST\s*<\s*2x\s*ULN/g, () => pushLtr('ALT/AST < 2x ULN'))
    .replace(/<\s*30\s*ng\/mL/g, () => pushLtr('< 30 ng/mL'))
    .replace(/17β-Estradiol/g, () => pushLtr('17β-Estradiol'));

  // Replace Hebrew-adjacent inequalities with explicit Hebrew words (zero BiDi ambiguity!)
  s = s
    .replace(/≥\s*180\/110/g, '180/110 ומעלה')
    .replace(/≥\s*10\s*שנים/g, '10 שנים ומעלה')
    .replace(/גיל\s*≥\s*(\d+)/g, 'גיל $1 ומעלה')
    .replace(/גיל\s*<\s*(\d+)/g, 'גיל מתחת ל-$1')
    .replace(/גיל\s*>\s*(\d+)/g, 'גיל מעל $1')
    .replace(/\(\s*≥\s*(\d+)\s*\)/g, '($1 ומעלה)')
    .replace(/\(\s*>\s*(\d+)\s*\)/g, '(מעל $1)')
    .replace(/\(\s*<\s*(\d+)\s*\)/g, '(מתחת ל-$1)')
    .replace(/≤\s*5\s*שנים/g, 'עד 5 שנים')
    .replace(/>\s*5\s*שנים/g, 'מעל 5 שנים')
    .replace(/>\s*12\s*חודשי/g, 'מעל 12 חודשי')
    .replace(/>\s*12\s*חודשים/g, 'מעל 12 חודשים')
    .replace(/<\s*12\s*חודשי/g, 'פחות מ-12 חודשי')
    .replace(/<\s*12\s*חודשים/g, 'פחות מ-12 חודשים');

  // Protect pure-ASCII/Latin parentheticals so multi-word English brand strings don't scramble across line wraps
  s = s.replace(/\(([A-Za-z0-9\s/.,+\-–%]+)\)/g, (_m, inner) => {
    if (/[A-Za-z]/.test(inner)) {
      return `(${pushLtr(inner.trim())})`;
    }
    return `(${inner})`;
  });

  let escaped = esc(s);
  escaped = escaped.replace(/@@LTR_(\d+)@@/g, (_m, idxStr) => {
    const content = esc(ltrTokens[Number(idxStr)]);
    return `<bdi dir="ltr">${content}</bdi>`;
  });
  return escaped;
}

function formatCodeIdHtml(id) {
  return `<span class="code-id" dir="ltr">${esc(id).replace(/_/g, '_<wbr/>')}</span>`;
}

const OPTION_HEBREW_TITLES = {
  opt_transdermal_gel_body_identical:
    'אסטרדיול עורי (Estrogel / Evorel) + אוטרוגסטן מיקרוני',
  opt_mirena_plus_transdermal_e2:
    'התקן מירנה 52 מ"ג + אסטרדיול עורי (Estrogel / Evorel)',
  opt_transdermal_e2_plus_duphaston:
    'אסטרדיול עורי (Estrogel / Evorel) + דופסטון 10 מ"ג',
  opt_evorel_conti_patch: 'מדבקה משולבת רציפה אוורל קונטי (Evorel Conti)',
  opt_oral_mht_regimen:
    'משטר פומי מבוסס 17β-Estradiol (Femoston / Estrofem / Progynova)',
  opt_oral_activelle_eviana: 'טבליה פומית רציפה (Activelle / Eviana)',
  opt_oral_novofem_cyclic: 'משטר פומי ציקלי לפרי-מנופאוזה (Novofem / Progyluton)',
  opt_oral_angeliq: 'טבליה פומית רציפה אנג׳ליק (Angeliq)',
  opt_duavive_progestogen_free: 'דואביב פומי ללא פרוגסטוגן (Duavive - TSEC)',
  opt_oral_livial_tibolone: 'טיבולון פומי 2.5 מ"ג (Livial)',
  opt_nonhormonal_nk3_veoza: 'ויוזה 45 מ"ג – חוסם קולטן NK3 לא-הורמונלי (Veoza)',
  opt_nonhormonal_snri_ssri: 'טיפול לא-הורמונלי SNRI / SSRI (Venlafaxine / Cipralex)',
  opt_nonhormonal_gabapentin_oxy_cbt: 'גאבאפנטין לילי / אוקסיבוטינין + CBT-MENOS'
};

function summarizeOptionList(targetOptions) {
  if (targetOptions.length === 10) {
    return 'כל 10 כרטיסי הטיפול ההורמונליים הסיסטמיים (MHT עורי ופומי)';
  }
  if (targetOptions.length === 9) {
    return 'כל 9 המשטרים המכילים פרוגסטוגן או טיבולון (למעט Duavive והלא-הורמונליים)';
  }
  if (targetOptions.length === 7) {
    return 'כל 7 המשטרים המשולבים המיועדים לרחם שמור בלבד';
  }
  if (targetOptions.length === 6) {
    return 'כל 6 כרטיסי הטיפול ההורמונליים הפומיים (טבליות)';
  }
  if (targetOptions.length === 5) {
    return 'כל 5 המשטרים הרציפים המיועדים לפוסט-מנופאוזה בלבד (Evorel Conti, Activelle/Eviana, Angeliq, Duavive, Livial)';
  }
  return targetOptions.map((id) => OPTION_HEBREW_TITLES[id] || id).join(' · ');
}

const SAFETY_TRIGGER_LABELS = {
  GATE_AGE_VALID_RANGE: 'גיל חסר או מחוץ לטווח 18–105',
  GATE_UNINVESTIGATED_ABNORMAL_BLEEDING: 'דימום נרתיקי חריג שטרם בורר (PMB / IMB / PCB)',
  GATE_HYPERTENSIVE_CRISIS_180_110: 'יתר לחץ דם בערכי משבר (180 סיסטולי ומעלה או 110 דיאסטולי ומעלה)',
  GATE_ABNORMAL_MAMMOGRAPHY: 'ממוגרפיה עם ממצא חשוד / בירור פתוח (BI-RADS 4/5)',
  GATE_ABNORMAL_PAP_HPV: 'משטח צוואר הרחם / HPV חריג שטרם בורר (ברחם/צוואר שמור)',
  CONTRA_BREAST_CANCER_HISTORY: 'היסטוריה אישית של סרטן שד פולשני',
  CONTRA_ENDOMETRIAL_ADVANCED_OR_SARCOMA: 'סרטן רירית רחם מתקדם או סרקומה רחמית (ESS / LMS)',
  CONTRA_OVARIAN_HORMONE_SENSITIVE: 'סרטן שחלה רגיש להורמונים (Serous נמוך-דרגה / Endometrioid)',
  CONTRA_ACTIVE_ACUTE_VTE: 'פקקת ורידים עמוקים / תסחיף ריאתי פעיל (Active DVT/PE)',
  CONTRA_ACTIVE_RECENT_ARTERIAL_EVENT: 'אירוע עורקי חריף או לא יציב (MI / CVA / TIA / תעוקה)',
  CONTRA_ACTIVE_LIVER_OR_PORPHYRIA: 'מחלת כבד פעילה עם הפרעה בתפקודי כבד או פורפיריה',
  CONTRA_SLE_ACTIVE_OR_APLA: 'לופוס (SLE) פעיל או נוגדני APLA חיוביים',
  CONTRA_ONCOLOGIC_ENDOCRINE_THERAPY: 'נטילת טיפול אנדוקריני אונקולוגי פעיל (טמוקסיפן / מעכב ארומטאז)',
  WARN_EARLY_ENDOMETRIAL_CA_TREATED: 'סרטן רירית הרחם מוקדם (שלב I דרגה נמוכה) שטופל בעבר',
  WARN_MENINGIOMA_HISTORY: 'היסטוריה של מנינגיומה',
  SCREEN_BREAST_PERSONAL_NEOPLASM_OVERDUE: 'עבר של סרטן שד / DCIS / אטיפיה + הדמיית שד לא בתוקף',
  SCREEN_BREAST_PERSONAL_NEOPLASM_UP_TO_DATE: 'עבר של סרטן שד / DCIS / אטיפיה + הדמיית שד עדכנית',
  SCREEN_BREAST_BRCA_CARRIER_OVERDUE: 'נשאית BRCA1/2 ללא סרטן שד + הדמיה לא בתוקף',
  SCREEN_BREAST_BRCA_CARRIER_UP_TO_DATE: 'נשאית BRCA1/2 + הדמיית שד בתוקף',
  SCREEN_BRCA_RRBSO_COUNSELING: 'נשאית BRCA1 (גיל 35 ומעלה) או BRCA2 (גיל 40 ומעלה) עם שחלות שמורות',
  SCREEN_BREAST_FAMILY_HIGH_RISK_ANNUAL: 'סיפור משפחתי מדרגה ראשונה (מתחת לגיל 50 / מרובה) בגיל 40 ומעלה ללא ממוגרפיה בתוקף',
  SCREEN_BREAST_AVG_RISK_50_74_OVERDUE: 'גיל 50–74 בסיכון ממוצע + ממוגרפיה דו-שנתית לא בתוקף',
  SCREEN_BREAST_AVG_RISK_UNDER_50_NOTE: 'גיל מתחת ל-50 בסיכון ממוצע ללא ממוגרפיה קודמת',
  SCREEN_BREAST_AVG_RISK_OVER_74_NOTE: 'גיל מעל 74 בסיכון ממוצע ללא ממוגרפיה בתוקף',
  SCREEN_GENETICS_FULL_ONCOGENETIC_PANEL: 'רקע אישי/משפחתי מחשיד לסרטן שד/שחלה ללא בירור BRCA',
  SCREEN_GENETICS_ASHKENAZI_FOUNDER_BASKET: 'אישה בגיל 25 ומעלה ממוצא אשכנזי מלא/חלקי שטרם נבדקה ל-BRCA בסל',
  SCREEN_CERVIX_VAULT_POST_CA: 'לאחר כריתת רחם על רקע ממאירות צוואר הרחם / מעי',
  SCREEN_CERVIX_HPV_25_65_OVERDUE: 'גיל 25–65 עם צוואר רחם שמור + משטח HPV/Pap לא בתוקף',
  SCREEN_COLORECTAL_COLONOSCOPY_HIGH_RISK: 'רקע של סרטן מעי/רחם במשפחה או תסמונת לינץ׳ ללא מעקב עדכני',
  SCREEN_COLORECTAL_FIT_50_74: 'גיל 50–74 בסיכון ממוצע + בדיקת דם סמוי בצואה (FIT) לא בתוקף',
  SCREEN_BONE_DXA_INDICATED: 'גורמי סיכון לירידה בצפיפות העצם (POI, גיל 65 ומעלה, שבר, סטרואידים, AI, BMI נמוך)',
  SCREEN_BONE_DOCUMENTED_OSTEO: 'אוסטאופניה או אוסטאופורוזיס מתועדת ב-DXA',
  SCREEN_CBC_FERRITIN_HEAVY_BLEEDING: 'דימום ווסתי כבד בפרי-מנופאוזה ללא ספירת דם/פריטין',
  SCREEN_ANEMIA_OR_LOW_FERRITIN: 'אנמיה מתועדת או פריטין מתחת ל-30 ng/mL',
  SCREEN_METABOLIC_LIPIDS_PREVENT: 'היעדר בדיקות סוכר ופרופיל שומנים להערכת PREVENT',
  WARN_ABNORMAL_LFT: 'תפקודי כבד (LFTs) חריגים בבדיקת מעבדה',
  WARN_UNCONTROLLED_BP: 'יתר לחץ דם לא מאוזן (140–179 / 90–109 ממ"כ)'
};

const SCORE_CONDITION_LABELS = {
  SCR_TD_UTRO_AGE_60_CAUTION: 'גיל 60 ומעלה בתחילת טיפול',
  SCR_TD_UTRO_DUPHASTON_SUBSTITUTION_NOTE: 'רחם שמור + אוטרוגסטן חסום (אלרגיית סויה/בוטנים או אי-סבילות)',
  SCR_TD_UTRO_GLP1_ORAL_PROG_ABSORPTION_PENALTY: 'נטילת זריקות GLP-1/GIP ברחם שמור תחת אוטרוגסטן פומי',
  SCR_TD_UTRO_PRIOR_ORAL_SUBOPTIMAL_ADVANTAGE: 'תגובה חלקית בלבד בעבר תחת טבליה פומית במינון קבוע',
  SCR_TD_UTRO_SLEEP_GABA_SYNERGY: 'הפרעת שינה משמעותית בשאלון התסמינים + רחם שמור',
  SCR_TD_UTRO_MIGRAINE_STEADY_SERUM_E2: 'מיגרנה (עם או בלי אאורה)',
  SCR_TD_UTRO_PATCH_DISQUALIFIED_GEL_ONLY_NOTE: 'רגישות לדבק מדבקות או כישלון מדבקה (התאמה לג׳ל בלבד)',
  SCR_MIRENA_AGE_60_CAUTION: 'גיל 60 ומעלה בתחילת טיפול',
  SCR_MIRENA_ALREADY_IN_PLACE_VALID: 'התקן מירנה 52 מ"ג כבר מותקן ובתוקף עד 5 שנים',
  SCR_MIRENA_EXPIRED_REPLACEMENT_CONTINUITY: 'התקן מירנה ברחם אך פג תוקף להגנת רירית (מעל 5 שנים)',
  SCR_MIRENA_DUAL_CONTRACEPTION_BENEFIT: 'צורך פעיל במניעת הריון בפרי-מנופאוזה (מתחת ל-50: שנתיים אל-ווסת; 50 ומעלה: שנה)',
  SCR_MIRENA_HEAVY_BLEEDING_ANEMIA_FIBROIDS: 'דימום ווסתי כבד (HMB) / אנמיה / שרירנים או אדנומיוזיס',
  SCR_MIRENA_BYPASS_GI_GLP1_INDUCERS_BARIATRIC: 'נטילת GLP-1 / משרני אנזימי כבד / ניתוח בריאטרי ותת-ספיגה',
  SCR_MIRENA_HIGH_ENDOMETRIAL_RISK_PROTECTION: 'סיכון גבוה לרירית הרחם לפי מחשבון BMS (BMI גבוה / PCOS / סוכרת)',
  SCR_DUPHASTON_AGE_60_CAUTION: 'גיל 60 ומעלה בתחילת טיפול',
  SCR_DUPHASTON_GLP1_ORAL_ABSORPTION_PENALTY: 'נטילת זריקות GLP-1/GIP (האטת התרוקנות קיבה)',
  SCR_DUPHASTON_PRIOR_ORAL_SUBOPTIMAL_ADVANTAGE: 'תגובה חלקית בעבר תחת טבליה פומית במינון קבוע',
  SCR_EVOREL_CONTI_AGE_60_CAUTION: 'גיל 60 ומעלה בתחילת טיפול',
  SCR_EVOREL_CONTI_GLP1_OR_SOY_BYPASS_BONUS: 'נטילת זריקות GLP-1 או חסימת אוטרוגסטן (סויה/בוטנים)',
  SCR_ORAL_TRANSDERMAL_PREFERRED_PENALTY: 'קיימת העדפה קלינית למתן עורי (אלטרוקסין / HSDD / מיגרנה ללא אאורה / עישון)',
  SCR_ORAL_PRIOR_SUBOPTIMAL_PENALTY: 'תגובה חלקית בעבר תחת טבליה פומית במינון קבוע',
  SCR_ACTIVELLE_TRANSDERMAL_PREFERRED_PENALTY: 'קיימת העדפה קלינית למתן עורי',
  SCR_ACTIVELLE_PRIOR_SUBOPTIMAL_PENALTY: 'תגובה חלקית בעבר תחת טבליה פומית במינון קבוע',
  SCR_NOVOFEM_TRANSDERMAL_PREFERRED_PENALTY: 'קיימת העדפה קלינית למתן עורי',
  SCR_ANGELIQ_TRANSDERMAL_PREFERRED_PENALTY: 'קיימת העדפה קלינית למתן עורי',
  SCR_ANGELIQ_CONTROLLED_HTN_ANTI_MINERALOCORTICOID: 'יתר לחץ דם מאוזן תרופתית (ללא CKD וללא ACEi/ARB)',
  SCR_DUAVIVE_MENINGIOMA_OR_PROG_INTOLERANCE_PROMOTION: 'היסטוריה של מנינגיומה או אי-סבילות לשני הפרוגסטוגנים הפומיים',
  SCR_DUAVIVE_TRANSDERMAL_PREFERRED_PENALTY: 'העדפה קלינית למתן עורי (ללא מנינגיומה)',
  SCR_LIVIAL_HSDD_ANDROGENIC_BENEFIT: 'ירידה משמעותית בחשק המיני (HSDD) בשאלון התסמינים',
  SCR_LIVIAL_TRANSDERMAL_PREFERRED_PENALTY: 'קיימת העדפה קלינית למתן עורי',
  SCR_VEOZA_PROMOTED_WHEN_MHT_BLOCKED_OR_AGE_60: 'MHT סיסטמי חסום (התווית נגד / PREVENT אדום) או גיל 60 ומעלה',
  SCR_VEOZA_REASON_MHT_BLOCKED: 'MHT סיסטמי חסום רפואית',
  SCR_VEOZA_REASON_AGE_60: 'גיל 60 ומעלה',
  SCR_VEOZA_MODERATE_SEVERE_VMS_BONUS: 'גלי חום והזעות בדרגה בינונית-קשה',
  SCR_SSRI_PROMOTED_MHT_BLOCKED_OR_AGE_60: 'MHT סיסטמי חסום או גיל 60 ומעלה',
  SCR_SSRI_BREAST_CA_TAMOXIFEN_CYP2D6_SAFE: 'עבר של סרטן שד או נטילת טמוקסיפן / מעכב ארומטאז',
  SCR_SSRI_MOOD_ANXIETY_DUAL_BENEFIT: 'תסמיני מצב רוח, חרדה או ערפול קוגניטיבי משמעותיים',
  SCR_GABA_PROMOTED_MHT_BLOCKED: 'MHT סיסטמי חסום רפואית',
  SCR_GABA_NIGHT_SWEATS_SLEEP_BENEFIT: 'הפרעת שינה משמעותית / הזעות לילה',
  SCR_GABA_OXYBUTYNIN_UNDER_65_URINARY_URGENCY: 'גיל מתחת ל-65 + תסמיני דחיפות/תכיפות במתן שתן (עוצמה 2 ומעלה) ללא כישלון אוקסיבוטינין'
};

try {
  await esbuild.build({
    entryPoints: [tmpEntry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node20'],
    outfile: tmpOut
  });

  const mod = await import(pathToFileURL(tmpOut).href);

  const sampleData = mod.createBlankStage1Data();
  sampleData.age = 54;
  sampleData.bmi = 31.5;
  sampleData.bpSystolic = 152;
  sampleData.bpDiastolic = 94;
  sampleData.monthsSinceLastPeriod = 18;
  sampleData.cyclePattern = 'AMENORRHEA_OVER_12_MONTHS';
  sampleData.familyHistory.brcaStatus = 'BRCA1';
  sampleData.medicalHistory.breastCancerReceptor = 'HR_POSITIVE';
  sampleData.dxaStatus = 'OSTEOPOROSIS';
  sampleData.medications.takingLamotrigine = true;

  const sampleBoneRisk = {
    dxaIndicated: true,
    triggers: ['גיל / גורמי סיכון לירידה בצפיפות העצם']
  };

  const baseCtx = mod.buildClinicalContext(sampleData);
  const { resolved: sampleResolvedCtx } = mod.resolveTablesAndRoute(baseCtx);
  sampleResolvedCtx.vte = {
    ...sampleResolvedCtx.vte,
    factors: ['עבר של VTE / קרישיות יתר ידועה']
  };
  sampleResolvedCtx.routeRationale = ['BMI ≥ 30 / גורמי סיכון פקקתיים או מטבוליים'];
  sampleResolvedCtx.gate = {
    ...sampleResolvedCtx.gate,
    systemicMhtContraindicated: true,
    contraindicationNotices: ['סרטן שד / אירוע פקקתי או עורקי פעיל / מחלת כבד']
  };
  const sampleStopped = { customName: 'טיפול קודם', reasonStopped: 'תופעת לוואי מתועדת' };
  sampleResolvedCtx.gelFailed = sampleStopped;
  sampleResolvedCtx.duphastonFailed = sampleStopped;
  sampleResolvedCtx.utrogestanFailed = sampleStopped;
  sampleResolvedCtx.mirenaFailed = sampleStopped;
  sampleResolvedCtx.oralFemostonFailed = sampleStopped;
  sampleResolvedCtx.angeliqFailed = undefined;
  sampleResolvedCtx.duaviveFailed = sampleStopped;
  sampleResolvedCtx.livialFailed = undefined;
  sampleResolvedCtx.veozaFailed = sampleStopped;
  sampleResolvedCtx.ssriFailed = sampleStopped;
  sampleResolvedCtx.oralSuboptimal = {
    customName: 'טבליה פומית במינון קבוע',
    reasonStopped: 'הקלה חלקית בגלי החום',
    stopReasonCategory: 'SUBOPTIMAL_EFFICACY'
  };

  const doseRows = mod.DOSE_TIER_TABLE.map((r) => {
    const out = r.resolve(sampleResolvedCtx);
    return {
      priority: r.priority,
      rowId: r.rowId,
      titleHebrew: r.titleHebrew,
      summary: out.outcomeSummaryHebrew,
      dosing: `Estrogel: ${out.estrogelDoseText} | Evorel: ${out.evorelDoseText}`,
      rationale: out.estrogenDoseTierReasonHebrew,
      citation: r.guidelineCitation
    };
  });

  const regimenRows = mod.REGIMEN_TABLE.map((r) => {
    const out = r.resolve(sampleResolvedCtx);
    return {
      priority: r.priority,
      rowId: r.rowId,
      titleHebrew: r.titleHebrew,
      summary: out.outcomeSummaryHebrew,
      regimenTitle: out.regimenHebrewTitle,
      citation: r.guidelineCitation
    };
  });

  const progRows = mod.PROGESTOGEN_PAIRING_TABLE.map((r) => {
    const out = r.resolve({
      ctx: { ...sampleResolvedCtx, blocksUtrogestan: false },
      estrogenDoseTier: r.rowId.includes('HIGH') ? 'MODERATE_HIGH_PHYSIOLOGIC' : 'STANDARD',
      regimenType: 'CONTINUOUS_COMBINED'
    });
    return {
      priority: r.priority,
      rowId: r.rowId,
      titleHebrew: r.titleHebrew,
      continuous: out.utrogestanContinuousDose,
      sequential: out.utrogestanSequentialDose,
      citation: r.guidelineCitation
    };
  });

  const gateEvaluated = mod.SAFETY_GATE_RULES.map((r) => {
    const evalData = JSON.parse(JSON.stringify(sampleData));
    if (r.id === 'GATE_HYPERTENSIVE_CRISIS_180_110') {
      evalData.bpSystolic = 185;
      evalData.bpDiastolic = 112;
    }
    const out = r.evaluate(evalData, sampleBoneRisk);
    const clinicalText =
      out.blockingReason ||
      out.contraindicationNotice ||
      out.warning ||
      out.basketRecommendation ||
      '';
    return {
      id: r.id,
      category: r.category,
      modifiable: r.modifiable,
      trigger: SAFETY_TRIGGER_LABELS[r.id] || r.id,
      clinicalText,
      unblockHint: r.unblockHintHebrew || (r.modifiable ? 'לאחר השלמת הבירור / האיזון' : 'התווית נגד קבועה'),
      citation: r.guidelineCitation
    };
  });

  const hardBlocks = gateEvaluated.filter((g) => g.category === 'HARD_BLOCK');
  const sysContras = gateEvaluated.filter((g) => g.category === 'SYSTEMIC_CONTRAINDICATION');
  const screenRules = gateEvaluated.filter((g) => g.category === 'SCREENING_AND_MONITORING');

  const routeRows = mod.ROUTE_FACTOR_RULES.map((r) => ({
    id: r.id,
    level: r.level,
    escalates: Boolean(r.escalatesToMandatory),
    modifiable: r.modifiable,
    rationale: r.rationaleHebrew(sampleResolvedCtx),
    unblockHint: r.unblockHintHebrew || '',
    citation: r.guidelineCitation
  }));

  const optionVetoRows = mod.OPTION_VETO_RULES.map((r) => ({
    id: r.id,
    targetsText: summarizeOptionList(r.targetOptions),
    modifiable: r.modifiable,
    reason: r.reasonHebrew(sampleResolvedCtx),
    citation: r.guidelineCitation
  }));

  const arsenalVetoRows = mod.ARSENAL_DRUG_VETO_RULES.map((r) => {
    const matchingDrugs = mod.ISRAELI_DRUG_ARSENAL.filter((d) => r.appliesToDrug(d));
    const sampleDrug = matchingDrugs[0] || mod.ISRAELI_DRUG_ARSENAL[0];
    const drugsText =
      matchingDrugs.length === mod.ISRAELI_DRUG_ARSENAL.length
        ? 'כל תכשיר בארסנל שתועדה עבורו אי-סבילות בטיפולי עבר (ברמת תרופה בודדת)'
        : matchingDrugs.map((d) => d.hebrewName.split(' (')[0]).join(' · ');
    const reasonCtx = {
      ...sampleResolvedCtx,
      liverBlocked: r.id.includes('VEOZA') ? true : false,
      data: {
        ...sampleResolvedCtx.data,
        age: r.id.includes('LIVIAL') ? 62 : 52,
        medicalHistory: {
          ...sampleResolvedCtx.data.medicalHistory,
          peanutOrSoyAllergy: true
        }
      }
    };
    return {
      id: r.id,
      drugsText,
      modifiable: r.modifiable,
      reason: r.reasonHebrew(reasonCtx, sampleDrug),
      citation: r.guidelineCitation
    };
  });

  const baseScoreRows = Object.entries(mod.OPTION_BASE_SCORES)
    .map(([id, info]) => ({
      id,
      titleHebrew: OPTION_HEBREW_TITLES[id] || id,
      base: info.base,
      rationaleHebrew: info.rationaleHebrew
    }))
    .sort((a, b) => b.base - a.base);

  const scoreModRows = mod.OPTION_SCORE_RULES.map((r) => {
    const scoreCtx = {
      ...sampleResolvedCtx,
      meningiomaBlocksProgestogen: true,
      data: {
        ...sampleResolvedCtx.data,
        age: r.id.includes('AGE_60') ? 62 : 52
      }
    };
    const pts = r.delta(scoreCtx);
    return {
      id: r.id,
      optionTitle: OPTION_HEBREW_TITLES[r.optionId] || r.optionId,
      delta: pts,
      bucket: r.uiBucket,
      condition: SCORE_CONDITION_LABELS[r.id] || '',
      explanation: r.explanationHebrew(scoreCtx),
      citation: r.guidelineCitation
    };
  });

  const generatedDate = new Date().toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  });

  const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>קטלוג כללי ההחלטה הקליניים – בקרת רופא/ה</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 11mm 13mm 14mm 13mm;
      @bottom-right {
        content: "קטלוג כללי ההחלטה הקליניים לבקרת רופא/ה – מרפאת גיל המעבר (100% דטרמיניסטי)";
        font-family: "Noto Sans Hebrew", sans-serif;
        font-size: 7.5pt;
        color: #64748b;
        direction: rtl;
      }
      @bottom-left {
        content: "Page " counter(page) " / " counter(pages);
        font-family: "Liberation Sans", "Noto Sans Hebrew", sans-serif;
        font-size: 7.5pt;
        color: #64748b;
        direction: ltr;
      }
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: "Noto Sans Hebrew", "DejaVu Sans", "Liberation Sans", sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 9pt;
      line-height: 1.4;
    }
    .hero {
      background: linear-gradient(135deg, #0f3d3e 0%, #115e59 60%, #134e4a 100%);
      color: #ffffff;
      border-radius: 12px;
      padding: 15px 19px;
      margin-bottom: 10px;
    }
    .hero-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .hero h1 {
      margin: 0 0 4px 0;
      font-size: 16pt;
      font-weight: 800;
    }
    .hero .sub {
      margin: 0;
      font-size: 9.2pt;
      color: #ccfbf1;
    }
    .hero-meta {
      text-align: left;
      direction: ltr;
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(255, 255, 255, 0.24);
      border-radius: 8px;
      padding: 7px 11px;
      font-size: 8pt;
      color: #f0fdfa;
      white-space: nowrap;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 9px;
      margin-bottom: 10px;
    }
    .kpi-card {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-right: 4px solid #0f766e;
      border-radius: 9px;
      padding: 7px 10px;
    }
    .kpi-num {
      font-size: 12.2pt;
      font-weight: 800;
      color: #0f766e;
    }
    .kpi-title {
      font-size: 8.4pt;
      font-weight: 700;
      color: #1e293b;
    }
    .kpi-desc {
      font-size: 7.5pt;
      color: #475569;
      margin-top: 2px;
    }
    .guide-note {
      background: #f0fdfa;
      border: 1px solid #99f6e4;
      border-radius: 9px;
      padding: 7px 11px;
      margin-bottom: 12px;
      font-size: 8.3pt;
      color: #134e4a;
    }
    .section-block {
      margin-bottom: 14px;
    }
    h2 {
      margin: 14px 0 6px 0;
      padding: 6px 11px;
      background: #0f172a;
      color: #ffffff;
      border-radius: 7px;
      font-size: 10.8pt;
      font-weight: 800;
      break-after: avoid;
      page-break-after: avoid;
    }
    h3 {
      margin: 9px 0 5px 0;
      font-size: 9.4pt;
      font-weight: 800;
      color: #0f766e;
      border-bottom: 1.5px solid #cbd5e1;
      padding-bottom: 3px;
      break-after: avoid;
      page-break-after: avoid;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 8.1pt;
    }
    thead {
      display: table-header-group;
    }
    tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    th {
      background: #f1f5f9;
      color: #1e293b;
      font-weight: 800;
      text-align: right;
      padding: 5px 6.5px;
      border: 1px solid #cbd5e1;
      font-size: 8pt;
    }
    td {
      padding: 4.5px 6.5px;
      border: 1px solid #cbd5e1;
      vertical-align: top;
    }
    tbody tr:nth-child(even) {
      background: #f8fafc;
    }
    .code-id {
      direction: ltr;
      unicode-bidi: isolate;
      display: inline-block;
      text-align: left;
      font-family: "Liberation Mono", "DejaVu Sans Mono", monospace;
      font-size: 7.1pt;
      font-weight: 700;
      color: #334155;
      background: #e2e8f0;
      padding: 2px 5px;
      border-radius: 4px;
      line-height: 1.3;
    }
    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 999px;
      font-size: 7.3pt;
      font-weight: 700;
      white-space: nowrap;
    }
    .badge-red {
      background: #fee2e2;
      color: #991b1b;
      border: 1px solid #fca5a5;
    }
    .badge-amber {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fcd34d;
    }
    .badge-green {
      background: #dcfce7;
      color: #166534;
      border: 1px solid #86efac;
    }
    .badge-blue {
      background: #e0f2fe;
      color: #075985;
      border: 1px solid #7dd3fc;
    }
    .badge-slate {
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #cbd5e1;
    }
    .score-pill {
      direction: ltr;
      unicode-bidi: isolate;
      display: inline-block;
      min-width: 44px;
      text-align: center;
      font-family: "Liberation Mono", monospace;
      font-size: 8.2pt;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 6px;
    }
    .review-cell {
      width: 82px;
      color: #64748b;
      font-size: 7.5pt;
      white-space: nowrap;
    }
    .prio-cell {
      width: 38px;
      text-align: center;
      font-weight: 800;
      color: #0f766e;
    }
    .cite-cell {
      width: 142px;
      font-size: 7.5pt;
      color: #475569;
    }
    .signoff-box {
      margin-top: 12px;
      border: 1.5px solid #0f766e;
      background: #f8fafc;
      border-radius: 10px;
      padding: 12px 16px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .signoff-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 14px;
      margin-top: 10px;
      font-size: 8.5pt;
    }
    .line-slot {
      border-bottom: 1px dashed #64748b;
      height: 22px;
      margin-top: 4px;
    }
  </style>
</head>
<body>

  <div class="hero">
    <div class="hero-top">
      <div>
        <h1>קטלוג כללי ההחלטה הקליניים לבקרת רופא/ה – מרפאת גיל המעבר</h1>
        <p class="sub">
          מערכת תומכת החלטה דטרמיניסטית (100% מבוססת טבלאות וכללים שקופים ללא LLM) · פורמולריום התכשירים הזמינים בישראל בלבד
        </p>
      </div>
      <div class="hero-meta">
        <div><strong>Menopause CDS Engine</strong></div>
        <div>Generated: ${esc(generatedDate)}</div>
        <div>NICE 2024 · BMS 2024–2026 · IMA · AHA PREVENT</div>
      </div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-num">3 טבלאות ליבה (10 שורות)</div>
      <div class="kpi-title">שכבה 1: משטר, מינון והגנת רירית</div>
      <div class="kpi-desc">עדיפות בלעדית (<bdi dir="ltr">First-Match</bdi>): כל מטופלת מנותבת לשורה מדויקת אחת בכל טבלה.</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num">${hardBlocks.length + sysContras.length + screenRules.length} כללי שער וסקר</div>
      <div class="kpi-title">שכבה 2: בטיחות, התוויות נגד וסל הבריאות</div>
      <div class="kpi-desc">${hardBlocks.length} חסימות בירור דחוף · ${sysContras.length} התוויות נגד ל-MHT · ${screenRules.length} כללי סקר ומעקב.</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num">${routeRows.length + optionVetoRows.length + arsenalVetoRows.length} כללי ציר ופסילה</div>
      <div class="kpi-title">שכבה 3: עורי מול פומי וסינון תרופות</div>
      <div class="kpi-desc">${routeRows.length} כללי ציר מתן · ${optionVetoRows.length} פסילות כרטיסי טיפול · ${arsenalVetoRows.length} פסילות תכשירים בארסנל.</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num">${baseScoreRows.length} כרטיסים + ${scoreModRows.length} משקולות</div>
      <div class="kpi-title">שכבה 4: ציוני בסיס וניקוד מצטבר</div>
      <div class="kpi-desc">חיבור שקוף של ציון בסיס עם בונוסים/קנסות קליניים (ללא הטיה אוטומטית מהעדפות שלב 1).</div>
    </div>
  </div>

  <div class="guide-note">
    <strong>איך לקרוא ולבקר מסמך זה:</strong>
    המסמך מופק ישירות מקוד הכללים הפעיל במנוע הקליני (<bdi dir="ltr"><code>src/clinical-engine/{tables,rules}/*</code></bdi>).
    עבור כל כלל מופיעים התנאי הקליני המפעיל, ההחלטה או הניקוד המדויק, והמקור המנחה. בעמודה השמאלית (<strong>בקרת רופא/ה</strong>) ניתן לסמן <strong>✓ מאושר</strong> או לרשום הערה לכוונון סף, ניסוח או משקל ניקוד.
  </div>

  <!-- ===================================================================== -->
  <!-- SECTION 1: DECISION TABLES                                            -->
  <!-- ===================================================================== -->
  <div class="section-block">
    <h2>1. טבלאות ההחלטה הקליניות המרכזיות (<bdi dir="ltr">Decision Tables</bdi> – סדר עדיפות מלמעלה למטה)</h2>

    <h3>1א. טבלת מדרגת מינון האסטרוגן (<bdi dir="ltr">DOSE_TIER_TABLE</bdi>)</h3>
    <table>
      <thead>
        <tr>
          <th class="prio-cell">עדיפות</th>
          <th style="width: 190px;">מזהה שורה</th>
          <th style="width: 180px;">אוכלוסיית יעד ותנאי התאמה</th>
          <th>מדרגת המינון ומינוני Estrogel / Evorel המופקים</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${doseRows
          .map(
            (r) => `
          <tr>
            <td class="prio-cell">#${r.priority}</td>
            <td>${formatCodeIdHtml(r.rowId)}</td>
            <td><strong>${formatClinicalHebrewHtml(r.titleHebrew)}</strong></td>
            <td>
              <div><span class="badge badge-blue">${formatClinicalHebrewHtml(r.summary)}</span></div>
              <div style="margin-top:3px;"><strong>מינונים:</strong> ${formatClinicalHebrewHtml(r.dosing)}</div>
              <div style="color:#475569; margin-top:2px;">${formatClinicalHebrewHtml(r.rationale)}</div>
            </td>
            <td class="cite-cell">${formatClinicalHebrewHtml(r.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h3>1ב. טבלת בחירת סוג המשטר הרחמי (<bdi dir="ltr">REGIMEN_TABLE</bdi>)</h3>
    <table>
      <thead>
        <tr>
          <th class="prio-cell">עדיפות</th>
          <th style="width: 205px;">מזהה שורה</th>
          <th style="width: 190px;">תנאי קליני (רחם / שלב אל-ווסת / בטיחות)</th>
          <th>משטר הטיפול שנקבע במנוע</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${regimenRows
          .map(
            (r) => `
          <tr>
            <td class="prio-cell">#${r.priority}</td>
            <td>${formatCodeIdHtml(r.rowId)}</td>
            <td><strong>${formatClinicalHebrewHtml(r.titleHebrew)}</strong></td>
            <td>
              <div><span class="badge badge-green">${formatClinicalHebrewHtml(r.summary)}</span></div>
              <div style="margin-top:3px;">${formatClinicalHebrewHtml(r.regimenTitle)}</div>
            </td>
            <td class="cite-cell">${formatClinicalHebrewHtml(r.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h3>1ג. טבלת התאמת הפרוגסטוגן הפרופורציונלית להגנת הרירית (<bdi dir="ltr">PROGESTOGEN_PAIRING_TABLE</bdi>)</h3>
    <table>
      <thead>
        <tr>
          <th class="prio-cell">עדיפות</th>
          <th style="width: 205px;">מזהה שורה</th>
          <th style="width: 190px;">תנאי קליני (מדרגת אסטרוגן ורחם)</th>
          <th>מינון אוטרוגסטן רציף (פוסט-מנופאוזה) מול סדרתי/ציקלי (פרי-מנופאוזה)</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${progRows
          .map(
            (r) => `
          <tr>
            <td class="prio-cell">#${r.priority}</td>
            <td>${formatCodeIdHtml(r.rowId)}</td>
            <td><strong>${formatClinicalHebrewHtml(r.titleHebrew)}</strong></td>
            <td>
              <div><strong>משטר רציף (מעל 12 חודשי אל-ווסת):</strong> ${formatClinicalHebrewHtml(r.continuous)}</div>
              <div style="margin-top:2px;"><strong>משטר ציקלי (פחות מ-12 חודשי אל-ווסת):</strong> ${formatClinicalHebrewHtml(r.sequential)}</div>
            </td>
            <td class="cite-cell">${formatClinicalHebrewHtml(r.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  </div>

  <!-- ===================================================================== -->
  <!-- SECTION 2: SAFETY GATE, CONTRAINDICATIONS & SCREENING                 -->
  <!-- ===================================================================== -->
  <div class="section-block">
    <h2>2. כללי שער הבטיחות, התוויות נגד והמלצות סקר מותאמות אישית (שלב 1 – <bdi dir="ltr">SAFETY_GATE_RULES</bdi>)</h2>

    <h3>2א. חסימות בטיחות מיידיות הדורשות בירור טרם מתן טיפול (<bdi dir="ltr">HARD_BLOCK</bdi> – ${hardBlocks.length} כללים)</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 195px;">מזהה כלל</th>
          <th style="width: 185px;">טריגר קליני בשאלון</th>
          <th>הודעת החסימה וההנחיה הקלינית המופקת</th>
          <th style="width: 175px;">תנאי לשחרור החסימה</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${hardBlocks
          .map(
            (g) => `
          <tr>
            <td>${formatCodeIdHtml(g.id)}</td>
            <td><strong>${formatClinicalHebrewHtml(g.trigger)}</strong></td>
            <td><span class="badge badge-red">חסימת בטיחות</span> ${formatClinicalHebrewHtml(g.clinicalText)}</td>
            <td>${formatClinicalHebrewHtml(g.unblockHint)}</td>
            <td class="cite-cell">${formatClinicalHebrewHtml(g.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h3>2ב. התוויות נגד מוחלטות ל-MHT סיסטמי – העברה אוטומטית למסלול לא-הורמונלי + GSM (${sysContras.length} כללים)</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 205px;">מזהה כלל</th>
          <th style="width: 190px;">מצב רפואי / טיפול אונקולוגי</th>
          <th>משמעות קלינית והודעת המנוע</th>
          <th style="width: 95px;">סטטוס</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${sysContras
          .map(
            (g) => `
          <tr>
            <td>${formatCodeIdHtml(g.id)}</td>
            <td><strong>${formatClinicalHebrewHtml(g.trigger)}</strong></td>
            <td>${formatClinicalHebrewHtml(g.clinicalText)}</td>
            <td>${
              g.modifiable
                ? '<span class="badge badge-amber">תלוי מצב פעיל</span>'
                : '<span class="badge badge-red">התווית נגד קבועה</span>'
            }</td>
            <td class="cite-cell">${formatClinicalHebrewHtml(g.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h3>2ג. אזהרות קליניות ובדיקות סקר מותאמות אישית לפי גיל, סיכון וסל הבריאות (${screenRules.length} כללים)</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 215px;">מזהה כלל</th>
          <th style="width: 195px;">אוכלוסייה / תנאי מפעיל</th>
          <th>המלצת הסקר / הבירור המופקת לרופא/ה ולמטופלת</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${screenRules
          .map(
            (g) => `
          <tr>
            <td>${formatCodeIdHtml(g.id)}</td>
            <td><strong>${formatClinicalHebrewHtml(g.trigger)}</strong></td>
            <td>${formatClinicalHebrewHtml(g.clinicalText)}</td>
            <td class="cite-cell">${formatClinicalHebrewHtml(g.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  </div>

  <!-- ===================================================================== -->
  <!-- SECTION 3: ROUTE & VETO RULES                                         -->
  <!-- ===================================================================== -->
  <div class="section-block">
    <h2>3. כללי ציר מתן (עורי מול פומי) וכללי פסילת אופציות ותכשירים (<bdi dir="ltr">Route &amp; Veto Rules</bdi>)</h2>

    <h3>3א. גורמים המכתיבים מתן עורי חובה או מועדף על פני פומי (<bdi dir="ltr">ROUTE_FACTOR_RULES</bdi> – ${routeRows.length} כללים)</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 225px;">מזהה כלל</th>
          <th style="width: 165px;">רמת אכיפה</th>
          <th>נימוק קליני והסבר המוצג במנוע</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${routeRows
          .map(
            (r) => `
          <tr>
            <td>${formatCodeIdHtml(r.id)}</td>
            <td>
              ${
                r.level === 'MANDATORY_TRANSDERMAL'
                  ? '<span class="badge badge-red">חובת מתן עורי (פוסל פומי)</span>'
                  : r.escalates
                  ? '<span class="badge badge-amber">העדפת עורי / חובה בגיל 60 ומעלה או סוכרת</span>'
                  : '<span class="badge badge-blue">העדפה קלינית לעורי</span>'
              }
            </td>
            <td>
              <div>${formatClinicalHebrewHtml(r.rationale)}</div>
              ${r.unblockHint ? `<div style="color:#475569; font-size:7.5pt; margin-top:2px;">הערת שינוי: ${formatClinicalHebrewHtml(r.unblockHint)}</div>` : ''}
            </td>
            <td class="cite-cell">${formatClinicalHebrewHtml(r.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h3>3ב. כללי פסילת כרטיסי טיפול סיסטמיים (<bdi dir="ltr">OPTION_VETO_RULES</bdi> – ${optionVetoRows.length} כללים)</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 235px;">מזהה כלל פסילה</th>
          <th style="width: 200px;">כרטיסי הטיפול שנפסלים</th>
          <th>סיבת הפסילה הקלינית (המוצגת גם בתחקור "למה נפסל?")</th>
          <th style="width: 85px;">סוג חסימה</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${optionVetoRows
          .map(
            (v) => `
          <tr>
            <td>${formatCodeIdHtml(v.id)}</td>
            <td><strong>${formatClinicalHebrewHtml(v.targetsText)}</strong></td>
            <td>${formatClinicalHebrewHtml(v.reason)}</td>
            <td>${
              v.modifiable
                ? '<span class="badge badge-amber">בר-שינוי</span>'
                : '<span class="badge badge-slate">קבוע לפרופיל</span>'
            }</td>
            <td class="cite-cell">${formatClinicalHebrewHtml(v.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h3>3ג. כללי סינון ארסנל התכשירים בישראל (<bdi dir="ltr">ARSENAL_DRUG_VETO_RULES</bdi> – ${arsenalVetoRows.length} כללים)</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 240px;">מזהה כלל בארסנל</th>
          <th style="width: 205px;">תכשירים מושפעים בפורמולריום הישראלי</th>
          <th>סיבת הפסילה הקלינית ברמת התכשיר</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${arsenalVetoRows
          .map(
            (v) => `
          <tr>
            <td>${formatCodeIdHtml(v.id)}</td>
            <td><strong>${formatClinicalHebrewHtml(v.drugsText)}</strong></td>
            <td>${formatClinicalHebrewHtml(v.reason)}</td>
            <td class="cite-cell">${formatClinicalHebrewHtml(v.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>הערה: ______</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  </div>

  <!-- ===================================================================== -->
  <!-- SECTION 4: BASE SCORES & ADDITIVE SCORING MODIFIERS                   -->
  <!-- ===================================================================== -->
  <div class="section-block">
    <h2>4. דירוג כרטיסי הטיפול הכשרים – ציוני בסיס וכללי ניקוד מצטברים (<bdi dir="ltr">Scoring Ledger</bdi>)</h2>

    <div class="guide-note" style="margin-bottom:9px;">
      <strong>נוסחת הניקוד הדטרמיניסטית:</strong>
      כל כרטיס שלא נפסל בשכבה 3 מתחיל מ<strong>ציון הבסיס</strong> שלו (טבלה 4א), ואליו מתווספים או מופחתים כללי ההתאמה האישיים שחלים על המטופלת (טבלה 4ב). הציון הסופי נחתם בטווח <bdi dir="ltr"><code>25%–99%</code></bdi> ומסודר מהגבוה לנמוך. בתוך כרטיס מאוחד (כגון <bdi dir="ltr"><code>Estrogel / Evorel</code></bdi> או <bdi dir="ltr"><code>Activelle / Eviana</code></bdi>) שתי תתי-האופציות מקבלות ציון זהה והרופא/ה בוחר/ת ביניהן בלחיצה בכרטיס.
    </div>

    <h3>4א. ציוני הבסיס ל-13 כרטיסי הטיפול המאוחדים בישראל (<bdi dir="ltr">OPTION_BASE_SCORES</bdi>)</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 65px; text-align:center;">ציון בסיס</th>
          <th style="width: 235px;">שם כרטיס הטיפול (בעברית)</th>
          <th style="width: 205px;">מזהה כרטיס</th>
          <th>היגיון קליני לדירוג הבסיס</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${baseScoreRows
          .map(
            (b) => `
          <tr>
            <td style="text-align:center;"><span class="score-pill badge-blue">${b.base}%</span></td>
            <td><strong>${formatClinicalHebrewHtml(b.titleHebrew)}</strong></td>
            <td>${formatCodeIdHtml(b.id)}</td>
            <td>${formatClinicalHebrewHtml(b.rationaleHebrew)}</td>
            <td class="review-cell">☐ מאושר<br/>ציון מוצע: ___</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h3>4ב. כללי ניקוד מצטברים – בונוסים, קנסות והערות התאמה (<bdi dir="ltr">OPTION_SCORE_RULES</bdi> – ${scoreModRows.length} כללים)</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 225px;">מזהה כלל ניקוד</th>
          <th style="width: 185px;">כרטיס הטיפול המושפע</th>
          <th style="width: 68px; text-align:center;">משקל נק׳</th>
          <th style="width: 180px;">תנאי מפעיל אצל המטופלת</th>
          <th>ההסבר הקליני המוצג לרופא/ה</th>
          <th class="cite-cell">מקור מנחה</th>
          <th class="review-cell">בקרת רופא/ה</th>
        </tr>
      </thead>
      <tbody>
        ${scoreModRows
          .map((s) => {
            const pillCls =
              s.delta > 0 ? 'badge-green' : s.delta < 0 ? 'badge-red' : 'badge-slate';
            const pillText = s.delta > 0 ? `+${s.delta}` : s.delta < 0 ? `${s.delta}` : '0 (note)';
            return `
          <tr>
            <td>${formatCodeIdHtml(s.id)}</td>
            <td><strong>${formatClinicalHebrewHtml(s.optionTitle)}</strong></td>
            <td style="text-align:center;"><span class="score-pill ${pillCls}">${esc(pillText)}</span></td>
            <td>${formatClinicalHebrewHtml(s.condition)}</td>
            <td>${formatClinicalHebrewHtml(s.explanation)}</td>
            <td class="cite-cell">${formatClinicalHebrewHtml(s.citation)}</td>
            <td class="review-cell">☐ מאושר<br/>משקל: ____</td>
          </tr>`;
          })
          .join('')}
      </tbody>
    </table>

    <div class="signoff-box">
      <div style="font-weight:800; font-size:9.6pt; color:#0f3d3e;">
        סיכום בקרת רופא/ה ואישור קליני של קטלוג הכללים (<bdi dir="ltr">Physician Clinical Review Sign-Off</bdi>)
      </div>
      <div class="signoff-grid">
        <div>
          <strong>שם הרופא/ה המבקר/ת:</strong>
          <div class="line-slot"></div>
        </div>
        <div>
          <strong>תאריך בקרה:</strong>
          <div class="line-slot"></div>
        </div>
        <div>
          <strong>סטטוס אישור כללי:</strong>
          <div style="margin-top:6px;">☐ מאושר כפי שהוא &nbsp;&nbsp; ☐ מאושר בכפוף להערות</div>
        </div>
      </div>
      <div style="margin-top:10px; font-size:8.4pt;">
        <strong>דגשים, שינויי ספים או בקשות לכוונון משקולות ניקוד:</strong>
        <div class="line-slot"></div>
        <div class="line-slot"></div>
      </div>
    </div>
  </div>

</body>
</html>`;

  fs.writeFileSync(tmpHtml, html, 'utf8');

  const outPdfPath = path.join(rootDir, 'docs', 'CLINICAL_RULES_CATALOG_DOCTOR_REVIEW.pdf');

  execFileSync(
    '/usr/bin/google-chrome',
    [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${outPdfPath}`,
      pathToFileURL(tmpHtml).href
    ],
    { stdio: 'pipe' }
  );

  const publicDir = path.join(rootDir, 'public');
  fs.mkdirSync(publicDir, { recursive: true });
  const publicPdfPath = path.join(publicDir, 'CLINICAL_RULES_CATALOG_DOCTOR_REVIEW.pdf');
  fs.copyFileSync(outPdfPath, publicPdfPath);

  const stat = fs.statSync(outPdfPath);
  console.log(
    `Generated ${path.relative(rootDir, outPdfPath)} & ${path.relative(rootDir, publicPdfPath)} (${(stat.size / 1024).toFixed(1)} KB).`
  );
} finally {
  if (fs.existsSync(tmpEntry)) fs.unlinkSync(tmpEntry);
  if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
  if (fs.existsSync(tmpHtml)) fs.unlinkSync(tmpHtml);
}
