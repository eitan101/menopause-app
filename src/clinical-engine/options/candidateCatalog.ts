import {
  FiredScoreRecord,
  FiredVetoRecord,
  OptionTrace,
  PrimaryOptionId
} from '../explain/traceTypes';
import { OPTION_BASE_SCORES, OPTION_SCORE_RULES } from '../rules/optionScoringRules';
import { OPTION_VETO_RULES } from '../rules/routeAndDrugVetoRules';
import { ResolvedTablesContext } from '../rules/ruleTypes';
import {
  LocalGsmOption,
  TreatmentOptionCard,
  TreatmentSubOption
} from '../types';

export const ALL_PRIMARY_OPTION_IDS: PrimaryOptionId[] = [
  'opt_transdermal_gel_body_identical',
  'opt_mirena_plus_transdermal_e2',
  'opt_transdermal_e2_plus_duphaston',
  'opt_evorel_conti_patch',
  'opt_oral_mht_regimen',
  'opt_oral_activelle_eviana',
  'opt_oral_novofem_cyclic',
  'opt_oral_angeliq',
  'opt_duavive_progestogen_free',
  'opt_oral_livial_tibolone',
  'opt_nonhormonal_nk3_veoza',
  'opt_nonhormonal_snri_ssri',
  'opt_nonhormonal_gabapentin_oxy_cbt'
];

function clampScore(n: number): number {
  return Math.max(10, Math.min(99, Math.round(n)));
}

function getTransdermalVehicleHeadline(ctx: ResolvedTablesContext): {
  shortNameHebrew: string;
  routeBadgeHebrew: string;
} {
  if (!ctx.gelFailed && !ctx.patchDisqualified) {
    return {
      shortNameHebrew: 'אסטרדיול עורי (Estrogel / Evorel)',
      routeBadgeHebrew: 'עורי (ג׳ל יומי / מדבקה דו-שבועית)'
    };
  }
  if (!ctx.gelFailed) {
    return {
      shortNameHebrew: 'ג׳ל אסטרדיול עורי (Estrogel)',
      routeBadgeHebrew: 'עורי (ג׳ל יומי)'
    };
  }
  return {
    shortNameHebrew: 'מדבקות אסטרדיול עוריות (Evorel)',
    routeBadgeHebrew: 'עורי (מדבקה דו-שבועית)'
  };
}

function buildTransdermalVehicleSubOptions(
  ctx: ResolvedTablesContext,
  secondaryProgestogenOrMonitor: string | undefined,
  extraStepHebrew?: string
): TreatmentSubOption[] {
  const subs: TreatmentSubOption[] = [];

  if (!ctx.gelFailed) {
    const gelPrimary = `Estrogel 0.06% (אסטרוג׳ל): ${ctx.estrogelDoseText}`;
    const gelHowTo = [
      `מרחי ${ctx.estrogelDoseText} של ג׳ל אסטרוג׳ל על עור נקי ויבש בזרוע החיצונית או בירך הפנימית (לעולם לא על השדיים!), והמתיני 5 דקות לייבוש לפני לבוש.`
    ];
    if (extraStepHebrew) gelHowTo.push(extraStepHebrew);

    subs.push({
      id: 'estrogel',
      labelHebrew: 'ג׳ל אסטרוג׳ל יומי (Estrogel 0.06%)',
      routeLabelHebrew: 'עורי (ג׳ל יומי)',
      primaryAgent: gelPrimary,
      secondaryProgestogenOrMonitor,
      scheduleHebrew: secondaryProgestogenOrMonitor
        ? `מריחת ג׳ל יומית קבועה + ${secondaryProgestogenOrMonitor}`
        : 'מריחת ג׳ל יומית קבועה ללא צורך בפרוגסטוגן',
      patientHowToTakeHebrew: gelHowTo
    });
  }

  if (!ctx.patchDisqualified) {
    const patchPrimary = `מדבקות אוורל: ${ctx.evorelDoseText}`;
    const patchHowTo = [
      `הדביקי מתחת לקו המותניים (ישבן או ירך עליונה – לעולם לא על או ליד השדיים!) על עור נקי, יבש וללא קרם גוף (${ctx.evorelDoseText}), והחליפי פעמיים בשבוע בימים קבועים (למשל ראשון ורביעי).`
    ];
    if (extraStepHebrew) patchHowTo.push(extraStepHebrew);

    subs.push({
      id: 'evorel',
      labelHebrew: 'מדבקת אוורל דו-שבועית (Evorel 50/100)',
      routeLabelHebrew: 'עורי (מדבקה דו-שבועית)',
      primaryAgent: patchPrimary,
      secondaryProgestogenOrMonitor,
      scheduleHebrew: secondaryProgestogenOrMonitor
        ? `החלפת מדבקה פעמיים בשבוע בימים קבועים + ${secondaryProgestogenOrMonitor}`
        : 'החלפת מדבקה פעמיים בשבוע בימים קבועים ללא צורך בפרוגסטוגן',
      patientHowToTakeHebrew: patchHowTo
    });
  }

  return subs;
}

