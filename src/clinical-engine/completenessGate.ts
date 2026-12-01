import { FiredVetoRecord } from './explain/traceTypes';
import { calculateBoneRisk } from './riskCalculators';
import { SAFETY_GATE_RULES } from './rules/safetyGateRules';
import { CompletenessGateResult, Stage1Data } from './types';

export function evaluateCompletenessGate(data: Stage1Data): CompletenessGateResult {
  const blockingReasons: string[] = [];
  const contraindicationNotices: string[] = [];
  const warnings: string[] = [];
  const basketRecommendations: string[] = [];
  const patientInstructions: string[] = [];
  const firedGateRules: FiredVetoRecord[] = [];
  const firedContraindicationRules: FiredVetoRecord[] = [];

  const boneRisk = calculateBoneRisk(data);

  for (const rule of SAFETY_GATE_RULES) {
    if (!rule.when(data, boneRisk)) {
      continue;
    }

    const out = rule.evaluate(data, boneRisk);
    const facts = rule.factsUsed(data, boneRisk);

    if (out.blockingReason) {
      blockingReasons.push(out.blockingReason);
      firedGateRules.push({
        ruleId: rule.id,
        domain: 'GATE_BLOCK',
        modifiable: rule.modifiable,
        reasonHebrew: out.blockingReason,
        unblockHintHebrew: rule.unblockHintHebrew,
        guidelineCitation: rule.guidelineCitation,
        knowledgeSource: rule.knowledgeSource,
        factsUsed: facts
      });
    }

    if (out.contraindicationNotice) {
      contraindicationNotices.push(out.contraindicationNotice);
      firedContraindicationRules.push({
        ruleId: rule.id,
        domain: 'SYSTEMIC_CONTRAINDICATION',
        modifiable: rule.modifiable,
        reasonHebrew: out.contraindicationNotice,
        unblockHintHebrew: rule.unblockHintHebrew,
        guidelineCitation: rule.guidelineCitation,
        knowledgeSource: rule.knowledgeSource,
        factsUsed: facts
      });
    }

    if (out.warning) {
      warnings.push(out.warning);
    }
    if (out.basketRecommendation) {
      basketRecommendations.push(out.basketRecommendation);
    }
    if (out.patientInstruction) {
      patientInstructions.push(out.patientInstruction);
    }
  }

  return {
    isPassed: blockingReasons.length === 0,
    systemicMhtContraindicated: contraindicationNotices.length > 0,
    blockingReasons,
    contraindicationNotices,
    warnings,
    basketRecommendations,
    patientInstructions,
    firedGateRules,
    firedContraindicationRules
  };
}
