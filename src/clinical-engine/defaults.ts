import { createEmptySymptomsMap } from './imsSymptoms';
import {
  ContraceptionData,
  FamilyHistoryData,
  MedicalHistoryHierarchical,
  MedicationHistoryHierarchical,
  PatientPreferencesData,
  PatientRecord,
  PreventCalculatorInputs,
  Stage1Data
} from './types';

export function createEmptyMedicalHistory(): MedicalHistoryHierarchical {
  return {
    hasMalignancyOrBreastHistory: false,
    breastCancerHistory: false,
    breastCancerReceptor: 'UNKNOWN',
    dcisOrAtypicalHyperplasia: false,
    benignBreastBiopsyNoAtypia: false,
    endometrialCancerHistory: 'NONE',
    ovarianCancerHistory: 'NONE',
    cervicalOrColorectalCancer: false,
    malignancyNotes: '',

    hasGynecologicalOrObstetricHistory: false,
    uninvestigatedAbnormalBleeding: false,
    hadEndometriosis: false,
    hasFibroidsOrAdenomyosis: false,
    endometrialHyperplasiaHistory: 'NONE',
    hasPcosOrChronicAnovulation: false,
    hasPmsPmddOrPostpartumDepression: false,
    hadPreeclampsia: false,
    hadGestationalHtn: false,
    hadGestationalDiabetes: false,
    hadPretermDelivery: false,
    gynecologicalNotes: '',

    hasCoagulationOrVteHistory: false,
    activeAcuteVte: false,
    pastUnprovokedVte: false,
    pastProvokedVte: false,
    knownThrombophilia: false,
    thrombophiliaDetails: '',
    superficialThrombophlebitisOrVaricose: false,
    coagulationNotes: '',

    hasCardiovascularOrMetabolicHistory: false,
    activeOrRecentArterialEvent: false,
    stabilizedRemotePostMi: false,
    hypertensionStatus: 'NONE',
    diabetesStatus: 'NONE',
    dyslipidemia: false,
    hypertriglyceridemiaOver200: false,
    cardiovascularNotes: '',

    hasHepaticRenalGiHistory: false,
    activeLiverDiseaseOrPorphyria: false,
    fattyLiverOrGallstones: false,
    chronicKidneyDiseaseOrSolitaryKidney: false,
    malabsorptionOrBariatricSurgery: false,
    hepaticRenalGiNotes: '',

    hasNeurologicalHistory: false,
    migraineWithAura: false,
    migraineWithoutAura: false,
    epilepsy: false,
    meningiomaHistory: false,
    neurologicalNotes: '',

    hasEndocrineBoneAutoimmuneHistory: false,
    thyroidDisorder: 'NONE',
    osteoporosisOrFragilityFracture: false,
    osteopenia: false,
    autoimmuneDiseaseRaIbdSle: false,
    sleActiveOrAplaPositive: false,
    endocrineBoneNotes: '',

    hasAllergiesOrSensitivities: false,
    peanutOrSoyAllergy: false,
    patchAdhesiveSensitivity: false,
    otherDrugAllergies: '',

    otherBackgroundConditionsFreeText: ''
  };
}

export function createEmptyMedicationHistory(): MedicationHistoryHierarchical {
  return {
    hasGlp1OrMetabolicMeds: false,
    takingGlp1: false,
    glp1DrugDetails: '',
    glp1RecentInitOrDoseEscalation: false,
    takingMetforminOrInsulinOrSglt2: false,

    hasNeuroAntiepilepticMeds: false,
    takingLamotrigine: false,
    takingEnzymeInducers: false,
    enzymeInducerDetails: '',

    hasOncologicEndocrineMeds: false,
    takingTamoxifen: false,
    takingAromataseInhibitors: false,
    takingGnrhAgonists: false,

    hasThyroidOrSteroidMeds: false,
    takingLevothyroxine: false,
    recentTshLevel: undefined,
    takingSystemicCorticosteroids: false,

    hasCardioRenalAnticoagMeds: false,
    takingAntihypertensives: false,
    takingAceArbOrPotassiumSparing: false,
    takingStatins: false,
    takingTherapeuticAnticoagulants: false,
    takingAntiplatelets: false,

    hasPsychSleepPainMeds: false,
    takingSsriOrSnri: false,
    takingCyp2d6InhibitorParoxetineFluoxetine: false,
    takingGabapentinOrPregabalin: false,
    takingSleepMedsOrBenzos: false,

    otherMedicationsAndSupplementsFreeText: ''
  };
}