function getFallbackOptionTitle(optionId: PrimaryOptionId): {
  titleHebrew: string;
  category: 'HORMONAL_SYSTEMIC' | 'NON_HORMONAL_SYSTEMIC';
} {
  switch (optionId) {
    case 'opt_transdermal_gel_body_identical':
      return {
        titleHebrew: 'אסטרדיול עורי (Estrogel / Evorel) + אוטרוגסטן מיקרוני (Utrogestan)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_mirena_plus_transdermal_e2':
      return {
        titleHebrew: 'התקן מירנה 52 מ"ג + אסטרדיול עורי (Estrogel / Evorel)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_transdermal_e2_plus_duphaston':
      return {
        titleHebrew: 'אסטרדיול עורי (Estrogel / Evorel) + דופסטון פומי (Duphaston 10mg)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_evorel_conti_patch':
      return {
        titleHebrew: 'מדבקה משולבת רציפה אוורל קונטי (Evorel Conti)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_oral_mht_regimen':
      return {
        titleHebrew: 'טבליות פמוסטון / אסטרופם (Femoston / Estrofem / Progynova)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_oral_activelle_eviana':
      return {
        titleHebrew: 'טבליה פומית משולבת רציפה: אקטיבל / אוויאנה (Activelle / Eviana)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_oral_novofem_cyclic':
      return {
        titleHebrew: 'טבליה פומית משולבת ציקלית: נובופם / פרוגילוטון (Novofem · Progyluton)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_oral_angeliq':
      return {
        titleHebrew: 'טבליה פומית משולבת רציפה: אנג׳ליק (Angeliq 1mg/2mg)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_duavive_progestogen_free':
      return {
        titleHebrew: 'דואביב (Duavive – קומפלקס TSEC ללא פרוגסטוגן)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_oral_livial_tibolone':
      return {
        titleHebrew: 'ליביאל – טיבולון 2.5 מ"ג (Livial / Tibolone)',
        category: 'HORMONAL_SYSTEMIC'
      };
    case 'opt_nonhormonal_nk3_veoza':
      return {
        titleHebrew: 'חוסם קולטן NK3 לא-הורמונלי: ויוזה (Veoza 45mg)',
        category: 'NON_HORMONAL_SYSTEMIC'
      };
    case 'opt_nonhormonal_snri_ssri':
      return {
        titleHebrew: 'ונלפקסין XR או אציטלופרם (SNRI / SSRI לא-הורמונלי)',
        category: 'NON_HORMONAL_SYSTEMIC'
      };
    case 'opt_nonhormonal_gabapentin_oxy_cbt':
      return {
        titleHebrew: 'גאבאפנטין לילי + פרוטוקול CBT-MENOS',
        category: 'NON_HORMONAL_SYSTEMIC'
      };
  }
}

function buildEligibleOptionCard(
  optionId: PrimaryOptionId,
  ctx: ResolvedTablesContext,
  finalScore: number,
  ruleMatchReasons: string[],
  ruleCons: string[]
): TreatmentOptionCard {
  const { data } = ctx;
  const tdHeadline = getTransdermalVehicleHeadline(ctx);

  switch (optionId) {
    case 'opt_transdermal_gel_body_identical': {
      const pros: string[] = [
        'פרופיל הבטיחות הגבוה ביותר: עוקף מעבר ראשון בכבד ולכן ללא עלייה בסיכון ל-VTE או שבץ.',
        !ctx.gelFailed && !ctx.patchDisqualified
          ? 'בחירה חופשית בין מריחת ג׳ל יומית גמישה לטיטרציה (Estrogel) לבין מדבקה דו-שבועית ברמה יציבה (Evorel).'
          : !ctx.gelFailed
          ? 'גמישות קלה ומדויקת בטיטרציית מינון יומית וללא גירוי עורי מדבק מדבקות.'
          : 'החלפה פעמיים בשבוע בלבד ושחרור אסטרדיול אחיד ויציב לאורך היממה.'
      ];
      const cons: string[] = [];
      let progestogenText: string | undefined;
      let progPatientStep: string | undefined;

      if (ctx.needsEndometrialProtection) {
        if (ctx.blocksUtrogestan) {
          progestogenText =
            ctx.regimenType === 'CONTINUOUS_COMBINED'
              ? 'Duphaston (דידרוגסטרון) 10 מ"ג טבליה ביום ברצף'
              : 'Duphaston (דידרוגסטרון) 10 מ"ג טבליה ביום למשך 14 ימים בכל חודש';
          cons.push('שני תכשירים נפרדים – חובה להקפיד על נטילת הדופסטון להגנת רירית הרחם.');
          progPatientStep = `הגנה על רירית הרחם: טלי ${progestogenText} בקביעות (אין להפסיק את הכדור כל עוד ניתן האסטרוגן העורי!).`;
        } else if (data.medications.takingGlp1) {
          progestogenText =
            ctx.regimenType === 'CONTINUOUS_COMBINED'
              ? ctx.utrogestanContinuousDose
              : ctx.utrogestanSequentialDose;
          cons.push(...ruleCons);
          progPatientStep = `הגנת רירית הרחם: טלי ${progestogenText} לפני השינה על קיבה ריקה (בכל עליית מינון ב-GLP-1 יש לעדכן רופא/ה לצורך תגבור הגנה ל-4 שבועות).`;
        } else {
          progestogenText =
            ctx.regimenType === 'CONTINUOUS_COMBINED'
              ? ctx.utrogestanContinuousDose
              : ctx.utrogestanSequentialDose;
          pros.push('אוטרוגסטן בנטילת ערב משפר הירדמות ושינה רציפה ובעל הפרופיל הבטוח ביותר לשד.');
          cons.push('שני תכשירים נפרדים – חובה להקפיד על נטילת אוטרוגסטן להגנת רירית הרחם.');
          progPatientStep = `הגנה על רירית הרחם ושינה: טלי ${progestogenText} על קיבה ריקה סמוך לשינה.`;
        }
      } else {
        pros.push('לאחר כריתת רחם: אסטרוגן בלבד ללא צורך בפרוגסטוגן וללא עלייה בסיכון לסרטן שד.');
        cons.push('בהתאם לתכשיר העורי שנבחר: להמתין 5 דקות לייבוש בג׳ל או להחליף צד הדבקה במדבקה.');
      }

      const subOptions = buildTransdermalVehicleSubOptions(ctx, progestogenText, progPatientStep);
      const defaultSub = subOptions[0];

      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: finalScore >= 85 ? 'RECOMMENDED_TOP' : 'GOOD_ALTERNATIVE',
        titleHebrew: ctx.needsEndometrialProtection
          ? ctx.blocksUtrogestan
            ? `${tdHeadline.shortNameHebrew} + דופסטון פומי (Duphaston)`
            : `${tdHeadline.shortNameHebrew} + אוטרוגסטן מיקרוני (Utrogestan)`
          : `${tdHeadline.shortNameHebrew} בלבד`,
        subtitleHebrew: 'קו ראשון זהה-ביולוגית בבטיחות ווסקולרית ומטבולית מרבית (בחירה בין ג׳ל למדבקה)',
        routeLabelHebrew: tdHeadline.routeBadgeHebrew,
        regimenLabelHebrew: ctx.needsEndometrialProtection
          ? ctx.regimenType === 'CONTINUOUS_COMBINED'
            ? 'משולב רציף'
            : 'משולב ציקלי'
          : 'אסטרוגן בלבד',
        israeliProductsSummary: {
          primaryAgent: defaultSub.primaryAgent,
          secondaryProgestogenOrMonitor: defaultSub.secondaryProgestogenOrMonitor,
          scheduleHebrew: defaultSub.scheduleHebrew
        },
        subOptions,
        prosHebrew: pros,
        consHebrew: cons,
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: defaultSub.patientHowToTakeHebrew,
        monitoringNotesHebrew:
          'מעקב קליני בעוד 3 חודשים; בתת-תגובה תחת מתן עורי יש לבדוק טכניקת מריחה/הדבקה ורמת Estradiol בדם.'
      };
    }

    case 'opt_mirena_plus_transdermal_e2': {
      const pros: string[] = [
        'הגנה מקומית ישירה ואמינה ביותר על רירית הרחם ל-5 שנים ללא תלות בספיגה במעי, ב-GLP-1 או באנזימי כבד!',
        'משמש בו-זמנית כאמצעי מניעה יעיל ומפחית ב-90% דימומים ווסתיים כבדים (HMB) ואנמיה.',
        'מכסה כל מדרגת מינון של אסטרדיול עורי (כולל מינונים גבוהים ב-POI/מנופאוזה מוקדמת).'
      ];
      const cons: string[] = [
        'דורש פעולת התקנה/החלפה אצל גינקולוג/ית; יתכנו הכתמות בחודשים הראשונים להתקנה.',
        'תוקף להגנת הרירית ב-MHT הוא 5 שנים בלבד ממועד ההתקנה.'
      ];

      const mirenaStep =
        data.contraception.currentMethod === 'MIRENA_52MG' &&
        ctx.contraceptionEval.mirenaValidForMhtEndometrium
          ? 'התקן המירנה הקיים שלך בתוקף ומספק הגנה מלאה לרירית הרחם (יש להחליפו בתום 5 שנים ממועד ההתקנה).'
          : data.contraception.currentMethod === 'MIRENA_52MG' &&
            !ctx.contraceptionEval.mirenaValidForMhtEndometrium
          ? 'יש לתאם החלפת התקן המירנה הקיים (שחלפו מעל 5 שנים מהתקנתו) אצל רופא/ת נשים טרם/במקביל לאסטרדיול.'
          : 'יש לתאם התקנת התקן תוך-רחמי מירנה 52 מ"ג אצל רופא/ת נשים (בתוקף ל-5 שנים עבור הטיפול ההורמונלי).';

      const mirenaLabel = 'Mirena 52mg IUS (בתוקף ל-5 שנים עבור MHT)';
      const rawSubs = buildTransdermalVehicleSubOptions(ctx, mirenaLabel);
      const subOptions: TreatmentSubOption[] = rawSubs.map((s) => ({
        ...s,
        routeLabelHebrew:
          s.id === 'estrogel' ? 'תוך-רחמי + ג׳ל יומי' : 'תוך-רחמי + מדבקה דו-שבועית',
        scheduleHebrew:
          s.id === 'estrogel'
            ? 'מירנה ברחם (החלפה כל 5 שנים) + מריחת ג׳ל אסטרוג׳ל יומית רציפה'
            : 'מירנה ברחם (החלפה כל 5 שנים) + מדבקת אוורל דו-שבועית רציפה',
        patientHowToTakeHebrew: [mirenaStep, ...s.patientHowToTakeHebrew]
      }));
      const defaultSub = subOptions[0];

      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: finalScore >= 88 ? 'RECOMMENDED_TOP' : 'GOOD_ALTERNATIVE',
        titleHebrew:
          data.contraception.currentMethod === 'MIRENA_52MG' &&
          !ctx.contraceptionEval.mirenaValidForMhtEndometrium
            ? `החלפת מירנה פגת-תוקף למירנה 52 מ"ג חדשה + ${tdHeadline.shortNameHebrew}`
            : `התקן מירנה 52 מ"ג + ${tdHeadline.shortNameHebrew}`,
        subtitleHebrew: 'הגנת רירית מקומית מלאה ל-5 שנים + מניעת הריון + אסטרדיול עורי בטוח',
        routeLabelHebrew: 'תוך-רחמי + עורי',
        regimenLabelHebrew: 'משולב רציף (ללא דמם גמילה)',
        israeliProductsSummary: {
          primaryAgent: defaultSub.primaryAgent,
          secondaryProgestogenOrMonitor: defaultSub.secondaryProgestogenOrMonitor,
          scheduleHebrew: defaultSub.scheduleHebrew
        },
        subOptions,
        prosHebrew: pros,
        consHebrew: cons,
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: defaultSub.patientHowToTakeHebrew,
        monitoringNotesHebrew: 'לתעד בתיק תאריך התקנת המירנה ומועד החלפה בעוד 5 שנים.'
      };
    }

    case 'opt_transdermal_e2_plus_duphaston': {
      const duphastonSchedule =
        ctx.regimenType === 'CONTINUOUS_COMBINED'
          ? ctx.isHighEstrogenTier
            ? 'Duphaston (דידרוגסטרון) 10–20 מ"ג טבליה ביום ברצף (מותאם למינון E2 גבוה)'
            : 'Duphaston (דידרוגסטרון) 10 מ"ג טבליה אחת ביום ברצף'
          : ctx.isHighEstrogenTier
          ? 'Duphaston (דידרוגסטרון) 20 מ"ג ליום למשך 14 ימים בכל חודש (מותאם למינון E2 גבוה)'
          : 'Duphaston (דידרוגסטרון) 10 מ"ג טבליה ביום למשך 14 ימים בכל חודש';

      const duphastonStep = `להגנת רירית הרחם: טלי ${duphastonSchedule} בקביעות.`;
      const subOptions = buildTransdermalVehicleSubOptions(ctx, duphastonSchedule, duphastonStep);
      const defaultSub = subOptions[0];

      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: 'GOOD_ALTERNATIVE',
        titleHebrew: `${tdHeadline.shortNameHebrew} + דופסטון פומי (Duphaston 10mg)`,
        subtitleHebrew:
          'חלופה עורית בטוחה המשלבת דידרוגסטרון שאינו גורם לישנוניות וללא רכיב סויה/בוטנים',
        routeLabelHebrew: tdHeadline.routeBadgeHebrew,
        regimenLabelHebrew:
          ctx.regimenType === 'CONTINUOUS_COMBINED' ? 'משולב רציף' : 'משולב ציקלי',
        israeliProductsSummary: {
          primaryAgent: defaultSub.primaryAgent,
          secondaryProgestogenOrMonitor: defaultSub.secondaryProgestogenOrMonitor,
          scheduleHebrew: defaultSub.scheduleHebrew
        },
        subOptions,
        prosHebrew: [
          'דופסטון (דידרוגסטרון) אינו מרדים ומתאים לנשים החוות סחרחורת/עייפות בוקר תחת אוטרוגסטן.',
          'פרופיל בטיחות מצוין לשד, לליפידים ולקרישה (קרוב לפרוגסטרון מיקרוני) בשילוב אסטרדיול עורי.'
        ],
        consHebrew: [
          'שני תכשירים נפרדים – חובה להקפיד על נטילת הדופסטון להגנת רירית הרחם.',
          ...ruleCons
        ],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: defaultSub.patientHowToTakeHebrew
      };
    }

    case 'opt_evorel_conti_patch': {
      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: finalScore >= 88 ? 'RECOMMENDED_TOP' : 'GOOD_ALTERNATIVE',
        titleHebrew: 'מדבקה משולבת רציפה אוורל קונטי (Evorel Conti)',
        subtitleHebrew: 'מדבקה אחת פעמיים בשבוע המשלבת אסטרדיול ופרוגסטין דרך העור (לפוסט-מנופאוזה)',
        routeLabelHebrew: 'עורי משולב (מדבקה אחת)',
        regimenLabelHebrew: 'משולב רציף ללא דימום',
        israeliProductsSummary: {
          primaryAgent: 'Evorel Conti (Estradiol 50mcg + NETA 170mcg per 24h)',
          secondaryProgestogenOrMonitor: 'הגנת הרירית (NETA 170 מק"ג) מובנית בתוך המדבקה!',
          scheduleHebrew: 'מדבקה אחת מתחת לקו המותניים והחלפה פעמיים בשבוע בימים קבועים'
        },
        prosHebrew: [
          'נוחות מרבית והיענות מצוינת: מדבקה אחת בלבד ללא צורך בנטילת כדור פרוגסטרון יומי (אפס סכנת שכחה).',
          'עוקפת מעבר ראשון בכבד ועוקפת תת-ספיגה במעי (יתרון בולט תחת GLP-1 או באלרגיה לסויה/בוטנים).'
        ],
        consHebrew: [
          'מכילה פרוגסטין סינתטי (NETA) במינון קבוע – מעט פחות גמישה לטיטרציה נפרדת לעומת ג׳ל + כדור.'
        ],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: [
          'הדביקי מדבקת אוורל קונטי אחת מתחת לקו המותניים (ישבן/ירך עליונה, לעולם לא על השדיים!) על עור נקי ויבש והחליפי פעמיים בשבוע בימים קבועים.'
        ]
      };
    }

    case 'opt_oral_mht_regimen': {
      const pros: string[] = ['נטילה פומית יומית פשוטה ונוחה לנשים המעדיפות כדור.'];
      const cons: string[] = [
        'מעבר ראשון בכבד: עלייה קלה בסיכון VTE וברמות SHBG/TBG בהשוואה למתן עורי.',
        ...ruleCons
      ];
      const levoNote = data.medications.takingLevothyroxine
        ? [
            'מאחר שאת נוטלת לבותירוקסין (אלטרוקסין/יותירוקס/סינתרואיד), יש לבצע בדיקת דם ל-TSH כעבור 6–12 שבועות מתחילת הטיפול הפומי.'
          ]
        : [];

      const subOptions: TreatmentSubOption[] = [];
      let cardTitle = '';

      if (!ctx.needsEndometrialProtection) {
        cardTitle = 'אסטרדיול פומי בלבד (Estrofem / Progynova)';
        if (!ctx.estrofemFailed) {
          const agent =
            ctx.estrogenDoseTier === 'LOW' ? 'Estrofem 1mg טבליה ביום' : 'Estrofem 1mg או 2mg טבליה ביום';
          subOptions.push({
            id: 'estrofem',
            labelHebrew: 'אסטרופם (Estrofem 1–2mg)',
            primaryAgent: agent,
            scheduleHebrew: 'טבליה אחת ביום בשעה קבועה',
            patientHowToTakeHebrew: [`טלי ${agent} מדי יום בשעה קבועה.`, ...levoNote]
          });
        }
        if (!ctx.progynovaFailed && ctx.estrogenDoseTier !== 'LOW') {
          subOptions.push({
            id: 'progynova',
            labelHebrew: 'פרוגינובה (Progynova 2mg)',
            primaryAgent: 'Progynova 2mg (אסטרדיול ולראט) טבליה ביום',
            scheduleHebrew: 'טבליה אחת ביום בשעה קבועה',
            patientHowToTakeHebrew: ['טלי טבליית פרוגינובה 2 מ"ג מדי יום בשעה קבועה.', ...levoNote]
          });
        }
      } else if (ctx.isPostmenopausalOver1Year) {
        pros.push(
          'Femoston מכיל דידרוגסטרון (פרופיל בטיחות טוב לשד ולמטבוליזם וללא אלרגיית בוטנים/סויה).'
        );
        cardTitle = 'טבליה משולבת רציפה פומית: פמוסטון קונטי (Femoston Conti 1/5 · 0.5/2.5)';
        const standardFirst = ctx.estrogenDoseTier !== 'LOW';
        const conti15: TreatmentSubOption = {
          id: 'femoston_conti_1_5',
          labelHebrew: 'פמוסטון קונטי 1/5 (מינון תקני)',
          primaryAgent: 'Femoston Conti 1mg/5mg טבליה ביום',
          scheduleHebrew: 'טבליה אחת ביום ברצף ללא הפסקה בשעה קבועה',
          patientHowToTakeHebrew: ['טלי טבליית Femoston Conti 1/5 אחת ביום בשעה קבועה ברצף.', ...levoNote]
        };
        const conti05: TreatmentSubOption = {
          id: 'femoston_conti_05_25',
          labelHebrew: 'פמוסטון קונטי 0.5/2.5 (מינון אולטרה-נמוך)',
          primaryAgent: 'Femoston Conti 0.5mg/2.5mg טבליה ביום',
          scheduleHebrew: 'טבליה אחת ביום ברצף ללא הפסקה בשעה קבועה',
          patientHowToTakeHebrew: [
            'טלי טבליית Femoston Conti 0.5/2.5 אחת ביום בשעה קבועה ברצף.',
            ...levoNote
          ]
        };
        if (standardFirst) {
          subOptions.push(conti15, conti05);
        } else {
          subOptions.push(conti05, conti15);
        }
      } else {
        pros.push(
          'Femoston מכיל דידרוגסטרון (פרופיל בטיחות טוב לשד ולמטבוליזם וללא אלרגיית בוטנים/סויה).'
        );
        cardTitle = ctx.isHighEstrogenTier
          ? 'משטר פומי ציקלי במינון פיזיולוגי (Estrofem 2mg + Duphaston / Femoston 1/10)'
          : 'טבליה משולבת ציקלית פומית: פמוסטון 1/10 (Femoston 1/10)';
        if (ctx.isHighEstrogenTier && !ctx.estrofemFailed && !ctx.duphastonFailed) {
          subOptions.push({
            id: 'estrofem_2_duphaston',
            labelHebrew: 'אסטרופם 2 מ"ג + דופסטון ציקלי',
            primaryAgent: 'Estrofem 2mg יומי + Duphaston 10–20mg ל-14 יום בחודש',
            scheduleHebrew: 'אסטרופם מדי יום + דופסטון במשך 14 ימים בכל חודש',
            patientHowToTakeHebrew: [
              'טלי טבליית אסטרופם 2 מ"ג מדי יום ברצף, והוסיפי דופסטון למשך 14 ימים בכל חודש לפי המרשם.',
              ...levoNote
            ]
          });
        }
        subOptions.push({
          id: 'femoston_1_10',
          labelHebrew: 'פמוסטון 1/10 (Femoston 1/10 ציקלי)',
          primaryAgent: 'Femoston 1/10 טבליה ביום ברצף (אריזה ציקלית בת 28 יום)',
          scheduleHebrew: 'נטילה יומית בשעה קבועה לפי סדר הטבליות באריזה',
          patientHowToTakeHebrew: [
            'טלי טבליית Femoston 1/10 מדי יום בשעה קבועה בהתאם לסדר צבעי הטבליות בחפיסה.',
            ...levoNote
          ]
        });
      }

      const defaultSub = subOptions[0];

      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge:
          ctx.routePreference === 'TRANSDERMAL_PREFERRED' || Boolean(ctx.oralSuboptimal)
            ? 'CONDITIONAL'
            : 'GOOD_ALTERNATIVE',
        titleHebrew: cardTitle,
        subtitleHebrew: 'קו ראשון בין התכשירים הפומיים לנשים בסיכון קרישתי ומטבולי נמוך',
        routeLabelHebrew: 'פומי יומי',
        regimenLabelHebrew: !ctx.needsEndometrialProtection
          ? 'אסטרוגן בלבד'
          : ctx.isPostmenopausalOver1Year
          ? 'משולב רציף'
          : 'משולב ציקלי',
        israeliProductsSummary: {
          primaryAgent: defaultSub.primaryAgent,
          scheduleHebrew: defaultSub.scheduleHebrew
        },
        subOptions,
        prosHebrew: pros,
        consHebrew: cons,
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: defaultSub.patientHowToTakeHebrew,
        monitoringNotesHebrew: data.medications.takingLevothyroxine
          ? 'לבדוק TSH כעבור 6–12 שבועות מתחילת אסטרוגן פומי.'
          : undefined
      };
    }

    case 'opt_oral_activelle_eviana': {
      const subOptions: TreatmentSubOption[] = [];
      const activelleSub: TreatmentSubOption = {
        id: 'activelle',
        labelHebrew: 'אקטיבל (Activelle 1mg / 0.5mg – מינון תקני)',
        primaryAgent: 'Activelle (17β-Estradiol 1mg + NETA 0.5mg) טבליה ביום',
        scheduleHebrew: 'טבליה אחת ביום ברצף ללא הפסקה בשעה קבועה',
        patientHowToTakeHebrew: ['טלי טבליה אחת של אקטיבל מדי יום בשעה קבועה ברצף ללא הפסקה.']
      };
      const evianaSub: TreatmentSubOption = {
        id: 'eviana',
        labelHebrew: 'אוויאנה (Eviana 0.5mg / 0.1mg – מינון אולטרה-נמוך)',
        primaryAgent: 'Eviana (17β-Estradiol 0.5mg + NETA 0.1mg – אולטרה-נמוך) טבליה ביום',
        scheduleHebrew: 'טבליה אחת ביום ברצף ללא הפסקה בשעה קבועה',
        patientHowToTakeHebrew: ['טלי טבליה אחת של אוויאנה מדי יום בשעה קבועה ברצף ללא הפסקה.']
      };

      if (ctx.estrogenDoseTier === 'LOW') {
        if (!ctx.evianaFailed) subOptions.push(evianaSub);
        if (!ctx.activelleFailed) subOptions.push(activelleSub);
      } else {
        if (!ctx.activelleFailed) subOptions.push(activelleSub);
        if (!ctx.evianaFailed) subOptions.push(evianaSub);
      }
      const defaultSub = subOptions[0];

      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: 'CONDITIONAL',
        titleHebrew:
          subOptions.length === 2
            ? 'טבליה פומית משולבת רציפה: אקטיבל / אוויאנה (Activelle · Eviana)'
            : subOptions[0].id === 'eviana'
            ? 'טבליה פומית משולבת רציפה: אוויאנה (Eviana 0.5/0.1)'
            : 'טבליה פומית משולבת רציפה: אקטיבל (Activelle 1/0.5)',
        subtitleHebrew:
          'משטר פומי רציף מבוסס אסטרדיול + NETA לפוסט-מנופאוזה (בחירה בין חוזק תקני לחוזק אולטרה-נמוך)',
        routeLabelHebrew: 'פומי יומי',
        regimenLabelHebrew: 'משולב רציף ללא דימום',
        israeliProductsSummary: {
          primaryAgent: defaultSub.primaryAgent,
          scheduleHebrew: defaultSub.scheduleHebrew
        },
        subOptions,
        prosHebrew: [
          'NETA מספק יציבות רירית מצוינת ושיעור נמוך של הכתמות בפוסט-מנופאוזה.',
          'Eviana מאפשרת מתן פומי במינון אולטרה-נמוך (0.5 מ"ג אסטרדיול).'
        ],
        consHebrew: [
          'מתן פומי (מעבר ראשון בכבד: עליית VTE ו-SHBG) + פרוגסטין סינתטי (NETA) – מדורג מתחת לאסטרדיול עורי ולפמוסטון.',
          ...ruleCons
        ],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: defaultSub.patientHowToTakeHebrew
      };
    }

    case 'opt_oral_novofem_cyclic': {
      const subOptions: TreatmentSubOption[] = [];
      const novofemSub: TreatmentSubOption = {
        id: 'novofem',
        labelHebrew: 'נובופם (Novofem 1mg/1mg – 28 טבליות ברצף)',
        primaryAgent: 'Novofem (1mg E2 ל-16 יום + 1mg E2 / 1mg NETA ל-12 יום)',
        scheduleHebrew: 'טבליה אחת ביום ברצף לפי סדר החפיסה (ללא ימי הפסקה)',
        patientHowToTakeHebrew: ['טלי טבליית נובופם אחת מדי יום בשעה קבועה לפי סדר החפיסה.']
      };
      const progylutonSub: TreatmentSubOption = {
        id: 'progyluton',
        labelHebrew: 'פרוגילוטון (Progyluton 2mg ציקלי – 21 טבליות)',
        primaryAgent: 'Progyluton (Estradiol Valerate 2mg + Norgestrel – 21 טבליות)',
        scheduleHebrew: '21 טבליות לפי סדר החפיסה ו-7 ימי הפסקה (או רצף לפי הנחיית רופא/ה)',
        patientHowToTakeHebrew: ['טלי פרוגילוטון מדי יום בשעה קבועה בהתאם לסדר הטבליות בחפיסה.']
      };

      if (ctx.isHighEstrogenTier) {
        if (!ctx.progylutonFailed) subOptions.push(progylutonSub);
        if (!ctx.novofemFailed) subOptions.push(novofemSub);
      } else {
        if (!ctx.novofemFailed) subOptions.push(novofemSub);
        if (!ctx.progylutonFailed) subOptions.push(progylutonSub);
      }
      const defaultSub = subOptions[0];

      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: 'CONDITIONAL',
        titleHebrew:
          subOptions.length === 2
            ? 'טבליה פומית משולבת ציקלית: נובופם / פרוגילוטון (Novofem · Progyluton)'
            : subOptions[0].id === 'novofem'
            ? 'טבליה פומית משולבת ציקלית: נובופם (Novofem)'
            : 'טבליה פומית משולבת ציקלית: פרוגילוטון (Progyluton)',
        subtitleHebrew: 'משטר פומי סדרתי/ציקלי לפרי-מנופאוזה בסיכון קרישתי נמוך',
        routeLabelHebrew: 'פומי ציקלי',
        regimenLabelHebrew: 'משולב ציקלי (דמם גמילה חודשי צפוי)',
        israeliProductsSummary: {
          primaryAgent: defaultSub.primaryAgent,
          scheduleHebrew: defaultSub.scheduleHebrew
        },
        subOptions,
        prosHebrew: ['אריזה ציקלית מסודרת המסדירה את המחזור בפרי-מנופאוזה בכדור אחד ליום.'],
        consHebrew: [
          'מתן פומי (מעבר ראשון בכבד) + פרוגסטין סינתטי – מדורג מתחת למשטר עורי ולפמוסטון 1/10.'
        ],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: defaultSub.patientHowToTakeHebrew
      };
    }

    case 'opt_oral_angeliq': {
      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: 'CONDITIONAL',
        titleHebrew: 'טבליה פומית משולבת רציפה: אנג׳ליק (Angeliq – אסטרדיול 1 מ"ג + דרוספירנון 2 מ"ג)',
        subtitleHebrew: 'משטר פומי רציף לפוסט-מנופאוזה עם פרוגסטין אנטי-מינרלוקורטיקואידי ואנטי-אנדרוגני',
        routeLabelHebrew: 'פומי יומי',
        regimenLabelHebrew: 'משולב רציף ללא דימום',
        israeliProductsSummary: {
          primaryAgent: 'Angeliq (17β-Estradiol 1mg + Drospirenone 2mg)',
          scheduleHebrew: 'טבליה אחת ביום ברצף בשעה קבועה'
        },
        prosHebrew: [
          'דרוספירנון מפחית אגירת נוזלים ונפיחות ובעל אפקט קל של הורדת לחץ דם ופעילות אנטי-אנדרוגנית.'
        ],
        consHebrew: [
          'מתן פומי (מעבר ראשון בכבד) – מדורג מתחת לאסטרדיול עורי; מחייב תפקוד כלייתי תקין וזהירות מאשלגן גבוה.'
        ],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: ['טלי טבליה אחת של אנג׳ליק מדי יום בשעה קבועה ברצף ללא הפסקה.'],
        monitoringNotesHebrew: 'לוודא קריאטינין ואשלגן תקינים בדם.'
      };
    }

    case 'opt_duavive_progestogen_free': {
      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: ctx.meningiomaBlocksProgestogen ? 'GOOD_ALTERNATIVE' : 'CONDITIONAL',
        titleHebrew: 'דואביב (Duavive – קומפלקס TSEC ללא פרוגסטוגן!)',
        subtitleHebrew: 'מגן על רירית הרחם באמצעות Bazedoxifene ללא חשיפה לפרוגסטוגנים (לפוסט-מנופאוזה)',
        routeLabelHebrew: 'פומי יומי (ללא פרוגסטוגן)',
        regimenLabelHebrew: 'TSEC רציף ללא דימום',
        israeliProductsSummary: {
          primaryAgent: 'Duavive (CE 0.45mg + Bazedoxifene 20mg) טבליה ביום',
          scheduleHebrew: 'טבליה שלמה אחת ביום עם או בלי אוכל'
        },
        prosHebrew: [
          'ללא כל מרכיב פרוגסטוגני – פתרון ייעודי באי-סבילות קשה לפרוגסטוגנים, רגישות שד או היסטוריה של מנינגיומה.'
        ],
        consHebrew: [
          'מתן פומי (אסטרוגן מצומד + SERM) – אינו קו ראשון על פני אסטרדיול עורי ואסור בסיכון VTE מוגבר.'
        ],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: ['טלי טבליה שלמה אחת של דואביב פעם ביום בשעה קבועה (אין לחצות או לרסק).']
      };
    }

    case 'opt_oral_livial_tibolone': {
      return {
        id: optionId,
        category: 'HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: 'CONDITIONAL',
        titleHebrew: 'ליביאל – טיבולון 2.5 מ"ג (Livial – STEAR סינתטי)',
        subtitleHebrew: 'טיפול פומי סינתטי לפוסט-מנופאוזה מתחת לגיל 60 המשלב פעילות אסטרוגנית, פרוגסטוגנית ואנדרוגנית קלה',
        routeLabelHebrew: 'פומי יומי',
        regimenLabelHebrew: 'ללא דמם גמילה (פוסט-מנופאוזה <60)',
        israeliProductsSummary: {
          primaryAgent: 'Livial (Tibolone 2.5mg) טבליה אחת ביום',
          scheduleHebrew: 'טבליה אחת ביום בשעה קבועה'
        },
        prosHebrew: [
          'מקל על גלי חום, מונע איבוד עצם ועשוי לשפר חשק מיני ומצב רוח הודות לפעילות אנדרוגנית קלה והורדת SHBG.'
        ],
        consHebrew: [
          'סטרואיד סינתטי פומי – קו שני לאחר 17β-Estradiol עורי זהה-ביולוגית; אין להתחיל מעל גיל 60.'
        ],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: ['טלי טבליה אחת של ליביאל 2.5 מ"ג מדי יום בשעה קבועה.']
      };
    }

    case 'opt_nonhormonal_nk3_veoza': {
      return {
        id: optionId,
        category: 'NON_HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: finalScore >= 86 ? 'RECOMMENDED_TOP' : 'GOOD_ALTERNATIVE',
        titleHebrew: 'חוסם קולטן NK3 לא-הורמונלי: ויוזה (Veoza 45mg – פזולינטנט)',
        subtitleHebrew: 'טיפול ייעודי לא-הורמונלי הרשום בישראל הפועל במרכז ויסות החום בהיפותלמוס',
        routeLabelHebrew: 'פומי לא-הורמונלי',
        regimenLabelHebrew: 'לא-הורמונלי יומי',
        israeliProductsSummary: {
          primaryAgent: 'Veoza (Fezolinetant) 45mg טבליה אחת ביום בשעה קבועה',
          secondaryProgestogenOrMonitor: 'ניטור LFTs בדם (ALT/AST/Bilirubin): בסיס, חודש 1, 2, 3, 6 ו-9',
          scheduleHebrew: 'טבליה אחת ביום בשעה קבועה'
        },
        prosHebrew: [
          'מנגנון לא-הורמונלי ייעודי (חסימת קולטן NK3 במרכז ויסות החום בהיפותלמוס) – אפס סיכון VTE או דימום רחמי.',
          'הקלה מהירה מאוד בגלי חום והזעות לילה כבר מהשבוע הראשון לטיפול!'
        ],
        consHebrew: [
          'מחייבת בדיקת תפקודי כבד (ALT, AST, בילירובין) לפני התחלה ובחודשים 1, 2, 3, 6 ו-9 (הנחיית משרד הבריאות / EMA 2025).',
          'אינה מונעת איבוד עצם ואינה מטפלת ביובש נרתיקי (ניתן לשלב תכשיר מקומי מהרשימה למטה).'
        ],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: [
          'טלי טבליה אחת של ויוזה 45 מ"ג פעם ביום בשעה קבועה עם מים (עם או בלי אוכל).',
          'חשוב לבצע בדיקות דם לתפקודי כבד (ALT, AST ובילירובין) לפני התחלת הכדור, ולאחר מכן בחודש 1, חודש 2, חודש 3, חודש 6 וחודש 9.',
          'במקרה של עייפות חריגה, בחילה ממושכת, גרד, שתן כהה או הצהבת עור/עיניים – הפסיקי מיד ופני לרופא/ה.'
        ],
        monitoringNotesHebrew:
          'לוודא ALT/AST < 2x ULN ובילירובין תקין טרם מרשם ראשון, ולתזמן מעקב חודשים 1, 2, 3, 6, 9.'
      };
    }

    case 'opt_nonhormonal_snri_ssri': {
      const uncontrolledBp = data.medicalHistory.hypertensionStatus === 'UNCONTROLLED';
      const tamWarning = data.medications.takingTamoxifen
        ? 'אזהרה: אין להחליף לעולם ל-Paroxetine או Fluoxetine תחת טמוקסיפן!'
        : undefined;

      const venSub: TreatmentSubOption = {
        id: 'venlafaxine',
        labelHebrew: 'ונלפקסין (Venlafaxine XR 37.5–75mg)',
        primaryAgent: 'Venlafaxine XR 37.5mg ליום לשבוע ראשון ואז 75mg',
        secondaryProgestogenOrMonitor: tamWarning,
        scheduleHebrew: 'נטילה יומית בבוקר עם אוכל',
        patientHowToTakeHebrew: [
          'טלי ונלפקסין XR 37.5 מ"ג מדי בוקר עם האוכל בשבוע הראשון ובהמשך 75 מ"ג לפי המרשם (אין להפסיק בפתאומיות ללא ייעוץ).'
        ]
      };
      const escSub: TreatmentSubOption = {
        id: 'escitalopram',
        labelHebrew: 'אציטלופרם / ציפרלקס (Cipralex 10–20mg)',
        primaryAgent: uncontrolledBp
          ? 'Escitalopram (Cipralex) 10mg פעם ביום בבוקר (מועדף על ונלפקסין בל"ד לא מאוזן)'
          : 'Escitalopram (Cipralex) 10–20mg פעם ביום בבוקר',
        secondaryProgestogenOrMonitor: tamWarning,
        scheduleHebrew: 'נטילה יומית קבועה בבוקר',
        patientHowToTakeHebrew: [
          'טלי אציטלופרם (ציפרלקס) 10 מ"ג מדי בוקר (השפעה על גלי החום תוך 2–4 שבועות; אין להפסיק בבת אחת ללא ייעוץ).'
        ]
      };

      const subOptions: TreatmentSubOption[] = [];
      if (uncontrolledBp) {
        if (!ctx.escitalopramFailed) subOptions.push(escSub);
      } else {
        if (!ctx.venlafaxineFailed) subOptions.push(venSub);
        if (!ctx.escitalopramFailed) subOptions.push(escSub);
      }
      if (subOptions.length === 0) subOptions.push(escSub);
      const defaultSub = subOptions[0];

      return {
        id: optionId,
        category: 'NON_HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: finalScore >= 85 ? 'RECOMMENDED_TOP' : 'GOOD_ALTERNATIVE',
        titleHebrew:
          subOptions.length === 2
            ? 'ונלפקסין XR (37.5–75 מ"ג) או אציטלופרם (Cipralex 10–20mg)'
            : subOptions[0].id === 'escitalopram'
            ? 'אציטלופרם (Cipralex 10–20mg) – SSRI לא-הורמונלי'
            : 'ונלפקסין XR (37.5–75 מ"ג) – SNRI לא-הורמונלי',
        subtitleHebrew: 'טיפול לא-הורמונלי מוכח לגלי חום וחרדה/מצב רוח (בטוח עם טמוקסיפן)',
        routeLabelHebrew: 'פומי לא-הורמונלי',
        regimenLabelHebrew: 'לא-הורמונלי יומי',
        israeliProductsSummary: {
          primaryAgent: defaultSub.primaryAgent,
          secondaryProgestogenOrMonitor: defaultSub.secondaryProgestogenOrMonitor,
          scheduleHebrew: defaultSub.scheduleHebrew
        },
        subOptions,
        prosHebrew: [
          'מפחית גלי חום ב-50%–60% תוך 2–4 שבועות ומשפר במקביל חרדה ותנודות מצב רוח.',
          'בטוח לחלוטין תחת טמוקסיפן (אינו מעכב CYP2D6 – בניגוד לפאקסט/פרוזק שאסורים!).',
          'זמין בסל הבריאות וללא צורך בניטור כבדי חודשי.'
        ],
        consHebrew: ['יתכנו בחילה חולפת בשבוע הראשון או ירידה בחשק המיני; אין להפסיק בפתאומיות.'],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: defaultSub.patientHowToTakeHebrew
      };
    }

    case 'opt_nonhormonal_gabapentin_oxy_cbt': {
      const allowOxy =
        !ctx.oxybutyninFailed && data.age < 65 && (data.symptoms['14']?.severity || 0) >= 2;

      const subOptions: TreatmentSubOption[] = [];
      if (!ctx.gabapentinFailed) {
        subOptions.push({
          id: 'gabapentin',
          labelHebrew: 'גאבאפנטין לילי (Gabapentin 300–900mg) + CBT-MENOS',
          primaryAgent: 'Gabapentin 300mg לפני השינה (טיטרציה עד 600–900mg) + תוכנית CBT-MENOS',
          scheduleHebrew: 'נטילת ערב לפני השינה + 4–6 מפגשי CBT ממוקד גיל המעבר',
          patientHowToTakeHebrew: [
            'טלי כמוסת גאבאפנטין 300 מ"ג שעה לפני השינה (ניתן להעלות בהדרגה לפי הנחיית הרופא/ה), בשילוב תרגול פרוטוקול CBT לגיל המעבר והלבשה בשכבות.'
          ]
        });
      }
      if (allowOxy) {
        subOptions.push({
          id: 'oxybutynin',
          labelHebrew: 'אוקסיבוטינין / נוביטרופן (Oxybutynin 2.5–5mg) + CBT-MENOS',
          primaryAgent: 'Oxybutynin (נוביטרופן / לירינל) 2.5–5mg + תוכנית CBT-MENOS',
          scheduleHebrew: 'נטילה פומית במינון נמוך + 4–6 מפגשי CBT ממוקד גיל המעבר',
          patientHowToTakeHebrew: [
            'טלי אוקסיבוטינין (נוביטרופן) במינון נמוך לפי הנחיית המרשם בשילוב פרוטוקול CBT לגיל המעבר.'
          ]
        });
      }
      if (subOptions.length === 0) {
        subOptions.push({
          id: 'cbt_menos_only',
          labelHebrew: 'פרוטוקול CBT-MENOS והיפנוזה קלינית (ללא תרופה)',
          primaryAgent: 'פרוטוקול CBT-MENOS מובנה (4–6 מפגשים) + היפנוזה קלינית',
          scheduleHebrew: 'תרגול שבועי מובנה ללא טיפול תרופתי',
          patientHowToTakeHebrew: [
            'תרגלי פרוטוקול CBT ממוקד גיל המעבר (CBT-MENOS) והלבשה בשכבות להפחתת מצוקת גלי החום ושיפור השינה.'
          ]
        });
      }
      const defaultSub = subOptions[0];

      return {
        id: optionId,
        category: 'NON_HORMONAL_SYSTEMIC',
        rankScore: finalScore,
        suitabilityBadge: finalScore >= 84 ? 'RECOMMENDED_TOP' : 'GOOD_ALTERNATIVE',
        titleHebrew: allowOxy
          ? 'גאבאפנטין לילי (300–900 מ"ג) / אוקסיבוטינין (נוביטרופן) + פרוטוקול CBT-MENOS'
          : 'גאבאפנטין לילי (300–900 מ"ג) + פרוטוקול CBT-MENOS והיפנוזה קלינית',
        subtitleHebrew: 'טיפול לא-הורמונלי להזעות לילה, שינה וויסות קוגניטיבי-התנהגותי',
        routeLabelHebrew: 'פומי לא-הורמונלי + התנהגותי',
        regimenLabelHebrew: 'מותאם תסמין מוביל',
        israeliProductsSummary: {
          primaryAgent: defaultSub.primaryAgent,
          scheduleHebrew: defaultSub.scheduleHebrew
        },
        subOptions,
        prosHebrew: [
          'בטוח בסרטן שד (ללא אינטראקציות עם טמוקסיפן), בסיכון פקקתי ובמחלת כבד קלה.',
          'גאבאפנטין משפר שינה רציפה; CBT-MENOS מפחית ב-50% את מצוקת גלי החום.'
        ],
        consHebrew: ['גאבאפנטין עלול לגרום לנמנום בוקר בימים הראשונים – להתחיל במינון 300 מ"ג בערב.'],
        tailoredMatchReasons: ruleMatchReasons,
        patientHowToTakeHebrew: defaultSub.patientHowToTakeHebrew
      };
    }
  }
}

