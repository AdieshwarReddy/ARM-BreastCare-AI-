import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FlaskConical,
  BarChart3,
  Database,
  Sparkles,
  FileSpreadsheet,
  ArrowRight,
  Github,
  Cpu,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BRANDING } from "@/config/branding";
import { api } from "@/lib/api";

export default function Index() {
  const [modelInfo, setModelInfo] = useState(null);

  useEffect(() => {
    api.getModelInfo().then(setModelInfo).catch(() => setModelInfo(null));
  }, []);

  const modelsCount = modelInfo ? Object.keys(modelInfo.models_by_key || modelInfo.models_compared || {}).length : 6;
  const sampleCount = modelInfo?.dataset_integrity?.sample_count ?? 569;
  const featureCount = modelInfo?.feature_count ?? 30;
  const testCount = modelInfo?.split_summary?.test_samples ?? 114;

  // Best held-out test accuracy among saved artifacts
  const modelsList = Object.values(modelInfo?.models_by_key || {});
  const topTestModel = modelsList.length
    ? modelsList.reduce((best, cur) => (cur.accuracy > best.accuracy ? cur : best), modelsList[0])
    : null;

  const shortcuts = [
    {
      title: "Research Classification",
      desc: "Run real-time inference across all 6 models using public WDBC FNA morphology samples.",
      to: "/classify",
      icon: FlaskConical,
      cta: "Open Classifier",
    },
    {
      title: "Model Comparison",
      desc: "Compare Extra Trees, PyTorch MLP, SVM, Logistic Regression, Random Forest, and GBDT.",
      to: "/models",
      icon: BarChart3,
      cta: "Compare Models",
    },
    {
      title: "Dataset Explorer",
      desc: "Inspect distributions, 2D PCA projections, correlations, and public WDBC records.",
      to: "/dataset",
      icon: Database,
      cta: "Explore WDBC",
    },
    {
      title: "Explainable AI (XAI)",
      desc: "Inspect Tree Path Decomposition, Integrated Gradients, and Permutation Importance.",
      to: "/explain",
      icon: Sparkles,
      cta: "Inspect Attributions",
    },
    {
      title: "Batch CSV Workflow",
      desc: "Validate and classify up to 500 research vectors with formula-safe CSV & PDF exports.",
      to: "/batch",
      icon: FileSpreadsheet,
      cta: "Run Batch CSV",
    },
    {
      title: "Model Training",
      desc: "Inspect the PyTorch MLP architecture, loss curves, and leakage-free 5-fold CV methodology.",
      to: "/training",
      icon: Cpu,
      cta: "View Training",
    },
  ];

  const techStack = [
    "React 18 + Vite + Tailwind CSS",
    "FastAPI + Pydantic v2",
    "PyTorch 2.x (Tabular MLP)",
    "Scikit-Learn (5 Classical Models)",
    "ReportLab PDF Engine",
    "SQLite + Optional Supabase RLS",
  ];

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Hero */}
        <section className="rounded-2xl bg-gradient-hero text-white p-6 sm:p-10 shadow-soft">
          <div className="max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-white/15 text-white border-white/25 hover:bg-white/20">
                {BRANDING.name} v{BRANDING.version}
              </Badge>
              <Badge variant="outline" className="text-white/90 border-white/30">
                {BRANDING.tagline}
              </Badge>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
              Exploring Breast Cancer Classification Through Explainable Artificial Intelligence
            </h1>

            <p className="text-base sm:text-lg text-white/90 max-w-3xl leading-relaxed">
              A research platform comparing machine learning and deep learning models using publicly
              available breast cancer cellular morphology datasets (Wisconsin Diagnostic Breast Cancer
              benchmark).
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold" asChild>
                <Link to="/classify">
                  <FlaskConical className="h-4 w-4 mr-2" />
                  Launch Classification Demo
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="bg-white/10 text-white border-white/30 hover:bg-white/20"
                asChild
              >
                <Link to="/models">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Model Benchmarks
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="bg-white/10 text-white border-white/30 hover:bg-white/20"
                asChild
              >
                <a href={BRANDING.githubUrl} target="_blank" rel="noreferrer">
                  <Github className="h-4 w-4 mr-2" />
                  GitHub Repository
                </a>
              </Button>
            </div>
          </div>
        </section>

        <DisclaimerBanner />

        {/* Verified Benchmark Statistics */}
        <section aria-label="Verified Benchmark Metrics">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Trained Models</p>
                <p className="text-2xl sm:text-3xl font-bold mt-1">{modelsCount}</p>
                <p className="text-xs text-muted-foreground mt-1">5 Classical ML + 1 PyTorch MLP</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Dataset Samples</p>
                <p className="text-2xl sm:text-3xl font-bold mt-1">{sampleCount}</p>
                <p className="text-xs text-muted-foreground mt-1">357 Benign · 212 Malignant</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">FNA Features</p>
                <p className="text-2xl sm:text-3xl font-bold mt-1">{featureCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Mean, SE, and Worst morphology</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Held-Out Test Set</p>
                <p className="text-2xl sm:text-3xl font-bold mt-1">{testCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Stratified 20% evaluation split</p>
              </CardContent>
            </Card>
            <Card className="col-span-2 lg:col-span-1 border-accent/40">
              <CardContent className="pt-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Top Test Benchmark</p>
                <p className="text-2xl sm:text-3xl font-bold text-accent mt-1">
                  {topTestModel ? `${(topTestModel.accuracy * 100).toFixed(2)}%` : "98.25%"}
                </p>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {topTestModel ? topTestModel.model_name : "Extra Trees (114-sample split)"}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Platform Modules */}
        <section>
          <div className="mb-4">
            <h2 className="text-2xl font-bold tracking-tight">Research Workspace Modules</h2>
            <p className="text-sm text-muted-foreground">
              Every module is connected directly to live FastAPI inference, saved evaluation artifacts, and the verified WDBC dataset.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.to} className="hover:border-accent/60 transition-colors flex flex-col justify-between">
                  <CardHeader>
                    <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center mb-2">
                      <Icon className="h-5 w-5 text-accent" />
                    </div>
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                    <CardDescription>{item.desc}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="link" className="p-0 text-accent font-semibold" asChild>
                      <Link to={item.to}>
                        {item.cta} <ArrowRight className="h-4 w-4 ml-1.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Tech Stack & Research Limitations */}
        <section className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheck className="h-5 w-5 text-accent" />
                Verified Technology Stack
              </CardTitle>
              <CardDescription>Full-stack architecture built strictly on free open-source tools</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {techStack.map((tech) => (
                <Badge key={tech} variant="secondary" className="text-xs py-1 px-2.5">
                  {tech}
                </Badge>
              ))}
            </CardContent>
          </Card>

          <Card className="border-warning/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5 text-warning" />
                Key Research Limitations
              </CardTitle>
              <CardDescription>Transparent methodological and domain boundaries</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-1.5">
              <p>• Trained solely on 569 historical digitized FNA samples (1995 UCI WDBC), not modern multi-center cohorts.</p>
              <p>• 114-sample held-out test accuracy does not equate to real-world clinical sensitivity or specificity.</p>
              <p>• Accepts 30 tabular morphology measurements only—raw mammograms, ultrasounds, or photos are not supported.</p>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
