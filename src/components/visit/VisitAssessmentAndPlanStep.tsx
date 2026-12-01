import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Copy,
  Flame,
  HelpCircle,
  LineChart,
  MessageSquarePlus,
  Pill,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2
} from 'lucide-react';
import { getEligibleArsenalForPatient } from '../../clinical-engine/data/drugArsenal';
import { DoctorQaTabMode } from '../../clinical-engine/explain/questionParser';
import { PrimaryOptionId } from '../../clinical-engine/explain/traceTypes';
import {
  ClinicalVisit,
  PatientRecord,
  SelectedTreatmentPlan,
  TimestampedNote,
  TreatmentOptionCard,
  resolveOptionActiveProducts
} from '../../clinical-engine/types';
import {
  evaluateUnifiedVisit,
  resolveUnderlyingPrimaryOptionId
} from '../../clinical-engine/visitWorkflowEngine';
import { generateEmrSummary } from '../../services/emrExportService';
import { DoctorExplainDrawer } from '../common/DoctorExplainDrawer';
import { PatientOutputCard } from '../common/PatientOutputCard';
import { FullActiveTreatmentCard } from './FullActiveTreatmentCard';

interface VisitAssessmentAndPlanStepProps {
  record: PatientRecord;
  visit: ClinicalVisit;
  previousVisit?: ClinicalVisit;
  baselineVisit: ClinicalVisit;
  onUpdateVisit: (patch: Partial<ClinicalVisit>) => void;
  onOpenNewFollowUpVisit: () => void;
  onOpenLongitudinalJournal: () => void;
  onPrintPatientInstructions: () => void;
}

const RATIONALE_QUICK_CHIPS = [
  'פרופיל בטיחות ווסקולרי/קרישתי מיטבי (עקיפת כבד)',
  'תואם את העדפת המטופלת לצורת המתן (ג׳ל / מדבקה / פומי)',
  'בחירה לא-הורמונלית בשל העדפת המטופלת / התווית נגד',
  'מענה משולב להפרעות שינה (נטילת ערב)',
  'שילוב הגנת רירית + מניעת הריון / שליטה בדימום (מירנה)',
  'טיטרציית מינון / החלפה בהתאם לתגובה בביקור המעקב',
  'הותאם בשל אינטראקציה תרופתית (GLP-1 / למוטריג׳ין / אלרגיית סויה-בוטנים)'
];

