# Clinical Decision Tables & Declarative Rules Catalog

> Auto-generated directly from `src/clinical-engine/{tables,rules}/*` via `node scripts/generate-rules-catalog.mjs`.
> Every rule and table row below is deterministically evaluated at runtime and exposed to the physician via `DecisionTrace` ("Ask Why?").

---

## 1. Decision Tables (`src/clinical-engine/tables/`)

### A. Estrogen Dose Tier Table (`DOSE_TIER_TABLE`)
| Priority | Row ID | Condition (Hebrew) | Guideline Citation | Knowledge File |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `TIER_R1_POI_OR_EARLY_UNDER_45` | POI / מנופאוזה מוקדמת או כירורגית מתחת לגיל 45 | ASRM/ESHRE/IMS POI 2024 / BMS 2024 / ד"ר שקלאי | `knowledge/summaries/07-poi-early-menopause-and-contraception.md` |
| 2 | `TIER_R2_AGE_60_OR_10Y_POSTMENOPAUSE` | גיל ≥60 או ≥10 שנים מהווסת האחרונה | NICE NG23 2024 / BMS / Timing Hypothesis | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| 3 | `TIER_R3_TYPICAL_TRANSITION_45_59` | גיל מעבר טיפוסי (45–59, מתחת ל-10 שנים מווסת) | NICE NG23 2024 / BMS / Red Whale | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |

### B. Uterine Regimen Table (`REGIMEN_TABLE`)
| Priority | Row ID | Condition (Hebrew) | Guideline Citation | Knowledge File |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `REG_R1_NON_HORMONAL_PRIMARY` | התווית נגד ל-MHT סיסטמי או סיכון PREVENT אדום | NICE NG23 2024 / AHA PREVENT / BMS Non-Hormonal 2026 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| 2 | `REG_R2_ESTROGEN_ONLY_POST_HYSTERECTOMY` | ללא רחם וללא אנדומטריוזיס / צוואר רחם שמור | NICE NG23 2024 / BMS Regimens | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| 3 | `REG_R3_CONTINUOUS_COMBINED_POSTMENOPAUSE` | רחם שמור + מעל 12 חודשי אל-ווסת (או BSO/RRSO) | BMS Progestogen & Endometrial Protection 2024 | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| 4 | `REG_R4_SEQUENTIAL_COMBINED_PERIMENOPAUSE` | רחם שמור + פחות מ-12 חודשי אל-ווסת (פרי-מנופאוזה) | BMS Progestogen & Endometrial Protection 2024 | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |

### C. Proportional Progestogen Pairing Table (`PROGESTOGEN_PAIRING_TABLE`)
| Priority | Row ID | Condition (Hebrew) | Guideline Citation | Knowledge File |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `PROG_R1_NO_ENDOMETRIAL_PROTECTION_NEEDED` | ללא צורך בהגנת רירית הרחם (כריתת רחם ללא אנדומטריוזיס) | NICE NG23 2024 / BMS | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| 2 | `PROG_R2_PROPORTIONAL_DOUBLED_HIGH_E2` | הכפלה פרופורציונלית של מינון הפרוגסטוגן מול אסטרדיול בינוני-גבוה | BMS Progestogen Dose Equivalence 2024 / Davis 2023 / ד"ר סרבניק | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| 3 | `PROG_R3_STANDARD_ENDOMETRIAL_PROTECTION` | מינון הגנת רירית תקני מול אסטרדיול תקני/נמוך | BMS 2024 / Red Whale 05 | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |

---

## 2. Stage 1 Safety Gate, Contraindication & Screening Rules (`SAFETY_GATE_RULES`)

