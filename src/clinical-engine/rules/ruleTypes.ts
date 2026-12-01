import { IsraeliDrugItem } from '../data/drugArsenal';
import { DrugInteractionAlert } from '../drugInteractions';
import {
  FactSnapshot,
  PrimaryOptionId,
  VetoDomain
} from '../explain/traceTypes';
import { summarizeSymptoms } from '../imsSymptoms';
import {
  BoneRiskAssessment,
  VteRiskAssessment
} from '../riskCalculators';
import {
  evaluateContraceptionAndMirena,
  evaluateSTRAWStage
} from '../strawStaging';
import {
  CompletenessGateResult,
  EndometrialRiskAssessment,
  EstrogenDoseTier,
  PreventRiskResult,
  PriorFailedTreatment,
  RegimenType,
  RoutePreference,
  Stage1Data
} from '../types';

export interface ClinicalContext {
  data: Stage1Data;
  straw: ReturnType<typeof evaluateSTRAWStage>;
  contraceptionEval: ReturnType<typeof evaluateContraceptionAndMirena>;
  gate: CompletenessGateResult;
  vte: VteRiskAssessment;
  prevent: PreventRiskResult;
  endoRisk: EndometrialRiskAssessment;
  boneRisk: BoneRiskAssessment;
  interactions: DrugInteractionAlert[];
  sym: ReturnType<typeof summarizeSymptoms>;

  // Derived canonical flags computed once
  needsEndometrialProtection: boolean;
  isPostmenopausalOver1Year: boolean;
  mhtBlocked: boolean;
  meningiomaBlocksProgestogen: boolean;
  liverBlocked: boolean;
  ckdOrAceArb: boolean;
  hasBreastCaOrEndocrineTx: boolean;
  prefersNonHormonal: boolean;
  prefersBodyIdentical: boolean;

  // Prior failure / suboptimal lookups (per individual medication)
  utrogestanFailed?: PriorFailedTreatment;
  blocksUtrogestan: boolean;
  duphastonFailed?: PriorFailedTreatment;
  patchFailed?: PriorFailedTreatment;
  evorelContiFailed?: PriorFailedTreatment;
  patchDisqualified: boolean;
  evorelContiDisqualified: boolean;
  gelFailed?: PriorFailedTreatment;
  bothTransdermalVehiclesDisqualified: boolean;
  mirenaFailed?: PriorFailedTreatment;
  estrofemFailed?: PriorFailedTreatment;
  progynovaFailed?: PriorFailedTreatment;
  femoston110Failed?: PriorFailedTreatment;
  femostonContiFailed?: PriorFailedTreatment;
  progylutonFailed?: PriorFailedTreatment;
  oralFemostonFailed?: PriorFailedTreatment;
  activelleFailed?: PriorFailedTreatment;
  evianaFailed?: PriorFailedTreatment;
  novofemFailed?: PriorFailedTreatment;
  oralNetaFailed?: PriorFailedTreatment;
  angeliqFailed?: PriorFailedTreatment;
  duaviveFailed?: PriorFailedTreatment;
  livialFailed?: PriorFailedTreatment;
  oralSuboptimal?: PriorFailedTreatment;
  veozaFailed?: PriorFailedTreatment;
  venlafaxineFailed?: PriorFailedTreatment;
  escitalopramFailed?: PriorFailedTreatment;
  ssriFailed?: PriorFailedTreatment;
  gabapentinFailed?: PriorFailedTreatment;
  oxybutyninFailed?: PriorFailedTreatment;
  vagifemFailed?: PriorFailedTreatment;
  ovestinFailed?: PriorFailedTreatment;
  intrarosaFailed?: PriorFailedTreatment;
  hardDisqualifiedKeys: Set<PriorFailedTreatment['treatmentKey']>;
}

export interface ResolvedTablesContext extends ClinicalContext {
  estrogenDoseTier: EstrogenDoseTier;
  estrogenDoseTierReasonHebrew: string;
  isHighEstrogenTier: boolean;
  estrogelDoseText: string;
  evorelDoseText: string;
  utrogestanContinuousDose: string;
  utrogestanSequentialDose: string;
  regimenType: RegimenType;
  regimenHebrewTitle: string;
  mandatoryTransdermal: boolean;
  preferTransdermal: boolean;
  routePreference: RoutePreference;
  routeRationale: string[];
}

