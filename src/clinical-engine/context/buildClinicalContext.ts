import { evaluateCompletenessGate } from '../completenessGate';
import { checkDrugInteractions } from '../drugInteractions';
import { summarizeSymptoms } from '../imsSymptoms';
import {
  calculateAhaPreventRisk,
  calculateBoneRisk,
  calculateEndometrialRisk,
  calculateVteRisk
} from '../riskCalculators';
import { ClinicalContext } from '../rules/ruleTypes';
import { evaluateContraceptionAndMirena, evaluateSTRAWStage } from '../strawStaging';
import { PriorFailedTreatment, Stage1Data } from '../types';

function findDisqualifyingPriorFailure(
  list: PriorFailedTreatment[],
  keys: PriorFailedTreatment['treatmentKey'][]
): PriorFailedTreatment | undefined {
  return list.find(
    (item) => keys.includes(item.treatmentKey) && item.stopReasonCategory !== 'SUBOPTIMAL_EFFICACY'
  );
}

function findSuboptimalPrior(
  list: PriorFailedTreatment[],
  keys: PriorFailedTreatment['treatmentKey'][]
): PriorFailedTreatment | undefined {
  return list.find(
    (item) => keys.includes(item.treatmentKey) && item.stopReasonCategory === 'SUBOPTIMAL_EFFICACY'
  );
}

