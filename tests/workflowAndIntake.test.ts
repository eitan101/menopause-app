import fs from 'node:fs';
import path from 'node:path';
import { createBlankStage1Data, createInitialRecord } from '../src/clinical-engine/defaults';
import {
  buildPreviousVisitBrief,
  createInitialVisit,
  detectChangedDomains,
  evaluateUnifiedVisit,
  openNextFollowUpVisit,
  syncRecordFromVisits
} from '../src/clinical-engine/visitWorkflowEngine';
import { generateEmrSummary } from '../src/services/emrExportService';
import {
  PATIENT_INTAKE_TARGET_EMAIL,
  buildPatientIntakeEmailPackage,
  parsePatientIntakePayload
} from '../src/services/patientIntakeService';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export function testPatientQuestionnaireIsolationAndEmailRoundTrip(rootDir: string): void {
  // 1. אימות הפרדה מוחלטת: בדף המטופלת אין שום קישור למסך הרופאה ואין ייבוא של מנועי מסקנות/המלצות
  const patientHtml = fs.readFileSync(path.join(rootDir, 'patient.html'), 'utf8');
  const patientAppSrc = fs.readFileSync(
    path.join(rootDir, 'src', 'components', 'patient', 'PatientQuestionnaireApp.tsx'),
    'utf8'
  );

  assert(
    !patientHtml.includes('index.html') && !patientHtml.includes('./standalone.html'),
    'patient.html must NOT link or redirect to physician index.html or standalone.html!'
  );
  assert(
    !patientAppSrc.includes('index.html') && !patientAppSrc.includes('standalone.html'),
    'PatientQuestionnaireApp must NOT contain any link to physician screen!'
  );
  assert(
    !patientAppSrc.includes('completenessGate') &&
      !patientAppSrc.includes('treatmentEngine') &&
      !patientAppSrc.includes('riskCalculators') &&
      !patientAppSrc.includes('patientInstructionsBuilder'),
    'PatientQuestionnaireApp must strictly collect data without importing clinical conclusion/recommendation engines!'
  );
  assert(
    patientAppSrc.includes('מלאי רק את המידע שיש לך') &&
      patientAppSrc.includes('נעבור יחד עם הרופאה על הטופס'),
    'PatientQuestionnaireApp must display opening instructions about filling available info only and reviewing together with the physician!'
  );

  // 2. אימות שליחה למייל yarden_r@mac.org.il וקליטה מלאה חזרה לביקור #1 של הרופאה
  const s1 = createBlankStage1Data();
  s1.fullName = 'יעל לוי';
  s1.patientId = '305112233';
  s1.age = 51;
  s1.weightKg = 68;
  s1.heightCm = 165;
  s1.bmi = 25.0;
  s1.symptoms['1'] = { severity: 4, frequency: 3, importance: 4 };
  s1.symptoms['7'] = { severity: 3, importance: 4 };
  s1.symptoms['15'] = { severity: 2, importance: 3 };
  s1.medicalHistory.hasAllergiesOrSensitivities = true;
  s1.medicalHistory.peanutOrSoyAllergy = true;
  s1.preferences.hormoneAttitude = 'PREFERS_BODY_IDENTICAL';

  const pkg = buildPatientIntakeEmailPackage({
    version: '1.0',
    submittedAtIso: '2026-11-22T08:00:00.000Z',
    stage1: s1,
    uncertainFields: ['תאריכי ממוגרפיה / פאפ / בדיקות דם', 'היסטוריה משפחתית / בדיקת BRCA'],
    patientAdditionalQuestions: 'האם ניתן להשתמש בג׳ל עורי כשיש אלרגיה לבוטנים?'
  });

  assert(
    pkg.recipientEmail === 'yarden_r@mac.org.il' &&
      pkg.mailtoUrl.startsWith(`mailto:${PATIENT_INTAKE_TARGET_EMAIL}?`),
    'Patient questionnaire email must target yarden_r@mac.org.il'
  );
  assert(
    pkg.mailtoUrl.length <= 1900,
    `mailto URL must stay compact for universal email client compatibility (got ${pkg.mailtoUrl.length})`
  );

  // הדמיית הדבקת גוף המייל השלם בתיבת הקליטה של הרופאה
  const simulatedPastedEmail = `---------- Forwarded message ---------\nFrom: יעל לוי\n\n${pkg.fullTextBody}\n\nנשלח מהאייפון שלי`;
  const imported = parsePatientIntakePayload(simulatedPastedEmail);

  assert(imported.stage1.fullName === 'יעל לוי', 'Full name must round-trip from pasted email');
  assert(imported.stage1.symptoms['1'].severity === 4, 'IMS symptoms must round-trip losslessly');
  assert(
    imported.stage1.medicalHistory.peanutOrSoyAllergy === true,
    'Hierarchical medical history flags must round-trip losslessly'
  );
  assert(
    imported.uncertainFields.length === 2,
    'Uncertain fields marked by patient must round-trip for physician review'
  );
  assert(
    imported.patientAdditionalQuestions.includes('אלרגיה לבוטנים'),
    'Patient questions must round-trip for physician review'
  );
}

