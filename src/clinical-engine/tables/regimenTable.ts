import { TableMatchRecord } from '../explain/traceTypes';
import { ClinicalContext, DecisionTableRow } from '../rules/ruleTypes';
import { RegimenType } from '../types';

export interface RegimenOutcome {
  regimenType: RegimenType;
  regimenHebrewTitle: string;
}

const SUM_03 = 'knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md';
const SUM_04 = 'knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md';
const SUM_05 = 'knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md';

export const REGIMEN_TABLE: DecisionTableRow<ClinicalContext, RegimenOutcome>[] = [
  {
    rowId: 'REG_R1_NON_HORMONAL_PRIMARY',
    priority: 1,
    titleHebrew: 'התווית נגד ל-MHT סיסטמי או סיכון PREVENT אדום',
    guidelineCitation: 'NICE NG23 2024 / AHA PREVENT / BMS Non-Hormonal 2026',
    knowledgeSource: SUM_05,
    matches: (ctx) => ctx.gate.systemicMhtContraindicated || ctx.prevent.mhtTrafficLight === 'RED',
    factsUsed: (ctx) => ({
      systemicMhtContraindicated: ctx.gate.systemicMhtContraindicated,
      preventTrafficLight: ctx.prevent.mhtTrafficLight
    }),
    resolve: (ctx) => ({
      regimenType: 'NON_HORMONAL_PRIMARY',
      regimenHebrewTitle: ctx.gate.systemicMhtContraindicated
        ? 'מסלול לא-הורמונלי מותאם אישית + טיפול מקומי ל-GSM (תכשירים הורמונליים סיסטמיים סוננו בשל התווית נגד)'
        : 'מסלול לא-הורמונלי מועדף + איזון קרדיו-מטבולי (תכשירים הורמונליים סוננו בשל סיכון PREVENT גבוה)',
      outcomeSummaryHebrew: 'מסלול לא-הורמונלי ראשוני (NON_HORMONAL_PRIMARY)'
    })
  },
  {
    rowId: 'REG_R2_ESTROGEN_ONLY_POST_HYSTERECTOMY',
    priority: 2,
    titleHebrew: 'ללא רחם וללא אנדומטריוזיס / צוואר רחם שמור',
    guidelineCitation: 'NICE NG23 2024 / BMS Regimens',
    knowledgeSource: SUM_03,
    matches: (ctx) => !ctx.needsEndometrialProtection,
    factsUsed: (ctx) => ({
      hadHysterectomy: ctx.data.hadHysterectomy,
      hadEndometriosis: ctx.data.medicalHistory.hadEndometriosis,
      cervixConserved: Boolean(ctx.data.cervixConserved)
    }),
    resolve: () => ({
      regimenType: 'ESTROGEN_ONLY',
      regimenHebrewTitle:
        'אסטרוגן סיסטמי בלבד (לאחר כריתת רחם ללא אנדומטריוזיס שיורי – ללא צורך בפרוגסטוגן)',
      outcomeSummaryHebrew: 'אסטרוגן סיסטמי בלבד (ESTROGEN_ONLY)'
    })
  },
  {
    rowId: 'REG_R3_CONTINUOUS_COMBINED_POSTMENOPAUSE',
    priority: 3,
    titleHebrew: 'רחם שמור + מעל 12 חודשי אל-ווסת (או BSO/RRSO)',
    guidelineCitation: 'BMS Progestogen & Endometrial Protection 2024',
    knowledgeSource: SUM_04,
    matches: (ctx) => ctx.needsEndometrialProtection && ctx.isPostmenopausalOver1Year,
    factsUsed: (ctx) => ({
      needsEndometrialProtection: ctx.needsEndometrialProtection,
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod,
      cyclePattern: ctx.data.cyclePattern,
      hadBsoOrRrso: ctx.data.hadBsoOrRrso
    }),
    resolve: () => ({
      regimenType: 'CONTINUOUS_COMBINED',
      regimenHebrewTitle:
        'משטר משולב רציף ללא דימום (Continuous Combined MHT – מעל 12 חודשי אל-ווסת)',
      outcomeSummaryHebrew: 'משטר משולב רציף (CONTINUOUS_COMBINED)'
    })
  },
  {
    rowId: 'REG_R4_SEQUENTIAL_COMBINED_PERIMENOPAUSE',
    priority: 4,
    titleHebrew: 'רחם שמור + פחות מ-12 חודשי אל-ווסת (פרי-מנופאוזה)',
    guidelineCitation: 'BMS Progestogen & Endometrial Protection 2024',
    knowledgeSource: SUM_04,
    matches: () => true,
    factsUsed: (ctx) => ({
      needsEndometrialProtection: ctx.needsEndometrialProtection,
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod,
      cyclePattern: ctx.data.cyclePattern
    }),
    resolve: () => ({
      regimenType: 'SEQUENTIAL_COMBINED',
      regimenHebrewTitle:
        'משטר משולב סדרתי/ציקלי או מירנה + E2 (פחות מ-12 חודשי אל-ווסת – מניעת דימומים בלתי צפויים)',
      outcomeSummaryHebrew: 'משטר משולב סדרתי/ציקלי (SEQUENTIAL_COMBINED)'
    })
  }
];

export function evaluateRegimenTable(ctx: ClinicalContext): {
  outcome: RegimenOutcome;
  trace: TableMatchRecord;
} {
  const row = REGIMEN_TABLE.find((r) => r.matches(ctx)) || REGIMEN_TABLE[REGIMEN_TABLE.length - 1];
  const resolved = row.resolve(ctx);
  return {
    outcome: {
      regimenType: resolved.regimenType,
      regimenHebrewTitle: resolved.regimenHebrewTitle
    },
    trace: {
      tableId: 'REGIMEN_TABLE',
      rowId: row.rowId,
      titleHebrew: row.titleHebrew,
      outcomeSummaryHebrew: resolved.outcomeSummaryHebrew,
      guidelineCitation: row.guidelineCitation,
      knowledgeSource: row.knowledgeSource,
      factsUsed: row.factsUsed(ctx)
    }
  };
}
