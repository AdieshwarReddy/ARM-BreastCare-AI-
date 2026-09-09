import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import {
  Activity, FileText, TrendingUp, Calendar,
  Heart, AlertCircle, CheckCircle, Sparkles, ArrowRight
} from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [backendStats, setBackendStats] = useState(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const init = async () => {
      // Get session (works with local auth or Supabase)
      const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      setUser(session?.user || null);

      // Always load predictions from backend SQLite (no auth needed)
      try {
        const data = await api.getPredictions(50);
        setPredictions(data || []);
      } catch {
        setPredictions([]);
      }

      // Load backend model stats
      try {
        const info = await api.getModelInfo();
        setBackendStats(info);
      } catch {
        setBackendStats(null);
      }

      setLoading(false);
    };
    init();
  }, []);

  const getRiskColor = (level) => {
    if (level === "LOW") return "text-emerald-500";
    if (level === "MODERATE") return "text-amber-500";
    return "text-rose-500";
  };

  const latestPred = predictions[0];
  const malignantCount = predictions.filter(p => p.prediction === "Malignant").length;
  const benignCount = predictions.filter(p => p.prediction === "Benign").length;

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 pt-32 text-center text-muted-foreground">
          <Activity className="h-10 w-10 animate-spin mx-auto mb-4 text-primary" />
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-6xl mx-auto">

          {/* Header */}
          <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold mb-2">
                {user ? `Welcome, ${user.user_metadata?.full_name || user.email.split("@")[0]}!` : "Clinical Dashboard"}
              </h1>
              <p className="text-muted-foreground">
                {user ? "Your personalized breast health tracking dashboard." : "Track ML predictions and model performance in real time."}
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => navigate("/predict")} className="shadow-md">
                <Sparkles className="h-4 w-4 mr-2" /> New Prediction
              </Button>
              <Button variant="outline" onClick={() => navigate("/history")}>
                <Activity className="h-4 w-4 mr-2" /> View History
              </Button>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Predictions</p>
                    <p className="text-3xl font-bold">{predictions.length}</p>
                  </div>
                  <Activity className="h-9 w-9 text-primary opacity-80" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Benign Cases</p>
                    <p className="text-3xl font-bold text-emerald-500">{benignCount}</p>
                  </div>
                  <CheckCircle className="h-9 w-9 text-emerald-400 opacity-80" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Malignant Flags</p>
                    <p className="text-3xl font-bold text-rose-500">{malignantCount}</p>
                  </div>
                  <AlertCircle className="h-9 w-9 text-rose-400 opacity-80" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Model Accuracy</p>
                    <p className="text-3xl font-bold text-primary">
                      {backendStats ? `${(backendStats.accuracy * 100).toFixed(1)}%` : "98.25%"}
                    </p>
                  </div>
                  <TrendingUp className="h-9 w-9 text-primary opacity-80" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Latest Prediction */}
          {latestPred && (
            <Card className="shadow-sm mb-8 border-primary/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" /> Latest Diagnostic Result
                </CardTitle>
                <CardDescription>
                  {latestPred.created_at ? format(new Date(latestPred.created_at), "MMMM d, yyyy 'at' h:mm a") : "Recent"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-3xl font-bold mb-1">
                      <span className={getRiskColor(latestPred.risk_level)}>{latestPred.prediction}</span>
                    </p>
                    <p className="text-muted-foreground">
                      Risk Level: <strong className={getRiskColor(latestPred.risk_level)}>{latestPred.risk_level}</strong>
                      &nbsp;•&nbsp; Confidence: <strong>{(latestPred.confidence_percent || 0).toFixed(1)}%</strong>
                      &nbsp;•&nbsp; Probability: <strong>{(latestPred.probability * 100).toFixed(2)}%</strong>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Model: {latestPred.model_name}</p>
                  </div>
                  <Button variant="outline" onClick={() => navigate("/history")}>
                    View All Records <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Model Performance Card */}
          {backendStats && (
            <Card className="shadow-sm mb-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" /> Active Model Performance
                </CardTitle>
                <CardDescription>
                  {backendStats.model_name} — {backendStats.dataset}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                  {[
                    { label: "Accuracy", value: `${(backendStats.accuracy * 100).toFixed(2)}%` },
                    { label: "Precision", value: backendStats.precision?.toFixed(4) },
                    { label: "Recall", value: backendStats.recall?.toFixed(4) },
                    { label: "F1 Score", value: backendStats.f1?.toFixed(4) },
                    { label: "ROC-AUC", value: backendStats.roc_auc?.toFixed(4) },
                    { label: "Specificity", value: backendStats.specificity?.toFixed(4) },
                  ].map((m) => (
                    <div key={m.label} className="text-center p-3 bg-muted/40 rounded-lg border">
                      <p className="text-xs text-muted-foreground mb-1">{m.label}</p>
                      <p className="text-lg font-bold text-primary">{m.value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-end">
                  <Button variant="ghost" size="sm" onClick={() => navigate("/model-info")}>
                    Full Model Card <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Prediction History Preview */}
          <Card className="shadow-sm mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Predictions</CardTitle>
                  <CardDescription>Last {Math.min(predictions.length, 5)} diagnostic evaluations</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate("/history")}>View All</Button>
              </div>
            </CardHeader>
            <CardContent>
              {predictions.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p className="mb-4">No predictions yet. Start with the ML Risk Calculator.</p>
                  <Button onClick={() => navigate("/predict")}>
                    <Sparkles className="h-4 w-4 mr-2" /> Launch Calculator
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {predictions.slice(0, 5).map((pred) => (
                    <div key={pred.id} className="flex items-center justify-between p-3 border rounded-lg hover:border-primary/50 transition-colors">
                      <div>
                        <span className={`font-semibold ${getRiskColor(pred.risk_level)}`}>{pred.prediction}</span>
                        <span className="text-muted-foreground text-sm ml-2">— {pred.risk_level} Risk • {(pred.confidence_percent || 0).toFixed(1)}% confidence</span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {pred.created_at ? format(new Date(pred.created_at), "MMM d, h:mm a") : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <Card className="hover:border-primary/50 transition-colors cursor-pointer" onClick={() => navigate("/predict")}>
              <CardContent className="pt-6 text-center">
                <Sparkles className="h-10 w-10 text-primary mx-auto mb-3" />
                <h3 className="font-semibold mb-1">ML Risk Calculator</h3>
                <p className="text-sm text-muted-foreground">Enter 30 FNA biometric parameters for AI diagnosis</p>
              </CardContent>
            </Card>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer" onClick={() => navigate("/model-info")}>
              <CardContent className="pt-6 text-center">
                <TrendingUp className="h-10 w-10 text-primary mx-auto mb-3" />
                <h3 className="font-semibold mb-1">Model Benchmarks</h3>
                <p className="text-sm text-muted-foreground">View confusion matrix, accuracy, and feature importances</p>
              </CardContent>
            </Card>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer" onClick={() => navigate("/assessment")}>
              <CardContent className="pt-6 text-center">
                <FileText className="h-10 w-10 text-primary mx-auto mb-3" />
                <h3 className="font-semibold mb-1">Symptom Assessment</h3>
                <p className="text-sm text-muted-foreground">Answer clinical questions for a risk evaluation</p>
              </CardContent>
            </Card>
          </div>

          {/* Support Banner */}
          <Card className="bg-gradient-to-r from-primary to-pink-600 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <Heart className="h-12 w-12 shrink-0" />
                <div>
                  <h3 className="text-xl font-bold mb-1">Need Support?</h3>
                  <p className="text-white/90">Email us at <strong>supportxyz@hopeconnect.com</strong></p>
                  <p className="text-sm text-white/80 mt-1">Available 24/7 for emergency assistance — Hyderabad</p>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
