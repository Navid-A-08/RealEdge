// RealEdge math: deflated Sharpe ratio and minimum backtest length.
// References:
//   Bailey, D. H. and Lopez de Prado, M. (2014). The Deflated Sharpe Ratio:
//     Correcting for Selection Bias, Backtest Overfitting and Non-Normality.
//     Journal of Portfolio Management, 40(5), 94-107.
//   Bailey, D. H., Borwein, J., Lopez de Prado, M. and Zhu, Q. J. (2014).
//     Pseudo-Mathematics and Financial Charlatanism: The Effects of Backtest
//     Overfitting on Out-of-Sample Performance. Notices of the AMS, 61(5), 458-471.

var EULER_GAMMA = 0.5772156649015329;

// Standard normal CDF, built on the complementary error function.
function normCdf(x) {
  if (!isFinite(x)) return x > 0 ? 1 : 0;
  var z = Math.abs(x) / Math.SQRT2;
  var t = 1 / (1 + 0.5 * z);
  // Numerical Recipes erfc, fractional error < 1.2e-7 everywhere.
  var r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 +
    t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 +
    t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? 1 - 0.5 * r : 0.5 * r;
}

// Inverse standard normal CDF (Acklam's algorithm, relative error < 1.2e-9).
function normInv(p) {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
    1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  var b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
    6.680131188771972e+01, -1.328068155288572e+01];
  var c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
    -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  var d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
    3.754408661907416e+00];
  var pl = 0.02425, q, r;
  if (p < pl) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  q = p - 0.5;
  r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// Expected maximum of N independent standard normal draws
// (the factor inside the deflated Sharpe ratio's benchmark).
function expectedMaxZ(n) {
  if (n <= 1) return 0;
  return (1 - EULER_GAMMA) * normInv(1 - 1 / n) +
    EULER_GAMMA * normInv(1 - 1 / (n * Math.E));
}

// Main calculation.
//   sharpeAnnual   observed Sharpe ratio, annualised
//   years          backtest length in years
//   periodsPerYear 252 daily, 52 weekly, 12 monthly
//   trials         number of strategies tried (N >= 1)
//   skew           skewness of returns (0 for normal)
//   kurt           kurtosis of returns, not excess (3 for normal)
//   trialVarAnnual optional: variance of the annualised Sharpe ratios across
//                  the trials. If omitted, assumes the trials had no edge, so
//                  their Sharpe ratios vary only by sampling noise (1 / T per period).
function evaluate(o) {
  var ppy = o.periodsPerYear;
  var T = Math.round(o.years * ppy);
  var n = Math.max(1, Math.round(o.trials));
  var sr = o.sharpeAnnual / Math.sqrt(ppy);
  var skew = o.skew, kurt = o.kurt;
  if (T < 2) return { error: "The backtest needs at least two periods of data." };
  var trialVar = (o.trialVarAnnual != null) ? o.trialVarAnnual / ppy : 1 / T;
  var ez = expectedMaxZ(n);
  var sr0 = Math.sqrt(trialVar) * ez;
  var denomSq = 1 - skew * sr + (kurt - 1) / 4 * sr * sr;
  if (!(denomSq > 0)) {
    return { error: "These skewness and kurtosis values don't fit together with this Sharpe ratio. Check them, or reset them to 0 and 3." };
  }
  var dsr = normCdf((sr - sr0) * Math.sqrt(T - 1) / Math.sqrt(denomSq));
  var psr = normCdf(sr * Math.sqrt(T - 1) / Math.sqrt(denomSq));
  var minYears = (n > 1 && o.sharpeAnnual > 0) ? Math.pow(ez / o.sharpeAnnual, 2) : (n > 1 ? Infinity : 0);
  return {
    periods: T,
    trials: n,
    probReal: dsr,
    probRealSingle: psr,
    luckyBestAnnual: sr0 * Math.sqrt(ppy),
    minYears: minYears
  };
}


export { normCdf, normInv, expectedMaxZ, evaluate };
