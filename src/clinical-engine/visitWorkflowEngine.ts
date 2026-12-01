import { evaluateCompletenessGate } from './completenessGate';
import { FollowUpDecisionSuite, evaluateFollowUpDecisionSuite } from './followUpDecisionEngine';
import { compareLongitudinalSymptoms, summarizeSymptoms } from './imsSymptoms';
import {
  PatientInstructionsOutput,
  buildStage1PatientInstructions,
  buildStage2PatientInstructions,
  buildStage3PatientInstructions
} from './patientInstructionsBuilder';
import { resolveSideEffectActions } from './sideEffectEngine';
import { formulateTreatment } from './treatmentEngine';
import {
  ActiveFullTreatmentSummary,
  ChangedDomainKey,
  ClinicalVisit,
  ClinicalVisitFollowUpContext,
  CompletenessGateResult,
  FollowUpMedicationAction,
  HolisticCareSuite,
  LocalGsmOption,
  LongitudinalVisit,
  PatientRecord,
  SelectedTreatmentPlan,
  Stage1Data,
  Stage2Recommendations,
  TestosteroneHsddOption,
  TimestampedNote,
  TreatmentOptionCard,
  resolveOptionActiveProducts
} from './types';

export function deepCloneStage1(data: Stage1Data): Stage1Data {
  return JSON.parse(JSON.stringify(data)) as Stage1Data;
}

export function createDefaultFollowUpContext(monthsSincePrevious = 3, totalMonths = 3): ClinicalVisitFollowUpContext {
  return {
    monthsSincePreviousVisit: monthsSincePrevious,
    monthsSinceTreatmentStart: totalMonths,
    manuallyMarkedChangedDomains: [],
    changeSummaryNotes: '',
    reportedSideEffectIds: [],
    sideEffectsFreeText: '',
    veozaAltAstNormal: 'NOT_APPLICABLE',
    hasNewBleeding: false,
    isBleedingHeavyOrProlonged: false,
    hasRecentDoseChangeIn3Months: false,
    tvsThicknessMm: undefined,
    stoppedHrt4WeeksAgoAndResolved: false,
    bmsEndometrialOverrides: {}
  };
}

// יצירת ביקור #1 (מקרה הבסיס של יומן המעקב – ללא ביקור קודם)
export function createInitialVisit(
  stage1Data: Stage1Data,
  options?: {
    visitId?: string;
    visitDate?: string;
    activeSubStep?: 'DATA_COLLECTION' | 'ASSESSMENT_AND_PLAN';
    uncertainFields?: string[];
    patientQuestions?: string;
    selectedPlan?: SelectedTreatmentPlan;
    notes?: TimestampedNote[];
  }
): ClinicalVisit {
  const today = options?.visitDate || new Date().toISOString().slice(0, 10);
  return {
    visitId: options?.visitId || `visit_1_${Date.now()}`,
    visitNumber: 1,
    visitDate: today,
    visitLabel: 'ביקור #1 (ראשוני)',
    activeSubStep: options?.activeSubStep || 'DATA_COLLECTION',
    clinicalData: deepCloneStage1(stage1Data),
    patientUncertainFields: options?.uncertainFields ? [...options.uncertainFields] : [],
    patientAdditionalQuestions: options?.patientQuestions || '',
    followUpContext: undefined,
    selectedPlan: options?.selectedPlan ? JSON.parse(JSON.stringify(options.selectedPlan)) : undefined,
    patientInstructionsFreeText:
      options?.selectedPlan?.stage2PatientInstructionsFreeText ||
      stage1Data.stage1PatientInstructionsFreeText ||
      '',
    physicianNotes: options?.notes ? [...options.notes] : []
  };
}

// פתיחת ביקור המשך חדש (#2, #3...) המאותחל מתמונת המצב והטיפול הפעיל של הביקור הקודם
export function openNextFollowUpVisit(
  previousVisit: ClinicalVisit,
  options?: {
    visitDate?: string;
    monthsSincePrevious?: number;
  }
): ClinicalVisit {
  const nextNumber = previousVisit.visitNumber + 1;
  const monthsDelta = options?.monthsSincePrevious ?? 3;
  const prevTotalMonths = previousVisit.followUpContext?.monthsSinceTreatmentStart ?? 0;
  const totalMonths = prevTotalMonths + monthsDelta;
  const today = options?.visitDate || new Date().toISOString().slice(0, 10);

  const clonedData = deepCloneStage1(previousVisit.clinicalData);
  // בביקור חדש מאפסים את המלל החופשי הייעודי להנחיות בדיקות של הביקור הקודם
  clonedData.stage1PatientInstructionsFreeText = '';

  const prevEval = evaluateUnifiedVisit(previousVisit);
  const carriedPlan: SelectedTreatmentPlan = JSON.parse(
    JSON.stringify(prevEval.effectiveSelectedPlan)
  );
  carriedPlan.selectionRationaleTags = [];
  carriedPlan.selectionRationaleFreeText = '';
  carriedPlan.stage2PatientInstructionsFreeText = '';

  return {
    visitId: `visit_${nextNumber}_${Date.now()}`,
    visitNumber: nextNumber,
    visitDate: today,
    visitLabel: `ביקור #${nextNumber} (מעקב)`,
    activeSubStep: 'DATA_COLLECTION',
    clinicalData: clonedData,
    followUpContext: createDefaultFollowUpContext(monthsDelta, totalMonths),
    selectedFollowUpOptionCardId: undefined,
    followUpMedicationAction: 'CONTINUE_SAME',
    selectedPlan: carriedPlan,
    patientInstructionsFreeText: '',
    physicianNotes: []
  };
}

