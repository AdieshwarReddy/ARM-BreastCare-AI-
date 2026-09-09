import { useSearchParams, useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, AlertTriangle, TrendingUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
export default function Results() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const score = parseInt(searchParams.get("score") || "0");
  const level = searchParams.get("level") || "LOW";
  const getRiskColor = (level2) => {
    if (level2 === "LOW") return "success";
    if (level2 === "MODERATE") return "warning";
    return "danger";
  };
  const getRiskIcon = (level2) => {
    if (level2 === "LOW") return <CheckCircle className="h-12 w-12" />;
    if (level2 === "MODERATE") return <AlertTriangle className="h-12 w-12" />;
    return <AlertCircle className="h-12 w-12" />;
  };
  const getRiskMessage = (level2) => {
    if (level2 === "LOW")
      return "Continue regular screenings and maintain a healthy lifestyle.";
    if (level2 === "MODERATE")
      return "Discuss your results with a healthcare provider for personalized advice.";
    return "Consult with a specialist soon for comprehensive evaluation.";
  };
  const getRecommendations = (level2) => {
    const common = [
      "Maintain a healthy diet rich in fruits and vegetables",
      "Exercise regularly (at least 150 minutes per week)",
      "Limit alcohol consumption",
      "Avoid smoking",
      "Maintain a healthy weight"
    ];
    if (level2 === "LOW") {
      return [
        "Continue annual mammogram screenings after age 40",
        "Perform monthly breast self-examinations",
        ...common
      ];
    }
    if (level2 === "MODERATE") {
      return [
        "Schedule a consultation with your doctor",
        "Consider more frequent screening intervals",
        "Discuss family history with a genetic counselor",
        "Perform monthly breast self-examinations",
        ...common
      ];
    }
    return [
      "Schedule an immediate appointment with a specialist",
      "Get a comprehensive breast examination",
      "Discuss genetic testing options",
      "Consider imaging studies (mammogram, ultrasound, MRI)",
      "Perform weekly breast self-examinations",
      ...common
    ];
  };
  const riskDistribution = [
    { name: "Low Risk", value: 20, color: "hsl(var(--success))" },
    { name: "Moderate Risk", value: 20, color: "hsl(var(--warning))" },
    { name: "High Risk", value: 60, color: "hsl(var(--danger))" }
  ];
  const monthlyData = [
    { month: "Jan", risk: 15 },
    { month: "Feb", risk: 18 },
    { month: "Mar", risk: 22 },
    { month: "Apr", risk: 25 },
    { month: "May", risk: score }
  ];
  return <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2">Assessment Results</h1>
            <p className="text-muted-foreground">
              Based on your responses, here's your personalized risk assessment
            </p>
          </div>

          {
    /* Risk Level Card */
  }
          <Card className={`shadow-soft border-2 border-${getRiskColor(level)} mb-8`}>
            <CardHeader className="text-center">
              <div className={`inline-flex p-4 rounded-full bg-${getRiskColor(level)}/10 text-${getRiskColor(level)} mx-auto mb-4`}>
                {getRiskIcon(level)}
              </div>
              <CardTitle className="text-3xl">Risk Level: {level}</CardTitle>
              <CardDescription className="text-lg mt-2">
                Your risk score is {score} out of 100
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={score} className="mb-6" />
              <p className="text-center text-muted-foreground">
                {getRiskMessage(level)}
              </p>
            </CardContent>
          </Card>

          {
    /* Recommendations */
  }
          <Card className="shadow-soft mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-6 w-6 text-primary" />
                Personalized Recommendations
              </CardTitle>
              <CardDescription>
                Take action to reduce your risk and maintain breast health
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {getRecommendations(level).map((rec, index) => <li key={index} className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>)}
              </ul>
            </CardContent>
          </Card>

          {
    /* Risk Trend Chart */
  }
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>Risk Trend Over Time</CardTitle>
                <CardDescription>Your risk score progression</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Line
    type="monotone"
    dataKey="risk"
    stroke="hsl(var(--primary))"
    strokeWidth={2}
  />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>Risk Distribution</CardTitle>
                <CardDescription>Population risk categories</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
    data={riskDistribution}
    cx="50%"
    cy="50%"
    innerRadius={40}
    outerRadius={80}
    fill="#8884d8"
    paddingAngle={5}
    dataKey="value"
  >
                      {riskDistribution.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {
    /* Action Buttons */
  }
          <div className="flex flex-wrap gap-4 justify-center">
            <Button size="lg" onClick={() => navigate("/upload")}>
              Upload Medical Records
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate("/dashboard")}>
              View Dashboard
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate("/assessment")}>
              Retake Assessment
            </Button>
          </div>

          {
    /* Disclaimer */
  }
          <Card className="mt-8 border-warning">
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">
                ⚠️ <strong>Medical Disclaimer:</strong> This assessment is for educational and
                informational purposes only. It is not a substitute for professional medical
                advice, diagnosis, or treatment. Always seek the advice of your physician or
                other qualified health provider with any questions you may have regarding a
                medical condition. In case of emergency, call your local emergency services
                immediately.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>;
}
