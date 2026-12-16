import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Moon, Sun, Shield, Trash2, CheckCircle2, AlertCircle, Database } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { useTheme } from "@/components/ThemeProvider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPrivacy() {
  const { theme, setTheme } = useTheme();
  const [saveHistory, setSaveHistory] = useState(
    () => localStorage.getItem("arm_save_history") !== "false"
  );
  const [defaultModel, setDefaultModel] = useState(
    () => localStorage.getItem("arm_default_model") || "default"
  );
  const [models, setModels] = useState([]);
  const [health, setHealth] = useState(null);
  const [user, setUser] = useState(null);
  const { toast } = useToast();

  useEffect(() => {
    api.getModels().then((d) => setModels(d.models || [])).catch(() => {});
    api.getHealth().then(setHealth).catch(() => setHealth({ status: "offline" }));
    supabase.auth.getSession().then(({ data: { session } }) => setUser(session?.user ?? null)).catch(() => {});
  }, []);

  const handleSaveHistoryToggle = (checked) => {
    setSaveHistory(checked);
    localStorage.setItem("arm_save_history", String(checked));
    toast({
      title: checked ? "Experiment logging enabled" : "Ephemeral classification mode enabled",
      description: checked
        ? "Classifications will be logged to your research history."
        : "Classifications will run without saving to local or cloud history.",
    });
  };

  const handleDefaultModelChange = (val) => {
    setDefaultModel(val);
    localStorage.setItem("arm_default_model", val);
    toast({ title: "Default UI model preference saved" });
  };

  const clearLocalDemoCache = () => {
    localStorage.removeItem("arm_demo_users");
    localStorage.removeItem("arm_demo_session");
    localStorage.removeItem("arm_tbl_predictions");
    toast({ title: "Cleared browser demo storage" });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Settings & Privacy</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure theme preferences, storage consent, default inference model, and inspect system status.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Appearance & Model Preferences</CardTitle>
              <CardDescription>Stored locally in your browser</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Theme Mode</Label>
                  <p className="text-xs text-muted-foreground">Switch between Light and Dark research themes</p>
                </div>
                <div className="flex gap-2">
                  <Button variant={theme === "light" ? "default" : "outline"} size="sm" onClick={() => setTheme("light")}>
                    <Sun className="h-4 w-4 mr-1.5" /> Light
                  </Button>
                  <Button variant={theme === "dark" ? "default" : "outline"} size="sm" onClick={() => setTheme("dark")}>
                    <Moon className="h-4 w-4 mr-1.5" /> Dark
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pref-model" className="text-sm font-medium">Default Classifier Selection</Label>
                <select
                  id="pref-model"
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={defaultModel}
                  onChange={(e) => handleDefaultModelChange(e.target.value)}
                >
                  <option value="default">Backend 5-Fold CV Default</option>
                  {models.map((m) => (
                    <option key={m.model_key} value={m.model_key}>{m.model_name}</option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Shield className="h-4 w-4 text-accent" />
                Data Privacy & Storage Consent
              </CardTitle>
              <CardDescription>Control whether research experiments are persisted</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="consent-toggle" className="text-sm font-medium">
                    Save Research Classification History
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Only non-identifiable WDBC or synthetic samples should be logged. Uploaded batch CSVs are never stored on disk.
                  </p>
                </div>
                <Switch
                  id="consent-toggle"
                  checked={saveHistory}
                  onCheckedChange={handleSaveHistoryToggle}
                />
              </div>

              <div className="pt-2 border-t flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">Clear local browser demo session & table cache</span>
                <Button variant="outline" size="sm" onClick={clearLocalDemoCache}>
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Clear Browser Cache
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="h-4 w-4 text-accent" />
                Authentication & Supabase Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Supabase Cloud Mode:</span>
                <Badge variant={isSupabaseConfigured ? "default" : "secondary"}>
                  {isSupabaseConfigured ? "Configured (RLS Enabled)" : "Anonymous Demo Fallback"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Session Status:</span>
                <span className="font-mono text-xs">{user ? user.email : "Anonymous Research Guest"}</span>
              </div>
              {!user && (
                <Button variant="outline" size="sm" asChild>
                  <Link to="/auth">Optional Sign In / Register</Link>
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Backend Health Diagnostics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">API Status:</span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {health?.model_loaded ? (
                    <><CheckCircle2 className="h-4 w-4 text-success" /> Healthy</>
                  ) : (
                    <><AlertCircle className="h-4 w-4 text-danger" /> Unavailable</>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Loaded Models:</span>
                <span className="font-mono">{health?.loaded_models_count ?? 0} / 6</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">API Version:</span>
                <span className="font-mono">{health?.version ?? "—"}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