export interface DecisionTableRow<TInput, TOutcome> {
  rowId: string;
  priority: number;
  titleHebrew: string;
  guidelineCitation: string;
  knowledgeSource: string;
  matches: (input: TInput) => boolean;
  factsUsed: (input: TInput) => FactSnapshot;
  resolve: (input: TInput) => TOutcome & { outcomeSummaryHebrew: string };
}

export interface GateRuleOutput {
  blockingReason?: string;
  contraindicationNotice?: string;
  warning?: string;
  basketRecommendation?: string;
  patientInstruction?: string;
}

export interface SafetyGateRule {
  id: string;
  category: 'HARD_BLOCK' | 'SYSTEMIC_CONTRAINDICATION' | 'SCREENING_AND_MONITORING';
  modifiable: boolean;
  guidelineCitation: string;
  knowledgeSource: string;
  unblockHintHebrew?: string;
  when: (data: Stage1Data, boneRisk: BoneRiskAssessment) => boolean;
  factsUsed: (data: Stage1Data, boneRisk: BoneRiskAssessment) => FactSnapshot;
  evaluate: (data: Stage1Data, boneRisk: BoneRiskAssessment) => GateRuleOutput;
}

export interface RouteFactorRule {
  id: string;
  level: 'MANDATORY_TRANSDERMAL' | 'PREFER_TRANSDERMAL';
  modifiable: boolean;
  guidelineCitation: string;
  knowledgeSource: string;
  unblockHintHebrew?: string;
  when: (ctx: ClinicalContext) => boolean;
  // Optional: a rule can start as PREFER_TRANSDERMAL and escalate to MANDATORY_TRANSDERMAL on sub-condition
  escalatesToMandatory?: (ctx: ClinicalContext) => boolean;
  factsUsed: (ctx: ClinicalContext) => FactSnapshot;
  rationaleHebrew: (ctx: ClinicalContext) => string;
}

export interface OptionVetoRule {
  id: string;
  targetOptions: PrimaryOptionId[];
  modifiable: boolean;
  guidelineCitation: string;
  knowledgeSource: string;
  unblockHintHebrew?: string;
  when: (ctx: ResolvedTablesContext) => boolean;
  factsUsed: (ctx: ResolvedTablesContext) => FactSnapshot;
  reasonHebrew: (ctx: ResolvedTablesContext) => string;
  // Optional audit string pushed to excludedReasonsAudit (preserves 100% legacy audit behavior)
  auditLogMessage?: (ctx: ResolvedTablesContext) => string | undefined;
}

export interface ArsenalDrugVetoRule {
  id: string;
  domain: VetoDomain;
  modifiable: boolean;
  guidelineCitation: string;
  knowledgeSource: string;
  unblockHintHebrew?: string;
  appliesToDrug: (drug: IsraeliDrugItem) => boolean;
  when: (
    ctx: ResolvedTablesContext,
    drug: IsraeliDrugItem,
    options?: { includeStage3FollowUpDrugs?: boolean }
  ) => boolean;
  factsUsed: (
    ctx: ResolvedTablesContext,
    drug: IsraeliDrugItem,
    options?: { includeStage3FollowUpDrugs?: boolean }
  ) => FactSnapshot;
  reasonHebrew: (ctx: ResolvedTablesContext, drug: IsraeliDrugItem) => string;
}

export interface OptionScoreRule {
  id: string;
  optionId: PrimaryOptionId;
  delta: (ctx: ResolvedTablesContext) => number;
  uiBucket: 'MATCH_REASON' | 'PRO' | 'CON' | 'PREFERENCE';
  guidelineCitation: string;
  knowledgeSource: string;
  when: (ctx: ResolvedTablesContext) => boolean;
  factsUsed: (ctx: ResolvedTablesContext) => FactSnapshot;
  explanationHebrew: (ctx: ResolvedTablesContext) => string;
  // Whether this rule's explanation should also be pushed to card.tailoredMatchReasons / pros / cons
  pushToCardField?: 'MATCH_REASON' | 'PRO' | 'CON' | 'NONE';
}
