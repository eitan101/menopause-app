import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  Table2,
  X
} from 'lucide-react';
import {
  WhatIfOverrides,
  computeCounterfactualDiff,
  explainComparison,
  explainExclusions,
  explainOptionDecision,
  explainRegimenAndDose,
  formatFactSnapshotHebrew,
  scanAutomaticCounterfactuals
} from '../../clinical-engine/explain/doctorQaEngine';
import {
  DoctorQaTabMode,
  parseDoctorQuestion
} from '../../clinical-engine/explain/questionParser';
import {
  DecisionTrace,
  FactSnapshot,
  PrimaryOptionId
} from '../../clinical-engine/explain/traceTypes';
import { Stage1Data } from '../../clinical-engine/types';

interface DoctorExplainDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  stage1Data: Stage1Data;
  decisionTrace: DecisionTrace;
  initialMode?: DoctorQaTabMode;
  initialOptionId?: PrimaryOptionId;
  initialDrugId?: string;
}

const QUICK_QUESTION_CHIPS = [
  'למה האפשרות הראשונה דורגה #1?',
  'למה לא פומי / אסטרופם?',
  'השווי מקום #1 לעומת #2',
  'למה נבחרו המשטר ומדרגת המינון?',
  'מה אם ישתנו נתוני המטופלת?'
];

const FactChips: React.FC<{ facts: FactSnapshot }> = ({ facts }) => {
  const items = formatFactSnapshotHebrew(facts);
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-1.5">
      {items.map((f) => (
        <span
          key={f.key}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] text-slate-700 font-medium"
        >
          <span className="text-slate-500">{f.labelHebrew}:</span>
          <span className="font-bold text-slate-900">{f.valueText}</span>
        </span>
      ))}
    </div>
  );
};