export function testUnifiedLongitudinalVisitWorkflow(): void {
  // ביקור #1 (מקרה פרטי של מעקב ללא ביקור קודם)
  const s1 = createBlankStage1Data();
  s1.fullName = 'דנה רוזן';
  s1.patientId = '204998877';
  s1.age = 52;
  s1.weightKg = 72;
  s1.heightCm = 164;
  s1.bmi = 26.8;
  s1.bpSystolic = 124;
  s1.bpDiastolic = 78;
  s1.cyclePattern = 'AMENORRHEA_OVER_12_MONTHS';
  s1.monthsSinceLastPeriod = 16;
  s1.mammographyStatus = 'NOT_PERFORMED'; // תושלם בין ביקור 1 לביקור 2!
  s1.papHpvStatus = 'UP_TO_DATE_NORMAL';
  s1.fitColorectalStatus = 'UP_TO_DATE_NORMAL';
  s1.symptoms['1'] = { severity: 4, frequency: 4, importance: 4 }; // גלי חום
  s1.symptoms['7'] = { severity: 3, importance: 4 };               // שינה
  s1.symptoms['13'] = { severity: 3, importance: 4 };              // HSDD
  s1.symptoms['15'] = { severity: 3, importance: 3 };              // GSM

  const visit1 = createInitialVisit(s1, { visitDate: '2026-11-22' });
  const eval1 = evaluateUnifiedVisit(visit1);

  assert(eval1.isInitialVisit === true, 'Visit 1 must be recognized as initial base-case visit');
  assert(
    eval1.testosteroneOption === undefined && Boolean(eval1.hsddStepwiseNoteHebrew),
    'Visit 1 must NOT offer systemic testosterone upfront, showing stepwise note instead'
  );
  assert(
    eval1.requiredTestsAndMonitoring.some((t) => t.includes('ממוגרפיה')),
    'Visit 1 must recommend completing mammography'
  );

  // הרופאה מאשרת תוכנית בביקור #1 (ג'ל אסטרדיול + אוטרוגסטן + אסטרוגן נרתיקי + תכשיר לחות)
  visit1.selectedPlan = {
    ...eval1.effectiveSelectedPlan,
    selectedPrimaryOptionId: 'opt_transdermal_gel_body_identical',
    selectedGsmOptionIds: ['gsm_vaginal_estrogen', 'gsm_moisturizers_lubricants']
  };
  const eval1Confirmed = evaluateUnifiedVisit(visit1);
  assert(
    eval1Confirmed.fullTreatmentSummary.localGsmSummaries.length === 2,
    'Visit 1 full treatment summary must include both selected GSM treatments'
  );

  // פתיחת ביקור #2 (מעקב לאחר 3 חודשים) – מאותחל מנתוני ותוכנית ביקור #1!
  const visit2 = openNextFollowUpVisit(visit1, {
    visitDate: '2027-02-22',
    monthsSincePrevious: 3
  });

  const briefFromV1 = buildPreviousVisitBrief(visit1, visit1);
  assert(
    briefFromV1.pendingTestsFromPrevVisit.some((t) => t.includes('ממוגרפיה')),
    'Visit 2 brief must surface pending mammography from Visit 1'
  );

  // בביקור #2 הרופאה מסמנת היכן חלו שינויים:
  // 1) הממוגרפיה בוצעה ותקינה
  // 2) גלי החום והיובש הנרתיקי השתפרו מאוד, אך ירידה בחשק המיני (HSDD) נותרה 3/4
  visit2.clinicalData.mammographyStatus = 'UP_TO_DATE_NORMAL';
  visit2.clinicalData.symptoms['1'] = { severity: 1, frequency: 1, importance: 4 };
  visit2.clinicalData.symptoms['7'] = { severity: 1, importance: 4 };
  visit2.clinicalData.symptoms['15'] = { severity: 0, importance: 3 };
  visit2.clinicalData.symptoms['13'] = { severity: 3, importance: 4 }; // HSDD מתמיד!

  const changedDomainsV2 = detectChangedDomains(visit1.clinicalData, visit2.clinicalData);
  assert(
    changedDomainsV2.includes('SYMPTOMS') && changedDomainsV2.includes('SCREENING_LABS'),
    'Domain delta detector must identify SYMPTOMS and SCREENING_LABS changes in Visit 2'
  );

  const eval2 = evaluateUnifiedVisit(visit2, visit1, visit1);
  assert(eval2.isInitialVisit === false, 'Visit 2 must run follow-up inductive evaluation');
  assert(
    !eval2.requiredTestsAndMonitoring.some((t) => t.includes('ממוגרפיה דו-שנתית')),
    'Once mammography is marked UP_TO_DATE_NORMAL in Visit 2, pending mammography reminder must clear!'
  );
  assert(
    Boolean(eval2.testosteroneOption),
    'Visit 2 must unlock transdermal testosterone option when HSDD persists despite transdermal E2 + GSM'
  );

  // הרופאה מוסיפה ניסיון טסטוסטרון עורי בביקור #2 תוך המשך הג'ל והטיפול המקומי
  visit2.selectedPlan = {
    ...eval2.effectiveSelectedPlan,
    includeTestosterone: true
  };
  const eval2WithTesto = evaluateUnifiedVisit(visit2, visit1, visit1);
  assert(
    Boolean(eval2WithTesto.fullTreatmentSummary.testosteroneSummary) &&
      eval2WithTesto.fullTreatmentSummary.primarySystemicOptionId ===
        'opt_transdermal_gel_body_identical' &&
      eval2WithTesto.fullTreatmentSummary.localGsmSummaries.length === 2,
    'Visit 2 full treatment summary after update must show the COMPLETE active regimen (Systemic + Local GSM + Testosterone)!'
  );

  // סנכרון ליומן התיק וייצוא EMR
  const baseRec = createInitialRecord(true);
  const synced = syncRecordFromVisits({
    ...baseRec,
    visits: [visit1, visit2],
    activeVisitId: visit2.visitId
  });
  const emrText = generateEmrSummary(synced);
  assert(
    emrText.includes('ביקור #1') &&
      emrText.includes('ביקור #2') &&
      emrText.includes('יומן ביקורים וסיכום הטיפול המלא לאורך זמן'),
    'EMR export must include chronological visit journal and full active treatment summaries'
  );
}

