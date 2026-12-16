import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Cpu, ShieldCheck, Terminal, Loader2 } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";

export default function ModelTraining() {
  const [metricsData, setMetricsData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMetrics()
      .then((d) => {
        setMetricsData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="py-20 text-center text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-accent" />
          Loading saved PyTorch & ML training history...
        </div>
      </AppLayout>
    );
  }

  const pt = metricsData?.evaluation?.pytorch_training || {};
  const arch = pt.architecture || {};
  const hist = pt.history || {};
  const split = metricsData?.metadata?.split_summary || {};

  const epochRows = (hist.epoch || []).map((ep, idx) => ({
    epoch: ep,
    trainLoss: hist.train_loss[idx],
    valLoss: hist.val_loss[idx],
    trainAcc: +((hist.train_accuracy[idx] || 0) * 100).toFixed(2),
    valAcc: +((hist.val_accuracy[idx] || 0) * 100).toFixed(2),
    lr: hist.learning_rate[idx],
  }));

  const layers = [
    { name: "Input Vector", detail: "30 Standardized Features", meta: "Imputed + Scaled (Train Fit)" },
    { name: "Dense Block 1", detail: "Linear(30 → 64) + BatchNorm1d + ReLU", meta: "Dropout p = 0.30" },
    { name: "Dense Block 2", detail: "Linear(64 → 32) + BatchNorm1d + ReLU", meta: "Dropout p = 0.20" },
    { name: "Output Logit", detail: "Linear(32 → 1) + BCEWithLogitsLoss", meta: "Sigmoid Score at Inference" },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Model Training Transparency</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Recorded training runs, PyTorch MLP architecture, early stopping checkpoints, and leakage-free validation methodology.
            </p>
          </div>
          <Badge variant="outline">
            Training is administrator-controlled (no public training endpoints)
          </Badge>
        </div>

        <DisclaimerBanner compact />

        {/* PyTorch Architecture Visual */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Cpu className="h-5 w-5 text-accent" />
              PyTorch Tabular MLP Architecture (BreastCancerMLP)
            </CardTitle>
            <CardDescription>{arch.architecture}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {layers.map((l, idx) => (
                <div key={l.name} className="p-4 rounded-xl border bg-secondary/40 relative">
                  <Badge variant="secondary" className="mb-2 text-[10px]">Stage {idx + 1}</Badge>
                  <p className="font-semibold text-sm">{l.name}</p>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">{l.detail}</p>
                  <p className="text-[11px] text-accent mt-2">{l.meta}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {[
                { k: "Parameters", v: arch.parameter_count },
                { k: "Optimizer", v: arch.optimizer },
                { k: "Initial LR", v: arch.initial_learning_rate },
                { k: "Batch Size", v: arch.batch_size },
                { k: "Best Epoch", v: `${arch.best_checkpoint_epoch} / ${arch.epochs_ran}` },
                { k: "Train Time", v: `${arch.training_duration_sec} s` },
              ].map((s) => (
                <div key={s.k} className="p-3 rounded-lg bg-muted/60 text-center">
                  <p className="text-[11px] text-muted-foreground">{s.k}</p>
                  <p className="text-sm font-bold font-mono mt-0.5">{s.v ?? "—"}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recorded Training & Validation Curves */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recorded Loss Curves (BCEWithLogitsLoss)</CardTitle>
              <CardDescription>
                Early stopping patience={arch.early_stopping_patience}; best validation loss={arch.best_val_loss} at epoch {arch.best_checkpoint_epoch}
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={epochRows}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="epoch" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" isAnimationActive={false} dataKey="trainLoss" name="Train Loss" stroke="#102A43" strokeWidth={2} dot={false} />
                  <Line type="monotone" isAnimationActive={false} dataKey="valLoss" name="Validation Loss" stroke="#E78AAE" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recorded Accuracy Curves (%)</CardTitle>
              <CardDescription>
                Train vs internal 20% stratified validation split ({split.train_samples} training samples total)
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={epochRows}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="epoch" tick={{ fontSize: 11 }} />
                  <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" isAnimationActive={false} dataKey="trainAcc" name="Train Accuracy (%)" stroke="#328A85" strokeWidth={2} dot={false} />
                  <Line type="monotone" isAnimationActive={false} dataKey="valAcc" name="Validation Accuracy (%)" stroke="#E78AAE" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Methodology & Reproducibility */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-accent" />
                Zero Data Leakage Protocol
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>1. Verified 0 duplicate feature rows and 0 missing values across all 569 WDBC instances.</p>
              <p>2. Executed stratified 80/20 split (455 train / 114 test, seed=42) <strong>before</strong> any imputation or scaling.</p>
              <p>3. Ran 5-fold Stratified Cross-Validation strictly inside the 455-sample training partition, fitting SimpleImputer and StandardScaler independently inside every fold.</p>
              <p>4. Evaluated all 6 final pipelines <strong>once</strong> on the 114 held-out test records.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Terminal className="h-4 w-4 text-accent" />
                Local Reproducibility Commands
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <pre className="p-3 rounded-lg bg-muted overflow-x-auto font-mono">
{`cd backend
python ml/train.py      # Reproduces all 6 models & JSON artifacts
python ml/evaluate.py   # Verifies held-out metrics on 114 samples
pytest tests/ -v        # Runs automated ML + API test suite`}
              </pre>
              <p className="text-muted-foreground">
                Saved artifacts: <code>models/artifacts/*.pkl</code>, <code>pytorch_mlp.pt</code>, <code>pytorch_mlp_weights.npz</code>, <code>model_metadata.json</code>, and <code>evaluation_artifacts.json</code>.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
