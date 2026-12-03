"""Audit and preliminary descriptive analysis of Türkiye WVS (no forecasts).

Run: python audit_and_describe.py --wvs PATH
All outputs are local aggregates. EVS is not merged by this script.
Review the metadata, national questionnaires and mapping_report before
treating any provisional estimates as final.
"""
import argparse
import re
from pathlib import Path
import numpy as np
import pandas as pd
from audit import load, audit, num

def normalize(s):
    return re.sub(r"[^a-z0-9]+", " ", str(s).lower()).strip()

def labels(docs, var):
    return {float(k): normalize(v) for k, v in docs.get(var, {}).get("value_labels", {}).items()
            if re.fullmatch(r"-?\d+(\.\d+)?", str(k))}

def binary(df, docs, var, kind, report):
    lab = labels(docs, var)
    mapping = {}
    for code, label in lab.items():
        if code < 0:
            continue
        if kind == "yesno":
            if label in ("yes", "no"):
                mapping[code] = int(label == "yes")
        elif kind == "attendance":
            if label in ("more than once a week", "once a week", "once a month",
                         "at least once a month", "once or twice a month"):
                mapping[code] = 1
            elif any(t in label for t in ("holy day", "holiday", "christmas", "easter",
                                            "once a year", "less often", "seldom", "never")):
                mapping[code] = 0
        elif kind == "prayer":
            if any(t in label for t in ("daily", "every day", "times a day", "once a day",
                        "times a week", "once a week", "once a month", "times a month",
                        "at least once a month", "several times per week", "once per week",
                        "once per month")) and not any(t in label for t in ("less", "seldom")):
                mapping[code] = 1
            elif any(t in label for t in ("year", "less often", "seldom", "never")):
                mapping[code] = 0
        elif kind == "muslim":
            # Common dictionary F025 categories 0-9 only; do not treat missing as no.
            if code == 5 and label in ("muslim", "moslem", "islam"):
                mapping[code] = 1
            elif code in range(10) and code != 5 and any(t in label for t in
                        ("denomination", "catholic", "protestant", "orthodox", "jew",
                         "hindu", "buddhist", "christian", "other", "none", "no religion")):
                mapping[code] = 0
    if kind == "prayer":
        question = normalize(docs.get(var, {}).get("label"))
        if "pray" not in question or "outside" not in question:
            mapping = {}
    if set(mapping.values()) != {0, 1}:
        mapping = {}
    x = num(df, var)
    # Unmapped responses stay missing; inspect all codes in raw_code_counts.
    report.append({"variable": var, "kind": kind, "mapping": str(mapping),
                   "n_mapped": int(x.isin(mapping).sum()),
                   "n_nonnegative_unmapped": int(((x >= 0) & ~x.isin(mapping)).sum()),
                   "status": "provisional" if mapping else "not_recoded"})
    return x.map(mapping)

def rates(g, col):
    x = g[col]
    valid = x.notna() & g.w.notna()
    w = g.loc[valid, "w"]
    return {"n": int(valid.sum()), "weight_sum": float(w.sum()),
            "effective_n": float(w.sum()**2 / (w**2).sum()) if len(w) else np.nan,
            "pct": float(100 * (x[valid] * w).sum() / w.sum()) if len(w) else np.nan}