| Rule ID | Category | Modifiable? | Guideline Citation | Knowledge File |
| :--- | :--- | :---: | :--- | :--- |
| `GATE_AGE_VALID_RANGE` | `HARD_BLOCK` | Yes | בקרת קלט קליני בסיסית | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `GATE_UNINVESTIGATED_ABNORMAL_BLEEDING` | `HARD_BLOCK` | Yes | NICE NG23 2024 / BMS 2024 | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `GATE_HYPERTENSIVE_CRISIS_180_110` | `HARD_BLOCK` | Yes | BMS Cardiovascular Risk / AHA 2025 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `GATE_ABNORMAL_MAMMOGRAPHY` | `HARD_BLOCK` | Yes | IMA 2022 / NICE NG23 | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `GATE_ABNORMAL_PAP_HPV` | `HARD_BLOCK` | Yes | IMA 2022 / סל הבריאות | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `CONTRA_BREAST_CANCER_HISTORY` | `SYSTEMIC_CONTRAINDICATION` | No | NICE NG23 2024 / BMS / Red Whale | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `CONTRA_ENDOMETRIAL_ADVANCED_OR_SARCOMA` | `SYSTEMIC_CONTRAINDICATION` | No | BMS / Red Whale Gynaecological Cancers | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `CONTRA_OVARIAN_HORMONE_SENSITIVE` | `SYSTEMIC_CONTRAINDICATION` | No | BMS / Red Whale Gynaecological Cancers | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `CONTRA_ACTIVE_ACUTE_VTE` | `SYSTEMIC_CONTRAINDICATION` | Yes | BMS VTE Guideline / Red Whale 08 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `CONTRA_ACTIVE_RECENT_ARTERIAL_EVENT` | `SYSTEMIC_CONTRAINDICATION` | No | BMS HRT After MI 2024 / AHA PREVENT | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `CONTRA_ACTIVE_LIVER_OR_PORPHYRIA` | `SYSTEMIC_CONTRAINDICATION` | Yes | NICE NG23 / EMA Veoza SmPC | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `CONTRA_SLE_ACTIVE_OR_APLA` | `SYSTEMIC_CONTRAINDICATION` | No | BMS VTE & Thrombophilia / Red Whale | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `CONTRA_ONCOLOGIC_ENDOCRINE_THERAPY` | `SYSTEMIC_CONTRAINDICATION` | No | NICE NG23 2024 / BMS Non-Hormonal 2026 | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `WARN_EARLY_ENDOMETRIAL_CA_TREATED` | `SCREENING_AND_MONITORING` | No | BMS Gynaecological Cancers | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `WARN_MENINGIOMA_HISTORY` | `SCREENING_AND_MONITORING` | No | EMA / BMS Progestogen Safety | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_BREAST_PERSONAL_NEOPLASM_OVERDUE` | `SCREENING_AND_MONITORING` | Yes | IMA 2022 / NCCN Breast Follow-Up | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_BREAST_PERSONAL_NEOPLASM_UP_TO_DATE` | `SCREENING_AND_MONITORING` | No | IMA 2022 / NCCN Breast Follow-Up | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_BREAST_BRCA_CARRIER_OVERDUE` | `SCREENING_AND_MONITORING` | Yes | סל הבריאות / ד"ר סרבניק BRCA | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_BREAST_BRCA_CARRIER_UP_TO_DATE` | `SCREENING_AND_MONITORING` | No | סל הבריאות / ד"ר סרבניק BRCA | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_BRCA_RRBSO_COUNSELING` | `SCREENING_AND_MONITORING` | Yes | NCCN / ד"ר סרבניק BRCA | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_BREAST_FAMILY_HIGH_RISK_ANNUAL` | `SCREENING_AND_MONITORING` | Yes | IMA 2022 / סל הבריאות | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_BREAST_AVG_RISK_50_74_OVERDUE` | `SCREENING_AND_MONITORING` | Yes | IMA 2022 / Red Whale 01 | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_BREAST_AVG_RISK_UNDER_50_NOTE` | `SCREENING_AND_MONITORING` | No | IMA 2022 | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_BREAST_AVG_RISK_OVER_74_NOTE` | `SCREENING_AND_MONITORING` | No | IMA 2022 | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_GENETICS_FULL_ONCOGENETIC_PANEL` | `SCREENING_AND_MONITORING` | Yes | סל הבריאות / NCCN | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_GENETICS_ASHKENAZI_FOUNDER_BASKET` | `SCREENING_AND_MONITORING` | Yes | סל הבריאות 2020 / IMA 2022 | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_CERVIX_VAULT_POST_CA` | `SCREENING_AND_MONITORING` | No | IMA 2022 | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_CERVIX_HPV_25_65_OVERDUE` | `SCREENING_AND_MONITORING` | Yes | IMA 2022 / סל הבריאות | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_COLORECTAL_COLONOSCOPY_HIGH_RISK` | `SCREENING_AND_MONITORING` | Yes | IMA 2022 / NCCN Lynch | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_COLORECTAL_FIT_50_74` | `SCREENING_AND_MONITORING` | Yes | IMA 2022 / סל הבריאות | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_BONE_DXA_INDICATED` | `SCREENING_AND_MONITORING` | Yes | IMA 2022 / Red Whale Osteoporosis 10 | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_BONE_DOCUMENTED_OSTEO` | `SCREENING_AND_MONITORING` | No | Red Whale Osteoporosis 10 | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCREEN_CBC_FERRITIN_HEAVY_BLEEDING` | `SCREENING_AND_MONITORING` | Yes | NICE NG23 / BMS Heavy Bleeding | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_ANEMIA_OR_LOW_FERRITIN` | `SCREENING_AND_MONITORING` | Yes | BMS Perimenopause & HMB | `knowledge/summaries/02-initial-assessment-screening-and-completeness-gate.md` |
| `SCREEN_METABOLIC_LIPIDS_PREVENT` | `SCREENING_AND_MONITORING` | Yes | AHA PREVENT 2024–2026 / IMA 2022 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `WARN_ABNORMAL_LFT` | `SCREENING_AND_MONITORING` | Yes | משרד הבריאות / EMA Veoza 2025 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `WARN_UNCONTROLLED_BP` | `SCREENING_AND_MONITORING` | Yes | AHA 2025 / BMS CV Risk | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |

