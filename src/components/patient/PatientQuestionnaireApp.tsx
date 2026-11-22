import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  HeartHandshake,
  HelpCircle,
  Info,
  Mail,
  Plus,
  RotateCcw,
  Send,
  Trash2
} from 'lucide-react';
import { createBlankStage1Data, normalizeStage1Data } from '../../clinical-engine/defaults';
import {
  IMS_19_SYMPTOM_ITEMS,
  IMS_SYMPTOM_DOMAINS,
  ImsSymptomDomainId,
  getSymptomEntry
} from '../../clinical-engine/imsSymptoms';
import {
  ContraceptionMethod,
  CyclePattern,
  MedicalHistoryHierarchical,
  MedicationHistoryHierarchical,
  PatientIntakeSubmission,
  PriorFailedTreatment,
  Score0To4,
  ScreeningStatus,
  Stage1Data
} from '../../clinical-engine/types';
import {
  PATIENT_INTAKE_TARGET_EMAIL,
  buildPatientIntakeEmailPackage
} from '../../services/patientIntakeService';

const PATIENT_DRAFT_STORAGE_KEY = 'menopause_patient_intake_draft_v1';

const PATIENT_SEVERITY_LABELS: Record<Score0To4, string> = {
  0: '0 - כלל לא',
  1: '1 - במידה קלה',
  2: '2 - במידה בינונית',
  3: '3 - במידה רבה',
  4: '4 - במידה רבה מאוד'
};

const PATIENT_IMPORTANCE_LABELS: Record<Score0To4, string> = {
  0: '0 - לא מפריע לי',
  1: '1 - מעט חשוב',
  2: '2 - חשוב לטפל',
  3: '3 - חשוב מאוד',
  4: '4 - הכי חשוב לי'
};

const PATIENT_FREQUENCY_LABELS: Record<Score0To4, string> = {
  0: '0 - נדיר / אין',
  1: '1 - כפעם ביום',
  2: '2 - כפעמיים ביום',
  3: '3 - כ-3 פעמים ביום',
  4: '4 - 4 פעמים ומעלה ביום'
};

const PRIOR_TREATMENT_PATIENT_LABELS: Record<PriorFailedTreatment['treatmentKey'], string> = {
  ESTROGEL_SANDRENA: 'ג׳ל אסטרוגן למריחה על העור (אסטרוג׳ל / סנדרנה)',
  EVOREL_PATCH: 'מדבקות הורמונליות לעור (אוורל / אוורל קונטי / סקווי)',
  UTROGESTAN_ORAL: 'כדורי פרוגסטרון (אוטרוגסטן)',
  MIRENA_IUS: 'התקן רחמי מירנה',
  ORAL_FEMOSTON: 'כדורי פמוסטון / פמוסטון קונטי',
  ORAL_COMBINED_NETA: 'כדורים משולבים (אקטיבל / אוויאנה / נובופם / אנג׳ליק)',
  VEOZA_NK3: 'כדורים לא-הורמונליים לגלי חום (ויוזה / לינקואט)',
  SSRI_SNRI: 'טיפול תרופתי למצב רוח / גלי חום (ציפרלקס / ונלפקסין וכד׳)',
  OTHER: 'טיפול אחר (תרופתי או טבעי)'
};