export function createEmptyContraception(): ContraceptionData {
  return {
    currentMethod: 'NONE',
    mirenaInsertionDate: '',
    needsContraceptionCounseling: false,
    sexuallyActiveWithPregnancyRisk: false,
    notes: ''
  };
}

export function createEmptyFamilyHistory(): FamilyHistoryData {
  return {
    familyBreastOrOvarianCancer: false,
    familyCancerFirstDegreeUnder50OrMultiple: false,
    familyCancerDetails: '',
    familyEndometrialOrColorectalCancer: false,
    brcaStatus: 'NOT_TESTED',
    lynchSyndrome: false,
    familyPrematureCvd: false,
    familyVteOrThrombophilia: false,
    familyOsteoporosisOrHipFracture: false,
    familyDiabetes: false,
    familyMenopauseAge: undefined,
    notes: ''
  };
}

export function createEmptyPreferences(): PatientPreferencesData {
  return {
    hormoneAttitude: 'UNDECIDED',
    preferredRoute: 'NO_PREFERENCE',
    bleedingPreference: 'NO_PREFERENCE',
    priorFailedTreatments: [],
    notes: ''
  };
}

export function createEmptyPreventInputs(): PreventCalculatorInputs {
  return {
    isManuallyExpanded: false,
    totalCholesterolMgDl: undefined,
    hdlCholesterolMgDl: undefined,
    ldlCholesterolMgDl: undefined,
    triglyceridesMgDl: undefined,
    egfrMlMin: undefined,
    serumCreatinineMgDl: undefined,
    hba1cPercent: undefined,
    uacrMgG: undefined
  };
}

// תיק ריק לחלוטין ללא שום שדה ממולא מראש – מופעל בעת לחיצה על "חדשה" (איפוס תיק מטופלת)
export function createBlankStage1Data(): Stage1Data {
  return {
    patientId: '',
    fullName: '',
    age: 0,
    occupation: '',
    ethnicity: 'OTHER',
    weightKg: 0,
    heightCm: 0,
    bmi: 0,
    bpSystolic: 0,
    bpDiastolic: 0,
    isSmoker: false,
    alcoholUnitsPerWeek: 0,
    nutritionQuality: 'AVERAGE',
    exerciseRegular: false,
    demographicsLifestyleNotes: '',

    gravida: 0,
    para: 0,
    abortions: 0,
    menarcheAge: 0,
    hadHysterectomy: false,
    cervixConserved: false,
    hadBsoOrRrso: false,
    rrsoAge: undefined,
    lastPeriodDate: '',
    cyclePattern: 'REGULAR',
    bleedingIntensity: 'NONE',
    monthsSinceLastPeriod: 0,
    yearsOnSequentialHrt: undefined,
    contraception: createEmptyContraception(),
    menstrualStageNotes: '',

    symptoms: createEmptySymptomsMap(),
    symptomsFreeTextNotes: '',

    medicalHistory: createEmptyMedicalHistory(),
    medications: createEmptyMedicationHistory(),
    familyHistory: createEmptyFamilyHistory(),
    preventInputs: createEmptyPreventInputs(),
    preferences: createEmptyPreferences(),

    mammographyStatus: 'NOT_PERFORMED',
    lastMammographyDate: '',
    papHpvStatus: 'NOT_PERFORMED',
    lastPapDate: '',
    cbcStatus: 'NOT_TESTED',
    hemoglobinValue: undefined,
    ferritinValue: undefined,
    glucoseLipidsStatus: 'NOT_TESTED',
    lftStatus: 'NOT_TESTED',
    dxaStatus: 'NOT_PERFORMED',
    fitColorectalStatus: 'NOT_PERFORMED',
    fshLevel: undefined,
    estradiolSerumLevel: undefined,
    screeningLabsNotes: '',

    stage1PatientInstructionsFreeText: ''
  };
}

