import {
  EstrogenDoseTier,
  PreventRiskResult,
  RegimenType,
  RoutePreference,
  STRAWStage
} from '../types';

export type PrimaryOptionId =
  | 'opt_transdermal_gel_body_identical'
  | 'opt_mirena_plus_transdermal_e2'
  | 'opt_transdermal_e2_plus_duphaston'
  | 'opt_evorel_conti_patch'
  | 'opt_oral_mht_regimen'
  | 'opt_oral_activelle_eviana'
  | 'opt_oral_novofem_cyclic'
  | 'opt_oral_angeliq'
  | 'opt_duavive_progestogen_free'
  | 'opt_oral_livial_tibolone'
  | 'opt_nonhormonal_nk3_veoza'
  | 'opt_nonhormonal_snri_ssri'
  | 'opt_nonhormonal_gabapentin_oxy_cbt';

export type FactValue = string | number | boolean | null | undefined;
export type FactSnapshot = Record<string, FactValue>;

export interface TableMatchRecord {
  tableId: 'DOSE_TIER_TABLE' | 'REGIMEN_TABLE' | 'PROGESTOGEN_PAIRING_TABLE' | 'ROUTE_PREFERENCE_TABLE';
  rowId: string;
  titleHebrew: string;
  outcomeSummaryHebrew: string;
  guidelineCitation: string;
  knowledgeSource: string;
  factsUsed: FactSnapshot;
}

export type VetoDomain =
  | 'GATE_BLOCK'
  | 'SYSTEMIC_CONTRAINDICATION'
  | 'ROUTE_MANDATORY_TRANSDERMAL'
  | 'ROUTE_PREFER_TRANSDERMAL'
  | 'OPTION_VETO'
  | 'DRUG_VETO';

export interface FiredVetoRecord {
  ruleId: string;
  domain: VetoDomain;
  modifiable: boolean;
  reasonHebrew: string;
  unblockHintHebrew?: string;
  guidelineCitation: string;
  knowledgeSource: string;
  factsUsed: FactSnapshot;
}

export interface FiredScoreRecord {
  ruleId: string;
  optionId: PrimaryOptionId;
  delta: number;
  uiBucket: 'BASE' | 'MATCH_REASON' | 'PRO' | 'CON' | 'PREFERENCE';
  explanationHebrew: string;
  guidelineCitation: string;
  knowledgeSource: string;
  factsUsed: FactSnapshot;
}

export interface OptionTrace {
  optionId: PrimaryOptionId;
  titleHebrew: string;
  category: 'HORMONAL_SYSTEMIC' | 'NON_HORMONAL_SYSTEMIC';
  status: 'ELIGIBLE' | 'VETOED';
  baseScore: number;
  rawScore: number;
  finalScore: number;
  suitabilityBadge?: 'RECOMMENDED_TOP' | 'GOOD_ALTERNATIVE' | 'CONDITIONAL';
  vetoes: FiredVetoRecord[];
  scoreLedger: FiredScoreRecord[];
}

export interface DrugTrace {
  drugId: string;
  hebrewName: string;
  brandName: string;
  category: string;
  route: string;
  status: 'ELIGIBLE' | 'VETOED';
  vetoes: FiredVetoRecord[];
}

export interface DecisionTrace {
  contextSummary: {
    age: number;
    bmi: number;
    strawStage: STRAWStage;
    strawHebrewName: string;
    needsEndometrialProtection: boolean;
    isPostmenopausalOver1Year: boolean;
    systemicMhtContraindicated: boolean;
    preventTrafficLight: PreventRiskResult['mhtTrafficLight'];
    routePreference: RoutePreference;
    regimenType: RegimenType;
    estrogenDoseTier: EstrogenDoseTier;
  };
  tableMatches: {
    doseTier: TableMatchRecord;
    regimen: TableMatchRecord;
    progestogenPairing: TableMatchRecord;
    routeDecision: TableMatchRecord;
  };
  gateBlockingRules: FiredVetoRecord[];
  systemicContraindications: FiredVetoRecord[];
  routeRestrictionFactors: FiredVetoRecord[];
  options: Record<PrimaryOptionId, OptionTrace>;
  arsenalDrugs: Record<string, DrugTrace>;
}