export const VisitAssessmentAndPlanStep: React.FC<VisitAssessmentAndPlanStepProps> = ({
  record,
  visit,
  previousVisit,
  baselineVisit,
  onUpdateVisit,
  onOpenNewFollowUpVisit,
  onOpenLongitudinalJournal,
  onPrintPatientInstructions
}) => {
  const evalRes = useMemo(
    () => evaluateUnifiedVisit(visit, previousVisit, baselineVisit),
    [visit, previousVisit, baselineVisit]
  );

  const eligibleArsenal = useMemo(
    () => getEligibleArsenalForPatient(evalRes.effectiveClinicalData),
    [evalRes.effectiveClinicalData]
  );

  const [categoryFilter, setCategoryFilter] = useState<
    'ALL' | 'HORMONAL_SYSTEMIC' | 'NON_HORMONAL_SYSTEMIC'
  >('ALL');
  const [showExcludedAudit, setShowExcludedAudit] = useState(false);
  const [showArsenalLookup, setShowArsenalLookup] = useState(false);
  const [arsenalQuery, setArsenalQuery] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [copiedEmr, setCopiedEmr] = useState(false);
  const [explainModal, setExplainModal] = useState<{
    isOpen: boolean;
    mode: DoctorQaTabMode;
    optionId?: PrimaryOptionId;
  }>({
    isOpen: false,
    mode: 'WHY_OPTION'
  });

  const openExplainForCard = (cardId: string, mode: DoctorQaTabMode = 'WHY_OPTION') => {
    const resolvedId = (
      isInitial
        ? cardId
        : resolveUnderlyingPrimaryOptionId(cardId, previousVisit?.selectedPlan?.selectedPrimaryOptionId)
    ) as PrimaryOptionId;
    const validId =
      evalRes.stage2Recs.decisionTrace && resolvedId in evalRes.stage2Recs.decisionTrace.options
        ? resolvedId
        : undefined;
    setExplainModal({
      isOpen: true,
      mode,
      optionId: validId
    });
  };

  const currentPlan = evalRes.effectiveSelectedPlan;
  const isInitial = evalRes.isInitialVisit;

  const visibleOptions = evalRes.rankedOptions.filter((opt) =>
    categoryFilter === 'ALL' ? true : opt.category === categoryFilter
  );

  const filteredArsenal = eligibleArsenal.filter(
    (d) =>
      !arsenalQuery.trim() ||
      d.brandName.toLowerCase().includes(arsenalQuery.toLowerCase()) ||
      d.hebrewName.includes(arsenalQuery) ||
      d.activeIngredients.toLowerCase().includes(arsenalQuery.toLowerCase())
  );

  const handleSelectOptionCard = (card: TreatmentOptionCard) => {
    if (isInitial) {
      onUpdateVisit({
        selectedPlan: {
          ...currentPlan,
          selectedPrimaryOptionId: card.id,
          selectedAtIso: new Date().toISOString()
        }
      });
    } else {
      const underlyingId = resolveUnderlyingPrimaryOptionId(
        card.id,
        previousVisit?.selectedPlan?.selectedPrimaryOptionId
      );
      onUpdateVisit({
        selectedFollowUpOptionCardId: card.id,
        followUpMedicationAction: card.followUpActionType || 'SWITCH_DRUG_OR_ROUTE',
        selectedPlan: {
          ...currentPlan,
          selectedPrimaryOptionId: underlyingId,
          selectedAtIso: new Date().toISOString()
        }
      });
    }
  };

  const handleSelectSubOption = (card: TreatmentOptionCard, subId: string) => {
    const baseCardId = card.id.startsWith('fu_continue_')
      ? card.id.replace('fu_continue_', '')
      : card.id;
    const nextSubMap = {
      ...(currentPlan.selectedSubOptionByCardId || {}),
      [card.id]: subId,
      [baseCardId]: subId
    };
    if (isInitial) {
      onUpdateVisit({
        selectedPlan: {
          ...currentPlan,
          selectedPrimaryOptionId: card.id,
          selectedSubOptionByCardId: nextSubMap,
          selectedAtIso: new Date().toISOString()
        }
      });
    } else {
      const underlyingId = resolveUnderlyingPrimaryOptionId(
        card.id,
        previousVisit?.selectedPlan?.selectedPrimaryOptionId
      );
      onUpdateVisit({
        selectedFollowUpOptionCardId: card.id,
        followUpMedicationAction: card.followUpActionType || 'SWITCH_DRUG_OR_ROUTE',
        selectedPlan: {
          ...currentPlan,
          selectedPrimaryOptionId: underlyingId,
          selectedSubOptionByCardId: nextSubMap,
          selectedAtIso: new Date().toISOString()
        }
      });
    }
  };

  const toggleLocalGsm = (gsmId: string) => {
    const exists = currentPlan.selectedGsmOptionIds.includes(gsmId);
    const nextIds = exists
      ? currentPlan.selectedGsmOptionIds.filter((id) => id !== gsmId)
      : [...currentPlan.selectedGsmOptionIds, gsmId];
    onUpdateVisit({
      selectedPlan: {
        ...currentPlan,
        selectedGsmOptionIds: nextIds,
        selectedAtIso: new Date().toISOString()
      }
    });
  };

  const toggleComplementary = (compId: string) => {
    const currentComp = currentPlan.selectedComplementaryIds || [];
    const exists = currentComp.includes(compId);
    const nextIds = exists
      ? currentComp.filter((id) => id !== compId)
      : [...currentComp, compId];
    onUpdateVisit({
      selectedPlan: {
        ...currentPlan,
        selectedComplementaryIds: nextIds,
        selectedAtIso: new Date().toISOString()
      }
    });
  };

  const toggleTestosterone = (checked: boolean) => {
    onUpdateVisit({
      selectedPlan: {
        ...currentPlan,
        includeTestosterone: checked,
        selectedAtIso: new Date().toISOString()
      }
    });
  };

  const toggleRationaleChip = (chip: string) => {
    const exists = currentPlan.selectionRationaleTags.includes(chip);
    const nextTags = exists
      ? currentPlan.selectionRationaleTags.filter((t) => t !== chip)
      : [...currentPlan.selectionRationaleTags, chip];
    onUpdateVisit({
      selectedPlan: {
        ...currentPlan,
        selectionRationaleTags: nextTags,
        selectedAtIso: new Date().toISOString()
      }
    });
  };

  const handleAddNote = () => {
    if (!noteInput.trim()) return;
    const newNote: TimestampedNote = {
      id: `vnote_${Date.now()}`,
      createdAtIso: new Date().toISOString(),
      stage: isInitial ? 2 : 3,
      text: noteInput.trim()
    };
    onUpdateVisit({
      physicianNotes: [...visit.physicianNotes, newNote]
    });
    setNoteInput('');
  };

  const handleDeleteNote = (noteId: string) => {
    onUpdateVisit({
      physicianNotes: visit.physicianNotes.filter((n) => n.id !== noteId)
    });
  };

  const handleCopyEmr = () => {
    navigator.clipboard.writeText(generateEmrSummary(record));
    setCopiedEmr(true);
    setTimeout(() => setCopiedEmr(false), 2500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* =================================================================== */}
      {/* 1. כרטיס המלצות בדיקות ומעקב לביקור זה */}
      {/* =================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-teal-700" />
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                1. המלצות בדיקות סקר, מעבדה וניטור בביקור #{visit.visitNumber}
              </h2>
              <p className="text-[11px] text-slate-500">
                נגזר אוטומטית מהפרופיל האישי, גיל ומוצא המטופלת, ממצאי המעקב והטיפול הנבחר
              </p>
            </div>
          </div>
          <span className="text-xs font-bold bg-teal-50 text-teal-900 border border-teal-200 px-3 py-1 rounded-full">
            {evalRes.stage2Recs.regimenHebrewTitle}
          </span>
        </div>

        {evalRes.requiredTestsAndMonitoring.length > 0 ? (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {evalRes.requiredTestsAndMonitoring.map((testItem, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-slate-800 leading-relaxed"
              >
                <span className="font-extrabold text-amber-800">•</span>
                <span>{testItem}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>כל בדיקות הסקר, ההדמיה והמעבדה הרלוונטיות מעודכנות ותקינות ✓</span>
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* 2. אפשרויות מדורגות לבחירה / עדכון הטיפול הסיסטמי */}
      {/* =================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Pill className="w-5 h-5 text-teal-700" />
              <span>
                {isInitial
                  ? '2. אפשרויות הטיפול המדורגות למטופלת (מותאמות ובטוחות בלבד)'
                  : `2. אפשרויות מדורגות לעדכון הטיפול בביקור #${visit.visitNumber}`}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isInitial
                ? `מדרגת מינון מומלצת: ${evalRes.stage2Recs.estrogenDoseTierReasonHebrew}`
                : 'בחרי בין המשך טיפול זהה, עליית/הפחתת מינון, החלפת תכשיר/ציר מתן או גמילה מדורגת'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setExplainModal({ isOpen: true, mode: 'WHY_OPTION' })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-extrabold transition"
            >
              <HelpCircle className="w-3.5 h-3.5 text-indigo-700" />
              <span>למה הומלץ? (תחקור כללים ומה-אם)</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl border font-bold ${
                categoryFilter === 'ALL'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              הכל ({evalRes.rankedOptions.length})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('HORMONAL_SYSTEMIC')}
              className={`px-3 py-1.5 rounded-xl border font-bold ${
                categoryFilter === 'HORMONAL_SYSTEMIC'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              הורמונלי
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('NON_HORMONAL_SYSTEMIC')}
              className={`px-3 py-1.5 rounded-xl border font-bold ${
                categoryFilter === 'NON_HORMONAL_SYSTEMIC'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              לא-הורמונלי / גמילה
            </button>
          </div>
        </div>

        {/* כרטיסי האפשרויות המדורגות */}
        <div className="space-y-3.5">
          {visibleOptions.map((opt, idx) => {
            const isSelected = evalRes.chosenCard?.id === opt.id;
            const resolvedProd = resolveOptionActiveProducts(opt, currentPlan);
            return (
              <div
                key={opt.id}
                onClick={() => handleSelectOptionCard(opt)}
                className={`p-4 rounded-2xl border-2 transition cursor-pointer ${
                  isSelected
                    ? 'border-teal-600 bg-teal-50/40 shadow-md'
                    : 'border-slate-200 bg-white hover:border-teal-300'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-2.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-slate-800 text-white">
                        #{idx + 1} · התאמה {opt.rankScore}%
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          opt.suitabilityBadge === 'RECOMMENDED_TOP'
                            ? 'bg-emerald-100 text-emerald-800'
                            : opt.suitabilityBadge === 'GOOD_ALTERNATIVE'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {opt.suitabilityBadge === 'RECOMMENDED_TOP'
                          ? 'עדיפות ראשונה'
                          : opt.suitabilityBadge === 'GOOD_ALTERNATIVE'
                          ? 'חלופה מתאימה'
                          : 'מותנה / קו שני'}
                      </span>
                      <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                        {resolvedProd.routeLabelHebrew}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {opt.titleHebrew}
                    </h3>
                    <p className="text-xs text-slate-600">{opt.subtitleHebrew}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openExplainForCard(opt.id, 'WHY_OPTION');
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-300 text-indigo-800 flex items-center gap-1 transition"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>למה {opt.rankScore}%?</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectOptionCard(opt);
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold transition shrink-0 ${
                        isSelected
                          ? 'bg-teal-700 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-teal-100 text-slate-800'
                      }`}
                    >
                      {isSelected ? 'נבחר לתוכנית הטיפול ✓' : 'בחרי אפשרות זו'}
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1.5 mb-3">
                  {opt.subOptions && opt.subOptions.length > 1 && (
                    <div
                      className="flex flex-wrap items-center gap-1.5 pb-2 mb-1 border-b border-slate-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[11px] font-bold text-slate-600">
                        בחירת תכשיר בכרטיס:
                      </span>
                      {opt.subOptions.map((sub) => {
                        const isSubActive = resolvedProd.activeSubOption?.id === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectSubOption(opt, sub.id);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              isSubActive
                                ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                                : 'bg-slate-50 text-slate-700 border-slate-300 hover:border-teal-400 hover:bg-teal-50'
                            }`}
                          >
                            {isSubActive ? `✓ ${sub.labelHebrew}` : sub.labelHebrew}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div>
                    <strong className="text-teal-900">תכשירים בישראל ומינון: </strong>
                    <span>{resolvedProd.primaryAgent}</span>
                    {resolvedProd.secondaryProgestogenOrMonitor && (
                      <span> + {resolvedProd.secondaryProgestogenOrMonitor}</span>
                    )}
                  </div>
                  <div className="text-slate-600">
                    <strong>אופן מתן: </strong>
                    {resolvedProd.scheduleHebrew}
                  </div>
                </div>

                {opt.tailoredMatchReasons.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {opt.tailoredMatchReasons.map((r, rIdx) => (
                      <span
                        key={rIdx}
                        className="text-[11px] bg-teal-50 text-teal-900 border border-teal-200 px-2.5 py-1 rounded-lg font-medium"
                      >
                        ✓ {r}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
                    <div className="font-bold text-emerald-900 flex items-center gap-1 mb-1">
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>יתרונות מרכזיים:</span>
                    </div>
                    <ul className="list-disc pr-4 space-y-0.5 text-slate-700 text-[11px]">
                      {opt.prosHebrew.map((pr, pIdx) => (
                        <li key={pIdx}>{pr}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200">
                    <div className="font-bold text-amber-900 flex items-center gap-1 mb-1">
                      <ThumbsDown className="w-3.5 h-3.5" />
                      <span>חסרונות ודגשי מעקב:</span>
                    </div>
                    <ul className="list-disc pr-4 space-y-0.5 text-slate-700 text-[11px]">
                      {opt.consHebrew.map((cn, cIdx) => (
                        <li key={cIdx}>{cn}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* שקיפות מנוע: תרופות שסוננו + עיון בארסנל התרופות המתאימות בישראל */}
        <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100 text-xs">
          {evalRes.excludedReasonsAudit.length > 0 && (
            <button
              type="button"
              onClick={() => setShowExcludedAudit(!showExcludedAudit)}
              className="flex items-center gap-1 text-slate-600 hover:text-slate-900 font-semibold"
            >
              {showExcludedAudit ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
              <span>
                שקיפות קלינית: מדוע סוננו תכשירים שאינם מתאימים ({evalRes.excludedReasonsAudit.length})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowArsenalLookup(!showArsenalLookup)}
            className="flex items-center gap-1 text-teal-700 hover:text-teal-900 font-semibold"
          >
            <Search className="w-3.5 h-3.5" />
            <span>
              {showArsenalLookup
                ? 'הסתר טבלת תכשירים בישראל'
                : `הצג טבלת תכשירים מתאימים בישראל (${eligibleArsenal.length})`}
            </span>
          </button>
        </div>

        {showExcludedAudit && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
            {evalRes.excludedReasonsAudit.map((reason, idx) => (
              <p key={idx} className="text-slate-700">
                • {reason}
              </p>
            ))}
          </div>
        )}

        {showArsenalLookup && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <input
              type="text"
              value={arsenalQuery}
              onChange={(e) => setArsenalQuery(e.target.value)}
              placeholder="חיפוש תכשיר מתאים לפי שם מסחרי או חומר פעיל..."
              className="w-full p-2 border rounded-xl bg-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto">
              {filteredArsenal.map((drug) => (
                <div key={drug.id} className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="font-bold text-teal-900">
                    {drug.hebrewName} ({drug.brandName})
                  </div>
                  <div className="text-[11px] text-slate-600">{drug.activeIngredients}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{drug.dosingSchedule}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* 3. שילוב טיפול מקומי ל-GSM (Multi-Select) + טסטוסטרון ל-HSDD במעקב */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
          <div className="border-b border-slate-100 pb-2.5">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-rose-600" />
              <span>3. תוספות מקומיות לתסמיני GSM (ניתן לשלב מספר אפשרויות במקביל)</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              תכשירי לחות מופרדים מאסטרוגן נרתיקי ומאינטררוזה – בחרי כל שילוב המתאים למטופלת
            </p>
          </div>

          <div className="space-y-2.5">
            {evalRes.localGsmOptions.map((gsm) => {
              const checked = currentPlan.selectedGsmOptionIds.includes(gsm.id);
              return (
                <label
                  key={gsm.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                    checked
                      ? 'bg-teal-50/70 border-teal-400 shadow-sm'
                      : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleLocalGsm(gsm.id)}
                    className="w-4 h-4 mt-0.5 rounded text-teal-600"
                  />
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900">
                      {gsm.titleHebrew}{' '}
                      {gsm.recommended && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                          מומלץ
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-teal-900 font-medium">
                      {gsm.brandAndDoseHebrew} · {gsm.scheduleHebrew}
                    </div>
                    {gsm.cautionsHebrew.length > 0 && (
                      <div className="text-[11px] text-amber-800">
                        שימי לב: {gsm.cautionsHebrew.join(' ')}
                      </div>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        {/* טסטוסטרון עורי נשי (מופרד מ-GSM: בביקור 1 הסבר מדורג; בביקור 2+ נפתח לבחירה כש-HSDD נמשך!) */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
          <div className="border-b border-slate-100 pb-2.5">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>4. טיפול בחשק מיני ירוד (HSDD) – גישה מדורגת (NICE / BMS / IMS)</span>
            </h3>
          </div>

          {isInitial ? (
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-indigo-950 space-y-2 leading-relaxed">
              <div className="font-bold">מדוע טסטוסטרון סיסטמי אינו ניתן כבר בביקור #1?</div>
              <p>
                {evalRes.hsddStepwiseNoteHebrew ||
                  'לפי הנחיות NICE 2024, BMS, IMS ו-ACOG 2026: תחילה יש לאזן אסטרדיול עורי (ללא העלאת SHBG כבדית) ולטפל ב-GSM/כאב ביחסים. בביקור המעקב הבא (ביקור #2+), אם ירידה מטרידה בחשק המיני (HSDD) נמשכת – תיפתח כאן אפשרות לניסיון מבוקר בטסטוסטרון עורי נשי.'}
              </p>
            </div>
          ) : evalRes.testosteroneOption ? (
            <div className="space-y-3">
              <label
                className={`flex items-start gap-2.5 p-3.5 rounded-2xl border-2 cursor-pointer transition ${
                  currentPlan.includeTestosterone
                    ? 'bg-indigo-50 border-indigo-500'
                    : 'bg-slate-50 border-slate-200 hover:border-indigo-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={currentPlan.includeTestosterone}
                  onChange={(e) => toggleTestosterone(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-indigo-600"
                />
                <div className="space-y-1">
                  <div className="font-extrabold text-slate-900">
                    {evalRes.testosteroneOption.titleHebrew}
                  </div>
                  <div className="text-indigo-900 font-semibold">
                    {evalRes.testosteroneOption.brandAndDoseHebrew} ·{' '}
                    {evalRes.testosteroneOption.scheduleHebrew}
                  </div>
                  <ul className="list-disc pr-4 text-[11px] text-slate-700 space-y-0.5 pt-1">
                    {evalRes.testosteroneOption.monitoringProtocolHebrew.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                </div>
              </label>
            </div>
          ) : (
            <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">
              לא דווח על תסמין HSDD פעיל (ציון 2+) בביקור מעקב זה, או שקיימת התווית נגד רפואית לטסטוסטרון סיסטמי.
            </p>
          )}
        </section>
      </div>

      {/* =================================================================== */}
      {/* 5. אורח חיים, טיפולים משלימים מוכחים וצמחי מרפא */}
      {/* =================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
        <div className="border-b border-slate-100 pb-2.5">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            <span>5. אורח חיים מותאם אישית, טיפולים משלימים מוכחים וצמחי מרפא</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* טיפולים משלימים מוכחים (ניתנים לצירוף להנחיות המטופלת) */}
          <div className="space-y-2">
            <div className="font-bold text-slate-800">
              טיפולים משלימים שהוכחו כיעילים (בחרי כדי לכלול בהנחיות למטופלת):
            </div>
            {evalRes.holisticCare.complementaryTherapies.map((comp) => {
              const checked = Boolean(currentPlan.selectedComplementaryIds?.includes(comp.id));
              return (
                <label
                  key={comp.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                    checked
                      ? 'bg-emerald-50/70 border-emerald-400'
                      : 'bg-slate-50/60 border-slate-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleComplementary(comp.id)}
                    className="w-4 h-4 mt-0.5 rounded text-emerald-600"
                  />
                  <div>
                    <div className="font-bold text-slate-900">
                      {comp.titleHebrew}{' '}
                      <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                        {comp.evidenceLevelHebrew}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">{comp.clinicalNotesHebrew}</p>
                  </div>
                </label>
              );
            })}
          </div>

          {/* אורח חיים + צמחי מרפא מסונני-בטיחות */}
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-200 space-y-1.5">
              <div className="font-bold text-teal-950">המלצות אורח חיים מותאמות לפרופיל המטופלת:</div>
              <ul className="list-disc pr-4 space-y-1 text-[11px] text-slate-800">
                {evalRes.holisticCare.lifestyleItems.map((life) => (
                  <li key={life.id}>
                    <strong>{life.domainHebrew}:</strong> {life.recommendationHebrew}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 space-y-1.5">
              <div className="font-bold text-amber-950">צמחי מרפא ובטיחות אינטראקציות למטופלת זו:</div>
              {evalRes.holisticCare.herbalItems.map((herb) => (
                <div
                  key={herb.id}
                  className={`p-2 rounded-lg border text-[11px] ${
                    herb.safetyStatus === 'CONTRAINDICATED_FOR_PATIENT'
                      ? 'bg-rose-50 border-rose-300 text-rose-950'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <strong>{herb.titleHebrew}:</strong>{' '}
                  {herb.safetyStatus === 'CONTRAINDICATED_FOR_PATIENT' && (
                    <span className="font-extrabold text-rose-700">[אסור למטופלת זו!] </span>
                  )}
                  {herb.safetyAndInteractionsHebrew}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 6. נימוק לבחירת הטיפול ויומן הערות מתוארכות לביקור */}
      {/* =================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 text-xs">
        <h3 className="text-sm font-extrabold text-slate-900">
          6. תיעוד נימוק ההחלטה והערות הרופאה לביקור #{visit.visitNumber}
        </h3>

        <div className="flex flex-wrap gap-1.5">
          {RATIONALE_QUICK_CHIPS.map((chip) => {
            const active = currentPlan.selectionRationaleTags.includes(chip);
            return (
              <button
                key={chip}
                type="button"
                onClick={() => toggleRationaleChip(chip)}
                className={`px-3 py-1.5 rounded-full border text-[11px] font-medium transition ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700 font-bold'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={currentPlan.selectionRationaleFreeText}
          onChange={(e) =>
            onUpdateVisit({
              selectedPlan: {
                ...currentPlan,
                selectionRationaleFreeText: e.target.value
              }
            })
          }
          placeholder="נימוק נוסף לבחירת או עדכון הטיפול (נשמר בסיכום התיק הרפואי)..."
          className="w-full p-2.5 border border-slate-300 rounded-xl"
        />

        {/* יומן הערות פנימי עם חותמת תאריך ושעה */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <label className="font-bold text-slate-800 flex items-center gap-1.5">
            <MessageSquarePlus className="w-4 h-4 text-teal-600" />
            <span>הערות קליניות מתוארכות לביקור #{visit.visitNumber}:</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
              placeholder="הזן/י הערה קלינית (תתועד אוטומטית עם תאריך ושעה)..."
              className="flex-1 p-2.5 border border-slate-300 rounded-xl"
            />
            <button
              type="button"
              onClick={handleAddNote}
              className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-4 py-2 rounded-xl"
            >
              הוסף הערה
            </button>
          </div>

          {visit.physicianNotes.length > 0 && (
            <ul className="space-y-1.5">
              {visit.physicianNotes.map((n) => (
                <li
                  key={n.id}
                  className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-200"
                >
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[11px] text-slate-500">
                      {new Date(n.createdAtIso).toLocaleString('he-IL')}:
                    </span>
                    <span className="font-medium text-slate-800">{n.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(n.id)}
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 7. סיכום הטיפול המלא הפעיל לאחר העדכון בביקור זה */}
      {/* =================================================================== */}
      <FullActiveTreatmentCard
        visitNumber={visit.visitNumber}
        visitDate={visit.visitDate}
        summary={evalRes.fullTreatmentSummary}
      />

      {/* =================================================================== */}
      {/* 8. פלט הנחיות למטופלת + ייצוא לתיק הרפואי + פתיחת ביקור המשך */}
      {/* =================================================================== */}
      <PatientOutputCard
        output={evalRes.patientInstructionsOutput}
        freeTextValue={visit.patientInstructionsFreeText}
        onFreeTextChange={(val) => onUpdateVisit({ patientInstructionsFreeText: val })}
        onPrint={onPrintPatientInstructions}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm no-print">
        <div className="flex flex-wrap gap-2.5 text-xs">
          <button
            type="button"
            onClick={handleCopyEmr}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold px-4 py-2.5 rounded-xl transition"
          >
            {copiedEmr ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            <span>{copiedEmr ? 'סיכום התיק הועתק (EMR)!' : 'העתק סיכום מלא לתיק הרפואי (EMR)'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLongitudinalJournal}
            className="flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold px-4 py-2.5 rounded-xl transition"
          >
            <LineChart className="w-4 h-4" />
            <span>צפייה ביומן הטיפול לאורך זמן</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenNewFollowUpVisit}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm px-5 py-2.5 rounded-xl shadow-sm transition"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>+ פתיחת ביקור המשך חדש (ביקור #{(record.visits?.length || 1) + 1})</span>
        </button>
      </div>

      {evalRes.stage2Recs.decisionTrace && (
        <DoctorExplainDrawer
          isOpen={explainModal.isOpen}
          onClose={() => setExplainModal((prev) => ({ ...prev, isOpen: false }))}
          stage1Data={evalRes.effectiveClinicalData}
          decisionTrace={evalRes.stage2Recs.decisionTrace}
          initialMode={explainModal.mode}
          initialOptionId={explainModal.optionId}
        />
      )}
    </div>
  );
};
