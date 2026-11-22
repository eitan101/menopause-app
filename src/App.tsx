import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Inbox, MessageSquareHeart } from 'lucide-react';
import { evaluateCompletenessGate } from './clinical-engine/completenessGate';
import { createInitialRecord, normalizePatientRecord } from './clinical-engine/defaults';
import {
  ClinicalVisit,
  PatientIntakeSubmission,
  PatientRecord,
  Stage1Data
} from './clinical-engine/types';
import {
  createInitialVisit,
  evaluateUnifiedVisit,
  openNextFollowUpVisit,
  syncRecordFromVisits
} from './clinical-engine/visitWorkflowEngine';
import { Header } from './components/layout/Header';
import { VisitJournalBar } from './components/layout/VisitJournalBar';
import { ImportPatientIntakeModal } from './components/modals/ImportPatientIntakeModal';
import { ModuleHModal } from './components/modals/ModuleHModal';
import { PrintModal } from './components/modals/PrintModal';
import { QrModal } from './components/modals/QrModal';
import { Stage1View } from './components/stage1/Stage1View';
import { FollowUpVisitDataStep } from './components/visit/FollowUpVisitDataStep';
import { LongitudinalJournalView } from './components/visit/LongitudinalJournalView';
import { VisitAssessmentAndPlanStep } from './components/visit/VisitAssessmentAndPlanStep';
import { decryptData, encryptData } from './services/cryptoService';

const DRAFT_STORAGE_KEY = 'menopause_active_draft_v3';

