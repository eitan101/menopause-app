import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const specPath = path.join(rootDir, 'docs', 'TEST_SPECIFICATION.md');
const testEntryPath = path.join(rootDir, 'tests', 'systemScenarios.test.ts');
const workflowTestEntryPath = path.join(rootDir, 'tests', 'workflowAndIntake.test.ts');
const invariantsTestEntryPath = path.join(rootDir, 'tests', 'clinicalInvariants.test.ts');

const tmpBundlePath = path.join(os.tmpdir(), `menopause_system_tests_${Date.now()}.mjs`);
const tmpWorkflowBundlePath = path.join(os.tmpdir(), `menopause_workflow_tests_${Date.now()}.mjs`);
const tmpInvariantsBundlePath = path.join(os.tmpdir(), `menopause_invariants_tests_${Date.now()}.mjs`);

try {
  await esbuild.build({
    entryPoints: [testEntryPath],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node20'],
    outfile: tmpBundlePath
  });

  await esbuild.build({
    entryPoints: [workflowTestEntryPath],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node20'],
    outfile: tmpWorkflowBundlePath
  });

  await esbuild.build({
    entryPoints: [invariantsTestEntryPath],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node20'],
    outfile: tmpInvariantsBundlePath
  });

  const mod = await import(pathToFileURL(tmpBundlePath).href);
  const workflowMod = await import(pathToFileURL(tmpWorkflowBundlePath).href);
  const invariantsMod = await import(pathToFileURL(tmpInvariantsBundlePath).href);
  const scenarios = mod.SYSTEM_TEST_SCENARIOS;

  if (!Array.isArray(scenarios) || scenarios.length !== 10) {
    throw new Error(`Expected exactly 10 system test scenarios, found ${scenarios?.length}`);
  }

  const specContent = fs.readFileSync(specPath, 'utf8');
  const testSourceContent = fs.readFileSync(testEntryPath, 'utf8');

  console.log('===================================================================');
  console.log(' Running 10 End-to-End Clinical System Scenarios & Link Verification');
  console.log('===================================================================');

  for (const sc of scenarios) {
    const expectedAnchorTag = `<a id="${sc.specAnchor}"></a>`;
    if (!specContent.includes(expectedAnchorTag) || !specContent.includes(sc.id)) {
      throw new Error(`Missing anchor ${expectedAnchorTag} or ID ${sc.id} in docs/TEST_SPECIFICATION.md`);
    }
    if (!specContent.includes(sc.functionName)) {
      throw new Error(
        `Bidirectional link missing: docs/TEST_SPECIFICATION.md does not reference ${sc.functionName}`
      );
    }
    if (!testSourceContent.includes(`docs/TEST_SPECIFICATION.md#${sc.specAnchor}`)) {
      throw new Error(
        `Bidirectional link missing: tests/systemScenarios.test.ts does not reference docs/TEST_SPECIFICATION.md#${sc.specAnchor}`
      );
    }
    for (const srcRel of sc.knowledgeSources) {
      const fullSrcPath = path.join(rootDir, srcRel);
      if (!fs.existsSync(fullSrcPath)) {
        throw new Error(`Referenced knowledge source not found for ${sc.id}: ${srcRel}`);
      }
    }

    sc.run();
    console.log(`✓ [${sc.id}] PASS — ${sc.titleHebrew} (↔ docs/TEST_SPECIFICATION.md#${sc.specAnchor})`);
  }

  console.log('-------------------------------------------------------------------');
  console.log(' Running Patient Pre-Visit Questionnaire & Unified Visit Journal Tests');
  console.log('-------------------------------------------------------------------');

  workflowMod.testPatientQuestionnaireIsolationAndEmailRoundTrip(rootDir);
  console.log('✓ [INTAKE-ISOLATION & EMAIL] PASS — שאלון מטופלת מבודד ללא מסקנות/קישור + סבב מייל yarden_r@mac.org.il וקליטה לביקור #1');

  workflowMod.testUnifiedLongitudinalVisitWorkflow();
  console.log('✓ [UNIFIED-VISIT-JOURNAL] PASS — ביקור #1 כמקרה פרטי של מעקב, סימון שינויים בביקור #2 וסיכום הטיפול המלא לאחר העדכון');

  workflowMod.testIsraeliFormularyCompliance(rootDir);
  console.log('✓ [ISRAELI-FORMULARY-ONLY] PASS — אימות זמינות בישראל: 0 תרופות או חוזקים שאינם משווקים בארץ בכל קובצי האפליקציה');

  console.log('-------------------------------------------------------------------');
  console.log(' Running Rule Engine Integrity, 5,000-Patient Fuzzer & Doctor Q&A Tests');
  console.log('-------------------------------------------------------------------');

  invariantsMod.testRuleCatalogIntegrityAndKnowledgeLinks(rootDir);
  console.log('✓ [RULE-CATALOG-INTEGRITY] PASS — כל מזהי הטבלאות והכללים ייחודיים ומקושרים לקובצי knowledge/summaries מאומתים');

  invariantsMod.testDecisionTablesExhaustiveness();
  console.log('✓ [DECISION-TABLES-EXHAUSTIVE] PASS — שלמות דטרמיניסטית מלאה ב-DOSE_TIER, REGIMEN ו-PROGESTOGEN_PAIRING');

  invariantsMod.testFiveThousandRandomizedSafetyInvariants();
  console.log('✓ [5000-PATIENT-SAFETY-FUZZER] PASS — 5,000 פרופילי מטופלות אקראיים אומתו ללא אף הפרת בטיחות ועם תאימות 100% ל-DecisionTrace');

  invariantsMod.testDeterministicDoctorQaEngine();
  console.log('✓ [DOCTOR-QA-EXPLAINABILITY] PASS — תחקור "למה הומלץ / למה נפסל / השוואה / מה-אם" + מפענח שאלות בעברית ובאנגלית');

  console.log('-------------------------------------------------------------------');
  console.log('ALL CLINICAL SCENARIOS, FUZZER INVARIANTS, QA & FORMULARY TESTS PASSED! (17/17)');
  console.log('===================================================================');
} finally {
  if (fs.existsSync(tmpBundlePath)) fs.unlinkSync(tmpBundlePath);
  if (fs.existsSync(tmpWorkflowBundlePath)) fs.unlinkSync(tmpWorkflowBundlePath);
  if (fs.existsSync(tmpInvariantsBundlePath)) fs.unlinkSync(tmpInvariantsBundlePath);
}
