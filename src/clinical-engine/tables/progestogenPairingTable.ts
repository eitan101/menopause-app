import { TableMatchRecord } from '../explain/traceTypes';
import { ClinicalContext, DecisionTableRow } from '../rules/ruleTypes';
import { EstrogenDoseTier, RegimenType } from '../types';

export interface ProgestogenPairingInput {
  ctx: ClinicalContext;
  estrogenDoseTier: EstrogenDoseTier;
  regimenType: RegimenType;
}

export interface ProgestogenPairingOutcome {
  isHighEstrogenTier: boolean;
  utrogestanContinuousDose: string;
  utrogestanSequentialDose: string;
}

const SUM_04 = 'knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md';

export const PROGESTOGEN_PAIRING_TABLE: DecisionTableRow<
  ProgestogenPairingInput,
  ProgestogenPairingOutcome
>[] = [
  {
    rowId: 'PROG_R1_NO_ENDOMETRIAL_PROTECTION_NEEDED',
    priority: 1,
    titleHebrew: 'ללא צורך בהגנת רירית הרחם (כריתת רחם ללא אנדומטריוזיס)',
    guidelineCitation: 'NICE NG23 2024 / BMS',
    knowledgeSource: SUM_04,
    matches: ({ ctx }) => !ctx.needsEndometrialProtection,
    factsUsed: ({ ctx }) => ({
      hadHysterectomy: ctx.data.hadHysterectomy,
      hadEndometriosis: ctx.data.medicalHistory.hadEndometriosis
    }),
    resolve: ({ estrogenDoseTier }) => {
      const isHigh = estrogenDoseTier === 'MODERATE_HIGH_PHYSIOLOGIC';
      return {
        isHighEstrogenTier: isHigh,
        utrogestanContinuousDose: 'ללא צורך בפרוגסטוגן',
        utrogestanSequentialDose: 'ללא צורך בפרוגסטוגן',
        outcomeSummaryHebrew: 'ללא צורך בפרוגסטוגן (רחם כרות ללא אנדומטריוזיס)'
      };
    }
  },
  {
    rowId: 'PROG_R2_PROPORTIONAL_DOUBLED_HIGH_E2',
    priority: 2,
    titleHebrew: 'הכפלה פרופורציונלית של מינון הפרוגסטוגן מול אסטרדיול בינוני-גבוה',
    guidelineCitation: 'BMS Progestogen Dose Equivalence 2024 / Davis 2023 / ד"ר סרבניק',
    knowledgeSource: SUM_04,
    matches: ({ estrogenDoseTier }) => estrogenDoseTier === 'MODERATE_HIGH_PHYSIOLOGIC',
    factsUsed: ({ ctx, estrogenDoseTier, regimenType }) => ({
      estrogenDoseTier,
      regimenType,
      blocksUtrogestan: ctx.blocksUtrogestan
    }),
    resolve: ({ ctx, regimenType }) => ({
      isHighEstrogenTier: true,
      utrogestanContinuousDose:
        'Utrogestan 200 מ"ג כל ערב ברצף (מינון מוכפל בהתאמה למינון אסטרוגן בינוני-גבוה!)',
      utrogestanSequentialDose:
        'Utrogestan 300 מ"ג לפני השינה למשך 12 ימים בכל חודש (מותאם למינון E2 גבוה!)',
      outcomeSummaryHebrew: ctx.blocksUtrogestan
        ? 'Duphaston 10–20 מ"ג / מירנה 52 מ"ג (אוטרוגסטן נפסל; מותאם למינון E2 גבוה)'
        : regimenType === 'CONTINUOUS_COMBINED'
        ? 'Utrogestan 200 מ"ג רציף (מינון מוכפל פרופורציונלית לפי BMS 2024)'
        : 'Utrogestan 300 מ"ג ל-12 ימים בחודש (מותאם למינון E2 גבוה לפי BMS 2024)'
    })
  },
  {
    rowId: 'PROG_R3_STANDARD_ENDOMETRIAL_PROTECTION',
    priority: 3,
    titleHebrew: 'מינון הגנת רירית תקני מול אסטרדיול תקני/נמוך',
    guidelineCitation: 'BMS 2024 / Red Whale 05',
    knowledgeSource: SUM_04,
    matches: () => true,
    factsUsed: ({ ctx, estrogenDoseTier, regimenType }) => ({
      estrogenDoseTier,
      regimenType,
      blocksUtrogestan: ctx.blocksUtrogestan
    }),
    resolve: ({ ctx, regimenType }) => ({
      isHighEstrogenTier: false,
      utrogestanContinuousDose: 'Utrogestan 100 מ"ג כל ערב לפני השינה ברצף',
      utrogestanSequentialDose: 'Utrogestan 200 מ"ג לפני השינה למשך 12–14 ימים בכל חודש',
      outcomeSummaryHebrew: ctx.blocksUtrogestan
        ? 'Duphaston 10 מ"ג (חלופה לאוטרוגסטן שנפסל)'
        : regimenType === 'CONTINUOUS_COMBINED'
        ? 'Utrogestan 100 מ"ג כל ערב ברצף'
        : 'Utrogestan 200 מ"ג ל-12–14 ימים בחודש'
    })
  }
];

export function evaluateProgestogenPairingTable(input: ProgestogenPairingInput): {
  outcome: ProgestogenPairingOutcome;
  trace: TableMatchRecord;
} {
  const row =
    PROGESTOGEN_PAIRING_TABLE.find((r) => r.matches(input)) ||
    PROGESTOGEN_PAIRING_TABLE[PROGESTOGEN_PAIRING_TABLE.length - 1];
  const resolved = row.resolve(input);
  return {
    outcome: {
      isHighEstrogenTier: resolved.isHighEstrogenTier,
      utrogestanContinuousDose: resolved.utrogestanContinuousDose,
      utrogestanSequentialDose: resolved.utrogestanSequentialDose
    },
    trace: {
      tableId: 'PROGESTOGEN_PAIRING_TABLE',
      rowId: row.rowId,
      titleHebrew: row.titleHebrew,
      outcomeSummaryHebrew: resolved.outcomeSummaryHebrew,
      guidelineCitation: row.guidelineCitation,
      knowledgeSource: row.knowledgeSource,
      factsUsed: row.factsUsed(input)
    }
  };
}
