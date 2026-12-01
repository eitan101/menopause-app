import { SafetyGateRule } from './ruleTypes';

const SUM_02 = 'knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md';
const SUM_05 = 'knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md';
const SUM_06 = 'knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md';
const SUM_08 = 'knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md';
const SUM_09 = 'knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md';

export const SAFETY_GATE_RULES: SafetyGateRule[] = [
  // =========================================================================
  // 1. HARD BLOCKS (חוסמות מעבר לשלב 2 עד להשלמת בירור בטיחותי מיידי)
  // =========================================================================
  {
    id: 'GATE_AGE_VALID_RANGE',
    category: 'HARD_BLOCK',
    modifiable: true,
    guidelineCitation: 'בקרת קלט קליני בסיסית',
    knowledgeSource: SUM_02,
    unblockHintHebrew: 'הזנת גיל תקין בטווח 18–105.',
    when: (data) => !data.age || data.age < 18 || data.age > 105,
    factsUsed: (data) => ({ age: data.age }),
    evaluate: () => ({
      blockingReason: 'יש להזין גיל מטופלת תקין (18–105).'
    })
  },
  {
    id: 'GATE_UNINVESTIGATED_ABNORMAL_BLEEDING',
    category: 'HARD_BLOCK',
    modifiable: true,
    guidelineCitation: 'NICE NG23 2024 / BMS 2024',
    knowledgeSource: SUM_09,
    unblockHintHebrew: 'השלמת אולטרסאונד נרתיקי (TVS) ובירור גינקולוגי השולל פתולוגיה של הרירית/צוואר הרחם.',
    when: (data) => data.medicalHistory.uninvestigatedAbnormalBleeding,
    factsUsed: (data) => ({ uninvestigatedAbnormalBleeding: data.medicalHistory.uninvestigatedAbnormalBleeding }),
    evaluate: () => ({
      blockingReason:
        'דימום גניטלי חריג שטרם בורר (PMB / IMB / PCB): חובה להשלים בירור גינקולוגי (TVS לעובי רירית ± פיפל / קולפוסקופיה) לפני התחלת טיפול הורמונלי!',
      patientInstruction:
        'פנייה דחופה לרופא/ת נשים לביצוע אולטרסאונד נרתיקי (TVS) ובירור מקור הדימום טרם התחלת טיפול.'
    })
  },
  {
    id: 'GATE_HYPERTENSIVE_CRISIS_180_110',
    category: 'HARD_BLOCK',
    modifiable: true,
    guidelineCitation: 'BMS Cardiovascular Risk / AHA 2025',
    knowledgeSource: SUM_05,
    unblockHintHebrew: 'איזון לחץ הדם מתחת ל-180/110 ממ"כ לפני התחלת טיפול.',
    when: (data) =>
      data.medicalHistory.hypertensionStatus === 'SEVERE_OVER_180_110' ||
      data.bpSystolic >= 180 ||
      data.bpDiastolic >= 110,
    factsUsed: (data) => ({
      hypertensionStatus: data.medicalHistory.hypertensionStatus,
      bpSystolic: data.bpSystolic,
      bpDiastolic: data.bpDiastolic
    }),
    evaluate: (data) => ({
      blockingReason: `לחץ דם בערכי משבר (${data.bpSystolic}/${data.bpDiastolic} ממ"כ, ≥180/110): יש לייצב ולאזן את לחץ הדם באופן מיידי לפני מתן טיפול הורמונלי.`,
      patientInstruction: 'איזון מיידי של לחץ הדם ומעקב מדידות ביתיות לפני התחלת הטיפול.'
    })
  },
  {
    id: 'GATE_ABNORMAL_MAMMOGRAPHY',
    category: 'HARD_BLOCK',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / NICE NG23',
    knowledgeSource: SUM_02,
    unblockHintHebrew: 'השלמת בירור הדמיית שד / כירורג שד ועדכון סטטוס הממוגרפיה לתקין.',
    when: (data) => data.mammographyStatus === 'ABNORMAL_SUSPECTED',
    factsUsed: (data) => ({ mammographyStatus: data.mammographyStatus }),
    evaluate: () => ({
      blockingReason: 'ממצא חשוד בממוגרפיה (BI-RADS 4/5 או בירור פתוח): חובה להשלים בירור שד מלא לפני החלטה טיפולית.',
      patientInstruction: 'השלמת בירור הדמיית שד / כירורג שד בהתאם לתשובת הממוגרפיה.'
    })
  },
  {
    id: 'GATE_ABNORMAL_PAP_HPV',
    category: 'HARD_BLOCK',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / סל הבריאות',
    knowledgeSource: SUM_02,
    unblockHintHebrew: 'השלמת קולפוסקופיה ובירור משטח צוואר הרחם.',
    when: (data) =>
      data.papHpvStatus === 'ABNORMAL_SUSPECTED' && (!data.hadHysterectomy || Boolean(data.cervixConserved)),
    factsUsed: (data) => ({
      papHpvStatus: data.papHpvStatus,
      hadHysterectomy: data.hadHysterectomy,
      cervixConserved: Boolean(data.cervixConserved)
    }),
    evaluate: () => ({
      blockingReason: 'תוצאת משטח צוואר הרחם / HPV חריגה שטרם בוררה: יש להשלים קולפוסקופיה/בירור.',
      patientInstruction: 'השלמת בירור צוואר הרחם (קולפוסקופיה) לפי הנחיית רופא/ת נשים.'
    })
  },

  // =========================================================================
  // 2. SYSTEMIC MHT CONTRAINDICATIONS (מעבירות אוטומטית למסלול לא-הורמונלי + מקומי)
  // =========================================================================
  {
    id: 'CONTRA_BREAST_CANCER_HISTORY',
    category: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: false,
    guidelineCitation: 'NICE NG23 2024 / BMS / Red Whale',
    knowledgeSource: SUM_06,
    when: (data) => data.medicalHistory.breastCancerHistory,
    factsUsed: (data) => ({
      breastCancerHistory: data.medicalHistory.breastCancerHistory,
      breastCancerReceptor: data.medicalHistory.breastCancerReceptor
    }),
    evaluate: (data) => ({
      contraindicationNotice: `היסטוריה אישית של סרטן שד (${data.medicalHistory.breastCancerReceptor}): MHT סיסטמי אסור – שלב 2 ידרג עבור המטופלת אפשרויות לא-הורמונליות מותאמות ותכשירים מקומיים ל-GSM.`
    })
  },
  {
    id: 'CONTRA_ENDOMETRIAL_ADVANCED_OR_SARCOMA',
    category: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: false,
    guidelineCitation: 'BMS / Red Whale Gynaecological Cancers',
    knowledgeSource: SUM_06,
    when: (data) => data.medicalHistory.endometrialCancerHistory === 'ADVANCED_OR_SARCOMA',
    factsUsed: (data) => ({ endometrialCancerHistory: data.medicalHistory.endometrialCancerHistory }),
    evaluate: () => ({
      contraindicationNotice:
        'סרטן רירית רחם מתקדם או סרקומה רחמית (ESS / LMS): התווית נגד ל-MHT סיסטמי – מופעל מסלול לא-הורמונלי.'
    })
  },
  {
    id: 'CONTRA_OVARIAN_HORMONE_SENSITIVE',
    category: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: false,
    guidelineCitation: 'BMS / Red Whale Gynaecological Cancers',
    knowledgeSource: SUM_06,
    when: (data) => data.medicalHistory.ovarianCancerHistory === 'HORMONE_SENSITIVE_SEROUS_ENDOMETRIOID',
    factsUsed: (data) => ({ ovarianCancerHistory: data.medicalHistory.ovarianCancerHistory }),
    evaluate: () => ({
      contraindicationNotice:
        'סרטן שחלה רגיש להורמונים (Low-Grade Serous / Endometrioid / Granulosa): הימנעות מאסטרוגן סיסטמי ללא אישור גינקו-אונקולוגי.'
    })
  },
  {
    id: 'CONTRA_ACTIVE_ACUTE_VTE',
    category: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: true,
    guidelineCitation: 'BMS VTE Guideline / Red Whale 08',
    knowledgeSource: SUM_05,
    unblockHintHebrew: 'רק לאחר חלוף השלב החריף ובהערכה המטולוגית מתועדת (למתן עורי בלבד).',
    when: (data) => data.medicalHistory.activeAcuteVte,
    factsUsed: (data) => ({ activeAcuteVte: data.medicalHistory.activeAcuteVte }),
    evaluate: () => ({
      contraindicationNotice: 'אירוע פקקת ורידים / תסחיף ריאתי פעיל (Active DVT/PE): MHT סיסטמי אסור בשלב החריף.'
    })
  },
  {
    id: 'CONTRA_ACTIVE_RECENT_ARTERIAL_EVENT',
    category: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: false,
    guidelineCitation: 'BMS HRT After MI 2024 / AHA PREVENT',
    knowledgeSource: SUM_05,
    when: (data) => data.medicalHistory.activeOrRecentArterialEvent,
    factsUsed: (data) => ({ activeOrRecentArterialEvent: data.medicalHistory.activeOrRecentArterialEvent }),
    evaluate: () => ({
      contraindicationNotice: 'אירוע עורקי חריף/לא יציב (MI / אנגינה לא יציבה / CVA / TIA): MHT סיסטמי אסור.'
    })
  },
  {
    id: 'CONTRA_ACTIVE_LIVER_OR_PORPHYRIA',
    category: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: true,
    guidelineCitation: 'NICE NG23 / EMA Veoza SmPC',
    knowledgeSource: SUM_02,
    unblockHintHebrew: 'התייצבות וחזרת תפקודי הכבד לנורמה מלאה.',
    when: (data) => data.medicalHistory.activeLiverDiseaseOrPorphyria,
    factsUsed: (data) => ({ activeLiverDiseaseOrPorphyria: data.medicalHistory.activeLiverDiseaseOrPorphyria }),
    evaluate: () => ({
      contraindicationNotice:
        'מחלת כבד פעילה עם הפרעה בתפקודי כבד או פורפיריה: התווית נגד ל-MHT סיסטמי (וגם לויוזה בהפרעה כבדית בינונית-קשה).'
    })
  },
  {
    id: 'CONTRA_SLE_ACTIVE_OR_APLA',
    category: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: false,
    guidelineCitation: 'BMS VTE & Thrombophilia / Red Whale',
    knowledgeSource: SUM_05,
    when: (data) => data.medicalHistory.sleActiveOrAplaPositive,
    factsUsed: (data) => ({ sleActiveOrAplaPositive: data.medicalHistory.sleActiveOrAplaPositive }),
    evaluate: () => ({
      contraindicationNotice:
        'לופוס (SLE) פעיל או נוגדנים אנטי-פוספוליפידיים (APLA) חיוביים: סיכון פקקתי/עורקי גבוה – הימנעות מ-MHT סיסטמי.'
    })
  },
  {
    id: 'CONTRA_ONCOLOGIC_ENDOCRINE_THERAPY',
    category: 'SYSTEMIC_CONTRAINDICATION',
    modifiable: false,
    guidelineCitation: 'NICE NG23 2024 / BMS Non-Hormonal 2026',
    knowledgeSource: SUM_06,
    when: (data) => data.medications.takingTamoxifen || data.medications.takingAromataseInhibitors,
    factsUsed: (data) => ({
      takingTamoxifen: data.medications.takingTamoxifen,
      takingAromataseInhibitors: data.medications.takingAromataseInhibitors
    }),
    evaluate: () => ({
      contraindicationNotice:
        'טיפול אנדוקריני אונקולוגי פעיל (טמוקסיפן / מעכב ארומטאז): MHT סיסטמי חסום – שלב 2 יציג חלופות לא-הורמונליות בטוחות ללא אינטראקציית CYP2D6.'
    })
  },

  // =========================================================================
  // 3. CLINICAL WARNINGS, PERSONALIZED SCREENING & HEALTH BASKET RULES
  // =========================================================================
  {
    id: 'WARN_EARLY_ENDOMETRIAL_CA_TREATED',
    category: 'SCREENING_AND_MONITORING',
    modifiable: false,
    guidelineCitation: 'BMS Gynaecological Cancers',
    knowledgeSource: SUM_06,
    when: (data) => data.medicalHistory.endometrialCancerHistory === 'EARLY_STAGE_TREATED',
    factsUsed: (data) => ({ endometrialCancerHistory: data.medicalHistory.endometrialCancerHistory }),
    evaluate: () => ({
      warning:
        'סרטן אנדומטריואידי מוקדם בשלב I בדרגה נמוכה שטופל: כל החלטה על אסטרוגן מחייבת אישור גינקו-אונקולוגי מתועד; חלופות לא-הורמונליות זמינות בשלב 2.'
    })
  },
  {
    id: 'WARN_MENINGIOMA_HISTORY',
    category: 'SCREENING_AND_MONITORING',
    modifiable: false,
    guidelineCitation: 'EMA / BMS Progestogen Safety',
    knowledgeSource: SUM_06,
    when: (data) => data.medicalHistory.meningiomaHistory,
    factsUsed: (data) => ({ meningiomaHistory: data.medicalHistory.meningiomaHistory }),
    evaluate: () => ({
      warning:
        'היסטוריה של מנינגיומה: פרוגסטוגנים סינתטיים ופרוגסטרון עלולים להאיץ גדילת מנינגיומות (קולטני PR) – נדרש ייעוץ נוירוכירורגי והעדפת טיפול לא-הורמונלי אם קיים רחם.'
    })
  },
  {
    id: 'SCREEN_BREAST_PERSONAL_NEOPLASM_OVERDUE',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / NCCN Breast Follow-Up',
    knowledgeSource: SUM_06,
    when: (data) =>
      (data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) &&
      (data.mammographyStatus === 'OVERDUE' || data.mammographyStatus === 'NOT_PERFORMED'),
    factsUsed: (data) => ({
      breastCancerHistory: data.medicalHistory.breastCancerHistory,
      dcisOrAtypicalHyperplasia: data.medicalHistory.dcisOrAtypicalHyperplasia,
      mammographyStatus: data.mammographyStatus
    }),
    evaluate: () => ({
      warning:
        'היסטוריה אישית של סרטן שד / DCIS / אטיפיה בשד: נדרש מעקב שד אונקולוגי/כירורגי שנתי מותאם אישית (ממוגרפיה שנתית ± US/MRI שד לפי פרוטוקול המרפאה האונקולוגית – ולא תוכנית הסקר הדו-שנתית הרגילה!).',
      basketRecommendation:
        'מעקב שד אונקולוגי מותאם אישית: ממוגרפיה שנתית ± US/MRI שד ובדיקת כירורג/ית שד או אונקולוג/ית (לא סקר דו-שנתי שגרתי).',
      patientInstruction:
        'הקפדה על מעקב הדמיית שד שנתי מותאם אישית (ממוגרפיה שנתית ± אולטרסאונד/MRI שד) במרפאת השד / האונקולוגיה המטפלת.'
    })
  },
  {
    id: 'SCREEN_BREAST_PERSONAL_NEOPLASM_UP_TO_DATE',
    category: 'SCREENING_AND_MONITORING',
    modifiable: false,
    guidelineCitation: 'IMA 2022 / NCCN Breast Follow-Up',
    knowledgeSource: SUM_06,
    when: (data) =>
      (data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) &&
      data.mammographyStatus === 'UP_TO_DATE_NORMAL',
    factsUsed: (data) => ({ mammographyStatus: data.mammographyStatus }),
    evaluate: () => ({
      basketRecommendation:
        'המשך מעקב שד אונקולוגי/מרפאת שד שנתי קבוע (אחת לשנה לפי הנחיית האונקולוג/ית וכירורג/ית השד).'
    })
  },
  {
    id: 'SCREEN_BREAST_BRCA_CARRIER_OVERDUE',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'סל הבריאות / ד"ר סרבניק BRCA',
    knowledgeSource: SUM_06,
    when: (data) =>
      !(data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) &&
      (data.familyHistory.brcaStatus === 'BRCA1' || data.familyHistory.brcaStatus === 'BRCA2') &&
      (data.mammographyStatus === 'OVERDUE' || data.mammographyStatus === 'NOT_PERFORMED'),
    factsUsed: (data) => ({
      brcaStatus: data.familyHistory.brcaStatus,
      mammographyStatus: data.mammographyStatus
    }),
    evaluate: (data) => ({
      warning: `נשאית ${data.familyHistory.brcaStatus}: נדרש מעקב מרפאת נשאיות בסיכון גבוה בסל הבריאות (MRI שד שנתי מגיל 25 וממוגרפיה שנתית מגיל 30 לסירוגין כל 6 חודשים + כירורג/ית שד – ולא ממוגרפיה דו-שנתית רגילה!).`,
      basketRecommendation: `פרוטוקול נשאיות ${data.familyHistory.brcaStatus} בסל הבריאות: MRI שד שנתי + ממוגרפיה שנתית (לסירוגין כל חצי שנה) במרפאת נשאיות.`,
      patientInstruction: `תיאום מעקב מרפאת נשאיות (${data.familyHistory.brcaStatus}): MRI שד שנתי וממוגרפיה שנתית לסירוגין כל 6 חודשים.`
    })
  },
  {
    id: 'SCREEN_BREAST_BRCA_CARRIER_UP_TO_DATE',
    category: 'SCREENING_AND_MONITORING',
    modifiable: false,
    guidelineCitation: 'סל הבריאות / ד"ר סרבניק BRCA',
    knowledgeSource: SUM_06,
    when: (data) =>
      !(data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) &&
      (data.familyHistory.brcaStatus === 'BRCA1' || data.familyHistory.brcaStatus === 'BRCA2') &&
      !(data.mammographyStatus === 'OVERDUE' || data.mammographyStatus === 'NOT_PERFORMED'),
    factsUsed: (data) => ({
      brcaStatus: data.familyHistory.brcaStatus,
      mammographyStatus: data.mammographyStatus
    }),
    evaluate: (data) => ({
      basketRecommendation: `נשאית ${data.familyHistory.brcaStatus}: המשך מעקב חצי-שנתי לסירוגין (MRI שד שנתי + ממוגרפיה שנתית) במרפאת נשאיות.`
    })
  },
  {
    id: 'SCREEN_BRCA_RRBSO_COUNSELING',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'NCCN / ד"ר סרבניק BRCA',
    knowledgeSource: SUM_06,
    when: (data) => {
      if (data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) return false;
      const isBrca = data.familyHistory.brcaStatus === 'BRCA1' || data.familyHistory.brcaStatus === 'BRCA2';
      if (!isBrca) return false;
      const targetAge = data.familyHistory.brcaStatus === 'BRCA1' ? 35 : 40;
      return !data.hadBsoOrRrso && data.age >= targetAge;
    },
    factsUsed: (data) => ({
      brcaStatus: data.familyHistory.brcaStatus,
      age: data.age,
      hadBsoOrRrso: data.hadBsoOrRrso
    }),
    evaluate: (data) => ({
      warning: `נשאית ${data.familyHistory.brcaStatus} בגיל ${data.age} עם שחלות שמורות: מומלץ לוודא ייעוץ גינקו-אונקולוגי לגבי כריתת טפולות מפחיתת סיכון (RRBSO – מומלץ בגילאי ${
        data.familyHistory.brcaStatus === 'BRCA1' ? '35–40' : '40–45'
      }).`,
      basketRecommendation: `ייעוץ גינקו-אונקולוגי בנושא כריתת טפולות מפחיתת סיכון (RRBSO) לנשאית ${data.familyHistory.brcaStatus}.`
    })
  },
  {
    id: 'SCREEN_BREAST_FAMILY_HIGH_RISK_ANNUAL',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / סל הבריאות',
    knowledgeSource: SUM_02,
    when: (data) =>
      !(data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) &&
      !(data.familyHistory.brcaStatus === 'BRCA1' || data.familyHistory.brcaStatus === 'BRCA2') &&
      data.familyHistory.familyCancerFirstDegreeUnder50OrMultiple &&
      data.age >= 40 &&
      (data.mammographyStatus === 'OVERDUE' || data.mammographyStatus === 'NOT_PERFORMED'),
    factsUsed: (data) => ({
      age: data.age,
      familyCancerFirstDegreeUnder50OrMultiple: true,
      mammographyStatus: data.mammographyStatus
    }),
    evaluate: (data) => ({
      warning: `סיכון משפחתי מוגבר לסרטן שד בגיל ${data.age}: מומלץ להשלים ממוגרפיה שנתית (אחת לשנה מגיל 40 בסל הבריאות, ולא דו-שנתית) ובדיקת מרפאת שד.`,
      basketRecommendation:
        'הפניה לממוגרפיה שנתית בסל הבריאות (אחת לשנה מגיל 40 בשל סיפור משפחתי מוגבר מדרגה ראשונה).',
      patientInstruction: 'ביצוע בדיקת ממוגרפיה שנתית (אחת לשנה בשל הסיפור המשפחתי) ומעקב מרפאת שד.'
    })
  },
  {
    id: 'SCREEN_BREAST_AVG_RISK_50_74_OVERDUE',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / Red Whale 01',
    knowledgeSource: SUM_02,
    when: (data) =>
      !(data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) &&
      !(data.familyHistory.brcaStatus === 'BRCA1' || data.familyHistory.brcaStatus === 'BRCA2') &&
      !data.familyHistory.familyCancerFirstDegreeUnder50OrMultiple &&
      data.age >= 50 &&
      data.age <= 74 &&
      (data.mammographyStatus === 'OVERDUE' || data.mammographyStatus === 'NOT_PERFORMED'),
    factsUsed: (data) => ({ age: data.age, mammographyStatus: data.mammographyStatus }),
    evaluate: (data) => ({
      warning: `גיל ${data.age} בסיכון ממוצע (טווח סל הבריאות 50–74): ממוגרפיה דו-שנתית אינה בתוקף – מומלץ להפנות להשלמת ממוגרפיה (ב-Red Whale ניתן להתחיל טיפול במקביל להפניה באישה א-תסמינית ללא ממצא בשד).`,
      basketRecommendation: 'הפניה לממוגרפיה דו-שנתית בתוכנית הלאומית בסל הבריאות (גילאי 50–74 בסיכון רגיל).',
      patientInstruction: 'ביצוע בדיקת ממוגרפיה דו-שנתית שגרתית במכון השד של הקופה.'
    })
  },
  {
    id: 'SCREEN_BREAST_AVG_RISK_UNDER_50_NOTE',
    category: 'SCREENING_AND_MONITORING',
    modifiable: false,
    guidelineCitation: 'IMA 2022',
    knowledgeSource: SUM_02,
    when: (data) =>
      !(data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) &&
      !(data.familyHistory.brcaStatus === 'BRCA1' || data.familyHistory.brcaStatus === 'BRCA2') &&
      !data.familyHistory.familyCancerFirstDegreeUnder50OrMultiple &&
      data.age < 50 &&
      data.mammographyStatus === 'NOT_PERFORMED',
    factsUsed: (data) => ({ age: data.age, mammographyStatus: data.mammographyStatus }),
    evaluate: (data) => ({
      basketRecommendation: `גיל ${data.age} בסיכון ממוצע: לפי הנחיות משרד הבריאות והר"י (IMA 2022) אין צורך בממוגרפיית סקר שגרתית לפני גיל 50 כתנאי ל-MHT.`
    })
  },
  {
    id: 'SCREEN_BREAST_AVG_RISK_OVER_74_NOTE',
    category: 'SCREENING_AND_MONITORING',
    modifiable: false,
    guidelineCitation: 'IMA 2022',
    knowledgeSource: SUM_02,
    when: (data) =>
      !(data.medicalHistory.breastCancerHistory || data.medicalHistory.dcisOrAtypicalHyperplasia) &&
      !(data.familyHistory.brcaStatus === 'BRCA1' || data.familyHistory.brcaStatus === 'BRCA2') &&
      !data.familyHistory.familyCancerFirstDegreeUnder50OrMultiple &&
      data.age > 74 &&
      (data.mammographyStatus === 'OVERDUE' || data.mammographyStatus === 'NOT_PERFORMED'),
    factsUsed: (data) => ({ age: data.age, mammographyStatus: data.mammographyStatus }),
    evaluate: (data) => ({
      basketRecommendation: `גיל ${data.age} (>74): המשך ממוגרפיה ייקבע בהחלטה משותפת פרטנית לפי מצב בריאותי כללי ותוחלת חיים (IMA 2022).`
    })
  },
  {
    id: 'SCREEN_GENETICS_FULL_ONCOGENETIC_PANEL',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'סל הבריאות / NCCN',
    knowledgeSource: SUM_06,
    when: (data) =>
      (data.medicalHistory.breastCancerHistory ||
        data.medicalHistory.ovarianCancerHistory !== 'NONE' ||
        data.familyHistory.familyCancerFirstDegreeUnder50OrMultiple) &&
      (data.familyHistory.brcaStatus === 'NOT_TESTED' || data.familyHistory.brcaStatus === 'UNKNOWN'),
    factsUsed: (data) => ({
      brcaStatus: data.familyHistory.brcaStatus,
      breastCancerHistory: data.medicalHistory.breastCancerHistory,
      ovarianCancerHistory: data.medicalHistory.ovarianCancerHistory,
      familyCancerFirstDegreeUnder50OrMultiple: data.familyHistory.familyCancerFirstDegreeUnder50OrMultiple
    }),
    evaluate: () => ({
      basketRecommendation:
        'הפניה לייעוץ גנטי אונקולוגי מלא (בדיקת פאנל גנים רחב בסל הבריאות בשל היסטוריה אישית/משפחתית של סרטן שד/שחלה – ולא בדיקת סקר אוכלוסייה מצומצמת בלבד).',
      patientInstruction:
        'תיאום תור למכון גנטי בקופת החולים/בית החולים להשלמת ייעוץ גנטי ובדיקת פאנל גנים מותאמת אישית.'
    })
  },
  {
    id: 'SCREEN_GENETICS_ASHKENAZI_FOUNDER_BASKET',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'סל הבריאות 2020 / IMA 2022',
    knowledgeSource: SUM_02,
    when: (data) =>
      data.age >= 25 &&
      !(
        data.medicalHistory.breastCancerHistory ||
        data.medicalHistory.ovarianCancerHistory !== 'NONE' ||
        data.familyHistory.familyCancerFirstDegreeUnder50OrMultiple
      ) &&
      (data.ethnicity === 'ASHKENAZI' || data.ethnicity === 'MIXED_ASHKENAZI') &&
      (data.familyHistory.brcaStatus === 'NOT_TESTED' || data.familyHistory.brcaStatus === 'UNKNOWN'),
    factsUsed: (data) => ({
      age: data.age,
      ethnicity: data.ethnicity,
      brcaStatus: data.familyHistory.brcaStatus
    }),
    evaluate: () => ({
      basketRecommendation:
        'זכאות סל הבריאות (מ-2020): בדיקת דם חינם למוטציות המייסד ב-BRCA1/BRCA2 ללא צורך בייעוץ גנטי מקדים לנשים מגיל 25 ממוצא אשכנזי מלא או חלקי.',
      patientInstruction:
        'יידוע על זכאות לבדיקת סקר גנטית חינם ל-BRCA1/2 בקופת החולים (למוצא אשכנזי מלא/חלקי).'
    })
  },
  {
    id: 'SCREEN_CERVIX_VAULT_POST_CA',
    category: 'SCREENING_AND_MONITORING',
    modifiable: false,
    guidelineCitation: 'IMA 2022',
    knowledgeSource: SUM_02,
    when: (data) =>
      !(!data.hadHysterectomy || Boolean(data.cervixConserved)) && data.medicalHistory.cervicalOrColorectalCancer,
    factsUsed: (data) => ({
      hadHysterectomy: data.hadHysterectomy,
      cervicalOrColorectalCancer: data.medicalHistory.cervicalOrColorectalCancer
    }),
    evaluate: () => ({
      basketRecommendation:
        'לאחר כריתת רחם עם רקע של ממאירות צוואר הרחם/מעי: לוודא המשך מעקב משטח כיפת נרתיק (Vault) לפי הנחיית גינקו-אונקולוגיה.'
    })
  },
  {
    id: 'SCREEN_CERVIX_HPV_25_65_OVERDUE',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / סל הבריאות',
    knowledgeSource: SUM_02,
    when: (data) =>
      (!data.hadHysterectomy || Boolean(data.cervixConserved)) &&
      data.age >= 25 &&
      data.age <= 65 &&
      (data.papHpvStatus === 'OVERDUE' || data.papHpvStatus === 'NOT_PERFORMED'),
    factsUsed: (data) => ({ age: data.age, papHpvStatus: data.papHpvStatus }),
    evaluate: () => ({
      warning: 'בדיקת סקר צוואר הרחם (משטח hrHPV בגילאי 25–65) אינה מעודכנת – מומלץ להשלים.',
      basketRecommendation: 'הפניה לבדיקת סקר צוואר הרחם (hrHPV אחת ל-3–5 שנים בסל הבריאות עד גיל 65).',
      patientInstruction: 'תיאום בדיקת משטח צוואר הרחם (HPV/Pap) אצל רופא/ת נשים.'
    })
  },
  {
    id: 'SCREEN_COLORECTAL_COLONOSCOPY_HIGH_RISK',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / NCCN Lynch',
    knowledgeSource: SUM_02,
    when: (data) =>
      (data.medicalHistory.cervicalOrColorectalCancer ||
        data.familyHistory.lynchSyndrome ||
        data.familyHistory.familyEndometrialOrColorectalCancer) &&
      data.fitColorectalStatus !== 'UP_TO_DATE_NORMAL',
    factsUsed: (data) => ({
      lynchSyndrome: data.familyHistory.lynchSyndrome,
      familyEndometrialOrColorectalCancer: data.familyHistory.familyEndometrialOrColorectalCancer,
      fitColorectalStatus: data.fitColorectalStatus
    }),
    evaluate: () => ({
      basketRecommendation:
        'רקע אישי/משפחתי של ממאירות מעי גס/רירית הרחם או תסמונת לינץ׳: מעקב קולונוסקופיה תקופתי מותאם אישית (ולא בדיקת דם סמוי בצואה רגילה!).',
      patientInstruction:
        'תיאום מעקב קולונוסקופיה תקופתי מותאם אישית במכון גסטרואנטרולוגיה (בהתאם לרקע המשפחתי/אישי).'
    })
  },
  {
    id: 'SCREEN_COLORECTAL_FIT_50_74',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / סל הבריאות',
    knowledgeSource: SUM_02,
    when: (data) =>
      !(
        data.medicalHistory.cervicalOrColorectalCancer ||
        data.familyHistory.lynchSyndrome ||
        data.familyHistory.familyEndometrialOrColorectalCancer
      ) &&
      data.age >= 50 &&
      data.age <= 74 &&
      (data.fitColorectalStatus === 'OVERDUE' || data.fitColorectalStatus === 'NOT_PERFORMED'),
    factsUsed: (data) => ({ age: data.age, fitColorectalStatus: data.fitColorectalStatus }),
    evaluate: () => ({
      basketRecommendation: 'הפניה לבדיקת דם סמוי בצואה (FIT) שנתית בסל הבריאות (גילאי 50–74 בסיכון ממוצע).',
      patientInstruction: 'ביצוע בדיקת דם סמוי בצואה (FIT) שנתית במעבדת הקופה.'
    })
  },
  {
    id: 'SCREEN_BONE_DXA_INDICATED',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'IMA 2022 / Red Whale Osteoporosis 10',
    knowledgeSource: SUM_06,
    when: (_data, boneRisk) => boneRisk.dxaIndicated,
    factsUsed: (data, boneRisk) => ({
      dxaStatus: data.dxaStatus,
      triggersCount: boneRisk.triggers.length
    }),
    evaluate: (data, boneRisk) => ({
      basketRecommendation: `התוויה לבדיקת צפיפות עצם (DXA) וחישוב FRAX ישראל בשל: ${boneRisk.triggers.join(', ')}.`,
      patientInstruction: data.medications.takingAromataseInhibitors
        ? 'ביצוע בדיקת צפיפות עצם (DXA) בסיסית ובדיקת רמת ויטמין D וסידן בשל הטיפול במעכב ארומטאז.'
        : 'ביצוע בדיקת צפיפות עצם (DXA) ובדיקת רמת ויטמין D בדם.'
    })
  },
  {
    id: 'SCREEN_BONE_DOCUMENTED_OSTEO',
    category: 'SCREENING_AND_MONITORING',
    modifiable: false,
    guidelineCitation: 'Red Whale Osteoporosis 10',
    knowledgeSource: SUM_06,
    when: (data, boneRisk) =>
      !boneRisk.dxaIndicated && (data.dxaStatus === 'OSTEOPOROSIS' || data.dxaStatus === 'OSTEOPENIA'),
    factsUsed: (data) => ({ dxaStatus: data.dxaStatus }),
    evaluate: (data) => ({
      basketRecommendation: `מתועדת ${
        data.dxaStatus === 'OSTEOPOROSIS' ? 'אוסטיאופורוזיס' : 'אוסטיאופניה'
      } בבדיקת DXA: לוודא ויטמין D (800–1000 יחב"ל/יום), סידן (1000–1200 מ"ג/יום), אימוני התנגדות והערכת צורך בטיפול תרופתי ייעודי לעצם ומעקב DXA תקופתי.`
    })
  },
  {
    id: 'SCREEN_CBC_FERRITIN_HEAVY_BLEEDING',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'NICE NG23 / BMS Heavy Bleeding',
    knowledgeSource: SUM_02,
    when: (data) => data.bleedingIntensity === 'HEAVY' && (data.cbcStatus === 'NOT_TESTED' || !data.ferritinValue),
    factsUsed: (data) => ({
      bleedingIntensity: data.bleedingIntensity,
      cbcStatus: data.cbcStatus,
      ferritinValue: data.ferritinValue
    }),
    evaluate: () => ({
      warning:
        'דימום ווסתי כבד בפרי-מנופאוזה: מומלץ לבדוק ספירת דם ופריטין לשלילת חסר ברזל התורם לעייפות, דפיקות לב וערפול מוחי.',
      patientInstruction: 'בדיקת דם לספירת דם (CBC), פריטין, ברזל ו-TSH.'
    })
  },
  {
    id: 'SCREEN_ANEMIA_OR_LOW_FERRITIN',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'BMS Perimenopause & HMB',
    knowledgeSource: SUM_02,
    when: (data) =>
      !(data.bleedingIntensity === 'HEAVY' && (data.cbcStatus === 'NOT_TESTED' || !data.ferritinValue)) &&
      (data.cbcStatus === 'ANEMIA' || (data.ferritinValue !== undefined && data.ferritinValue < 30)),
    factsUsed: (data) => ({
      cbcStatus: data.cbcStatus,
      ferritinValue: data.ferritinValue
    }),
    evaluate: () => ({
      warning:
        'מתועדת אנמיה או פריטין נמוך (<30 ng/mL): יש לטפל בתוסף ברזל ולהתייחס לדימום הווסתי (למשל יתרון בולט להתקן מירנה!).'
    })
  },
  {
    id: 'SCREEN_METABOLIC_LIPIDS_PREVENT',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'AHA PREVENT 2024–2026 / IMA 2022',
    knowledgeSource: SUM_05,
    when: (data) => data.glucoseLipidsStatus === 'NOT_TESTED',
    factsUsed: (data) => ({ glucoseLipidsStatus: data.glucoseLipidsStatus }),
    evaluate: () => ({
      basketRecommendation: 'מומלץ להשלים פרופיל שומנים בצום, גלוקוז/HbA1c וקריאטינין/eGFR לצורך הערכת סיכון PREVENT.',
      patientInstruction: 'השלמת בדיקות דם שגרתיות: סוכר, HbA1c, פרופיל שומנים ותפקודי כליה וכבד.'
    })
  },
  {
    id: 'WARN_ABNORMAL_LFT',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'משרד הבריאות / EMA Veoza 2025',
    knowledgeSource: SUM_08,
    when: (data) => data.lftStatus === 'ABNORMAL',
    factsUsed: (data) => ({ lftStatus: data.lftStatus }),
    evaluate: () => ({
      warning:
        'תפקודי כבד חריגים: יש לברר AST/ALT/בילירובין; אם נשקלת ויוזה (Fezolinetant) חובה לוודא ALT/AST < 2x ULN ובילירובין תקין טרם התחלה!'
    })
  },
  {
    id: 'WARN_UNCONTROLLED_BP',
    category: 'SCREENING_AND_MONITORING',
    modifiable: true,
    guidelineCitation: 'AHA 2025 / BMS CV Risk',
    knowledgeSource: SUM_05,
    when: (data) =>
      data.medicalHistory.hypertensionStatus === 'UNCONTROLLED' ||
      (data.bpSystolic >= 140 && data.bpSystolic < 180),
    factsUsed: (data) => ({
      hypertensionStatus: data.medicalHistory.hypertensionStatus,
      bpSystolic: data.bpSystolic,
      bpDiastolic: data.bpDiastolic
    }),
    evaluate: (data) => ({
      warning: `יתר לחץ דם בלתי מאוזן (${data.bpSystolic}/${data.bpDiastolic}): יש לאזן ל"ד במקביל ולהעדיף מתן אסטרדיול עורי בלבד (להימנע מאסטרוגן פומי).`
    })
  }
];