export const DoctorExplainDrawer: React.FC<DoctorExplainDrawerProps> = ({
  isOpen,
  onClose,
  stage1Data,
  decisionTrace,
  initialMode = 'WHY_OPTION',
  initialOptionId,
  initialDrugId
}) => {
  const allOptions = useMemo(() => Object.values(decisionTrace.options), [decisionTrace]);
  const eligibleOrdered = useMemo(
    () =>
      allOptions
        .filter((o) => o.status === 'ELIGIBLE')
        .sort((a, b) => b.finalScore - a.finalScore),
    [allOptions]
  );

  const defaultTop1 = eligibleOrdered[0]?.optionId || 'opt_transdermal_gel_body_identical';
  const defaultTop2 =
    eligibleOrdered[1]?.optionId ||
    allOptions.find((o) => o.optionId !== defaultTop1)?.optionId ||
    'opt_nonhormonal_nk3_veoza';

  const [mode, setMode] = useState<DoctorQaTabMode>(initialMode);
  const [selectedOptionId, setSelectedOptionId] = useState<PrimaryOptionId>(
    initialOptionId || defaultTop1
  );
  const [compareSecondId, setCompareSecondId] = useState<PrimaryOptionId>(defaultTop2);
  const [selectedExcludedTargetId, setSelectedExcludedTargetId] = useState<string | undefined>(
    initialDrugId
  );
  const [queryText, setQueryText] = useState('');
  const [matchedIntentBanner, setMatchedIntentBanner] = useState<string>('');
  const [whatIfOverrides, setWhatIfOverrides] = useState<WhatIfOverrides>({});

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setSelectedOptionId(initialOptionId || defaultTop1);
      setCompareSecondId(defaultTop2);
      setSelectedExcludedTargetId(initialDrugId);
      setQueryText('');
      setMatchedIntentBanner('');
      setWhatIfOverrides({});
    }
  }, [isOpen, initialMode, initialOptionId, initialDrugId, defaultTop1, defaultTop2]);

  const handleRunQuestion = (raw: string) => {
    setQueryText(raw);
    if (!raw.trim()) {
      setMatchedIntentBanner('');
      return;
    }
    const parsed = parseDoctorQuestion(raw, decisionTrace);
    setMode(parsed.mode);
    setMatchedIntentBanner(parsed.matchedIntentLabelHebrew);
    if (parsed.targetOptionId) {
      setSelectedOptionId(parsed.targetOptionId);
    }
    if (parsed.secondOptionId) {
      setCompareSecondId(parsed.secondOptionId);
    }
    if (parsed.mode === 'WHY_EXCLUDED') {
      setSelectedExcludedTargetId(parsed.targetDrugId);
    }
  };

  const optionExp = useMemo(
    () => explainOptionDecision(decisionTrace, selectedOptionId),
    [decisionTrace, selectedOptionId]
  );

  const exclusionsExp = useMemo(
    () => explainExclusions(decisionTrace, selectedExcludedTargetId),
    [decisionTrace, selectedExcludedTargetId]
  );

  const compareExp = useMemo(
    () => explainComparison(decisionTrace, selectedOptionId, compareSecondId),
    [decisionTrace, selectedOptionId, compareSecondId]
  );

  const tablesExp = useMemo(() => explainRegimenAndDose(decisionTrace), [decisionTrace]);

  const autoCounterfactuals = useMemo(
    () => (isOpen && mode === 'WHAT_IF' ? scanAutomaticCounterfactuals(stage1Data) : []),
    [isOpen, mode, stage1Data]
  );

  const hasCustomWhatIf = Object.values(whatIfOverrides).some(Boolean);
  const customWhatIfDiff = useMemo(
    () =>
      hasCustomWhatIf
        ? computeCounterfactualDiff(
            stage1Data,
            whatIfOverrides,
            'סימולציית מה-אם שנבחרה על-ידי הרופא/ה'
          )
        : undefined,
    [hasCustomWhatIf, stage1Data, whatIfOverrides]
  );

  if (!isOpen) return null;

  const vetoedOptionsCount = exclusionsExp.allVetoedOptions.length;
  const vetoedDrugsCount = exclusionsExp.allVetoedDrugs.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-l from-teal-900 to-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-700/60 border border-teal-500/40">
              <HelpCircle className="w-5 h-5 text-teal-200" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold">
                שקיפות קלינית דטרמיניסטית – תחקור החלטות המנוע ("למה הומלץ?")
              </h2>
              <p className="text-[11px] text-teal-100/90">
                100% מבוסס כללים וטבלאות החלטה (ללא LLM) · כל ניקוד וחסימה מקושרים לנתוני המטופלת ולקווים המנחים
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            aria-label="סגירה"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search / Natural Deterministic Question Bar */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => handleRunQuestion(e.target.value)}
              placeholder="שאלי בעברית או באנגלית: 'למה לא אוויאנה?', 'למה לא אנג׳ליק?', 'למה דופסטון?', 'מה אם GLP-1?'..."
              className="w-full pr-10 pl-4 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_QUESTION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleRunQuestion(chip)}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-[11px] text-slate-700 font-semibold transition"
              >
                {chip}
              </button>
            ))}
          </div>

          {matchedIntentBanner && (
            <div className="text-[11px] text-teal-900 bg-teal-50 border border-teal-200 rounded-lg px-3 py-1 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>ניתוב דטרמיניסטי: {matchedIntentBanner}</span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setMode('WHY_OPTION')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                mode === 'WHY_OPTION'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>פירוט ניקוד לאפשרות ({eligibleOrdered.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('WHY_EXCLUDED')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                mode === 'WHY_EXCLUDED'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>למה נפסלו תכשירים? ({vetoedDrugsCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('COMPARE_OPTIONS')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                mode === 'COMPARE_OPTIONS'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>השוואת א׳ מול ב׳</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('WHY_REGIMEN_DOSE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                mode === 'WHY_REGIMEN_DOSE'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>טבלאות משטר ומינון</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('WHAT_IF')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                mode === 'WHAT_IF'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>סימולציית "מה-אם"</span>
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {/* =============================================================== */}
          {/* TAB 1: WHY OPTION (SCORE LEDGER)                                */}
          {/* =============================================================== */}
          {mode === 'WHY_OPTION' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <label className="font-bold text-slate-800">בחרי אפשרות לבדיקת פירוט הניקוד:</label>
                <select
                  value={selectedOptionId}
                  onChange={(e) => setSelectedOptionId(e.target.value as PrimaryOptionId)}
                  className="p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900 text-xs"
                >
                  {allOptions.map((o) => (
                    <option key={o.optionId} value={o.optionId}>
                      {o.status === 'ELIGIBLE' ? `✓ (${o.finalScore}%) ` : '✗ [נפסל] '}
                      {o.titleHebrew}
                    </option>
                  ))}
                </select>
              </div>

              {optionExp.trace.status === 'VETOED' ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5">
                  <div className="font-extrabold text-rose-900 text-sm flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-700" />
                    <span>אפשרות זו סוננה ולא הוצגה למטופלת ({optionExp.trace.vetoes.length} כללי חסימה פעלו)</span>
                  </div>
                  {optionExp.trace.vetoes.map((v) => (
                    <div key={v.ruleId} className="p-3 rounded-xl bg-white border border-rose-200 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-rose-800">{v.ruleId}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            v.modifiable
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          {v.modifiable ? 'גורם בר-שינוי / תלוי בירור' : 'התווית נגד קבועה'}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-900">{v.reasonHebrew}</p>
                      {v.unblockHintHebrew && (
                        <p className="text-[11px] text-teal-800 font-medium">
                          תנאי לפתיחת האפשרות: {v.unblockHintHebrew}
                        </p>
                      )}
                      <FactChips facts={v.factsUsed} />
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 pt-1">
                        <BookOpen className="w-3 h-3" />
                        <span>מקור: {v.guidelineCitation} ({v.knowledgeSource})</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold text-teal-800">
                        דירוג נוכחי: מקום #{optionExp.rankPosition} מתוך {eligibleOrdered.length} אפשרויות בטוחות
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">
                        {optionExp.trace.titleHebrew}
                      </h3>
                    </div>
                    <div className="text-left">
                      <div className="text-lg font-extrabold text-teal-900">
                        {optionExp.trace.finalScore}%
                      </div>
                      <div className="text-[11px] text-slate-600">
                        בסיס {optionExp.trace.baseScore} → סכום גולמי {optionExp.trace.rawScore}
                      </div>
                    </div>
                  </div>

                  {/* Ledger rows */}
                  <div className="space-y-2">
                    <h4 className="font-extrabold text-slate-800">פירוט חשבונאי של כללי הניקוד שפעלו:</h4>
                    {optionExp.trace.scoreLedger.map((item) => (
                      <div
                        key={item.ruleId}
                        className={`p-3 rounded-xl border ${
                          item.uiBucket === 'BASE'
                            ? 'bg-slate-50 border-slate-200'
                            : item.delta > 0
                            ? 'bg-emerald-50/50 border-emerald-200'
                            : item.delta < 0
                            ? 'bg-amber-50/60 border-amber-200'
                            : 'bg-sky-50/50 border-sky-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-slate-700">
                            {item.ruleId}
                          </span>
                          <span
                            className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg ${
                              item.uiBucket === 'BASE'
                                ? 'bg-slate-200 text-slate-900'
                                : item.delta > 0
                                ? 'bg-emerald-100 text-emerald-900'
                                : item.delta < 0
                                ? 'bg-amber-200 text-amber-950'
                                : 'bg-sky-100 text-sky-900'
                            }`}
                          >
                            {item.uiBucket === 'BASE'
                              ? `בסיס ${item.delta}`
                              : item.delta > 0
                              ? `+${item.delta}`
                              : item.delta < 0
                              ? `${item.delta}`
                              : 'התאמה קלינית'}
                          </span>
                        </div>
                        <p className="text-slate-900 font-semibold mt-1">{item.explanationHebrew}</p>
                        <FactChips facts={item.factsUsed} />
                        <div className="text-[11px] text-slate-500 mt-1">
                          מקור מנחה: {item.guidelineCitation}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: WHY EXCLUDED (VETO INSPECTOR FOR ARSENAL & OPTIONS)      */}
          {/* =============================================================== */}
          {mode === 'WHY_EXCLUDED' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <label className="font-bold text-slate-800">בדיקת תכשיר ספציפי מארסנל התרופות בישראל:</label>
                <select
                  value={selectedExcludedTargetId || ''}
                  onChange={(e) => setSelectedExcludedTargetId(e.target.value || undefined)}
                  className="p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900 text-xs"
                >
                  <option value="">
                    הצג את כל התכשירים שנפסלו מהארסנל ({vetoedDrugsCount}) + מסלולים שסוננו ({vetoedOptionsCount})
                  </option>
                  {Object.values(decisionTrace.arsenalDrugs).map((d) => (
                    <option key={d.drugId} value={d.drugId}>
                      {d.status === 'VETOED' ? '✗ [נפסל] ' : '✓ [מותר] '}
                      {d.hebrewName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Focused single drug or option check */}
              {exclusionsExp.focusedDrug && (
                <div
                  className={`p-4 rounded-2xl border space-y-2 ${
                    exclusionsExp.focusedDrug.status === 'ELIGIBLE'
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'bg-rose-50 border-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-sm text-slate-900">
                      {exclusionsExp.focusedDrug.hebrewName} ({exclusionsExp.focusedDrug.brandName})
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                        exclusionsExp.focusedDrug.status === 'ELIGIBLE'
                          ? 'bg-emerald-200 text-emerald-950'
                          : 'bg-rose-200 text-rose-950'
                      }`}
                    >
                      {exclusionsExp.focusedDrug.status === 'ELIGIBLE'
                        ? 'מותר ובטוח למטופלת ✓'
                        : 'סונן רפואית ✗'}
                    </span>
                  </div>

                  {exclusionsExp.focusedDrug.status === 'ELIGIBLE' ? (
                    <p className="text-emerald-900 font-medium">
                      לא נמצאה כל התווית נגד רפואית, אינטראקציה חוסמת או אי-סבילות קודמת לתכשיר זה בפרופיל הנוכחי – הוא מופיע בין אפשרויות הטיפול המדורגות.
                    </p>
                  ) : (
                    exclusionsExp.focusedDrug.vetoes.map((v) => (
                      <div key={v.ruleId} className="p-3 rounded-xl bg-white border border-rose-200 space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="font-mono text-[11px] font-bold text-rose-800">{v.ruleId}</span>
                          <span className="text-[11px] font-bold text-slate-600">
                            {v.modifiable ? 'גורם בר-שינוי' : 'התווית נגד קבועה'}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-900">{v.reasonHebrew}</p>
                        {v.unblockHintHebrew && (
                          <p className="text-[11px] text-teal-800 font-medium">
                            הערת פתיחה: {v.unblockHintHebrew}
                          </p>
                        )}
                        <FactChips facts={v.factsUsed} />
                        <div className="text-[11px] text-slate-500">מקור: {v.guidelineCitation}</div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {!exclusionsExp.focusedDrug && exclusionsExp.focusedOption && (
                <div className="p-4 rounded-2xl border bg-rose-50 border-rose-200 space-y-2">
                  <div className="font-extrabold text-sm text-rose-950">
                    {exclusionsExp.focusedOption.titleHebrew}
                  </div>
                  {exclusionsExp.focusedOption.vetoes.map((v) => (
                    <div key={v.ruleId} className="p-3 rounded-xl bg-white border border-rose-200 space-y-1">
                      <div className="font-mono text-[11px] font-bold text-rose-800">{v.ruleId}</div>
                      <p className="font-semibold text-slate-900">{v.reasonHebrew}</p>
                      <FactChips facts={v.factsUsed} />
                    </div>
                  ))}
                </div>
              )}

              {/* All Vetoed Summary: Arsenal Drugs + Systemic Option Pathways */}
              {!exclusionsExp.focusedDrug && !exclusionsExp.focusedOption && (
                <div className="space-y-4">
                  {exclusionsExp.gateBlockingRules.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 space-y-2">
                      <h4 className="font-extrabold text-rose-950 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        <span>חסימות בטיחות מיידיות בשלב 1:</span>
                      </h4>
                      {exclusionsExp.gateBlockingRules.map((g) => (
                        <div key={g.ruleId} className="p-2.5 rounded-lg bg-white border border-rose-200">
                          <div className="font-bold text-rose-900">{g.reasonHebrew}</div>
                          <FactChips facts={g.factsUsed} />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 1. Arsenal Drugs Vetoed */}
                  {vetoedDrugsCount === 0 ? (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>אף תכשיר מארסנל התרופות לא נפסל רפואית עבור פרופיל זה.</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <h4 className="font-extrabold text-slate-800">
                        1. פירוט תכשירים שסוננו מארסנל התרופות בישראל ({vetoedDrugsCount}):
                      </h4>
                      {exclusionsExp.allVetoedDrugs.map((d) => (
                        <div key={d.drugId} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-extrabold text-slate-900">
                              {d.hebrewName} <span className="text-slate-500 font-normal">({d.brandName})</span>
                            </span>
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-900 font-bold text-[11px]">
                              נפסל ({d.vetoes.length} כללים)
                            </span>
                          </div>
                          {d.vetoes.map((v) => (
                            <div key={v.ruleId} className="pr-3 border-r-2 border-rose-400 space-y-0.5">
                              <div className="text-slate-800 font-medium">{v.reasonHebrew}</div>
                              <div className="text-[11px] text-slate-500">
                                כלל: <code className="font-mono">{v.ruleId}</code> · {v.guidelineCitation}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 2. Systemic Option Pathways Vetoed */}
                  {vetoedOptionsCount > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-200">
                      <h4 className="font-extrabold text-slate-800">
                        2. כרטיסי מסלול סיסטמיים שלא הוצגו ברשימת ההמלצות ({vetoedOptionsCount}):
                      </h4>
                      {exclusionsExp.allVetoedOptions.map((opt) => (
                        <div
                          key={opt.optionId}
                          className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{opt.titleHebrew}</span>
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[11px]">
                              לא הוצג ככרטיס
                            </span>
                          </div>
                          {opt.vetoes.map((v) => (
                            <div key={v.ruleId} className="pr-3 border-r-2 border-amber-400 text-slate-700">
                              {v.reasonHebrew}{' '}
                              <span className="text-[11px] text-slate-500 font-mono">[{v.ruleId}]</span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: COMPARE OPTION A VS OPTION B                             */}
          {/* =============================================================== */}
          {mode === 'COMPARE_OPTIONS' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">אפשרות א׳:</label>
                  <select
                    value={selectedOptionId}
                    onChange={(e) => setSelectedOptionId(e.target.value as PrimaryOptionId)}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-xs"
                  >
                    {allOptions.map((o) => (
                      <option key={o.optionId} value={o.optionId}>
                        {o.status === 'ELIGIBLE' ? `(${o.finalScore}%) ` : '[נפסל] '}
                        {o.titleHebrew}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">מול אפשרות ב׳:</label>
                  <select
                    value={compareSecondId}
                    onChange={(e) => setCompareSecondId(e.target.value as PrimaryOptionId)}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-xs"
                  >
                    {allOptions.map((o) => (
                      <option key={o.optionId} value={o.optionId}>
                        {o.status === 'ELIGIBLE' ? `(${o.finalScore}%) ` : '[נפסל] '}
                        {o.titleHebrew}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-2">
                <h3 className="font-extrabold text-sm text-teal-950">
                  {compareExp.summaryHeadlineHebrew}
                </h3>
                <ul className="space-y-1.5 pt-1">
                  {compareExp.keyDifferentiatorsHebrew.map((diff, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded-xl bg-white border border-teal-100 text-slate-800 font-medium"
                    >
                      • {diff}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: DECISION TABLES (REGIMEN, DOSE TIER, PROGESTOGEN, ROUTE) */}
          {/* =============================================================== */}
          {mode === 'WHY_REGIMEN_DOSE' && (
            <div className="space-y-3">
              <p className="text-slate-600">
                להלן השורות המדויקות שהותאמו עבור המטופלת מתוך 4 טבלאות ההחלטה הקליניות במנוע:
              </p>
              {[
                tablesExp.tables.regimen,
                tablesExp.tables.doseTier,
                tablesExp.tables.progestogenPairing,
                tablesExp.tables.routeDecision
              ].map((t) => (
                <div key={t.tableId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                      {t.tableId} → {t.rowId}
                    </span>
                    <span className="text-[11px] text-slate-500">{t.guidelineCitation}</span>
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm">{t.outcomeSummaryHebrew}</div>
                  <div className="text-slate-700">תנאי השורה: {t.titleHebrew}</div>
                  <FactChips facts={t.factsUsed} />
                </div>
              ))}

              {tablesExp.routeRestrictionFactors.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1.5">
                  <h4 className="font-extrabold text-amber-950">
                    גורמי ציר מתן פעילים אצל המטופלת ({tablesExp.routeRestrictionFactors.length}):
                  </h4>
                  {tablesExp.routeRestrictionFactors.map((rf) => (
                    <div key={rf.ruleId} className="text-slate-800">
                      • <strong>[{rf.ruleId}]</strong> {rf.reasonHebrew}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 5: DETERMINISTIC WHAT-IF COUNTERFACTUAL SANDBOX             */}
          {/* =============================================================== */}
          {mode === 'WHAT_IF' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="font-extrabold text-slate-900">
                  ארגז חול קליני ("מה-אם?") – בדיקה מיידית ללא שינוי תיק המטופלת:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { key: 'withoutGlp1', label: 'ללא זריקת GLP-1 פעילה' },
                    { key: 'bmiUnder30', label: 'ירידת BMI מתחת ל-30' },
                    { key: 'normalizeBpAndLft', label: 'איזון לחץ דם ותפקודי כבד (LFTs תקינים)' },
                    { key: 'validMirenaInPlace', label: 'התקן מירנה 52 מ"ג תקף ברחם (≤5 שנים)' },
                    { key: 'postmenopausalOver12Months', label: 'מעבר לפוסט-מנופאוזה (>12 חודשי אל-ווסת)' }
                  ].map((item) => {
                    const k = item.key as keyof WhatIfOverrides;
                    return (
                      <label
                        key={item.key}
                        className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200 cursor-pointer hover:border-teal-400"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(whatIfOverrides[k])}
                          onChange={(e) =>
                            setWhatIfOverrides((prev) => ({ ...prev, [k]: e.target.checked }))
                          }
                          className="accent-teal-700 w-4 h-4"
                        />
                        <span className="font-semibold text-slate-800">{item.label}</span>
                      </label>
                    );
                  })}
                </div>

                {customWhatIfDiff && (
                  <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-300 space-y-1.5 mt-2">
                    <div className="font-extrabold text-teal-950">תוצאת סימולציית "מה-אם":</div>
                    {customWhatIfDiff.topChanged ? (
                      <div className="text-slate-900 font-bold">
                        • שינוי המלצה #1: מ-"{customWhatIfDiff.previousTopTitle}" אל "{customWhatIfDiff.newTopTitle}"!
                      </div>
                    ) : (
                      <div className="text-slate-700">
                        • האפשרות המדורגת #1 נותרת: {customWhatIfDiff.newTopTitle}
                      </div>
                    )}
                    {customWhatIfDiff.newlyUnblockedOptions.length > 0 && (
                      <div className="text-emerald-900 font-semibold">
                        • מסלולים שנפתחים מחדש: {customWhatIfDiff.newlyUnblockedOptions.join(' | ')}
                      </div>
                    )}
                    {customWhatIfDiff.scoreShifts.map((s) => (
                      <div key={s.titleHebrew} className="text-slate-800">
                        • {s.titleHebrew}: {s.before}% → <strong>{s.after}%</strong> ({s.delta > 0 ? `+${s.delta}` : s.delta})
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-slate-900">
                  סריקת רגישות אוטומטית (אילו שינויים בודדים ישנו את הדירוג של מטופלת זו?):
                </h4>
                {autoCounterfactuals.length === 0 ? (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-medium">
                    ההמלצה המובילה יציבה מול שינויים בודדים במדדים ברי-שינוי של המטופלת.
                  </div>
                ) : (
                  autoCounterfactuals.map((cf) => (
                    <div key={cf.id} className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="font-extrabold text-teal-900">{cf.scenarioLabelHebrew}:</div>
                      {cf.topChanged && (
                        <div className="text-slate-900 font-semibold">
                          • מקום #1 ישתנה ל-<strong>{cf.newTopTitle}</strong> (במקום {cf.previousTopTitle})
                        </div>
                      )}
                      {cf.newlyUnblockedOptions.length > 0 && (
                        <div className="text-emerald-800 font-medium">
                          • ייפתחו אפשרויות שסוננו: {cf.newlyUnblockedOptions.join(', ')}
                        </div>
                      )}
                      {cf.scoreShifts.slice(0, 3).map((s) => (
                        <div key={s.titleHebrew} className="text-[11px] text-slate-600">
                          • {s.titleHebrew}: {s.before}% → {s.after}% ({s.delta > 0 ? `+${s.delta}` : s.delta})
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
