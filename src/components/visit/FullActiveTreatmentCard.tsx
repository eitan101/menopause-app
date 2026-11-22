import React from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Flame,
  HeartPulse,
  Pill,
  Sparkles
} from 'lucide-react';
import { ActiveFullTreatmentSummary } from '../../clinical-engine/types';

interface FullActiveTreatmentCardProps {
  visitNumber: number;
  visitDate: string;
  summary: ActiveFullTreatmentSummary;
}

export const FullActiveTreatmentCard: React.FC<FullActiveTreatmentCardProps> = ({
  visitNumber,
  visitDate,
  summary
}) => {
  return (
    <div className="bg-gradient-to-l from-teal-900 via-teal-800 to-emerald-900 text-white rounded-3xl shadow-lg p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-white/15 border border-white/25">
            <CheckCircle2 className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold">
              סיכום הטיפול המלא הפעיל לאחר {visitNumber === 1 ? 'ביקור #1' : `העדכון בביקור #${visitNumber}`}
            </h3>
            <p className="text-xs text-teal-100/90">
              תמונת הטיפול השלמה והמעודכנת של המטופלת החל ממועד {visitDate}
            </p>
          </div>
        </div>
        <span className="text-xs font-bold bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 px-3 py-1 rounded-full">
          {summary.actionTakenLabelHebrew}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* 1. טיפול סיסטמי עיקרי */}
        <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-1.5">
          <div className="font-bold text-teal-200 flex items-center gap-1.5">
            <Pill className="w-4 h-4" />
            <span>1. טיפול סיסטמי עיקרי ואופן נטילה:</span>
          </div>
          <div className="text-sm font-extrabold text-white">{summary.primarySystemicTitle}</div>
          <p className="text-teal-50/90 leading-relaxed">{summary.primarySystemicProductAndSchedule}</p>
        </div>

        {/* 2. טיפולים מקומיים ל-GSM + טסטוסטרון אם פעיל */}
        <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-2">
          <div className="font-bold text-teal-200 flex items-center gap-1.5">
            <Flame className="w-4 h-4" />
            <span>2. טיפול מקומי ל-GSM וטיפול נלווה ל-HSDD:</span>
          </div>
          {summary.localGsmSummaries.length > 0 ? (
            <ul className="list-disc pr-4 space-y-1 text-white">
              {summary.localGsmSummaries.map((g, idx) => (
                <li key={idx}>{g}</li>
              ))}
            </ul>
          ) : (
            <p className="text-teal-100/80">ללא טיפול מקומי נרתיקי משולב כעת.</p>
          )}
          {summary.testosteroneSummary && (
            <div className="mt-2 pt-2 border-t border-white/15 text-amber-200 font-semibold">
              • טסטוסטרון ל-HSDD: {summary.testosteroneSummary}
            </div>
          )}
        </div>

        {/* 3. טיפולים משלימים מוכחים ואורח חיים */}
        <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-2">
          <div className="font-bold text-teal-200 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>3. טיפולים משלימים מוכחים ואורח חיים:</span>
          </div>
          {summary.complementarySummaries.length > 0 && (
            <div className="text-white font-semibold">
              משלימים שנבחרו: {summary.complementarySummaries.join(' + ')}
            </div>
          )}
          <ul className="list-disc pr-4 space-y-0.5 text-teal-50/90 text-[11px]">
            {summary.lifestyleHighlights.slice(0, 3).map((l, idx) => (
              <li key={idx}>{l}</li>
            ))}
          </ul>
        </div>

        {/* 4. בדיקות להשלמה ומעקב הבא */}
        <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-2">
          <div className="font-bold text-teal-200 flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4" />
            <span>4. בדיקות להשלמה ומועד ביקורת הבא:</span>
          </div>
          {summary.requiredTestsAndMonitoring.length > 0 ? (
            <ul className="list-disc pr-4 space-y-1 text-teal-50 text-[11px] leading-relaxed">
              {summary.requiredTestsAndMonitoring.slice(0, 5).map((t, idx) => (
                <li key={idx}>{t}</li>
              ))}
            </ul>
          ) : (
            <p className="text-emerald-200 font-medium">כל בדיקות הסקר והניטור מעודכנות ותקינות ✓</p>
          )}
          <div className="pt-1.5 border-t border-white/15 flex items-center gap-1.5 text-amber-200 font-bold">
            <CalendarClock className="w-4 h-4" />
            <span>ביקור מעקב מומלץ הבא: בעוד כ-{summary.nextFollowUpMonths} חודשים</span>
          </div>
        </div>
      </div>
    </div>
  );
};