def write(rows, out, name):
    pd.DataFrame(rows).to_csv(out / (name + ".csv"), index=False)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--wvs", type=Path, required=True)
    p.add_argument("--out", type=Path, default=Path("audit_results"))
    args = p.parse_args()
    out = args.out
    out.mkdir(parents=True, exist_ok=True)
    df, docs = load(args.wvs, "WVS", out)
    for name, rows in audit(df, docs, "WVS").items():
        write(rows, out, name)
    keys = ["S020"] + [v for v in ("S021", "S002VS") if v in df]
    raw = []
    for key, g in df.groupby(keys, dropna=False):
        key = key if isinstance(key, tuple) else (key,)
        for v in ("F024","F025","F028","F050","F066","F028B","F034","F063","X001","X002","X003"):
            if v not in g:
                continue
            for code, n in g[v].value_counts(dropna=False).items():
                raw.append({**dict(zip(keys,key)), "variable": v, "code": code, "n": n})
    write(raw, out, "raw_code_counts")
    report = []
    df["believing"] = binary(df, docs, "F050", "yesno", report)
    df["belonging_direct"] = binary(df, docs, "F024", "yesno", report)
    # F024 is structurally missing for all Turkish WVS waves in v4.1.
    # F025 measures declared denomination, not formal membership.
    denomination = labels(docs, "F025")
    expected = set(range(10))
    if not expected.issubset(denomination) or "not belong" not in denomination[0]:
        raise ValueError("F025 denomination labels do not match the audited WVS dictionary.")
    affiliation_mapping = {float(k): int(k != 0) for k in expected}
    x = num(df, "F025")
    df["belonging"] = x.map(affiliation_mapping)
    report.append({"variable":"F025","kind":"declared_affiliation_proxy",
                   "mapping":str(affiliation_mapping),"n_mapped":int(df.belonging.notna().sum()),
                   "n_nonnegative_unmapped":int(((x>=0)&df.belonging.isna()).sum()),
                   "status":"provisional; 1990 unusable; 1996 sensitivity only; 2001 verify absence of zero category"})
    df["muslim"] = binary(df, docs, "F025", "muslim", report)
    df["attendance"] = binary(df, docs, "F028", "attendance", report)
    df["prayer"] = binary(df, docs, "F066", "prayer", report)
    # General daily prayer is NOT the same as private prayer outside services.
    # F028B is available in 2011 and 2018. Keep it distinct from F066.
    prayer_labels = labels(docs, "F028B")
    if prayer_labels.get(1.0) != "several times a day" or prayer_labels.get(2.0) != "once a day" or not set(range(1,9)).issubset(prayer_labels):
        raise ValueError("F028B labels do not match audited WVS v4.1 dictionary.")
    daily_mapping = {float(k): int(k <= 2) for k in range(1,9)}
    x = num(df, "F028B")
    df["daily_prayer"] = x.map(daily_mapping)
    report.append({"variable":"F028B","kind":"daily_prayer_any_setting",
                   "mapping":str(daily_mapping),"n_mapped":int(df.daily_prayer.notna().sum()),
                   "n_nonnegative_unmapped":int(((x>=0)&df.daily_prayer.isna()).sum()),
                   "status":"provisional; not necessarily private; 2011 and 2018 only"})
    w = num(df, "S017")
    df["w"] = w.where(np.isfinite(w) & (w > 0))
    report.append({"variable":"S017", "kind":"weight", "mapping":"positive finite only",
                   "n_mapped":int(df.w.notna().sum()), "status":"provisional; verify weight definition"})
    write(report, out, "mapping_report")
    age, birth, year = num(df,"X003"), num(df,"X002"), num(df,"S020")
    adult = age.between(18,120)
    plausible = birth.between(1850,2022) & (year-birth-age).abs().le(1)
    df["cohort"] = (birth // 10 * 10).where(adult & plausible)
    df = df.loc[adult].copy()
    dims = ["believing","belonging","attendance","muslim","prayer","daily_prayer","belonging_direct"]
    waves, cohorts, profiles, gender, muslim_profiles = [], [], [], [], []
    for key, g in df.groupby(keys, dropna=False):
        key = key if isinstance(key, tuple) else (key,)
        tag = {**dict(zip(keys,key)), "exclude_1996_main":bool(key[0] == 1996), "affiliation_1990_unusable":bool(key[0] == 1990), "affiliation_2001_review":bool(key[0] == 2001)}
        for v in dims:
            waves.append({**tag,"indicator":v,**rates(g,v)})
        groups = [("all",g)] + list(g.groupby("cohort",dropna=True))
        for cohort, h in groups:
            for v in dims:
                if cohort != "all":
                    cohorts.append({**tag,"cohort":cohort,"indicator":v,**rates(h,v)})
            for columns, target in [(dims[:3],profiles),(["believing","muslim","attendance"],muslim_profiles)]:
                z = h.dropna(subset=columns+["w"])
                if z.empty:
                    continue
                for i in range(8):
                    bits = [(i >> 2)&1,(i >> 1)&1,i&1]
                    m = np.ones(len(z),dtype=bool)
                    for col, b in zip(columns,bits):
                        m &= z[col].to_numpy() == b
                    target.append({**tag,"cohort":cohort,"profile":"".join(map(str,bits)),
                                   "n":int(m.sum()),"n_complete":len(z),
                                   "pct":100*z.loc[m,"w"].sum()/z.w.sum()})
            for sex, k in h.groupby("X001",dropna=True):
                if normalize(docs["X001"]["value_labels"].get(sex, "")) not in ("male","female","man","woman"):
                    # Some pyreadstat versions use integer keys; consult normalized labels.
                    if labels(docs,"X001").get(float(sex)) not in ("male","female","man","woman"):
                        continue
                paired = k.dropna(subset=["attendance","daily_prayer","w"]).copy()
                if paired.empty:
                    continue
                paired["daily_prayer_no_monthly_attendance"] = ((paired.daily_prayer==1)&(paired.attendance==0)).astype(int)
                for v in ("attendance","daily_prayer","daily_prayer_no_monthly_attendance"):
                    gender.append({**tag,"cohort":cohort,"sex_code":sex,"indicator":v,**rates(paired,v)})
    for name, rows in [("wave_summary_provisional",waves),("cohort_summary_provisional",cohorts),
                       ("profiles_provisional",profiles),("muslim_profiles_provisional",muslim_profiles),
                       ("gender_paired_provisional",gender)]:
        write(rows,out,name)
    print("Completed local audit and provisional descriptive tables:",out.resolve())
    print("Check mapping_report, raw_code_counts, weights, missingness and small cells.")
    print("1996 flagged; affiliation 1990 unusable, 2001 review. No models, forecasts or EVS merge.")

if __name__ == "__main__":
    main()
