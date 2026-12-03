"""Local aggregate diagnostic of 2018 complete-case selection and paired gender rates.
Run: python diagnose_2018.py --wvs wvs.dta
Uses the existing audited Stata loader; exports no individual records.
"""
import argparse
from pathlib import Path
import pandas as pd
import numpy as np
from audit import load, num

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--wvs",required=True,type=Path)
    p.add_argument("--out",default=Path("diagnostic_results"),type=Path)
    a=p.parse_args()
    a.out.mkdir(exist_ok=True,parents=True)
    df,docs=load(a.wvs,"WVS",a.out)
    age=num(df,"X003")
    adult=age.between(18,120)
    w=num(df,"S017")
    weight_ok=np.isfinite(w)&(w>0)
    code=num(df,"F025")
    belief=num(df,"F050")
    attendance=num(df,"F028")
    prayer=num(df,"F028B")
    is_2018=num(df,"S020").eq(2018)
    diag=pd.DataFrame({"F025":code,"F050":belief,"F028":attendance,
                       "adult":adult,"valid_weight":weight_ok,
                       "valid_affiliation":code.isin(range(10)),
                       "valid_belief":belief.isin([0,1]),
                       "valid_attendance":attendance.isin(range(1,9))})
    diag["complete"]=diag[["adult","valid_weight","valid_affiliation","valid_belief","valid_attendance"]].all(axis=1)
    # Raw cross-tab reveals overlapping missingness, including specific negative codes.
    cols=list(diag.columns)
    diag.loc[is_2018].groupby(cols,dropna=False).size().rename("n").reset_index().to_csv(a.out/"selection_2018.csv",index=False)
    rows=[]
    paired=adult & weight_ok & attendance.isin(range(1,9)) & prayer.isin(range(1,9))
    for year in [2011,2018]:
        for sex in [1,2]:
            m=paired & num(df,"S020").eq(year) & num(df,"X001").eq(sex)
            z=w[m]
            if len(z)==0:
                continue
            av=attendance[m].isin([1,2,3])
            pr=prayer[m].isin([1,2])
            for name,event in [("monthly_attendance",av),("daily_prayer",pr),("daily_prayer_no_monthly_attendance",pr & ~av)]:
                rows.append(dict(year=year,sex_code=sex,indicator=name,n=len(z),
                                 pct=100*float(z[event].sum()/z.sum())))
    pd.DataFrame(rows).to_csv(a.out/"gender_paired.csv",index=False)
    print("Selection and paired gender aggregates saved:",a.out.resolve())
if __name__=="__main__":
    main()
