import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import {
  Activity,
  AlertCircle,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Loader2,
  Beaker
} from "lucide-react";
const FEATURE_GROUPS = [
  {
    title: "Mean Values",
    desc: "Average measurements of cell nuclei",
    fields: [
      { key: "radius_mean", label: "Mean Radius", step: 0.01 },
      { key: "texture_mean", label: "Mean Texture", step: 0.01 },
      { key: "perimeter_mean", label: "Mean Perimeter", step: 0.1 },
      { key: "area_mean", label: "Mean Area", step: 1 },
      { key: "smoothness_mean", label: "Mean Smoothness", step: 1e-3 },
      { key: "compactness_mean", label: "Mean Compactness", step: 1e-3 },
      { key: "concavity_mean", label: "Mean Concavity", step: 1e-3 },
      { key: "concave_points_mean", label: "Mean Concave Points", step: 1e-3 },
      { key: "symmetry_mean", label: "Mean Symmetry", step: 1e-3 },
      { key: "fractal_dimension_mean", label: "Mean Fractal Dim", step: 1e-3 }
    ]
  },
  {
    title: "Standard Error Values",
    desc: "Standard errors of cell nuclei measurements",
    fields: [
      { key: "radius_se", label: "Radius SE", step: 0.01 },
      { key: "texture_se", label: "Texture SE", step: 0.01 },
      { key: "perimeter_se", label: "Perimeter SE", step: 0.01 },
      { key: "area_se", label: "Area SE", step: 0.1 },
      { key: "smoothness_se", label: "Smoothness SE", step: 1e-4 },
      { key: "compactness_se", label: "Compactness SE", step: 1e-3 },
      { key: "concavity_se", label: "Concavity SE", step: 1e-3 },
      { key: "concave_points_se", label: "Concave Points SE", step: 1e-3 },
      { key: "symmetry_se", label: "Symmetry SE", step: 1e-3 },
      { key: "fractal_dimension_se", label: "Fractal Dim SE", step: 1e-4 }
    ]
  },
  {
    title: "Worst (Largest) Values",
    desc: "Largest/most extreme measurements",
    fields: [
      { key: "radius_worst", label: "Worst Radius", step: 0.01 },
      { key: "texture_worst", label: "Worst Texture", step: 0.01 },
      { key: "perimeter_worst", label: "Worst Perimeter", step: 0.1 },
      { key: "area_worst", label: "Worst Area", step: 1 },
      { key: "smoothness_worst", label: "Worst Smoothness", step: 1e-3 },
      { key: "compactness_worst", label: "Worst Compactness", step: 1e-3 },
      { key: "concavity_worst", label: "Worst Concavity", step: 1e-3 },
      { key: "concave_points_worst", label: "Worst Concave Points", step: 1e-3 },
      { key: "symmetry_worst", label: "Worst Symmetry", step: 1e-3 },
      { key: "fractal_dimension_worst", label: "Worst Fractal Dim", step: 1e-3 }
    ]
  }
];
const DEFAULT_FEATURES = {
  radius_mean: 14.13,
  texture_mean: 19.29,
  perimeter_mean: 91.97,
  area_mean: 654.9,
  smoothness_mean: 0.096,
  compactness_mean: 0.104,
  concavity_mean: 0.089,
  concave_points_mean: 0.049,
  symmetry_mean: 0.181,
  fractal_dimension_mean: 0.063,
  radius_se: 0.405,
  texture_se: 1.217,
  perimeter_se: 2.866,
  area_se: 40.34,
  smoothness_se: 7e-3,
  compactness_se: 0.025,
  concavity_se: 0.032,
  concave_points_se: 0.012,
  symmetry_se: 0.02,
  fractal_dimension_se: 4e-3,
  radius_worst: 16.27,
  texture_worst: 25.68,
  perimeter_worst: 107.26,
  area_worst: 880.58,
  smoothness_worst: 0.132,
  compactness_worst: 0.254,
  concavity_worst: 0.272,
  concave_points_worst: 0.115,
  symmetry_worst: 0.29,
  fractal_dimension_worst: 0.084
};
export default function Predict() {
  const [features, setFeatures] = useState({ ...DEFAULT_FEATURES });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  useEffect(() => {
    api.getHealth().then(() => setBackendOnline(true)).catch(() => setBackendOnline(false));
  }, []);
  const loadSample = async (type) => {
    try {
      const data = await api.getSampleData();
      const sample = type === "benign" ? data.samples.benign : data.samples.malignant;
      setFeatures(sample);
      setResult(null);
      toast({ title: `Loaded ${type} sample`, description: "Feature fields auto-filled with real dataset values." });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not load sample data. Is the backend running?" });
    }
  };
  const handleChange = (key, value) => {
    setFeatures((prev) => ({ ...prev, [key]: parseFloat(value) || 0 }));
  };
  const handlePredict = async () => {
    setLoading(true);
    setResult(null);
    try {
      const prediction = await api.predict(features);
      setResult(prediction);
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await supabase.from("predictions").insert({
          user_id: session.user.id,
          input_features: features,
          prediction: prediction.prediction,
          probability: prediction.probability,
          confidence_percent: prediction.confidence_percent,
          risk_level: prediction.risk_level,
          model_name: prediction.model_name,
          model_version: prediction.model_version,
          top_features: prediction.top_contributing_features
        });
      }
      toast({ title: "Prediction Complete", description: `Result: ${prediction.prediction} (${prediction.confidence_percent}% confidence)` });
    } catch (err) {
      toast({ variant: "destructive", title: "Prediction Failed", description: err.message || "Could not reach the backend API." });
    } finally {
      setLoading(false);
    }
  };
  const getRiskColor = (level) => {
    if (level === "LOW") return "text-success";
    if (level === "MODERATE") return "text-warning";
    return "text-danger";
  };
  const getRiskIcon = (level) => {
    if (level === "LOW") return <CheckCircle className="h-12 w-12 text-success" />;
    if (level === "MODERATE") return <AlertTriangle className="h-12 w-12 text-warning" />;
    return <AlertCircle className="h-12 w-12 text-danger" />;
  };
  return <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2">ML Breast Cancer Prediction</h1>
            <p className="text-muted-foreground">
              Enter cell nucleus measurements from a Fine Needle Aspirate (FNA) for real-time ML classification
            </p>
            {backendOnline === false && <p className="text-danger mt-2 text-sm font-semibold">
                ⚠️ Backend API is offline. Start it with: <code className="bg-muted px-2 py-1 rounded">uvicorn app.main:app --reload</code> from the backend/ directory.
              </p>}
            {backendOnline === true && <p className="text-success mt-2 text-sm">✅ Backend API is online and model is loaded.</p>}
          </div>

          {
    /* Sample Data Autofill */
  }
          <Card className="shadow-soft mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Beaker className="h-5 w-5 text-primary" />
                Quick Start - Load Sample Data
              </CardTitle>
              <CardDescription>
                Auto-fill with real patient data from the Wisconsin Breast Cancer dataset
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4">
                <Button variant="outline" onClick={() => loadSample("benign")}>
                  <CheckCircle className="h-4 w-4 mr-2 text-success" />
                  Load Benign Sample
                </Button>
                <Button variant="outline" onClick={() => loadSample("malignant")}>
                  <AlertCircle className="h-4 w-4 mr-2 text-danger" />
                  Load Malignant Sample
                </Button>
                <Button variant="outline" onClick={() => {
    setFeatures({ ...DEFAULT_FEATURES });
    setResult(null);
  }}>
                  Reset to Defaults
                </Button>
              </div>
            </CardContent>
          </Card>

          {
    /* Feature Input Form */
  }
          {FEATURE_GROUPS.map((group) => <Card key={group.title} className="shadow-soft mb-6">
              <CardHeader>
                <CardTitle>{group.title}</CardTitle>
                <CardDescription>{group.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {group.fields.map((field) => <div key={field.key} className="space-y-1">
                      <Label htmlFor={field.key} className="text-xs">{field.label}</Label>
                      <Input
    id={field.key}
    type="number"
    step={field.step}
    value={features[field.key]}
    onChange={(e) => handleChange(field.key, e.target.value)}
    className="text-sm"
  />
                    </div>)}
                </div>
              </CardContent>
            </Card>)}

          {
    /* Predict Button */
  }
          <Button
    onClick={handlePredict}
    disabled={loading || backendOnline === false}
    className="w-full mb-8"
    size="lg"
  >
            {loading ? <><Loader2 className="h-5 w-5 mr-2 animate-spin" /> Running ML Inference...</> : <><Activity className="h-5 w-5 mr-2" /> Run Prediction</>}
          </Button>

          {
    /* Results */
  }
          {result && <Card className="shadow-soft mb-8 border-2 border-primary/30">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4">{getRiskIcon(result.risk_level)}</div>
                <CardTitle className="text-3xl">
                  Prediction: <span className={getRiskColor(result.risk_level)}>{result.prediction}</span>
                </CardTitle>
                <CardDescription className="text-lg">
                  Malignancy Probability: <strong>{(result.probability * 100).toFixed(2)}%</strong> |
                  Confidence: <strong>{result.confidence_percent}%</strong> |
                  Risk Level: <strong className={getRiskColor(result.risk_level)}>{result.risk_level}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-secondary rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Model</p>
                    <p className="font-semibold">{result.model_name}</p>
                  </div>
                  <div className="text-center p-4 bg-secondary rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Version</p>
                    <p className="font-semibold">v{result.model_version}</p>
                  </div>
                  <div className="text-center p-4 bg-secondary rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Probability</p>
                    <Progress value={result.probability * 100} className="mt-2" />
                  </div>
                </div>

                {
    /* Top Contributing Features */
  }
                {result.top_contributing_features?.length > 0 && <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-primary" />
                      Top Contributing Features (Explainability)
                    </h4>
                    <div className="space-y-2">
                      {result.top_contributing_features.map((feat) => <div key={feat.feature} className="flex justify-between items-center p-2 bg-muted rounded">
                          <span className="text-sm font-medium">{feat.label}</span>
                          <span className="text-sm text-muted-foreground">
                            Value: {feat.value} | Impact: {feat.importance.toFixed(4)}
                          </span>
                        </div>)}
                    </div>
                  </div>}

                <div className="p-4 bg-warning/10 border border-warning/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    ⚠️ <strong>Medical Disclaimer:</strong> {result.medical_disclaimer}
                  </p>
                </div>

                <div className="flex flex-wrap gap-4 justify-center">
                  <Button onClick={() => navigate("/history")}>View Prediction History</Button>
                  <Button variant="outline" onClick={() => navigate("/model-info")}>Model Details</Button>
                  <Button variant="outline" onClick={() => {
    setResult(null);
    window.scrollTo(0, 0);
  }}>New Prediction</Button>
                </div>
              </CardContent>
            </Card>}

          <p className="text-center text-xs text-muted-foreground mt-6">
            ⚠️ This tool uses a trained ML model for academic demonstration only.
            It is not a medical diagnostic tool and must not be used for clinical decisions.
          </p>
        </div>
      </div>
    </div>;
}
