import LZString from 'lz-string';
import { createBlankStage1Data, normalizePatientRecord } from '../clinical-engine/defaults';
import { IMS_19_SYMPTOM_ITEMS, getSymptomEntry } from '../clinical-engine/imsSymptoms';
import { PatientIntakeSubmission, Stage1Data } from '../clinical-engine/types';

export const PATIENT_INTAKE_TARGET_EMAIL = 'yarden_r@mac.org.il';
export const INTAKE_BLOCK_START = '---BEGIN-MENOPAUSE-INTAKE---';
export const INTAKE_BLOCK_END = '---END-MENOPAUSE-INTAKE---';

// חילוץ דלתא מול ברירת המחדל כדי שהקוד הדחוס במייל יהיה קצר במיוחד (<300 תווים) ולא ייחתך בשום תוכנת דוא"ל
function extractDelta(current: any, blank: any): any {
  if (Array.isArray(current)) {
    return current.length > 0 ? current : undefined;
  }
  if (current && typeof current === 'object') {
    const out: Record<string, any> = {};
    for (const key of Object.keys(current)) {
      const val = current[key];
      const baseVal = blank ? blank[key] : undefined;
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        // עבור סימפטום בודד: דלג אם הכל 0
        if (
          'severity' in val &&
          'importance' in val &&
          val.severity === 0 &&
          val.importance === 0 &&
          (!val.frequency || val.frequency === 0)
        ) {
          continue;
        }
        const nested = extractDelta(val, baseVal);
        if (nested !== undefined && Object.keys(nested).length > 0) {
          out[key] = nested;
        }
      } else if (Array.isArray(val)) {
        if (val.length > 0) {
          out[key] = val;
        }
      } else if (val !== baseVal && val !== undefined && val !== '' && val !== null) {
        out[key] = val;
      }
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }
  return current !== blank ? current : undefined;
}

export function encodePatientIntakePayload(submission: PatientIntakeSubmission): string {
  const blank = createBlankStage1Data();
  const slimPayload = {
    v: submission.version || '1.0',
    t: submission.submittedAtIso,
    s1: extractDelta(submission.stage1, blank) || {},
    u: submission.uncertainFields.length > 0 ? submission.uncertainFields : undefined,
    q: submission.patientAdditionalQuestions.trim() || undefined
  };

  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(slimPayload));
  return `${INTAKE_BLOCK_START}\n${compressed}\n${INTAKE_BLOCK_END}`;
}

