import { TableMatchRecord } from '../explain/traceTypes';
import { ClinicalContext, DecisionTableRow } from '../rules/ruleTypes';
import { EstrogenDoseTier } from '../types';

export interface DoseTierOutcome {
  estrogenDoseTier: EstrogenDoseTier;
  estrogenDoseTierReasonHebrew: string;
  estrogelDoseText: string;
  evorelDoseText: string;
}

const SUM_03 = 'knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md';
const SUM_07 = 'knowledge/summaries/07-poi-early-menopause-and-contraception.md';

export const DOSE_TIER_TABLE: DecisionTableRow<ClinicalContext, DoseTierOutcome>[] = [
  {
    rowId: 'TIER_R1_POI_OR_EARLY_UNDER_45',
    priority: 1,
    titleHebrew: 'POI / מנופאוזה מוקדמת או כירורגית מתחת לגיל 45',
    guidelineCitation: 'ASRM/ESHRE/IMS POI 2024 / BMS 2024 / ד"ר שקלאי',
    knowledgeSource: SUM_07,
    matches: (ctx) =>
      ctx.straw.stage === 'POI' ||
      ctx.straw.stage === 'EARLY_MENOPAUSE' ||
      (ctx.straw.stage === 'SURGICAL_MENOPAUSE' && ctx.data.age > 0 && ctx.data.age < 45),
    factsUsed: (ctx) => ({
      strawStage: ctx.straw.stage,
      age: ctx.data.age,
      hadBsoOrRrso: ctx.data.hadBsoOrRrso
    }),
    resolve: () => ({
      estrogenDoseTier: 'MODERATE_HIGH_PHYSIOLOGIC',
      estrogenDoseTierReasonHebrew:
        'POI / מנופאוזה מוקדמת או כירורגית מתחת לגיל 45: נדרש מינון אסטרדיול פיזיולוגי גבוה יותר (למשל Estrogel 2–4 מנות או Evorel 100 / מדבקה וחצי של Evorel 50) להגנה על העצם, העורקים והמוח – עם הכפלה פרופורציונלית של הפרוגסטוגן ברחם שמור!',
      estrogelDoseText:
        '2–3 מנות ביום (1.5–2.25 מ"ג E2; ניתן לעלות עד 4 מנות לפי תגובה ורמת E2 בדם)',
      evorelDoseText:
        'מדבקת Evorel 100 (או מדבקה וחצי של Evorel 50 = 75 מק"ג) פעמיים בשבוע',
      outcomeSummaryHebrew: 'מינון פיזיולוגי בינוני-גבוה (MODERATE_HIGH_PHYSIOLOGIC)'
    })
  },
  {
    rowId: 'TIER_R2_AGE_60_OR_10Y_POSTMENOPAUSE',
    priority: 2,
    titleHebrew: 'גיל ≥60 או ≥10 שנים מהווסת האחרונה',
    guidelineCitation: 'NICE NG23 2024 / BMS / Timing Hypothesis',
    knowledgeSource: SUM_03,
    matches: (ctx) => ctx.data.age >= 60 || ctx.data.monthsSinceLastPeriod >= 120,
    factsUsed: (ctx) => ({
      age: ctx.data.age,
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod
    }),
    resolve: () => ({
      estrogenDoseTier: 'LOW',
      estrogenDoseTierReasonHebrew:
        'גיל ≥60 או מעל 10 שנים מהווסת האחרונה: העדפה לקו ראשון לא-הורמונלי או אסטרדיול עורי במינון נמוך/אולטרה-נמוך בלבד בהחלטה משותפת.',
      estrogelDoseText: 'מנה אחת / חצי סרגל ביום (0.75 מ"ג E2)',
      evorelDoseText: 'חצי מדבקת Evorel 50 (25 מק"ג בגזירה אלכסונית) פעמיים בשבוע',
      outcomeSummaryHebrew: 'מינון נמוך / אולטרה-נמוך (LOW)'
    })
  },
  {
    rowId: 'TIER_R3_TYPICAL_TRANSITION_45_59',
    priority: 3,
    titleHebrew: 'גיל מעבר טיפוסי (45–59, מתחת ל-10 שנים מווסת)',
    guidelineCitation: 'NICE NG23 2024 / BMS / Red Whale',
    knowledgeSource: SUM_03,
    matches: () => true,
    factsUsed: (ctx) => ({
      age: ctx.data.age,
      strawStage: ctx.straw.stage,
      monthsSinceLastPeriod: ctx.data.monthsSinceLastPeriod
    }),
    resolve: () => ({
      estrogenDoseTier: 'STANDARD',
      estrogenDoseTierReasonHebrew:
        'גיל מעבר טיפוסי (45–59): התחלה במינון תקני-נמוך וטיטרציה לפי תגובה קלינית לאחר 8–12 שבועות.',
      estrogelDoseText: '1–2 מנות ביום (0.75–1.5 מ"ג E2)',
      evorelDoseText: 'מדבקת Evorel 50 פעמיים בשבוע',
      outcomeSummaryHebrew: 'מינון התחלתי תקני (STANDARD)'
    })
  }
];

export function evaluateDoseTierTable(ctx: ClinicalContext): {
  outcome: DoseTierOutcome;
  trace: TableMatchRecord;
} {
  const row = DOSE_TIER_TABLE.find((r) => r.matches(ctx)) || DOSE_TIER_TABLE[DOSE_TIER_TABLE.length - 1];
  const resolved = row.resolve(ctx);
  return {
    outcome: {
      estrogenDoseTier: resolved.estrogenDoseTier,
      estrogenDoseTierReasonHebrew: resolved.estrogenDoseTierReasonHebrew,
      estrogelDoseText: resolved.estrogelDoseText,
      evorelDoseText: resolved.evorelDoseText
    },
    trace: {
      tableId: 'DOSE_TIER_TABLE',
      rowId: row.rowId,
      titleHebrew: row.titleHebrew,
      outcomeSummaryHebrew: resolved.outcomeSummaryHebrew,
      guidelineCitation: row.guidelineCitation,
      knowledgeSource: row.knowledgeSource,
      factsUsed: row.factsUsed(ctx)
    }
  };
}
