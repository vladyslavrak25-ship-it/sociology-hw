"""PRELIMINARY HISTORICAL VERSION — use final_analysis.js for final results.
WVS-only national scenario forecasts; standard library; no microdata required.
Run: python forecast.py [--input results/wave_summary.csv] [--out legacy_results]
No prayer forecast. The 2018 holdout was already descriptively inspected,
so this is a retrospective pseudo-out-of-sample test, not blind validation.
"""
import argparse
import csv
import itertools
from pathlib import Path
from statistics import mean

YEARS = {"believing": [2001, 2011, 2018],
         "belonging": [2007, 2011, 2018],
         "attendance": [1990, 2001, 2007, 2011, 2018]}

def clip(x):
    return min(100., max(0., x))

def trend(points, year):
    mx = mean(x for x, y in points)
    my = mean(y for x, y in points)
    slope = sum((x-mx)*(y-my) for x,y in points)/sum((x-mx)**2 for x,y in points)
    return my+slope*(year-mx)

def write(path, rows):
    with path.open("w", newline="", encoding="utf-8") as f:
        w=csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--input", type=Path, default=Path("results/wave_summary.csv"))
    p.add_argument("--out", type=Path, default=Path("legacy_results"))
    args=p.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with args.input.open(encoding="utf-8-sig", newline="") as f:
        source=list(csv.DictReader(f))
    def points(indicator, years):
        a=sorted((int(r["S020"]), float(r["pct"])) for r in source
                 if r["indicator"]==indicator and int(r["S020"]) in years and r["pct"])
        if [x for x,y in a] != sorted(years):
            raise ValueError(f"Missing or duplicate observation: {indicator}, {years}")
        return a
    back, forecast, sensitivity = [], [], []
    for name, years in YEARS.items():
        a=points(name,years)
        train=a[:-1]
        last_year, actual=a[-1]
        naive=train[-1][1]
        raw=trend(train,last_year)
        linear=clip(raw)
        e0,e1=abs(naive-actual),abs(linear-actual)
        for model,pred,err,unbounded in [("persistence",naive,e0,naive),("linear",linear,e1,raw)]:
            back.append(dict(indicator=name,training_years=";".join(map(str,years[:-1])),
                             test_year=last_year,model=model,prediction_pct=pred,
                             unbounded_prediction_pct=unbounded,observed_pct=actual,absolute_error_pp=err))
        model="persistence" if e0<=e1 else "linear"
        central=actual if model=="persistence" else clip(trend(a,2036))
        # Scenario envelope, not a probability interval. Each historical pair
        # supplies an annual slope; include zero; add the larger 2018 error as
        # an explicit stress allowance. Bound shares to [0,100].
        slopes=[0.]+[(y2-y1)/(x2-x1) for (x1,y1),(x2,y2) in itertools.combinations(a,2)]
        stress=max(e0,e1)
        lower=clip(actual+(2036-last_year)*min(slopes)-stress)
        upper=clip(actual+(2036-last_year)*max(slopes)+stress)
        forecast.append(dict(indicator=name,year=2036,central_model=model,central_pct=central,
                             lower_scenario_pct=lower,upper_scenario_pct=upper,
                             full_linear_pct=clip(trend(a,2036)),stress_pp=stress,
                             min_historical_slope_pp_per_year=min(slopes),max_historical_slope_pp_per_year=max(slopes)))
        sensitivity.append(dict(indicator=name,variant="main_linear",forecast_pct=clip(trend(a,2036))))
        sensitivity.append(dict(indicator=name,variant="include_1996_linear",forecast_pct=clip(trend(points(name,years+[1996]),2036))))
        if name=="belonging":
            sensitivity.append(dict(indicator=name,variant="include_2001_linear",forecast_pct=clip(trend(points(name,years+[2001]),2036))))
    write(args.out/"backcast_results.csv",back)
    write(args.out/"forecast_2036.csv",forecast)
    write(args.out/"sensitivity_analysis.csv",sensitivity)
    print("Completed retrospective back-cast and 2036 scenario forecasts.")
if __name__=="__main__":
    main()