export function parsePatientIntakePayload(rawText: string): PatientIntakeSubmission {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    throw new Error('לא הוזן תוכן לפענוח.');
  }

  // 1. בדיקה אם הודבק גוף מייל שלם הכולל את בלוק הייבוא הדחוס
  const startIdx = trimmed.indexOf(INTAKE_BLOCK_START);
  const endIdx = trimmed.indexOf(INTAKE_BLOCK_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const innerCompressed = trimmed
      .slice(startIdx + INTAKE_BLOCK_START.length, endIdx)
      .replace(/\s+/g, '');
    const decompressed = LZString.decompressFromEncodedURIComponent(innerCompressed);
    if (!decompressed) {
      throw new Error('קוד השאלון שבמייל נפגם או הועתק באופן חלקי.');
    }
    const parsed = JSON.parse(decompressed);
    const normalizedS1 = normalizePatientRecord({ stage1: parsed.s1 || parsed.stage1 || {} }).stage1;
    const questions = String(parsed.q || parsed.patientAdditionalQuestions || '').trim();
    if (questions && !normalizedS1.preferences.notes.includes(questions)) {
      normalizedS1.preferences.notes = [normalizedS1.preferences.notes.trim(), `שאלות לקראת הביקור: ${questions}`]
        .filter(Boolean)
        .join('\n');
    }
    return {
      version: String(parsed.v || parsed.version || '1.0'),
      submittedAtIso: String(parsed.t || parsed.submittedAtIso || new Date().toISOString()),
      stage1: normalizedS1,
      uncertainFields: Array.isArray(parsed.u || parsed.uncertainFields)
        ? parsed.u || parsed.uncertainFields
        : [],
      patientAdditionalQuestions: questions
    };
  }

  // 2. בדיקה אם הודבק קובץ JSON ישיר
  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const normalizedS1 = normalizePatientRecord({ stage1: parsed.stage1 || parsed.s1 || parsed }).stage1;
    const questions = String(parsed.patientAdditionalQuestions || parsed.q || '').trim();
    if (questions && !normalizedS1.preferences.notes.includes(questions)) {
      normalizedS1.preferences.notes = [normalizedS1.preferences.notes.trim(), `שאלות לקראת הביקור: ${questions}`]
        .filter(Boolean)
        .join('\n');
    }
    return {
      version: String(parsed.version || '1.0'),
      submittedAtIso: String(parsed.submittedAtIso || new Date().toISOString()),
      stage1: normalizedS1,
      uncertainFields: Array.isArray(parsed.uncertainFields) ? parsed.uncertainFields : [],
      patientAdditionalQuestions: questions
    };
  }

  // 3. ניסיון פענוח כמחרוזת דחוסה ישירה ללא הכותרות
  const directDecompressed = LZString.decompressFromEncodedURIComponent(trimmed.replace(/\s+/g, ''));
  if (directDecompressed) {
    const parsed = JSON.parse(directDecompressed);
    const normalizedS1 = normalizePatientRecord({ stage1: parsed.s1 || parsed.stage1 || {} }).stage1;
    return {
      version: String(parsed.v || '1.0'),
      submittedAtIso: String(parsed.t || new Date().toISOString()),
      stage1: normalizedS1,
      uncertainFields: Array.isArray(parsed.u) ? parsed.u : [],
      patientAdditionalQuestions: String(parsed.q || '')
    };
  }

  throw new Error('לא נמצא קוד שאלון תקין בטקסט שהודבק. ודאי שהעתקת את המייל במלואו (כולל החלק שבתחתית המייל).');
}

function collectActiveMedicalSummary(s1: Stage1Data): string[] {
  const items: string[] = [];
  const mh = s1.medicalHistory;
  if (mh.breastCancerHistory) items.push('עבר של סרטן שד');
  if (mh.dcisOrAtypicalHyperplasia) items.push('DCIS או ממצא בסיכון מוגבר בשד');
  if (mh.benignBreastBiopsyNoAtypia) items.push('ביופסיית שד שפירה בעבר');
  if (mh.endometrialCancerHistory !== 'NONE') items.push('עבר של סרטן רירית הרחם');
  if (mh.ovarianCancerHistory !== 'NONE') items.push('עבר של סרטן שחלה');
  if (mh.uninvestigatedAbnormalBleeding) items.push('דימום נרתיקי חריג שטרם בורר');
  if (mh.hadEndometriosis) items.push('אנדומטריוזיס');
  if (mh.hasFibroidsOrAdenomyosis) items.push('שרירנים / אדנומיוזיס');
  if (mh.hasPcosOrChronicAnovulation) items.push('שחלות פוליציסטיות (PCOS)');
  if (mh.hasPmsPmddOrPostpartumDepression) items.push('רגישות הורמונלית (PMS/PMDD / דיכאון אחרי לידה)');
  if (mh.hadPreeclampsia || mh.hadGestationalHtn) items.push('רעלת הריון / יתר ל"ד בהריון בעבר');
  if (mh.hadGestationalDiabetes) items.push('סוכרת הריון בעבר');
  if (mh.activeAcuteVte || mh.pastUnprovokedVte || mh.pastProvokedVte) items.push('עבר של קריש דם ברגל/ריאה (VTE)');
  if (mh.knownThrombophilia) items.push(`קרישיות יתר ידועה${mh.thrombophiliaDetails ? ` (${mh.thrombophiliaDetails})` : ''}`);
  if (mh.activeOrRecentArterialEvent || mh.stabilizedRemotePostMi) items.push('עבר של אירוע לבבי / מוחי');
  if (mh.hypertensionStatus !== 'NONE') items.push('יתר לחץ דם');
  if (mh.diabetesStatus === 'DIABETES') items.push('סוכרת');
  if (mh.diabetesStatus === 'PREDIABETES') items.push('טרום-סוכרת');
  if (mh.dyslipidemia || mh.hypertriglyceridemiaOver200) items.push('שומנים/כולסטרול גבוהים בדם');
  if (mh.activeLiverDiseaseOrPorphyria) items.push('מחלת כבד פעילה');
  if (mh.fattyLiverOrGallstones) items.push('כבד שומני / אבני מרה');
  if (mh.chronicKidneyDiseaseOrSolitaryKidney) items.push('מחלת כליה כרונית / כליה בודדת');
  if (mh.malabsorptionOrBariatricSurgery) items.push('ניתוח בריאטרי / תת-ספיגה');
  if (mh.migraineWithAura) items.push('מיגרנה עם אאורה');
  else if (mh.migraineWithoutAura) items.push('מיגרנה ללא אאורה');
  if (mh.epilepsy) items.push('אפילפסיה');
  if (mh.thyroidDisorder !== 'NONE') items.push(`הפרעה בבלוטת התריס (${mh.thyroidDisorder === 'HYPOTHYROID' ? 'תת-פעילות' : 'יתר-פעילות'})`);
  if (mh.osteoporosisOrFragilityFracture) items.push('אוסטאופורוזיס / שבר מאמץ נמוך');
  else if (mh.osteopenia) items.push('אוסטאופניה');
  if (mh.autoimmuneDiseaseRaIbdSle || mh.sleActiveOrAplaPositive) items.push('מחלה אוטואימונית');
  if (mh.peanutOrSoyAllergy) items.push('אלרגיה לבוטנים / סויה');
  if (mh.patchAdhesiveSensitivity) items.push('רגישות עורית לדבק מדבקות');
  if (mh.otherDrugAllergies.trim()) items.push(`אלרגיות לתרופות: ${mh.otherDrugAllergies.trim()}`);
  if (mh.otherBackgroundConditionsFreeText.trim()) items.push(`נוסף: ${mh.otherBackgroundConditionsFreeText.trim()}`);
  return items;
}