export const CHANGED_DOMAIN_LABELS: Record<ChangedDomainKey, string> = {
  SYMPTOMS: 'תסמינים (שאלון IMS)',
  VITALS_LIFESTYLE: 'מדדים ואורח חיים (משקל, ל"ד, עישון, פעילות)',
  GYNECOLOGY_CONTRACEPTION: 'מחזור חודשי, גינקולוגיה ואמצעי מניעה',
  MEDICAL_HISTORY: 'מחלות רקע ורגישויות',
  MEDICATIONS: 'תרופות קבועות ותוספים',
  FAMILY_HISTORY: 'היסטוריה משפחתית וגנטיקה',
  SCREENING_LABS: 'בדיקות סקר ומעבדה (ממוגרפיה, פאפ, דם, PREVENT)',
  PREFERENCES: 'טיפולי עבר והערות'
};

// זיהוי אוטומטי אילו תחומי נתונים שונו בביקור הנוכחי לעומת הביקור הקודם
export function detectChangedDomains(prev: Stage1Data, curr: Stage1Data): ChangedDomainKey[] {
  const changed: ChangedDomainKey[] = [];

  if (
    JSON.stringify(prev.symptoms) !== JSON.stringify(curr.symptoms) ||
    prev.symptomsFreeTextNotes !== curr.symptomsFreeTextNotes
  ) {
    changed.push('SYMPTOMS');
  }

  if (
    prev.weightKg !== curr.weightKg ||
    prev.heightCm !== curr.heightCm ||
    prev.bpSystolic !== curr.bpSystolic ||
    prev.bpDiastolic !== curr.bpDiastolic ||
    prev.isSmoker !== curr.isSmoker ||
    prev.alcoholUnitsPerWeek !== curr.alcoholUnitsPerWeek ||
    prev.nutritionQuality !== curr.nutritionQuality ||
    prev.exerciseRegular !== curr.exerciseRegular ||
    prev.age !== curr.age ||
    prev.demographicsLifestyleNotes !== curr.demographicsLifestyleNotes
  ) {
    changed.push('VITALS_LIFESTYLE');
  }

  if (
    prev.hadHysterectomy !== curr.hadHysterectomy ||
    prev.cervixConserved !== curr.cervixConserved ||
    prev.hadBsoOrRrso !== curr.hadBsoOrRrso ||
    prev.lastPeriodDate !== curr.lastPeriodDate ||
    prev.cyclePattern !== curr.cyclePattern ||
    prev.bleedingIntensity !== curr.bleedingIntensity ||
    prev.monthsSinceLastPeriod !== curr.monthsSinceLastPeriod ||
    JSON.stringify(prev.contraception) !== JSON.stringify(curr.contraception) ||
    prev.menstrualStageNotes !== curr.menstrualStageNotes
  ) {
    changed.push('GYNECOLOGY_CONTRACEPTION');
  }

  if (JSON.stringify(prev.medicalHistory) !== JSON.stringify(curr.medicalHistory)) {
    changed.push('MEDICAL_HISTORY');
  }

  if (JSON.stringify(prev.medications) !== JSON.stringify(curr.medications)) {
    changed.push('MEDICATIONS');
  }

  if (JSON.stringify(prev.familyHistory) !== JSON.stringify(curr.familyHistory)) {
    changed.push('FAMILY_HISTORY');
  }

  if (
    prev.mammographyStatus !== curr.mammographyStatus ||
    prev.lastMammographyDate !== curr.lastMammographyDate ||
    prev.papHpvStatus !== curr.papHpvStatus ||
    prev.lastPapDate !== curr.lastPapDate ||
    prev.cbcStatus !== curr.cbcStatus ||
    prev.glucoseLipidsStatus !== curr.glucoseLipidsStatus ||
    prev.lftStatus !== curr.lftStatus ||
    prev.dxaStatus !== curr.dxaStatus ||
    prev.fitColorectalStatus !== curr.fitColorectalStatus ||
    prev.fshLevel !== curr.fshLevel ||
    prev.estradiolSerumLevel !== curr.estradiolSerumLevel ||
    JSON.stringify(prev.preventInputs) !== JSON.stringify(curr.preventInputs) ||
    prev.screeningLabsNotes !== curr.screeningLabsNotes
  ) {
    changed.push('SCREENING_LABS');
  }

  if (JSON.stringify(prev.preferences) !== JSON.stringify(curr.preferences)) {
    changed.push('PREFERENCES');
  }

  return changed;
}

