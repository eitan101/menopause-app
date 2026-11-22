import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Edit3,
  FileText,
  History,
  Pill,
  ShieldAlert,
  Stethoscope,
  TrendingDown
} from 'lucide-react';
import {
  IMS_19_SYMPTOM_ITEMS,
  SCORE_LABELS_SEVERITY,
  compareLongitudinalSymptoms,
  getSymptomEntry
} from '../../clinical-engine/imsSymptoms';
import { calculateAhaPreventRisk } from '../../clinical-engine/riskCalculators';
import {
  getSideEffectChecklistForOption,
  resolveSideEffectActions
} from '../../clinical-engine/sideEffectEngine';
import {
  BmsEndometrialCalculatorOverrides,
  ChangedDomainKey,
  ClinicalVisit,
  ClinicalVisitFollowUpContext,
  ContraceptionMethod,
  Score0To4,
  ScreeningStatus,
  Stage1Data
} from '../../clinical-engine/types';
import {
  CHANGED_DOMAIN_LABELS,
  buildPreviousVisitBrief,
  createDefaultFollowUpContext,
  detectChangedDomains,
  evaluateUnifiedVisit,
  summarizeChangesFromPreviousVisit
} from '../../clinical-engine/visitWorkflowEngine';
import { Stage1View } from '../stage1/Stage1View';

interface FollowUpVisitDataStepProps {
  visit: ClinicalVisit;
  previousVisit: ClinicalVisit;
  baselineVisit: ClinicalVisit;
  onUpdateVisit: (patch: Partial<ClinicalVisit>) => void;
  onProceedToAssessmentAndPlan: () => void;
  onPrintPreliminaryTests: () => void;
}

