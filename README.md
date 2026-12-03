# Religion in Türkiye, 2036
### Believing, belonging and practice across generations

> **Read the interactive research article:** [Religion in Türkiye, 2036](https://vladyslavrak25-ship-it.github.io/sociology-hw/) (GitHub Pages address; the repository owner must enable publishing from `main` / `(root)` if not already enabled). [Site source](index.html) · [Presentation and test notes](SITE_CHECK.md).
>
> Local preview: from the repository root run `python -m http.server 8000` and open `http://localhost:8000/`. No JavaScript packages or build step are needed. Opening the HTML directly as a local file may block CSV loading.

**Research question:** What might religion in Türkiye look like in 2036, and how do belief, declared religious affiliation and public practice relate to one another?

**Main conclusion:** The three dimensions do not necessarily move together. Declared affiliation is relatively stable in the admissible WVS waves, while belief and daily prayer fell between 2011 and 2018 and monthly service attendance rose. The gender comparison demonstrates why public attendance alone cannot represent religious practice as a whole.

> Scope: WVS-only analysis, not the complete joint EVS/WVS dataset requested by the assignment. GESIS authentication prevented access to EVS Trend microdata. The published Pew comparison is external evidence, not an EVS substitute. The most recent Turkish WVS observation in this file is 2018, not 2026.

## 1. Results at a glance

| Dimension | Last observed (2018) | Central 2036 scenario | Scenario range |
|---|---:|---:|---:|
| Believing | 95.3% | 95.3% | 79.7–100% |
| Belonging | 98.8% | 98.8% | 95.9–100% |
| Monthly attendance | 42.1% | 42.1% | 22.7–63.2% |

![Scenario ranges](figures/forecast_2036.svg)

Central estimates use persistence, chosen separately for each dimension after retrospective comparisons. Ranges are **heuristic scenario envelopes, not confidence or prediction intervals**. They are conditional on historical responses and chosen assumptions; no probability of coverage is claimed. See [methodology](METHODOLOGY.md) and [full precision results](results/forecast_2036.csv).

## 2. Data and measurement

Source: [WVS Trend 1981–2022 v4.1](https://www.worldvaluessurvey.org/WVSEVStrend.jsp); Türkiye (ISO 792), 11,704 records in six surveys. Of these, 11,654 have reported age 18 or above. Analyses use adult valid responses and positive S017 weights; denominators vary by indicator. S017 is constant at 1 in 1990 and 2018. The Kish effective N captures unequal weights, not the full survey design.

| Dimension | Original variable | Operational definition |
|---|---|---|
| Believing | F050 | 1 = believes in God, 0 = no |
| Belonging | F025 | 1–9 = named denomination; 0 = none; proxy for declared affiliation rather than membership |
| Muslim identity | F025 | 5 = Muslim; other valid 0–9 codes = not Muslim |
| Public practice | F028 | 1–3 = at least monthly; 4–8 = less often |
| Daily prayer (descriptive only) | F028B | 1–2 = daily or more often; 3–8 = less often; not necessarily private |

F024 (direct affiliation) and F066 (prayer outside services) are structurally missing in these Turkish WVS waves. Negative codes and unknown values are never counted as negative answers. See [original metadata](results/WVS_metadata.json), [survey inventory](results/survey_inventory.csv), [availability](results/variable_availability.csv), [weights](results/weight_audit.csv), [demographic coverage](results/demographic_coverage.csv).

1996 is retained as sensitivity-only because the [IHSN sampling documentation](https://catalog.ihsn.org/catalog/9093) records exclusion of the predominantly Kurdish southeastern region, not because of its observed results. F025 in 1990 has just 51 valid records (50 adults); [IHSN V144](https://catalog.ihsn.org/catalog/9081/variable/F1/V147?name=V144) independently confirms this. F025 in 2001 has no valid zero category, so it is excluded from the main affiliation forecast and included in sensitivity. This does not demonstrate that the entire country belonged to a religion. WVS Trend labels wave 6 as 2011; a separate IHSN record labels it 2012. We retain the dataset year and do not count it twice.

## 3. Historical change and cohorts

| Year | Belief | Affiliation | Muslim identity | Monthly attendance | Daily prayer |
|---|---:|---:|---:|---:|---:|
| 1990 | — | unusable | unusable | 38.1 | — |
| 1996* | 97.9 | 85.8 | 84.2 | 52.9 | — |
| 2001 | 98.1 | 100.0† | 97.5† | 39.6 | — |
| 2007 | — | 99.0 | 99.0 | 36.0 | — |
| 2011 | 99.2 | 99.3 | 99.1 | 37.7 | 64.1 |
| 2018 | 95.3 | 98.8 | 98.7 | 42.1 | 56.1 |

Percent of valid adult responses; *1996 sensitivity only; †2001 affiliation coding caution. [All denominators and unrounded estimates](results/wave_summary.csv).

![Historical dimensions](figures/historical_trends.svg)

2011–2018: belief fell 3.93 percentage points, affiliation fell 0.48, attendance rose 4.35, and daily prayer fell 8.00. This is not a uniform secularization trajectory.

![Cohorts](figures/cohorts_2018.svg)

Birth decades, not fixed age groups, define cohorts. The main descriptive display requires valid N and Kish effective N ≥50; ≥100 is the stronger comparison. Smaller cells are kept in aggregate calculations but not interpreted separately. In 2018 the four decades 1960s–1990s pass both thresholds for all three dimensions; the 1950s pass 50 only. No clear monotonic belief gradient appears in the large 2018 cohorts. The youngest observed decade has too few adults for a strong conclusion. [Cohort results](results/cohort_summary.csv), [flags](results/cohort_flags.csv), [threshold comparison](results/cohort_thresholds.csv).

The 2011–2018 Kitagawa decomposition describes changes in the weighted valid-response cohort distribution. The within-cohort component is −4.47 pp for belief and +7.68 pp for attendance; broad-cohort sensitivity gives −3.91 and +5.80 pp, respectively. This is descriptive accounting, not a causal estimate of individual change or demographic replacement. Repeated cross-sections cannot independently identify age, period and cohort effects. [Decomposition](results/cohort_decomposition.csv).

## 4. The structure of religiosity

Marginal gaps are computed from separate denominators; they are not respondent profiles. Among Muslims with complete answers, non-belief rose from 0.72% in 2011 (n=1,548) to 3.99% in 2018 (n=2,206). In 2018, 55.62% of this subset believed but attended less than monthly. These results are consistent with a separation of declared identity, belief and practice, not proof that people identify for cultural reasons.

Selection matters: all 31 adult respondents with valid non-Muslim F025 codes in 2018 have F028=-5. This pattern precedes our recoding. All 2,206 complete cases are Muslim; we restrict profile comparisons to Muslim complete cases. The questionnaire/processing mechanism is not established. Of 2,414 adults, 196 lack valid attendance responses; all-negative/all-positive missing-answer bounds are 38.65–46.77% versus 42.06% among valid answers. [Selection cross-tab](results/selection_2018.csv), [selection summary](results/selection_summary.csv), [profiles](results/muslim_profile_summary.csv), [gaps](results/religiosity_gaps.csv).

## 5. Gender and measurement validity

![Paired gender practice](figures/gender_practice.svg)

In the 2018 paired-answer sample, monthly attendance is 64.4% for men and 18.7% for women; daily prayer is 54.4% and 59.6%, respectively. Daily prayer without monthly attendance is 9.3% for men versus 45.8% for women. The sample comprises 1,118 men and 1,073 women. A similar contrast appears in 2011. This demonstrates sensitivity to the choice of indicator, not formal measurement invariance or the causes of the gap. Attendance cannot capture all prayer, fasting or domestic rituals. [Paired rates](results/gender_paired.csv), [gender differences](results/gender_gaps.csv).

External check: Pew's 2011 Turkish Muslim respondents reported 51% monthly mosque attendance (Q34); the WVS Muslim complete-case comparison gives 37.9%. The difference of −13.1 pp warns against treating surveys as interchangeable (different questions, denominators and designs). Pew Q61 asks about prayer outside services, unlike WVS F028B; no direct numerical equivalence is claimed. No Pew observations enter the forecast. [Published benchmarks](results/pew_published_benchmarks.csv), [external comparison](results/external_validation.csv).

## 6. Back-cast and alternative forecasts

![Forecast errors](figures/backcast.svg)

| Indicator | 2018 actual | Persistence prediction | Linear prediction | Absolute errors (pp) |
|---|---:|---:|---:|---:|
| Belief | 95.32 | 99.24 | 100.00 | 3.93 / 4.68 |
| Affiliation | 98.79 | 99.27 | 99.68 | 0.48 / 0.89 |
| Attendance | 42.06 | 37.72 | 36.85 | 4.35 / 5.21 |

Belief and affiliation train on two historical points only. Attendance has three rolling tests (2007, 2011, 2018): MAE 3.23 vs 3.51 pp. The 2018 observations were previously examined descriptively, so this is retrospective pseudo-out-of-sample testing, not blind validation. Persistence is a conservative baseline, not evidence of certainty or a proof of long-run stability.

Leaving one admissible wave out gives linear 2036 ranges 85.2–100% (belief), 97.6–100% (affiliation), 35.7–43.5% (attendance). Including 1996 shifts the attendance trend from 41.2% to 36.5%. The final envelopes include these alternatives. [Back-casts](results/backcast_results.csv), [sensitivity](results/sensitivity_analysis.csv), [scenario points](results/scenario_points.csv).

## 7. Sociological interpretation and the original forecast

The course lecture (Tymofii Brik, Religion and Culture, 23 Nov 2026, sections 02 and 04) discusses secularization, Davie's distinction between believing and belonging, and Stolz's generational socialization mechanism. The data caution against a universal sequence: within-cohort means change, and attendance and prayer diverge. This is not a causal test of socialization, modernization, political authority or existential security. Nor is the observed identity-without-belief pattern the same as Davie's believing-without-belonging concept.

| Original expectation | Evidence |
|---|---|
| Continued belief across generations | High observed belief and central persistence support plausibility; 2011–2018 decline challenges complete stability; future entrants unobserved |
| Stable Muslim identity | 99.1% in 2011 and 98.7% in 2018 are consistent with stability, conditional on coding and responses |
| Public practice falls 20% relative | 2011–2018 attendance instead rose; central forecast is flat; 33.7% (20% below 2018) is inside the scenario range, not the preferred point |
| Private practice falls 10% relative | Daily prayer declined historically; F028B does not isolate private prayer and has only two waves; precise 2036 claim untestable |
| Political context protects belief | Not tested causally |

[Original personal forecast (unchanged)](MY_FORECAST.md). [One-page general-reader scenario](SCENARIO.md).

## 8. Reproduce and inspect

The public repository contains **aggregate outputs only**, not respondent microdata. Obtain WVS Trend v4.1 from the official website after registration. See [methodology and reproduction](METHODOLOGY.md).

- Recreate the raw-data audit and summaries locally with Python: `python audit_and_describe.py --wvs wvs.dta --out audit_results`; `python diagnose_2018.py --wvs wvs.dta --out diagnostic_results`.
- The supplied aggregate inputs are sufficient to reproduce the final analysis without downloading microdata: install Node.js 18+ and run `node final_analysis.js` at the repository root. It regenerates the final derived CSV files and all five SVG charts; no npm dependencies. The same computation function was executed on the archived inputs in the assistant environment.
- The earlier `forecast.py` is a preliminary version, not the final method. The authoritative final script is `final_analysis.js`.
- The original raw-data steps were run by the student on Windows; a fresh raw-data end-to-end rerun by the assistant was not possible. The final numerical checks are recorded in [verification_checks.csv](results/verification_checks.csv).

## 9. Limits and assignment compliance

EVS microdata unavailable; this is not full IVS. No demographic projection was applied; the forecast is national, not a population-reweighted cohort forecast. 2018 is 18 years before the target; no post-2018 observation of the target population is in the model. Missingness, possible response bias, sampling design, coding comparability and future structural change cannot all be quantified. The scenario envelope is not a calibrated forecast interval. All claims are associations or descriptive patterns, not political or other causal effects.

The personal forecast is the first Git commit but was written after earlier AI-assisted planning and data acquisition, contrary to the required order. AI language editing is disclosed. [AI-use log](AI_log.md) records the work, with [main-chat prompts](AI_prompts.md) and [second-chat prompts transcribed from the supplied PDF](AI_prompts_secondary.md). The second chat's tier, exact message timestamps and unavailable attachment/reply contents are not verified. The student must review the final project and confirm the EVS exception with the instructor.

## References

- [World Values Survey / Integrated Values Surveys 1981–2022](https://www.worldvaluessurvey.org/WVSEVStrend.jsp), WVS Trend v4.1.
- [EVS Trend File ZA7503](https://doi.org/10.4232/1.14021), documentation only.
- [IHSN WVS 1990, denomination](https://catalog.ihsn.org/catalog/9081/variable/F1/V147?name=V144); [1996 sampling](https://catalog.ihsn.org/catalog/9093); [2018 Q171](https://catalog.ihsn.org/catalog/12309/variable/F1/V201?name=Q171).
- [Çarkoğlu, Evolving faith: assessing religious dynamics in Turkey (1990–2023), 2026](https://doi.org/10.1080/14683849.2026.2641146), note 16.
- [Pew Research Center, The World's Muslims: Unity and Diversity, 2012](https://www.pewresearch.org/religion/2012/08/09/the-worlds-muslims-unity-and-diversity-executive-summary/), Turkish fieldwork 2011; topline Q34 and Q61.
- Brik, T. (2026). Religion and Culture. Course lecture, Kyiv School of Economics, 23 November.
