import { Layers, Server, Cpu, Database, ShieldCheck } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const ENDPOINTS = [
  { method: "GET", path: "/health", desc: "Liveness & active model registry status" },
  { method: "GET", path: "/api/ready", desc: "Readiness probe verifying all 6 models loaded" },
  { method: "GET", path: "/api/models", desc: "All 6 models, hyperparameters, CV & test metrics, latency, artifact sizes" },
  { method: "GET", path: "/api/model/info", desc: "Active default model metadata and feature schema" },
  { method: "GET", path: "/api/metrics", desc: "ROC/PR/calibration curves, error analysis, PyTorch training history" },
  { method: "GET", path: "/api/dataset", desc: "WDBC integrity stats, feature quartiles, correlation matrix, 2D PCA" },
  { method: "GET", path: "/api/samples", desc: "Paginated public WDBC samples filterable by split & class" },
  { method: "POST", path: "/api/predict", desc: "Single-sample classification + local XAI attributions" },
  { method: "POST", path: "/api/batch-predict", desc: "In-memory CSV validation (<=2MB, <=500 rows) + formula-safe CSV export" },
  { method: "POST", path: "/api/explain", desc: "30-feature local attributions + global permutation importance" },
  { method: "POST", path: "/api/report", desc: "Downloadable ReportLab PDF or sanitized CSV research report" },
  { method: "GET/DEL", path: "/api/predictions", desc: "Local SQLite research log CRUD, search, sort, CSV export" },
];

export default function Architecture() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">System Architecture</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Unified React 18 SPA + FastAPI ML/XAI serving layer + versioned model artifacts + optional Supabase PostgreSQL RLS.
          </p>
        </div>

        <DisclaimerBanner compact />

        {/* Architectural Tiers */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader>
              <Layers className="h-6 w-6 text-accent mb-1" />
              <CardTitle className="text-base">1. Presentation Tier</CardTitle>
              <CardDescription>React 18, Vite, Tailwind CSS, Radix UI, Recharts</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>• Code-split 12-page research interface with light/dark theme tokens.</p>
              <p>• Strict non-clinical research labels and input bounds.</p>
              <p>• Bundled into FastAPI static directory for single-origin ₹0 hosting.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Server className="h-6 w-6 text-accent mb-1" />
              <CardTitle className="text-base">2. FastAPI Serving Layer</CardTitle>
              <CardDescription>Python 3.13, FastAPI, Pydantic v2, SlowAPI, ReportLab</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>• Single-startup lifespan initialization (zero per-request model reload).</p>
              <p>• Rate limiting, security headers, strict 30-feature validation.</p>
              <p>• In-memory CSV batch processor & ReportLab PDF generator.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Cpu className="h-6 w-6 text-accent mb-1" />
              <CardTitle className="text-base">3. ML, PyTorch & XAI Engine</CardTitle>
              <CardDescription>Scikit-Learn + PyTorch 2.x + Custom Exact XAI</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>• 6 leakage-free pipelines (Median Imputer + StandardScaler on train only).</p>
              <p>• PyTorch BreastCancerMLP (.pt checkpoint + NumPy inference parity).</p>
              <p>• Tree Path Decomposition, Linear SHAP, Integrated Gradients, Sensitivity.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Database className="h-6 w-6 text-accent mb-1" />
              <CardTitle className="text-base">4. Persistence & Security</CardTitle>
              <CardDescription>SQLite Local Fallback + Optional Supabase PostgreSQL RLS</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>• Public anonymous demo works out of the box without DB credentials.</p>
              <p>• Optional Supabase Auth isolates user research history via RLS.</p>
              <p>• Formula-injection neutralization across all CSV exports.</p>
            </CardContent>
          </Card>
        </div>

        {/* API Endpoints Reference */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-accent" />
              REST API Contract (OpenAPI / Swagger at <code>/docs</code>)
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-2 px-3">Method</th>
                  <th className="text-left py-2 px-3">Endpoint</th>
                  <th className="text-left py-2 px-3">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {ENDPOINTS.map((ep) => (
                  <tr key={ep.path} className="border-b">
                    <td className="py-2 px-3"><Badge variant="secondary" className="font-mono text-[11px]">{ep.method}</Badge></td>
                    <td className="py-2 px-3 font-mono text-xs">{ep.path}</td>
                    <td className="py-2 px-3 text-muted-foreground">{ep.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
