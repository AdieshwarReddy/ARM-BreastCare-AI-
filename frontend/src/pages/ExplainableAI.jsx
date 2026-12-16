import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { Sparkles, CheckCircle2, AlertCircle, Info, Loader2 } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { DEFAULT_FEATURES } from "@/config/features";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function ExplainableAI() {
  const location = useLocation();
  const passed = location.state || {};
  const [features, setFeatures] = useState(passed.features || { ...DEFAULT_FEATURES });
  const [sampleRef, setSampleRef] = useState(passed.sampleRef || "Default Mean Baseline");
  const [models, setModels] = useState([]);
  const [modelKey, setModelKey] = useState(passed.modelKey || "extra_trees");
  const [explanation, setExplanation] = useState(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    api.getModels().then((d) => setModels(d.models || [])).catch(() => {});
  }, []);

  const runExplanation = async (featVec = features, targetKey = modelKey) => {
    setLoading(true);
    try {
      const res = await api.explain(featVec, { modelKey: targetKey, topK: 15 });
      setExplanation(res);
    } catch (err) {
      toast({ variant: "destructive", title: "XAI Error", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runExplanation(features, modelKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelKey]);

  const loadPreset = async (kind) => {
    try {
      const d = await api.getSampleData();
      const s = kind === "benign" ? d.samples.benign : d.samples.malignant;
      setFeatures(s);
      setSampleRef(kind === "benign" ? "WDBC Preset Benign" : "WDBC Preset Malignant");
      runExplanation(s, modelKey);
    } catch (err) {
      toast({ variant: "destructive", title: "Sample Load Error", description: err.message });
    }
  };

  const localChartData = (explanation?.contributions || []).slice(0, 12).map((c) => ({
    label: c.label,
    contribution: c.contribution,
    value: c.value,
  }));

  const globalChartData = (explanation?.global_permutation_importance || []).slice(0, 10).map((g) => ({
    label: g.label,
    importance: +(g.importance_mean * 100).toFixed(3),
  }));

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Explainable AI (XAI)</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Genuine model-specific local attributions and ROC-AUC permutation importance across all 6 trained architectures.
            </p>
          </div>
          <Badge variant="outline">Sample: {sampleRef}</Badge>
        </div>

        <DisclaimerBanner compact />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sample & Model Attribution Controls</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-4 sm:items-end justify-between">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => loadPreset("benign")}>
                <CheckCircle2 className="h-4 w-4 mr-1.5 text-success" />
                Explain Benign Sample
              </Button>
              <Button variant="outline" size="sm" onClick={() => loadPreset("malignant")}>
                <AlertCircle className="h-4 w-4 mr-1.5 text-danger" />
                Explain Malignant Sample
              </Button>
            </div>

            <div className="w-full sm:w-72 space-y-1">
              <Label htmlFor="xai-model-select" className="text-xs">Target Model</Label>
              <select
                id="xai-model-select"
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={modelKey}
                onChange={(e) => setModelKey(e.target.value)}
              >
                {models.length === 0 ? (
                  <>
                    <option value="extra_trees">Extra Trees Classifier</option>
                    <option value="pytorch_mlp">PyTorch MLP (Deep Learning)</option>
                  </>
                ) : (
                  models.map((m) => (
                    <option key={m.model_key} value={m.model_key}>{m.model_name}</option>
                  ))
                )}
              </select>
            </div>
          </CardContent>
        </Card>

        {loading && (
          <div className="py-12 text-center text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin mx-auto mb-2 text-accent" />
            Computing exact feature attributions...
          </div>
        )}

        {explanation && !loading && (
          <>
            {/* Attribution Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs text-muted-foreground">Attribution Method</p>
                  <p className="text-sm font-semibold mt-1">{explanation.method}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs text-muted-foreground">Baseline Score E[f(x)]</p>
                  <p className="text-2xl font-bold font-mono mt-1">{explanation.base_value.toFixed(4)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs text-muted-foreground">Predicted Model Score</p>
                  <p className="text-2xl font-bold font-mono text-accent mt-1">{explanation.predicted_score.toFixed(4)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs text-muted-foreground">XAI Compute Latency</p>
                  <p className="text-2xl font-bold font-mono mt-1">{explanation.explanation_latency_ms} ms</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Local Signed Waterfall Bar Chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-accent" />
                    Local Feature Contributions (Top 12)
                  </CardTitle>
                  <CardDescription>
                    Rose (+): pushes score toward Malignant · Teal (-): supports Benign
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={localChartData} layout="vertical" margin={{ left: 30, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="label" width={135} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => Number(v).toFixed(5)} />
                      <ReferenceLine x={0} stroke="#64748B" />
                      <Bar dataKey="contribution" isAnimationActive={false} radius={[0, 4, 4, 0]}>
                        {localChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.contribution >= 0 ? "#E78AAE" : "#328A85"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Global Permutation Importance */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Global Permutation Importance (Held-Out Test ROC-AUC)</CardTitle>
                  <CardDescription>
                    Mean ROC-AUC decrease (%) when each feature is randomly permuted (10 repeats)
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={globalChartData} layout="vertical" margin={{ left: 30, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="label" width={135} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => `${v}% AUC drop`} />
                      <Bar dataKey="importance" isAnimationActive={false} fill="#102A43" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Limitations & Causality Note */}
            <Card className="border-warning/40">
              <CardContent className="pt-5 text-sm space-y-2 text-muted-foreground">
                <p className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-foreground">Model-Specific Method Limitations:</strong>{" "}
                    {explanation.limitations}
                  </span>
                </p>
                <p>
                  <strong className="text-foreground">Correlation vs. Causation:</strong>{" "}
                  {explanation.causality_disclaimer}
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
