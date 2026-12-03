# Final internal verification — 3 December 2026

This is an internal reproducibility and compliance check, not an independent instructor review.

| Requirement / check | Status | Evidence or limitation |
|---|---|---|
| Public personal repository | Verified | Repository metadata reports public |
| Personal forecast preserved | Verified | Blob SHA at the original commit 7b5e91c equals current MY_FORECAST.md; original commit lists only this file |
| Forecast written before data and AI | Not met | Earlier AI discussion and data downloads preceded writing; language editing disclosed in AI log |
| Joint EVS/WVS source | Not met | GESIS authentication blocked EVS microdata; WVS-only; seek instructor acceptance |
| At least three waves | Met for each primary dimension | Belief 3, affiliation proxy 3, attendance 5 admissible waves; six surveys in audit |
| Birth-cohort and wave system | Present | audit_and_describe.py; aggregate inputs; cohort_flags.csv |
| Forecast ranges for three dimensions | Present | forecast_2036.csv, scenario_points.csv and METHODOLOGY.md |
| Historical self-test | Present with limits | backcast_results.csv: 2018 for each dimension, rolling tests for attendance; not blind or long-horizon validated |
| Sensitivity and uncertainty | Present with limits | 1996/2001 variants, leave-one-wave-out, N/effective N thresholds, 2018 extreme missing bounds; no calibrated forecast coverage or complete survey-design variance |
| Sociological interpretation | Present | religiosity_gaps.csv, muslim_profile_summary.csv, gender_gaps.csv, cohort_decomposition.csv; no causal claims |
| One-page scenario | Draft completed | SCENARIO.md, general-reader English prose; student should review |
| Graphs | Present | Five SVG charts generated from the archived data, not synthetic results |
| Final aggregate reproducibility | Verified | All 13 derived CSVs and 5 SVGs matched byte-for-byte after re-reading final_analysis.js and its nine input CSVs from GitHub and executing the computation function again |
| Full end-to-end raw-data rerun | Not independently verified | Original local Python runs were successful; assistant Python/container unavailable. Node CLI wrapper not run in assistant environment; only the pure function was run |
| AI-use log | Both available conversations documented | AI_log.md, AI_prompts.md and AI_prompts_secondary.md; second-chat tier and exact timestamps unverified, missing PDF attachment/reply contents not reconstructed |
| Email submission | Not performed | Student must send new email with repository URL using instructor's exact instructions |

No new raw microdata were uploaded to the repository during this work. Final result claims are conditional on archived aggregate data, and the scenario bounds are not confidence intervals. An independent review can now assess the documented departures and the substantive results.
