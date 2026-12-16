import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { BarChart3, CheckCircle2, Info, Loader2 } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";

const MODEL_COLORS = {
  extra_trees: "#328A85",
  pytorch_mlp: "#E78AAE",
  svm_rbf: "#102A43",
  logistic_regression: "#64748B",
  random_forest: "#F59E0B",
  gradient_boosting: "#6366F1",
};

export default function ModelInfo() {
  const [payload, setPayload] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [cmKey, setCmKey] = useState("extra_trees");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getMetrics()
      .then((d) => {
        setPayload(d);
        const keys = Object.keys(d.comparison || {});
        setSelectedKeys(keys);
        setCmKey(d.metadata?.model_key || keys[0] || "extra_trees");
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="py-20 text-center text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-accent" />
          Loading verified evaluation artifacts...
        </div>
      </AppLayout>
    );
  }

  if (error || !payload) {
    return (
      <AppLayout>
        <Card className="border-danger/40">
          <CardContent className="py-8 text-center text-danger">
            Failed to load model comparison metrics: {error}
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  const { metadata, comparison, evaluation } = payload;
  const activeKey = metadata?.model_key;
  const modelsList = Object.values(comparison || {});
  const visibleModels = modelsList.filter((m) => selectedKeys.includes(m.model_key));

  const toggleKey = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? (prev.length > 1 ? prev.filter((k) => k !== key) : prev) : [...prev, key]
    );
  };

  const barData = visibleModels.map((m) => ({
    name: m.model_name.replace(" Classifier", "").replace(" (Deep Learning)", ""),
    Accuracy: +(m.accuracy * 100).toFixed(2),
    Sensitivity: +(m.recall * 100).toFixed(2),
    Specificity: +(m.specificity * 100).toFixed(2),
    F1: +(m.f1 * 100).toFixed(2),
    "ROC-AUC": +(m.roc_auc * 100).toFixed(2),
  }));

  // Build uniform FPR grid for overlaid ROC curves
  const rocGrid = [0, 0.01, 0.02, 0.05, 0.1, 0.2, 0.4, 0.7, 1.0].map((fprTarget) => {
    const pt = { fpr: fprTarget };
    visibleModels.forEach((m) => {
      const curve = evaluation?.models?.[m.model_key]?.roc_curve;
      if (!curve) return;
      let bestTpr = 0;
      for (let i = 0; i < curve.fpr.length; i++) {
        if (curve.fpr[i] <= fprTarget + 1e-6) bestTpr = curve.tpr[i];
      }
      pt[m.model_key] = +(bestTpr * 100).toFixed(2);
    });
    return pt;
  });

  // Build calibration curve grid
  const calData = [];
  visibleModels.forEach((m) => {
    const cal = evaluation?.models?.[m.model_key]?.calibration_curve;
    if (!cal) return;
    cal.prob_pred.forEach((pp, idx) => {
      calData.push({
        model: m.model_key,
        bin: +(pp * 100).toFixed(1),
        observed: +(cal.prob_true[idx] * 100).toFixed(1),
      });
    });
  });

  const cmModel = comparison?.[cmKey];
  const cmEval = evaluation?.models?.[cmKey];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Model Comparison Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">
              All 6 models evaluated identically on the 114 held-out WDBC test samples (72 Benign, 42 Malignant) after 5-fold CV on the 455 training set.
            </p>
          </div>
          <Badge className="self-start bg-accent text-accent-foreground">
            Active Default: {metadata?.model_name}
          </Badge>
        </div>

        <DisclaimerBanner compact />

        {/* Methodology Note */}
        <Card className="border-accent/40 bg-secondary/40">
          <CardContent className="pt-5 text-sm flex items-start gap-3">
            <Info className="h-5 w-5 text-accent shrink-0 mt-0.5" />
            <div className="space-y-1 text-muted-foreground">
              <p>
                <strong className="text-foreground">Model Selection Without Test Snooping:</strong>{" "}
                The active default model (<strong>{metadata?.model_name}</strong>) was chosen strictly by
                5-fold Stratified Cross-Validation on the 455-sample training partition (CV ROC-AUC{" "}
                <strong>{comparison?.[activeKey]?.cv_5fold?.roc_auc_mean}</strong>, CV Recall{" "}
                <strong>{comparison?.[activeKey]?.cv_5fold?.recall_mean}</strong>, p99 inference{" "}
                <strong>{comparison?.[activeKey]?.inference_latency_ms?.p99} ms</strong>).
              </p>
              <p>
                On the single 114-sample held-out test split, <strong>Extra Trees Classifier</strong>{" "}
                achieved the highest accuracy (<strong>98.25%</strong>, ROC-AUC <strong>0.9983</strong>)
                because randomized tree splits reduce variance well on small tabular datasets (n=569),
                where deep MLPs have higher variance without large sample counts.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Model Selection Checkboxes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Select Models to Compare</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {modelsList.map((m) => {
              const checked = selectedKeys.includes(m.model_key);
              return (
                <button
                  key={m.model_key}
                  type="button"
                  onClick={() => toggleKey(m.model_key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    checked
                      ? "bg-foreground text-background border-foreground"
                      : "bg-card text-muted-foreground border-border hover:border-foreground/50"
                  }`}
                >
                  {m.model_name}
                  {m.model_key === activeKey && " ★"}
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Comprehensive Comparison Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="h-5 w-5 text-accent" />
              Held-Out Test & 5-Fold CV Metrics (Loaded from Artifacts)
            </CardTitle>
            <CardDescription>Positive class: Malignant (1). All values computed reproducibly via ml/train.py.</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-2.5 px-2">Model</th>
                  <th className="text-right py-2.5 px-2">Accuracy</th>
                  <th className="text-right py-2.5 px-2">Sensitivity</th>
                  <th className="text-right py-2.5 px-2">Specificity</th>
                  <th className="text-right py-2.5 px-2">Precision</th>
                  <th className="text-right py-2.5 px-2">F1</th>
                  <th className="text-right py-2.5 px-2">ROC-AUC</th>
                  <th className="text-right py-2.5 px-2">PR-AUC</th>
                  <th className="text-right py-2.5 px-2">Brier</th>
                  <th className="text-right py-2.5 px-2">CV5 AUC</th>
                  <th className="text-right py-2.5 px-2">Train (s)</th>
                  <th className="text-right py-2.5 px-2">Infer p50</th>
                  <th className="text-right py-2.5 px-2">Size (KB)</th>
                </tr>
              </thead>
              <tbody>
                {visibleModels.map((m) => (
                  <tr key={m.model_key} className={`border-b ${m.model_key === activeKey ? "bg-secondary/50 font-semibold" : ""}`}>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-1.5">
                        <span>{m.model_name}</span>
                        {m.model_key === activeKey && <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0" />}
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        95% CI Acc: [{(m.confidence_intervals_95.accuracy[0] * 100).toFixed(1)}%, {(m.confidence_intervals_95.accuracy[1] * 100).toFixed(1)}%]
                      </span>
                    </td>
                    <td className="text-right py-2.5 px-2 font-mono">{(m.accuracy * 100).toFixed(2)}%</td>
                    <td className="text-right py-2.5 px-2 font-mono">{(m.recall * 100).toFixed(2)}%</td>
                    <td className="text-right py-2.5 px-2 font-mono">{(m.specificity * 100).toFixed(2)}%</td>
                    <td className="text-right py-2.5 px-2 font-mono">{(m.precision * 100).toFixed(2)}%</td>
                    <td className="text-right py-2.5 px-2 font-mono">{m.f1.toFixed(4)}</td>
                    <td className="text-right py-2.5 px-2 font-mono">{m.roc_auc.toFixed(4)}</td>
                    <td className="text-right py-2.5 px-2 font-mono">{m.pr_auc.toFixed(4)}</td>
                    <td className="text-right py-2.5 px-2 font-mono">{m.brier_score.toFixed(4)}</td>
                    <td className="text-right py-2.5 px-2 font-mono">
                      {m.cv_5fold.roc_auc_mean.toFixed(4)}±{m.cv_5fold.roc_auc_std.toFixed(3)}
                    </td>
                    <td className="text-right py-2.5 px-2 font-mono">{m.training_time_sec.toFixed(2)}</td>
                    <td className="text-right py-2.5 px-2 font-mono">{m.inference_latency_ms.p50.toFixed(2)}ms</td>
                    <td className="text-right py-2.5 px-2 font-mono">{m.artifact_size_kb.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Charts Grid */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Metric Comparison (%)</CardTitle>
              <CardDescription>Accuracy, Sensitivity, Specificity, and F1 on 114 test samples</CardDescription>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[85, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Accuracy" isAnimationActive={false} fill="#102A43" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Sensitivity" isAnimationActive={false} fill="#E78AAE" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Specificity" isAnimationActive={false} fill="#328A85" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">ROC Curve Comparison</CardTitle>
              <CardDescription>True Positive Rate (%) vs False Positive Rate across thresholds</CardDescription>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rocGrid}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="fpr" tick={{ fontSize: 11 }} label={{ value: "False Positive Rate", position: "insideBottom", offset: -2, fontSize: 11 }} />
                  <YAxis domain={[70, 100]} tick={{ fontSize: 11 }} label={{ value: "TPR (%)", angle: -90, position: "insideLeft", fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {visibleModels.map((m) => (
                    <Line
                      key={m.model_key}
                      type="monotone"
                      isAnimationActive={false}
                      dataKey={m.model_key}
                      name={m.model_name}
                      stroke={MODEL_COLORS[m.model_key] || "#328A85"}
                      strokeWidth={2}
                      dot={{ r: 2 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Confusion Matrix & Error Analysis */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Confusion Matrix Explorer</CardTitle>
                  <CardDescription>Held-out test split (n = 114)</CardDescription>
                </div>
                <select
                  aria-label="Select model for confusion matrix"
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                  value={cmKey}
                  onChange={(e) => setCmKey(e.target.value)}
                >
                  {modelsList.map((m) => (
                    <option key={m.model_key} value={m.model_key}>{m.model_name}</option>
                  ))}
                </select>
              </div>
            </CardHeader>
            <CardContent>
              {cmModel && (
                <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                  <div className="p-4 rounded-lg border border-success/40 bg-success/10 text-center">
                    <p className="text-xs text-muted-foreground">True Negative (Benign)</p>
                    <p className="text-3xl font-bold text-success mt-1">{cmModel.confusion_matrix.true_negative}</p>
                  </div>
                  <div className="p-4 rounded-lg border border-danger/40 bg-danger/10 text-center">
                    <p className="text-xs text-muted-foreground">False Positive</p>
                    <p className="text-3xl font-bold text-danger mt-1">{cmModel.confusion_matrix.false_positive}</p>
                  </div>
                  <div className="p-4 rounded-lg border border-danger/40 bg-danger/10 text-center">
                    <p className="text-xs text-muted-foreground">False Negative</p>
                    <p className="text-3xl font-bold text-danger mt-1">{cmModel.confusion_matrix.false_negative}</p>
                  </div>
                  <div className="p-4 rounded-lg border border-success/40 bg-success/10 text-center">
                    <p className="text-xs text-muted-foreground">True Positive (Malignant)</p>
                    <p className="text-3xl font-bold text-success mt-1">{cmModel.confusion_matrix.true_positive}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Test Split Error Analysis & Calibration</CardTitle>
              <CardDescription>
                Misclassified public WDBC test indices for {cmModel?.model_name} (Brier Score: {cmModel?.brier_score})
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {cmEval?.error_analysis?.length ? (
                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full text-xs">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left py-2 px-3">WDBC Index</th>
                        <th className="text-left py-2 px-3">True Label</th>
                        <th className="text-left py-2 px-3">Predicted</th>
                        <th className="text-left py-2 px-3">Error Type</th>
                        <th className="text-right py-2 px-3">Model Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cmEval.error_analysis.map((err) => (
                        <tr key={err.dataset_index} className="border-t">
                          <td className="py-2 px-3 font-mono">WDBC-{String(err.dataset_index).padStart(3, "0")}</td>
                          <td className="py-2 px-3">{err.true_label}</td>
                          <td className="py-2 px-3">{err.predicted_label}</td>
                          <td className="py-2 px-3 text-danger font-medium">{err.error_type}</td>
                          <td className="py-2 px-3 text-right font-mono">{err.model_score.toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Zero misclassifications on this split.</p>
              )}

              {cmEval?.calibration_curve && (
                <div className="h-44 pt-2">
                  <p className="text-xs text-muted-foreground mb-1">Reliability / Calibration Curve (Predicted % vs Observed Malignant %)</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={cmEval.calibration_curve.prob_pred.map((pp, i) => ({
                        predicted: +(pp * 100).toFixed(1),
                        observed: +(cmEval.calibration_curve.prob_true[i] * 100).toFixed(1),
                        ideal: +(pp * 100).toFixed(1),
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="predicted" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="ideal" stroke="#94A3B8" strokeDasharray="4 4" dot={false} name="Perfect Calibration" />
                      <Line type="monotone" dataKey="observed" stroke="#E78AAE" strokeWidth={2.5} name={cmModel?.model_name} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