export function evaluateSystemicOptionsAndTrace(ctx: ResolvedTablesContext): {
  rankedOptions: TreatmentOptionCard[];
  optionTraces: Record<PrimaryOptionId, OptionTrace>;
  excludedReasonsAudit: string[];
} {
  const excludedReasonsAudit: string[] = [];

  if (ctx.mhtBlocked) {
    excludedReasonsAudit.push('כלל התכשירים ההורמונליים הסיסטמיים סוננו עקב התווית נגד או סיכון PREVENT גבוה.');
  } else if (ctx.mandatoryTransdermal) {
    excludedReasonsAudit.push('תכשירי אסטרוגן פומיים סוננו אוטומטית עקב חובת מתן עורי בפרופיל המטופלת.');
  }

  if (!ctx.isPostmenopausalOver1Year && !ctx.mhtBlocked && ctx.needsEndometrialProtection) {
    excludedReasonsAudit.push(
      'תכשירים רציפים לפוסט-מנופאוזה בלבד (אוורל קונטי, אקטיבל, אוויאנה, אנג׳ליק, דואביב וליביאל) סוננו מאחר שטרם חלפו 12 חודשי אל-ווסת.'
    );
  }

  if (ctx.blocksUtrogestan) {
    excludedReasonsAudit.push(
      ctx.data.medicalHistory.peanutOrSoyAllergy
        ? 'Utrogestan סונן עקב אלרגיה לבוטנים/סויה – הוחלף אוטומטית ב-Duphaston / מירנה.'
        : `Utrogestan סונן עקב אי-סבילות בטיפול עבר (${ctx.utrogestanFailed?.reasonStopped}) – הוחלף ב-Duphaston / מירנה.`
    );
  }

  if (ctx.patchDisqualified) {
    excludedReasonsAudit.push(
      'מדבקות עוריות (Evorel / Evorel Conti) סוננו מתתי-האופציות עקב רגישות לדבק מדבקות או אי-סבילות בטיפול קודם.'
    );
  } else if (ctx.gelFailed) {
    excludedReasonsAudit.push(
      `ג׳ל אסטרוג׳ל סונן מתתי-האופציות עקב ניסיון עבר שהופסק (${ctx.gelFailed.reasonStopped}) – מוצגת מדבקת אוורל.`
    );
  }

  if (
    ctx.meningiomaBlocksProgestogen &&
    !ctx.mhtBlocked &&
    ctx.isPostmenopausalOver1Year &&
    ctx.routePreference !== 'TRANSDERMAL_MANDATORY'
  ) {
    excludedReasonsAudit.push('משטרים המכילים פרוגסטוגן סוננו עקב היסטוריה של מנינגיומה.');
  }

  const rankedOptions: TreatmentOptionCard[] = [];
  const optionTraces = {} as Record<PrimaryOptionId, OptionTrace>;

  for (const optionId of ALL_PRIMARY_OPTION_IDS) {
    const baseInfo = OPTION_BASE_SCORES[optionId];
    const fallbackMeta = getFallbackOptionTitle(optionId);

    const vetoes: FiredVetoRecord[] = [];
    for (const vRule of OPTION_VETO_RULES) {
      if (!vRule.targetOptions.includes(optionId)) continue;
      if (!vRule.when(ctx)) continue;

      const reason = vRule.reasonHebrew(ctx);
      vetoes.push({
        ruleId: vRule.id,
        domain: 'OPTION_VETO',
        modifiable: vRule.modifiable,
        reasonHebrew: reason,
        unblockHintHebrew: vRule.unblockHintHebrew,
        guidelineCitation: vRule.guidelineCitation,
        knowledgeSource: vRule.knowledgeSource,
        factsUsed: vRule.factsUsed(ctx)
      });

      const auditMsg = vRule.auditLogMessage?.(ctx);
      if (auditMsg && !excludedReasonsAudit.includes(auditMsg)) {
        excludedReasonsAudit.push(auditMsg);
      }
    }

    if (vetoes.length > 0) {
      optionTraces[optionId] = {
        optionId,
        titleHebrew: fallbackMeta.titleHebrew,
        category: fallbackMeta.category,
        status: 'VETOED',
        baseScore: baseInfo.base,
        rawScore: 0,
        finalScore: 0,
        vetoes,
        scoreLedger: []
      };
      continue;
    }

    const scoreLedger: FiredScoreRecord[] = [
      {
        ruleId: `BASE_${optionId.toUpperCase()}`,
        optionId,
        delta: baseInfo.base,
        uiBucket: 'BASE',
        explanationHebrew: baseInfo.rationaleHebrew,
        guidelineCitation: 'ניקוד התאמה בסיסי לקטגוריה',
        knowledgeSource: 'knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md',
        factsUsed: {}
      }
    ];

    const ruleMatchReasons: string[] = [];
    const ruleCons: string[] = [];
    let rawScore = baseInfo.base;

    for (const sRule of OPTION_SCORE_RULES) {
      if (sRule.optionId !== optionId) continue;
      if (!sRule.when(ctx)) continue;

      const delta = sRule.delta(ctx);
      const explanation = sRule.explanationHebrew(ctx);
      rawScore += delta;

      scoreLedger.push({
        ruleId: sRule.id,
        optionId,
        delta,
        uiBucket: sRule.uiBucket,
        explanationHebrew: explanation,
        guidelineCitation: sRule.guidelineCitation,
        knowledgeSource: sRule.knowledgeSource,
        factsUsed: sRule.factsUsed(ctx)
      });

      if (sRule.pushToCardField === 'MATCH_REASON') {
        ruleMatchReasons.push(explanation);
      } else if (sRule.pushToCardField === 'CON') {
        ruleCons.push(explanation);
      }
    }

    const finalScore = clampScore(rawScore);
    const card = buildEligibleOptionCard(
      optionId,
      ctx,
      finalScore,
      ruleMatchReasons,
      ruleCons
    );

    rankedOptions.push(card);
    optionTraces[optionId] = {
      optionId,
      titleHebrew: card.titleHebrew,
      category: card.category,
      status: 'ELIGIBLE',
      baseScore: baseInfo.base,
      rawScore,
      finalScore,
      suitabilityBadge: card.suitabilityBadge,
      vetoes: [],
      scoreLedger
    };
  }

  rankedOptions.sort((a, b) => b.rankScore - a.rankScore);

  return {
    rankedOptions,
    optionTraces,
    excludedReasonsAudit
  };
}

