import { AlertTriangle, Github, Info, Scale, Users } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BRANDING } from "@/config/branding";
import adieshwar from "@/assets/adieshwar.jpg";
import bro1 from "@/assets/bro1.jpg";
import bro2 from "@/assets/bro2.jpg";
import bro3 from "@/assets/bro3.jpg";
import mam from "@/assets/mam.jpg";
import sis1 from "@/assets/sis1.jpg";
import mam1 from "@/assets/mam1.jpg";

const TEAM_MEMBERS = [
  {
    name: "Adieshwar Reddy Mogili",
    role: "Team Leader · Full-Stack ML Engineer",
    detail: "mogiliadieshwarreddy5919@gmail.com",
    photo: adieshwar,
  },
  { name: "M. Santhosh Kumar", role: "Team Member", photo: bro1 },
  { name: "M. Ganesh", role: "Team Member", photo: bro2 },
  { name: "M. Sai Kumar", role: "Team Member", photo: bro3 },
  { name: "M. Harshitha Reddy", role: "Team Member", photo: sis1 },
  { name: "Prof. Ramya", role: "Academic Faculty Guide", photo: mam },
  { name: "Prof. Kalyani", role: "Academic Faculty Guide", photo: mam1 },
];

export default function About() {
  const limitations = [
    "Historical Single-Center Cohort: Models are trained strictly on the 569-sample 1995 UCI WDBC dataset from University of Wisconsin Hospitals.",
    "Small Held-Out Test Split: 114 test samples mean each single misclassification shifts accuracy by ~0.88 percentage points.",
    "Tabular FNA Features Only: The platform requires 30 pre-extracted digitized FNA nuclear measurements and cannot analyze raw mammograms, ultrasounds, or photos.",
    "Not Clinically Validated: No prospective clinical trial, FDA/CE regulatory clearance, or hospital integration exists.",
    "Uncalibrated Research Scores: Output scores reflect model confidence on WDBC feature distributions, not clinical risk probabilities.",
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">About {BRANDING.name} & Limitations</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {BRANDING.subtitle} — {BRANDING.tagline}
          </p>
        </div>

        <DisclaimerBanner />

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Info className="h-5 w-5 text-accent" />
                Project Purpose & Scope
              </CardTitle>
              <CardDescription>Academic & AI/ML engineering portfolio platform</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-3 leading-relaxed">
              <p>
                <strong className="text-foreground">{BRANDING.name}</strong> demonstrates reproducible end-to-end
                machine learning and tabular deep learning engineering: leakage-free preprocessing, 5-fold
                stratified cross-validation, PyTorch MLP training with early stopping, genuine local and global
                explainability, FastAPI serving, and strict safety guardrails.
              </p>
              <Button variant="outline" asChild>
                <a href={BRANDING.githubUrl} target="_blank" rel="noreferrer">
                  <Github className="h-4 w-4 mr-2" />
                  View Source Repository on GitHub
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-warning/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5 text-warning" />
                Explicit Scientific & Regulatory Limitations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {limitations.map((item) => (
                <p key={item}>• {item}</p>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Team Member Photo Cards */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-5 w-5 text-accent" />
              Project Team & Academic Guides
            </CardTitle>
            <CardDescription>
              Contributors behind the {BRANDING.name} academic research platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {TEAM_MEMBERS.map((member) => (
                <div
                  key={member.name}
                  className="p-4 rounded-xl border bg-card text-center flex flex-col items-center"
                >
                  <img
                    src={member.photo}
                    alt={member.name}
                    className="w-24 h-24 rounded-full object-cover border-2 border-primary/50 mb-3 shadow-sm"
                  />
                  <h3 className="font-semibold text-sm text-foreground">{member.name}</h3>
                  <p className="text-xs font-medium text-accent mt-0.5">{member.role}</p>
                  {member.detail && (
                    <p className="text-[11px] text-muted-foreground mt-1 break-all">
                      {member.detail}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Scale className="h-5 w-5 text-accent" />
              Licensing & Attribution
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong className="text-foreground">Application Source Code:</strong> MIT License (open-source portfolio project).
            </p>
            <p>
              <strong className="text-foreground">WDBC Dataset:</strong> Creative Commons Attribution 4.0 (CC BY 4.0) via UCI Machine Learning Repository (Wolberg, Street, Mangasarian, 1995), accessed via Scikit-Learn (BSD-3-Clause).
            </p>
            <p>
              <strong className="text-foreground">Deployment Budget:</strong> ₹0 additional expenditure using free open-source dependencies.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