---

## 3. Route Restriction & Veto Rules (`routeAndDrugVetoRules.ts`)

### A. Route Restriction & Preference Factors (`ROUTE_FACTOR_RULES`)
| Rule ID | Default Level | Modifiable? | Guideline Citation | Knowledge File |
| :--- | :--- | :---: | :--- | :--- |
| `ROUTE_VTE_THROMBOPHILIA_MANDATORY_TD` | `MANDATORY_TRANSDERMAL` | No | BMS VTE Guideline / Red Whale 08 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `ROUTE_BMI_30_MANDATORY_TD` | `MANDATORY_TRANSDERMAL` | Yes | NICE NG23 2024 / BMS VTE Guideline | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `ROUTE_MIGRAINE_WITH_AURA_MANDATORY_TD` | `MANDATORY_TRANSDERMAL` | No | BMS Migraine & HRT / Red Whale 04 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `ROUTE_MIGRAINE_WITHOUT_AURA_PREFER_TD` | `PREFER_TRANSDERMAL` | No | BMS Migraine & HRT / Red Whale 04 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `ROUTE_HYPERTRIGLYCERIDEMIA_MANDATORY_TD` | `MANDATORY_TRANSDERMAL` | Yes | BMS Metabolic Risk / Cho 2023 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `ROUTE_MASLD_OR_GALLSTONES_MANDATORY_TD` | `MANDATORY_TRANSDERMAL` | No | NICE NG23 / Red Whale 03 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `ROUTE_BARIATRIC_OR_MALABSORPTION_MANDATORY_TD` | `MANDATORY_TRANSDERMAL` | No | BMS Malabsorption & GLP-1 Guidance | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `ROUTE_DRUG_INTERACTION_FORCES_TD` | `MANDATORY_TRANSDERMAL` | Yes | Red Whale Drug Interactions 14 | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `ROUTE_CARDIOMETABOLIC_PREVENT_AGE_SMOKING` | `PREFER_TRANSDERMAL` | Yes | AHA PREVENT 2026 / BMS Post-MI 2024 / Cho 2023 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `ROUTE_LEVOTHYROXINE_PREFER_TD` | `PREFER_TRANSDERMAL` | No | Red Whale Drug Interactions 14 | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `ROUTE_HSDD_PRESERVE_FREE_TESTOSTERONE` | `PREFER_TRANSDERMAL` | No | NICE NG23 2024 / BMS Testosterone / ACOG 2026 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |

