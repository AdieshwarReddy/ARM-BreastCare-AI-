import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";

const Index = lazy(() => import("./pages/Index"));
const Predict = lazy(() => import("./pages/Predict"));
const BatchClassification = lazy(() => import("./pages/BatchClassification"));
const ModelInfo = lazy(() => import("./pages/ModelInfo"));
const ExplainableAI = lazy(() => import("./pages/ExplainableAI"));
const DatasetExplorer = lazy(() => import("./pages/DatasetExplorer"));
const ModelTraining = lazy(() => import("./pages/ModelTraining"));
const PredictionHistory = lazy(() => import("./pages/PredictionHistory"));
const Awareness = lazy(() => import("./pages/Awareness"));
const Architecture = lazy(() => import("./pages/Architecture"));
const About = lazy(() => import("./pages/About"));
const SettingsPrivacy = lazy(() => import("./pages/SettingsPrivacy"));
const Auth = lazy(() => import("./pages/Auth"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
      <Loader2 className="h-7 w-7 animate-spin mr-2 text-accent" />
      <span className="text-sm">Loading module...</span>
    </div>
  );
}

const App = () => (
  <ThemeProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/classify" element={<Predict />} />
              <Route path="/predict" element={<Predict />} />
              <Route path="/batch" element={<BatchClassification />} />
              <Route path="/models" element={<ModelInfo />} />
              <Route path="/model-info" element={<ModelInfo />} />
              <Route path="/explain" element={<ExplainableAI />} />
              <Route path="/dataset" element={<DatasetExplorer />} />
              <Route path="/training" element={<ModelTraining />} />
              <Route path="/history" element={<PredictionHistory />} />
              <Route path="/awareness" element={<Awareness />} />
              <Route path="/architecture" element={<Architecture />} />
              <Route path="/about" element={<About />} />
              <Route path="/settings" element={<SettingsPrivacy />} />
              <Route path="/auth" element={<Auth />} />

              {/* Retire misleading legacy routes safely */}
              <Route path="/upload" element={<Navigate to="/batch" replace />} />
              <Route path="/assessment" element={<Navigate to="/classify" replace />} />
              <Route path="/results" element={<Navigate to="/classify" replace />} />
              <Route path="/dashboard" element={<Navigate to="/" replace />} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
