import React, { useRef, useState } from 'react';
import { Check, Copy, FileUp, Inbox, Link2, Sparkles, X } from 'lucide-react';
import { PatientIntakeSubmission } from '../../clinical-engine/types';
import { parsePatientIntakePayload } from '../../services/patientIntakeService';

interface ImportPatientIntakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSubmission: (submission: PatientIntakeSubmission, asNewPatient: boolean) => void;
}

export const ImportPatientIntakeModal: React.FC<ImportPatientIntakeModalProps> = ({
  isOpen,
  onClose,
  onImportSubmission
}) => {
  const [rawEmailText, setRawEmailText] = useState('');
  const [openAsNewPatient, setOpenAsNewPatient] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const getPatientQuestionnaireUrl = () => {
    const url = new URL('./patient.html', window.location.href);
    return url.href;
  };

  const handleCopyQuestionnaireUrl = async () => {
    try {
      await navigator.clipboard.writeText(getPatientQuestionnaireUrl());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      alert(getPatientQuestionnaireUrl());
    }
  };

  const handleParseAndImport = () => {
    setErrorMsg('');
    try {
      const submission = parsePatientIntakePayload(rawEmailText);
      onImportSubmission(submission, openAsNewPatient);
      setRawEmailText('');
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'שגיאה בפענוח השאלון.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const text = await file.text();
      const submission = parsePatientIntakePayload(text);
      onImportSubmission(submission, openAsNewPatient);
      e.target.value = '';
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'שגיאה בקריאת קובץ השאלון.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm no-print">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden text-right">
        <div className="bg-gradient-to-l from-teal-800 to-emerald-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Inbox className="w-5 h-5 text-teal-200" />
            <h3 className="text-base font-bold">קליטת שאלון מקדים ממטופלת ושיתוף קישור</h3>
          </div>
          <button type="button" onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs">
          {/* העתקת קישור לשליחה למטופלת */}
          <div className="p-4 rounded-2xl bg-teal-50/80 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="font-bold text-teal-950 flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-teal-700" />
                <span>קישור לשאלון המקדים למטופלת (ללא מסקנות וללא קישור למסך הרופאה):</span>
              </div>
              <p className="text-[11px] text-slate-600">
                ניתן לשלוח קישור זה למטופלת לפני הביקור; בסיום המילוי הטופס נשלח למייל{' '}
                <strong className="dir-ltr inline-block">yarden_r@mac.org.il</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyQuestionnaireUrl}
              className="shrink-0 flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white font-bold px-3.5 py-2 rounded-xl transition"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? 'הקישור הועתק!' : 'העתק קישור למטופלת'}</span>
            </button>
          </div>

          {/* הדבקת תוכן המייל שהתקבל מהמטופלת */}
          <div className="space-y-2">
            <label className="block font-bold text-slate-800 text-sm">
              ייבוא תשובות המטופלת לתוך ביקור #1:
            </label>
            <p className="text-slate-600">
              הדביקי כאן את גוף המייל שהתקבל מהמטופלת (אפשר להעתיק ולהדביק את כל הודעת המייל כמות שהיא – המערכת תזהה אוטומטית את קוד הנתונים שבתחתית המייל), או העלי קובץ JSON:
            </p>
            <textarea
              rows={6}
              value={rawEmailText}
              onChange={(e) => setRawEmailText(e.target.value)}
              placeholder="הדביקי כאן את תוכן המייל מהמטופלת (כולל החלק ---BEGIN-MENOPAUSE-INTAKE---)..."
              className="w-full p-3 border border-slate-300 rounded-2xl bg-slate-50 focus:bg-white text-xs"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
            <input
              type="checkbox"
              checked={openAsNewPatient}
              onChange={(e) => setOpenAsNewPatient(e.target.checked)}
              className="w-4 h-4 rounded text-teal-600"
            />
            <span>פתח כתיק מטופלת חדשה בביקור #1 (מומלץ)</span>
          </label>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 font-semibold">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div>
              <input
                type="file"
                ref={fileRef}
                accept=".json,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold px-3.5 py-2 rounded-xl border border-slate-300 transition"
              >
                <FileUp className="w-4 h-4" />
                <span>טעינה מקובץ שאלון (.json)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
              >
                ביטול
              </button>
              <button
                type="button"
                onClick={handleParseAndImport}
                disabled={!rawEmailText.trim()}
                className={`flex items-center gap-1.5 px-5 py-2 rounded-xl font-bold transition ${
                  rawEmailText.trim()
                    ? 'bg-teal-700 hover:bg-teal-800 text-white'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>טען תשובות לביקור #1</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