export function buildLocalGsmOptions(
  ctx: ResolvedTablesContext,
  excludedReasonsAudit: string[]
): LocalGsmOption[] {
  const { data, sym } = ctx;
  const localGsmOptions: LocalGsmOption[] = [];

  localGsmOptions.push({
    id: 'gsm_moisturizers_lubricants',
    recommended: sym.hasSignificantGsm,
    isHormonal: false,
    titleHebrew: 'תכשירי לחות נרתיקיים וחומצה היאלורונית + חומרי סיכה (לא-הורמונלי)',
    brandAndDoseHebrew:
      'תכשיר לחות קבוע הזמין בישראל (גינומונל Gynomunal / ואגיזן Vagisan / מולטי-ג׳ין Multi-Gyn) + מסכך על בסיס מים או סיליקון ביחסים',
    scheduleHebrew: 'תכשיר לחות 2–3 פעמים בשבוע בקביעות + חומר סיכה בכל מגע מיני (ניתן לשילוב עם כל תכשיר אחר!)',
    prosHebrew: [
      '100% נטול הורמונים ובטוח לחלוטין בכל מצב רפואי (כולל סרטן שד ומעכבי ארומטאז).',
      'משלים ומשפר נוחות יומיומית גם לצד אסטרוגן נרתיקי או אינטררוזה.'
    ],
    cautionsHebrew: ['להקפיד על תכשיר איזואוסמולרי ב-pH חומצי מותאם לנרתיק.'],
    patientInstructionsHebrew:
      'שימוש בתכשיר לחות נרתיקי (כגון גינומונל / ואגיזן / מולטי-ג׳ין / חומצה היאלורונית) 2–3 פעמים בשבוע בקביעות לשיקום הלחות, ובנוסף חומר סיכה (מים/סיליקון) בעת קיום יחסי מין.'
  });

  if (!data.medications.takingAromataseInhibitors && !(ctx.vagifemFailed && ctx.ovestinFailed)) {
    const onlyOvestin = Boolean(ctx.vagifemFailed);
    const onlyVagifem = Boolean(ctx.ovestinFailed);
    localGsmOptions.push({
      id: 'gsm_vaginal_estrogen',
      recommended: sym.hasSignificantGsm && !data.medicalHistory.breastCancerHistory,
      isHormonal: true,
      titleHebrew: onlyOvestin
        ? 'אסטרוגן נרתיקי מקומי (Ovestin 0.1% קרם)'
        : onlyVagifem
        ? 'אסטרוגן נרתיקי מקומי (Vagifem 10mcg טבליות)'
        : 'אסטרוגן נרתיקי מקומי (Vagifem 10mcg / Ovestin 0.1%)',
      brandAndDoseHebrew: data.medicalHistory.breastCancerHistory
        ? 'Vagifem 10mcg טבליות נרתיקיות / Ovestin 0.1% קרם נרתיקי (בתיאום אונקולוגי לאחר מיצוי לחות)'
        : onlyOvestin
        ? 'קרם נרתיקי אובסטין 0.1% (Ovestin)'
        : onlyVagifem
        ? 'טבליות נרתיקיות וגיפם 10 מק"ג (Vagifem)'
        : 'טבליות נרתיקיות וגיפם 10 מק"ג (Vagifem) או קרם נרתיקי אובסטין 0.1% (Ovestin)',
      scheduleHebrew: 'פעם ביום לשבועיים (העמסה), ולאחר מכן פעמיים בשבוע בקביעות לטווח ארוך',
      prosHebrew: [
        'הטיפול היעיל ביותר ליובש נרתיקי, כאבים ביחסים, דחיפות במתן שתן ומניעת דלקות שתן חוזרות.',
        'ספיגה סיסטמית זניחה – בטוח בכל גיל ובסיכון VTE ואינו דורש תוספת פרוגסטוגן!'
      ],
      cautionsHebrew: data.medicalHistory.breastCancerHistory
        ? [
            'בהיסטוריה של סרטן שד יש למצות לחות נרתיקית תחילה ולתאם עם האונקולוג/ית (לפי NICE 2024 אפשרי בייחוד תחת טמוקסיפן או ב-ER שלילי).'
          ]
        : ['טיפול אחזקה מתמשך – בהפסקתו היובש צפוי לחזור.'],
      patientInstructionsHebrew:
        'החדירי לנרתיק טבליית וגיפם 10 מק"ג או מריחת קרם אובסטין פעם ביום לפני השינה למשך שבועיים ראשונים, ולאחר מכן פעמיים בשבוע בקביעות.'
    });
  } else if (data.medications.takingAromataseInhibitors) {
    excludedReasonsAudit.push(
      'אסטרוגן נרתיקי מקומי לא הוצג כבחירה אוטומטית בשל נטילת מעכב ארומטאז פעיל (קו ראשון לחות לא-הורמונלית; דורש אישור אונקולוגי פרטני).'
    );
  }

  if (!ctx.hasBreastCaOrEndocrineTx && ctx.isPostmenopausalOver1Year && !ctx.intrarosaFailed) {
    localGsmOptions.push({
      id: 'gsm_intrarosa_prasterone',
      recommended: sym.hasSignificantGsm && sym.hasSignificantHsdd,
      isHormonal: true,
      titleHebrew: 'אינטררוזה – פראסטרון / DHEA נרתיקי (Intrarosa 6.5mg)',
      brandAndDoseHebrew: 'פתילות נרתיקיות Intrarosa 6.5mg (Prasterone)',
      scheduleHebrew: 'פתילה נרתיקית אחת מדי לילה לפני השינה',
      prosHebrew: [
        'מומר תוך-תאית ברקמת הנרתיק לאסטרוגן ולאנדרוגן מקומיים ללא עלייה ברמות בדם.',
        'משפר יובש נרתיקי, דיספראוניה (כאב ביחסים) ותחושה/עוררות מקומית.'
      ],
      cautionsHebrew: [
        'אין לשלב בו-זמנית באותו לילה עם טבליית אסטרוגן נרתיקי תוך-נרתיקי (לבחור אחד מהם + לחות לפי צורך).'
      ],
      patientInstructionsHebrew: 'החדירי פתילה אחת של אינטררוזה 6.5 מ"ג לנרתיק מדי ערב לפני השינה.'
    });
  }

  return localGsmOptions;
}
