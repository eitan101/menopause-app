import { DecisionTrace, PrimaryOptionId } from './traceTypes';

export type DoctorQaTabMode =
  | 'WHY_OPTION'
  | 'WHY_EXCLUDED'
  | 'COMPARE_OPTIONS'
  | 'WHY_REGIMEN_DOSE'
  | 'WHAT_IF';

export interface ParsedDoctorQuestion {
  mode: DoctorQaTabMode;
  targetOptionId?: PrimaryOptionId;
  secondOptionId?: PrimaryOptionId;
  targetDrugId?: string;
  matchedIntentLabelHebrew: string;
}

interface EntityAlias {
  keywords: string[];
  optionId?: PrimaryOptionId;
  drugId?: string;
  labelHebrew: string;
}

const CLINICAL_ENTITY_ALIASES: EntityAlias[] = [
  {
    keywords: ['טסטוסטרון', 'אנדרוג׳ל', "אנדרוג'ל", 'טסטומקס', 'testosterone', 'androgel', 'testomax'],
    drugId: 'testosterone_hsdd',
    labelHebrew: 'טסטוסטרון עורי נשי (ל-HSDD במעקב)'
  },
  {
    keywords: ['אנג׳ליק', "אנג'ליק", 'אנגליק', 'angeliq', 'דרוספירנון', 'drospirenone'],
    optionId: 'opt_oral_angeliq',
    drugId: 'angeliq',
    labelHebrew: 'אנג׳ליק (Angeliq)'
  },
  {
    keywords: ['אוטרוגסטן', 'utrogestan', 'פרוגסטרון מיקרוני', 'סויה', 'בוטנים', 'peanut', 'soy'],
    optionId: 'opt_transdermal_gel_body_identical',
    drugId: 'utrogestan',
    labelHebrew: 'אוטרוגסטן (Utrogestan)'
  },
  {
    keywords: ['דופסטון', 'duphaston', 'דידרוגסטרון', 'dydrogesterone'],
    optionId: 'opt_transdermal_e2_plus_duphaston',
    drugId: 'duphaston',
    labelHebrew: 'דופסטון (Duphaston 10mg)'
  },
  {
    keywords: ['מירנה', 'mirena', 'התקן', 'ius', 'תוך רחמי', 'תוך-רחמי'],
    optionId: 'opt_mirena_plus_transdermal_e2',
    drugId: 'mirena',
    labelHebrew: 'התקן מירנה 52 מ"ג'
  },
  {
    keywords: ['אוורל קונטי', 'evorel conti', 'קונטי'],
    optionId: 'opt_evorel_conti_patch',
    drugId: 'evorel_conti',
    labelHebrew: 'אוורל קונטי (Evorel Conti)'
  },
  {
    keywords: ['אוורל', 'evorel', 'מדבקה', 'מדבקות', 'patch'],
    optionId: 'opt_transdermal_gel_body_identical',
    drugId: 'evorel_patch',
    labelHebrew: 'מדבקות אוורל (Evorel)'
  },
  {
    keywords: ['אסטרופם', 'estrofem'],
    optionId: 'opt_oral_mht_regimen',
    drugId: 'estrofem',
    labelHebrew: 'אסטרופם (Estrofem)'
  },
  {
    keywords: ['פרוגינובה', 'progynova'],
    optionId: 'opt_oral_mht_regimen',
    drugId: 'progynova',
    labelHebrew: 'פרוגינובה (Progynova)'
  },
  {
    keywords: ['פמוסטון', 'femoston', 'פרוגילוטון', 'progyluton'],
    optionId: 'opt_oral_mht_regimen',
    drugId: 'femoston_family',
    labelHebrew: 'משפחת פמוסטון / פרוגילוטון'
  },
  {
    keywords: ['אקטיבל', 'אוויאנה', 'אויאנה', 'activelle', 'eviana', 'neta'],
    optionId: 'opt_oral_activelle_eviana',
    drugId: 'activelle_eviana_novofem',
    labelHebrew: 'אקטיבל / אוויאנה (Activelle / Eviana)'
  },
  {
    keywords: ['נובופם', 'novofem'],
    optionId: 'opt_oral_novofem_cyclic',
    drugId: 'novofem',
    labelHebrew: 'נובופם (Novofem)'
  },
  {
    keywords: ['דואביב', 'duavive', 'duaviv', 'tsec', 'בזדוקסיפן'],
    optionId: 'opt_duavive_progestogen_free',
    drugId: 'duavive',
    labelHebrew: 'דואביב (Duavive)'
  },
  {
    keywords: ['ליביאל', 'טיבולון', 'livial', 'tibolone'],
    optionId: 'opt_oral_livial_tibolone',
    drugId: 'livial',
    labelHebrew: 'ליביאל (Livial / Tibolone)'
  },
  {
    keywords: ['ויוזה', 'פזולינטנט', 'veoza', 'fezolinetant', 'nk3'],
    optionId: 'opt_nonhormonal_nk3_veoza',
    drugId: 'veoza',
    labelHebrew: 'ויוזה (Veoza 45mg)'
  },
  {
    keywords: ['ונלפקסין', 'אפקסור', 'אציטלופרם', 'ציפרלקס', 'venlafaxine', 'escitalopram', 'cipralex', 'ssri', 'snri'],
    optionId: 'opt_nonhormonal_snri_ssri',
    drugId: 'venlafaxine_escitalopram',
    labelHebrew: 'ונלפקסין / אציטלופרם (SNRI/SSRI)'
  },
  {
    keywords: ['גאבאפנטין', 'אוקסיבוטינין', 'נוביטרופן', 'gabapentin', 'oxybutynin', 'cbt'],
    optionId: 'opt_nonhormonal_gabapentin_oxy_cbt',
    drugId: 'gabapentin_oxybutynin',
    labelHebrew: 'גאבאפנטין / אוקסיבוטינין + CBT'
  },
  {
    keywords: ['וגיפם', 'אובסטין', 'vagifem', 'ovestin', 'אסטרוגן נרתיקי'],
    drugId: 'vagifem_ovestin',
    labelHebrew: 'אסטרוגן נרתיקי מקומי (וגיפם / אובסטין)'
  },
  {
    keywords: ['אינטררוזה', 'פראסטרון', 'intrarosa', 'prasterone', 'dhea'],
    drugId: 'intrarosa',
    labelHebrew: 'אינטררוזה (Intrarosa 6.5mg)'
  },
  {
    keywords: ['אסטרוג׳ל', "אסטרוג'ל", 'אסטרוגל', 'estrogel', 'oestrogel', 'ג׳ל', "ג'ל", 'gel'],
    optionId: 'opt_transdermal_gel_body_identical',
    drugId: 'estrogel',
    labelHebrew: 'ג׳ל אסטרוג׳ל (Estrogel)'
  },
  {
    keywords: ['פומי', 'כדור', 'כדורים', 'טבליה', 'טבליות', 'oral'],
    optionId: 'opt_oral_mht_regimen',
    drugId: 'estrofem',
    labelHebrew: 'מסלול הורמונלי פומי'
  }
];

