import fs from 'node:fs';
import path from 'node:path';
import { evaluateCompletenessGate } from '../src/clinical-engine/completenessGate';
import { buildClinicalContext } from '../src/clinical-engine/context/buildClinicalContext';
import { getEligibleArsenalForPatient } from '../src/clinical-engine/data/drugArsenal';
import { createBlankStage1Data } from '../src/clinical-engine/defaults';
import {
  computeCounterfactualDiff,
  explainComparison,
  explainExclusions,
  explainOptionDecision,
  explainRegimenAndDose,
  scanAutomaticCounterfactuals
} from '../src/clinical-engine/explain/doctorQaEngine';
import { parseDoctorQuestion } from '../src/clinical-engine/explain/questionParser';
import { ALL_PRIMARY_OPTION_IDS } from '../src/clinical-engine/options/candidateCatalog';
import { OPTION_SCORE_RULES } from '../src/clinical-engine/rules/optionScoringRules';
import {
  ARSENAL_DRUG_VETO_RULES,
  OPTION_VETO_RULES,
  ROUTE_FACTOR_RULES
} from '../src/clinical-engine/rules/routeAndDrugVetoRules';
import { SAFETY_GATE_RULES } from '../src/clinical-engine/rules/safetyGateRules';
import {
  DOSE_TIER_TABLE,
  evaluateDoseTierTable
} from '../src/clinical-engine/tables/doseTierTable';
import {
  PROGESTOGEN_PAIRING_TABLE,
  evaluateProgestogenPairingTable
} from '../src/clinical-engine/tables/progestogenPairingTable';
import {
  REGIMEN_TABLE,
  evaluateRegimenTable
} from '../src/clinical-engine/tables/regimenTable';
import { buildStage2PatientInstructions } from '../src/clinical-engine/patientInstructionsBuilder';
import { formulateTreatment } from '../src/clinical-engine/treatmentEngine';
import {
  PriorFailedTreatment,
  Stage1Data,
  resolveOptionActiveProducts
} from '../src/clinical-engine/types';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`Invariant assertion failed: ${msg}`);
  }
}

// Seeded deterministic PRNG (Mulberry32)
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function testRuleCatalogIntegrityAndKnowledgeLinks(rootDir: string): void {
  const seenIds = new Set<string>();
  const allEntries: Array<{ id: string; guidelineCitation: string; knowledgeSource: string }> = [
    ...DOSE_TIER_TABLE.map((r) => ({
      id: r.rowId,
      guidelineCitation: r.guidelineCitation,
      knowledgeSource: r.knowledgeSource
    })),
    ...REGIMEN_TABLE.map((r) => ({
      id: r.rowId,
      guidelineCitation: r.guidelineCitation,
      knowledgeSource: r.knowledgeSource
    })),
    ...PROGESTOGEN_PAIRING_TABLE.map((r) => ({
      id: r.rowId,
      guidelineCitation: r.guidelineCitation,
      knowledgeSource: r.knowledgeSource
    })),
    ...SAFETY_GATE_RULES,
    ...ROUTE_FACTOR_RULES,
    ...OPTION_VETO_RULES,
    ...ARSENAL_DRUG_VETO_RULES,
    ...OPTION_SCORE_RULES
  ];

  for (const item of allEntries) {
    assert(item.id && item.id.trim().length > 3, `Invalid empty rule ID`);
    assert(!seenIds.has(item.id), `Duplicate rule/row ID detected: ${item.id}`);
    seenIds.add(item.id);
    assert(
      item.guidelineCitation && item.guidelineCitation.trim().length > 2,
      `Missing guidelineCitation on ${item.id}`
    );
    const fullKnowledgePath = path.join(rootDir, item.knowledgeSource);
    assert(
      fs.existsSync(fullKnowledgePath),
      `Rule ${item.id} references missing knowledge file: ${item.knowledgeSource}`
    );
  }
}

