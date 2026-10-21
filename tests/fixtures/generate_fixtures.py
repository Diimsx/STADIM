"""
Membangkitkan nilai referensi untuk test STADIM memakai SciPy/NumPy.

Jalankan dari root repo:
    python3 tests/fixtures/generate_fixtures.py

Output: tests/fixtures/distributions.json dan tests/fixtures/regression.json
JANGAN menyunting JSON secara manual. Nilai harus berasal dari SciPy, bukan dari kode TypeScript.
"""
import json
import math
import pathlib
from fractions import Fraction

import numpy as np
import scipy
from scipy import special, stats

OUT = pathlib.Path(__file__).resolve().parent


def f(v):
    return float(v)


# ---------------------------------------------------------------- distribusi
dist = {"scipy_version": scipy.__version__, "numpy_version": np.__version__}

dist["lgamma"] = [[x, f(special.gammaln(x))] for x in [0.1, 0.5, 1, 1.5, 2, 3.7, 10, 50.5, 171, 1000, 1e5]]

zs = [-37, -20, -10, -8, -5, -3.5, -1.96, -1, -0.1, 0, 0.5, 1.96, 3, 6, 8, 10]
dist["norm_cdf"] = [[z, f(stats.norm.cdf(z)), f(stats.norm.sf(z))] for z in zs]

ps = [1e-300, 1e-100, 1e-15, 1e-10, 1e-5, 0.001, 0.025, 0.1, 0.3, 0.5, 0.7, 0.9, 0.975, 0.999, 1 - 1e-10]
dist["norm_ppf"] = [[p, f(stats.norm.ppf(p))] for p in ps]

dfs = [1, 2, 3, 5, 10, 30, 100, 1000]
ts = [0, 0.5, 1, 2.306, 5, 10, 40]
dist["t"] = []
for df in dfs:
    for t in ts:
        dist["t"].append([t, df, f(stats.t.cdf(t, df)), f(stats.t.sf(t, df)), f(2 * stats.t.sf(abs(t), df))])

tp = [0.0005, 0.005, 0.025, 0.05, 0.25, 0.5, 0.75, 0.95, 0.975, 0.995, 0.9995]
dist["t_ppf"] = [[p, df, f(stats.t.ppf(p, df))] for df in dfs for p in tp]

fcases = [(0.5, 1, 1), (1, 1, 8), (4, 1, 8), (10, 1, 8), (50, 1, 28), (3.2, 2, 20), (2.5, 5, 10), (1.1, 10, 10), (7, 3, 100), (120, 1, 8), (1e3, 1, 1000)]
dist["f_sf"] = [[x, d1, d2, f(stats.f.sf(x, d1, d2)), f(stats.f.cdf(x, d1, d2))] for x, d1, d2 in fcases]

ccases = [(0.5, 1), (3.84, 1), (10, 4), (25, 10), (100, 50), (1, 30), (200, 100)]
dist["chi2"] = [[x, k, f(stats.chi2.cdf(x, k)), f(stats.chi2.sf(x, k))] for x, k in ccases]

dist["betainc"] = [
    [x, a, b, f(special.betainc(a, b, x))]
    for (x, a, b) in [(0.5, 0.5, 0.5), (0.1, 0.5, 4), (0.9, 4, 0.5), (0.5, 4, 4), (0.01, 15, 0.5), (0.999, 2, 3), (0.3, 50, 80), (1e-6, 1, 1)]
]

(OUT / "distributions.json").write_text(json.dumps(dist, indent=1))

# ------------------------------------------------------------------ regresi
datasets = {
    "golden_zero_intercept": (list(range(1, 11)), [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.0, 20.2]),
    "negative_slope_nonzero_intercept": ([2, 4, 5, 7, 8, 11, 13], [50.2, 44.1, 42.9, 35.5, 33.0, 24.8, 18.1]),
    "large_x_offset": ([1000001, 1000003, 1000004, 1000008, 1000010, 1000013], [3.2, 4.1, 4.4, 6.0, 6.9, 8.3]),
    "minimal_n3": ([1, 2, 3], [1, 3, 2]),
    "weak_correlation": ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [5.1, 3.9, 6.8, 4.2, 5.5, 7.1, 3.3, 6.0, 4.8, 5.9, 4.1, 6.4]),
    "decimal_values": ([0.5, 1.25, 2.0, 3.75, 4.5, 6.1], [0.12, 0.31, 0.45, 0.93, 1.08, 1.49]),
}