export const App: React.FC = () => {
  const [record, setRecord] = useState<PatientRecord>(() => {
    const saved =
      localStorage.getItem(DRAFT_STORAGE_KEY) ||
      localStorage.getItem('menopause_active_draft_v2') ||
      localStorage.getItem('menopause_active_draft');
    if (saved) {
      try {
        return syncRecordFromVisits(normalizePatientRecord(JSON.parse(saved)));
      } catch (e) {
        console.error('Failed to parse draft from localStorage', e);
      }
    }
    return syncRecordFromVisits(createInitialRecord(false));
  });

  const [isModuleHOpen, setIsModuleHOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isImportIntakeOpen, setIsImportIntakeOpen] = useState(false);
  const [printModalConfig, setPrintModalConfig] = useState<{
    isOpen: boolean;
    type: 'PATIENT_INSTRUCTIONS' | 'PATIENT_LEAFLET' | 'STAGE3_FOLLOWUP' | 'EMR_SUMMARY';
  }>({
    isOpen: false,
    type: 'PATIENT_LEAFLET'
  });

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // ignore storage quota errors
    }
  }, [record]);

  const visits = record.visits && record.visits.length > 0 ? record.visits : [createInitialVisit(record.stage1)];
  const activeVisitIndex = Math.max(
    0,
    visits.findIndex((v) => v.visitId === record.activeVisitId)
  );
  const activeVisit = visits[activeVisitIndex] || visits[0];
  const previousVisit = activeVisitIndex > 0 ? visits[activeVisitIndex - 1] : undefined;
  const baselineVisit = visits[0];
  const viewMode = record.viewMode || 'VISIT_WORKFLOW';

  const activeGate = useMemo(
    () => evaluateCompletenessGate(activeVisit.clinicalData),
    [activeVisit.clinicalData]
  );

  const lastVisitGate = useMemo(
    () => evaluateCompletenessGate(visits[visits.length - 1].clinicalData),
    [visits]
  );

  const updateVisitById = (visitId: string, updater: (prevVisit: ClinicalVisit) => ClinicalVisit) => {
    setRecord((prev) => {
      const currVisits =
        prev.visits && prev.visits.length > 0 ? prev.visits : [createInitialVisit(prev.stage1)];
      const nextVisits = currVisits.map((v) => (v.visitId === visitId ? updater(v) : v));
      return syncRecordFromVisits({
        ...prev,
        visits: nextVisits
      });
    });
  };

  const handleUpdateActiveVisit = (patch: Partial<ClinicalVisit>) => {
    updateVisitById(activeVisit.visitId, (v) => ({
      ...v,
      ...patch
    }));
  };

  const handleVisit1Stage1Change = (updated: Partial<Stage1Data>) => {
    updateVisitById(activeVisit.visitId, (v) => ({
      ...v,
      clinicalData: { ...v.clinicalData, ...updated }
    }));
  };

  const handleProceedToPlanInActiveVisit = () => {
    updateVisitById(activeVisit.visitId, (v) => {
      const evalRes = evaluateUnifiedVisit(v, previousVisit, baselineVisit);
      return {
        ...v,
        activeSubStep: 'ASSESSMENT_AND_PLAN',
        selectedPlan: v.selectedPlan || evalRes.effectiveSelectedPlan
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewFollowUpVisit = () => {
    setRecord((prev) => {
      const currVisits =
        prev.visits && prev.visits.length > 0 ? prev.visits : [createInitialVisit(prev.stage1)];
      const last = currVisits[currVisits.length - 1];
      const prevToLast = currVisits.length > 1 ? currVisits[currVisits.length - 2] : undefined;
      const lastEval = evaluateUnifiedVisit(last, prevToLast, currVisits[0]);

      // וידוא שלביקור הקודם שמורה תוכנית הטיפול הפעילה שלו לפני פתיחת ביקור ההמשך
      const finalizedLast: ClinicalVisit = {
        ...last,
        selectedPlan: last.selectedPlan || lastEval.effectiveSelectedPlan,
        fullTreatmentSummary: lastEval.fullTreatmentSummary
      };
      const nextVisit = openNextFollowUpVisit(finalizedLast);

      const updatedVisits = [...currVisits.slice(0, -1), finalizedLast, nextVisit];
      return syncRecordFromVisits({
        ...prev,
        visits: updatedVisits,
        activeVisitId: nextVisit.visitId,
        viewMode: 'VISIT_WORKFLOW'
      });
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectVisit = (visitId: string, subStep?: 'DATA_COLLECTION' | 'ASSESSMENT_AND_PLAN') => {
    setRecord((prev) => {
      const currVisits = prev.visits || [];
      const nextVisits = subStep
        ? currVisits.map((v) => (v.visitId === visitId ? { ...v, activeSubStep: subStep } : v))
        : currVisits;
      return syncRecordFromVisits({
        ...prev,
        visits: nextVisits,
        activeVisitId: visitId,
        viewMode: 'VISIT_WORKFLOW'
      });
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportPatientSubmission = (
    submission: PatientIntakeSubmission,
    asNewPatient: boolean
  ) => {
    if (asNewPatient) {
      const clean = createInitialRecord(true);
      const firstVisit = createInitialVisit(submission.stage1, {
        uncertainFields: submission.uncertainFields,
        patientQuestions: submission.patientAdditionalQuestions
      });
      setRecord(
        syncRecordFromVisits({
          ...clean,
          stage1: submission.stage1,
          visits: [firstVisit],
          activeVisitId: firstVisit.visitId,
          viewMode: 'VISIT_WORKFLOW'
        })
      );
    } else {
      updateVisitById(visits[0].visitId, (v) => ({
        ...v,
        clinicalData: submission.stage1,
        patientUncertainFields: submission.uncertainFields,
        patientAdditionalQuestions: submission.patientAdditionalQuestions,
        activeSubStep: 'DATA_COLLECTION'
      }));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportJson = async () => {
    try {
      const encryptedBase64 = await encryptData(record);
      const blob = new Blob([encryptedBase64], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Menopause_Record_${record.stage1.patientId || 'patient'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Encryption failed', err);
      alert('שגיאה בהצפנת קובץ המטופלת.');
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      let parsed: any;
      try {
        parsed = await decryptData<PatientRecord>(text.trim());
      } catch {
        parsed = JSON.parse(text);
      }
      const normalized = syncRecordFromVisits(normalizePatientRecord(parsed));
      setRecord(normalized);
    } catch (err) {
      console.error('Import failed', err);
      alert('שגיאה בפענוח הקובץ. אנא ודא/י שהקובץ תקין.');
    }
  };

  const handleRestoreFromCompressed = (data: any) => {
    const normalized = syncRecordFromVisits(normalizePatientRecord(data));
    setRecord(normalized);
  };

  const handleResetPatient = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    localStorage.removeItem('menopause_active_draft_v2');
    localStorage.removeItem('menopause_active_draft');
    const cleanRecord = createInitialRecord(true);
    setRecord(cleanRecord);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resolveUncertainField = (fieldLabel: string) => {
    const next = (activeVisit.patientUncertainFields || []).filter((x) => x !== fieldLabel);
    handleUpdateActiveVisit({ patientUncertainFields: next });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 font-hebrew">
      <Header
        record={record}
        onOpenModuleH={() => setIsModuleHOpen(true)}
        onOpenImportPatientIntake={() => setIsImportIntakeOpen(true)}
        onOpenQr={() => setIsQrModalOpen(true)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetPatient={handleResetPatient}
      />

      <VisitJournalBar
        visits={visits}
        activeVisitId={activeVisit.visitId}
        viewMode={viewMode}
        isCurrentVisitDataComplete={activeGate.isPassed}
        canOpenNewFollowUpVisit={lastVisitGate.isPassed}
        onSelectVisit={(id) => handleSelectVisit(id)}
        onSelectSubStep={(subStep) => handleUpdateActiveVisit({ activeSubStep: subStep })}
        onOpenNewVisit={handleOpenNewFollowUpVisit}
        onToggleJournalView={(mode) => setRecord((prev) => ({ ...prev, viewMode: mode }))}
      />

      <main className="flex-1">
        {viewMode === 'LONGITUDINAL_JOURNAL' ? (
          <LongitudinalJournalView
            record={record}
            visits={visits}
            onJumpToVisit={(visitId, subStep) => handleSelectVisit(visitId, subStep)}
            onOpenNewVisit={handleOpenNewFollowUpVisit}
            onPrintEmrSummary={() =>
              setPrintModalConfig({ isOpen: true, type: 'EMR_SUMMARY' })
            }
          />
        ) : activeVisit.activeSubStep === 'DATA_COLLECTION' ? (
          activeVisit.visitNumber === 1 ? (
            <div>
              {/* סרגל עליון בביקור #1 לקליטת שאלון המטופלת והצגת פריטים שהמטופלת ביקשה לברר יחד */}
              <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-3 no-print">
                <div className="bg-white rounded-2xl border border-teal-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-extrabold text-teal-950 text-sm">
                      ביקור #1 (ביקור ראשון) – איסוף נתונים מלא והערכה ראשונית
                    </div>
                    <p className="text-slate-600">
                      מלאי את הנתונים במהלך המפגש או טעני בלחיצה אחת את השאלון המקדים שהמטופלת שלחה למייל
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsImportIntakeOpen(true)}
                    className="flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white font-bold px-4 py-2 rounded-xl shadow-sm transition"
                  >
                    <Inbox className="w-4 h-4" />
                    <span>קליטת שאלון מטופלת / שליחת קישור</span>
                  </button>
                </div>

                {/* אם המטופלת סימנה בשאלון המקדים פריטים כ"לא יודעת / נברר בביקור" או כתבה שאלות */}
                {((activeVisit.patientUncertainFields &&
                  activeVisit.patientUncertainFields.length > 0) ||
                  activeVisit.patientAdditionalQuestions) && (
                  <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2.5 text-xs">
                    {activeVisit.patientUncertainFields &&
                      activeVisit.patientUncertainFields.length > 0 && (
                        <div>
                          <div className="font-extrabold text-amber-950 flex items-center gap-1.5 mb-1.5">
                            <HelpCircle className="w-4 h-4 text-amber-700" />
                            <span>
                              סעיפים שהמטופלת סימנה בשאלון המקדים "לא יודעת / נברר יחד בביקור" (לחצי לסגירה לאחר וידוא):
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {activeVisit.patientUncertainFields.map((fld) => (
                              <button
                                key={fld}
                                type="button"
                                onClick={() => resolveUncertainField(fld)}
                                className="inline-flex items-center gap-1.5 bg-white hover:bg-emerald-50 border border-amber-300 text-amber-950 px-3 py-1 rounded-full font-semibold transition"
                              >
                                <span>{fld}</span>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                    {activeVisit.patientAdditionalQuestions && (
                      <div className="flex items-start gap-2 pt-1 text-teal-950">
                        <MessageSquareHeart className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                        <div>
                          <strong>שאלות ונושאים שהמטופלת ביקשה להעלות בביקור: </strong>
                          <span>{activeVisit.patientAdditionalQuestions}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Stage1View
                key={`s1_${record.recordSessionId}_${activeVisit.visitId}`}
                data={activeVisit.clinicalData}
                onChange={handleVisit1Stage1Change}
                onProceedToStage2={handleProceedToPlanInActiveVisit}
                onPrintPatientInstructions={() =>
                  setPrintModalConfig({ isOpen: true, type: 'PATIENT_INSTRUCTIONS' })
                }
              />
            </div>
          ) : (
            <FollowUpVisitDataStep
              key={`fu_data_${record.recordSessionId}_${activeVisit.visitId}`}
              visit={activeVisit}
              previousVisit={previousVisit || baselineVisit}
              baselineVisit={baselineVisit}
              onUpdateVisit={handleUpdateActiveVisit}
              onProceedToAssessmentAndPlan={handleProceedToPlanInActiveVisit}
              onPrintPreliminaryTests={() =>
                setPrintModalConfig({ isOpen: true, type: 'PATIENT_INSTRUCTIONS' })
              }
            />
          )
        ) : (
          <VisitAssessmentAndPlanStep
            key={`plan_${record.recordSessionId}_${activeVisit.visitId}`}
            record={record}
            visit={activeVisit}
            previousVisit={previousVisit}
            baselineVisit={baselineVisit}
            onUpdateVisit={handleUpdateActiveVisit}
            onOpenNewFollowUpVisit={handleOpenNewFollowUpVisit}
            onOpenLongitudinalJournal={() =>
              setRecord((prev) => ({ ...prev, viewMode: 'LONGITUDINAL_JOURNAL' }))
            }
            onPrintPatientInstructions={() =>
              setPrintModalConfig({
                isOpen: true,
                type: activeVisit.visitNumber === 1 ? 'PATIENT_LEAFLET' : 'STAGE3_FOLLOWUP'
              })
            }
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500 no-print">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            מערכת קלינית תומכת החלטה לגיל המעבר | יומן ביקורים מאוחד וארכיטקטורת{' '}
            <strong>Zero-Server (Client-Side Only)</strong>
          </div>
          <div className="text-slate-400">
            מבוסס על שאלון IMS, מחשבון AHA PREVENT™, הנחיות NICE 2024, BMS 2024–2026, ACOG 2026, Red Whale וההסתדרות הרפואית
          </div>
        </div>
      </footer>

      <ImportPatientIntakeModal
        isOpen={isImportIntakeOpen}
        onClose={() => setIsImportIntakeOpen(false)}
        onImportSubmission={handleImportPatientSubmission}
      />

      <ModuleHModal
        isOpen={isModuleHOpen}
        onClose={() => setIsModuleHOpen(false)}
        record={record}
      />

      <QrModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        record={record}
        onRestoreFromCompressed={handleRestoreFromCompressed}
      />

      <PrintModal
        isOpen={printModalConfig.isOpen}
        type={printModalConfig.type}
        record={record}
        onClose={() => setPrintModalConfig({ ...printModalConfig, isOpen: false })}
      />
    </div>
  );
};