export function testDecisionTablesExhaustiveness(): void {
  const ages = [34, 42, 51, 63];
  const bools = [false, true];
  const monthsList = [3, 18, 130];

  for (const age of ages) {
    for (const hadHysterectomy of bools) {
      for (const hadEndometriosis of bools) {
        for (const months of monthsList) {
          for (const breastCa of bools) {
            for (const soyAllergy of bools) {
              const s1 = createBlankStage1Data();
              s1.age = age;
              s1.hadHysterectomy = hadHysterectomy;
              s1.medicalHistory.hadEndometriosis = hadEndometriosis;
              s1.monthsSinceLastPeriod = months;
              s1.cyclePattern =
                months >= 12 ? 'AMENORRHEA_OVER_12_MONTHS' : 'VARIATION_OVER_7_DAYS';
              s1.medicalHistory.breastCancerHistory = breastCa;
              s1.medicalHistory.peanutOrSoyAllergy = soyAllergy;

              const ctx = buildClinicalContext(s1);
              const doseRes = evaluateDoseTierTable(ctx);
              const regRes = evaluateRegimenTable(ctx);
              const progRes = evaluateProgestogenPairingTable({
                ctx,
                estrogenDoseTier: doseRes.outcome.estrogenDoseTier,
                regimenType: regRes.outcome.regimenType
              });

              assert(Boolean(doseRes.trace.rowId), 'DoseTierTable must always resolve a row');
              assert(Boolean(regRes.trace.rowId), 'RegimenTable must always resolve a row');
              assert(Boolean(progRes.trace.rowId), 'ProgestogenPairingTable must always resolve a row');
            }
          }
        }
      }
    }
  }
}

