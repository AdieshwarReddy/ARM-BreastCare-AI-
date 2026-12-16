import { useState, useEffect } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  FlaskConical,
  FileSpreadsheet,
  BarChart3,
  Sparkles,
  Database,
  Cpu,
  History,
  BookOpen,
  Layers,
  Info,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Sun,
  Moon,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRANDING } from "@/config/branding";
import { useTheme } from "@/components/ThemeProvider";
import { supabase } from "@/integrations/supabase/client";
import { api } from "@/lib/api";
import pinkRibbon from "@/assets/pink-ribbon.png";

export const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home },
  { to: "/classify", label: "Research Classification", icon: FlaskConical, aliases: ["/predict"] },
  { to: "/batch", label: "Batch Classification", icon: FileSpreadsheet },
  { to: "/models", label: "Model Comparison", icon: BarChart3, aliases: ["/model-info"] },
  { to: "/explain", label: "Explainable AI", icon: Sparkles },
  { to: "/dataset", label: "Dataset Explorer", icon: Database },
  { to: "/training", label: "Model Training", icon: Cpu },
  { to: "/history", label: "Research History", icon: History },
  { to: "/awareness", label: "Breast Cancer Awareness", icon: BookOpen },
  { to: "/architecture", label: "Project Architecture", icon: Layers },
  { to: "/about", label: "About & Limitations", icon: Info },
  { to: "/settings", label: "Settings & Privacy", icon: Settings },
];

export function AppLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [apiHealthy, setApiHealthy] = useState(null);
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    }).catch(() => {});

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    api.getHealth()
      .then((d) => setApiHealthy(Boolean(d?.model_loaded)))
      .catch(() => setApiHealthy(false));
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut().catch(() => {});
    setUser(null);
    navigate("/");
  };

  const currentNav = NAV_ITEMS.find(
    (item) => item.to === location.pathname || item.aliases?.includes(location.pathname)
  );

  const renderLinks = (isCollapsed = false) => (
    <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto" aria-label="Main Navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          location.pathname === item.to ||
          (item.aliases && item.aliases.includes(location.pathname));
        return (
          <NavLink
            key={item.to}
            to={item.to}
            title={isCollapsed ? item.label : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            } ${isCollapsed ? "justify-center px-2" : ""}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-200 ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-3 border-b border-sidebar-border">
          <Link to="/" className={`flex items-center gap-2.5 min-w-0 ${collapsed ? "justify-center w-full" : ""}`}>
            <img src={pinkRibbon} alt="ARM BreastCare AI" className="h-7 w-7 shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-bold text-sm tracking-tight text-white truncate">
                  {BRANDING.name}
                </div>
                <div className="text-[10px] text-sidebar-foreground/70 truncate">
                  {BRANDING.tagline}
                </div>
              </div>
            )}
          </Link>
        </div>

        {renderLinks(collapsed)}

        <div className="p-2 border-t border-sidebar-border space-y-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-full justify-center text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : (
              <>
                <PanelLeftClose className="h-4 w-4 mr-2" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-sidebar text-sidebar-foreground flex flex-col h-full shadow-2xl">
            <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border">
              <Link to="/" className="flex items-center gap-2.5">
                <img src={pinkRibbon} alt="ARM BreastCare AI" className="h-7 w-7" />
                <div>
                  <div className="font-bold text-sm text-white">{BRANDING.name}</div>
                  <div className="text-[10px] text-sidebar-foreground/70">{BRANDING.tagline}</div>
                </div>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="text-sidebar-foreground hover:bg-sidebar-accent"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            {renderLinks(false)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-card/95 backdrop-blur-md border-b border-border px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden shrink-0"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <h2 className="font-semibold text-sm sm:text-base truncate">
                {currentNav ? currentNav.label : BRANDING.name}
              </h2>
              <p className="text-[11px] text-muted-foreground hidden sm:block truncate">
                {BRANDING.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
                apiHealthy === true
                  ? "border-success/40 bg-success/10 text-success"
                  : apiHealthy === false
                  ? "border-danger/40 bg-danger/10 text-danger"
                  : "border-border bg-muted text-muted-foreground"
              }`}
            >
              {apiHealthy === true ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" />
              )}
              <span>{apiHealthy === true ? "API Online" : apiHealthy === false ? "API Offline" : "Checking API"}</span>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {user ? (
              <Button variant="outline" size="sm" onClick={handleLogout} className="gap-1.5">
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            ) : (
              <Button variant="outline" size="sm" asChild className="gap-1.5">
                <Link to="/auth">
                  <LogIn className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Optional Sign In</span>
                </Link>
              </Button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-full overflow-x-hidden">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>

        <footer className="border-t border-border bg-card/60 px-4 lg:px-8 py-4 text-xs text-muted-foreground flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            {BRANDING.name} v{BRANDING.version} — Educational AI/ML Research Platform (WDBC Benchmark)
          </span>
          <span>Not for clinical diagnosis, screening, or medical decision-making.</span>
        </footer>
      </div>
    </div>
  );
}