const UncertainToggleChip: React.FC<{
  fieldLabel: string;
  uncertainFields: string[];
  onToggle: (label: string) => void;
}> = ({ fieldLabel, uncertainFields, onToggle }) => {
  const active = uncertainFields.includes(fieldLabel);
  return (
    <button
      type="button"
      onClick={() => onToggle(fieldLabel)}
      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition font-medium ${
        active
          ? 'bg-amber-100 border-amber-400 text-amber-900 font-semibold'
          : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
      }`}
    >
      <HelpCircle className="w-3.5 h-3.5" />
      <span>{active ? 'סומן: נברר יחד בביקור ✓' : 'לא יודעת / נברר בביקור'}</span>
    </button>
  );
};

export const PatientQuestionnaireApp: React.FC = () => {
  const [data, setData] = useState<Stage1Data>(() => {
    try {
      const saved = localStorage.getItem(PATIENT_DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return normalizeStage1Data(parsed.stage1 || parsed);
      }
    } catch {
      // ignore
    }
    return createBlankStage1Data();
  });

  const [uncertainFields, setUncertainFields] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(PATIENT_DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed.uncertainFields) ? parsed.uncertainFields : [];
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [patientAdditionalQuestions, setPatientAdditionalQuestions] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(PATIENT_DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return String(parsed.patientAdditionalQuestions || '');
      }
    } catch {
      // ignore
    }
    return '';
  });

  const [activeSymptomDomain, setActiveSymptomDomain] = useState<'ALL' | ImsSymptomDomainId>('ALL');
  const [showOptionalBloodValues, setShowOptionalBloodValues] = useState(false);
  const [newPriorKey, setNewPriorKey] = useState<PriorFailedTreatment['treatmentKey']>('ORAL_FEMOSTON');
  const [newPriorStopCategory, setNewPriorStopCategory] =
    useState<NonNullable<PriorFailedTreatment['stopReasonCategory']>>('INTOLERANCE_OR_ALLERGY');
  const [newPriorReason, setNewPriorReason] = useState('');

  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [emailActionBanner, setEmailActionBanner] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        PATIENT_DRAFT_STORAGE_KEY,
        JSON.stringify({
          stage1: data,
          uncertainFields,
          patientAdditionalQuestions
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [data, uncertainFields, patientAdditionalQuestions]);

  const updateData = (patch: Partial<Stage1Data>) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

  const updateMedical = (patch: Partial<MedicalHistoryHierarchical>) => {
    setData((prev) => ({
      ...prev,
      medicalHistory: { ...prev.medicalHistory, ...patch }
    }));
  };

  const updateMedications = (patch: Partial<MedicationHistoryHierarchical>) => {
    setData((prev) => ({
      ...prev,
      medications: { ...prev.medications, ...patch }
    }));
  };

  const toggleUncertain = (label: string) => {
    setUncertainFields((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleWeightHeight = (weightKg: number, heightCm: number) => {
    const heightM = heightCm > 0 ? heightCm / 100 : 1.64;
    const bmi =
      weightKg > 0 && heightCm > 0 ? Number((weightKg / (heightM * heightM)).toFixed(1)) : 0;
    updateData({ weightKg, heightCm, bmi });
  };

  const updateSymptom = (
    id: string,
    field: 'severity' | 'importance' | 'frequency',
    val: Score0To4
  ) => {
    const prev = getSymptomEntry(data.symptoms, id);
    const updated = { ...prev, [field]: val };
    if (field === 'severity' && val > 0 && prev.severity === 0 && prev.importance === 0) {
      updated.importance = val;
    }
    if (field === 'severity' && val === 0 && updated.frequency !== undefined) {
      updated.frequency = 0;
    }
    updateData({
      symptoms: {
        ...data.symptoms,
        [id]: updated
      }
    });
  };

  const addPriorTreatment = () => {
    if (!newPriorReason.trim()) return;
    const item: PriorFailedTreatment = {
      id: `pt_prior_${Date.now()}`,
      treatmentKey: newPriorKey,
      customName: PRIOR_TREATMENT_PATIENT_LABELS[newPriorKey],
      reasonStopped: newPriorReason.trim(),
      stopReasonCategory: newPriorStopCategory
    };
    updateData({
      preferences: {
        ...data.preferences,
        priorFailedTreatments: [...data.preferences.priorFailedTreatments, item]
      }
    });
    setNewPriorReason('');
  };

  const removePriorTreatment = (id: string) => {
    updateData({
      preferences: {
        ...data.preferences,
        priorFailedTreatments: data.preferences.priorFailedTreatments.filter((p) => p.id !== id)
      }
    });
  };

  const submission: PatientIntakeSubmission = useMemo(
    () => ({
      version: '1.0',
      submittedAtIso: new Date().toISOString(),
      stage1: data,
      uncertainFields,
      patientAdditionalQuestions
    }),
    [data, uncertainFields, patientAdditionalQuestions]
  );

  const emailPkg = useMemo(() => buildPatientIntakeEmailPackage(submission), [submission]);

  const handleSendViaEmailClient = () => {
    try {
      navigator.clipboard?.writeText(emailPkg.fullTextBody).catch(() => {});
    } catch {
      // ignore
    }
    setEmailActionBanner(
      `נפתחת תוכנת הדוא"ל לשליחה אל ${PATIENT_INTAKE_TARGET_EMAIL}. (גיבוי של מלוא התשובות הועתק גם ללוח במקרה שתוכנת המייל במכשיר אינה מוגדרת).`
    );
    window.location.href = emailPkg.mailtoUrl;
  };

  const handleCopyBody = async () => {
    try {
      await navigator.clipboard.writeText(emailPkg.fullTextBody);
      setCopiedSummary(true);
      setEmailActionBanner(
        `תוכן השאלון הועתק! ניתן להדביק אותו במייל חדש ולשלוח אל ${PATIENT_INTAKE_TARGET_EMAIL}.`
      );
      setTimeout(() => setCopiedSummary(false), 3000);
    } catch {
      alert('לא ניתן היה להעתיק אוטומטית – ניתן לפתוח את התצוגה המקדימה ולהעתיק ידנית.');
    }
  };

  const handleDownloadFile = () => {
    const blob = new Blob([JSON.stringify(submission, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `שאלון_הכנה_לביקור_${data.fullName || data.patientId || 'מטופלת'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearForm = () => {
    localStorage.removeItem(PATIENT_DRAFT_STORAGE_KEY);
    setData(createBlankStage1Data());
    setUncertainFields([]);
    setPatientAdditionalQuestions('');
    setEmailActionBanner('');
    setConfirmClear(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibleSymptoms = IMS_19_SYMPTOM_ITEMS.filter(
    (s) => activeSymptomDomain === 'ALL' || s.domainId === activeSymptomDomain
  );

  const markedSymptomsCount = IMS_19_SYMPTOM_ITEMS.filter(
    (s) => getSymptomEntry(data.symptoms, s.id).severity > 0
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-hebrew flex flex-col">
      {/* כותרת נקייה וידידותית למטופלת – ללא שום קישור למסך הרופאה */}
      <header className="bg-gradient-to-l from-teal-800 via-teal-700 to-emerald-800 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center border border-white/25">
              <HeartHandshake className="w-5 h-5 text-teal-100" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                שאלון הכנה לקראת ביקור במרפאת גיל המעבר
              </h1>
              <p className="text-xs text-teal-100/90">
                איסוף מידע מקדים לטובת היכרות מעמיקה והכנה לביקור שלך
              </p>
            </div>
          </div>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs px-3 py-1.5 rounded-xl border border-white/20 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ניקוי טופס</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-rose-950/90 border border-rose-300/60 px-2.5 py-1 rounded-xl text-xs">
              <span>לנקות הכל?</span>
              <button
                type="button"
                onClick={handleClearForm}
                className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-2 py-0.5 rounded"
              >
                כן
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="bg-white/15 hover:bg-white/25 text-white px-2 py-0.5 rounded"
              >
                ביטול
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* כרטיס פתיחה והנחיות מרגיעות למטופלת */}
        <section className="bg-teal-50/90 border-2 border-teal-200 rounded-2xl p-5 shadow-sm space-y-2.5">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-teal-600 text-white shrink-0 mt-0.5">
              <Info className="w-5 h-5" />
            </div>
            <div className="space-y-2 text-sm leading-relaxed text-slate-800">
              <h2 className="text-base font-extrabold text-teal-950">
                ברוכה הבאה! כמה מילים חשובות לפני שמתחילות:
              </h2>
              <p>
                מטרת השאלון היא לעזור לך לארגן בנחת את התחושות, הרקע הרפואי והנושאים שחשובים לך לקראת הפגישה.
              </p>
              <ul className="list-disc pr-5 space-y-1 text-xs sm:text-sm text-teal-950 font-medium">
                <li>
                  <strong>מלאי רק את המידע שיש לך וידוע לך כרגע</strong> – אין שום שדה חובה שחוסם את שליחת הטופס, ואין צורך לחפש מסמכים שאינם זמינים לך.
                </li>
                <li>
                  בכל סעיף שאינך בטוחה לגביו תוכלי לדלג או לסמן{' '}
                  <span className="inline-block bg-white border border-teal-300 px-2 py-0.5 rounded-full text-xs">
                    לא יודעת / נברר בביקור
                  </span>
                  .
                </li>
                <li>
                  <strong>בכל מקרה, במהלך הביקור נעבור יחד עם הרופאה על הטופס</strong> כדי לוודא את הנתונים, לעיין בתיק הרפואי ולהשלים כל פרט חסר.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* סעיף 1: פרטים אישיים ואורח חיים */}
        {/* ================================================================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">1. פרטים אישיים ואורח חיים</h3>
              <p className="text-xs text-slate-500">מידע כללי ומדדים בסיסיים (אם ידועים לך)</p>
            </div>
            <UncertainToggleChip
              fieldLabel="מדדים אישיים (משקל / לחץ דם)"
              uncertainFields={uncertainFields}
              onToggle={toggleUncertain}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">שם מלא</label>
              <input
                type="text"
                value={data.fullName}
                onChange={(e) => updateData({ fullName: e.target.value })}
                placeholder="שם פרטי ומשפחה"
                className="w-full p-2.5 border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">מספר תעודת זהות</label>
              <input
                type="text"
                value={data.patientId}
                onChange={(e) => updateData({ patientId: e.target.value })}
                placeholder="לזיהוי הפנייה במרפאה"
                className="w-full p-2.5 border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">גיל</label>
              <input
                type="number"
                min={18}
                max={99}
                value={data.age || ''}
                onChange={(e) => updateData({ age: Number(e.target.value) || 0 })}
                placeholder="לדוגמה: 51"
                className="w-full p-2.5 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">עיסוק / מקצוע (אופציונלי)</label>
              <input
                type="text"
                value={data.occupation}
                onChange={(e) => updateData({ occupation: e.target.value })}
                placeholder="לדוגמה: ניהול, הוראה..."
                className="w-full p-2.5 border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                מוצא משפחתי (להתאמת בדיקות סקר בסל הבריאות)
              </label>
              <select
                value={data.ethnicity}
                onChange={(e) => updateData({ ethnicity: e.target.value as Stage1Data['ethnicity'] })}
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="OTHER">אחר / מעדיפה לברר בביקור</option>
                <option value="ASHKENAZI">מוצא אשכנזי (מלא)</option>
                <option value="MIXED_ASHKENAZI">מוצא אשכנזי חלקי</option>
                <option value="SEPHARDIC_MIZRAHI">מוצא ספרדי / מזרחי</option>
                <option value="ETHIOPIAN">מוצא אתיופי</option>
                <option value="ARAB">חברה ערבית</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">משקל (ק"ג)</label>
                <input
                  type="number"
                  value={data.weightKg || ''}
                  onChange={(e) => handleWeightHeight(Number(e.target.value) || 0, data.heightCm)}
                  placeholder="משוער"
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">גובה (ס"מ)</label>
                <input
                  type="number"
                  value={data.heightCm || ''}
                  onChange={(e) => handleWeightHeight(data.weightKg, Number(e.target.value) || 0)}
                  placeholder="למשל 165"
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                לחץ דם אחרון (רק אם ידוע לך – אחרת נמדוד במרפאה)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={data.bpSystolic || ''}
                  onChange={(e) => updateData({ bpSystolic: Number(e.target.value) || 0 })}
                  placeholder="סיסטולי (למשל 120)"
                  className="w-full p-2 border border-slate-300 rounded-xl"
                />
                <span className="text-slate-400 font-bold">/</span>
                <input
                  type="number"
                  value={data.bpDiastolic || ''}
                  onChange={(e) => updateData({ bpDiastolic: Number(e.target.value) || 0 })}
                  placeholder="דיאסטולי (80)"
                  className="w-full p-2 border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">הרגלי תזונה ביומיום</label>
              <select
                value={data.nutritionQuality}
                onChange={(e) =>
                  updateData({ nutritionQuality: e.target.value as Stage1Data['nutritionQuality'] })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="HEALTHY">תזונה מאוזנת ומגוונת ברובה</option>
                <option value="AVERAGE">תזונה רגילה / מעורבת</option>
                <option value="POOR">ארוחות לא סדירות / מעובדות ברובן</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">מנות אלכוהול בשבוע ממוצע</label>
              <input
                type="number"
                min={0}
                max={40}
                value={data.alcoholUnitsPerWeek || ''}
                onChange={(e) => updateData({ alcoholUnitsPerWeek: Number(e.target.value) || 0 })}
                placeholder="0"
                className="w-full p-2.5 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.isSmoker}
                onChange={(e) => updateData({ isSmoker: e.target.checked })}
                className="w-4 h-4 rounded text-teal-600"
              />
              <span className="font-medium">מעשנת כיום</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.exerciseRegular}
                onChange={(e) => updateData({ exerciseRegular: e.target.checked })}
                className="w-4 h-4 rounded text-teal-600"
              />
              <span className="font-medium">מבצעת פעילות גופנית סדירה (לפחות פעמיים-שלוש בשבוע)</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              הערות חופשיות לגבי אורח החיים או השגרה היומית (אופציונלי)
            </label>
            <textarea
              rows={2}
              value={data.demographicsLifestyleNotes}
              onChange={(e) => updateData({ demographicsLifestyleNotes: e.target.value })}
              placeholder="כל פרט נוסף שתרצי לשתף..."
              className="w-full p-2.5 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </section>

        {/* ================================================================= */}
        {/* סעיף 2: מחזור חודשי, הריונות ואמצעי מניעה */}
        {/* ================================================================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                2. מחזור חודשי, היסטוריה גינקולוגית ואמצעי מניעה
              </h3>
              <p className="text-xs text-slate-500">מלאי ככל שזכור לך – נדייק יחד בביקור</p>
            </div>
            <UncertainToggleChip
              fieldLabel="פרטי מחזור / ניתוח גינקולוגי / התקן"
              uncertainFields={uncertainFields}
              onToggle={toggleUncertain}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">מספר הריונות</label>
              <input
                type="number"
                min={0}
                value={data.gravida || ''}
                onChange={(e) => updateData({ gravida: Number(e.target.value) || 0 })}
                placeholder="0"
                className="w-full p-2 border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">מספר לידות</label>
              <input
                type="number"
                min={0}
                value={data.para || ''}
                onChange={(e) => updateData({ para: Number(e.target.value) || 0 })}
                placeholder="0"
                className="w-full p-2 border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">גיל וסת ראשונה (אם זכור)</label>
              <input
                type="number"
                min={8}
                max={22}
                value={data.menarcheAge || ''}
                onChange={(e) => updateData({ menarcheAge: Number(e.target.value) || 0 })}
                placeholder="למשל 13"
                className="w-full p-2 border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">תאריך וסת אחרונה (משוער)</label>
              <input
                type="date"
                value={data.lastPeriodDate}
                onChange={(e) => updateData({ lastPeriodDate: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">איך נראה המחזור החודשי בתקופה האחרונה?</label>
              <select
                value={data.cyclePattern}
                onChange={(e) => updateData({ cyclePattern: e.target.value as CyclePattern })}
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="REGULAR">עדיין סדיר ברובו</option>
                <option value="VARIATION_OVER_7_DAYS">שינויים באורך המחזור (הקדמה או איחור של שבוע ומעלה)</option>
                <option value="SKIPPED_OVER_60_DAYS">דילוגים של חודשיים ומעלה בין וסת לווסת</option>
                <option value="AMENORRHEA_OVER_12_MONTHS">לא הייתה וסת כלל מעל שנה רצופה</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">כמה חודשים עברו מאז הווסת האחרונה?</label>
              <input
                type="number"
                min={0}
                max={480}
                value={data.monthsSinceLastPeriod || ''}
                onChange={(e) => updateData({ monthsSinceLastPeriod: Number(e.target.value) || 0 })}
                placeholder="למשל: 0 אם סדיר, או 14 אם מעל שנה"
                className="w-full p-2.5 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">עוצמת הדימום (אם עדיין יש מחזור)</label>
              <select
                value={data.bleedingIntensity}
                onChange={(e) =>
                  updateData({ bleedingIntensity: e.target.value as Stage1Data['bleedingIntensity'] })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="NONE">ללא וסת</option>
                <option value="LIGHT">דימום קל</option>
                <option value="NORMAL">דימום רגיל</option>
                <option value="HEAVY">דימום כבד או ממושך</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.hadHysterectomy}
                onChange={(e) => updateData({ hadHysterectomy: e.target.checked })}
                className="w-4 h-4 rounded text-teal-600"
              />
              <span className="font-medium">עברתי ניתוח לכריתת רחם</span>
            </label>

            {data.hadHysterectomy && (
              <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
                <input
                  type="checkbox"
                  checked={Boolean(data.cervixConserved)}
                  onChange={(e) => updateData({ cervixConserved: e.target.checked })}
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>ידוע לי שצוואר הרחם נשמר (אם אינך בטוחה – השאירי לא מסומן ונבדוק בביקור)</span>
              </label>
            )}

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.hadBsoOrRrso}
                onChange={(e) => updateData({ hadBsoOrRrso: e.target.checked })}
                className="w-4 h-4 rounded text-teal-600"
              />
              <span className="font-medium">עברתי כריתת שתי השחלות</span>
            </label>

            {data.hadBsoOrRrso && (
              <div className="flex items-center gap-2">
                <span>בגיל:</span>
                <input
                  type="number"
                  value={data.rrsoAge || ''}
                  onChange={(e) => updateData({ rrsoAge: Number(e.target.value) || undefined })}
                  placeholder="גיל בניתוח"
                  className="w-24 p-1.5 border border-slate-300 rounded-lg"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-100">
            <div>
              <label className="block font-bold text-slate-700 mb-1">אמצעי מניעה נוכחי (אם רלוונטי)</label>
              <select
                value={data.contraception.currentMethod}
                onChange={(e) =>
                  updateData({
                    contraception: {
                      ...data.contraception,
                      currentMethod: e.target.value as ContraceptionMethod
                    }
                  })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="NONE">ללא אמצעי מניעה</option>
                <option value="MIRENA_52MG">התקן הורמונלי מירנה (Mirena)</option>
                <option value="LOW_DOSE_IUS_KYLEENA">התקן הורמונלי קיילינה / ג׳נס (Kyleena / Jaydess)</option>
                <option value="COPPER_IUD">התקן נחושת (לא הורמונלי)</option>
                <option value="POP_SLYND_CERAZETTE">גלולות פרוגסטרון בלבד (סלינד / סרזט / פומיניק)</option>
                <option value="CHC_PILL_PATCH_RING">גלולות משולבות / מדבקת אוורה / טבעת נובהרינג</option>
                <option value="BARRIER_OR_STERILIZATION">אמצעי חציצה (קונדום) / קשירת חצוצרות</option>
              </select>
            </div>

            {data.contraception.currentMethod === 'MIRENA_52MG' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  תאריך התקנת המירנה (משוער, אם זכור לך)
                </label>
                <input
                  type="date"
                  value={data.contraception.mirenaInsertionDate}
                  onChange={(e) =>
                    updateData({
                      contraception: { ...data.contraception, mirenaInsertionDate: e.target.value }
                    })
                  }
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.contraception.needsContraceptionCounseling}
                onChange={(e) =>
                  updateData({
                    contraception: {
                      ...data.contraception,
                      needsContraceptionCounseling: e.target.checked
                    }
                  })
                }
                className="w-4 h-4 rounded text-teal-600"
              />
              <span>אשמח להתייעץ בביקור גם לגבי צורך באמצעי מניעה</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              פרטים נוספים לגבי המחזור או היסטוריה גינקולוגית (אופציונלי)
            </label>
            <textarea
              rows={2}
              value={data.menstrualStageNotes}
              onChange={(e) => updateData({ menstrualStageNotes: e.target.value })}
              placeholder="למשל: שינויים באופי הווסת, תאריך התקנה משוער..."
              className="w-full p-2.5 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </section>

        {/* ================================================================= */}
        {/* סעיף 3: שאלון התסמינים (19 פריטי IMS) */}
        {/* ================================================================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                3. אילו תסמינים את חווה בתקופה האחרונה? (שאלון האגודה הישראלית לגיל המעבר)
              </h3>
              <p className="text-xs text-slate-500">
                סמני רק את התסמינים שרלוונטיים לך, וצייני גם עד כמה חשוב לך שנתמקד בהם בביקור ({markedSymptomsCount} תסמינים סומנו)
              </p>
            </div>
          </div>

          {/* סינון לפי תחומים לנוחות המטופלת */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSymptomDomain('ALL')}
              className={`text-xs px-3 py-1.5 rounded-full border font-semibold transition ${
                activeSymptomDomain === 'ALL'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              כל הסעיפים (19)
            </button>
            {IMS_SYMPTOM_DOMAINS.map((dom) => (
              <button
                key={dom.id}
                type="button"
                onClick={() => setActiveSymptomDomain(dom.id)}
                className={`text-xs px-3 py-1.5 rounded-full border font-medium transition ${
                  activeSymptomDomain === dom.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {dom.titleHebrew.replace(/^\d+\.\s*/, '')}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visibleSymptoms.map((item) => {
              const entry = getSymptomEntry(data.symptoms, item.id);
              const isActive = entry.severity > 0 || entry.importance > 0;
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border transition ${
                    isActive
                      ? 'bg-teal-50/50 border-teal-300 shadow-sm'
                      : 'bg-slate-50/50 border-slate-200'
                  }`}
                >
                  <div className="mb-2">
                    <div className="text-sm font-bold text-slate-900">
                      {item.number}. {item.shortTitleHebrew}
                    </div>
                    <p className="text-xs text-slate-600">{item.fullDescriptionHebrew}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        עד כמה התסמין מורגש?
                      </label>
                      <select
                        value={entry.severity}
                        onChange={(e) =>
                          updateSymptom(item.id, 'severity', Number(e.target.value) as Score0To4)
                        }
                        className="w-full p-2 border border-slate-300 rounded-xl bg-white"
                      >
                        {([0, 1, 2, 3, 4] as Score0To4[]).map((sc) => (
                          <option key={sc} value={sc}>
                            {PATIENT_SEVERITY_LABELS[sc]}
                          </option>
                        ))}
                      </select>
                    </div>

                    {item.hasFrequency && (
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          באיזו תדירות מופיע?
                        </label>
                        <select
                          value={entry.frequency || 0}
                          onChange={(e) =>
                            updateSymptom(item.id, 'frequency', Number(e.target.value) as Score0To4)
                          }
                          className="w-full p-2 border border-slate-300 rounded-xl bg-white"
                        >
                          {([0, 1, 2, 3, 4] as Score0To4[]).map((sc) => (
                            <option key={sc} value={sc}>
                              {PATIENT_FREQUENCY_LABELS[sc]}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        עד כמה חשוב לך שנתייחס לכך בטיפול?
                      </label>
                      <select
                        value={entry.importance}
                        onChange={(e) =>
                          updateSymptom(item.id, 'importance', Number(e.target.value) as Score0To4)
                        }
                        className="w-full p-2 border border-slate-300 rounded-xl bg-white"
                      >
                        {([0, 1, 2, 3, 4] as Score0To4[]).map((sc) => (
                          <option key={sc} value={sc}>
                            {PATIENT_IMPORTANCE_LABELS[sc]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              תסמינים נוספים או תיאור חופשי במילים שלך (אופציונלי)
            </label>
            <textarea
              rows={2}
              value={data.symptomsFreeTextNotes}
              onChange={(e) => updateData({ symptomsFreeTextNotes: e.target.value })}
              placeholder="למשל: מתי התסמינים מפריעים במיוחד ביום או בלילה..."
              className="w-full p-2.5 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </section>

        {/* ================================================================= */}
        {/* סעיף 4: רקע רפואי ומצבים בריאותיים (היררכי בשפה ידידותית) */}
        {/* ================================================================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">4. רקע רפואי ומצבים בריאותיים</h3>
              <p className="text-xs text-slate-500">
                סמני רק קטגוריות שרלוונטיות אלייך (ייפתחו אפשרויות פירוט). אם אין – השאירי לא מסומן.
              </p>
            </div>
            <UncertainToggleChip
              fieldLabel="פרטי רקע רפואי / אבחנות עבר"
              uncertainFields={uncertainFields}
              onToggle={toggleUncertain}
            />
          </div>

          <div className="space-y-3 text-xs">
            {/* 4.1 שד וממאירויות */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medicalHistory.hasMalignancyOrBreastHistory}
                  onChange={(e) =>
                    updateMedical({ hasMalignancyOrBreastHistory: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>עבר של ממצא בשד (ביופסיה / גידול) או מחלה אונקולוגית בעבר</span>
              </label>
              {data.medicalHistory.hasMalignancyOrBreastHistory && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.breastCancerHistory}
                      onChange={(e) => updateMedical({ breastCancerHistory: e.target.checked })}
                    />
                    <span>סרטן שד בעבר או בהווה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.dcisOrAtypicalHyperplasia}
                      onChange={(e) =>
                        updateMedical({ dcisOrAtypicalHyperplasia: e.target.checked })
                      }
                    />
                    <span>גידול טרום-סרטני בשד (DCIS) או שגשוג תאים לא טיפוסי בביופסיה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.benignBreastBiopsyNoAtypia}
                      onChange={(e) =>
                        updateMedical({ benignBreastBiopsyNoAtypia: e.target.checked })
                      }
                    />
                    <span>ביופסיית שד שפירה בעבר</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <select
                      value={data.medicalHistory.endometrialCancerHistory}
                      onChange={(e) =>
                        updateMedical({
                          endometrialCancerHistory: e.target
                            .value as MedicalHistoryHierarchical['endometrialCancerHistory']
                        })
                      }
                      className="p-2 border rounded-lg bg-white"
                    >
                      <option value="NONE">ללא סרטן רירית הרחם</option>
                      <option value="EARLY_STAGE_TREATED">סרטן רירית הרחם שטופל בשלב מוקדם</option>
                      <option value="ADVANCED_OR_SARCOMA">סרטן רחם אחר / מתקדם (נברר בביקור)</option>
                    </select>
                    <select
                      value={data.medicalHistory.ovarianCancerHistory}
                      onChange={(e) =>
                        updateMedical({
                          ovarianCancerHistory: e.target
                            .value as MedicalHistoryHierarchical['ovarianCancerHistory']
                        })
                      }
                      className="p-2 border rounded-lg bg-white"
                    >
                      <option value="NONE">ללא סרטן שחלה</option>
                      <option value="HORMONE_SENSITIVE_SEROUS_ENDOMETRIOID">עבר של סרטן שחלה (נברר סוג בביקור)</option>
                      <option value="GERM_CELL_OR_MUCINOUS">גידול שחלתי מסוג מוצינוטי / תאי נבט</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={data.medicalHistory.malignancyNotes}
                    onChange={(e) => updateMedical({ malignancyNotes: e.target.value })}
                    placeholder="פירוט נוסף (שנה, סוג הטיפול, או 'נברר בביקור')..."
                    className="w-full p-2 border rounded-lg"
                  />
                </div>
              )}
            </div>

            {/* 4.2 גינקולוגיה והריונות */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medicalHistory.hasGynecologicalOrObstetricHistory}
                  onChange={(e) =>
                    updateMedical({ hasGynecologicalOrObstetricHistory: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>דימום נרתיקי לא מוסבר, אנדומטריוזיס, שרירנים או סיבוכי הריון בעבר (כמו רעלת / סוכרת הריון)</span>
              </label>
              {data.medicalHistory.hasGynecologicalOrObstetricHistory && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.uninvestigatedAbnormalBleeding}
                      onChange={(e) =>
                        updateMedical({ uninvestigatedAbnormalBleeding: e.target.checked })
                      }
                    />
                    <span>דימום נרתיקי חריג בתקופה האחרונה שטרם נבדק אצל רופא/ת נשים</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.hadEndometriosis}
                      onChange={(e) => updateMedical({ hadEndometriosis: e.target.checked })}
                    />
                    <span>אנדומטריוזיס</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.hasFibroidsOrAdenomyosis}
                      onChange={(e) =>
                        updateMedical({ hasFibroidsOrAdenomyosis: e.target.checked })
                      }
                    />
                    <span>שרירנים ברחם (מיומות) או אדנומיוזיס</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.hasPcosOrChronicAnovulation}
                      onChange={(e) =>
                        updateMedical({ hasPcosOrChronicAnovulation: e.target.checked })
                      }
                    />
                    <span>שחלות פוליציסטיות (PCOS)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.hasPmsPmddOrPostpartumDepression}
                      onChange={(e) =>
                        updateMedical({ hasPmsPmddOrPostpartumDepression: e.target.checked })
                      }
                    />
                    <span>תסמונת קדם-וסתית משמעותית (PMS/PMDD) או דכדוך/דיכאון לאחר לידה בעבר</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={data.medicalHistory.hadPreeclampsia}
                        onChange={(e) => updateMedical({ hadPreeclampsia: e.target.checked })}
                      />
                      <span>רעלת הריון בעבר</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={data.medicalHistory.hadGestationalHtn}
                        onChange={(e) => updateMedical({ hadGestationalHtn: e.target.checked })}
                      />
                      <span>יתר לחץ דם בהריון</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={data.medicalHistory.hadGestationalDiabetes}
                        onChange={(e) =>
                          updateMedical({ hadGestationalDiabetes: e.target.checked })
                        }
                      />
                      <span>סוכרת הריון בעבר</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={data.medicalHistory.hadPretermDelivery}
                        onChange={(e) => updateMedical({ hadPretermDelivery: e.target.checked })}
                      />
                      <span>לידה מוקדמת (לפני שבוע 37)</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* 4.3 קרישת דם */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medicalHistory.hasCoagulationOrVteHistory}
                  onChange={(e) =>
                    updateMedical({ hasCoagulationOrVteHistory: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>קריש דם בווריד/בריאה בעבר או אבחנה של קרישיות יתר</span>
              </label>
              {data.medicalHistory.hasCoagulationOrVteHistory && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.pastUnprovokedVte}
                      onChange={(e) => updateMedical({ pastUnprovokedVte: e.target.checked })}
                    />
                    <span>קריש דם בעבר (פקקת ורידים / תסחיף ריאתי) ללא סיבה חיצונית ברורה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.pastProvokedVte}
                      onChange={(e) => updateMedical({ pastProvokedVte: e.target.checked })}
                    />
                    <span>קריש דם בעבר בעקבות ניתוח / גבס / טיסה / הריון</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.knownThrombophilia}
                      onChange={(e) => updateMedical({ knownThrombophilia: e.target.checked })}
                    />
                    <span>קרישיות יתר ידועה בבדיקת דם (כגון פקטור 5 ליידן, APLA וכד׳)</span>
                  </label>
                  <input
                    type="text"
                    value={data.medicalHistory.thrombophiliaDetails}
                    onChange={(e) => updateMedical({ thrombophiliaDetails: e.target.value })}
                    placeholder="פרטי האבחנה (אם ידועים לך)..."
                    className="w-full p-2 border rounded-lg"
                  />
                </div>
              )}
            </div>

            {/* 4.4 לב, לחץ דם, סוכר ושומנים */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medicalHistory.hasCardiovascularOrMetabolicHistory}
                  onChange={(e) =>
                    updateMedical({ hasCardiovascularOrMetabolicHistory: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>יתר לחץ דם, סוכרת / טרום-סוכרת, כולסטרול/טריגליצרידים גבוהים או מחלת לב</span>
              </label>
              {data.medicalHistory.hasCardiovascularOrMetabolicHistory && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={data.medicalHistory.hypertensionStatus}
                      onChange={(e) =>
                        updateMedical({
                          hypertensionStatus: e.target
                            .value as MedicalHistoryHierarchical['hypertensionStatus']
                        })
                      }
                      className="p-2 border rounded-lg bg-white"
                    >
                      <option value="NONE">ללא יתר לחץ דם</option>
                      <option value="CONTROLLED">יתר לחץ דם מאוזן</option>
                      <option value="UNCONTROLLED">יתר לחץ דם שאינו מאוזן במלואו</option>
                    </select>
                    <select
                      value={data.medicalHistory.diabetesStatus}
                      onChange={(e) =>
                        updateMedical({
                          diabetesStatus: e.target
                            .value as MedicalHistoryHierarchical['diabetesStatus']
                        })
                      }
                      className="p-2 border rounded-lg bg-white"
                    >
                      <option value="NONE">ללא סוכרת</option>
                      <option value="PREDIABETES">טרום-סוכרת</option>
                      <option value="DIABETES">סוכרת</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.dyslipidemia}
                      onChange={(e) => updateMedical({ dyslipidemia: e.target.checked })}
                    />
                    <span>כולסטרול גבוה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.hypertriglyceridemiaOver200}
                      onChange={(e) =>
                        updateMedical({ hypertriglyceridemiaOver200: e.target.checked })
                      }
                    />
                    <span>טריגליצרידים גבוהים בדם (מעל 200)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.stabilizedRemotePostMi}
                      onChange={(e) => updateMedical({ stabilizedRemotePostMi: e.target.checked })}
                    />
                    <span>אירוע לבבי או מוחי בעבר (נפרט בביקור)</span>
                  </label>
                </div>
              )}
            </div>

            {/* 4.5 כבד, מרה, כליות ועיכול */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medicalHistory.hasHepaticRenalGiHistory}
                  onChange={(e) => updateMedical({ hasHepaticRenalGiHistory: e.target.checked })}
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>כבד שומני / מחלת כבד, אבנים בכיס מרה, בעיה כלייתית או ניתוח קיצור קיבה</span>
              </label>
              {data.medicalHistory.hasHepaticRenalGiHistory && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.fattyLiverOrGallstones}
                      onChange={(e) => updateMedical({ fattyLiverOrGallstones: e.target.checked })}
                    />
                    <span>כבד שומני או אבנים בכיס המרה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.activeLiverDiseaseOrPorphyria}
                      onChange={(e) =>
                        updateMedical({ activeLiverDiseaseOrPorphyria: e.target.checked })
                      }
                    />
                    <span>מחלת כבד פעילה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.chronicKidneyDiseaseOrSolitaryKidney}
                      onChange={(e) =>
                        updateMedical({
                          chronicKidneyDiseaseOrSolitaryKidney: e.target.checked
                        })
                      }
                    />
                    <span>ירידה בתפקוד הכליות או כליה בודדת (למשל תרומת כליה)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.malabsorptionOrBariatricSurgery}
                      onChange={(e) =>
                        updateMedical({ malabsorptionOrBariatricSurgery: e.target.checked })
                      }
                    />
                    <span>ניתוח בריאטרי (קיצור קיבה) או בעיית ספיגה במעי</span>
                  </label>
                </div>
              )}
            </div>

            {/* 4.6 מיגרנה ונוירולוגיה */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medicalHistory.hasNeurologicalHistory}
                  onChange={(e) => updateMedical({ hasNeurologicalHistory: e.target.checked })}
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>מיגרנות או מצב נוירולוגי (כגון אפילפסיה / מנינגיומה)</span>
              </label>
              {data.medicalHistory.hasNeurologicalHistory && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.migraineWithAura}
                      onChange={(e) => updateMedical({ migraineWithAura: e.target.checked })}
                    />
                    <span>מיגרנה עם "אאורה" (הבזקי אור, טשטוש ראייה או נימול לפני כאב הראש)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.migraineWithoutAura}
                      onChange={(e) => updateMedical({ migraineWithoutAura: e.target.checked })}
                    />
                    <span>מיגרנה רגילה (ללא אאורה)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.epilepsy}
                      onChange={(e) => updateMedical({ epilepsy: e.target.checked })}
                    />
                    <span>אפילפסיה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.meningiomaHistory}
                      onChange={(e) => updateMedical({ meningiomaHistory: e.target.checked })}
                    />
                    <span>מנינגיומה בעבר</span>
                  </label>
                </div>
              )}
            </div>

            {/* 4.7 בלוטת התריס, צפיפות עצם ואוטואימוני */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medicalHistory.hasEndocrineBoneAutoimmuneHistory}
                  onChange={(e) =>
                    updateMedical({ hasEndocrineBoneAutoimmuneHistory: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>בלוטת התריס, ירידה בצפיפות העצם (אוסטאופניה / אוסטאופורוזיס) או מחלה אוטואימונית</span>
              </label>
              {data.medicalHistory.hasEndocrineBoneAutoimmuneHistory && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <select
                    value={data.medicalHistory.thyroidDisorder}
                    onChange={(e) =>
                      updateMedical({
                        thyroidDisorder: e.target
                          .value as MedicalHistoryHierarchical['thyroidDisorder']
                      })
                    }
                    className="p-2 border rounded-lg bg-white"
                  >
                    <option value="NONE">ללא בעיה בבלוטת התריס</option>
                    <option value="HYPOTHYROID">תת-פעילות של בלוטת התריס</option>
                    <option value="HYPERTHYROID">יתר-פעילות של בלוטת התריס</option>
                  </select>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.osteopenia}
                      onChange={(e) => updateMedical({ osteopenia: e.target.checked })}
                    />
                    <span>אוסטאופניה (ירידה מתונה בצפיפות העצם)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.osteoporosisOrFragilityFracture}
                      onChange={(e) =>
                        updateMedical({ osteoporosisOrFragilityFracture: e.target.checked })
                      }
                    />
                    <span>אוסטאופורוזיס או שבר בעקבות נפילה קלה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.autoimmuneDiseaseRaIbdSle}
                      onChange={(e) =>
                        updateMedical({ autoimmuneDiseaseRaIbdSle: e.target.checked })
                      }
                    />
                    <span>מחלה אוטואימונית (כגון דלקת מפרקים, קרוהן/קוליטיס, לופוס וכד׳)</span>
                  </label>
                </div>
              )}
            </div>

            {/* 4.8 אלרגיות ורגישויות */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medicalHistory.hasAllergiesOrSensitivities}
                  onChange={(e) => updateMedical({ hasAllergiesOrSensitivities: e.target.checked })}
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>אלרגיות (לבוטנים / סויה / תרופות) או גירוי עורי ממדבקות</span>
              </label>
              {data.medicalHistory.hasAllergiesOrSensitivities && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.peanutOrSoyAllergy}
                      onChange={(e) => updateMedical({ peanutOrSoyAllergy: e.target.checked })}
                    />
                    <span>אלרגיה לבוטנים או לסויה</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medicalHistory.patchAdhesiveSensitivity}
                      onChange={(e) =>
                        updateMedical({ patchAdhesiveSensitivity: e.target.checked })
                      }
                    />
                    <span>רגישות בעור לדבק של פלסטרים / מדבקות</span>
                  </label>
                  <input
                    type="text"
                    value={data.medicalHistory.otherDrugAllergies}
                    onChange={(e) => updateMedical({ otherDrugAllergies: e.target.value })}
                    placeholder="פרטי אלרגיות אחרות לתרופות..."
                    className="w-full p-2 border rounded-lg"
                  />
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              מצבים רפואיים או ניתוחים נוספים שחשוב שהרופאה תכיר (אופציונלי)
            </label>
            <textarea
              rows={2}
              value={data.medicalHistory.otherBackgroundConditionsFreeText}
              onChange={(e) =>
                updateMedical({ otherBackgroundConditionsFreeText: e.target.value })
              }
              placeholder="כתבי בחופשיות כל אבחנה או ניתוח נוספים..."
              className="w-full p-2.5 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </section>

        {/* ================================================================= */}
        {/* סעיף 5: תרופות קבועות, זריקות ותוספי תזונה */}
        {/* ================================================================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                5. תרופות קבועות, זריקות ותוספי תזונה
              </h3>
              <p className="text-xs text-slate-500">
                סמני אם את נוטלת תרופות מאחת הקבוצות הבאות, או פרטיי בתיבה החופשית למטה
              </p>
            </div>
            <UncertainToggleChip
              fieldLabel="שמות או מינוני תרופות קבועות"
              uncertainFields={uncertainFields}
              onToggle={toggleUncertain}
            />
          </div>

          <div className="space-y-3 text-xs">
            {/* 5.1 GLP-1 וסוכרת */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medications.hasGlp1OrMetabolicMeds}
                  onChange={(e) => updateMedications({ hasGlp1OrMetabolicMeds: e.target.checked })}
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>זריקות לירידה במשקל / איזון סוכר (אוזמפיק, וויגובי, מונג׳רו, סקסנדה) או כדורים לסוכרת</span>
              </label>
              {data.medications.hasGlp1OrMetabolicMeds && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medications.takingGlp1}
                      onChange={(e) => updateMedications({ takingGlp1: e.target.checked })}
                    />
                    <span>נוטלת זריקת אוזמפיק / וויגובי / מונג׳רו / ריבלסוס</span>
                  </label>
                  {data.medications.takingGlp1 && (
                    <>
                      <input
                        type="text"
                        value={data.medications.glp1DrugDetails}
                        onChange={(e) => updateMedications({ glp1DrugDetails: e.target.value })}
                        placeholder="שם התכשיר והמינון (אם ידוע)..."
                        className="w-full p-2 border rounded-lg"
                      />
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={data.medications.glp1RecentInitOrDoseEscalation}
                          onChange={(e) =>
                            updateMedications({ glp1RecentInitOrDoseEscalation: e.target.checked })
                          }
                        />
                        <span>התחלתי לאחרונה או עליתי במינון ב-3 החודשים האחרונים</span>
                      </label>
                    </>
                  )}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medications.takingMetforminOrInsulinOrSglt2}
                      onChange={(e) =>
                        updateMedications({ takingMetforminOrInsulinOrSglt2: e.target.checked })
                      }
                    />
                    <span>מטפורמין / ג׳רדיאנס / אינסולין או תרופה אחרת לסוכרת</span>
                  </label>
                </div>
              )}
            </div>

            {/* 5.2 נוירולוגיות */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medications.hasNeuroAntiepilepticMeds}
                  onChange={(e) =>
                    updateMedications({ hasNeuroAntiepilepticMeds: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>תרופות נוירולוגיות, מניעת מיגרנה או ייצוב מצב רוח (כגון למיקטל / למוטריג׳ין / טופמקס)</span>
              </label>
              {data.medications.hasNeuroAntiepilepticMeds && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medications.takingLamotrigine}
                      onChange={(e) => updateMedications({ takingLamotrigine: e.target.checked })}
                    />
                    <span>למוטריג׳ין / למיקטל (Lamotrigine / Lamictal)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medications.takingEnzymeInducers}
                      onChange={(e) =>
                        updateMedications({ takingEnzymeInducers: e.target.checked })
                      }
                    />
                    <span>קארבאמזפין (טגרטול) / טופירמאט (טופמקס) / פניטואין</span>
                  </label>
                </div>
              )}
            </div>

            {/* 5.3 טיפול הורמונלי-אונקולוגי */}
            <div className="border border-slate-200 rounded-xl p-3.5">
              <label className="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.medications.hasOncologicEndocrineMeds}
                  onChange={(e) =>
                    updateMedications({ hasOncologicEndocrineMeds: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-teal-600"
                />
                <span>טיפול מונע לאחר סרטן שד (טמוקסיפן, לטרוזול, אנסטרוזול, אקסמסטן)</span>
              </label>
              {data.medications.hasOncologicEndocrineMeds && (
                <div className="mt-3 pr-6 space-y-2 border-r-2 border-teal-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medications.takingTamoxifen}
                      onChange={(e) => updateMedications({ takingTamoxifen: e.target.checked })}
                    />
                    <span>טמוקסיפן (Tamoxifen)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.medications.takingAromataseInhibitors}
                      onChange={(e) =>
                        updateMedications({ takingAromataseInhibitors: e.target.checked })
                      }
                    />
                    <span>לטרוזול / אנסטרוזול / אקסמסטן</span>
                  </label>
                </div>
              )}
            </div>

            {/* 5.4 תריס, ל"ד, כולסטרול, מדללי דם, שינה ומצב רוח */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="font-bold text-slate-800">בלוטת התריס ולב/כלי דם:</div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingLevothyroxine}
                    onChange={(e) =>
                      updateMedications({
                        hasThyroidOrSteroidMeds:
                          e.target.checked || data.medications.takingSystemicCorticosteroids,
                        takingLevothyroxine: e.target.checked
                      })
                    }
                  />
                  <span>אלטרוקסין / יותירוקס / סינתרואיד לבלוטת התריס</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingAntihypertensives}
                    onChange={(e) =>
                      updateMedications({
                        hasCardioRenalAnticoagMeds: true,
                        takingAntihypertensives: e.target.checked
                      })
                    }
                  />
                  <span>תרופות לאיזון לחץ דם</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingStatins}
                    onChange={(e) =>
                      updateMedications({
                        hasCardioRenalAnticoagMeds: true,
                        takingStatins: e.target.checked
                      })
                    }
                  />
                  <span>תרופות להורדת כולסטרול (סטטינים וכד׳)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingTherapeuticAnticoagulants}
                    onChange={(e) =>
                      updateMedications({
                        hasCardioRenalAnticoagMeds: true,
                        takingTherapeuticAnticoagulants: e.target.checked
                      })
                    }
                  />
                  <span>מדללי דם / נוגדי קרישה (אליקוויס, קסרלטו, קומדין)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingAntiplatelets}
                    onChange={(e) =>
                      updateMedications({
                        hasCardioRenalAnticoagMeds: true,
                        takingAntiplatelets: e.target.checked
                      })
                    }
                  />
                  <span>אספירין / פלוויקס</span>
                </label>
              </div>

              <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="font-bold text-slate-800">מצב רוח, חרדה, שינה וכאב:</div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingSsriOrSnri}
                    onChange={(e) =>
                      updateMedications({
                        hasPsychSleepPainMeds: true,
                        takingSsriOrSnri: e.target.checked
                      })
                    }
                  />
                  <span>תרופות למצב רוח / חרדה (ציפרלקס, ונלפקסין/אפקסור, לוסטרל, פאקסט, פרוזק...)</span>
                </label>
                {data.medications.takingSsriOrSnri && (
                  <label className="flex items-center gap-2 cursor-pointer pr-4 text-slate-700">
                    <input
                      type="checkbox"
                      checked={data.medications.takingCyp2d6InhibitorParoxetineFluoxetine}
                      onChange={(e) =>
                        updateMedications({
                          takingCyp2d6InhibitorParoxetineFluoxetine: e.target.checked
                        })
                      }
                    />
                    <span>התרופה היא ספציפית פאקסט (סרוקסט) או פרוזק (פלואוקסטין)</span>
                  </label>
                )}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingGabapentinOrPregabalin}
                    onChange={(e) =>
                      updateMedications({
                        hasPsychSleepPainMeds: true,
                        takingGabapentinOrPregabalin: e.target.checked
                      })
                    }
                  />
                  <span>גבפנטין או ליריקה (פרגבלין)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.medications.takingSleepMedsOrBenzos}
                    onChange={(e) =>
                      updateMedications({
                        hasPsychSleepPainMeds: true,
                        takingSleepMedsOrBenzos: e.target.checked
                      })
                    }
                  />
                  <span>עזרי שינה / כדורי הרגעה או מלטונין</span>
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              רשימה חופשית של תרופות, ויטמינים, תוספי תזונה או צמחי מרפא שאת נוטלת (אופציונלי)
            </label>
            <textarea
              rows={2}
              value={data.medications.otherMedicationsAndSupplementsFreeText}
              onChange={(e) =>
                updateMedications({ otherMedicationsAndSupplementsFreeText: e.target.value })
              }
              placeholder="לדוגמה: ויטמין D, מגנזיום, קוהוש שחור, או שמות תרופות נוספות..."
              className="w-full p-2.5 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </section>

        {/* ================================================================= */}
        {/* סעיף 6: היסטוריה רפואית במשפחה ובדיקות גנטיות */}
        {/* ================================================================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                6. היסטוריה רפואית במשפחה הקרובה ובדיקות גנטיות
              </h3>
              <p className="text-xs text-slate-500">מידע על הורים, אחיות/אחים או קרובים קרובים</p>
            </div>
            <UncertainToggleChip
              fieldLabel="היסטוריה משפחתית / בדיקת BRCA"
              uncertainFields={uncertainFields}
              onToggle={toggleUncertain}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.familyHistory.familyBreastOrOvarianCancer}
                onChange={(e) =>
                  updateData({
                    familyHistory: {
                      ...data.familyHistory,
                      familyBreastOrOvarianCancer: e.target.checked
                    }
                  })
                }
                className="w-4 h-4 rounded text-teal-600"
              />
              <span>סרטן שד או סרטן שחלה במשפחה</span>
            </label>

            {data.familyHistory.familyBreastOrOvarianCancer && (
              <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2 rounded-lg border">
                <input
                  type="checkbox"
                  checked={data.familyHistory.familyCancerFirstDegreeUnder50OrMultiple}
                  onChange={(e) =>
                    updateData({
                      familyHistory: {
                        ...data.familyHistory,
                        familyCancerFirstDegreeUnder50OrMultiple: e.target.checked
                      }
                    })
                  }
                />
                <span>אובחן בקרובה מדרגה ראשונה (אם/אחות) מתחת לגיל 50 או במספר בנות משפחה</span>
              </label>
            )}

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.familyHistory.familyEndometrialOrColorectalCancer}
                onChange={(e) =>
                  updateData({
                    familyHistory: {
                      ...data.familyHistory,
                      familyEndometrialOrColorectalCancer: e.target.checked
                    }
                  })
                }
                className="w-4 h-4 rounded text-teal-600"
              />
              <span>סרטן רחם או סרטן מעי גס במשפחה הקרובה</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.familyHistory.familyPrematureCvd}
                onChange={(e) =>
                  updateData({
                    familyHistory: {
                      ...data.familyHistory,
                      familyPrematureCvd: e.target.checked
                    }
                  })
                }
                className="w-4 h-4 rounded text-teal-600"
              />
              <span>מחלת לב / אירוע מוחי בגיל צעיר במשפחה (גבר מתחת ל-55, אישה מתחת ל-65)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.familyHistory.familyVteOrThrombophilia}
                onChange={(e) =>
                  updateData({
                    familyHistory: {
                      ...data.familyHistory,
                      familyVteOrThrombophilia: e.target.checked
                    }
                  })
                }
                className="w-4 h-4 rounded text-teal-600"
              />
              <span>קריש דם בווריד/בריאה או קרישיות יתר במשפחה הקרובה</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={data.familyHistory.familyOsteoporosisOrHipFracture}
                onChange={(e) =>
                  updateData({
                    familyHistory: {
                      ...data.familyHistory,
                      familyOsteoporosisOrHipFracture: e.target.checked
                    }
                  })
                }
                className="w-4 h-4 rounded text-teal-600"
              />
              <span>אוסטאופורוזיס או שבר בצוואר הירך אצל אחד ההורים</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                האם ביצעת בעבר בדיקת נשאות גנטית ל-BRCA?
              </label>
              <select
                value={data.familyHistory.brcaStatus}
                onChange={(e) =>
                  updateData({
                    familyHistory: {
                      ...data.familyHistory,
                      brcaStatus: e.target.value as Stage1Data['familyHistory']['brcaStatus']
                    }
                  })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="NOT_TESTED">לא ביצעתי בדיקה</option>
                <option value="NEGATIVE">ביצעתי – תוצאה תקינה (שלילית לנשאות)</option>
                <option value="BRCA1">נשאית BRCA1</option>
                <option value="BRCA2">נשאית BRCA2</option>
                <option value="UNKNOWN">לא זוכרת / נברר בביקור</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                באיזה גיל בערך פסקה הווסת של אמך? (אם ידוע)
              </label>
              <input
                type="number"
                min={25}
                max={65}
                value={data.familyHistory.familyMenopauseAge || ''}
                onChange={(e) =>
                  updateData({
                    familyHistory: {
                      ...data.familyHistory,
                      familyMenopauseAge: Number(e.target.value) || undefined
                    }
                  })
                }
                placeholder="לא חובה"
                className="w-full p-2.5 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              פירוט חופשי לגבי היסטוריה משפחתית (אופציונלי)
            </label>
            <textarea
              rows={2}
              value={data.familyHistory.notes}
              onChange={(e) =>
                updateData({
                  familyHistory: { ...data.familyHistory, notes: e.target.value }
                })
              }
              placeholder="לדוגמה: קרבה משפחתית וגיל האבחנה אם ידוע..."
              className="w-full p-2.5 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </section>

        {/* ================================================================= */}
        {/* סעיף 7: בדיקות מעקב ובדיקות דם אחרונות (אם ידועות) */}
        {/* ================================================================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                7. בדיקות מעקב תקופתיות ובדיקות דם (רק אם זכור לך)
              </h3>
              <p className="text-xs text-slate-500">
                אין צורך לחפש תוצאות – הרופאה תוכל לעיין בתיק הרפואי במהלך הביקור
              </p>
            </div>
            <UncertainToggleChip
              fieldLabel="תאריכי ממוגרפיה / פאפ / בדיקות דם"
              uncertainFields={uncertainFields}
              onToggle={toggleUncertain}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <label className="block font-bold text-slate-700">ממוגרפיה (בדיקת שד)</label>
              <select
                value={data.mammographyStatus}
                onChange={(e) =>
                  updateData({ mammographyStatus: e.target.value as ScreeningStatus })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="NOT_PERFORMED">לא בוצעה / לא זוכרת (נבדוק בביקור)</option>
                <option value="UP_TO_DATE_NORMAL">בוצעה בשנה-שנתיים האחרונות ותקינה</option>
                <option value="OVERDUE">בוצעה לפני יותר משנתיים</option>
                <option value="ABNORMAL_SUSPECTED">הומלץ על המשך בירור / מעקב קצר</option>
              </select>
              <input
                type="date"
                value={data.lastMammographyDate}
                onChange={(e) => updateData({ lastMammographyDate: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <label className="block font-bold text-slate-700">בדיקת משטח צוואר הרחם (פאפ / HPV)</label>
              <select
                value={data.papHpvStatus}
                onChange={(e) => updateData({ papHpvStatus: e.target.value as ScreeningStatus })}
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="NOT_PERFORMED">לא בוצעה / לא זוכרת (נבדוק בביקור)</option>
                <option value="UP_TO_DATE_NORMAL">בוצעה ב-3–5 השנים האחרונות ותקינה</option>
                <option value="OVERDUE">עברו מעל 5 שנים מהבדיקה האחרונה</option>
                <option value="ABNORMAL_SUSPECTED">תשובה שהצריכה מעקב</option>
              </select>
              <input
                type="date"
                value={data.lastPapDate}
                onChange={(e) => updateData({ lastPapDate: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">בדיקת צפיפות עצם (DXA)</label>
              <select
                value={data.dxaStatus}
                onChange={(e) =>
                  updateData({ dxaStatus: e.target.value as Stage1Data['dxaStatus'] })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="NOT_PERFORMED">לא בוצעה / לא ידוע</option>
                <option value="NORMAL">בוצעה – תקינה</option>
                <option value="OSTEOPENIA">בוצעה – אוסטאופניה</option>
                <option value="OSTEOPOROSIS">בוצעה – אוסטאופורוזיס</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">בדיקת דם סמוי בצואה / קולונוסקופיה (מגיל 50)</label>
              <select
                value={data.fitColorectalStatus}
                onChange={(e) =>
                  updateData({ fitColorectalStatus: e.target.value as ScreeningStatus })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="NOT_PERFORMED">לא בוצעה / לא רלוונטי כעת / נבדוק בביקור</option>
                <option value="UP_TO_DATE_NORMAL">מעודכנת ותקינה</option>
                <option value="OVERDUE">טרם בוצעה השנה</option>
              </select>
            </div>
          </div>

          {/* פתיחה אופציונלית של ערכי בדיקות דם אם יש למטופלת מול העיניים */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowOptionalBloodValues(!showOptionalBloodValues)}
              className="flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
            >
              {showOptionalBloodValues ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
              <span>
                יש לך תוצאות בדיקות דם אחרונות מול העיניים ותרצי להזין אותן? (רשות בלבד)
              </span>
            </button>

            {showOptionalBloodValues && (
              <div className="mt-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">כולסטרול כללי</label>
                  <input
                    type="number"
                    value={data.preventInputs.totalCholesterolMgDl || ''}
                    onChange={(e) =>
                      updateData({
                        preventInputs: {
                          ...data.preventInputs,
                          totalCholesterolMgDl: Number(e.target.value) || undefined
                        }
                      })
                    }
                    placeholder="mg/dL"
                    className="w-full p-2 border rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">כולסטרול HDL</label>
                  <input
                    type="number"
                    value={data.preventInputs.hdlCholesterolMgDl || ''}
                    onChange={(e) =>
                      updateData({
                        preventInputs: {
                          ...data.preventInputs,
                          hdlCholesterolMgDl: Number(e.target.value) || undefined
                        }
                      })
                    }
                    placeholder="mg/dL"
                    className="w-full p-2 border rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">המוגלובין (Hb)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={data.hemoglobinValue || ''}
                    onChange={(e) =>
                      updateData({ hemoglobinValue: Number(e.target.value) || undefined })
                    }
                    placeholder="g/dL"
                    className="w-full p-2 border rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">TSH (תריס)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={data.medications.recentTshLevel ?? ''}
                    onChange={(e) =>
                      updateMedications({
                        recentTshLevel: e.target.value ? Number(e.target.value) : undefined
                      })
                    }
                    placeholder="mIU/L"
                    className="w-full p-2 border rounded-lg bg-white"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ================================================================= */}
        {/* סעיף 8: העדפות אישיות, טיפולי עבר ושאלות לרופאה */}
        {/* ================================================================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              8. העדפות אישיות, ניסיון קודם ושאלות לקראת הפגישה
            </h3>
            <p className="text-xs text-slate-500">
              מה שחשוב לך שיילקח בחשבון כשנחשוב יחד בביקור
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                מה התחושה הכללית שלך לגבי אפשרויות טיפול כרגע?
              </label>
              <select
                value={data.preferences.hormoneAttitude}
                onChange={(e) =>
                  updateData({
                    preferences: {
                      ...data.preferences,
                      hormoneAttitude: e.target
                        .value as Stage1Data['preferences']['hormoneAttitude']
                    }
                  })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="UNDECIDED">מתלבטת – רוצה לשמוע ולהבין את האפשרויות בביקור</option>
                <option value="OPEN_TO_MHT">פתוחה לשקול טיפול הורמונלי מתאים</option>
                <option value="PREFERS_BODY_IDENTICAL">מעדיפה הורמונים זהים ביולוגית (Body-Identical)</option>
                <option value="PREFERS_NON_HORMONAL">מעדיפה להימנע מהורמונים ולשמוע על חלופות לא-הורמונליות</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                האם יש לך העדפה לצורת נטילה (במידה שייבחר טיפול)?
              </label>
              <select
                value={data.preferences.preferredRoute}
                onChange={(e) =>
                  updateData({
                    preferences: {
                      ...data.preferences,
                      preferredRoute: e.target.value as Stage1Data['preferences']['preferredRoute']
                    }
                  })
                }
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
              >
                <option value="NO_PREFERENCE">אין העדפה מוקדמת – נתאים בביקור</option>
                <option value="TRANSDERMAL_GEL">מעדיפה ג׳ל למריחה יומית על העור</option>
                <option value="TRANSDERMAL_PATCH">מעדיפה מדבקה עורית (פעמיים בשבוע)</option>
                <option value="ORAL_TABLET">מעדיפה כדור פומי</option>
                <option value="MIRENA_BASED">מעדיפה שילוב עם התקן מירנה</option>
                <option value="LOCAL_VAGINAL_ONLY">מעוניינת בטיפול מקומי נרתיקי בלבד</option>
              </select>
            </div>
          </div>

          {/* טיפולי עבר לגיל המעבר */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 text-xs">
            <div className="font-bold text-slate-800">
              האם ניסית בעבר טיפול לתסמיני גיל המעבר שהופסק או לא עזר מספיק? (אופציונלי)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={newPriorKey}
                onChange={(e) =>
                  setNewPriorKey(e.target.value as PriorFailedTreatment['treatmentKey'])
                }
                className="p-2 border rounded-lg bg-white"
              >
                {Object.entries(PRIOR_TREATMENT_PATIENT_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
              <select
                value={newPriorStopCategory}
                onChange={(e) =>
                  setNewPriorStopCategory(
                    e.target.value as NonNullable<PriorFailedTreatment['stopReasonCategory']>
                  )
                }
                className="p-2 border rounded-lg bg-white"
              >
                <option value="INTOLERANCE_OR_ALLERGY">הופסק עקב תופעות לוואי / אי-נוחות</option>
                <option value="SUBOPTIMAL_EFFICACY">לא הקל מספיק על התסמינים</option>
              </select>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newPriorReason}
                  onChange={(e) => setNewPriorReason(e.target.value)}
                  placeholder="פרטי בקצרה מה קרה..."
                  className="flex-1 p-2 border rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={addPriorTreatment}
                  className="bg-teal-700 hover:bg-teal-800 text-white px-3 py-2 rounded-lg font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>הוסף</span>
                </button>
              </div>
            </div>

            {data.preferences.priorFailedTreatments.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {data.preferences.priorFailedTreatments.map((pt) => (
                  <li
                    key={pt.id}
                    className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200"
                  >
                    <span>
                      <strong>{pt.customName}:</strong> {pt.reasonStopped}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePriorTreatment(pt.id)}
                      className="text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              שאלות, חששות או נושאים שחשוב לך במיוחד להעלות בשיחה עם הרופאה
            </label>
            <textarea
              rows={3}
              value={patientAdditionalQuestions}
              onChange={(e) => setPatientAdditionalQuestions(e.target.value)}
              placeholder="כתבי כאן כל שאלה או נושא שתרצי שלא נשכח לדבר עליו בפגישה..."
              className="w-full p-3 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </section>

        {/* ================================================================= */}
        {/* סיום ושליחה במייל אל yarden_r@mac.org.il */}
        {/* ================================================================= */}
        <section className="bg-gradient-to-l from-teal-900 via-teal-800 to-emerald-900 text-white rounded-3xl shadow-xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-white/15 border border-white/25 shrink-0">
              <Mail className="w-6 h-6 text-teal-100" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold">סיום ושליחת השאלון לרופאה במייל</h3>
              <p className="text-xs sm:text-sm text-teal-100 leading-relaxed">
                בלחיצה על הכפתור תיפתח הודעת מייל מוכנה אל{' '}
                <strong className="underline dir-ltr inline-block">{PATIENT_INTAKE_TARGET_EMAIL}</strong>{' '}
                הכוללת את סיכום התשובות שמילאת. במהלך הביקור הרופאה תעבור יחד איתך על הפרטים.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={handleSendViaEmailClient}
              className="w-full py-3.5 px-5 rounded-2xl bg-white text-teal-900 hover:bg-teal-50 font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition"
            >
              <Send className="w-4 h-4" />
              <span>שליחת השאלון במייל ({PATIENT_INTAKE_TARGET_EMAIL})</span>
            </button>

            <a
              href={emailPkg.gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-5 rounded-2xl bg-teal-700/80 hover:bg-teal-600 text-white border border-white/25 font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <ExternalLink className="w-4 h-4" />
              <span>פתיחה ושליחה ישירות דרך Gmail בדפדפן</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
            <button
              type="button"
              onClick={handleCopyBody}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-xl border border-white/20 font-semibold transition"
            >
              {copiedSummary ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copiedSummary ? 'התוכן הועתק ללוח!' : 'העתקת תוכן המייל (להדבקה ידנית)'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFile}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-xl border border-white/20 font-semibold transition"
            >
              <Download className="w-4 h-4" />
              <span>שמירת קובץ התשובות במכשיר</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEmailPreview(!showEmailPreview)}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-xl border border-white/20 font-medium transition"
            >
              <ClipboardList className="w-4 h-4" />
              <span>{showEmailPreview ? 'הסתרת תצוגת תוכן המייל' : 'הצגת תוכן המייל לפני שליחה'}</span>
            </button>
          </div>

          {emailActionBanner && (
            <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-400/50 text-emerald-100 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{emailActionBanner}</span>
            </div>
          )}

          {showEmailPreview && (
            <div className="bg-white text-slate-800 rounded-2xl p-4 text-xs space-y-2">
              <div className="font-bold text-teal-900 border-b pb-1.5">
                אל: {PATIENT_INTAKE_TARGET_EMAIL} | נושא: {emailPkg.subject}
              </div>
              <pre className="whitespace-pre-wrap font-sans leading-relaxed max-h-72 overflow-y-auto text-[11px]">
                {emailPkg.fullTextBody}
              </pre>
            </div>
          )}
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        שאלון הכנה אישי למטופלת | הנתונים נשמרים בדפדפן שלך בלבד עד לבחירתך לשלוח אותם במייל לרופאה
      </footer>
    </div>
  );
};