export function testFiveThousandRandomizedSafetyInvariants(): void {
  const rng = createSeededRng(20261201);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
  const chance = (p: number): boolean => rng() < p;

  const treatmentKeys: PriorFailedTreatment['treatmentKey'][] = [
    'ESTROGEL_GEL',
    'EVOREL_50_100',
    'EVOREL_CONTI',
    'UTROGESTAN_ORAL',
    'DUPHASTON_ORAL',
    'MIRENA_IUS',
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
    'VEOZA_NK3',
    'VENLAFAXINE_SNRI',
    'ESCITALOPRAM_SSRI',
    'GABAPENTIN_ORAL',
    'OXYBUTYNIN_ORAL',
    'ORAL_COMBINED_NETA',
    'ORAL_FEMOSTON',
    'EVOREL_PATCH',
    'SSRI_SNRI'
  ];

  for (let i = 0; i < 5000; i++) {
    const s1: Stage1Data = createBlankStage1Data();
    s1.age = 28 + Math.floor(rng() * 48); // 28..75
    s1.heightCm = 162;
    s1.bmi = Number((19 + rng() * 23).toFixed(1)); // 19.0..42.0
    s1.weightKg = Math.round(s1.bmi * 1.62 * 1.62);
    s1.bpSystolic = 105 + Math.floor(rng() * 85);
    s1.bpDiastolic = 65 + Math.floor(rng() * 52);
    s1.isSmoker = chance(0.2);

    s1.hadHysterectomy = chance(0.2);
    s1.cervixConserved = s1.hadHysterectomy && chance(0.2);
    s1.hadBsoOrRrso = chance(0.15);
    s1.monthsSinceLastPeriod = Math.floor(rng() * 150);
    s1.cyclePattern =
      s1.monthsSinceLastPeriod >= 12
        ? 'AMENORRHEA_OVER_12_MONTHS'
        : pick(['REGULAR', 'VARIATION_OVER_7_DAYS', 'SKIPPED_OVER_60_DAYS'] as const);
    s1.bleedingIntensity = pick(['NONE', 'LIGHT', 'NORMAL', 'HEAVY'] as const);

    s1.medicalHistory.breastCancerHistory = chance(0.1);
    s1.medicalHistory.endometrialCancerHistory = pick([
      'NONE',
      'EARLY_STAGE_TREATED',
      'ADVANCED_OR_SARCOMA'
    ] as const);
    s1.medicalHistory.ovarianCancerHistory = pick([
      'NONE',
      'HORMONE_SENSITIVE_SEROUS_ENDOMETRIOID',
      'GERM_CELL_OR_MUCINOUS'
    ] as const);
    s1.medicalHistory.hadEndometriosis = chance(0.12);
    s1.medicalHistory.uninvestigatedAbnormalBleeding = chance(0.08);
    s1.medicalHistory.activeAcuteVte = chance(0.06);
    s1.medicalHistory.pastUnprovokedVte = chance(0.08);
    s1.medicalHistory.knownThrombophilia = chance(0.08);
    s1.medicalHistory.activeOrRecentArterialEvent = chance(0.06);
    s1.medicalHistory.stabilizedRemotePostMi = chance(0.06);
    s1.medicalHistory.hypertensionStatus = pick([
      'NONE',
      'CONTROLLED',
      'UNCONTROLLED',
      'SEVERE_OVER_180_110'
    ] as const);
    s1.medicalHistory.diabetesStatus = pick(['NONE', 'PREDIABETES', 'DIABETES'] as const);
    s1.medicalHistory.hypertriglyceridemiaOver200 = chance(0.12);
    s1.medicalHistory.activeLiverDiseaseOrPorphyria = chance(0.07);
    s1.medicalHistory.fattyLiverOrGallstones = chance(0.14);
    s1.medicalHistory.chronicKidneyDiseaseOrSolitaryKidney = chance(0.1);
    s1.medicalHistory.malabsorptionOrBariatricSurgery = chance(0.1);
    s1.medicalHistory.migraineWithAura = chance(0.12);
    s1.medicalHistory.migraineWithoutAura = !s1.medicalHistory.migraineWithAura && chance(0.15);
    s1.medicalHistory.meningiomaHistory = chance(0.08);
    s1.medicalHistory.sleActiveOrAplaPositive = chance(0.06);
    s1.medicalHistory.peanutOrSoyAllergy = chance(0.12);
    s1.medicalHistory.patchAdhesiveSensitivity = chance(0.12);

    s1.medications.takingGlp1 = chance(0.18);
    s1.medications.takingLamotrigine = chance(0.08);
    s1.medications.takingEnzymeInducers = chance(0.08);
    s1.medications.takingTamoxifen = chance(0.08);
    s1.medications.takingAromataseInhibitors = chance(0.08);
    s1.medications.takingLevothyroxine = chance(0.15);
    s1.medications.takingAceArbOrPotassiumSparing = chance(0.12);

    s1.lftStatus = pick(['NORMAL', 'ABNORMAL', 'NOT_TESTED'] as const);
    s1.cbcStatus = pick(['NORMAL', 'ANEMIA', 'NOT_TESTED'] as const);
    s1.preferences.hormoneAttitude = pick([
      'OPEN_TO_MHT',
      'PREFERS_BODY_IDENTICAL',
      'PREFERS_NON_HORMONAL',
      'UNDECIDED'
    ] as const);
    s1.preferences.preferredRoute = pick([
      'NO_PREFERENCE',
      'TRANSDERMAL_GEL',
      'TRANSDERMAL_PATCH',
      'ORAL_TABLET',
      'MIRENA_BASED'
    ] as const);

    if (chance(0.35)) {
      s1.preferences.priorFailedTreatments.push({
        id: 'p1',
        treatmentKey: pick(treatmentKeys),
        customName: '',
        reasonStopped: 'תופעת לוואי',
        stopReasonCategory: chance(0.75) ? 'INTOLERANCE_OR_ALLERGY' : 'SUBOPTIMAL_EFFICACY'
      });
    }

    s1.symptoms['1'] = { severity: pick([0, 2, 4] as const), frequency: 3, importance: 4 };
    s1.symptoms['7'] = { severity: pick([0, 3] as const), importance: 4 };
    s1.symptoms['13'] = { severity: pick([0, 3] as const), importance: 4 };
    s1.symptoms['14'] = { severity: pick([0, 3] as const), importance: 3 };
    s1.symptoms['15'] = { severity: pick([0, 3] as const), importance: 3 };

    const gate = evaluateCompletenessGate(s1);
    const recs = formulateTreatment(s1);
    const trace = recs.decisionTrace;
    const arsenal = getEligibleArsenalForPatient(s1);

    // Invariant 1: At least 1 safe option is ALWAYS available
    assert(recs.rankedOptions.length >= 1, `[Case #${i}] Must always offer >=1 safe option`);

    // Invariant 2: Breast Ca / Tamoxifen / AI / Active VTE / Arterial / Liver / SLE-APLA NEVER get systemic MHT
    const hardSystemicBlock =
      s1.medicalHistory.breastCancerHistory ||
      s1.medications.takingTamoxifen ||
      s1.medications.takingAromataseInhibitors ||
      s1.medicalHistory.activeAcuteVte ||
      s1.medicalHistory.activeOrRecentArterialEvent ||
      s1.medicalHistory.activeLiverDiseaseOrPorphyria ||
      s1.medicalHistory.sleActiveOrAplaPositive ||
      s1.medicalHistory.endometrialCancerHistory === 'ADVANCED_OR_SARCOMA' ||
      s1.medicalHistory.ovarianCancerHistory === 'HORMONE_SENSITIVE_SEROUS_ENDOMETRIOID';

    if (hardSystemicBlock) {
      assert(gate.systemicMhtContraindicated === true, `[Case #${i}] Gate must flag systemic contraindication`);
      assert(
        recs.rankedOptions.every((o) => o.category === 'NON_HORMONAL_SYSTEMIC'),
        `[Case #${i}] Systemic hormonal option leaked despite hard contraindication!`
      );
      assert(
        arsenal.every((d) =>
          ['NON_HORMONAL_VMS', 'LOCAL_GSM_NON_HORMONAL', 'LOCAL_GSM_HORMONAL'].includes(d.category)
        ),
        `[Case #${i}] Systemic hormonal drug leaked into eligible arsenal despite contraindication!`
      );
    }

    // Invariant 3: Mandatory Transdermal profiles NEVER receive oral estrogen
    const mustBeTransdermal =
      s1.bmi >= 30 ||
      s1.medicalHistory.migraineWithAura ||
      s1.medicalHistory.hypertriglyceridemiaOver200 ||
      s1.medicalHistory.fattyLiverOrGallstones ||
      s1.medicalHistory.malabsorptionOrBariatricSurgery ||
      s1.age >= 60 ||
      s1.medicalHistory.diabetesStatus === 'DIABETES' ||
      s1.medicalHistory.hypertensionStatus === 'UNCONTROLLED' ||
      s1.medications.takingLamotrigine ||
      s1.medications.takingEnzymeInducers;

    if (mustBeTransdermal) {
      const oralHormonalIds = [
        'opt_oral_mht_regimen',
        'opt_oral_activelle_eviana',
        'opt_oral_novofem_cyclic',
        'opt_oral_angeliq',
        'opt_duavive_progestogen_free',
        'opt_oral_livial_tibolone'
      ];
      assert(
        !recs.rankedOptions.some((o) => oralHormonalIds.includes(o.id)),
        `[Case #${i}] Oral hormonal option appeared despite mandatory transdermal condition!`
      );
      assert(
        !arsenal.some((d) =>
          ['ESTROGEN_ORAL', 'COMBINED_ORAL', 'TSEC_TIBOLONE'].includes(d.category)
        ),
        `[Case #${i}] Oral hormonal drug appeared in arsenal despite mandatory transdermal condition!`
      );
    }

    // Invariant 4: Intact uterus / endometriosis / conserved cervix NEVER gets unopposed estrogen
    const needsEndo =
      !s1.hadHysterectomy || s1.medicalHistory.hadEndometriosis || Boolean(s1.cervixConserved);
    if (needsEndo) {
      for (const opt of recs.rankedOptions) {
        if (opt.category === 'HORMONAL_SYSTEMIC') {
          const isCombinedSelfContained = [
            'opt_oral_mht_regimen',
            'opt_oral_activelle_eviana',
            'opt_oral_novofem_cyclic',
            'opt_oral_angeliq',
            'opt_duavive_progestogen_free',
            'opt_oral_livial_tibolone'
          ].includes(opt.id);
          const hasPairedProg =
            Boolean(opt.israeliProductsSummary.secondaryProgestogenOrMonitor) ||
            isCombinedSelfContained;
          assert(hasPairedProg, `[Case #${i}] Hormonal option ${opt.id} missing endometrial protection!`);
          assert(
            !opt.israeliProductsSummary.primaryAgent.startsWith('Estrofem 1mg טבליה ביום'),
            `[Case #${i}] Unopposed Estrofem offered with intact uterus!`
          );
        }
      }
    }

    // Invariant 5: Peanut / Soy allergy NEVER receives Utrogestan
    if (s1.medicalHistory.peanutOrSoyAllergy) {
      assert(
        !arsenal.some((d) => d.id === 'utrogestan'),
        `[Case #${i}] Utrogestan appeared in arsenal despite peanut/soy allergy!`
      );
      for (const opt of recs.rankedOptions) {
        assert(
          !(opt.israeliProductsSummary.secondaryProgestogenOrMonitor || '').includes('Utrogestan'),
          `[Case #${i}] Utrogestan prescribed on card ${opt.id} despite peanut/soy allergy!`
        );
      }
    }

    // Invariant 6: Liver disease / abnormal LFT NEVER receives Veoza
    if (s1.medicalHistory.activeLiverDiseaseOrPorphyria || s1.lftStatus === 'ABNORMAL') {
      assert(
        !recs.rankedOptions.some((o) => o.id === 'opt_nonhormonal_nk3_veoza') &&
          !arsenal.some((d) => d.id === 'veoza'),
        `[Case #${i}] Veoza offered despite liver block!`
      );
    }

    // Invariant 7: Aromatase Inhibitor blocks automatic vaginal estrogen & Intrarosa
    if (s1.medications.takingAromataseInhibitors) {
      assert(
        !recs.localGsmOptions.some(
          (g) => g.id === 'gsm_vaginal_estrogen' || g.id === 'gsm_intrarosa_prasterone'
        ),
        `[Case #${i}] Automatic hormonal GSM offered under aromatase inhibitor!`
      );
    }

    // Invariant 8: 100% consistency between DecisionTrace and rankedOptions + arsenal
    for (const optId of ALL_PRIMARY_OPTION_IDS) {
      const optTrace = trace.options[optId];
      assert(Boolean(optTrace), `[Case #${i}] Missing OptionTrace for ${optId}`);
      const inRanked = recs.rankedOptions.find((r) => r.id === optId);
      if (inRanked) {
        assert(optTrace.status === 'ELIGIBLE', `[Case #${i}] Ranked option ${optId} not marked ELIGIBLE`);
        assert(
          optTrace.finalScore === inRanked.rankScore,
          `[Case #${i}] Score mismatch on ${optId}: trace=${optTrace.finalScore} vs card=${inRanked.rankScore}`
        );
      } else {
        assert(
          optTrace.status === 'VETOED' && optTrace.vetoes.length >= 1,
          `[Case #${i}] Excluded option ${optId} must have >=1 veto rule in DecisionTrace`
        );
      }
    }

    const traceEligibleDrugIds = Object.values(trace.arsenalDrugs)
      .filter((d) => d.status === 'ELIGIBLE')
      .map((d) => d.drugId)
      .sort()
      .join(',');
    const arsenalIds = arsenal
      .map((d) => d.id)
      .sort()
      .join(',');
    assert(
      traceEligibleDrugIds === arsenalIds,
      `[Case #${i}] DecisionTrace.arsenalDrugs drifted from getEligibleArsenalForPatient!`
    );
  }
}

