import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Database, Loader2, FlaskConical } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

export default function DatasetExplorer() {
  const [summary, setSummary] = useState(null);
  const [samples, setSamples] = useState([]);
  const [selectedFeature, setSelectedFeature] = useState("concave_points_worst");
  const [xFeature, setXFeature] = useState("radius_mean");
  const [yFeature, setYFeature] = useState("concave_points_mean");
  const [classFilter, setClassFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.getDataset(), api.getSamples({ limit: 569 })])
      .then(([ds, smp]) => {
        setSummary(ds);
        setSamples(smp.samples || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="py-20 text-center text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-accent" />
          Loading WDBC dataset summary and 569 public samples...
        </div>
      </AppLayout>
    );
  }

  if (!summary) {
    return (
      <AppLayout>
        <Card><CardContent className="py-10 text-center text-danger">Unable to load dataset endpoint.</CardContent></Card>
      </AppLayout>
    );
  }

  const integrity = summary.integrity;
  const featureKeys = Object.keys(summary.feature_stats || {});
  const fStat = summary.feature_stats?.[selectedFeature];

  const classDistData = [
    { name: "Benign (0)", count: integrity.benign_count },
    { name: "Malignant (1)", count: integrity.malignant_count },
  ];

  const benignScatter = samples
    .filter((s) => s.true_label === "Benign" && (classFilter === "all" || classFilter === "Benign"))
    .map((s) => ({ x: s.features[xFeature], y: s.features[yFeature], id: s.sample_id }));

  const malignantScatter = samples
    .filter((s) => s.true_label === "Malignant" && (classFilter === "all" || classFilter === "Malignant"))
    .map((s) => ({ x: s.features[xFeature], y: s.features[yFeature], id: s.sample_id }));

  const pcaBenign = (summary.pca_2d?.points || []).filter((p) => p.label === "Benign" && (classFilter === "all" || classFilter === "Benign"));
  const pcaMalig = (summary.pca_2d?.points || []).filter((p) => p.label === "Malignant" && (classFilter === "all" || classFilter === "Malignant"));

  const corrInfo = summary.mean_correlation_matrix;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Interactive Dataset Explorer</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {integrity.name} — {integrity.source} ({integrity.license})
          </p>
        </div>

        <DisclaimerBanner compact />

        {/* Verified Integrity Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { k: "Samples", v: integrity.sample_count },
            { k: "Features", v: integrity.feature_count },
            { k: "Benign (0)", v: `${integrity.benign_count} (${integrity.benign_percent}%)` },
            { k: "Malignant (1)", v: `${integrity.malignant_count} (${integrity.malignant_percent}%)` },
            { k: "Missing Values", v: integrity.missing_values },
            { k: "Duplicates", v: integrity.duplicate_records },
          ].map((item) => (
            <Card key={item.k}>
              <CardContent className="pt-4">
                <p className="text-[11px] text-muted-foreground">{item.k}</p>
                <p className="text-lg font-bold mt-0.5">{item.v}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Class Filter & Feature Distribution / Box Summary */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Class Distribution</CardTitle>
              <CardDescription>569 public FNA samples</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classDistData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" isAnimationActive={false} fill="#328A85" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Feature Quartile & Class Breakdown</CardTitle>
                  <CardDescription>{fStat?.desc} ({fStat?.unit})</CardDescription>
                </div>
                <select
                  aria-label="Inspect feature statistics"
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                  value={selectedFeature}
                  onChange={(e) => setSelectedFeature(e.target.value)}
                >
                  {featureKeys.map((k) => (
                    <option key={k} value={k}>{summary.feature_stats[k].label}</option>
                  ))}
                </select>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {fStat && (
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2 px-2">Cohort</th>
                      <th className="text-right py-2 px-2">Min</th>
                      <th className="text-right py-2 px-2">Q25</th>
                      <th className="text-right py-2 px-2">Median</th>
                      <th className="text-right py-2 px-2">Q75</th>
                      <th className="text-right py-2 px-2">Max</th>
                      <th className="text-right py-2 px-2">Mean ± SD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {["overall", "benign", "malignant"].map((cohort) => {
                      const s = fStat[cohort];
                      return (
                        <tr key={cohort} className="border-b">
                          <td className="py-2 px-2 font-medium capitalize">{cohort}</td>
                          <td className="text-right py-2 px-2 font-mono">{s.min}</td>
                          <td className="text-right py-2 px-2 font-mono">{s.q25}</td>
                          <td className="text-right py-2 px-2 font-mono font-semibold">{s.median}</td>
                          <td className="text-right py-2 px-2 font-mono">{s.q75}</td>
                          <td className="text-right py-2 px-2 font-mono">{s.max}</td>
                          <td className="text-right py-2 px-2 font-mono">{s.mean} ± {s.std}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Scatter & PCA Visualization */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <CardTitle className="text-base">Interactive Feature Scatter & 2D PCA Projection</CardTitle>
                <CardDescription>Computed strictly from actual WDBC values (n = 569)</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">X Axis Feature</Label>
                  <select className="h-8 rounded-md border bg-background px-2 text-xs block" value={xFeature} onChange={(e) => setXFeature(e.target.value)}>
                    {featureKeys.map((k) => <option key={k} value={k}>{summary.feature_stats[k].label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Y Axis Feature</Label>
                  <select className="h-8 rounded-md border bg-background px-2 text-xs block" value={yFeature} onChange={(e) => setYFeature(e.target.value)}>
                    {featureKeys.map((k) => <option key={k} value={k}>{summary.feature_stats[k].label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Class Filter</Label>
                  <select className="h-8 rounded-md border bg-background px-2 text-xs block" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                    <option value="all">Both Classes</option>
                    <option value="Benign">Benign Only</option>
                    <option value="Malignant">Malignant Only</option>
                  </select>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid lg:grid-cols-2 gap-6">
            <div className="h-80">
              <p className="text-xs text-muted-foreground mb-2">
                {summary.feature_stats[xFeature]?.label} vs {summary.feature_stats[yFeature]?.label}
              </p>
              <ResponsiveContainer width="100%" height="92%">
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis type="number" dataKey="x" name={xFeature} tick={{ fontSize: 10 }} />
                  <YAxis type="number" dataKey="y" name={yFeature} tick={{ fontSize: 10 }} />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Scatter name="Benign" isAnimationActive={false} data={benignScatter} fill="#328A85" />
                  <Scatter name="Malignant" isAnimationActive={false} data={malignantScatter} fill="#E78AAE" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            <div className="h-80">
              <p className="text-xs text-muted-foreground mb-2">
                2D PCA (Explained Variance: PC1 {(summary.pca_2d.explained_variance_ratio[0] * 100).toFixed(1)}%, PC2 {(summary.pca_2d.explained_variance_ratio[1] * 100).toFixed(1)}%)
              </p>
              <ResponsiveContainer width="100%" height="92%">
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis type="number" dataKey="pc1" name="PC1" tick={{ fontSize: 10 }} />
                  <YAxis type="number" dataKey="pc2" name="PC2" tick={{ fontSize: 10 }} />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Scatter name="Benign" isAnimationActive={false} data={pcaBenign} fill="#328A85" />
                  <Scatter name="Malignant" isAnimationActive={false} data={pcaMalig} fill="#E78AAE" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Correlation Heatmap (10 Mean Features) */}
        {corrInfo && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Mean Morphology Correlation Heatmap (10×10)</CardTitle>
              <CardDescription>Pearson correlation coefficients computed across all 569 WDBC samples</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr>
                    <th className="p-1.5 text-left">Feature</th>
                    {corrInfo.features.map((f) => (
                      <th key={f} className="p-1.5 text-center font-mono">
                        {f.replace("_mean", "")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {corrInfo.features.map((rowFeat, rIdx) => (
                    <tr key={rowFeat}>
                      <td className="p-1.5 font-mono font-medium">{rowFeat.replace("_mean", "")}</td>
                      {corrInfo.matrix[rIdx].map((val, cIdx) => {
                        const intensity = Math.min(Math.abs(val), 1);
                        const bg =
                          val >= 0
                            ? `rgba(231, 138, 174, ${(intensity * 0.75).toFixed(2)})`
                            : `rgba(50, 138, 133, ${(intensity * 0.75).toFixed(2)})`;
                        return (
                          <td
                            key={cIdx}
                            className="p-1.5 text-center font-mono border border-border/50"
                            style={{ backgroundColor: bg }}
                          >
                            {val.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        {/* Public Research Samples Browser */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-accent" />
              Held-Out Public WDBC Sample Browser (First 20 Test Records)
            </CardTitle>
            <CardDescription>Inspect public research vectors or send one directly to the classifier</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-2 px-2">Sample ID</th>
                  <th className="text-left py-2 px-2">True Label</th>
                  <th className="text-right py-2 px-2">Radius Mean</th>
                  <th className="text-right py-2 px-2">Area Worst</th>
                  <th className="text-right py-2 px-2">Concave Pts Worst</th>
                  <th className="text-right py-2 px-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {samples.filter((s) => s.split === "test").slice(0, 20).map((s) => (
                  <tr key={s.sample_id} className="border-b">
                    <td className="py-2 px-2 font-mono">{s.sample_id}</td>
                    <td className="py-2 px-2">
                      <Badge variant={s.true_label === "Malignant" ? "destructive" : "secondary"}>
                        {s.true_label}
                      </Badge>
                    </td>
                    <td className="py-2 px-2 text-right font-mono">{s.features.radius_mean.toFixed(2)}</td>
                    <td className="py-2 px-2 text-right font-mono">{s.features.area_worst.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono">{s.features.concave_points_worst.toFixed(4)}</td>
                    <td className="py-2 px-2 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate("/explain", { state: { features: s.features, sampleRef: s.sample_id, modelKey: "extra_trees" } })}
                      >
                        <FlaskConical className="h-3.5 w-3.5 mr-1" />
                        Explain
                      </Button>
                    </td>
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
