import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Trash2,
  Eye,
  Download,
  FileDown,
  Search,
  Database,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function PredictionHistory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [dataSource, setDataSource] = useState("Local SQLite Research Log");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const navigate = useNavigate();
  const { toast } = useToast();

  const loadRecords = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      if (session && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from("predictions")
          .select("*")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });
        if (!error && Array.isArray(data)) {
          setRecords(data);
          setDataSource("Supabase PostgreSQL (RLS Authenticated)");
          setLoading(false);
          return;
        }
      }

      const backendHistory = await api.getPredictions({ limit: 200, sort: sortBy });
      setRecords(backendHistory || []);
      setDataSource("Local SQLite Research Log (Anonymous Demo)");
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy]);

  const handleDelete = async (id) => {
    try {
      if (dataSource.includes("Supabase")) {
        const { error } = await supabase.from("predictions").delete().eq("id", id);
        if (error) throw error;
      } else {
        await api.deletePrediction(id);
      }
      setRecords((prev) => prev.filter((r) => r.id !== id));
      if (selectedId === id) setSelectedId(null);
      toast({ title: "Record deleted" });
    } catch (err) {
      toast({ variant: "destructive", title: "Delete Failed", description: err.message });
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm("Delete all stored research experiment records?")) return;
    try {
      if (dataSource.includes("Supabase")) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from("predictions").delete().eq("user_id", session.user.id);
        }
      } else {
        await api.deleteAllPredictions();
      }
      setRecords([]);
      setSelectedId(null);
      toast({ title: "Cleared all research history records" });
    } catch (err) {
      toast({ variant: "destructive", title: "Clear Failed", description: err.message });
    }
  };

  const handleDownloadPdf = async (rec) => {
    try {
      await api.downloadReport({
        report_type: "single",
        format: "pdf",
        prediction_result: {
          ...rec,
          model_score: rec.probability,
          predicted_benchmark_class: `Predicted benchmark class: ${rec.prediction}`,
          explanation_method: rec.explanation_method || "Saved Local Attribution",
        },
      });
    } catch (err) {
      toast({ variant: "destructive", title: "PDF Error", description: err.message });
    }
  };

  const filtered = records
    .filter((r) => (classFilter === "all" ? true : r.prediction === classFilter))
    .filter((r) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        String(r.id).toLowerCase().includes(q) ||
        String(r.model_name || "").toLowerCase().includes(q) ||
        String(r.sample_reference || r.notes || "").toLowerCase().includes(q)
      );
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Research History</h1>
              <Badge variant="outline" className="gap-1.5">
                <Database className="h-3.5 w-3.5 text-accent" />
                {dataSource}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Non-identifiable WDBC research experiment log ({filtered.length} matching records).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={api.getPredictionsExportUrl()} download="arm_breastcare_history.csv">
                <Download className="h-4 w-4 mr-1.5" />
                Export CSV
              </a>
            </Button>
            {records.length > 0 && (
              <Button variant="destructive" size="sm" onClick={handleDeleteAll}>
                <Trash2 className="h-4 w-4 mr-1.5" />
                Delete All
              </Button>
            )}
            <Button size="sm" onClick={() => navigate("/classify")}>
              <Activity className="h-4 w-4 mr-1.5" />
              New Classification
            </Button>
          </div>
        </div>

        <DisclaimerBanner compact />

        {/* Search, Filter, Sort Controls */}
        <Card>
          <CardContent className="pt-5 grid sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search ID, sample ref, model..."
                className="pl-9"
              />
            </div>

            <select
              aria-label="Filter by predicted class"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={classFilter}
              onChange={(e) => { setClassFilter(e.target.value); setPage(1); }}
            >
              <option value="all">All Classes</option>
              <option value="Benign">Benign Only</option>
              <option value="Malignant">Malignant Only</option>
            </select>

            <select
              aria-label="Sort records"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="score_desc">Highest Model Score</option>
              <option value="score_asc">Lowest Model Score</option>
            </select>
          </CardContent>
        </Card>

        {loading ? (
          <div className="py-16 text-center text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin mx-auto mb-2 text-accent" />
            Loading research records...
          </div>
        ) : paged.length === 0 ? (
          <Card>
            <CardContent className="py-14 text-center space-y-3">
              <p className="text-lg font-medium">No matching research records</p>
              <p className="text-sm text-muted-foreground">
                Run a classification on a WDBC sample to populate your research history.
              </p>
              <Button onClick={() => navigate("/classify")}>Open Research Classifier</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {paged.map((rec) => {
              const isExpanded = selectedId === rec.id;
              return (
                <Card key={rec.id}>
                  <CardContent className="pt-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={rec.prediction === "Malignant" ? "destructive" : "secondary"}>
                            Predicted benchmark class: {rec.prediction}
                          </Badge>
                          <span className="text-xs font-mono text-muted-foreground">
                            ID: {String(rec.id).slice(0, 8)}
                          </span>
                          {(rec.sample_reference || rec.notes) && (
                            <Badge variant="outline" className="text-xs">
                              {rec.sample_reference || rec.notes}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Score: <strong className="text-foreground font-mono">{Number(rec.probability).toFixed(4)}</strong> ·
                          Model: <span className="font-medium text-foreground">{rec.model_name}</span> v{rec.model_version || "2.0.0"} ·{" "}
                          {rec.created_at ? format(new Date(rec.created_at), "MMM d, yyyy HH:mm") : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => setSelectedId(isExpanded ? null : rec.id)}>
                          <Eye className="h-4 w-4 mr-1" />
                          {isExpanded ? "Hide" : "Inspect"}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDownloadPdf(rec)}>
                          <FileDown className="h-4 w-4 mr-1" />
                          PDF
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleDelete(rec.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t space-y-3">
                        <p className="text-xs font-semibold text-muted-foreground">
                          Input FNA Morphology Vector (30 Features)
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-xs">
                          {Object.entries(rec.input_features || {}).map(([k, v]) => (
                            <div key={k} className="p-2 rounded border bg-muted/40">
                              <span className="block truncate text-[10px] text-muted-foreground">{k}</span>
                              <span className="font-mono font-medium">{Number(v).toFixed(4)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
