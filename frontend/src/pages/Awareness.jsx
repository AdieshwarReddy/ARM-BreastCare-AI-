import { BookOpen, ExternalLink, Microscope, ShieldAlert, Stethoscope } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SOURCES = [
  {
    org: "World Health Organization (WHO)",
    title: "Breast cancer fact sheet & Global Breast Cancer Initiative",
    url: "https://www.who.int/news-room/fact-sheets/detail/breast-cancer",
  },
  {
    org: "International Agency for Research on Cancer (IARC)",
    title: "GLOBOCAN Cancer Today — Breast Cancer Epidemiology",
    url: "https://gco.iarc.fr/today/en",
  },
  {
    org: "National Cancer Institute (NCI)",
    title: "Breast Cancer Screening & Diagnostic Evaluation (PDQ)",
    url: "https://www.cancer.gov/types/breast",
  },
  {
    org: "UCI Machine Learning Repository",
    title: "Breast Cancer Wisconsin (Diagnostic) Data Set (Wolberg et al., 1995)",
    url: "https://archive.ics.uci.edu/dataset/17/breast+cancer+wisconsin+diagnostic",
  },
];

export default function Awareness() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Breast Cancer Awareness & Research Context</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Educational overview of breast tumor biology, Fine Needle Aspirate (FNA) cytology, and how AI models process benchmark datasets.
          </p>
        </div>

        <DisclaimerBanner />

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="h-5 w-5 text-accent" />
                Benign vs. Malignant Classifications
              </CardTitle>
              <CardDescription>Fundamental pathology concepts (educational summary)</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-3 leading-relaxed">
              <p>
                According to the World Health Organization (WHO), breast cancer is the most commonly diagnosed
                cancer globally. Not all breast masses are cancerous:
              </p>
              <p>
                <strong className="text-foreground">Benign Masses:</strong> Non-cancerous cellular growths (such as
                fibroadenomas or cysts) that remain localized, typically exhibit uniform nuclear shapes and smooth
                boundaries, and do not invade surrounding tissues or metastasize.
              </p>
              <p>
                <strong className="text-foreground">Malignant Masses:</strong> Cancerous tumors characterized by
                uncontrolled proliferation, nuclear pleomorphism (irregular size and shape), loss of normal tissue
                architecture, and potential to invade nearby tissue or spread to distant organs.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Microscope className="h-5 w-5 text-accent" />
                Fine Needle Aspirate (FNA) & WDBC Morphology
              </CardTitle>
              <CardDescription>How digitized microscopy features feed tabular AI models</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-3 leading-relaxed">
              <p>
                Fine Needle Aspiration (FNA) is a minimally invasive biopsy technique using a thin needle to extract
                cellular fluid from a breast mass for microscopic cytological examination.
              </p>
              <p>
                In the 1995 Wisconsin Diagnostic Breast Cancer (WDBC) research dataset, cell nuclei in digitized FNA
                slides were segmented computationally to extract 10 geometric and textural properties (radius, texture,
                perimeter, area, smoothness, compactness, concavity, concave points, symmetry, and fractal dimension),
                aggregated into Mean, Standard Error, and Worst values (30 features total).
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldAlert className="h-5 w-5 text-warning" />
                How AI Works & Benchmark Limitations
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2.5 leading-relaxed">
              <p>
                Supervised ML algorithms (Extra Trees, Random Forest, SVM, Logistic Regression, Gradient Boosting)
                and neural networks (PyTorch MLP) learn statistical decision boundaries separating the 357 Benign and
                212 Malignant WDBC records in 30-dimensional feature space.
              </p>
              <p>
                <strong>Critical Limitation:</strong> High accuracy on a 114-sample historical test split does{" "}
                <strong>not</strong> establish clinical safety. Real-world diagnostic performance depends on patient
                demographics, imaging hardware, pathologist interpretation, biopsy sampling quality, and prospective
                multi-center clinical trials.
              </p>
            </CardContent>
          </Card>

          <Card className="border-accent/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Stethoscope className="h-5 w-5 text-accent" />
                Importance of Professional Medical Evaluation
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2.5 leading-relaxed">
              <p>
                AI tools in this portfolio project are strictly for computer science and data-science education.
                They must <strong>never</strong> be used to rule out breast disease, delay clinical consultation,
                or replace mammography, ultrasound, MRI, or board-certified pathology review.
              </p>
              <p>
                Anyone noticing a new breast lump, skin dimpling, persistent pain, or nipple changes—or seeking
                routine screening guidance—should consult a qualified healthcare professional directly.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Authoritative Sources */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Authoritative Public Health & Scientific Sources</CardTitle>
            <CardDescription>Verified references for breast cancer awareness and WDBC methodology</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-3">
            {SOURCES.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start justify-between gap-3 p-3.5 rounded-lg border hover:border-accent transition-colors"
              >
                <div>
                  <p className="text-xs font-semibold text-accent">{src.org}</p>
                  <p className="text-sm font-medium mt-0.5">{src.title}</p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground mt-1" />
              </a>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