reg = {"scipy_version": scipy.__version__, "numpy_version": np.__version__, "datasets": {}}
for name, (x, y) in datasets.items():
    n = len(x)
    # Besaran inti dihitung EKSAK (pecahan rasional dari literal desimal), lalu dibulatkan ke float.
    # Dengan begitu referensi tidak ikut membawa galat pembulatan (penting untuk data berskala besar).
    X = [Fraction(str(v)) for v in x]
    Y = [Fraction(str(v)) for v in y]
    mx, my = sum(X) / n, sum(Y) / n
    sxx = sum((a - mx) ** 2 for a in X)
    sxy = sum((a - mx) * (b - my) for a, b in zip(X, Y))
    syy = sum((b - my) ** 2 for b in Y)
    B1 = sxy / sxx
    B0 = my - B1 * mx
    fitted_e = [B0 + B1 * a for a in X]
    resid_e = [b - fh for b, fh in zip(Y, fitted_e)]
    SSE = sum(r * r for r in resid_e)
    SSR = syy - SSE
    df = n - 2
    S = math.sqrt(float(SSE / df))
    b1, b0 = f(B1), f(B0)
    se_b1 = S / math.sqrt(float(sxx))
    se_b0 = S * math.sqrt(float(Fraction(1, n) + mx * mx / sxx))
    r2 = float(SSR / syy)
    r = math.copysign(math.sqrt(r2), b1)
    # silang-periksa dengan SciPy (toleransi longgar karena SciPy bekerja dalam float)
    xa, ya = np.array(x, dtype=float), np.array(y, dtype=float)
    lr = stats.linregress(xa, ya)
    assert math.isclose(b1, lr.slope, rel_tol=1e-8), (name, b1, lr.slope)
    assert math.isclose(r, lr.rvalue, rel_tol=1e-8), (name, r, lr.rvalue)
    assert math.isclose(se_b1, lr.stderr, rel_tol=1e-6), (name, se_b1, lr.stderr)
    t_b1 = b1 / se_b1
    t_b0 = b0 / se_b0
    Fv = float((SSR / 1) / (SSE / df))
    row = {
        "x": x, "y": y, "n": n,
        "b0": b0, "b1": b1, "r": r, "r2": r2,
        "adjR2": float(1 - (1 - Fraction(r2)) * (n - 1) / df),
        "seRegression": S, "seB0": se_b0, "seB1": se_b1,
        "tB0": t_b0, "tB1": t_b1,
        "pB0": f(2 * stats.t.sf(abs(t_b0), df)), "pB1": f(2 * stats.t.sf(abs(t_b1), df)),
        "ssRegression": float(SSR), "ssResidual": float(SSE), "ssTotal": float(syy),
        "F": Fv, "pF": f(stats.f.sf(Fv, 1, df)),
        "fitted": [f(v) for v in fitted_e], "residuals": [f(v) for v in resid_e],
        "ci": {},
    }
    for conf in (0.90, 0.95, 0.99):
        tc = stats.t.ppf(1 - (1 - conf) / 2, df)
        row["ci"][str(conf)] = {"tCrit": f(tc), "b0": [b0 - tc * se_b0, b0 + tc * se_b0], "b1": [b1 - tc * se_b1, b1 + tc * se_b1]}
    # Pita kepercayaan rata-rata respons: ŷ(x0) ± tCrit·s·√(1/n + (x0-x̄)²/Sxx), tingkat 95%
    tc95 = stats.t.ppf(0.975, df)
    xmin, xmax = min(X), max(X)
    probes = [xmin, mx, xmax, xmax + (xmax - xmin) / 2]
    row["band95"] = []
    for x0 in probes:
        fit0 = B0 + B1 * x0
        half = tc95 * S * math.sqrt(float(Fraction(1, n) + (x0 - mx) ** 2 / sxx))
        row["band95"].append({"x": float(x0), "fit": float(fit0), "lower": float(fit0) - half, "upper": float(fit0) + half})
    # Interval respons rata-rata dan interval prediksi pada beberapa x (eksak untuk bagian rasional, SciPy untuk t kritis)
    xs_eval = [float(min(X)) - 1.0, float(min(X)), float(mx), float(max(X)), float(max(X)) + 2.0]
    tc95 = stats.t.ppf(0.975, df)
    row["bands95"] = []
    for xe in xs_eval:
        XE = Fraction(str(xe))
        fit = B0 + B1 * XE
        lev = Fraction(1, n) + (XE - mx) ** 2 / sxx
        se_fit = S * math.sqrt(float(lev))
        se_pred = S * math.sqrt(float(1 + lev))
        row["bands95"].append({
            "x": xe, "fit": float(fit),
            "seFit": se_fit, "sePred": se_pred,
            "ciLower": float(fit) - tc95 * se_fit, "ciUpper": float(fit) + tc95 * se_fit,
            "piLower": float(fit) - tc95 * se_pred, "piUpper": float(fit) + tc95 * se_pred,
        })
    reg["datasets"][name] = row

(OUT / "regression.json").write_text(json.dumps(reg, indent=1))
print("ok", scipy.__version__)