### B. Systemic Candidate Option Vetoes (`OPTION_VETO_RULES`)
| Rule ID | Target Options | Modifiable? | Guideline Citation | Knowledge File |
| :--- | :--- | :---: | :--- | :--- |
| `VETO_OPT_SYSTEMIC_MHT_CONTRAINDICATED_OR_RED_PREVENT` | `opt_transdermal_gel_body_identical`, `opt_mirena_plus_transdermal_e2`, `opt_transdermal_e2_plus_duphaston`, `opt_evorel_conti_patch`, `opt_oral_mht_regimen`, `opt_oral_activelle_eviana`, `opt_oral_novofem_cyclic`, `opt_oral_angeliq`, `opt_duavive_progestogen_free`, `opt_oral_livial_tibolone` | No | NICE NG23 2024 / AHA PREVENT / BMS | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `VETO_OPT_MENINGIOMA_BLOCKS_PROGESTOGEN_REGIMENS` | `opt_transdermal_gel_body_identical`, `opt_mirena_plus_transdermal_e2`, `opt_transdermal_e2_plus_duphaston`, `opt_evorel_conti_patch`, `opt_oral_mht_regimen`, `opt_oral_activelle_eviana`, `opt_oral_novofem_cyclic`, `opt_oral_angeliq`, `opt_oral_livial_tibolone` | No | EMA / BMS Progestogen & Meningioma Guidance | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `VETO_OPT_ORAL_MHT_MANDATORY_TRANSDERMAL` | `opt_oral_mht_regimen`, `opt_oral_activelle_eviana`, `opt_oral_novofem_cyclic`, `opt_oral_angeliq`, `opt_duavive_progestogen_free`, `opt_oral_livial_tibolone` | Yes | NICE NG23 2024 / BMS VTE Guideline | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `VETO_OPT_COMBINED_REGIMEN_UNNECESSARY_NO_UTERUS` | `opt_mirena_plus_transdermal_e2`, `opt_transdermal_e2_plus_duphaston`, `opt_evorel_conti_patch`, `opt_oral_activelle_eviana`, `opt_oral_novofem_cyclic`, `opt_oral_angeliq`, `opt_duavive_progestogen_free` | No | BMS Regimens / NICE NG23 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_OPT_CONTINUOUS_REGIMEN_REQUIRES_POSTMENOPAUSE_12M` | `opt_evorel_conti_patch`, `opt_oral_activelle_eviana`, `opt_oral_angeliq`, `opt_duavive_progestogen_free`, `opt_oral_livial_tibolone` | Yes | BMS Regimens & Unscheduled Bleeding 2024 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_OPT_NOVOFEM_CYCLIC_SUPERSEDED_IN_POSTMENOPAUSE` | `opt_oral_novofem_cyclic` | No | BMS Regimens 2024 / Red Whale 05 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_OPT_BOTH_TRANSDERMAL_VEHICLES_DISQUALIFIED` | `opt_transdermal_gel_body_identical`, `opt_mirena_plus_transdermal_e2`, `opt_transdermal_e2_plus_duphaston` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_BOTH_ORAL_PROGESTOGENS_FAILED_FOR_TRANSDERMAL` | `opt_transdermal_gel_body_identical` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `VETO_OPT_DUPHASTON_PRIOR_INTOLERANCE` | `opt_transdermal_e2_plus_duphaston` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_DUPHASTON_MERGED_INTO_PRIMARY_TD_WHEN_UTROGESTAN_BLOCKED` | `opt_transdermal_e2_plus_duphaston` | No | מניעת כפילות כרטיסים כאשר אוטרוגסטן נפסל | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `VETO_OPT_EVOREL_CONTI_INSUFFICIENT_FOR_HIGH_POI_DOSE` | `opt_evorel_conti_patch` | No | ASRM/ESHRE POI 2024 / BMS Proportional Dosing | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `VETO_OPT_EVOREL_CONTI_SENSITIVITY_OR_PRIOR_INTOLERANCE` | `opt_evorel_conti_patch` | Yes | Red Whale Troubleshooting HRT 04 / Cases | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_MIRENA_PRIOR_INTOLERANCE` | `opt_mirena_plus_transdermal_e2` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_ORAL_FEMOSTON_OR_E2_PRIOR_INTOLERANCE` | `opt_oral_mht_regimen` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_ORAL_ACTIVELLE_EVIANA_PRIOR_INTOLERANCE` | `opt_oral_activelle_eviana` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_ORAL_NOVOFEM_PROGYLUTON_PRIOR_INTOLERANCE` | `opt_oral_novofem_cyclic` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_ANGELIQ_RENAL_OR_POTASSIUM_OR_PRIOR_FAIL` | `opt_oral_angeliq` | No | Angeliq SmPC / Red Whale Drug Interactions 14 | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `VETO_OPT_DUAVIVE_PRIOR_INTOLERANCE` | `opt_duavive_progestogen_free` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_LIVIAL_AGE_60_OR_PRIOR_INTOLERANCE` | `opt_oral_livial_tibolone` | No | NICE NG23 / Livial SmPC (LIFT Study) | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_OPT_VEOZA_LIVER_OR_ABNORMAL_LFT` | `opt_nonhormonal_nk3_veoza` | Yes | משרד הבריאות / EMA Veoza Hepatotoxicity Alert 2025 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `VETO_OPT_VEOZA_PRIOR_INTOLERANCE` | `opt_nonhormonal_nk3_veoza` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `VETO_OPT_SSRI_SNRI_PRIOR_INTOLERANCE` | `opt_nonhormonal_snri_ssri` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |

