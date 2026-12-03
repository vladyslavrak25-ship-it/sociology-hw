"""Preliminary Türkiye data-quality audit; no forecast or religiosity rates.
Usage: python audit.py --wvs PATH [--evs PATH]
EVS is audited independently until the official merge syntax is validated.
"""
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

FIELDS = ("S001 S002 S002EVS S002VS S003 S006 S007_01 S020 S021 "
          "S017 S018 X001 X002 X003 F024 F025 F028 F050 F066 F028B F034 F063").split()
ITEMS = "F024 F025 F028 F050 F066 F028B F034 F063".split()


def load(path, source, out):
    # pandas reads Stata directly; no pyreadstat or optional DLL required.
    print(f"Opening {source}: {path}", flush=True)
    with pd.read_stata(path, iterator=True, convert_categoricals=False,
                       convert_dates=False) as reader:
        variable_labels = reader.variable_labels()
        value_tables = reader.value_labels()
        lookup = {name.upper(): name for name in variable_labels}
        required = {"S003", "S020", "X001", "X002", "X003"}
        if required - lookup.keys():
            raise ValueError(f"{source}: missing required columns: {required - lookup.keys()}")
        selected = [lookup[v] for v in FIELDS if v in lookup]
        # Stata stores label-table names separately from variable names.
        varlist = getattr(reader, "_varlist", getattr(reader, "varlist", None))
        lbllist = getattr(reader, "_lbllist", getattr(reader, "lbllist", None))
        if varlist is None or lbllist is None:
            raise RuntimeError("Cannot verify Stata value-label associations in this pandas version.")
        associations = dict(zip(varlist, lbllist))
        docs = {}
        for v in FIELDS:
            name = lookup.get(v)
            docs[v] = {
                "available": name is not None,
                "original_name": name,
                "label": variable_labels.get(name),
                "value_labels": {str(k.item() if isinstance(k, np.generic) else k): str(vv) for k, vv in value_tables.get(associations.get(name), {}).items()},
            }
        (out / f"{source}_metadata.json").write_text(
            json.dumps(docs, ensure_ascii=False, indent=2, default=str), encoding="utf-8"
        )

        parts = []
        scanned = 0
        kept = 0
        while True:
            try:
                chunk = reader.read(nrows=5000, columns=selected,
                                    convert_categoricals=False, convert_dates=False)
            except StopIteration:
                break
            if chunk.empty:
                break
            scanned += len(chunk)
            chunk.columns = chunk.columns.str.upper()
            turkey = chunk.loc[pd.to_numeric(chunk["S003"], errors="coerce") == 792].copy()
            if not turkey.empty:
                parts.append(turkey)
                kept += len(turkey)
            if scanned % 50000 == 0:
                print(f"{source}: scanned {scanned:,}; Türkiye {kept:,}", flush=True)

    if not parts:
        raise ValueError(f"{source}: no Türkiye records (ISO 792)")
    df = pd.concat(parts, ignore_index=True)
    print(f"{source}: loaded {len(df):,} Türkiye records", flush=True)
    return df, docs


def num(df, name):
    if name not in df:
        return pd.Series(np.nan, index=df.index)
    return pd.to_numeric(df[name], errors="coerce")


def audit(df, docs, source):
    inventory, availability, cohorts, weights, agreement, coverage = [], [], [], [], [], []
    keys = ["S020"] + [k for k in ("S021", "S002VS") if k in df]
    for key, g in df.groupby(keys, dropna=False):
        key = key if isinstance(key, tuple) else (key,)
        label = {"source": source, **dict(zip(keys, key))}
        rid = g.get("S007_01", pd.Series(np.nan, index=g.index))
        rid = rid[rid.notna() & (pd.to_numeric(rid, errors="coerce") > 0)]
        inventory.append({**label, "n": len(g), "n_age_18plus": int((num(g,"X003") >= 18).sum()),
                          "n_usable_id": len(rid), "duplicate_ids_within_group": int(rid.duplicated().sum()),
                          "exclude_1996_main": bool(source == "WVS" and key[0] == 1996)})
        for var in ("S017", "S018"):
            w = num(g, var)
            good = w[np.isfinite(w) & (w > 0)]
            weights.append({**label, "variable": var, "available": docs[var]["available"],
                            "n": len(g), "n_positive": len(good), "n_zero": int((w == 0).sum()),
                            "n_negative": int((w < 0).sum()), "n_missing": int(w.isna().sum()),
                            "min": good.min(), "max": good.max(), "mean": good.mean(),
                            "kish_effective_n": good.sum()**2 / (good**2).sum() if len(good) else np.nan})
        for var in ITEMS:
            x = num(g, var)
            known = {float(k) for k in docs[var]["value_labels"] if str(k).lstrip("-").replace(".", "", 1).isdigit()}
            availability.append({**label, "variable": var, "available_in_file": docs[var]["available"],
                                 "n_total": len(g), "n_nonnegative_candidate": int((x >= 0).sum()),
                                 "n_system_missing": int(x.isna().sum()), "n_other_negative": int((x < -5).sum()),
                                 "n_unlabelled_nonnegative": int(((x >= 0) & ~x.isin(known)).sum()) if known else np.nan,
                                 **{f"code_{k}": int((x == k).sum()) for k in range(-5, 0)}})
        birth, age, sex = num(g, "X002"), num(g, "X003"), num(g, "X001")
        year = num(g, "S020")
        valid = (age.between(18, 120) & birth.between(1850, 2022) &
                 (year - birth - age).abs().le(1))
        coverage.append({**label, "n_total": len(g), "n_plausible_adult_birth_age": int(valid.sum()),
                         "n_missing_birth": int((birth.isna() | (birth < 0)).sum()),
                         "n_missing_age": int((age.isna() | (age < 0)).sum())})
        temp = pd.DataFrame({"cohort_start": (birth[valid] // 10 * 10).astype(int),
                             "sex_code": sex[valid]})
        for (c, s), n in temp.groupby(["cohort_start", "sex_code"], dropna=False).size().items():
            cohorts.append({**label, "cohort_start": c, "sex_code": s, "n": n})
        if docs["F024"]["available"] and docs["F025"]["available"]:
            # Raw coded cross-tab only; no assumed recoding or population estimates.
            a = num(g, "F024").fillna("system_missing")
            b = num(g, "F025").fillna("system_missing")
            for (x, y), n in pd.DataFrame({"a": a, "b": b}).groupby(["a", "b"], sort=False).size().items():
                agreement.append({**label, "F024_code": x, "F025_code": y, "n": n})
    return dict(survey_inventory=inventory, variable_availability=availability,
                cohort_sizes=cohorts, weight_audit=weights, belonging_crosstab=agreement,
                demographic_coverage=coverage)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--wvs", type=Path, required=True)
    p.add_argument("--evs", type=Path)
    p.add_argument("--out", type=Path, default=Path("audit_results"))
    args = p.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    results = {}
    for source, path in (("WVS", args.wvs), ("EVS", args.evs)):
        if path is None:
            continue
        df, docs = load(path, source, args.out)
        for name, rows in audit(df, docs, source).items():
            results.setdefault(name, []).extend(rows)
    for name, rows in results.items():
        pd.DataFrame(rows).to_csv(args.out / (name + ".csv"), index=False)
    print("Audit complete:", args.out.resolve())
    print("Only aggregated tables and metadata exported. No forecasts.")
    print("Sources audited separately; not a completed IVS merge.")


if __name__ == "__main__":
    main()
