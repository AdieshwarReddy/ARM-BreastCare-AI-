import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Activity, Trash2, Eye, AlertCircle, CheckCircle, AlertTriangle, Database } from "lucide-react";

export default function PredictionHistory() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPrediction, setSelectedPrediction] = useState(null);
  const [dataSource, setDataSource] = useState("Local SQLite DB");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const loadPredictions = async () => {
      setLoading(true);
      try {
        // First attempt: check if authenticated with Supabase
        const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
        if (session) {
          const { data, error } = await supabase
            .from("predictions")
            .select("*")
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false });

          if (!error && data && data.length > 0) {
            setPredictions(data);
            setDataSource("Supabase PostgreSQL (Cloud)");
            setLoading(false);
            return;
          }
        }

        // Fallback: Fetch directly from FastAPI SQLite database
        const backendHistory = await api.getPredictions();
        setPredictions(backendHistory || []);
        setDataSource("SQLite Database (Local)");
      } catch (err) {
        console.warn("Could not fetch predictions from server:", err);
        // If both fail, gracefully show empty list
        setPredictions([]);
      } finally {
        setLoading(false);
      }
    };
    loadPredictions();
  }, []);

  const handleDelete = async (id) => {
    try {
      if (dataSource.includes("Supabase")) {
        const { error } = await supabase.from("predictions").delete().eq("id", id);
        if (error) throw error;
      } else {
        await api.deletePrediction(id);
      }
      setPredictions((prev) => prev.filter((p) => p.id !== id));
      if (selectedPrediction?.id === id) setSelectedPrediction(null);
      toast({ title: "Deleted", description: "Prediction record removed from database." });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Delete Failed",
        description: err.message || "Failed to remove record"
      });
    }
  };

  const getRiskIcon = (level) => {
    if (level === "LOW") return <CheckCircle className="h-5 w-5 text-emerald-500" />;
    if (level === "MODERATE") return <AlertTriangle className="h-5 w-5 text-amber-500" />;
    return <AlertCircle className="h-5 w-5 text-rose-500" />;
  };

  const getRiskColor = (level) => {
    if (level === "LOW") return "text-emerald-500";
    if (level === "MODERATE") return "text-amber-500";
    return "text-rose-500";
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-bold tracking-tight">Prediction History</h1>
                <Badge variant="outline" className="flex items-center gap-1.5 py-1 px-3">
                  <Database className="h-3.5 w-3.5 text-primary" />
                  {dataSource}
                </Badge>
              </div>
              <p className="text-muted-foreground mt-1">
                Persistent audit log of all clinical risk evaluations ({predictions.length} records stored)
              </p>
            </div>
            <Button onClick={() => navigate("/predict")} className="shadow-md">
              <Activity className="h-4 w-4 mr-2" /> New Assessment
            </Button>
          </div>

          {loading ? (
            <div className="text-center py-16 text-muted-foreground flex flex-col items-center justify-center gap-2">
              <Activity className="h-8 w-8 animate-spin text-primary" />
              <span>Accessing database records...</span>
            </div>
          ) : predictions.length === 0 ? (
            <Card className="shadow-sm border-dashed">
              <CardContent className="text-center py-16">
                <Activity className="h-16 w-16 mx-auto mb-4 opacity-30 text-muted-foreground" />
                <p className="text-xl font-medium mb-1">No predictions logged yet</p>
                <p className="text-sm text-muted-foreground mb-6">
                  Perform your first patient FNA diagnostic evaluation to populate the database.
                </p>
                <Button onClick={() => navigate("/predict")}>
                  Launch Risk Calculator
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {predictions.map((pred) => (
                <Card key={pred.id} className="shadow-sm hover:border-primary/50 transition-all">
                  <CardContent className="pt-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="mt-1">{getRiskIcon(pred.risk_level)}</div>
                        <div>
                          <p className="font-semibold text-lg flex items-center gap-2">
                            <span>{pred.prediction}</span>
                            <span className="text-muted-foreground font-normal">|</span>
                            <span className={getRiskColor(pred.risk_level)}>{pred.risk_level} RISK</span>
                          </p>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            Malignancy Probability: <strong>{(pred.probability * 100).toFixed(2)}%</strong> &nbsp;•&nbsp;
                            Confidence: <strong>{(pred.confidence_percent || 0).toFixed(1)}%</strong> &nbsp;•&nbsp;
                            Model: <span className="font-mono text-xs">{pred.model_name}</span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {pred.created_at ? format(new Date(pred.created_at), "MMM d, yyyy 'at' h:mm:ss a") : "Timestamp recorded"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedPrediction(selectedPrediction?.id === pred.id ? null : pred)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {selectedPrediction?.id === pred.id ? "Hide Details" : "View Input"}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(pred.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {selectedPrediction?.id === pred.id && (
                      <div className="mt-5 p-4 bg-muted/60 border rounded-lg animate-in fade-in-50">
                        <h4 className="font-semibold text-sm mb-3">Input Biometric Parameter Vector (30 Features)</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-xs">
                          {Object.entries(pred.input_features || pred.features || {}).map(([key, val]) => (
                            <div key={key} className="bg-background/90 p-2.5 rounded border border-border/50">
                              <span className="text-muted-foreground block truncate text-[11px]">
                                {key.replace(/_/g, " ")}:
                              </span>
                              <span className="font-mono font-medium">
                                {typeof val === "number" ? val.toFixed(4) : val}
                              </span>
                            </div>
                          ))}
                        </div>
                        {pred.top_contributing_features?.length > 0 && (
                          <div className="mt-4 pt-3 border-t">
                            <h4 className="font-semibold text-xs text-muted-foreground mb-2">Key Differentiating Factors</h4>
                            <div className="flex flex-wrap gap-2">
                              {pred.top_contributing_features.map((f) => (
                                <Badge key={f.feature} variant="secondary" className="text-xs">
                                  {f.label}: {f.value}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