// הפקת תקציר קריא של השינויים שנרשמו בביקור הנוכחי מול הביקור הקודם
export function summarizeChangesFromPreviousVisit(
  prevVisit: ClinicalVisit,
  currVisit: ClinicalVisit
): string[] {
  const p = prevVisit.clinicalData;
  const c = currVisit.clinicalData;
  const bullets: string[] = [];

  const symDelta = compareLongitudinalSymptoms(p.symptoms, c.symptoms);
  if (symDelta.baselineTotal !== symDelta.currentTotal) {
    bullets.push(
      `תסמינים (IMS): ציון חומרה כולל השתנה מ-${symDelta.baselineTotal} ל-${symDelta.currentTotal} (${
        symDelta.percentImprovement >= 0
          ? `שיפור של ${symDelta.percentImprovement}%`
          : `עלייה של ${Math.abs(symDelta.percentImprovement)}%`
      }).`
    );
  }

  if (p.bpSystolic !== c.bpSystolic || p.bpDiastolic !== c.bpDiastolic) {
    bullets.push(`לחץ דם עודכן מ-${p.bpSystolic}/${p.bpDiastolic} ל-${c.bpSystolic}/${c.bpDiastolic} ממ"כ.`);
  }

  if (p.weightKg !== c.weightKg) {
    bullets.push(`משקל עודכן מ-${p.weightKg} ק"ג ל-${c.weightKg} ק"ג (BMI ${c.bmi}).`);
  }

  if (p.isSmoker !== c.isSmoker) {
    bullets.push(c.isSmoker ? 'דווח על עישון פעיל.' : 'המטופלת הפסיקה לעשן!');
  }

  if (!p.medications.takingGlp1 && c.medications.takingGlp1) {
    bullets.push('החלה ליטול זריקת GLP-1/GIP מאז הביקור הקודם.');
  }
  if (!p.medications.takingLamotrigine && c.medications.takingLamotrigine) {
    bullets.push('נוסף טיפול בלמוטריג׳ין (Lamictal).');
  }
  if (!p.medications.takingTherapeuticAnticoagulants && c.medications.takingTherapeuticAnticoagulants) {
    bullets.push('נוסף טיפול בנוגדי קרישה.');
  }

  if (p.mammographyStatus !== c.mammographyStatus) {
    bullets.push(`סטטוס ממוגרפיה עודכן אל: ${c.mammographyStatus}.`);
  }
  if (p.papHpvStatus !== c.papHpvStatus) {
    bullets.push(`סטטוס בדיקת פאפ / HPV עודכן אל: ${c.papHpvStatus}.`);
  }
  if (p.lftStatus !== c.lftStatus) {
    bullets.push(`סטטוס תפקודי כבד עודכן אל: ${c.lftStatus}.`);
  }
  if (p.dxaStatus !== c.dxaStatus) {
    bullets.push(`צפיפות עצם (DXA) עודכנה אל: ${c.dxaStatus}.`);
  }

  if (currVisit.followUpContext) {
    const ctx = currVisit.followUpContext;
    if (ctx.hasNewBleeding) {
      bullets.push(
        `דווח דימום נרתיקי תחת הטיפול${ctx.isBleedingHeavyOrProlonged ? ' (כבד/ממושך)' : ''}${
          ctx.tvsThicknessMm !== undefined ? `, עובי רירית ב-TVS: ${ctx.tvsThicknessMm} מ"מ` : ''
        }.`
      );
    }
    if (ctx.reportedSideEffectIds.length > 0) {
      bullets.push(`דווחו ${ctx.reportedSideEffectIds.length} תופעות לוואי תחת הטיפול.`);
    }
    if (ctx.veozaAltAstNormal === 'CRITICAL_OVER_3X') {
      bullets.push('עלייה חריגה באנזימי כבד (מעל פי 3 מהנורמה) תחת חוסם NK3!');
    }
    if (ctx.changeSummaryNotes.trim()) {
      bullets.push(ctx.changeSummaryNotes.trim());
    }
  }

  if (bullets.length === 0) {
    bullets.push('אומת מול הביקור הקודם – ללא שינוי מהותי ברקע הרפואי או במדדים.');
  }

  return bullets;
}

export interface PreviousVisitBrief {
  visitNumber: number;
  visitDate: string;
  visitLabel: string;
  fullTreatmentAtPrevVisit: ActiveFullTreatmentSummary;
  totalImsScore: number;
  topSymptomsSummary: string[];
  pendingTestsFromPrevVisit: string[];
  vitalsSummary: string;
}

export function buildPreviousVisitBrief(
  prevVisit: ClinicalVisit,
  baselineVisit?: ClinicalVisit
): PreviousVisitBrief {
  const prevEval = evaluateUnifiedVisit(prevVisit, undefined, baselineVisit);
  const sym = summarizeSymptoms(prevVisit.clinicalData.symptoms);
  const d = prevVisit.clinicalData;

  return {
    visitNumber: prevVisit.visitNumber,
    visitDate: prevVisit.visitDate,
    visitLabel: prevVisit.visitLabel,
    fullTreatmentAtPrevVisit: prevEval.fullTreatmentSummary,
    totalImsScore: sym.totalSeverityScore,
    topSymptomsSummary: sym.topPriorityItems.map(
      (t) => `${t.item.shortTitleHebrew} (עוצמה ${t.entry.severity}/4, חשיבות ${t.entry.importance}/4)`
    ),
    pendingTestsFromPrevVisit: prevEval.requiredTestsAndMonitoring,
    vitalsSummary: `משקל ${d.weightKg || '-'} ק"ג (BMI ${d.bmi || '-'}) | ל"ד ${d.bpSystolic || '-'}/${
      d.bpDiastolic || '-'
    } ממ"כ`
  };
}

// חילוץ המזהה הבסיסי של התכשיר הסיסטמי גם מתוך כרטיס מעקב (fu_continue_..., fu_escalate_...)
export function resolveUnderlyingPrimaryOptionId(
  selectedCardId: string | undefined,
  previousPrimaryOptionId?: string
): string {
  const normalizedPrev =
    previousPrimaryOptionId === 'opt_transdermal_patch_regimen'
      ? 'opt_transdermal_gel_body_identical'
      : previousPrimaryOptionId;
  if (!selectedCardId) return normalizedPrev || '';
  if (selectedCardId.startsWith('fu_continue_')) {
    const rawId = selectedCardId.replace('fu_continue_', '');
    return rawId === 'opt_transdermal_patch_regimen' ? 'opt_transdermal_gel_body_identical' : rawId;
  }
  if (selectedCardId === 'fu_escalate_transdermal_dose') {
    return 'opt_transdermal_gel_body_identical';
  }
  if (selectedCardId === 'fu_reduce_estrogen_dose') {
    return normalizedPrev || 'opt_transdermal_gel_body_identical';
  }
  if (selectedCardId === 'fu_taper_gradual_stop') {
    return '';
  }
  return selectedCardId === 'opt_transdermal_patch_regimen'
    ? 'opt_transdermal_gel_body_identical'
    : selectedCardId;
}

export interface UnifiedVisitEvaluation {
  isInitialVisit: boolean;
  effectiveClinicalData: Stage1Data;
  completenessGate: CompletenessGateResult;
  stage2Recs: Stage2Recommendations;
  followUpSuite?: FollowUpDecisionSuite;
  sideEffectActionPlan: string[];
  rankedOptions: TreatmentOptionCard[];
  localGsmOptions: LocalGsmOption[];
  testosteroneOption?: TestosteroneHsddOption;
  hsddStepwiseNoteHebrew?: string;
  holisticCare: HolisticCareSuite;
  excludedReasonsAudit: string[];
  requiredTestsAndMonitoring: string[];
  effectiveSelectedPlan: SelectedTreatmentPlan;
  chosenCard?: TreatmentOptionCard;
  effectiveAction: FollowUpMedicationAction | 'INITIAL_START';
  fullTreatmentSummary: ActiveFullTreatmentSummary;
  patientInstructionsOutput: PatientInstructionsOutput;
}

const ACTION_LABELS_HEBREW: Record<FollowUpMedicationAction | 'INITIAL_START', string> = {
  INITIAL_START: 'התחלת תוכנית טיפול ראשונית',
  CONTINUE_SAME: 'המשך הטיפול הנוכחי ללא שינוי',
  ESCALATE_DOSE: 'עליית מדרגת מינון (עם התאמת הגנת הרירית)',
  REDUCE_DOSE: 'הפחתת מינון להקלת תופעות לוואי',
  SWITCH_DRUG_OR_ROUTE: 'החלפת תכשיר או צורת מתן',
  ADD_LOCAL_TREATMENT: 'הוספת/עדכון טיפול מקומי נלווה',
  TAPER_OR_STOP: 'הפחתה הדרגתית / הפסקת הטיפול הסיסטמי'
};

// המנוע המאוחד: מעריך כל ביקור ביומן (כשביקור #1 הוא מקרה פרטי ללא previousVisit, וביקור #2+ משווה לביקור הקודם!)
export function evaluateUnifiedVisit(
  visit: ClinicalVisit,
  previousVisit?: ClinicalVisit,
  baselineVisit?: ClinicalVisit
): UnifiedVisitEvaluation {
  const isInitialVisit = !previousVisit || visit.visitNumber === 1;

  // =========================================================================
  // מקרה בסיס: ביקור #1 (ביקור ראשוני)
  // =========================================================================
  if (isInitialVisit) {
    const data = visit.clinicalData;
    const gate = evaluateCompletenessGate(data);
    const recs = formulateTreatment(data);
    const stage1TestsOutput = buildStage1PatientInstructions(data);

    const requestedInitialId =
      visit.selectedPlan?.selectedPrimaryOptionId === 'opt_transdermal_patch_regimen'
        ? 'opt_transdermal_gel_body_identical'
        : visit.selectedPlan?.selectedPrimaryOptionId;

    const defaultPrimaryId =
      requestedInitialId && recs.rankedOptions.some((o) => o.id === requestedInitialId)
        ? requestedInitialId
        : recs.rankedOptions[0]?.id || '';

    const defaultGsmIds = recs.localGsmOptions.filter((l) => l.recommended).map((l) => l.id);
    const defaultCompIds = recs.holisticCare.complementaryTherapies
      .filter((c) => c.recommended)
      .map((c) => c.id);

    const effectiveSelectedPlan: SelectedTreatmentPlan = visit.selectedPlan
      ? {
          ...visit.selectedPlan,
          selectedPrimaryOptionId: defaultPrimaryId,
          selectedComplementaryIds: visit.selectedPlan.selectedComplementaryIds ?? defaultCompIds,
          includeTestosterone: false // בביקור #1 טסטוסטרון אינו ניתן כקו ראשון
        }
      : {
          selectedPrimaryOptionId: defaultPrimaryId,
          selectedGsmOptionIds: defaultGsmIds,
          selectedComplementaryIds: defaultCompIds,
          includeTestosterone: false,
          selectionRationaleTags: [],
          selectionRationaleFreeText: '',
          stage2PatientInstructionsFreeText: visit.patientInstructionsFreeText || '',
          selectedAtIso: new Date().toISOString()
        };

    const chosenCard = recs.rankedOptions.find(
      (o) => o.id === effectiveSelectedPlan.selectedPrimaryOptionId
    );
    const resolvedChosenInitial = chosenCard
      ? resolveOptionActiveProducts(chosenCard, effectiveSelectedPlan)
      : undefined;

    const requiredTests: string[] = [...gate.patientInstructions];
    if (chosenCard?.monitoringNotesHebrew) {
      requiredTests.push(chosenCard.monitoringNotesHebrew);
    }
    for (const b of stage1TestsOutput.structuredBullets) {
      if (
        !b.includes('כל בדיקות הבסיס והסקר') &&
        !requiredTests.includes(b)
      ) {
        requiredTests.push(b);
      }
    }

    const chosenGsmSummaries = recs.localGsmOptions
      .filter((g) => effectiveSelectedPlan.selectedGsmOptionIds.includes(g.id))
      .map((g) => `${g.titleHebrew} (${g.brandAndDoseHebrew})`);

    const chosenCompSummaries = recs.holisticCare.complementaryTherapies
      .filter((c) => effectiveSelectedPlan.selectedComplementaryIds?.includes(c.id))
      .map((c) => c.titleHebrew);

    const fullTreatmentSummary: ActiveFullTreatmentSummary = {
      actionTakenLabelHebrew: ACTION_LABELS_HEBREW.INITIAL_START,
      primarySystemicOptionId: chosenCard?.id || '',
      primarySystemicTitle: chosenCard ? chosenCard.titleHebrew : 'ללא טיפול תרופתי סיסטמי',
      primarySystemicProductAndSchedule: resolvedChosenInitial
        ? `${resolvedChosenInitial.primaryAgent}${
            resolvedChosenInitial.secondaryProgestogenOrMonitor
              ? ` + ${resolvedChosenInitial.secondaryProgestogenOrMonitor}`
              : ''
          } (${resolvedChosenInitial.scheduleHebrew})`
        : 'ללא תכשיר סיסטמי',
      localGsmSummaries: chosenGsmSummaries,
      testosteroneSummary: undefined,
      complementarySummaries: chosenCompSummaries,
      lifestyleHighlights: recs.holisticCare.lifestyleItems.map(
        (l) => `${l.domainHebrew}: ${l.recommendationHebrew}`
      ),
      requiredTestsAndMonitoring: requiredTests,
      nextFollowUpMonths: recs.followUpIntervalMonths
    };

    const planWithFreeText: SelectedTreatmentPlan = {
      ...effectiveSelectedPlan,
      stage2PatientInstructionsFreeText:
        visit.patientInstructionsFreeText ||
        effectiveSelectedPlan.stage2PatientInstructionsFreeText ||
        ''
    };

    const patientInstructionsOutput = buildStage2PatientInstructions(
      data,
      recs,
      planWithFreeText
    );

    return {
      isInitialVisit: true,
      effectiveClinicalData: data,
      completenessGate: gate,
      stage2Recs: recs,
      followUpSuite: undefined,
      sideEffectActionPlan: [],
      rankedOptions: recs.rankedOptions,
      localGsmOptions: recs.localGsmOptions,
      testosteroneOption: undefined,
      hsddStepwiseNoteHebrew: recs.hsddStepwiseNoteHebrew,
      holisticCare: recs.holisticCare,
      excludedReasonsAudit: recs.excludedReasonsAudit,
      requiredTestsAndMonitoring: requiredTests,
      effectiveSelectedPlan: planWithFreeText,
      chosenCard,
      effectiveAction: 'INITIAL_START',
      fullTreatmentSummary,
      patientInstructionsOutput
    };
  }

  // =========================================================================
  // צעד אינדוקטיבי: ביקור #2+ (מעקב מול הביקור הקודם וביקור הבסיס)
  // =========================================================================
  const prevEval = evaluateUnifiedVisit(previousVisit, undefined, baselineVisit);
  const prevData = previousVisit.clinicalData;
  const currData = visit.clinicalData;
  const ctx = visit.followUpContext || createDefaultFollowUpContext();

  const prevGate = evaluateCompletenessGate(prevData);
  const currGatePre = evaluateCompletenessGate(currData);

  const newlyStartedGlp1 =
    !prevData.medications.takingGlp1 && currData.medications.takingGlp1;
  const newContraindicationEmerged =
    !prevGate.systemicMhtContraindicated && currGatePre.systemicMhtContraindicated;

  const baseForSuite: Stage1Data = {
    ...currData,
    symptoms: (baselineVisit || previousVisit).clinicalData.symptoms,
    weightKg: prevData.weightKg,
    bmi: prevData.bmi,
    bpSystolic: prevData.bpSystolic,
    bpDiastolic: prevData.bpDiastolic
  };

  const suite = evaluateFollowUpDecisionSuite({
    stage1Data: baseForSuite,
    selectedPlan: prevEval.effectiveSelectedPlan,
    monthsSinceStart: ctx.monthsSinceTreatmentStart || 3,
    followUpSymptoms: currData.symptoms,
    previousVisitSymptoms: prevData.symptoms,
    updatedBpSystolic: currData.bpSystolic,
    updatedBpDiastolic: currData.bpDiastolic,
    updatedWeightKg: currData.weightKg,
    newlyStartedGlp1,
    newlyStartedInteractingMed: currData.medications.otherMedicationsAndSupplementsFreeText || '',
    newContraindicationEmerged,
    veozaAltAstNormal: ctx.veozaAltAstNormal,
    reportedSideEffectIds: ctx.reportedSideEffectIds,
    hasNewBleeding: ctx.hasNewBleeding,
    isBleedingHeavyOrProlonged: ctx.isBleedingHeavyOrProlonged,
    hasRecentDoseChangeIn3Months: ctx.hasRecentDoseChangeIn3Months,
    tvsThicknessMm: ctx.tvsThicknessMm,
    stoppedHrt4WeeksAgoAndResolved: ctx.stoppedHrt4WeeksAgoAndResolved,
    bmsOverrides: ctx.bmsEndometrialOverrides
  });

  const effectiveGate = evaluateCompletenessGate(suite.effectiveStage1);
  const effectiveStage2Recs = formulateTreatment(suite.effectiveStage1);
  const sideEffectActionPlan = resolveSideEffectActions(ctx.reportedSideEffectIds);

  // בחירת כרטיס ההחלטה הפעיל לביקור המעקב
  const chosenCard =
    (visit.selectedFollowUpOptionCardId &&
      suite.rankedFollowUpOptions.find((o) => o.id === visit.selectedFollowUpOptionCardId)) ||
    suite.rankedFollowUpOptions[0];

  const effectiveAction: FollowUpMedicationAction =
    chosenCard?.followUpActionType || visit.followUpMedicationAction || 'CONTINUE_SAME';

  const underlyingPrimaryId = resolveUnderlyingPrimaryOptionId(
    chosenCard?.id,
    prevEval.effectiveSelectedPlan.selectedPrimaryOptionId
  );

  const gsmIds =
    visit.selectedPlan?.selectedGsmOptionIds ??
    prevEval.effectiveSelectedPlan.selectedGsmOptionIds ??
    [];
  const compIds =
    visit.selectedPlan?.selectedComplementaryIds ??
    prevEval.effectiveSelectedPlan.selectedComplementaryIds ??
    [];
  const includeTestosterone = Boolean(
    suite.testosteroneOption &&
      (visit.selectedPlan?.includeTestosterone ??
        prevEval.effectiveSelectedPlan.includeTestosterone ??
        false)
  );

  const customOverride =
    chosenCard?.id === 'fu_escalate_transdermal_dose' || chosenCard?.id === 'fu_reduce_estrogen_dose'
      ? `${chosenCard.israeliProductsSummary.primaryAgent}${
          chosenCard.israeliProductsSummary.secondaryProgestogenOrMonitor
            ? ` + ${chosenCard.israeliProductsSummary.secondaryProgestogenOrMonitor}`
            : ''
        }`
      : chosenCard?.id === 'fu_continue_' + prevEval.effectiveSelectedPlan.selectedPrimaryOptionId
      ? prevEval.effectiveSelectedPlan.customRegimenOverrideText
      : undefined;

  const subOptionsMap = {
    ...(prevEval.effectiveSelectedPlan.selectedSubOptionByCardId || {}),
    ...(visit.selectedPlan?.selectedSubOptionByCardId || {})
  };

  const effectiveSelectedPlan: SelectedTreatmentPlan = {
    selectedPrimaryOptionId: underlyingPrimaryId,
    selectedSubOptionByCardId: subOptionsMap,
    selectedGsmOptionIds: gsmIds,
    selectedComplementaryIds: compIds,
    includeTestosterone,
    selectionRationaleTags: visit.selectedPlan?.selectionRationaleTags || [],
    selectionRationaleFreeText: visit.selectedPlan?.selectionRationaleFreeText || '',
    stage2PatientInstructionsFreeText: visit.patientInstructionsFreeText || '',
    selectedAtIso: visit.selectedPlan?.selectedAtIso || new Date().toISOString(),
    customRegimenOverrideText: customOverride
  };

  // גיבוש רשימת הבדיקות להשלמה ומעקב לאחר העדכון בביקור זה
  const requiredTests: string[] = [];
  if (suite.bleedingTriage?.tvsIndicated) {
    requiredTests.push(
      suite.bleedingTriage.endometrialBiopsyIndicated || suite.bleedingTriage.hysteroscopyIndicated
        ? `דחוף (BMS 2024): ${suite.bleedingTriage.headline} – נדרשים אולטרסאונד נרתיקי (TVS), ביופסיית רירית (Pipelle) והיסטרוסקופיה!`
        : `בירור דימום (BMS 2024): ${suite.bleedingTriage.headline}`
    );
  }
  if (ctx.veozaAltAstNormal === 'CRITICAL_OVER_3X') {
    requiredTests.push('בטיחות כבדית: הפסקה מיידית של חוסם NK3 ומעקב חוזר של ALT, AST ובילירובין עד לנרמול מלא!');
  } else if (underlyingPrimaryId.includes('nk3')) {
    requiredTests.push('ניטור אנזימי כבד (ALT, AST, בילירובין) בחודשים 1, 2, 3, 6 ו-9 לתחילת הטיפול בוויוזה.');
  }
  if (includeTestosterone && suite.testosteroneOption) {
    requiredTests.push(
      'ניטור טסטוסטרון עורי: בדיקת Total Testosterone + SHBG (חישוב FAI) בבסיס, לאחר 3–6 שבועות וכל 6–12 חודשים לשמירה בטווח הפיזיולוגי הנשי.'
    );
  }
  if (chosenCard?.monitoringNotesHebrew && !requiredTests.includes(chosenCard.monitoringNotesHebrew)) {
    requiredTests.push(chosenCard.monitoringNotesHebrew);
  }
  const s1StageTests = buildStage1PatientInstructions(suite.effectiveStage1);
  for (const b of s1StageTests.structuredBullets) {
    if (!b.includes('כל בדיקות הבסיס והסקר') && !requiredTests.includes(b)) {
      requiredTests.push(b);
    }
  }

  // סיכום הטיפול המלא הפעיל של המטופלת ביציאה מהביקור!
  const activeUnderlyingOption = effectiveStage2Recs.rankedOptions.find(
    (o) => o.id === underlyingPrimaryId
  );

  let primaryTitle = 'ללא טיפול תרופתי סיסטמי פעיל';
  let primaryProductSchedule = 'מעקב, אורח חיים וטיפול מקומי לפי צורך';

  if (effectiveAction === 'TAPER_OR_STOP') {
    primaryTitle = 'בתהליך הפחתה הדרגתית והפסקת הטיפול הסיסטמי (Tapering)';
    primaryProductSchedule =
      chosenCard?.israeliProductsSummary.primaryAgent ||
      'ירידה הדרגתית של 25%–50% במינון כל 4–8 שבועות';
  } else if (customOverride && chosenCard) {
    primaryTitle = chosenCard.titleHebrew;
    primaryProductSchedule = `${customOverride} (${chosenCard.israeliProductsSummary.scheduleHebrew})`;
  } else if (activeUnderlyingOption) {
    const resolvedUnderlying = resolveOptionActiveProducts(
      activeUnderlyingOption,
      effectiveSelectedPlan
    );
    primaryTitle = activeUnderlyingOption.titleHebrew;
    primaryProductSchedule = `${resolvedUnderlying.primaryAgent}${
      resolvedUnderlying.secondaryProgestogenOrMonitor
        ? ` + ${resolvedUnderlying.secondaryProgestogenOrMonitor}`
        : ''
    } (${resolvedUnderlying.scheduleHebrew})`;
  } else if (chosenCard) {
    const resolvedChosen = resolveOptionActiveProducts(chosenCard, effectiveSelectedPlan);
    primaryTitle = chosenCard.titleHebrew;
    primaryProductSchedule = `${resolvedChosen.primaryAgent}${
      resolvedChosen.secondaryProgestogenOrMonitor
        ? ` + ${resolvedChosen.secondaryProgestogenOrMonitor}`
        : ''
    }`;
  }

  const chosenGsmObjs = suite.localGsmOptions.filter((g) => gsmIds.includes(g.id));
  const chosenGsmSummaries = chosenGsmObjs.map(
    (g) => `${g.titleHebrew} (${g.brandAndDoseHebrew} – ${g.scheduleHebrew})`
  );
  const chosenCompSummaries = suite.holisticCare.complementaryTherapies
    .filter((c) => compIds.includes(c.id))
    .map((c) => c.titleHebrew);

  const nextFollowUpMonths =
    effectiveAction === 'CONTINUE_SAME' &&
    !suite.bleedingTriage?.tvsIndicated &&
    !includeTestosterone
      ? 6
      : 3;

  const fullTreatmentSummary: ActiveFullTreatmentSummary = {
    actionTakenLabelHebrew: ACTION_LABELS_HEBREW[effectiveAction],
    primarySystemicOptionId: underlyingPrimaryId,
    primarySystemicTitle: primaryTitle,
    primarySystemicProductAndSchedule: primaryProductSchedule,
    localGsmSummaries: chosenGsmSummaries,
    testosteroneSummary:
      includeTestosterone && suite.testosteroneOption
        ? `${suite.testosteroneOption.titleHebrew} (${suite.testosteroneOption.brandAndDoseHebrew})`
        : undefined,
    complementarySummaries: chosenCompSummaries,
    lifestyleHighlights: suite.holisticCare.lifestyleItems.map(
      (l) => `${l.domainHebrew}: ${l.recommendationHebrew}`
    ),
    requiredTestsAndMonitoring: requiredTests,
    nextFollowUpMonths
  };

  const symDelta = compareLongitudinalSymptoms(
    (baselineVisit || previousVisit).clinicalData.symptoms,
    currData.symptoms,
    prevData.symptoms
  );

  const updatedRegimenSummaryLine = `${fullTreatmentSummary.actionTakenLabelHebrew} – ${fullTreatmentSummary.primarySystemicProductAndSchedule}`;

  const patientInstructionsOutput = buildStage3PatientInstructions(suite.effectiveStage1, {
    updatedRegimenText: updatedRegimenSummaryLine,
    selectedOption: chosenCard,
    selectedPlan: effectiveSelectedPlan,
    selectedGsmOptions: chosenGsmObjs,
    selectedComplementaryIds: compIds,
    includeTestosterone,
    testosteroneOption: suite.testosteroneOption,
    urgentTvsIndicated: Boolean(suite.bleedingTriage?.tvsIndicated),
    biopsyIndicated: Boolean(
      suite.bleedingTriage?.endometrialBiopsyIndicated ||
        suite.bleedingTriage?.hysteroscopyIndicated
    ),
    veozaAltAstNormal: ctx.veozaAltAstNormal,
    unresolvedHighPrioritySymptoms: symDelta.unresolvedHighPriorityCount > 0,
    medicationAction: effectiveAction,
    patientFollowUpInstructionsFreeText: visit.patientInstructionsFreeText || ''
  });

  return {
    isInitialVisit: false,
    effectiveClinicalData: suite.effectiveStage1,
    completenessGate: effectiveGate,
    stage2Recs: effectiveStage2Recs,
    followUpSuite: suite,
    sideEffectActionPlan,
    rankedOptions: suite.rankedFollowUpOptions,
    localGsmOptions: suite.localGsmOptions,
    testosteroneOption: suite.testosteroneOption,
    hsddStepwiseNoteHebrew: undefined,
    holisticCare: suite.holisticCare,
    excludedReasonsAudit: suite.excludedReasonsAudit,
    requiredTestsAndMonitoring: requiredTests,
    effectiveSelectedPlan,
    chosenCard,
    effectiveAction,
    fullTreatmentSummary,
    patientInstructionsOutput
  };
}

// המרה אוטומטית של ביקור מעקב למבנה LongitudinalVisit לטובת סנכרון מלא עם דוחות וייצוא קיימים
function buildLegacyLongitudinalVisit(
  visit: ClinicalVisit,
  prevVisit: ClinicalVisit,
  baselineVisit: ClinicalVisit
): LongitudinalVisit {
  const evalRes = evaluateUnifiedVisit(visit, prevVisit, baselineVisit);
  const ctx = visit.followUpContext || createDefaultFollowUpContext();
  const delta = compareLongitudinalSymptoms(
    baselineVisit.clinicalData.symptoms,
    visit.clinicalData.symptoms,
    prevVisit.clinicalData.symptoms
  );
  const changeLines = summarizeChangesFromPreviousVisit(prevVisit, visit);
  const changedDomains = detectChangedDomains(prevVisit.clinicalData, visit.clinicalData);

  return {
    visitId: visit.visitId,
    visitDate: visit.visitDate,
    timepointLabel:
      ctx.monthsSinceTreatmentStart <= 3
        ? '3_MONTHS'
        : ctx.monthsSinceTreatmentStart <= 6
        ? '6_MONTHS'
        : ctx.monthsSinceTreatmentStart <= 12
        ? '12_MONTHS'
        : 'OTHER',
    monthsSinceStart: ctx.monthsSinceTreatmentStart,
    evaluatedOptionId: prevVisit.selectedPlan?.selectedPrimaryOptionId,
    currentRegimenSummary: evalRes.fullTreatmentSummary.primarySystemicTitle,
    followUpSymptoms: visit.clinicalData.symptoms,
    symptomSummaryDeltaText: delta.summaryHebrew,
    medicalBackgroundChecked: true,
    medicalBackgroundChanged: changedDomains.some((d) => d !== 'SYMPTOMS'),
    backgroundChangeDetails: changeLines.join(' | '),
    updatedBpSystolic: visit.clinicalData.bpSystolic,
    updatedBpDiastolic: visit.clinicalData.bpDiastolic,
    updatedWeightKg: visit.clinicalData.weightKg,
    updatedBmi: visit.clinicalData.bmi,
    newlyStartedGlp1:
      !prevVisit.clinicalData.medications.takingGlp1 && visit.clinicalData.medications.takingGlp1,
    newlyStartedInteractingMed: visit.clinicalData.medications.otherMedicationsAndSupplementsFreeText,
    newContraindicationEmerged: evalRes.completenessGate.systemicMhtContraindicated,
    veozaAltAstNormal: ctx.veozaAltAstNormal,
    reportedSideEffectIds: ctx.reportedSideEffectIds,
    sideEffectsFreeText: ctx.sideEffectsFreeText,
    hasNewBleeding: ctx.hasNewBleeding,
    isBleedingHeavyOrProlonged: ctx.isBleedingHeavyOrProlonged,
    hasRecentDoseChangeIn3Months: ctx.hasRecentDoseChangeIn3Months,
    tvsThicknessMm: ctx.tvsThicknessMm,
    stoppedHrt4WeeksAgoAndResolved: ctx.stoppedHrt4WeeksAgoAndResolved,
    bmsEndometrialOverrides: ctx.bmsEndometrialOverrides,
    urgentTvsIndicated: Boolean(evalRes.followUpSuite?.bleedingTriage?.tvsIndicated),
    biopsyIndicated: Boolean(
      evalRes.followUpSuite?.bleedingTriage?.endometrialBiopsyIndicated ||
        evalRes.followUpSuite?.bleedingTriage?.hysteroscopyIndicated
    ),
    tvsReason: evalRes.followUpSuite?.bleedingTriage?.headline,
    sideEffectActionPlan: evalRes.sideEffectActionPlan,
    medicationAction:
      evalRes.effectiveAction === 'INITIAL_START' ? 'CONTINUE_SAME' : evalRes.effectiveAction,
    selectedFollowUpOptionId: evalRes.chosenCard?.id,
    switchedToOptionId: evalRes.effectiveSelectedPlan.selectedPrimaryOptionId,
    selectedGsmOptionIds: evalRes.effectiveSelectedPlan.selectedGsmOptionIds,
    selectedComplementaryIds: evalRes.effectiveSelectedPlan.selectedComplementaryIds,
    includeTestosterone: evalRes.effectiveSelectedPlan.includeTestosterone,
    selectionRationaleTags: evalRes.effectiveSelectedPlan.selectionRationaleTags,
    selectionRationaleFreeText: evalRes.effectiveSelectedPlan.selectionRationaleFreeText,
    updatedRegimenText: `${evalRes.fullTreatmentSummary.actionTakenLabelHebrew}: ${evalRes.fullTreatmentSummary.primarySystemicProductAndSchedule}`,
    patientFollowUpInstructions: evalRes.patientInstructionsOutput.structuredBullets,
    patientFollowUpInstructionsFreeText: visit.patientInstructionsFreeText,
    timestampedNotes: visit.physicianNotes
  };
}

// סנכרון מלא של רשומת המטופלת מתוך מערך הביקורים המאוחד (שומר על תאימות 100% למודול H, הדפסות, QR וייצוא)
export function syncRecordFromVisits(record: PatientRecord): PatientRecord {
  const visits = record.visits && record.visits.length > 0 ? record.visits : [createInitialVisit(record.stage1)];
  const baselineVisit = visits[0];

  const enrichedVisits: ClinicalVisit[] = [];
  for (let i = 0; i < visits.length; i++) {
    const v = visits[i];
    const prev = i > 0 ? enrichedVisits[i - 1] : undefined;
    const evalRes = evaluateUnifiedVisit(v, prev, baselineVisit);
    enrichedVisits.push({
      ...v,
      visitNumber: i + 1,
      selectedPlan: v.selectedPlan ? evalRes.effectiveSelectedPlan : v.selectedPlan,
      fullTreatmentSummary: evalRes.fullTreatmentSummary
    });
  }

  const latestVisit = enrichedVisits[enrichedVisits.length - 1];
  const prevToLatest = enrichedVisits.length > 1 ? enrichedVisits[enrichedVisits.length - 2] : undefined;
  const latestEval = evaluateUnifiedVisit(latestVisit, prevToLatest, baselineVisit);

  const legacyFollowUps: LongitudinalVisit[] = [];
  for (let i = 1; i < enrichedVisits.length; i++) {
    legacyFollowUps.push(
      buildLegacyLongitudinalVisit(enrichedVisits[i], enrichedVisits[i - 1], enrichedVisits[0])
    );
  }

  const activeVisit =
    enrichedVisits.find((v) => v.visitId === record.activeVisitId) || latestVisit;

  const derivedActiveStage: 1 | 2 | 3 =
    activeVisit.visitNumber >= 2
      ? 3
      : activeVisit.activeSubStep === 'ASSESSMENT_AND_PLAN'
      ? 2
      : 1;

  return {
    ...record,
    lastUpdated: new Date().toISOString(),
    activeStage: derivedActiveStage,
    stage1: latestEval.effectiveClinicalData,
    stage2: latestEval.stage2Recs,
    selectedPlan: latestVisit.selectedPlan || (enrichedVisits.length > 1 ? latestEval.effectiveSelectedPlan : undefined),
    stage2Notes: enrichedVisits[0].physicianNotes,
    stage3Visits: legacyFollowUps,
    visits: enrichedVisits,
    activeVisitId: activeVisit.visitId,
    viewMode: record.viewMode || 'VISIT_WORKFLOW'
  };
}