function keywordMatchesQuery(q: string, kw: string): boolean {
  if (/^[a-z0-9 ]+$/.test(kw)) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(q);
  }
  return q.includes(kw);
}

export function parseDoctorQuestion(
  rawQuery: string,
  trace: DecisionTrace
): ParsedDoctorQuestion {
  const q = rawQuery.trim().toLowerCase();

  const eligibleOrdered = Object.values(trace.options)
    .filter((o) => o.status === 'ELIGIBLE')
    .sort((a, b) => b.finalScore - a.finalScore);
  const top1 = eligibleOrdered[0]?.optionId || 'opt_transdermal_gel_body_identical';
  const top2 = eligibleOrdered[1]?.optionId || 'opt_nonhormonal_nk3_veoza';

  if (!q) {
    return {
      mode: 'WHY_OPTION',
      targetOptionId: top1,
      matchedIntentLabelHebrew: 'פירוט ניקוד וכללים לאפשרות המדורגת #1'
    };
  }

  if (
    q.includes('מה אם') ||
    q.includes('מה ישתנה') ||
    q.includes('אילו') ||
    q.includes('what if') ||
    q.includes('unblock') ||
    q.includes('רגישות')
  ) {
    return {
      mode: 'WHAT_IF',
      matchedIntentLabelHebrew: 'ניתוח רגישות וסימולציית "מה-אם" דטרמיניסטית'
    };
  }

  const matchedEntities: EntityAlias[] = [];
  for (const alias of CLINICAL_ENTITY_ALIASES) {
    if (alias.keywords.some((kw) => keywordMatchesQuery(q, kw))) {
      if (!matchedEntities.some((m) => m.labelHebrew === alias.labelHebrew)) {
        matchedEntities.push(alias);
      }
    }
  }

  const hasCompareIntent =
    q.includes('לעומת') ||
    q.includes(' מול ') ||
    q.includes('השוו') ||
    q.includes('עדיף על') ||
    q.includes('מעל') ||
    q.includes(' vs ') ||
    q.includes('compare') ||
    q.includes('beat');

  if (hasCompareIntent) {
    const optA = matchedEntities[0]?.optionId || top1;
    const optB =
      matchedEntities[1]?.optionId && matchedEntities[1]?.optionId !== optA
        ? matchedEntities[1].optionId
        : optA === top1
        ? top2
        : top1;
    return {
      mode: 'COMPARE_OPTIONS',
      targetOptionId: optA,
      secondOptionId: optB,
      matchedIntentLabelHebrew: 'השוואת ניקוד וכללים בין שתי אפשרויות'
    };
  }

  const hasDoseOrRegimenIntent =
    q.includes('מינון') ||
    q.includes('200') ||
    q.includes('300') ||
    q.includes('100') ||
    q.includes('משטר') ||
    q.includes('רציף') ||
    q.includes('ציקלי') ||
    q.includes('סדרתי') ||
    q.includes('מדרגת') ||
    q.includes('ציר מתן') ||
    q.includes('dose') ||
    q.includes('regimen') ||
    q.includes('tier');

  if (hasDoseOrRegimenIntent && matchedEntities.length === 0) {
    return {
      mode: 'WHY_REGIMEN_DOSE',
      matchedIntentLabelHebrew: 'טבלאות ההחלטה למשטר רחמי, מדרגת מינון וציר מתן'
    };
  }

  const hasExclusionIntent =
    q.includes('למה לא') ||
    q.includes('מדוע לא') ||
    q.includes('נפסל') ||
    q.includes('סוננ') ||
    q.includes('סונן') ||
    q.includes('חסום') ||
    q.includes('אסור') ||
    q.includes('לא הוצע') ||
    q.includes('why not') ||
    q.includes('excluded') ||
    q.includes('veto');

  if (matchedEntities.length > 0) {
    const first = matchedEntities[0];
    const drugTrace = first.drugId ? trace.arsenalDrugs[first.drugId] : undefined;
    const optTrace = first.optionId ? trace.options[first.optionId] : undefined;

    if (
      hasExclusionIntent ||
      (drugTrace && drugTrace.status === 'VETOED') ||
      (!first.optionId && drugTrace)
    ) {
      return {
        mode: 'WHY_EXCLUDED',
        targetDrugId: first.drugId || first.optionId,
        targetOptionId: first.optionId,
        matchedIntentLabelHebrew: `בדיקת כשרות וסינון עבור: ${first.labelHebrew}`
      };
    }

    if (optTrace) {
      if (optTrace.status === 'VETOED') {
        return {
          mode: 'WHY_EXCLUDED',
          targetDrugId: first.drugId || optTrace.optionId,
          targetOptionId: optTrace.optionId,
          matchedIntentLabelHebrew: `מדוע נפסלה האפשרות: ${optTrace.titleHebrew}`
        };
      }
      return {
        mode: 'WHY_OPTION',
        targetOptionId: optTrace.optionId,
        matchedIntentLabelHebrew: `פירוט ניקוד וכללים עבור: ${optTrace.titleHebrew}`
      };
    }
  }

  if (q.includes('glp') || q.includes('אוזמפיק') || q.includes('וויגובי') || q.includes('מונג׳רו')) {
    return {
      mode: 'COMPARE_OPTIONS',
      targetOptionId: 'opt_mirena_plus_transdermal_e2',
      secondOptionId: 'opt_transdermal_gel_body_identical',
      matchedIntentLabelHebrew: 'השפעת GLP-1 על הבחירה בין התקן מירנה לפרוגסטרון פומי'
    };
  }

  if (q.includes('bmi') || q.includes('קריש') || q.includes('vte') || q.includes('מיגרנה')) {
    return {
      mode: 'WHY_EXCLUDED',
      targetDrugId: 'estrofem',
      targetOptionId: 'opt_oral_mht_regimen',
      matchedIntentLabelHebrew: 'השפעת גורמי סיכון פקקתיים/מטבוליים על פסילת מתן פומי'
    };
  }

  if (hasExclusionIntent) {
    return {
      mode: 'WHY_EXCLUDED',
      matchedIntentLabelHebrew: 'ריכוז כל התרופות והמסלולים שסוננו עבור המטופלת'
    };
  }

  if (hasDoseOrRegimenIntent) {
    return {
      mode: 'WHY_REGIMEN_DOSE',
      matchedIntentLabelHebrew: 'טבלאות ההחלטה למשטר רחמי, מדרגת מינון וציר מתן'
    };
  }

  return {
    mode: 'WHY_OPTION',
    targetOptionId: top1,
    matchedIntentLabelHebrew: 'פירוט ניקוד וכללים לאפשרות המדורגת #1'
  };
}
