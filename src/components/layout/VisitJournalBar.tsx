import React from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  LineChart,
  Lock,
  Stethoscope
} from 'lucide-react';
import { ClinicalVisit } from '../../clinical-engine/types';

interface VisitJournalBarProps {
  visits: ClinicalVisit[];
  activeVisitId: string;
  viewMode: 'VISIT_WORKFLOW' | 'LONGITUDINAL_JOURNAL';
  isCurrentVisitDataComplete: boolean;
  canOpenNewFollowUpVisit: boolean;
  onSelectVisit: (visitId: string) => void;
  onSelectSubStep: (subStep: 'DATA_COLLECTION' | 'ASSESSMENT_AND_PLAN') => void;
  onOpenNewVisit: () => void;
  onToggleJournalView: (mode: 'VISIT_WORKFLOW' | 'LONGITUDINAL_JOURNAL') => void;
}

export const VisitJournalBar: React.FC<VisitJournalBarProps> = ({
  visits,
  activeVisitId,
  viewMode,
  isCurrentVisitDataComplete,
  canOpenNewFollowUpVisit,
  onSelectVisit,
  onSelectSubStep,
  onOpenNewVisit,
  onToggleJournalView
}) => {
  const activeVisit = visits.find((v) => v.visitId === activeVisitId) || visits[0];
  const isInitial = activeVisit.visitNumber === 1;

  return (
    <div className="bg-white border-b border-slate-200 shadow-sm no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-3">
        {/* שורה עליונה: סרגל יומן הביקורים + כפתור פתיחת ביקור חדש + מעבר ליומן לאורך זמן */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-slate-600 ml-1">יומן ביקורים בתיק:</span>

            {visits.map((v) => {
              const isSelected = viewMode === 'VISIT_WORKFLOW' && v.visitId === activeVisit.visitId;
              return (
                <button
                  key={v.visitId}
                  type="button"
                  onClick={() => {
                    onToggleJournalView('VISIT_WORKFLOW');
                    onSelectVisit(v.visitId);
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition ${
                    isSelected
                      ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                      : 'bg-slate-50 hover:bg-teal-50/70 text-slate-800 border-slate-200'
                  }`}
                >
                  <span>
                    ביקור #{v.visitNumber} ({v.visitNumber === 1 ? 'ראשוני' : 'מעקב'})
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-white/20 text-teal-50' : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    {v.visitDate}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              disabled={!canOpenNewFollowUpVisit}
              onClick={onOpenNewVisit}
              title={
                canOpenNewFollowUpVisit
                  ? 'פתיחת ביקור המשך חדש המבוסס על נתוני והמלצות הביקור האחרון'
                  : 'יש להשלים תחילה את הנתונים בביקור הנוכחי לפני פתיחת ביקור המשך'
              }
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition ${
                canOpenNewFollowUpVisit
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
              }`}
            >
              <CalendarPlus className="w-4 h-4" />
              <span>+ פתיחת ביקור #{visits.length + 1} (מעקב)</span>
            </button>
          </div>

          {/* לשונית מבט-על: יומן טיפול ומעקב לאורך זמן */}
          <button
            type="button"
            onClick={() =>
              onToggleJournalView(
                viewMode === 'LONGITUDINAL_JOURNAL' ? 'VISIT_WORKFLOW' : 'LONGITUDINAL_JOURNAL'
              )
            }
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-extrabold transition ${
              viewMode === 'LONGITUDINAL_JOURNAL'
                ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                : 'bg-indigo-50/80 hover:bg-indigo-100 text-indigo-900 border-indigo-200'
            }`}
          >
            <LineChart className="w-4 h-4" />
            <span>יומן טיפול ומעקב לאורך זמן ({visits.length} ביקורים)</span>
          </button>
        </div>

        {/* שורה שנייה (כשעובדים בתוך ביקור ספציפי): 2 השלבים האחידים של כל ביקור */}
        {viewMode === 'VISIT_WORKFLOW' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* תת-שלב 1: איסוף נתונים (בביקור 1) / תקציר ביקור קודם וסימון שינויים (בביקור 2+) */}
            <button
              type="button"
              onClick={() => onSelectSubStep('DATA_COLLECTION')}
              className={`flex items-center gap-3 p-3 rounded-xl border text-right transition ${
                activeVisit.activeSubStep === 'DATA_COLLECTION'
                  ? 'bg-teal-50/80 border-teal-500 ring-1 ring-teal-500 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-teal-300 hover:bg-slate-50'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                  activeVisit.activeSubStep === 'DATA_COLLECTION'
                    ? 'bg-teal-600 text-white'
                    : isCurrentVisitDataComplete
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {isCurrentVisitDataComplete && activeVisit.activeSubStep !== 'DATA_COLLECTION' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <ClipboardCheck className="w-5 h-5" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900 truncate">
                    {isInitial
                      ? `ביקור #1 – שלב א׳: איסוף נתונים מלא ושער בטיחות`
                      : `ביקור #${activeVisit.visitNumber} – שלב א׳: תקציר ביקור קודם, סימון שינויים ותופעות לוואי`}
                  </span>
                  {activeVisit.activeSubStep === 'DATA_COLLECTION' && (
                    <span className="text-[10px] bg-teal-200/70 text-teal-900 px-1.5 py-0.5 rounded font-bold shrink-0">
                      פעיל
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {isInitial
                    ? 'מילוי נתוני בסיס או קליטת שאלון מטופלת, מחשבוני סיכון (PREVENT) ובדיקות מקדימות'
                    : 'סקירת הביקור הקודם, סימון מהיר של שינויים בסימפטומים/מדדים/רקע/בדיקות וטריאז׳ תופעות לוואי ודימומים'}
                </p>
              </div>
            </button>

            {/* תת-שלב 2: המלצות בדיקות, בחירת/עדכון טיפול וסיכום הטיפול המלא */}
            <button
              type="button"
              disabled={!isCurrentVisitDataComplete}
              onClick={() => isCurrentVisitDataComplete && onSelectSubStep('ASSESSMENT_AND_PLAN')}
              className={`flex items-center gap-3 p-3 rounded-xl border text-right transition ${
                activeVisit.activeSubStep === 'ASSESSMENT_AND_PLAN'
                  ? 'bg-teal-50/80 border-teal-500 ring-1 ring-teal-500 shadow-sm'
                  : isCurrentVisitDataComplete
                  ? 'bg-white border-slate-200 hover:border-teal-300 hover:bg-slate-50 cursor-pointer'
                  : 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                  activeVisit.activeSubStep === 'ASSESSMENT_AND_PLAN'
                    ? 'bg-teal-600 text-white'
                    : !isCurrentVisitDataComplete
                    ? 'bg-slate-200 text-slate-400'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {!isCurrentVisitDataComplete ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <Stethoscope className="w-5 h-5" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900 truncate">
                    {isInitial
                      ? `ביקור #1 – שלב ב׳: המלצות בדיקות, בחירת טיפול וסיכום הטיפול המלא`
                      : `ביקור #${activeVisit.visitNumber} – שלב ב׳: המלצות לעדכון טיפול ובדיקות + סיכום הטיפול המלא`}
                  </span>
                  {activeVisit.activeSubStep === 'ASSESSMENT_AND_PLAN' && (
                    <span className="text-[10px] bg-teal-200/70 text-teal-900 px-1.5 py-0.5 rounded font-bold shrink-0">
                      פעיל
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {isInitial
                    ? 'דירוג אפשרויות טיפול מותאמות, שילובי GSM, אורח חיים וטיפולים משלימים + סיכום מלא והנחיות למטופלת'
                    : 'הצעות מדורגות להמשך/טיטרציה/החלפה/טסטוסטרון, בדיקות להשלמה וסיכום כל הטיפול הפעיל לאחר העדכון'}
                </p>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
