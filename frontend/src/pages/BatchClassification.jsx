import { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  Download,
  Play,
  FileDown,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function BatchClassification() {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("default");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState({ headers: [], rows: [] });
  const [running, setRunning] = useState(false);
  const [batchResult, setBatchResult] = useState(null);
  const { toast } = useToast();

  useEffect(() => {
    api.getModels().then((d) => setModels(d.models || [])).catch(() => {});
  }, []);

  const handleFilePick = async (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!picked.name.toLowerCase().endsWith(".csv")) {
      toast({ variant: "destructive", title: "Invalid File", description: "Only .csv files are accepted." });
      return;
    }
    if (picked.size > 2 * 1024 * 1024) {
      toast({ variant: "destructive", title: "File Too Large", description: "Max CSV size is 2 MB (500 rows)." });
      return;
    }
    setFile(picked);
    setBatchResult(null);

    try {
      const text = await picked.slice(0, 65536).text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const headers = (lines[0] || "").split(",").map((h) => h.trim());
      const rows = lines.slice(1, 7).map((line) => line.split(",").map((c) => c.trim()));
      setPreview({ headers, rows, totalLinesEstimate: lines.length - 1 });
    } catch {
      setPreview({ headers: [], rows: [] });
    }
  };

  const handleRunBatch = async () => {
    if (!file) return;
    setRunning(true);
    try {
      const res = await api.batchPredict(file, selectedModel === "default" ? null : selectedModel);
      setBatchResult(res);
      toast({
        title: "Batch Classification Complete",
        description: `Processed ${res.valid_rows}/${res.total_rows} valid rows in ${res.processing_time_ms} ms.`,
      });
    } catch (err) {
      toast({ variant: "destructive", title: "Batch Error", description: err.message });
    } finally {
      setRunning(false);
    }
  };

  const downloadCsv = () => {
    if (!batchResult?.export_csv) return;
    const blob = new Blob([batchResult.export_csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "arm_breastcare_batch_results.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const downloadPdfReport = async () => {
    if (!batchResult) return;
    try {
      await api.downloadReport({ report_type: "batch", format: "pdf", batch_result: batchResult });
      toast({ title: "Downloaded Batch PDF Research Report" });
    } catch (err) {
      toast({ variant: "destructive", title: "Report Error", description: err.message });
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Batch CSV Classification</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Upload a CSV of public or synthetic 30-feature WDBC records (max 2 MB, 500 rows). Files are processed in-memory and never stored on the server.
            </p>
          </div>
          <Button variant="outline" asChild>
            <a href={api.getBatchTemplateUrl()} download="arm_breastcare_wdbc_template.csv">
              <Download className="h-4 w-4 mr-2" />
              Download Sample Template
            </a>
          </Button>
        </div>

        <DisclaimerBanner compact />

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">1. Upload & Validate CSV</CardTitle>
            <CardDescription>
              Do not upload identifiable patient records. Required columns: all 30 WDBC morphology features (optional <code>sample_id</code>).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-1.5">
                <Label htmlFor="batch-csv-input">Select CSV File</Label>
                <label
                  htmlFor="batch-csv-input"
                  className="flex items-center justify-center gap-2 h-11 px-4 border-2 border-dashed rounded-lg cursor-pointer hover:border-accent transition-colors text-sm"
                >
                  <Upload className="h-4 w-4 text-accent" />
                  <span className="truncate">{file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : "Choose .csv file..."}</span>
                </label>
                <input
                  id="batch-csv-input"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFilePick}
                  className="sr-only"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="batch-model-select">Trained Model</Label>
                <select
                  id="batch-model-select"
                  className="w-full h-11 rounded-md border border-input bg-background px-3 text-sm"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                >
                  <option value="default">Active Default Model</option>
                  {models.map((m) => (
                    <option key={m.model_key} value={m.model_key}>
                      {m.model_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Client-side preview */}
            {preview.headers.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>CSV Preview (first {preview.rows.length} rows, {preview.headers.length} columns)</span>
                  <Badge variant="outline">
                    {preview.headers.includes("radius_mean") && preview.headers.includes("concave_points_worst")
                      ? "WDBC Columns Detected"
                      : "Check Required Columns"}
                  </Badge>
                </div>
                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full text-xs">
                    <thead className="bg-muted">
                      <tr>
                        {preview.headers.slice(0, 8).map((h) => (
                          <th key={h} className="text-left py-2 px-2.5 font-mono">{h}</th>
                        ))}
                        {preview.headers.length > 8 && <th className="py-2 px-2.5 text-left">+{preview.headers.length - 8} more</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((r, idx) => (
                        <tr key={idx} className="border-t">
                          {r.slice(0, 8).map((c, cIdx) => (
                            <td key={cIdx} className="py-1.5 px-2.5 font-mono">{c}</td>
                          ))}
                          {preview.headers.length > 8 && <td className="py-1.5 px-2.5 text-muted-foreground">...</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <Button onClick={handleRunBatch} disabled={!file || running} size="lg">
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Validating & Classifying...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Execute Batch Classification
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Batch Results */}
        {batchResult && (
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">2. Batch Research Results</CardTitle>
                  <CardDescription>
                    Model: {batchResult.model_name} v{batchResult.model_version} · Processed in {batchResult.processing_time_ms} ms
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={downloadCsv}>
                    <FileSpreadsheet className="h-4 w-4 mr-1.5" />
                    Export Safe CSV
                  </Button>
                  <Button variant="outline" size="sm" onClick={downloadPdfReport}>
                    <FileDown className="h-4 w-4 mr-1.5" />
                    Aggregate PDF Report
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-lg bg-muted/60 text-center">
                  <p className="text-xs text-muted-foreground">Total Rows</p>
                  <p className="text-xl font-bold">{batchResult.total_rows}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/60 text-center">
                  <p className="text-xs text-muted-foreground">Valid Rows</p>
                  <p className="text-xl font-bold text-success">{batchResult.valid_rows}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/60 text-center">
                  <p className="text-xs text-muted-foreground">Invalid Rows</p>
                  <p className="text-xl font-bold text-warning">{batchResult.invalid_rows}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/60 text-center">
                  <p className="text-xs text-muted-foreground">Benign Class</p>
                  <p className="text-xl font-bold">{batchResult.summary?.benign_count ?? 0}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/60 text-center">
                  <p className="text-xs text-muted-foreground">Malignant Class</p>
                  <p className="text-xl font-bold text-danger">{batchResult.summary?.malignant_count ?? 0}</p>
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-muted text-xs">
                    <tr>
                      <th className="text-left py-2.5 px-3">Row</th>
                      <th className="text-left py-2.5 px-3">Sample ID</th>
                      <th className="text-left py-2.5 px-3">Validation</th>
                      <th className="text-left py-2.5 px-3">Predicted Research Class</th>
                      <th className="text-right py-2.5 px-3">Model Score</th>
                      <th className="text-right py-2.5 px-3">Imputed Fields</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchResult.results.map((r) => (
                      <tr key={r.row_number} className="border-t">
                        <td className="py-2 px-3 font-mono text-xs">{r.row_number}</td>
                        <td className="py-2 px-3 font-mono text-xs">{r.sample_id}</td>
                        <td className="py-2 px-3">
                          {r.status === "valid" ? (
                            <span className="inline-flex items-center gap-1 text-xs text-success">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-danger">
                              <AlertTriangle className="h-3.5 w-3.5" /> {r.error}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          {r.prediction ? (
                            <Badge variant={r.prediction === "Malignant" ? "destructive" : "secondary"}>
                              {r.predicted_benchmark_class}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">Rejected</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs">
                          {r.model_score !== null ? r.model_score.toFixed(4) : "—"}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs">{r.missing_imputed_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