export function buildClinicalContext(data: Stage1Data): ClinicalContext {
  const straw = evaluateSTRAWStage(data);
  const contraceptionEval = evaluateContraceptionAndMirena(data);
  const gate = evaluateCompletenessGate(data);
  const vte = calculateVteRisk(data);
  const prevent = calculateAhaPreventRisk(data);
  const endoRisk = calculateEndometrialRisk(data);
  const boneRisk = calculateBoneRisk(data);
  const interactions = checkDrugInteractions(data);
  const sym = summarizeSymptoms(data.symptoms);

  const needsEndometrialProtection =
    !data.hadHysterectomy || data.medicalHistory.hadEndometriosis || Boolean(data.cervixConserved);
  const isPostmenopausalOver1Year =
    data.cyclePattern === 'AMENORRHEA_OVER_12_MONTHS' ||
    data.monthsSinceLastPeriod >= 12 ||
    data.hadBsoOrRrso;

  const mhtBlocked = gate.systemicMhtContraindicated || prevent.mhtTrafficLight === 'RED';
  const meningiomaBlocksProgestogen =
    data.medicalHistory.meningiomaHistory && needsEndometrialProtection;
  const liverBlocked =
    data.medicalHistory.activeLiverDiseaseOrPorphyria || data.lftStatus === 'ABNORMAL';
  const ckdOrAceArb =
    data.medicalHistory.chronicKidneyDiseaseOrSolitaryKidney ||
    data.medications.takingAceArbOrPotassiumSparing;
  const hasBreastCaOrEndocrineTx =
    data.medicalHistory.breastCancerHistory ||
    data.medications.takingTamoxifen ||
    data.medications.takingAromataseInhibitors;

  // Stage 1 preferences are neutralized from automatic score biasing; selection happens manually in Stage 2
  const prefersNonHormonal = false;
  const prefersBodyIdentical = false;

  const priorList = data.preferences.priorFailedTreatments;

  const utrogestanFailed = findDisqualifyingPriorFailure(priorList, ['UTROGESTAN_ORAL']);
  const blocksUtrogestan = data.medicalHistory.peanutOrSoyAllergy || Boolean(utrogestanFailed);
  const duphastonFailed = findDisqualifyingPriorFailure(priorList, ['DUPHASTON_ORAL']);

  const patchFailed = findDisqualifyingPriorFailure(priorList, ['EVOREL_50_100', 'EVOREL_PATCH']);
  const evorelContiFailed = findDisqualifyingPriorFailure(priorList, [
    'EVOREL_CONTI',
    'EVOREL_PATCH'
  ]);
  const patchDisqualified = data.medicalHistory.patchAdhesiveSensitivity || Boolean(patchFailed);
  const evorelContiDisqualified =
    data.medicalHistory.patchAdhesiveSensitivity || Boolean(evorelContiFailed);

  const gelFailed = findDisqualifyingPriorFailure(priorList, ['ESTROGEL_GEL']);
  const bothTransdermalVehiclesDisqualified = Boolean(gelFailed) && patchDisqualified;

  const mirenaFailed = findDisqualifyingPriorFailure(priorList, ['MIRENA_IUS']);

  const estrofemFailed = findDisqualifyingPriorFailure(priorList, ['ESTROFEM_ORAL']);
  const progynovaFailed = findDisqualifyingPriorFailure(priorList, ['PROGYNOVA_ORAL']);
  const femoston110Failed = findDisqualifyingPriorFailure(priorList, [
    'FEMOSTON_1_10',
    'ORAL_FEMOSTON'
  ]);
  const femostonContiFailed = findDisqualifyingPriorFailure(priorList, [
    'FEMOSTON_CONTI',
    'ORAL_FEMOSTON'
  ]);
  const progylutonFailed = findDisqualifyingPriorFailure(priorList, ['PROGYLUTON_ORAL']);

  const oralFemostonFailed = isPostmenopausalOver1Year
    ? femostonContiFailed
    : femoston110Failed;

  const activelleFailed = findDisqualifyingPriorFailure(priorList, [
    'ACTIVELLE_ORAL',
    'ORAL_COMBINED_NETA'
  ]);
  const evianaFailed = findDisqualifyingPriorFailure(priorList, [
    'EVIANA_ORAL',
    'ORAL_COMBINED_NETA'
  ]);
  const novofemFailed = findDisqualifyingPriorFailure(priorList, [
    'NOVOFEM_ORAL',
    'ORAL_COMBINED_NETA'
  ]);
  const oralNetaFailed = isPostmenopausalOver1Year
    ? activelleFailed && evianaFailed
      ? activelleFailed
      : undefined
    : novofemFailed;

  const angeliqFailed = findDisqualifyingPriorFailure(priorList, ['ANGELIQ_ORAL']);
  const duaviveFailed = findDisqualifyingPriorFailure(priorList, ['DUAVIVE_ORAL']);
  const livialFailed = findDisqualifyingPriorFailure(priorList, ['LIVIAL_TIBOLONE']);

  const oralSuboptimal = findSuboptimalPrior(priorList, [
    'ESTROFEM_ORAL',
    'PROGYNOVA_ORAL',
    'FEMOSTON_1_10',
    'FEMOSTON_CONTI',
    'PROGYLUTON_ORAL',
    'ACTIVELLE_ORAL',
    'EVIANA_ORAL',
    'NOVOFEM_ORAL',
    'ANGELIQ_ORAL',
    'DUAVIVE_ORAL',
    'LIVIAL_TIBOLONE',
    'ORAL_COMBINED_NETA',
    'ORAL_FEMOSTON'
  ]);

  const veozaFailed = findDisqualifyingPriorFailure(priorList, ['VEOZA_NK3']);
  const venlafaxineFailed = findDisqualifyingPriorFailure(priorList, [
    'VENLAFAXINE_SNRI',
    'SSRI_SNRI'
  ]);
  const escitalopramFailed = findDisqualifyingPriorFailure(priorList, [
    'ESCITALOPRAM_SSRI',
    'SSRI_SNRI'
  ]);
  const ssriFailed =
    venlafaxineFailed && escitalopramFailed ? venlafaxineFailed : undefined;

  const gabapentinFailed = findDisqualifyingPriorFailure(priorList, ['GABAPENTIN_ORAL']);
  const oxybutyninFailed = findDisqualifyingPriorFailure(priorList, ['OXYBUTYNIN_ORAL']);
  const vagifemFailed = findDisqualifyingPriorFailure(priorList, ['VAGIFEM_LOCAL']);
  const ovestinFailed = findDisqualifyingPriorFailure(priorList, ['OVESTIN_LOCAL']);
  const intrarosaFailed = findDisqualifyingPriorFailure(priorList, ['INTRAROSA_LOCAL']);

  const hardDisqualifiedKeys = new Set(
    priorList
      .filter((f) => f.stopReasonCategory !== 'SUBOPTIMAL_EFFICACY')
      .map((f) => f.treatmentKey)
  );

  return {
    data,
    straw,
    contraceptionEval,
    gate,
    vte,
    prevent,
    endoRisk,
    boneRisk,
    interactions,
    sym,
    needsEndometrialProtection,
    isPostmenopausalOver1Year,
    mhtBlocked,
    meningiomaBlocksProgestogen,
    liverBlocked,
    ckdOrAceArb,
    hasBreastCaOrEndocrineTx,
    prefersNonHormonal,
    prefersBodyIdentical,
    utrogestanFailed,
    blocksUtrogestan,
    duphastonFailed,
    patchFailed,
    evorelContiFailed,
    patchDisqualified,
    evorelContiDisqualified,
    gelFailed,
    bothTransdermalVehiclesDisqualified,
    mirenaFailed,
    estrofemFailed,
    progynovaFailed,
    femoston110Failed,
    femostonContiFailed,
    progylutonFailed,
    oralFemostonFailed,
    activelleFailed,
    evianaFailed,
    novofemFailed,
    oralNetaFailed,
    angeliqFailed,
    duaviveFailed,
    livialFailed,
    oralSuboptimal,
    veozaFailed,
    venlafaxineFailed,
    escitalopramFailed,
    ssriFailed,
    gabapentinFailed,
    oxybutyninFailed,
    vagifemFailed,
    ovestinFailed,
    intrarosaFailed,
    hardDisqualifiedKeys
  };
}
