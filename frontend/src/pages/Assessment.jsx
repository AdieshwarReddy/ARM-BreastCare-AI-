import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight } from "lucide-react";

const questions = [
  {
    id: "age",
    question: "What is your age?",
    options: ["Under 30", "30-40", "40-50", "50-60", "60+"],
    weights: [0, 5, 10, 10, 15]
  },
  {
    id: "family_history",
    question: "Has your mother, sister, or daughter had breast cancer?",
    options: ["Yes", "No"],
    weights: [20, 0]
  },
  {
    id: "lumps",
    question: "Have you noticed any lumps or thickness in your breast?",
    options: ["Yes", "No", "Unsure"],
    weights: [15, 0, 5]
  },
  {
    id: "breast_pain",
    question: "Any breast pain, tenderness, or discomfort?",
    options: ["Yes", "No", "Occasionally"],
    weights: [10, 0, 5]
  },
  {
    id: "nipple_changes",
    question: "Have you had any nipple changes or discharge?",
    options: ["Yes", "No"],
    weights: [10, 0]
  },
  {
    id: "first_period",
    question: "At what age did you have your first period?",
    options: ["Under 12", "12-14", "15+"],
    weights: [5, 3, 0]
  },
  {
    id: "children",
    question: "Do you have children? If yes, age at first birth?",
    options: ["No children", "Under 30", "30+"],
    weights: [5, 0, 5]
  },
  {
    id: "hormone_therapy",
    question: "Do you use hormone therapy or birth control?",
    options: ["Yes", "No", "Previously"],
    weights: [5, 0, 3]
  },
  {
    id: "alcohol",
    question: "Alcohol consumption frequency?",
    options: ["Never", "Occasionally", "Regularly"],
    weights: [0, 3, 5]
  },
  {
    id: "activity",
    question: "Physical activity level?",
    options: ["Sedentary", "Moderate", "Active"],
    weights: [5, 3, 0]
  }
];

export default function Assessment() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const progress = ((currentQuestion + 1) / questions.length) * 100;

  const handleAnswer = (value) => {
    setAnswers({ ...answers, [questions[currentQuestion].id]: value });
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handleBack = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const calculateRisk = () => {
    let score = 0;
    questions.forEach((q) => {
      const answer = answers[q.id];
      const optionIndex = q.options.indexOf(answer);
      if (optionIndex !== -1) {
        score += q.weights[optionIndex];
      }
    });
    return Math.min(score, 100);
  };

  const getRiskLevel = (score) => {
    if (score < 20) return "LOW";
    if (score < 40) return "MODERATE";
    return "HIGH";
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const riskScore = calculateRisk();
      const riskLevel = getRiskLevel(riskScore);

      // Try saving to local auth store (works with or without Supabase)
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from("risk_assessments").insert({
            user_id: session.user.id,
            answers,
            risk_score: riskScore,
            risk_level: riskLevel
          });
        }
      } catch {
        // Saving is optional — the assessment still works
      }

      toast({
        title: "Assessment Complete",
        description: `Your risk level is ${riskLevel} (score: ${riskScore}/100)`
      });
      navigate(`/results?score=${riskScore}&level=${riskLevel}`);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to process assessment"
      });
    } finally {
      setLoading(false);
    }
  };

  const currentAnswer = answers[questions[currentQuestion].id];
  const isLastQuestion = currentQuestion === questions.length - 1;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2">Risk Assessment</h1>
            <p className="text-muted-foreground">
              Question {currentQuestion + 1} of {questions.length}
            </p>
            <Progress value={progress} className="mt-4" />
          </div>

          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="text-2xl">
                {questions[currentQuestion].question}
              </CardTitle>
              <CardDescription>
                Please select the option that best describes your situation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={currentAnswer} onValueChange={handleAnswer}>
                <div className="space-y-3">
                  {questions[currentQuestion].options.map((option) => (
                    <div
                      key={option}
                      className="flex items-center space-x-3 p-4 rounded-lg border border-border hover:border-primary transition-colors cursor-pointer"
                    >
                      <RadioGroupItem value={option} id={option} />
                      <Label htmlFor={option} className="flex-1 cursor-pointer">
                        {option}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>

              <div className="flex gap-4 mt-8">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  disabled={currentQuestion === 0}
                  className="flex-1"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>

                {isLastQuestion ? (
                  <Button
                    onClick={handleSubmit}
                    disabled={!currentAnswer || loading}
                    className="flex-1"
                  >
                    {loading ? "Submitting..." : "Submit Assessment"}
                  </Button>
                ) : (
                  <Button
                    onClick={handleNext}
                    disabled={!currentAnswer}
                    className="flex-1"
                  >
                    Next
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-muted-foreground mt-6">
            ⚠️ This assessment is for educational purposes only and is not a substitute for
            professional medical advice. Please consult with a healthcare provider for proper
            diagnosis and treatment.
          </p>
        </div>
      </div>
    </div>
  );
}