export function testIsraeliFormularyCompliance(rootDir: string): void {
  const bannedNonIsraeliTerms = [
    'Sandrena',
    'סנדרנה',
    'Lynkuet',
    'לינקואט',
    'Elinzanetant',
    'אלינזנטנט',
    'Senshio',
    'סנשיו',
    'Ospemifene',
    'אוספמיפן',
    'Imvaggis',
    'אימווגיס',
    'Evorel Sequi',
    'אוורל סקווי',
    'Sequidot',
    'Evorel 25',
    'אוורל 25',
    'Evorel 75',
    'אוורל 75',
    'Femoston 2/10',
    'פמוסטון 2/10',
    'Replens',
    'רפלנס',
    'Slynd',
    'סלינד',
    'Jaydess',
    'ג׳יידס',
    "ג'יידס",
    'Microlut',
    'מיקרולוט'
  ];

  // סריקה של כל קובצי המקור ב-src/ (למעט הערת התיעוד ב-drugArsenal.ts ובקוד הנרמול לאחור ב-defaults.ts)
  function walkTsFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        out.push(...walkTsFiles(full));
      } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
        out.push(full);
      }
    }
    return out;
  }

  const srcFiles = walkTsFiles(path.join(rootDir, 'src'));
  for (const filePath of srcFiles) {
    const rel = path.relative(rootDir, filePath);
    if (rel === 'src/clinical-engine/defaults.ts') continue; // מכיל מיפוי נרמול לתיקים ישנים
    const rawContent = fs.readFileSync(filePath, 'utf8');
    // הסרת הערות בלוק מתועדות לפני הבדיקה
    const codeWithoutDocComments = rawContent.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const banned of bannedNonIsraeliTerms) {
      assert(
        !codeWithoutDocComments.includes(banned),
        `Non-Israeli medication "${banned}" found in ${rel}! Only medications marketed in Israel are allowed.`
      );
    }
  }
}