function collectActiveMedsSummary(s1: Stage1Data): string[] {
  const items: string[] = [];
  const m = s1.medications;
  if (m.takingGlp1) items.push(`זריקת GLP-1/GIP${m.glp1DrugDetails ? ` (${m.glp1DrugDetails})` : ''}`);
  if (m.takingMetforminOrInsulinOrSglt2) items.push('תרופות לסוכרת');
  if (m.takingLamotrigine) items.push('למוטריג׳ין / למיקטל');
  if (m.takingEnzymeInducers) items.push(`תרופות נוירולוגיות נוספות${m.enzymeInducerDetails ? ` (${m.enzymeInducerDetails})` : ''}`);
  if (m.takingTamoxifen) items.push('טמוקסיפן');
  if (m.takingAromataseInhibitors) items.push('מעכבי ארומטאז (לטרוזול/אנסטרוזול/אקסמסטן)');
  if (m.takingLevothyroxine) items.push('אלטרוקסין / יותירוקס / סינתרואיד');
  if (m.takingAntihypertensives) items.push('תרופות ללחץ דם');
  if (m.takingStatins) items.push('סטטינים לכולסטרול');
  if (m.takingTherapeuticAnticoagulants) items.push('מדללי דם (נוגדי קרישה)');
  if (m.takingAntiplatelets) items.push('אספירין / פלוויקס');
  if (m.takingSsriOrSnri) items.push('תרופות SSRI/SNRI למצב רוח/חרדה');
  if (m.takingGabapentinOrPregabalin) items.push('גבפנטין / ליריקה');
  if (m.takingSleepMedsOrBenzos) items.push('תרופות לשינה');
  if (m.otherMedicationsAndSupplementsFreeText.trim()) {
    items.push(`תרופות ותוספים נוספים: ${m.otherMedicationsAndSupplementsFreeText.trim()}`);
  }
  return items;
}

