import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const tmpEntry = path.join(os.tmpdir(), `catalog_entry_${Date.now()}.ts`);
const tmpOut = path.join(os.tmpdir(), `catalog_bundle_${Date.now()}.mjs`);

fs.writeFileSync(
  tmpEntry,
  `
  export { DOSE_TIER_TABLE } from '${path.join(rootDir, 'src/clinical-engine/tables/doseTierTable.ts')}';
  export { REGIMEN_TABLE } from '${path.join(rootDir, 'src/clinical-engine/tables/regimenTable.ts')}';
  export { PROGESTOGEN_PAIRING_TABLE } from '${path.join(rootDir, 'src/clinical-engine/tables/progestogenPairingTable.ts')}';
  export { SAFETY_GATE_RULES } from '${path.join(rootDir, 'src/clinical-engine/rules/safetyGateRules.ts')}';
  export { ROUTE_FACTOR_RULES, OPTION_VETO_RULES, ARSENAL_DRUG_VETO_RULES } from '${path.join(rootDir, 'src/clinical-engine/rules/routeAndDrugVetoRules.ts')}';
  export { OPTION_BASE_SCORES, OPTION_SCORE_RULES } from '${path.join(rootDir, 'src/clinical-engine/rules/optionScoringRules.ts')}';
  `
);

try {
  await esbuild.build({
    entryPoints: [tmpEntry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node20'],
    outfile: tmpOut
  });

  const mod = await import(pathToFileURL(tmpOut).href);

  const lines = [
    '# Clinical Decision Tables & Declarative Rules Catalog',
    '',
    '> Auto-generated directly from `src/clinical-engine/{tables,rules}/*` via `node scripts/generate-rules-catalog.mjs`.',
    '> Every rule and table row below is deterministically evaluated at runtime and exposed to the physician via `DecisionTrace` ("Ask Why?").',
    '',
    '---',
    '',
    '## 1. Decision Tables (`src/clinical-engine/tables/`)',
    '',
    '### A. Estrogen Dose Tier Table (`DOSE_TIER_TABLE`)',
    '| Priority | Row ID | Condition (Hebrew) | Guideline Citation | Knowledge File |',
    '| :---: | :--- | :--- | :--- | :--- |',
    ...mod.DOSE_TIER_TABLE.map(
      (r) =>
        `| ${r.priority} | \`${r.rowId}\` | ${r.titleHebrew} | ${r.guidelineCitation} | \`${r.knowledgeSource}\` |`
    ),
    '',
    '### B. Uterine Regimen Table (`REGIMEN_TABLE`)',
    '| Priority | Row ID | Condition (Hebrew) | Guideline Citation | Knowledge File |',
    '| :---: | :--- | :--- | :--- | :--- |',
    ...mod.REGIMEN_TABLE.map(
      (r) =>
        `| ${r.priority} | \`${r.rowId}\` | ${r.titleHebrew} | ${r.guidelineCitation} | \`${r.knowledgeSource}\` |`
    ),
    '',
    '### C. Proportional Progestogen Pairing Table (`PROGESTOGEN_PAIRING_TABLE`)',
    '| Priority | Row ID | Condition (Hebrew) | Guideline Citation | Knowledge File |',
    '| :---: | :--- | :--- | :--- | :--- |',
    ...mod.PROGESTOGEN_PAIRING_TABLE.map(
      (r) =>
        `| ${r.priority} | \`${r.rowId}\` | ${r.titleHebrew} | ${r.guidelineCitation} | \`${r.knowledgeSource}\` |`
    ),
    '',
    '---',
    '',
    '## 2. Stage 1 Safety Gate, Contraindication & Screening Rules (`SAFETY_GATE_RULES`)',
    '',
    '| Rule ID | Category | Modifiable? | Guideline Citation | Knowledge File |',
    '| :--- | :--- | :---: | :--- | :--- |',
    ...mod.SAFETY_GATE_RULES.map(
      (r) =>
        `| \`${r.id}\` | \`${r.category}\` | ${r.modifiable ? 'Yes' : 'No'} | ${r.guidelineCitation} | \`${r.knowledgeSource}\` |`
    ),
    '',
    '---',
    '',
    '## 3. Route Restriction & Veto Rules (`routeAndDrugVetoRules.ts`)',
    '',
    '### A. Route Restriction & Preference Factors (`ROUTE_FACTOR_RULES`)',
    '| Rule ID | Default Level | Modifiable? | Guideline Citation | Knowledge File |',
    '| :--- | :--- | :---: | :--- | :--- |',
    ...mod.ROUTE_FACTOR_RULES.map(
      (r) =>
        `| \`${r.id}\` | \`${r.level}\` | ${r.modifiable ? 'Yes' : 'No'} | ${r.guidelineCitation} | \`${r.knowledgeSource}\` |`
    ),
    '',
    '### B. Systemic Candidate Option Vetoes (`OPTION_VETO_RULES`)',
    '| Rule ID | Target Options | Modifiable? | Guideline Citation | Knowledge File |',
    '| :--- | :--- | :---: | :--- | :--- |',
    ...mod.OPTION_VETO_RULES.map(
      (r) =>
        `| \`${r.id}\` | ${r.targetOptions.map((o) => `\`${o}\``).join(', ')} | ${r.modifiable ? 'Yes' : 'No'} | ${r.guidelineCitation} | \`${r.knowledgeSource}\` |`
    ),
    '',
    '### C. Israeli Drug Arsenal Vetoes (`ARSENAL_DRUG_VETO_RULES`)',
    '| Rule ID | Domain | Modifiable? | Guideline Citation | Knowledge File |',
    '| :--- | :--- | :---: | :--- | :--- |',
    ...mod.ARSENAL_DRUG_VETO_RULES.map(
      (r) =>
        `| \`${r.id}\` | \`${r.domain}\` | ${r.modifiable ? 'Yes' : 'No'} | ${r.guidelineCitation} | \`${r.knowledgeSource}\` |`
    ),
    '',
    '---',
    '',
    '## 4. Candidate Base Scores & Additive Scoring Rules (`optionScoringRules.ts`)',
    '',
    '### A. Baseline Suitability Scores',
    '| Option ID | Base Score | Clinical Rationale |',
    '| :--- | :---: | :--- |',
    ...Object.entries(mod.OPTION_BASE_SCORES).map(
      ([id, info]) => `| \`${id}\` | **${info.base}** | ${info.rationaleHebrew} |`
    ),
    '',
    '### B. Additive Modifiers (`OPTION_SCORE_RULES`)',
    '| Rule ID | Target Option | Bucket | Guideline Citation | Knowledge File |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...mod.OPTION_SCORE_RULES.map(
      (r) =>
        `| \`${r.id}\` | \`${r.optionId}\` | \`${r.uiBucket}\` | ${r.guidelineCitation} | \`${r.knowledgeSource}\` |`
    ),
    ''
  ];

  const outPath = path.join(rootDir, 'docs', 'CLINICAL_RULES_CATALOG.md');
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  console.log(`Generated ${path.relative(rootDir, outPath)} (${lines.length} lines).`);
} finally {
  if (fs.existsSync(tmpEntry)) fs.unlinkSync(tmpEntry);
  if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
}