export const FollowUpVisitDataStep: React.FC<FollowUpVisitDataStepProps> = ({
  visit,
  previousVisit,
  baselineVisit,
  onUpdateVisit,
  onProceedToAssessmentAndPlan,
  onPrintPreliminaryTests
}) => {
  const [showAllSymptoms, setShowAllSymptoms] = useState(false);
  const [showFullStage1Editor, setShowFullStage1Editor] = useState(false);
  const [manualOpenPrevent, setManualOpenPrevent] = useState(false);
  const [manualOpenBms, setManualOpenBms] = useState(false);

  const ctx: ClinicalVisitFollowUpContext =
    visit.followUpContext || createDefaultFollowUpContext(3, (visit.visitNumber - 1) * 3);
  const data = visit.clinicalData;

  const prevBrief = useMemo(
    () => buildPreviousVisitBrief(previousVisit, baselineVisit),
    [previousVisit, baselineVisit]
  );

  const prevEval = useMemo(
    () => evaluateUnifiedVisit(previousVisit, undefined, baselineVisit),
    [previousVisit, baselineVisit]
  );

  const currEval = useMemo(
    () => evaluateUnifiedVisit(visit, previousVisit, baselineVisit),
    [visit, previousVisit, baselineVisit]
  );

  const autoChangedDomains = useMemo(
    () => detectChangedDomains(previousVisit.clinicalData, data),
    [previousVisit.clinicalData, data]
  );

  const allMarkedDomains = useMemo(() => {
    const set = new Set<ChangedDomainKey>([
      ...autoChangedDomains,
      ...(ctx.manuallyMarkedChangedDomains || [])
    ]);
    return Array.from(set);
  }, [autoChangedDomains, ctx.manuallyMarkedChangedDomains]);

  const changeBullets = useMemo(
    () => summarizeChangesFromPreviousVisit(previousVisit, visit),
    [previousVisit, visit]
  );

  const symDelta = useMemo(
    () =>
      compareLongitudinalSymptoms(
        baselineVisit.clinicalData.symptoms,
        data.symptoms,
        previousVisit.clinicalData.symptoms
      ),
    [baselineVisit.clinicalData.symptoms, data.symptoms, previousVisit.clinicalData.symptoms]
  );

  const sideEffectChecklist = useMemo(
    () =>
      getSideEffectChecklistForOption(
        prevEval.chosenCard,
        prevEval.effectiveSelectedPlan.includeTestosterone
      ),
    [prevEval.chosenCard, prevEval.effectiveSelectedPlan.includeTestosterone]
  );

  const sideEffectActions = useMemo(
    () =>
      resolveSideEffectActions(
        ctx.reportedSideEffectIds,
        prevEval.effectiveSelectedPlan.includeTestosterone
      ),
    [ctx.reportedSideEffectIds, prevEval.effectiveSelectedPlan.includeTestosterone]
  );

  const preventResult = useMemo(() => calculateAhaPreventRisk(data), [data]);
  const showPrevent =
    manualOpenPrevent ||
    Boolean(currEval.followUpSuite?.shouldAutoOpenPreventInFollowUp);
  const showBms =
    manualOpenBms ||
    Boolean(currEval.followUpSuite?.shouldAutoOpenBmsBleedingCalculator);

  const isOnNk3 = Boolean(
    prevEval.effectiveSelectedPlan.selectedPrimaryOptionId?.includes('nk3')
  );

  const updateClinicalData = (patch: Partial<Stage1Data>) => {
    onUpdateVisit({
      clinicalData: { ...data, ...patch }
    });
  };

  const updateCtx = (patch: Partial<ClinicalVisitFollowUpContext>) => {
    onUpdateVisit({
      followUpContext: { ...ctx, ...patch }
    });
  };

  const toggleManualDomain = (dom: ChangedDomainKey) => {
    const current = ctx.manuallyMarkedChangedDomains || [];
    const next = current.includes(dom)
      ? current.filter((d) => d !== dom)
      : [...current, dom];
    updateCtx({ manuallyMarkedChangedDomains: next });
  };

  const handleWeightChange = (weightKg: number) => {
    const heightM = data.heightCm > 0 ? data.heightCm / 100 : 1.64;
    const bmi =
      weightKg > 0 && data.heightCm > 0
        ? Number((weightKg / (heightM * heightM)).toFixed(1))
        : data.bmi;
    updateClinicalData({ weightKg, bmi });
  };

  const updateSymptomSeverity = (id: string, val: Score0To4) => {
    const prevEntry = getSymptomEntry(data.symptoms, id);
    const updated = { ...prevEntry, severity: val };
    if (val > 0 && prevEntry.importance === 0) {
      updated.importance = val;
    }
    if (val === 0 && updated.frequency !== undefined) {
      updated.frequency = 0;
    }
    updateClinicalData({
      symptoms: {
        ...data.symptoms,
        [id]: updated
      }
    });
  };

  const toggleSideEffect = (seId: string) => {
    const exists = ctx.reportedSideEffectIds.includes(seId);
    const next = exists
      ? ctx.reportedSideEffectIds.filter((x) => x !== seId)
      : [...ctx.reportedSideEffectIds, seId];
    updateCtx({ reportedSideEffectIds: next });
  };

  const updateBmsOverride = (patch: Partial<BmsEndometrialCalculatorOverrides>) => {
    updateCtx({
      bmsEndometrialOverrides: {
        ...(ctx.bmsEndometrialOverrides || {}),
        ...patch
      }
    });
  };

  const visibleSymptomRows = symDelta.rows.filter((r) =>
    showAllSymptoms
      ? true
      : r.baselineSeverity > 0 || (r.previousSeverity || 0) > 0 || r.currentSeverity > 0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* =================================================================== */}
      {/* תקציר הביקור הקודם + הגדרת מועד הביקור הנוכחי */}
      {/* =================================================================== */}
      <section className="bg-gradient-to-l from-slate-900 via-teal-950 to-slate-900 text-white rounded-3xl shadow-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-500/20 border border-teal-400/30">
              <History className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">
                תקציר הביקור הקודם: {prevBrief.visitLabel} ({prevBrief.visitDate})
              </h2>
              <p className="text-xs text-teal-200/90">
                עברי על תקציר הביקור הקודם וסמני למטה רק היכן חלו שינויים באיסוף הנתונים או בתגובה לטיפול
              </p>
            </div>
          </div>

          {/* תאריך הביקור הנוכחי וחודשים שחלפו */}
          <div className="flex flex-wrap items-center gap-3 bg-white/10 border border-white/15 px-3.5 py-2 rounded-2xl text-xs">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-teal-300" />
              <span className="text-teal-100">תאריך ביקור #{visit.visitNumber}:</span>
              <input
                type="date"
                value={visit.visitDate}
                onChange={(e) => onUpdateVisit({ visitDate: e.target.value })}
                className="bg-slate-900/80 text-white border border-white/25 rounded-lg px-2 py-1 text-xs"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-teal-100">חודשים מתחילת הטיפול:</span>
              <input
                type="number"
                min={1}
                max={240}
                value={ctx.monthsSinceTreatmentStart}
                onChange={(e) =>
                  updateCtx({ monthsSinceTreatmentStart: Math.max(1, Number(e.target.value) || 3) })
                }
                className="w-16 bg-slate-900/80 text-white border border-white/25 rounded-lg px-2 py-1 text-xs text-center"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 space-y-1.5">
            <div className="font-bold text-teal-300">הטיפול הפעיל מהביקור הקודם:</div>
            <div className="font-bold text-white">
              {prevBrief.fullTreatmentAtPrevVisit.primarySystemicTitle}
            </div>
            <p className="text-teal-100/90 text-[11px]">
              {prevBrief.fullTreatmentAtPrevVisit.primarySystemicProductAndSchedule}
            </p>
            {prevBrief.fullTreatmentAtPrevVisit.localGsmSummaries.length > 0 && (
              <div className="text-emerald-200 text-[11px] pt-1">
                + מקומי: {prevBrief.fullTreatmentAtPrevVisit.localGsmSummaries.join(' | ')}
              </div>
            )}
            {prevBrief.fullTreatmentAtPrevVisit.testosteroneSummary && (
              <div className="text-amber-200 text-[11px]">
                + {prevBrief.fullTreatmentAtPrevVisit.testosteroneSummary}
              </div>
            )}
          </div>

          <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 space-y-1.5">
            <div className="font-bold text-teal-300">
              תסמינים ומדדים בביקור הקודם (IMS: {prevBrief.totalImsScore}/76):
            </div>
            <p className="text-white font-medium">{prevBrief.vitalsSummary}</p>
            {prevBrief.topSymptomsSummary.length > 0 ? (
              <ul className="list-disc pr-4 text-teal-100/90 text-[11px] space-y-0.5">
                {prevBrief.topSymptomsSummary.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            ) : (
              <p className="text-teal-100/70">ללא תסמינים מדורגים בביקור הקודם.</p>
            )}
          </div>

          <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 space-y-1.5">
            <div className="font-bold text-amber-300">בדיקות שהוגדרו להשלמה / מעקב בביקור הקודם:</div>
            {prevBrief.pendingTestsFromPrevVisit.length > 0 ? (
              <ul className="list-disc pr-4 text-teal-50 text-[11px] space-y-1">
                {prevBrief.pendingTestsFromPrevVisit.slice(0, 4).map((t, idx) => (
                  <li key={idx}>{t}</li>
                ))}
              </ul>
            ) : (
              <p className="text-emerald-200">לא היו בדיקות פתוחות להשלמה בביקור הקודם.</p>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* =============================================================== */}
          {/* 1. שינוי בסימפטומים מול ביקור קודם ובסיס */}
          {/* =============================================================== */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-teal-600" />
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    1. עדכון סימפטומים והשוואה מול ביקור קודם וביקור הבסיס
                  </h3>
                  <p className="text-xs text-slate-500">{symDelta.summaryHebrew}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAllSymptoms(!showAllSymptoms)}
                className="text-xs font-bold text-teal-700 hover:text-teal-900 bg-teal-50 px-3 py-1.5 rounded-xl border border-teal-200"
              >
                {showAllSymptoms ? 'הצג רק תסמינים פעילים' : 'הצג את כל 19 סעיפי IMS (להוספת תסמין חדש)'}
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {visibleSymptomRows.length === 0 && (
                <p className="text-slate-500 p-3 bg-slate-50 rounded-xl">
                  לא סומנו תסמינים פעילים בביקור הקודם – לחצי על "הצג את כל 19 סעיפי IMS" אם הופיע תסמין חדש.
                </p>
              )}
              {visibleSymptomRows.map((row) => {
                const badgeColor =
                  row.statusHebrew === 'RESOLVED' || row.statusHebrew === 'IMPROVED'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : row.statusHebrew === 'WORSENED'
                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                    : 'bg-slate-100 text-slate-700 border-slate-200';
                const badgeText =
                  row.statusHebrew === 'RESOLVED'
                    ? 'חלף לחלוטין ✓'
                    : row.statusHebrew === 'IMPROVED'
                    ? `השתפר (${row.deltaFromBaseline})`
                    : row.statusHebrew === 'WORSENED'
                    ? `החמיר (+${row.deltaFromBaseline})`
                    : 'ללא שינוי';

                return (
                  <div
                    key={row.item.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900">
                        {row.item.number}. {row.item.shortTitleHebrew}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ביקור #1 (בסיס): <strong>{row.baselineSeverity}/4</strong> | ביקור קודם:{' '}
                        <strong>{row.previousSeverity ?? row.baselineSeverity}/4</strong> | חשיבות למטופלת:{' '}
                        <strong>{row.baselineImportance}/4</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {([0, 1, 2, 3, 4] as Score0To4[]).map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => updateSymptomSeverity(row.item.id, sc)}
                            title={SCORE_LABELS_SEVERITY[sc]}
                            className={`w-7 h-7 rounded-lg text-xs font-bold border transition ${
                              row.currentSeverity === sc
                                ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-teal-50'
                            }`}
                          >
                            {sc}
                          </button>
                        ))}
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeColor}`}>
                        {badgeText}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* =============================================================== */}
          {/* 2. תופעות לוואי של הטיפול הקיים + טריאז׳ דימומים ומחשבון BMS */}
          {/* =============================================================== */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <span>2. בירור תופעות לוואי של הטיפול שניתן ודימומים לא צפויים (BMS 2024)</span>
              </h3>
              <p className="text-xs text-slate-500">
                מותאם לתכשיר הפעיל מהביקור הקודם ({prevBrief.fullTreatmentAtPrevVisit.primarySystemicTitle})
              </p>
            </div>

            <div className="space-y-2 text-xs">
              {sideEffectChecklist.map((se) => {
                const checked = ctx.reportedSideEffectIds.includes(se.id);
                return (
                  <label
                    key={se.id}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                      checked
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-slate-50/60 border-slate-200 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSideEffect(se.id)}
                      className="w-4 h-4 mt-0.5 rounded text-amber-600"
                    />
                    <div className="space-y-0.5">
                      <div className="font-bold">{se.labelHebrew}</div>
                      {checked && (
                        <p className="text-[11px] text-amber-900 leading-relaxed">
                          הנחיית ניהול: {se.managementAdviceHebrew}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {isOnNk3 && (
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs space-y-2">
                <label className="block font-bold text-indigo-950">
                  ניטור אנזימי כבד (ALT / AST / בילירובין) תחת ויוזה (Veoza – חובה בחודשים 1, 2, 3, 6, 9):
                </label>
                <select
                  value={ctx.veozaAltAstNormal}
                  onChange={(e) =>
                    updateCtx({
                      veozaAltAstNormal: e.target
                        .value as ClinicalVisitFollowUpContext['veozaAltAstNormal']
                    })
                  }
                  className="w-full p-2.5 border border-indigo-300 rounded-xl bg-white"
                >
                  <option value="NORMAL">בדיקת תפקודי כבד בוצעה ותקינה</option>
                  <option value="ELEVATED_UNDER_3X">עלייה קלה (עד פי 3 מהנורמה) – מעקב צמוד ללא תסמינים</option>
                  <option value="CRITICAL_OVER_3X">
                    עלייה מעל פי 3 מהנורמה (&gt;3x ULN) או עם בילירובין גבוה – חובת הפסקה מיידית!
                  </option>
                  <option value="NOT_APPLICABLE">טרם בוצעה הבדיקה החודש</option>
                </select>
              </div>
            )}

            {/* דימומים לא סדירים + מחשבון BMS */}
            {!data.hadHysterectomy && (
              <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-extrabold text-rose-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ctx.hasNewBleeding}
                      onChange={(e) => updateCtx({ hasNewBleeding: e.target.checked })}
                      className="w-4 h-4 rounded text-rose-600"
                    />
                    <span>הופיע דימום נרתיקי לא צפוי / הכתמות תחת הטיפול</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setManualOpenBms(!manualOpenBms)}
                    className="flex items-center gap-1 text-[11px] font-bold text-rose-800 hover:underline"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>{showBms ? 'סגור מחשבון BMS' : 'פתח מחשבון BMS לסיכון סרטן הרחם'}</span>
                  </button>
                </div>

                {showBms && (
                  <div className="bg-white rounded-xl border border-rose-200 p-3.5 space-y-3">
                    <div className="font-bold text-rose-900">
                      מחשבון BMS 2024 לגורמי סיכון לסרטן הרחם וטריאז׳ אולטרסאונד נרתיקי (TVS):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ctx.isBleedingHeavyOrProlonged}
                          onChange={(e) =>
                            updateCtx({ isBleedingHeavyOrProlonged: e.target.checked })
                          }
                        />
                        <span>דימום כבד או ממושך</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ctx.hasRecentDoseChangeIn3Months}
                          onChange={(e) =>
                            updateCtx({ hasRecentDoseChangeIn3Months: e.target.checked })
                          }
                        />
                        <span>שינוי מינון / החלפת תכשיר ב-3 החודשים האחרונים</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(ctx.bmsEndometrialOverrides?.unopposedOrInsufficientProgestogen)}
                          onChange={(e) =>
                            updateBmsOverride({
                              unopposedOrInsufficientProgestogen: e.target.checked
                            })
                          }
                        />
                        <span>גורם מז׳ורי: נטילת אסטרוגן ללא היענות מלאה לפרוגסטוגן</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(ctx.bmsEndometrialOverrides?.sequentialHrtOver5YearsAgeOver45)}
                          onChange={(e) =>
                            updateBmsOverride({
                              sequentialHrtOver5YearsAgeOver45: e.target.checked
                            })
                          }
                        />
                        <span>גורם מז׳ורי: משטר מחזורי (sHRT) מעל 5 שנים מעל גיל 45</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          עובי רירית הרחם ב-TVS במ"מ (אם כבר בוצע):
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={ctx.tvsThicknessMm ?? ''}
                          onChange={(e) =>
                            updateCtx({
                              tvsThicknessMm: e.target.value ? Number(e.target.value) : undefined
                            })
                          }
                          placeholder="לדוגמה: 3.5 או 6"
                          className="w-full p-2 border rounded-lg"
                        />
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer pt-5">
                        <input
                          type="checkbox"
                          checked={Boolean(ctx.stoppedHrt4WeeksAgoAndResolved)}
                          onChange={(e) =>
                            updateCtx({ stoppedHrt4WeeksAgoAndResolved: e.target.checked })
                          }
                        />
                        <span>הטיפול הופסק ל-4 שבועות והדימום פסק לחלוטין</span>
                      </label>
                    </div>

                    {currEval.followUpSuite?.bleedingTriage && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 space-y-1">
                        <div className="font-extrabold">
                          פלט מחשבון BMS ({currEval.followUpSuite.bleedingTriage.urgency}):{' '}
                          {currEval.followUpSuite.bleedingTriage.headline}
                        </div>
                        <ul className="list-disc pr-4 space-y-0.5 text-[11px]">
                          {currEval.followUpSuite.bleedingTriage.actionSteps.map(
                            (rec, i) => (
                              <li key={i}>{rec}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                הערות חופשיות לגבי סבילות הטיפול ותופעות לוואי:
              </label>
              <input
                type="text"
                value={ctx.sideEffectsFreeText}
                onChange={(e) => updateCtx({ sideEffectsFreeText: e.target.value })}
                placeholder="פרטי תופעות לוואי נוספות או אופן הנטילה בפועל..."
                className="w-full p-2.5 text-xs border border-slate-300 rounded-xl"
              />
            </div>
          </section>

          {/* =============================================================== */}
          {/* 3. סימון שינויים באיסוף הנתונים מול הביקור הקודם */}
          {/* =============================================================== */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-teal-600" />
                  <span>3. סימון שינויים באיסוף הנתונים מאז הביקור הקודם</span>
                </h3>
                <p className="text-xs text-slate-500">
                  עדכני רק את הסעיפים שבהם חל שינוי (מדדים, בדיקות שחזרו, תרופות חדשות או אבחנה חדשה)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFullStage1Editor(!showFullStage1Editor)}
                className="flex items-center gap-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl border border-slate-300 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>
                  {showFullStage1Editor
                    ? 'סגור עריכה מלאה של כלל הסעיפים'
                    : 'פתח טופס עריכה מלא של כל סעיפי הנתונים'}
                </span>
              </button>
            </div>

            {/* א. מדדים ואורח חיים */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">א. מדדים ואורח חיים (משקל, BMI, לחץ דם, עישון):</span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    allMarkedDomains.includes('VITALS_LIFESTYLE')
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {allMarkedDomains.includes('VITALS_LIFESTYLE')
                    ? 'עודכן בביקור זה ✎'
                    : 'ללא שינוי מהביקור הקודם ✓'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    משקל ק"ג (קודם: {previousVisit.clinicalData.weightKg || '-'})
                  </label>
                  <input
                    type="number"
                    value={data.weightKg || ''}
                    onChange={(e) => handleWeightChange(Number(e.target.value) || 0)}
                    className="w-full p-2 border rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    ל"ד סיסטולי (קודם: {previousVisit.clinicalData.bpSystolic || '-'})
                  </label>
                  <input
                    type="number"
                    value={data.bpSystolic || ''}
                    onChange={(e) => updateClinicalData({ bpSystolic: Number(e.target.value) || 0 })}
                    className="w-full p-2 border rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    ל"ד דיאסטולי (קודם: {previousVisit.clinicalData.bpDiastolic || '-'})
                  </label>
                  <input
                    type="number"
                    value={data.bpDiastolic || ''}
                    onChange={(e) =>
                      updateClinicalData({ bpDiastolic: Number(e.target.value) || 0 })
                    }
                    className="w-full p-2 border rounded-xl bg-white"
                  />
                </div>
                <div className="flex flex-col justify-center gap-1.5 pt-2">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.isSmoker}
                      onChange={(e) => updateClinicalData({ isSmoker: e.target.checked })}
                    />
                    <span>מעשנת</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.exerciseRegular}
                      onChange={(e) => updateClinicalData({ exerciseRegular: e.target.checked })}
                    />
                    <span>פעילות גופנית סדירה</span>
                  </label>
                </div>
              </div>

              {showPrevent && preventResult.isApplicable && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <Calculator className="w-4 h-4 text-amber-700" />
                    <span>
                      מחשבון AHA PREVENT™ מעודכן לביקור זה:{' '}
                      {preventResult.hasCompleteLabInputs
                        ? `סיכון 10 שנים ל-CVD: ${preventResult.risk10YearTotalCvd}%`
                        : 'להשלמת חישוב הזיני כולסטרול ו-eGFR בטופס המלא'}
                    </span>
                  </div>
                  <p className="text-[11px]">{preventResult.bp2025GuidanceHebrew}</p>
                </div>
              )}
            </div>

            {/* ב. בדיקות סקר ומעבדה שחזרו מאז הביקור הקודם */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">ב. עדכון בדיקות סקר ומעבדה שהושלמו:</span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    allMarkedDomains.includes('SCREENING_LABS')
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {allMarkedDomains.includes('SCREENING_LABS')
                    ? 'עודכן בביקור זה ✎'
                    : 'ללא שינוי ✓'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">ממוגרפיה / הדמיית שד</label>
                  <select
                    value={data.mammographyStatus}
                    onChange={(e) =>
                      updateClinicalData({ mammographyStatus: e.target.value as ScreeningStatus })
                    }
                    className="w-full p-2 border rounded-xl bg-white"
                  >
                    <option value="UP_TO_DATE_NORMAL">תקינה ועדכנית ✓</option>
                    <option value="NOT_PERFORMED">טרם בוצעה</option>
                    <option value="OVERDUE">באיחור</option>
                    <option value="ABNORMAL_SUSPECTED">ממצא הדורש בירור!</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">פאפ / HPV</label>
                  <select
                    value={data.papHpvStatus}
                    onChange={(e) =>
                      updateClinicalData({ papHpvStatus: e.target.value as ScreeningStatus })
                    }
                    className="w-full p-2 border rounded-xl bg-white"
                  >
                    <option value="UP_TO_DATE_NORMAL">תקין ועדכני ✓</option>
                    <option value="NOT_PERFORMED">טרם בוצע</option>
                    <option value="OVERDUE">באיחור</option>
                    <option value="ABNORMAL_SUSPECTED">ממצא חריג</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    רמת Estradiol בדם (pmol/L, לבקרת ספיגה עורית)
                  </label>
                  <input
                    type="number"
                    value={data.estradiolSerumLevel ?? ''}
                    onChange={(e) =>
                      updateClinicalData({
                        estradiolSerumLevel: e.target.value ? Number(e.target.value) : undefined
                      })
                    }
                    placeholder="אופציונלי"
                    className="w-full p-2 border rounded-xl bg-white"
                  />
                </div>
              </div>
            </div>

            {/* ג. שינויים בתרופות קבועות, מחלות רקע או אמצעי מניעה */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">
                  ג. שינויים בתרופות קבועות, רקע רפואי או אמצעי מניעה:
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    allMarkedDomains.some((d) =>
                      ['MEDICATIONS', 'MEDICAL_HISTORY', 'GYNECOLOGY_CONTRACEPTION'].includes(d)
                    )
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {allMarkedDomains.some((d) =>
                    ['MEDICATIONS', 'MEDICAL_HISTORY', 'GYNECOLOGY_CONTRACEPTION'].includes(d)
                  )
                    ? 'סומן שינוי ✎'
                    : 'אומת – ללא שינוי ✓'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingGlp1}
                    onChange={(e) =>
                      updateClinicalData({
                        medications: {
                          ...data.medications,
                          hasGlp1OrMetabolicMeds:
                            e.target.checked || data.medications.hasGlp1OrMetabolicMeds,
                          takingGlp1: e.target.checked,
                          glp1RecentInitOrDoseEscalation: e.target.checked
                        }
                      })
                    }
                  />
                  <span>נוטלת זריקת GLP-1 / GIP (אוזמפיק / וויגובי / מונג׳רו)</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingLamotrigine}
                    onChange={(e) =>
                      updateClinicalData({
                        medications: {
                          ...data.medications,
                          hasNeuroAntiepilepticMeds:
                            e.target.checked || data.medications.hasNeuroAntiepilepticMeds,
                          takingLamotrigine: e.target.checked
                        }
                      })
                    }
                  />
                  <span>נוטלת למוטריג׳ין (Lamictal)</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medicalHistory.breastCancerHistory}
                    onChange={(e) =>
                      updateClinicalData({
                        medicalHistory: {
                          ...data.medicalHistory,
                          hasMalignancyOrBreastHistory:
                            e.target.checked || data.medicalHistory.hasMalignancyOrBreastHistory,
                          breastCancerHistory: e.target.checked
                        }
                      })
                    }
                  />
                  <span>אבחנה חדשה בשד / התווית נגד חדשה לטיפול הורמונלי</span>
                </label>

                <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200">
                  <span className="font-semibold shrink-0">אמצעי מניעה:</span>
                  <select
                    value={data.contraception.currentMethod}
                    onChange={(e) =>
                      updateClinicalData({
                        contraception: {
                          ...data.contraception,
                          currentMethod: e.target.value as ContraceptionMethod
                        }
                      })
                    }
                    className="w-full p-1 border rounded-lg bg-white text-xs"
                  >
                    <option value="NONE">ללא</option>
                    <option value="MIRENA_52MG">התקן מירנה 52 מ"ג</option>
                    <option value="LOW_DOSE_IUS_KYLEENA">קיילינה / ג׳נס</option>
                    <option value="COPPER_IUD">התקן נחושת</option>
                    <option value="POP_CERAZETTE">גלולות פרוגסטרון בלבד (סרזט / פומיניק / דיאמילה)</option>
                    <option value="CHC_PILL_PATCH_RING">גלולות משולבות / אוורה / נובהרינג</option>
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={ctx.changeSummaryNotes}
                onChange={(e) => updateCtx({ changeSummaryNotes: e.target.value })}
                placeholder="פירוט חופשי על שינויים ברקע הרפואי, תרופות חדשות או אירועים בין הביקורים..."
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              />
            </div>

            {/* פתיחת טופס איסוף הנתונים המלא של שלב 1 לעריכה עמוקה לפי צורך */}
            {showFullStage1Editor && (
              <div className="pt-4 border-t-2 border-teal-200">
                <div className="mb-3 p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs font-bold text-teal-900">
                  טופס איסוף הנתונים המלא של ביקור #{visit.visitNumber} – כל שינוי כאן מתעדכן בביקור הנוכחי בלבד ושומר על היסטוריית הביקורים הקודמים:
                </div>
                <Stage1View
                  data={data}
                  onChange={updateClinicalData}
                  onProceedToStage2={onProceedToAssessmentAndPlan}
                  onPrintPatientInstructions={onPrintPreliminaryTests}
                />
              </div>
            )}
          </section>
        </div>

        {/* ================================================================= */}
        {/* סרגל צד: סיכום השינויים שסומנו בביקור + מעבר להמלצות */}
        {/* ================================================================= */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3 text-xs">
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
              <Activity className="w-4 h-4 text-teal-600" />
              <span>סיכום השינויים שזוהו בביקור #{visit.visitNumber}</span>
            </h3>

            {allMarkedDomains.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {allMarkedDomains.map((dom) => (
                  <button
                    key={dom}
                    type="button"
                    onClick={() => toggleManualDomain(dom)}
                    className="text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full"
                  >
                    {CHANGED_DOMAIN_LABELS[dom]}
                  </button>
                ))}
              </div>
            )}

            <ul className="space-y-1.5 text-slate-700 leading-relaxed">
              {changeBullets.map((b, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-teal-600 font-bold">•</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            {sideEffectActions.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                <div className="font-bold">מענה מומלץ לתופעות הלוואי שסומנו:</div>
                {sideEffectActions.map((act, i) => (
                  <p key={i} className="text-[11px]">
                    • {act}
                  </p>
                ))}
              </div>
            )}

            {currEval.completenessGate.blockingReasons.length > 0 && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 space-y-1">
                <div className="font-bold flex items-center gap-1">
                  <AlertOctagon className="w-4 h-4" />
                  <span>דגלי בטיחות הדורשים התייחסות:</span>
                </div>
                {currEval.completenessGate.blockingReasons.map((r, i) => (
                  <p key={i} className="text-[11px]">
                    • {r}
                  </p>
                ))}
              </div>
            )}

            <div className="pt-2 space-y-2">
              <button
                type="button"
                disabled={!currEval.completenessGate.isPassed}
                onClick={onProceedToAssessmentAndPlan}
                className={`w-full py-3 px-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition ${
                  currEval.completenessGate.isPassed
                    ? 'bg-teal-700 hover:bg-teal-800 text-white cursor-pointer'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <span>המשך להמלצות לעדכון טיפול ובדיקות</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