export interface PatientIntakeEmailPackage {
  recipientEmail: string;
  subject: string;
  fullTextBody: string;
  encodedBlock: string;
  mailtoUrl: string;
  gmailComposeUrl: string;
}

export function buildPatientIntakeEmailPackage(
  submission: PatientIntakeSubmission
): PatientIntakeEmailPackage {
  const s1 = submission.stage1;
  const encodedBlock = encodePatientIntakePayload(submission);
  const submittedDate = new Date(submission.submittedAtIso || Date.now()).toLocaleDateString('he-IL');

  const subject = `שאלון הכנה למרפאת גיל המעבר – ${s1.fullName || 'מטופלת'}${
    s1.patientId ? ` (ת.ז ${s1.patientId})` : ''
  }`;

  const activeSymptoms = IMS_19_SYMPTOM_ITEMS.map((item) => ({
    item,
    entry: getSymptomEntry(s1.symptoms, item.id)
  })).filter((x) => x.entry.severity > 0 || x.entry.importance > 0);

  const medConditions = collectActiveMedicalSummary(s1);
  const meds = collectActiveMedsSummary(s1);

  const fullLines: string[] = [
    `שלום ד"ר ירדן,`,
    `מצורפות תשובות שאלון ההכנה לקראת הביקור במרפאת גיל המעבר (${submittedDate}).`,
    ``,
    `1. פרטים אישיים ומדדים:`,
    `- שם: ${s1.fullName || 'לא צוין'} | ת.ז: ${s1.patientId || 'לא צוין'} | גיל: ${s1.age || 'לא צוין'}${
      s1.occupation ? ` | עיסוק: ${s1.occupation}` : ''
    }`,
    `- משקל/גובה: ${s1.weightKg ? `${s1.weightKg} ק"ג` : 'לא צוין'} / ${
      s1.heightCm ? `${s1.heightCm} ס"מ` : 'לא צוין'
    }${s1.bpSystolic && s1.bpDiastolic ? ` | ל"ד אחרון ידוע: ${s1.bpSystolic}/${s1.bpDiastolic}` : ''}`,
    `- אורח חיים: עישון: ${s1.isSmoker ? 'כן' : 'לא'} | פעילות גופנית סדירה: ${
      s1.exerciseRegular ? 'כן' : 'לא'
    } | אלכוהול/שבוע: ${s1.alcoholUnitsPerWeek || 0}`,
    ``,
    `2. מחזור חודשי, גינקולוגיה ואמצעי מניעה:`,
    `- הריונות/לידות: G${s1.gravida || 0} P${s1.para || 0} | כריתת רחם: ${
      s1.hadHysterectomy ? 'כן' : 'לא'
    } | כריתת שחלות: ${s1.hadBsoOrRrso ? 'כן' : 'לא'}`,
    `- וסת אחרונה: ${s1.lastPeriodDate || 'לא צוין'} (לפני כ-${s1.monthsSinceLastPeriod || 0} חודשים) | אמצעי מניעה: ${
      {
        NONE: 'ללא',
        MIRENA_52MG: 'התקן הורמונלי מירנה (Mirena)',
        LOW_DOSE_IUS_KYLEENA: 'התקן הורמונלי קיילינה / ג׳נס',
        COPPER_IUD: 'התקן נחושת',
        POP_CERAZETTE: 'גלולות פרוגסטרון בלבד (סרזט / פומיניק / דיאמילה)',
        CHC_PILL_PATCH_RING: 'גלולות משולבות / מדבקת אוורה / נובהרינג',
        BARRIER_OR_STERILIZATION: 'אמצעי חציצה / קשירת חצוצרות'
      }[s1.contraception.currentMethod] || 'ללא'
    }`,
    ``,
    `3. תסמינים שסומנו על ידי המטופלת (${activeSymptoms.length} מתוך 19):`
  ];

  if (activeSymptoms.length === 0) {
    fullLines.push(`- לא סומנו תסמינים פעילים.`);
  } else {
    for (const s of activeSymptoms) {
      fullLines.push(
        `- ${s.item.shortTitleHebrew}: עוצמה ${s.entry.severity}/4, חשיבות לטיפול ${s.entry.importance}/4${
          s.entry.frequency ? `, תדירות ${s.entry.frequency}/4` : ''
        }`
      );
    }
  }
  if (s1.symptomsFreeTextNotes.trim()) {
    fullLines.push(`- פירוט חופשי לגבי תסמינים: ${s1.symptomsFreeTextNotes.trim()}`);
  }

  fullLines.push(
    ``,
    `4. רקע רפואי שסומן:`,
    medConditions.length > 0 ? `- ${medConditions.join(' | ')}` : `- לא צוינו מחלות רקע מיוחדות.`,
    ``,
    `5. תרופות ותוספים:`,
    meds.length > 0 ? `- ${meds.join(' | ')}` : `- לא צוינו תרופות קבועות.`
  );

  const famItems: string[] = [];
  if (s1.familyHistory.familyBreastOrOvarianCancer) famItems.push('סרטן שד/שחלה במשפחה');
  if (s1.familyHistory.familyEndometrialOrColorectalCancer) famItems.push('סרטן רחם/מעי גס במשפחה');
  if (s1.familyHistory.brcaStatus !== 'NOT_TESTED' && s1.familyHistory.brcaStatus !== 'UNKNOWN') {
    famItems.push(`בדיקת BRCA: ${s1.familyHistory.brcaStatus}`);
  }
  if (s1.familyHistory.familyPrematureCvd) famItems.push('מחלת לב בגיל צעיר במשפחה');
  if (s1.familyHistory.familyVteOrThrombophilia) famItems.push('קרישיות יתר / פקקת במשפחה');
  if (s1.familyHistory.familyOsteoporosisOrHipFracture) famItems.push('אוסטאופורוזיס / שבר צוואר ירך במשפחה');
  if (s1.familyHistory.notes.trim()) famItems.push(s1.familyHistory.notes.trim());

  fullLines.push(
    ``,
    `6. היסטוריה משפחתית:`,
    famItems.length > 0 ? `- ${famItems.join(' | ')}` : `- לא צוינו פרטים מיוחדים.`
  );

  if (submission.patientAdditionalQuestions.trim() || s1.preferences.notes.trim()) {
    fullLines.push(
      ``,
      `7. העדפות ושאלות לקראת הפגישה:`,
      `- ${[submission.patientAdditionalQuestions.trim(), s1.preferences.notes.trim()]
        .filter(Boolean)
        .join(' | ')}`
    );
  }

  if (submission.uncertainFields.length > 0) {
    fullLines.push(
      ``,
      `8. נושאים שהמטופלת סימנה "לא יודעת / נברר יחד בביקור":`,
      `- ${submission.uncertainFields.join(', ')}`
    );
  }

  fullLines.push(
    ``,
    `קוד טעינה אוטומטית למערכת הרופאה (נא להשאיר בשלמותו):`,
    encodedBlock
  );

  const fullTextBody = fullLines.join('\n');

  // בניית קישור mailto בטוח באורכו (כך שאף תוכנת דוא"ל בנייד או במחשב לא תחתוך את בלוק הייבוא)
  const fullMailto = `mailto:${PATIENT_INTAKE_TARGET_EMAIL}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(fullTextBody)}`;

  let mailtoUrl = fullMailto;
  if (fullMailto.length > 1850) {
    const compactLines = [
      `שלום ד"ר ירדן,`,
      `שאלון מטופלת: ${s1.fullName || 'מטופלת'} | ת.ז ${s1.patientId || '-'} | גיל ${s1.age || '-'} | תסמינים: ${activeSymptoms.length}`,
      encodedBlock
    ];
    mailtoUrl = `mailto:${PATIENT_INTAKE_TARGET_EMAIL}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(compactLines.join('\n'))}`;
  }

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    PATIENT_INTAKE_TARGET_EMAIL
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(fullTextBody)}`;

  return {
    recipientEmail: PATIENT_INTAKE_TARGET_EMAIL,
    subject,
    fullTextBody,
    encodedBlock,
    mailtoUrl,
    gmailComposeUrl
  };
}