### C. Israeli Drug Arsenal Vetoes (`ARSENAL_DRUG_VETO_RULES`)
| Rule ID | Domain | Modifiable? | Guideline Citation | Knowledge File |
| :--- | :--- | :---: | :--- | :--- |
| `VETO_DRUG_SYSTEMIC_MHT_BLOCKED` | `SYSTEMIC_CONTRAINDICATION` | No | NICE NG23 2024 / AHA PREVENT / BMS | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `VETO_DRUG_MENINGIOMA_BLOCKS_PROGESTOGENS` | `DRUG_VETO` | No | EMA / BMS Meningioma & Progestogens | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `VETO_DRUG_ORAL_HORMONE_MANDATORY_TRANSDERMAL` | `ROUTE_MANDATORY_TRANSDERMAL` | Yes | NICE NG23 2024 / BMS VTE Guideline | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `VETO_DRUG_PROGESTOGEN_OR_DUAVIVE_UNNECESSARY_POST_HYSTERECTOMY` | `DRUG_VETO` | No | NICE NG23 / BMS Regimens | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_DRUG_CONTINUOUS_POSTMENOPAUSE_ONLY_UNDER_12M` | `DRUG_VETO` | Yes | BMS Regimens 2024 / SmPC | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_DRUG_NOVOFEM_CYCLIC_SUPERSEDED_IN_POSTMENOPAUSE` | `DRUG_VETO` | No | BMS Regimens 2024 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_DRUG_UTROGESTAN_PEANUT_SOY_OR_INTOLERANCE` | `DRUG_VETO` | No | Utrogestan SmPC / ד"ר סרבניק | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `VETO_DRUG_PATCH_ADHESIVE_OR_INTOLERANCE` | `DRUG_VETO` | Yes | Red Whale Troubleshooting HRT 04 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_DRUG_ANGELIQ_RENAL_OR_POTASSIUM_MEDS` | `DRUG_VETO` | No | Angeliq SmPC / Red Whale Drug Interactions 14 | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `VETO_DRUG_LIVIAL_AGE_60_OR_EARLY_TRANSITION` | `DRUG_VETO` | No | NICE NG23 / Livial SmPC (LIBERATE / LIFT) | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `VETO_DRUG_VEOZA_LIVER_OR_PRIOR_FAIL` | `DRUG_VETO` | Yes | משרד הבריאות / EMA Veoza 2025 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `VETO_DRUG_INTRAROSA_OR_TESTO_BREAST_CA_ENDOCRINE` | `DRUG_VETO` | No | NICE NG23 2024 / BMS GSM & Breast Cancer | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `VETO_DRUG_VAGINAL_ESTROGEN_AROMATASE_INHIBITOR` | `DRUG_VETO` | Yes | NICE NG23 2024 / BMS GSM in Breast Cancer | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `VETO_DRUG_TESTOSTERONE_STEPWISE_STAGE3_OR_LIVER` | `DRUG_VETO` | Yes | NICE NG23 2024 / BMS / IMS / ACOG 2026 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `VETO_DRUG_PRIOR_INTOLERANCE_SPECIFIC_PRODUCT` | `DRUG_VETO` | Yes | התאמה להיסטוריית טיפולי עבר של המטופלת | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |

---

## 4. Candidate Base Scores & Additive Scoring Rules (`optionScoringRules.ts`)

### A. Baseline Suitability Scores
| Option ID | Base Score | Clinical Rationale |
| :--- | :---: | :--- |
| `opt_transdermal_gel_body_identical` | **93** | ציון בסיס לקו ראשון עורי זהה-ביולוגית (17β-Estradiol בג׳ל או מדבקה עוקף כבד + פרוגסטרון מיקרוני Utrogestan). |
| `opt_mirena_plus_transdermal_e2` | **88** | ציון בסיס לשילוב הגנת רירית תוך-רחמית ישירה ל-5 שנים (מירנה 52 מ"ג) + אסטרדיול עורי (Estrogel / Evorel). |
| `opt_transdermal_e2_plus_duphaston` | **87** | ציון בסיס לאסטרדיול עורי (Estrogel / Evorel) + דופסטון (דידרוגסטרון אינו מרדים, פרופיל בטיחות קרוב לפרוגסטרון מיקרוני). |
| `opt_evorel_conti_patch` | **86** | ציון בסיס למדבקה משולבת רציפה אוורל קונטי (אסטרדיול + NETA דרך העור ללא כדור יומי). |
| `opt_oral_mht_regimen` | **82** | ציון בסיס לנטילה פומית מועדפת (17β-Estradiol + דידרוגסטרון בפמוסטון, או אסטרופם/פרוגינובה). |
| `opt_oral_activelle_eviana` | **76** | ציון בסיס למשטר פומי משולב רציף מבוסס NETA (Activelle 1/0.5 או מינון אולטרה-נמוך Eviana 0.5/0.1). |
| `opt_oral_novofem_cyclic` | **76** | ציון בסיס למשטר פומי משולב ציקלי לפרי-מנופאוזה (Novofem 1/1 או Progyluton). |
| `opt_oral_angeliq` | **75** | ציון בסיס לטבליה פומית רציפה אנג׳ליק (אסטרדיול 1 מ"ג + דרוספירנון 2 מ"ג אנטי-מינרלוקורטיקואידי). |
| `opt_duavive_progestogen_free` | **74** | ציון בסיס לקומפלקס TSEC פומי נטול-פרוגסטוגן (Duavive – CE 0.45mg + Bazedoxifene 20mg). |
| `opt_oral_livial_tibolone` | **71** | ציון בסיס לטיבולון 2.5 מ"ג פומי (Livial – STEAR עם פעילות אסטרוגנית, פרוגסטוגנית ואנדרוגנית קלה). |
| `opt_nonhormonal_nk3_veoza` | **73** | ציון בסיס לחוסם קולטן NK3 ייעודי לא-הורמונלי (Veoza 45mg). |
| `opt_nonhormonal_snri_ssri` | **65** | ציון בסיס לטיפול לא-הורמונלי מוכח ב-SNRI/SSRI (Venlafaxine / Escitalopram). |
| `opt_nonhormonal_gabapentin_oxy_cbt` | **58** | ציון בסיס לגאבאפנטין לילי + פרוטוקול CBT-MENOS. |

### B. Additive Modifiers (`OPTION_SCORE_RULES`)
| Rule ID | Target Option | Bucket | Guideline Citation | Knowledge File |
| :--- | :--- | :--- | :--- | :--- |
| `SCR_TD_UTRO_AGE_60_CAUTION` | `opt_transdermal_gel_body_identical` | `CON` | NICE NG23 2024 / BMS Timing Hypothesis | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `SCR_TD_UTRO_DUPHASTON_SUBSTITUTION_NOTE` | `opt_transdermal_gel_body_identical` | `MATCH_REASON` | BMS Progestogen Selection / ד"ר סרבניק | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `SCR_TD_UTRO_GLP1_ORAL_PROG_ABSORPTION_PENALTY` | `opt_transdermal_gel_body_identical` | `CON` | BMS Consensus on GLP-1 & Oral HRT Progestogens 2024 | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `SCR_TD_UTRO_PRIOR_ORAL_SUBOPTIMAL_ADVANTAGE` | `opt_transdermal_gel_body_identical` | `MATCH_REASON` | Red Whale Switching & Titrating HRT 06 / Case 1 | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `SCR_TD_UTRO_SLEEP_GABA_SYNERGY` | `opt_transdermal_gel_body_identical` | `MATCH_REASON` | ACOG CPG 13 (2026) / ד"ר סרבניק | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `SCR_TD_UTRO_MIGRAINE_STEADY_SERUM_E2` | `opt_transdermal_gel_body_identical` | `MATCH_REASON` | BMS Migraine & HRT / Red Whale 04 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `SCR_TD_UTRO_PATCH_DISQUALIFIED_GEL_ONLY_NOTE` | `opt_transdermal_gel_body_identical` | `MATCH_REASON` | Red Whale Troubleshooting HRT 04 | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `SCR_MIRENA_AGE_60_CAUTION` | `opt_mirena_plus_transdermal_e2` | `CON` | NICE NG23 2024 / BMS Timing Hypothesis | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `SCR_MIRENA_ALREADY_IN_PLACE_VALID` | `opt_mirena_plus_transdermal_e2` | `MATCH_REASON` | BMS / FSRH 5-Year Mirena Endometrial Rule | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `SCR_MIRENA_EXPIRED_REPLACEMENT_CONTINUITY` | `opt_mirena_plus_transdermal_e2` | `MATCH_REASON` | BMS / FSRH 5-Year Mirena Endometrial Rule / Case 7 | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `SCR_MIRENA_DUAL_CONTRACEPTION_BENEFIT` | `opt_mirena_plus_transdermal_e2` | `MATCH_REASON` | FSRH Perimenopausal Contraception / Red Whale | `knowledge/summaries/07-poi-early-menopause-and-contraception.md` |
| `SCR_MIRENA_HEAVY_BLEEDING_ANEMIA_FIBROIDS` | `opt_mirena_plus_transdermal_e2` | `MATCH_REASON` | NICE NG88 Heavy Menstrual Bleeding / BMS | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `SCR_MIRENA_BYPASS_GI_GLP1_INDUCERS_BARIATRIC` | `opt_mirena_plus_transdermal_e2` | `MATCH_REASON` | BMS GLP-1 & Enzyme Inducers Statement / Red Whale 14 | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `SCR_MIRENA_HIGH_ENDOMETRIAL_RISK_PROTECTION` | `opt_mirena_plus_transdermal_e2` | `MATCH_REASON` | BMS Management of Unscheduled Bleeding 2024 | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `SCR_DUPHASTON_AGE_60_CAUTION` | `opt_transdermal_e2_plus_duphaston` | `CON` | NICE NG23 2024 / BMS Timing Hypothesis | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `SCR_DUPHASTON_GLP1_ORAL_ABSORPTION_PENALTY` | `opt_transdermal_e2_plus_duphaston` | `CON` | BMS GLP-1 & Oral Progestogens 2024 | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `SCR_DUPHASTON_PRIOR_ORAL_SUBOPTIMAL_ADVANTAGE` | `opt_transdermal_e2_plus_duphaston` | `MATCH_REASON` | Red Whale Switching HRT 06 | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `SCR_EVOREL_CONTI_AGE_60_CAUTION` | `opt_evorel_conti_patch` | `CON` | NICE NG23 2024 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `SCR_EVOREL_CONTI_GLP1_OR_SOY_BYPASS_BONUS` | `opt_evorel_conti_patch` | `MATCH_REASON` | BMS GLP-1 Statement 2024 / Evorel Conti SmPC | `knowledge/summaries/09-unscheduled-bleeding-side-effects-interactions-and-stopping.md` |
| `SCR_ORAL_TRANSDERMAL_PREFERRED_PENALTY` | `opt_oral_mht_regimen` | `CON` | NICE NG23 / BMS / ACOG SHBG & TBG | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `SCR_ORAL_PRIOR_SUBOPTIMAL_PENALTY` | `opt_oral_mht_regimen` | `CON` | Red Whale Switching HRT 06 / Case 1 | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `SCR_ACTIVELLE_TRANSDERMAL_PREFERRED_PENALTY` | `opt_oral_activelle_eviana` | `CON` | NICE NG23 / BMS SHBG & VTE | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `SCR_ACTIVELLE_PRIOR_SUBOPTIMAL_PENALTY` | `opt_oral_activelle_eviana` | `CON` | Red Whale Switching HRT 06 / Case 1 | `knowledge/summaries/10-israeli-formulary-clinical-cases-and-design-alignment.md` |
| `SCR_NOVOFEM_TRANSDERMAL_PREFERRED_PENALTY` | `opt_oral_novofem_cyclic` | `CON` | NICE NG23 / BMS | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `SCR_ANGELIQ_TRANSDERMAL_PREFERRED_PENALTY` | `opt_oral_angeliq` | `CON` | NICE NG23 / BMS | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `SCR_ANGELIQ_CONTROLLED_HTN_ANTI_MINERALOCORTICOID` | `opt_oral_angeliq` | `MATCH_REASON` | Angeliq SmPC / ד"ר סרבניק | `knowledge/summaries/04-progestogen-selection-and-endometrial-protection.md` |
| `SCR_DUAVIVE_MENINGIOMA_OR_PROG_INTOLERANCE_PROMOTION` | `opt_duavive_progestogen_free` | `MATCH_REASON` | EMA / BMS Progestogen-Free TSEC Option | `knowledge/summaries/06-cancer-risks-osteoporosis-and-brca-carriers.md` |
| `SCR_DUAVIVE_TRANSDERMAL_PREFERRED_PENALTY` | `opt_duavive_progestogen_free` | `CON` | NICE NG23 / BMS VTE | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `SCR_LIVIAL_HSDD_ANDROGENIC_BENEFIT` | `opt_oral_livial_tibolone` | `MATCH_REASON` | BMS / Red Whale Types of HRT 03 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_LIVIAL_TRANSDERMAL_PREFERRED_PENALTY` | `opt_oral_livial_tibolone` | `CON` | NICE NG23 / BMS | `knowledge/summaries/03-systemic-mht-regimens-routes-and-dosing.md` |
| `SCR_VEOZA_PROMOTED_WHEN_MHT_BLOCKED_OR_AGE_60` | `opt_nonhormonal_nk3_veoza` | `MATCH_REASON` | BMS Consensus Non-Hormonal Treatments 2026 / ACOG 2026 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_VEOZA_REASON_MHT_BLOCKED` | `opt_nonhormonal_nk3_veoza` | `MATCH_REASON` | BMS Non-Hormonal 2026 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_VEOZA_REASON_AGE_60` | `opt_nonhormonal_nk3_veoza` | `MATCH_REASON` | AHA PREVENT / BMS 2026 | `knowledge/summaries/05-cardiovascular-vte-and-metabolic-risk.md` |
| `SCR_VEOZA_MODERATE_SEVERE_VMS_BONUS` | `opt_nonhormonal_nk3_veoza` | `MATCH_REASON` | SKYLIGHT Trials / ACOG CPG 13 (2026) | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_SSRI_PROMOTED_MHT_BLOCKED_OR_AGE_60` | `opt_nonhormonal_snri_ssri` | `MATCH_REASON` | BMS Non-Hormonal Treatments 2026 / ACOG 2026 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_SSRI_BREAST_CA_TAMOXIFEN_CYP2D6_SAFE` | `opt_nonhormonal_snri_ssri` | `MATCH_REASON` | BMS Non-Hormonal 2026 / Red Whale Drug Interactions 14 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_SSRI_MOOD_ANXIETY_DUAL_BENEFIT` | `opt_nonhormonal_snri_ssri` | `MATCH_REASON` | ACOG CPG 13 (2026) / BMS Non-Hormonal 2026 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_GABA_PROMOTED_MHT_BLOCKED` | `opt_nonhormonal_gabapentin_oxy_cbt` | `MATCH_REASON` | BMS Non-Hormonal Treatments 2026 / NICE NG23 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_GABA_NIGHT_SWEATS_SLEEP_BENEFIT` | `opt_nonhormonal_gabapentin_oxy_cbt` | `MATCH_REASON` | ACOG CPG 13 (2026) / BMS Non-Hormonal 2026 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
| `SCR_GABA_OXYBUTYNIN_UNDER_65_URINARY_URGENCY` | `opt_nonhormonal_gabapentin_oxy_cbt` | `MATCH_REASON` | BMS Non-Hormonal 2026 | `knowledge/summaries/08-gsm-sexual-health-and-non-hormonal-therapies.md` |