export function createDefaultDemoStage1Data(): Stage1Data {
  const base = createBlankStage1Data();
  const symptoms = createEmptySymptomsMap();
  symptoms['1'] = { severity: 3, frequency: 3, importance: 4 }; // גלי חום והזעות
  symptoms['6'] = { severity: 2, importance: 3 };               // Brain Fog
  symptoms['7'] = { severity: 3, importance: 4 };               // הפרעות שינה
  symptoms['15'] = { severity: 2, importance: 3 };              // יובש נרתיקי GSM
  symptoms['17'] = { severity: 2, importance: 3 };              // תפוקה בעבודה

  return {
    ...base,
    patientId: '12345678',
    fullName: 'שרה כהן (תיק הדגמה)',
    age: 52,
    occupation: 'הוראה',
    ethnicity: 'ASHKENAZI',
    weightKg: 74,
    heightCm: 164,
    bmi: 27.5,
    bpSystolic: 128,
    bpDiastolic: 82,
    nutritionQuality: 'HEALTHY',
    exerciseRegular: true,
    gravida: 3,
    para: 3,
    menarcheAge: 13,
    lastPeriodDate: '2026-06-15',
    cyclePattern: 'SKIPPED_OVER_60_DAYS',
    bleedingIntensity: 'NORMAL',
    monthsSinceLastPeriod: 5,
    contraception: {
      ...base.contraception,
      sexuallyActiveWithPregnancyRisk: true
    },
    symptoms,
    medicalHistory: {
      ...base.medicalHistory,
      hasGynecologicalOrObstetricHistory: true,
      hasPmsPmddOrPostpartumDepression: true
    },
    familyHistory: {
      ...base.familyHistory,
      brcaStatus: 'NEGATIVE',
      familyOsteoporosisOrHipFracture: true,
      familyMenopauseAge: 51
    },
    preventInputs: {
      ...base.preventInputs,
      totalCholesterolMgDl: 205,
      hdlCholesterolMgDl: 54,
      egfrMlMin: 92
    },
    preferences: {
      ...base.preferences,
      hormoneAttitude: 'PREFERS_BODY_IDENTICAL',
      preferredRoute: 'NO_PREFERENCE'
    },
    mammographyStatus: 'UP_TO_DATE_NORMAL',
    lastMammographyDate: '2026-03-10',
    papHpvStatus: 'UP_TO_DATE_NORMAL',
    lastPapDate: '2025-05-12',
    cbcStatus: 'NORMAL',
    glucoseLipidsStatus: 'NORMAL',
    lftStatus: 'NORMAL',
    fitColorectalStatus: 'UP_TO_DATE_NORMAL',
    dxaStatus: 'OSTEOPENIA'
  };
}

export function normalizeStage1Data(s1RawInput: any): Stage1Data {
  const blankS1 = createBlankStage1Data();
  const s1Raw = s1RawInput && typeof s1RawInput === 'object' ? s1RawInput : {};

  const mergedSymptoms = createEmptySymptomsMap();
  if (s1Raw.symptoms && typeof s1Raw.symptoms === 'object') {
    for (const key of Object.keys(mergedSymptoms)) {
      if (s1Raw.symptoms[key]) {
        mergedSymptoms[key] = {
          ...mergedSymptoms[key],
          ...s1Raw.symptoms[key]
        };
      }
    }
  }

  const medicalHistory: MedicalHistoryHierarchical = {
    ...blankS1.medicalHistory,
    ...(s1Raw.medicalHistory || {})
  };

  const medications: MedicationHistoryHierarchical = {
    ...blankS1.medications,
    ...(s1Raw.medications || {})
  };

  const familyHistory: FamilyHistoryData = {
    ...blankS1.familyHistory,
    ...(s1Raw.familyHistory || {})
  };

  const validEthnicities = ['ASHKENAZI', 'SEPHARDIC_MIZRAHI', 'ETHIOPIAN', 'ARAB', 'MIXED_ASHKENAZI', 'OTHER'];
  let ethnicity = s1Raw.ethnicity;
  if (!validEthnicities.includes(ethnicity)) {
    ethnicity = String(s1Raw.ethnicity || '').includes('אשכנז') ? 'ASHKENAZI' : 'OTHER';
  }

  const rawContraMethod = s1Raw.contraception?.currentMethod;
  const normalizedContraMethod =
    rawContraMethod === 'POP_SLYND_CERAZETTE'
      ? 'POP_CERAZETTE'
      : rawContraMethod || blankS1.contraception.currentMethod;

  const normalizedPriorFailed = Array.isArray(s1Raw.preferences?.priorFailedTreatments)
    ? s1Raw.preferences.priorFailedTreatments.map((f: any) => ({
        ...f,
        treatmentKey: f?.treatmentKey === 'ESTROGEL_SANDRENA' ? 'ESTROGEL_GEL' : f?.treatmentKey
      }))
    : [];

  return {
    ...blankS1,
    ...s1Raw,
    ethnicity,
    hadBsoOrRrso: Boolean(s1Raw.hadBsoOrRrso ?? s1Raw.hadRrso ?? false),
    symptoms: mergedSymptoms,
    contraception: {
      ...blankS1.contraception,
      ...(s1Raw.contraception || {}),
      currentMethod: normalizedContraMethod
    },
    medicalHistory,
    medications,
    familyHistory,
    preventInputs: {
      ...blankS1.preventInputs,
      ...(s1Raw.preventInputs || {})
    },
    preferences: {
      ...blankS1.preferences,
      ...(s1Raw.preferences || {}),
      priorFailedTreatments: normalizedPriorFailed
    },
    stage1PatientInstructionsFreeText: s1Raw.stage1PatientInstructionsFreeText || ''
  };
}