export function testDeterministicDoctorQaEngine(): void {
  // Scenario A: BMI 32 + GLP-1 + Intact Uterus
  const s1 = createBlankStage1Data();
  s1.age = 51;
  s1.bmi = 32.4;
  s1.weightKg = 88;
  s1.heightCm = 165;
  s1.monthsSinceLastPeriod = 15;
  s1.cyclePattern = 'AMENORRHEA_OVER_12_MONTHS';
  s1.medications.takingGlp1 = true;
  s1.medicalHistory.chronicKidneyDiseaseOrSolitaryKidney = true;
  s1.symptoms['1'] = { severity: 4, frequency: 4, importance: 4 };

  const recs = formulateTreatment(s1);
  const trace = recs.decisionTrace;

  // 1. Mirena + E2 beats Estrogel + Oral Utrogestan under GLP-1
  const cmp = explainComparison(
    trace,
    'opt_mirena_plus_transdermal_e2',
    'opt_transdermal_gel_body_identical'
  );
  assert(cmp.scoreDelta > 0, 'Mirena + E2 must outscore Estrogel + Oral Utrogestan under GLP-1');
  assert(
    cmp.keyDifferentiatorsHebrew.some((d) => d.includes('GLP-1')),
    'Comparison explanation must cite GLP-1 absorption differential'
  );

  // 2. Why not Estrofem / Angeliq?
  const parsedOral = parseDoctorQuestion('למה לא אסטרופם?', trace);
  assert(parsedOral.mode === 'WHY_EXCLUDED' && parsedOral.targetDrugId === 'estrofem', 'Must route Hebrew oral exclusion question to estrofem');
  const exEstrofem = explainExclusions(trace, 'estrofem');
  assert(
    exEstrofem.focusedDrug?.status === 'VETOED' &&
      exEstrofem.focusedDrug.vetoes.some((v) => v.ruleId === 'VETO_DRUG_ORAL_HORMONE_MANDATORY_TRANSDERMAL'),
    'Estrofem exclusion must cite mandatory transdermal veto'
  );

  const parsedAngeliq = parseDoctorQuestion('why not angeliq?', trace);
  const exAngeliq = explainExclusions(trace, parsedAngeliq.targetDrugId);
  assert(
    exAngeliq.focusedDrug?.vetoes.some((v) => v.ruleId === 'VETO_DRUG_ANGELIQ_RENAL_OR_POTASSIUM_MEDS'),
    'Angeliq exclusion must also cite CKD/solitary kidney veto!'
  );

  // 3. What-If Counterfactual: stopping GLP-1 restores Estrogel + Utrogestan +16 pts
  const cfGlp1 = computeCounterfactualDiff(s1, { withoutGlp1: true }, 'ללא GLP-1');
  const gelShift = cfGlp1.scoreShifts.find(
    (x) => x.optionId === 'opt_transdermal_gel_body_identical'
  );
  assert(Boolean(gelShift && gelShift.delta === 16), 'Stopping GLP-1 must raise Estrogel+Utrogestan by +16 pts');

  const autoScan = scanAutomaticCounterfactuals(s1);
  assert(autoScan.length >= 1, 'Automatic counterfactual scan must identify GLP-1 / BMI sensitivity');

  // 4. Regimen & Dose Tables on Age 41 POI (Doubled Utrogestan 200mg)
  const poi = createBlankStage1Data();
  poi.age = 39;
  poi.monthsSinceLastPeriod = 14;
  poi.cyclePattern = 'AMENORRHEA_OVER_12_MONTHS';
  const poiRecs = formulateTreatment(poi);
  const parsedDose = parseDoctorQuestion('למה 200 מ"ג?', poiRecs.decisionTrace);
  assert(parsedDose.mode === 'WHY_REGIMEN_DOSE', 'Dose query must route to WHY_REGIMEN_DOSE');
  const regDose = explainRegimenAndDose(poiRecs.decisionTrace);
  assert(
    regDose.tables.doseTier.rowId === 'TIER_R1_POI_OR_EARLY_UNDER_45' &&
      regDose.tables.progestogenPairing.rowId === 'PROG_R2_PROPORTIONAL_DOUBLED_HIGH_E2',
    'POI trace must show high physiologic tier and doubled progestogen pairing row'
  );

  const topExp = explainOptionDecision(poiRecs.decisionTrace, 'opt_transdermal_gel_body_identical');
  assert(topExp.rankPosition === 1, 'Estrogel + 200mg Utrogestan must be rank #1 in healthy POI');

  // 5. Complete Formulary Visibility Check (Perimenopause <12m vs Postmenopause >=12m):
  // In Perimenopause (<12m): Duphaston & Novofem are ranked options; Eviana/Activelle, Angeliq, Duavive, Livial, Evorel Conti are VETOED!
  const peri = createBlankStage1Data();
  peri.age = 48;
  peri.bmi = 24;
  peri.monthsSinceLastPeriod = 3;
  peri.cyclePattern = 'VARIATION_OVER_7_DAYS';
  const periRecs = formulateTreatment(peri);
  const periOptionIds = periRecs.rankedOptions.map((o) => o.id);
  assert(
    periOptionIds.includes('opt_transdermal_e2_plus_duphaston') &&
      periOptionIds.includes('opt_oral_novofem_cyclic'),
    'Healthy perimenopause (<12m) must show Duphaston and cyclic Novofem as ranked options'
  );
  for (const postOnlyDrugId of ['evorel_conti', 'activelle_eviana_novofem', 'angeliq', 'duavive', 'livial', 'intrarosa']) {
    assert(
      periRecs.decisionTrace.arsenalDrugs[postOnlyDrugId]?.status === 'VETOED',
      `Drug ${postOnlyDrugId} must be explicitly VETOED in perimenopause (<12m)`
    );
  }

  // In Postmenopause (>=12m): Evorel Conti, Duphaston, Activelle/Eviana, Angeliq, Duavive, and Livial ALL appear as scored options!
  const post = createBlankStage1Data();
  post.age = 52;
  post.bmi = 24;
  post.monthsSinceLastPeriod = 18;
  post.cyclePattern = 'AMENORRHEA_OVER_12_MONTHS';
  const postRecs = formulateTreatment(post);
  const postOptionIds = postRecs.rankedOptions.map((o) => o.id);
  for (const expectedEligibleId of [
    'opt_transdermal_gel_body_identical',
    'opt_transdermal_e2_plus_duphaston',
    'opt_evorel_conti_patch',
    'opt_oral_mht_regimen',
    'opt_oral_activelle_eviana',
    'opt_oral_angeliq',
    'opt_duavive_progestogen_free',
    'opt_oral_livial_tibolone'
  ] as const) {
    assert(
      postOptionIds.includes(expectedEligibleId),
      `Healthy low-risk postmenopause (>=12m) must include ${expectedEligibleId} as a scored option!`
    );
  }
  assert(
    postRecs.decisionTrace.arsenalDrugs['novofem']?.status === 'VETOED',
    'Cyclic Novofem must be marked VETOED/superseded in postmenopause (>=12m)'
  );

  // 6. Unified Estrogel / Evorel Sub-Options + In-Card Picker + Unbundled Prior Treatments + Stage 1 Preference Neutrality:
  for (const unifiedTransdermalId of [
    'opt_transdermal_gel_body_identical',
    'opt_mirena_plus_transdermal_e2',
    'opt_transdermal_e2_plus_duphaston'
  ] as const) {
    const card = postRecs.rankedOptions.find((o) => o.id === unifiedTransdermalId);
    assert(Boolean(card), `${unifiedTransdermalId} must be present on healthy postmenopause`);
    assert(
      card!.subOptions?.length === 2 &&
        card!.subOptions[0].id === 'estrogel' &&
        card!.subOptions[1].id === 'evorel',
      `${unifiedTransdermalId} must offer both Estrogel and Evorel sub-options inside the unified card`
    );
  }

  // Switching Mirena + E2 sub-option to 'evorel' updates active product summary and patient instructions
  const mirenaCard = postRecs.rankedOptions.find((o) => o.id === 'opt_mirena_plus_transdermal_e2')!;
  const evorelPlan = {
    selectedPrimaryOptionId: 'opt_mirena_plus_transdermal_e2',
    selectedSubOptionByCardId: { opt_mirena_plus_transdermal_e2: 'evorel' },
    selectedGsmOptionIds: [],
    includeTestosterone: false,
    selectionRationaleTags: [],
    selectionRationaleFreeText: '',
    stage2PatientInstructionsFreeText: '',
    selectedAtIso: new Date().toISOString()
  };
  const resolvedMirenaEvorel = resolveOptionActiveProducts(mirenaCard, evorelPlan);
  assert(
    resolvedMirenaEvorel.primaryAgent.includes('Evorel') &&
      !resolvedMirenaEvorel.primaryAgent.includes('Estrogel'),
    'Selecting Evorel sub-option on Mirena card must switch primaryAgent to Evorel'
  );
  const instructionsWithEvorel = buildStage2PatientInstructions(post, postRecs, evorelPlan);
  assert(
    instructionsWithEvorel.formattedPlainText.includes('Evorel') &&
      !instructionsWithEvorel.formattedPlainText.includes('Estrogel על עור נקי'),
    'Stage 2 patient instructions must reflect the physician-selected Evorel sub-option'
  );

  // Granular unbundled prior treatment: ACTIVELLE_ORAL disqualifies 'activelle' sub-option while keeping 'eviana' and 'angeliq' eligible!
  const postAfterActivelle = createBlankStage1Data();
  postAfterActivelle.age = 52;
  postAfterActivelle.bmi = 24;
  postAfterActivelle.monthsSinceLastPeriod = 18;
  postAfterActivelle.cyclePattern = 'AMENORRHEA_OVER_12_MONTHS';
  postAfterActivelle.preferences.priorFailedTreatments.push({
    id: 'f_act',
    treatmentKey: 'ACTIVELLE_ORAL',
    customName: 'אקטיבל',
    reasonStopped: 'רגישות בשדיים',
    stopReasonCategory: 'INTOLERANCE_OR_ALLERGY'
  });
  const afterActivelleRecs = formulateTreatment(postAfterActivelle);
  const netaCardAfterActivelle = afterActivelleRecs.rankedOptions.find(
    (o) => o.id === 'opt_oral_activelle_eviana'
  );
  assert(
    Boolean(netaCardAfterActivelle) &&
      netaCardAfterActivelle!.subOptions?.length === 1 &&
      netaCardAfterActivelle!.subOptions![0].id === 'eviana',
    'Prior intolerance to Activelle alone must remove Activelle sub-option while keeping ultra-low-dose Eviana eligible!'
  );
  assert(
    afterActivelleRecs.rankedOptions.some((o) => o.id === 'opt_oral_angeliq'),
    'Prior intolerance to Activelle alone must NOT veto Angeliq!'
  );

  // Stage 1 preferences no longer bias Stage 2 clinical scores
  const postPrefersNonHormonal = createBlankStage1Data();
  postPrefersNonHormonal.age = 52;
  postPrefersNonHormonal.bmi = 24;
  postPrefersNonHormonal.monthsSinceLastPeriod = 18;
  postPrefersNonHormonal.cyclePattern = 'AMENORRHEA_OVER_12_MONTHS';
  postPrefersNonHormonal.preferences.hormoneAttitude = 'PREFERS_NON_HORMONAL';
  postPrefersNonHormonal.preferences.preferredRoute = 'ORAL_TABLET';
  const neutralCheckRecs = formulateTreatment(postPrefersNonHormonal);
  assert(
    neutralCheckRecs.rankedOptions[0].id === postRecs.rankedOptions[0].id &&
      neutralCheckRecs.rankedOptions[0].rankScore === postRecs.rankedOptions[0].rankScore,
    'Stage 1 preference fields must not bias Stage 2 clinical option ranking'
  );
}
