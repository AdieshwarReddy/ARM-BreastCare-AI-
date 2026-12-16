import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Beaker,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  FileDown,
  FileSpreadsheet,
  GitCompare,
  Loader2,
  Database,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FEATURE_GROUPS, DEFAULT_FEATURES } from "@/config/features";
import { api } from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function Predict() {
  const [features, setFeatures] = useState({ ...DEFAULT_FEATURES });
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(
    () => localStorage.getItem("arm_default_model") || "default"
  );
  const [samplesCatalog, setSamplesCatalog] = useState([]);
  const [sampleRef, setSampleRef] = useState("Custom / Default");
  const [loading, setLoading] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [result, setResult] = useState(null);
  const [crossModelResults, setCrossModelResults] = useState([]);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api.getModels()
      .then((d) => setModels(d.models || []))
      .catch(() => {});
    api.getSamples({ split: "test", limit: 60 })
      .then((d) => setSamplesCatalog(d.samples || []))
      .catch(() => {});
  }, []);

  const loadPreset = async (kind) => {
    try {
      const data = await api.getSampleData();
      const sample = kind === "benign" ? data.samples.benign : data.samples.malignant;
      setFeatures(sample);
      setSampleRef(kind === "benign" ? "WDBC Preset Benign" : "WDBC Preset Malignant");
      setResult(null);
      setCrossModelResults([]);
      toast({
        title: `Loaded WDBC ${kind} research sample`,
        description: "All 30 digitized FNA features updated.",
      });
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to load sample", description: err.message });
    }
  };

  const handleSelectCatalogSample = (sampleId) => {
    const found = samplesCatalog.find((s) => s.sample_id === sampleId);
    if (!found) return;
    setFeatures({ ...found.features });
    setSampleRef(`${found.sample_id} (Ground truth: ${found.true_label})`);
    setResult(null);
    setCrossModelResults([]);
  };

  const handleFieldChange = (key, val) => {
    const num = parseFloat(val);
    setFeatures((prev) => ({ ...prev, [key]: Number.isFinite(num) ? num : 0 }));
    setSampleRef("Modified / Custom Input");
  };

  const handleReset = () => {
    setFeatures({ ...DEFAULT_FEATURES });
    setSampleRef("Default Mean Baseline");
    setResult(null);
    setCrossModelResults([]);
  };

  const handleRunClassification = async () => {
    setLoading(true);
    setResult(null);
    setCrossModelResults([]);
    const saveConsent = localStorage.getItem("arm_save_history") !== "false";

    try {
      const payload = {
        ...features,
        sample_reference: sampleRef,
      };
      const pred = await api.predict(payload, {
        modelKey: selectedModel === "default" ? null : selectedModel,
        saveHistory: saveConsent,
      });
      setResult(pred);

      if (saveConsent) {
        const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
        if (session) {
          await supabase.from("predictions").insert({
            user_id: session.user.id,
            input_features: features,
            prediction: pred.prediction,
            probability: pred.model_score,
            confidence_percent: pred.confidence_percent,
            risk_level: pred.risk_level,
            model_name: pred.model_name,
            model_version: pred.model_version,
            top_features: pred.top_contributing_features,
            notes: sampleRef,
          }).catch(() => {});
        }
      }

      toast({
        title: pred.predicted_benchmark_class,
        description: `Model score: ${pred.model_score.toFixed(4)} (${pred.model_name})`,
      });
    } catch (err) {
      toast({ variant: "destructive", title: "Classification Error", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCompareAllModels = async () => {
    if (!models.length) return;
    setComparing(true);
    try {
      const responses = await Promise.all(
        models.map((m) =>
          api.predict(
            { ...features, sample_reference: sampleRef },
            { modelKey: m.model_key, saveHistory: false }
          )
        )
      );
      setCrossModelResults(responses);
    } catch (err) {
      toast({ variant: "destructive", title: "Comparison Failed", description: err.message });
    } finally {
      setComparing(false);
    }
  };

  const handleDownloadReport = async (format) => {
    if (!result) return;
    try {
      await api.downloadReport({
        report_type: "single",
        format,
        prediction_result: result,
      });
      toast({ title: `Downloaded ${format.toUpperCase()} research report` });
    } catch (err) {
      toast({ variant: "destructive", title: "Download Failed", description: err.message });
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Research Classification</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Classify 30 digitized FNA cellular morphology features from the WDBC benchmark across 6 trained models.
            </p>
          </div>
          <Badge variant="outline" className="self-start md:self-auto">
            Active Sample: {sampleRef}
          </Badge>
        </div>

        <DisclaimerBanner compact />

        {/* Sample & Model Controls */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Beaker className="h-5 w-5 text-accent" />
              Benchmark Sample & Model Selector
            </CardTitle>
            <CardDescription>
              Use publicly available WDBC benchmark records for demonstration. Do not estimate cellular morphology values manually for clinical decisions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" size="sm" onClick={() => loadPreset("benign")}>
                <CheckCircle2 className="h-4 w-4 mr-1.5 text-success" />
                Load Benign Sample
              </Button>
              <Button variant="outline" size="sm" onClick={() => loadPreset("malignant")}>
                <AlertCircle className="h-4 w-4 mr-1.5 text-danger" />
                Load Malignant Sample
              </Button>
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4 mr-1.5" />
                Reset
              </Button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="wdbc-sample-select" className="text-xs flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-accent" />
                  Select Held-Out WDBC Test Sample
                </Label>
                <select
                  id="wdbc-sample-select"
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  defaultValue=""
                  onChange={(e) => handleSelectCatalogSample(e.target.value)}
                >
                  <option value="" disabled>
                    Choose from {samplesCatalog.length} held-out public records...
                  </option>
                  {samplesCatalog.map((s) => (
                    <option key={s.sample_id} value={s.sample_id}>
                      {s.sample_id} — {s.true_label} (Radius {s.features.radius_mean.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="model-select" className="text-xs">
                  Select Trained Model
                </Label>
                <select
                  id="model-select"
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                >
                  <option value="default">Active Default Model (5-Fold CV Selected)</option>
                  {models.map((m) => (
                    <option key={m.model_key} value={m.model_key}>
                      {m.model_name} (Test Acc {(m.accuracy * 100).toFixed(2)}%)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 30 Features Organized in Tabs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">30 Digitized FNA Cellular Morphology Features</CardTitle>
            <CardDescription>
              Units reflect WDBC digitized image geometry, gray-scale SD, and dimensionless shape ratios.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="mean">
              <TabsList className="grid w-full grid-cols-3 mb-4">
                {FEATURE_GROUPS.map((g) => (
                  <TabsTrigger key={g.id} value={g.id} className="text-xs sm:text-sm">
                    {g.title.replace(" Measurements", "")}
                  </TabsTrigger>
                ))}
              </TabsList>

              {FEATURE_GROUPS.map((group) => (
                <TabsContent key={group.id} value={group.id} className="space-y-3">
                  <p className="text-xs text-muted-foreground">{group.desc}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {group.fields.map((field) => (
                      <div key={field.key} className="space-y-1 p-2.5 rounded-lg border bg-card">
                        <Label htmlFor={field.key} className="text-xs font-medium block truncate" title={field.desc}>
                          {field.label}
                        </Label>
                        <Input
                          id={field.key}
                          type="number"
                          step={field.step}
                          value={features[field.key]}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          className="h-8 text-xs font-mono"
                        />
                        <p className="text-[10px] text-muted-foreground truncate">{field.unit}</p>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>

            <div className="flex flex-wrap gap-3 mt-6 pt-4 border-t">
              <Button onClick={handleRunClassification} disabled={loading} size="lg" className="flex-1 sm:flex-none">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Running Inference...
                  </>
                ) : (
                  <>
                    <Activity className="h-4 w-4 mr-2" />
                    Run Research Classification
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="lg"
                onClick={() =>
                  navigate("/explain", {
                    state: { features, modelKey: selectedModel === "default" ? null : selectedModel, sampleRef },
                  })
                }
              >
                <Sparkles className="h-4 w-4 mr-2 text-accent" />
                View Explanation
              </Button>

              <Button variant="outline" size="lg" onClick={handleCompareAllModels} disabled={comparing}>
                {comparing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <GitCompare className="h-4 w-4 mr-2" />}
                Compare All 6 Models
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Research Result Card */}
        {result && (
          <Card className="border-2 border-accent/50 shadow-soft">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <Badge variant={result.predicted_class === 1 ? "destructive" : "secondary"} className="mb-2">
                    {result.predicted_benchmark_class}
                  </Badge>
                  <CardTitle className="text-2xl">
                    Model Score: {(result.model_score * 100).toFixed(2)}%{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      ({result.model_score.toFixed(4)} raw score · {result.risk_level} score band)
                    </span>
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Model: {result.model_name} v{result.model_version} · Inference: {result.inference_latency_ms} ms · {result.score_type}
                  </CardDescription>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleDownloadReport("pdf")}>
                    <FileDown className="h-4 w-4 mr-1.5" />
                    Download PDF Report
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleDownloadReport("csv")}>
                    <FileSpreadsheet className="h-4 w-4 mr-1.5" />
                    Download CSV
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                  <span>0.00 (Benign Benchmark Region)</span>
                  <span>0.50 Threshold</span>
                  <span>1.00 (Malignant Benchmark Region)</span>
                </div>
                <Progress value={result.model_score * 100} />
              </div>

              {/* Held-out benchmark metrics of selected model */}
              {result.benchmark_metrics && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { k: "Test Accuracy", v: `${(result.benchmark_metrics.accuracy * 100).toFixed(2)}%` },
                    { k: "Sensitivity", v: `${(result.benchmark_metrics.recall * 100).toFixed(2)}%` },
                    { k: "Specificity", v: `${(result.benchmark_metrics.specificity * 100).toFixed(2)}%` },
                    { k: "ROC-AUC", v: result.benchmark_metrics.roc_auc?.toFixed(4) },
                    { k: "Brier Score", v: result.benchmark_metrics.brier_score?.toFixed(4) },
                  ].map((item) => (
                    <div key={item.k} className="p-3 rounded-lg bg-muted/60 text-center">
                      <p className="text-[11px] text-muted-foreground">{item.k}</p>
                      <p className="text-base font-bold mt-0.5">{item.v}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Local Feature Contributions */}
              {result.top_contributing_features?.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-sm flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-accent" />
                      Top Local Feature Contributions ({result.explanation_method})
                    </h3>
                    <Button
                      variant="link"
                      size="sm"
                      className="p-0 h-auto text-accent"
                      onClick={() =>
                        navigate("/explain", {
                          state: { features, modelKey: result.model_key, sampleRef },
                        })
                      }
                    >
                      Full 30-Feature XAI →
                    </Button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {result.top_contributing_features.map((c) => {
                      const pos = c.contribution >= 0;
                      return (
                        <div key={c.feature} className="flex items-center justify-between p-2.5 rounded-lg border bg-card text-xs">
                          <div className="min-w-0 pr-2">
                            <p className="font-medium truncate">{c.label}</p>
                            <p className="text-muted-foreground font-mono">Val: {c.value}</p>
                          </div>
                          <Badge variant={pos ? "destructive" : "secondary"} className="font-mono shrink-0">
                            {pos ? "+" : ""}
                            {c.contribution.toFixed(4)}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <DisclaimerBanner compact />
            </CardContent>
          </Card>
        )}

        {/* Cross-Model Comparison on This Sample */}
        {crossModelResults.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">All 6 Models on Current Sample</CardTitle>
              <CardDescription>
                Real-time side-by-side comparison across classical ML and PyTorch MLP for {sampleRef}
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="text-left py-2 px-3">Model</th>
                    <th className="text-left py-2 px-3">Predicted Research Class</th>
                    <th className="text-right py-2 px-3">Model Score</th>
                    <th className="text-right py-2 px-3">Latency</th>
                  </tr>
                </thead>
                <tbody>
                  {crossModelResults.map((r) => (
                    <tr key={r.model_key} className="border-b">
                      <td className="py-2 px-3 font-medium">{r.model_name}</td>
                      <td className="py-2 px-3">
                        <Badge variant={r.predicted_class === 1 ? "destructive" : "secondary"}>
                          {r.prediction}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 text-right font-mono">{r.model_score.toFixed(4)}</td>
                      <td className="py-2 px-3 text-right font-mono">{r.inference_latency_ms} ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