export function createInitialRecord(blank = false): PatientRecord {
  const s1 = blank ? createBlankStage1Data() : createDefaultDemoStage1Data();
  const firstVisitId = `visit_1_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const today = new Date().toISOString().slice(0, 10);

  return {
    version: '2.3.0',
    recordSessionId: `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    lastUpdated: new Date().toISOString(),
    activeStage: 1,
    stage1: s1,
    stage2: undefined,
    selectedPlan: undefined,
    stage2Notes: [],
    stage3Visits: [],
    visits: [
      {
        visitId: firstVisitId,
        visitNumber: 1,
        visitDate: today,
        visitLabel: 'ביקור #1 (ראשוני)',
        activeSubStep: 'DATA_COLLECTION',
        clinicalData: JSON.parse(JSON.stringify(s1)),
        patientUncertainFields: [],
        patientAdditionalQuestions: '',
        followUpContext: undefined,
        selectedPlan: undefined,
        patientInstructionsFreeText: '',
        physicianNotes: []
      }
    ],
    activeVisitId: firstVisitId,
    viewMode: 'VISIT_WORKFLOW'
  };
}

function normalizePrimaryOptionId(id?: string): string {
  if (!id) return '';
  if (id === 'opt_nonhormonal_nk3_veoza_lynkuet') return 'opt_nonhormonal_nk3_veoza';
  if (id === 'fu_continue_opt_nonhormonal_nk3_veoza_lynkuet') return 'fu_continue_opt_nonhormonal_nk3_veoza';
  return id;
}

function normalizeSelectedPlanObj(rawPlan: any): PatientRecord['selectedPlan'] {
  if (!rawPlan || typeof rawPlan !== 'object') return undefined;
  const rawGsmIds = Array.isArray(rawPlan.selectedGsmOptionIds)
    ? rawPlan.selectedGsmOptionIds
    : rawPlan.selectedGsmOptionId
    ? [rawPlan.selectedGsmOptionId]
    : [];
  const gsmIds = rawGsmIds.filter((id: string) => id !== 'gsm_ospemifene_oral');
  return {
    selectedPrimaryOptionId: normalizePrimaryOptionId(rawPlan.selectedPrimaryOptionId),
    selectedGsmOptionIds: gsmIds,
    selectedComplementaryIds: Array.isArray(rawPlan.selectedComplementaryIds)
      ? rawPlan.selectedComplementaryIds
      : undefined,
    includeTestosterone: Boolean(rawPlan.includeTestosterone),
    selectionRationaleTags: Array.isArray(rawPlan.selectionRationaleTags)
      ? rawPlan.selectionRationaleTags
      : [],
    selectionRationaleFreeText: rawPlan.selectionRationaleFreeText || '',
    stage2PatientInstructionsFreeText: rawPlan.stage2PatientInstructionsFreeText || '',
    selectedAtIso: rawPlan.selectedAtIso || new Date().toISOString(),
    customRegimenOverrideText: rawPlan.customRegimenOverrideText
  };
}

