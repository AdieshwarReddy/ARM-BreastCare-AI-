import { useState, useEffect } from "react";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import { Activity, Brain, BarChart3, CheckCircle, Loader2 } from "lucide-react";
export default function ModelInfo() {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    api.getModelInfo().then((data) => {
      setInfo(data);
      setLoading(false);
    }).catch((err) => {
      setError(err.message);
      setLoading(false);
    });
  }, []);
  if (loading) {
    return <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 pt-24 pb-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading model information...</p>
        </div>
      </div>;
  }
  if (error) {
    return <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 pt-24 pb-12 text-center">
          <p className="text-danger">Could not load model info: {error}</p>
          <p className="text-sm text-muted-foreground mt-2">
            Ensure the FastAPI backend is running: <code className="bg-muted px-2 py-1 rounded">uvicorn app.main:app --reload</code>
          </p>
        </div>
      </div>;
  }
  const metricItems = [
    { label: "Accuracy", value: info.accuracy, color: "bg-primary" },
    { label: "Precision", value: info.precision, color: "bg-primary" },
    { label: "Recall (Sensitivity)", value: info.recall, color: "bg-success" },
    { label: "Specificity", value: info.specificity, color: "bg-primary" },
    { label: "F1 Score", value: info.f1, color: "bg-primary" },
    { label: "ROC-AUC", value: info.roc_auc, color: "bg-success" }
  ];
  return <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2">Model Information</h1>
            <p className="text-muted-foreground">
              Currently deployed model performance, comparison, and feature analysis
            </p>
          </div>

          {
    /* Active Model Card */
  }
          <Card className="shadow-soft mb-8 border-2 border-primary/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-6 w-6 text-primary" />
                Active Model: {info.model_name}
              </CardTitle>
              <CardDescription>
                Version {info.version} · Trained on {info.dataset} · {info.feature_count} features · {info.training_date}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {metricItems.map((m) => <div key={m.label} className="text-center p-4 bg-secondary rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">{m.label}</p>
                    <p className="text-2xl font-bold">{(m.value * 100).toFixed(2)}%</p>
                    <Progress value={m.value * 100} className="mt-2" />
                  </div>)}
              </div>
            </CardContent>
          </Card>

          {
    /* Confusion Matrix */
  }
          {info.confusion_matrix && <Card className="shadow-soft mb-8">
              <CardHeader>
                <CardTitle>Confusion Matrix</CardTitle>
                <CardDescription>Classification performance on held-out test set</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                  <div className="text-center p-4 bg-success/10 rounded-lg border border-success/30">
                    <p className="text-xs text-muted-foreground">True Negative</p>
                    <p className="text-3xl font-bold text-success">{info.confusion_matrix.true_negative}</p>
                  </div>
                  <div className="text-center p-4 bg-danger/10 rounded-lg border border-danger/30">
                    <p className="text-xs text-muted-foreground">False Positive</p>
                    <p className="text-3xl font-bold text-danger">{info.confusion_matrix.false_positive}</p>
                  </div>
                  <div className="text-center p-4 bg-danger/10 rounded-lg border border-danger/30">
                    <p className="text-xs text-muted-foreground">False Negative</p>
                    <p className="text-3xl font-bold text-danger">{info.confusion_matrix.false_negative}</p>
                  </div>
                  <div className="text-center p-4 bg-success/10 rounded-lg border border-success/30">
                    <p className="text-xs text-muted-foreground">True Positive</p>
                    <p className="text-3xl font-bold text-success">{info.confusion_matrix.true_positive}</p>
                  </div>
                </div>
                <p className="text-xs text-center text-muted-foreground mt-4">
                  False Negatives (missing malignant cases) are especially critical in cancer screening.
                  Our model achieves {(info.recall * 100).toFixed(1)}% Recall, minimizing missed diagnoses.
                </p>
              </CardContent>
            </Card>}

          {
    /* Top Features */
  }
          {info.top_features?.length > 0 && <Card className="shadow-soft mb-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Top 10 Most Important Features
                </CardTitle>
                <CardDescription>Feature importances derived from model coefficients/weights</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {info.top_features.map((feat, idx) => <div key={feat.feature} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-4">{idx + 1}.</span>
                      <span className="text-sm font-medium w-48">{feat.label}</span>
                      <div className="flex-1">
                        <Progress value={feat.importance * 100 / (info.top_features[0].importance || 1)} />
                      </div>
                      <span className="text-xs text-muted-foreground w-16 text-right">{(feat.importance * 100).toFixed(2)}%</span>
                    </div>)}
                </div>
              </CardContent>
            </Card>}

          {
    /* Model Comparison Table */
  }
          {info.models_compared && <Card className="shadow-soft mb-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  ML vs DL Model Comparison
                </CardTitle>
                <CardDescription>All models evaluated on the same test split (20%). Best model selected by Recall → ROC-AUC → F1.</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-3">Model</th>
                      <th className="text-right py-2 px-3">Type</th>
                      <th className="text-right py-2 px-3">Accuracy</th>
                      <th className="text-right py-2 px-3">Precision</th>
                      <th className="text-right py-2 px-3">Recall</th>
                      <th className="text-right py-2 px-3">F1</th>
                      <th className="text-right py-2 px-3">ROC-AUC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(info.models_compared).map(([name, m]) => <tr
    key={name}
    className={`border-b ${name === info.model_name ? "bg-primary/5 font-semibold" : ""}`}
  >
                        <td className="py-2 px-3">
                          {name}
                          {name === info.model_name && <CheckCircle className="h-4 w-4 inline ml-2 text-success" />}
                        </td>
                        <td className="text-right py-2 px-3">
                          <span className={`text-xs px-2 py-1 rounded ${m.is_deep_learning ? "bg-primary/20 text-primary" : "bg-muted"}`}>
                            {m.is_deep_learning ? "Deep Learning" : "Classical ML"}
                          </span>
                        </td>
                        <td className="text-right py-2 px-3">{(m.accuracy * 100).toFixed(2)}%</td>
                        <td className="text-right py-2 px-3">{(m.precision * 100).toFixed(2)}%</td>
                        <td className="text-right py-2 px-3">{(m.recall * 100).toFixed(2)}%</td>
                        <td className="text-right py-2 px-3">{(m.f1 * 100).toFixed(2)}%</td>
                        <td className="text-right py-2 px-3">{(m.roc_auc * 100).toFixed(2)}%</td>
                      </tr>)}
                  </tbody>
                </table>
                <p className="text-xs text-muted-foreground mt-4">
                  Note: On small tabular datasets like WDBC (569 samples), classical ML models often outperform deep learning.
                  The MLP model serves as a comparison baseline to demonstrate this empirically, which is important for academic honesty.
                </p>
              </CardContent>
            </Card>}

          <Card className="border-warning">
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">
                ⚠️ <strong>Medical Disclaimer:</strong> This application is an academic AI/ML demonstration
                and is not a medical diagnostic tool. Predictions must not be used for clinical decision-making.
                Consult qualified healthcare professionals for medical evaluation.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>;
}
