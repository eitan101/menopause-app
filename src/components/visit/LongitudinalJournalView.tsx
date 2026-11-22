import React, { useMemo, useState } from 'react';
import {
  Activity,
  CalendarPlus,
  Edit3,
  History,
  LineChart,
  Printer,
  TrendingDown
} from 'lucide-react';
import {
  IMS_19_SYMPTOM_ITEMS,
  getSymptomEntry,
  summarizeSymptoms
} from '../../clinical-engine/imsSymptoms';
import { calculateAhaPreventRisk } from '../../clinical-engine/riskCalculators';
import { ClinicalVisit, PatientRecord } from '../../clinical-engine/types';
import {
  evaluateUnifiedVisit,
  summarizeChangesFromPreviousVisit
} from '../../clinical-engine/visitWorkflowEngine';
import { FullActiveTreatmentCard } from './FullActiveTreatmentCard';

interface LongitudinalJournalViewProps {
  record: PatientRecord;
  visits: ClinicalVisit[];
  onJumpToVisit: (visitId: string, subStep?: 'DATA_COLLECTION' | 'ASSESSMENT_AND_PLAN') => void;
  onOpenNewVisit: () => void;
  onPrintEmrSummary: () => void;
}

export const LongitudinalJournalView: React.FC<LongitudinalJournalViewProps> = ({
  visits,
  onJumpToVisit,
  onOpenNewVisit,
  onPrintEmrSummary
}) => {
  const [showAll19Symptoms, setShowAll19Symptoms] = useState(false);

  const baselineVisit = visits[0];

  const evaluatedVisits = useMemo(
    () =>
      visits.map((v, idx) => ({
        visit: v,
        prevVisit: idx > 0 ? visits[idx - 1] : undefined,
        evaluation: evaluateUnifiedVisit(v, idx > 0 ? visits[idx - 1] : undefined, baselineVisit),
        symMetrics: summarizeSymptoms(v.clinicalData.symptoms),
        prevent: calculateAhaPreventRisk(v.clinicalData),
        changesText:
          idx > 0 ? summarizeChangesFromPreviousVisit(visits[idx - 1], v) : ['ביקור ראשון – איסוף נתוני בסיס והגדרת תוכנית ראשונית.']
      })),
    [visits, baselineVisit]
  );

  const latestEvaluated = evaluatedVisits[evaluatedVisits.length - 1];

  const symptomRows = useMemo(() => {
    return IMS_19_SYMPTOM_ITEMS.filter((item) => {
      if (showAll19Symptoms) return true;
      return visits.some((v) => getSymptomEntry(v.clinicalData.symptoms, item.id).severity > 0);
    });
  }, [visits, showAll19Symptoms]);

  const firstScore = evaluatedVisits[0]?.symMetrics.totalSeverityScore || 0;
  const latestScore = latestEvaluated?.symMetrics.totalSeverityScore || 0;
  const cumulativeImprovement =
    firstScore > 0 ? Math.round(((firstScore - latestScore) / firstScore) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* כותרת מבט-על וכפתורי פעולה */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <LineChart className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              יומן טיפול ומעקב קליני לאורך זמן ({visits.length} ביקורים)
            </h2>
            <p className="text-xs text-slate-500">
              מבט אורכי על התפתחות התסמינים, המדדים, הבדיקות ותוכנית הטיפול מביקור #1 ועד היום
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={onPrintEmrSummary}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold px-3.5 py-2 rounded-xl transition"
          >
            <Printer className="w-4 h-4" />
            <span>הדפסה / ייצוא סיכום יומן מלא (EMR)</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewVisit}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-4 py-2 rounded-xl shadow-sm transition"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>+ פתיחת ביקור #{visits.length + 1} (מעקב)</span>
          </button>
        </div>
      </div>

      {/* הטיפול המלא הפעיל כיום (לפי הביקור האחרון) */}
      {latestEvaluated && (
        <FullActiveTreatmentCard
          visitNumber={latestEvaluated.visit.visitNumber}
          visitDate={latestEvaluated.visit.visitDate}
          summary={latestEvaluated.evaluation.fullTreatmentSummary}
        />
      )}

      {/* =================================================================== */}
      {/* 1. טבלת מגמת סימפטומים לאורך הביקורים */}
      {/* =================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-teal-600" />
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                1. מגמת התסמינים לאורך הביקורים (שאלון IMS)
              </h3>
              <p className="text-[11px] text-slate-500">
                ציון חומרה כולל בביקור #1: <strong>{firstScore}/76</strong> ← כיום:{' '}
                <strong>{latestScore}/76</strong> (
                {cumulativeImprovement >= 0
                  ? `שיפור מצטבר של ${cumulativeImprovement}%`
                  : `עלייה של ${Math.abs(cumulativeImprovement)}%`}
                )
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAll19Symptoms(!showAll19Symptoms)}
            className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-xl border border-teal-200"
          >
            {showAll19Symptoms ? 'הצג רק תסמינים שהיו פעילים' : 'הצג את כל 19 סעיפי השאלון'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="p-2.5 font-bold">תסמין (עוצמה 0–4)</th>
                {evaluatedVisits.map(({ visit }) => (
                  <th key={visit.visitId} className="p-2.5 font-bold text-center">
                    <div>ביקור #{visit.visitNumber}</div>
                    <div className="text-[10px] font-normal text-slate-500">{visit.visitDate}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {symptomRows.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50/60">
                  <td className="p-2.5 font-semibold text-slate-800">
                    {item.number}. {item.shortTitleHebrew}
                  </td>
                  {evaluatedVisits.map(({ visit }) => {
                    const sev = getSymptomEntry(visit.clinicalData.symptoms, item.id).severity;
                    const pillClass =
                      sev === 0
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : sev <= 2
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200';
                    return (
                      <td key={visit.visitId} className="p-2 text-center">
                        <span
                          className={`inline-block min-w-[2.2rem] px-2 py-0.5 rounded-lg border font-bold ${pillClass}`}
                        >
                          {sev}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-slate-100/80 font-extrabold text-slate-900">
                <td className="p-2.5">סה"כ ציון חומרה כולל (מתוך 76)</td>
                {evaluatedVisits.map(({ visit, symMetrics }) => (
                  <td key={visit.visitId} className="p-2.5 text-center text-teal-900">
                    {symMetrics.totalSeverityScore}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. טבלת מדדים ובדיקות לאורך הזמן */}
      {/* =================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <Activity className="w-5 h-5 text-indigo-600" />
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
            2. מעקב מדדים, סיכון קרדיו-וסקולרי ובדיקות לאורך הזמן
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="p-2.5 font-bold">מדד / בדיקה</th>
                {evaluatedVisits.map(({ visit }) => (
                  <th key={visit.visitId} className="p-2.5 font-bold text-center">
                    ביקור #{visit.visitNumber} ({visit.visitDate})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-100">
                <td className="p-2.5 font-semibold">משקל ו-BMI</td>
                {evaluatedVisits.map(({ visit }) => (
                  <td key={visit.visitId} className="p-2.5 text-center">
                    {visit.clinicalData.weightKg || '-'} ק"ג (BMI {visit.clinicalData.bmi || '-'})
                  </td>
                ))}
              </tr>
              <tr className="border-b border-slate-100">
                <td className="p-2.5 font-semibold">לחץ דם (ממ"כ)</td>
                {evaluatedVisits.map(({ visit }) => (
                  <td key={visit.visitId} className="p-2.5 text-center">
                    {visit.clinicalData.bpSystolic || '-'}/{visit.clinicalData.bpDiastolic || '-'}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-slate-100">
                <td className="p-2.5 font-semibold">סיכון לבבי 10 שנים (AHA PREVENT™)</td>
                {evaluatedVisits.map(({ visit, prevent }) => (
                  <td key={visit.visitId} className="p-2.5 text-center">
                    {prevent.hasCompleteLabInputs ? `${prevent.risk10YearTotalCvd}%` : 'חסר פרופיל שומנים/eGFR'}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-slate-100">
                <td className="p-2.5 font-semibold">ממוגרפיה / הדמיית שד</td>
                {evaluatedVisits.map(({ visit }) => (
                  <td key={visit.visitId} className="p-2.5 text-center">
                    {visit.clinicalData.mammographyStatus === 'UP_TO_DATE_NORMAL'
                      ? 'תקינה ועדכנית ✓'
                      : visit.clinicalData.mammographyStatus}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-2.5 font-semibold">פאפ / HPV</td>
                {evaluatedVisits.map(({ visit }) => (
                  <td key={visit.visitId} className="p-2.5 text-center">
                    {visit.clinicalData.hadHysterectomy && !visit.clinicalData.cervixConserved
                      ? 'ללא צוואר רחם'
                      : visit.clinicalData.papHpvStatus === 'UP_TO_DATE_NORMAL'
                      ? 'תקין ועדכני ✓'
                      : visit.clinicalData.papHpvStatus}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. ציר זמן כרונולוגי של יומן הביקורים ותוכנית הטיפול המלאה בכל ביקור */}
      {/* =================================================================== */}
      <section className="space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <History className="w-5 h-5 text-teal-700" />
          <span>3. יומן כרונולוגי של כל הביקורים והתפתחות הטיפול</span>
        </h3>

        <div className="space-y-4">
          {evaluatedVisits.map(({ visit, evaluation, changesText }) => {
            const sum = evaluation.fullTreatmentSummary;
            return (
              <div
                key={visit.visitId}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 rounded-xl bg-teal-700 text-white font-extrabold">
                      ביקור #{visit.visitNumber}
                    </span>
                    <span className="font-bold text-slate-800">{visit.visitDate}</span>
                    <span className="bg-emerald-50 text-emerald-900 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
                      {sum.actionTakenLabelHebrew}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onJumpToVisit(visit.visitId, 'DATA_COLLECTION')}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>נתוני הביקור</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToVisit(visit.visitId, 'ASSESSMENT_AND_PLAN')}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 font-bold"
                    >
                      <span>המלצות וסיכום טיפול</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="font-bold text-slate-700">נתונים ושינויים שתועדו בביקור:</div>
                    <ul className="list-disc pr-4 space-y-0.5 text-slate-600">
                      {changesText.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                    {visit.physicianNotes.length > 0 && (
                      <div className="pt-1.5 text-slate-700">
                        <strong>הערות הרופאה: </strong>
                        {visit.physicianNotes.map((n) => n.text).join(' | ')}
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200 space-y-1">
                    <div className="font-extrabold text-teal-950">
                      הטיפול המלא הפעיל לאחר ביקור #{visit.visitNumber}:
                    </div>
                    <div className="font-semibold text-slate-900">{sum.primarySystemicTitle}</div>
                    <div className="text-[11px] text-slate-700">
                      {sum.primarySystemicProductAndSchedule}
                    </div>
                    {sum.localGsmSummaries.length > 0 && (
                      <div className="text-[11px] text-teal-900">
                        + מקומי ל-GSM: {sum.localGsmSummaries.join(' + ')}
                      </div>
                    )}
                    {sum.testosteroneSummary && (
                      <div className="text-[11px] text-indigo-900 font-semibold">
                        + {sum.testosteroneSummary}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