// נרמול ושדרוג אוטומטי מתיקים ישנים ב-localStorage או קובצי JSON/QR למודל יומן הביקורים המאוחד
export function normalizePatientRecord(raw: any): PatientRecord {
  if (!raw || typeof raw !== 'object') {
    return createInitialRecord(false);
  }

  const stage1 = normalizeStage1Data(raw.stage1);
  const normalizedSelectedPlan = normalizeSelectedPlanObj(raw.selectedPlan);
  const stage2Notes = Array.isArray(raw.stage2Notes) ? raw.stage2Notes : [];

  const legacyStage3Visits = Array.isArray(raw.stage3Visits)
    ? raw.stage3Visits.map((v: any) => ({
        visitId: v.visitId || `visit_${Date.now()}`,
        visitDate: v.visitDate || new Date().toISOString().slice(0, 10),
        timepointLabel: v.timepointLabel || '3_MONTHS',
        monthsSinceStart: Number(v.monthsSinceStart ?? 3),
        evaluatedOptionId: v.evaluatedOptionId,
        currentRegimenSummary: v.currentRegimenSummary || '',
        followUpSymptoms: v.followUpSymptoms || createEmptySymptomsMap(),
        symptomSummaryDeltaText: v.symptomSummaryDeltaText || '',
        medicalBackgroundChecked: Boolean(v.medicalBackgroundChecked ?? true),
        medicalBackgroundChanged: Boolean(v.medicalBackgroundChanged ?? false),
        backgroundChangeDetails: v.backgroundChangeDetails || '',
        updatedBpSystolic: v.updatedBpSystolic,
        updatedBpDiastolic: v.updatedBpDiastolic,
        updatedWeightKg: v.updatedWeightKg,
        updatedBmi: v.updatedBmi,
        newlyStartedGlp1: Boolean(v.newlyStartedGlp1),
        newlyStartedInteractingMed: v.newlyStartedInteractingMed || '',
        newContraindicationEmerged: Boolean(v.newContraindicationEmerged),
        veozaAltAstNormal: v.veozaAltAstNormal || 'NOT_APPLICABLE',
        reportedSideEffectIds: Array.isArray(v.reportedSideEffectIds) ? v.reportedSideEffectIds : [],
        sideEffectsFreeText: v.sideEffectsFreeText || '',
        hasNewBleeding: Boolean(v.hasNewBleeding),
        isBleedingHeavyOrProlonged: Boolean(v.isBleedingHeavyOrProlonged),
        hasRecentDoseChangeIn3Months: Boolean(v.hasRecentDoseChangeIn3Months),
        tvsThicknessMm: v.tvsThicknessMm,
        stoppedHrt4WeeksAgoAndResolved: v.stoppedHrt4WeeksAgoAndResolved,
        bmsEndometrialOverrides: v.bmsEndometrialOverrides,
        urgentTvsIndicated: Boolean(v.urgentTvsIndicated),
        biopsyIndicated: v.biopsyIndicated,
        tvsReason: v.tvsReason,
        sideEffectActionPlan: Array.isArray(v.sideEffectActionPlan) ? v.sideEffectActionPlan : [],
        medicationAction: v.medicationAction || 'CONTINUE_SAME',
        selectedFollowUpOptionId: v.selectedFollowUpOptionId,
        switchedToOptionId: v.switchedToOptionId,
        selectedGsmOptionIds: Array.isArray(v.selectedGsmOptionIds) ? v.selectedGsmOptionIds : [],
        selectedComplementaryIds: Array.isArray(v.selectedComplementaryIds)
          ? v.selectedComplementaryIds
          : undefined,
        includeTestosterone: Boolean(v.includeTestosterone),
        selectionRationaleTags: Array.isArray(v.selectionRationaleTags) ? v.selectionRationaleTags : [],
        selectionRationaleFreeText: v.selectionRationaleFreeText || '',
        updatedRegimenText: v.updatedRegimenText || '',
        cessationPlan: v.cessationPlan,
        patientFollowUpInstructions: Array.isArray(v.patientFollowUpInstructions)
          ? v.patientFollowUpInstructions
          : [],
        patientFollowUpInstructionsFreeText: v.patientFollowUpInstructionsFreeText || '',
        timestampedNotes: Array.isArray(v.timestampedNotes) ? v.timestampedNotes : []
      }))
    : [];

  // בנייה או נרמול של מערך visits המאוחד
  let normalizedVisits: NonNullable<PatientRecord['visits']>;
  if (Array.isArray(raw.visits) && raw.visits.length > 0) {
    normalizedVisits = raw.visits.map((v: any, idx: number) => ({
      visitId: v.visitId || `visit_${idx + 1}_${Date.now()}`,
      visitNumber: idx + 1,
      visitDate: v.visitDate || new Date().toISOString().slice(0, 10),
      visitLabel: v.visitLabel || (idx === 0 ? 'ביקור #1 (ראשוני)' : `ביקור #${idx + 1} (מעקב)`),
      activeSubStep: v.activeSubStep === 'ASSESSMENT_AND_PLAN' ? 'ASSESSMENT_AND_PLAN' : 'DATA_COLLECTION',
      clinicalData: normalizeStage1Data(v.clinicalData || raw.stage1),
      patientUncertainFields: Array.isArray(v.patientUncertainFields) ? v.patientUncertainFields : [],
      patientAdditionalQuestions: v.patientAdditionalQuestions || '',
      followUpContext:
        idx === 0 && !v.followUpContext
          ? undefined
          : v.followUpContext
          ? {
              monthsSincePreviousVisit: Number(v.followUpContext.monthsSincePreviousVisit ?? 3),
              monthsSinceTreatmentStart: Number(v.followUpContext.monthsSinceTreatmentStart ?? idx * 3),
              manuallyMarkedChangedDomains: Array.isArray(
                v.followUpContext.manuallyMarkedChangedDomains
              )
                ? v.followUpContext.manuallyMarkedChangedDomains
                : [],
              changeSummaryNotes: v.followUpContext.changeSummaryNotes || '',
              reportedSideEffectIds: Array.isArray(v.followUpContext.reportedSideEffectIds)
                ? v.followUpContext.reportedSideEffectIds
                : [],
              sideEffectsFreeText: v.followUpContext.sideEffectsFreeText || '',
              veozaAltAstNormal: v.followUpContext.veozaAltAstNormal || 'NOT_APPLICABLE',
              hasNewBleeding: Boolean(v.followUpContext.hasNewBleeding),
              isBleedingHeavyOrProlonged: Boolean(v.followUpContext.isBleedingHeavyOrProlonged),
              hasRecentDoseChangeIn3Months: Boolean(v.followUpContext.hasRecentDoseChangeIn3Months),
              tvsThicknessMm: v.followUpContext.tvsThicknessMm,
              stoppedHrt4WeeksAgoAndResolved: v.followUpContext.stoppedHrt4WeeksAgoAndResolved,
              bmsEndometrialOverrides: v.followUpContext.bmsEndometrialOverrides || {}
            }
          : undefined,
      selectedFollowUpOptionCardId: v.selectedFollowUpOptionCardId,
      followUpMedicationAction: v.followUpMedicationAction,
      selectedPlan: normalizeSelectedPlanObj(v.selectedPlan),
      fullTreatmentSummary: v.fullTreatmentSummary,
      patientInstructionsFreeText: v.patientInstructionsFreeText || '',
      physicianNotes: Array.isArray(v.physicianNotes) ? v.physicianNotes : []
    }));
  } else {
    // שדרוג תיק ישן (ללא visits) ליומן ביקורים מלא: ביקור #1 + כל ביקורי stage3Visits
    const v1Id = `visit_1_migrated`;
    const visit1: NonNullable<PatientRecord['visits']>[number] = {
      visitId: v1Id,
      visitNumber: 1,
      visitDate: (raw.lastUpdated || new Date().toISOString()).slice(0, 10),
      visitLabel: 'ביקור #1 (ראשוני)',
      activeSubStep: raw.activeStage >= 2 || normalizedSelectedPlan ? 'ASSESSMENT_AND_PLAN' : 'DATA_COLLECTION',
      clinicalData: JSON.parse(JSON.stringify(stage1)),
      patientUncertainFields: [],
      patientAdditionalQuestions: '',
      followUpContext: undefined,
      selectedPlan: normalizedSelectedPlan,
      patientInstructionsFreeText:
        normalizedSelectedPlan?.stage2PatientInstructionsFreeText ||
        stage1.stage1PatientInstructionsFreeText ||
        '',
      physicianNotes: stage2Notes
    };

    normalizedVisits = [visit1];
    let prevData = JSON.parse(JSON.stringify(stage1)) as Stage1Data;

    legacyStage3Visits.forEach((lv: any, idx: number) => {
      const nextData: Stage1Data = JSON.parse(JSON.stringify(prevData));
      nextData.symptoms = normalizeStage1Data({ symptoms: lv.followUpSymptoms }).symptoms;
      if (lv.updatedWeightKg) nextData.weightKg = lv.updatedWeightKg;
      if (lv.updatedBmi) nextData.bmi = lv.updatedBmi;
      if (lv.updatedBpSystolic) nextData.bpSystolic = lv.updatedBpSystolic;
      if (lv.updatedBpDiastolic) nextData.bpDiastolic = lv.updatedBpDiastolic;
      if (lv.newlyStartedGlp1) {
        nextData.medications.hasGlp1OrMetabolicMeds = true;
        nextData.medications.takingGlp1 = true;
      }

      normalizedVisits.push({
        visitId: lv.visitId || `visit_${idx + 2}_migrated`,
        visitNumber: idx + 2,
        visitDate: lv.visitDate,
        visitLabel: `ביקור #${idx + 2} (מעקב)`,
        activeSubStep: 'ASSESSMENT_AND_PLAN',
        clinicalData: nextData,
        followUpContext: {
          monthsSincePreviousVisit: 3,
          monthsSinceTreatmentStart: lv.monthsSinceStart || (idx + 1) * 3,
          manuallyMarkedChangedDomains: lv.medicalBackgroundChanged ? ['MEDICAL_HISTORY'] : [],
          changeSummaryNotes: lv.backgroundChangeDetails || '',
          reportedSideEffectIds: lv.reportedSideEffectIds || [],
          sideEffectsFreeText: lv.sideEffectsFreeText || '',
          veozaAltAstNormal: lv.veozaAltAstNormal || 'NOT_APPLICABLE',
          hasNewBleeding: Boolean(lv.hasNewBleeding),
          isBleedingHeavyOrProlonged: Boolean(lv.isBleedingHeavyOrProlonged),
          hasRecentDoseChangeIn3Months: Boolean(lv.hasRecentDoseChangeIn3Months),
          tvsThicknessMm: lv.tvsThicknessMm,
          stoppedHrt4WeeksAgoAndResolved: lv.stoppedHrt4WeeksAgoAndResolved,
          bmsEndometrialOverrides: lv.bmsEndometrialOverrides || {}
        },
        selectedFollowUpOptionCardId: lv.selectedFollowUpOptionId,
        followUpMedicationAction: lv.medicationAction,
        selectedPlan: {
          selectedPrimaryOptionId:
            lv.switchedToOptionId || normalizedSelectedPlan?.selectedPrimaryOptionId || '',
          selectedGsmOptionIds:
            lv.selectedGsmOptionIds || normalizedSelectedPlan?.selectedGsmOptionIds || [],
          selectedComplementaryIds:
            lv.selectedComplementaryIds || normalizedSelectedPlan?.selectedComplementaryIds,
          includeTestosterone: Boolean(lv.includeTestosterone),
          selectionRationaleTags: lv.selectionRationaleTags || [],
          selectionRationaleFreeText: lv.selectionRationaleFreeText || '',
          stage2PatientInstructionsFreeText: lv.patientFollowUpInstructionsFreeText || '',
          selectedAtIso: new Date().toISOString()
        },
        patientInstructionsFreeText: lv.patientFollowUpInstructionsFreeText || '',
        physicianNotes: lv.timestampedNotes || []
      });
      prevData = nextData;
    });
  }

  const activeVisitId =
    raw.activeVisitId && normalizedVisits.some((v) => v.visitId === raw.activeVisitId)
      ? raw.activeVisitId
      : normalizedVisits[normalizedVisits.length - 1].visitId;

  return {
    version: '2.2.0',
    recordSessionId: raw.recordSessionId || `session_${Date.now()}`,
    lastUpdated: raw.lastUpdated || new Date().toISOString(),
    activeStage: raw.activeStage === 2 || raw.activeStage === 3 ? raw.activeStage : 1,
    stage1,
    stage2: raw.stage2?.localGsmOptions ? raw.stage2 : undefined,
    selectedPlan: normalizedSelectedPlan,
    stage2Notes,
    stage3Visits: legacyStage3Visits,
    visits: normalizedVisits,
    activeVisitId,
    viewMode: raw.viewMode === 'LONGITUDINAL_JOURNAL' ? 'LONGITUDINAL_JOURNAL' : 'VISIT_WORKFLOW'
  };
}
