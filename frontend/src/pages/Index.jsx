import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import {
  Heart,
  Shield,
  Activity,
  FileText,
  Users,
  TrendingUp,
  Phone,
  ArrowRight,
  CheckCircle
} from "lucide-react";
import heroImage from "@/assets/hero-image.jpg";
import pinkRibbon from "@/assets/pink-ribbon.png";
const Index = () => {
  return <div className="min-h-screen bg-background">
      <Navigation />

      {
    /* Hero Section */
  }
      <section className="relative pt-24 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-10" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <img
    src={pinkRibbon}
    alt="Pink Ribbon"
    className="h-16 w-16 mb-6 animate-pulse"
  />
              <h1 className="text-5xl lg:text-6xl font-bold mb-6 leading-tight">
                Early Detection
                <br />
                <span className="bg-gradient-hero bg-clip-text text-transparent">
                  Saves Lives
                </span>
              </h1>
              <p className="text-xl text-muted-foreground mb-8">
                Take control of your breast health with AI-powered risk assessment and
                medical image analysis. Free, confidential, and accessible 24/7.
              </p>

              <div className="flex flex-wrap gap-4 mb-8">
                <Button size="lg" className="shadow-glow" asChild>
                  <Link to="/assessment">
                    <Activity className="h-5 w-5 mr-2" />
                    Start Risk Assessment
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/auth?mode=signup">Create Free Account</Link>
                </Button>
              </div>

              <Card className="border-primary bg-primary/5">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Phone className="h-8 w-8 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">24/7 Emergency Hotline</p>
                      <p className="text-2xl font-bold">90141xxxxx</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-hero opacity-20 blur-3xl" />
              <img
    src={heroImage}
    alt="Healthcare Professional"
    className="relative rounded-2xl shadow-glow w-full"
  />
            </div>
          </div>
        </div>
      </section>

      {
    /* Stats Section */
  }
      <section className="py-16 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-4xl font-bold text-primary mb-2">85-95%</p>
              <p className="text-muted-foreground">AI Accuracy Rate</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-primary mb-2">10,000+</p>
              <p className="text-muted-foreground">Assessments Completed</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-primary mb-2">24/7</p>
              <p className="text-muted-foreground">Support Available</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-primary mb-2">Free</p>
              <p className="text-muted-foreground">Always & Forever</p>
            </div>
          </div>
        </div>
      </section>

      {
    /* Features Section */
  }
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Comprehensive Health Tools</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Everything you need to monitor and understand your breast health in one platform
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="shadow-soft hover:shadow-glow transition-shadow">
              <CardContent className="pt-8">
                <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <Activity className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-3">Risk Assessment</h3>
                <p className="text-muted-foreground mb-4">
                  Complete a 10-question assessment based on clinical guidelines to understand
                  your personal risk factors.
                </p>
                <Button variant="link" className="p-0" asChild>
                  <Link to="/assessment">
                    Start Assessment <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="shadow-soft hover:shadow-glow transition-shadow">
              <CardContent className="pt-8">
                <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-3">AI Image Analysis</h3>
                <p className="text-muted-foreground mb-4">
                  Upload mammograms or ultrasounds for CNN-powered analysis with 85-95%
                  accuracy rates.
                </p>
                <Button variant="link" className="p-0" asChild>
                  <Link to="/upload">
                    Upload Files <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="shadow-soft hover:shadow-glow transition-shadow">
              <CardContent className="pt-8">
                <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <TrendingUp className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-3">Track Progress</h3>
                <p className="text-muted-foreground mb-4">
                  Monitor your health journey with detailed history, graphs, and personalized
                  recommendations.
                </p>
                <Button variant="link" className="p-0" asChild>
                  <Link to="/dashboard">
                    View Dashboard <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {
    /* Why Choose Us */
  }
      <section className="py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold mb-4">Why Hope Connect?</h2>
              <p className="text-xl text-muted-foreground">
                Trusted by thousands for comprehensive breast health monitoring
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {[
    {
      icon: Shield,
      title: "Secure & Private",
      description: "Your data is encrypted and only accessible by you"
    },
    {
      icon: CheckCircle,
      title: "Medically Validated",
      description: "Assessment based on clinical guidelines and research"
    },
    {
      icon: Users,
      title: "Expert Support",
      description: "Access to medical professionals and support resources"
    },
    {
      icon: Heart,
      title: "Always Free",
      description: "No hidden costs - completely free for everyone"
    }
  ].map((feature, index) => <Card key={index} className="shadow-soft">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <feature.icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-bold mb-2">{feature.title}</h3>
                        <p className="text-sm text-muted-foreground">{feature.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>)}
            </div>
          </div>
        </div>
      </section>

      {
    /* CTA Section */
  }
      <section className="py-20">
        <div className="container mx-auto px-4">
          <Card className="bg-gradient-hero text-white shadow-glow">
            <CardContent className="pt-12 pb-12 text-center">
              <Heart className="h-16 w-16 mx-auto mb-6" />
              <h2 className="text-4xl font-bold mb-4">Take the First Step Today</h2>
              <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
                Early detection dramatically increases survival rates. Start your free risk
                assessment now and take control of your health.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Button size="lg" variant="secondary" asChild>
                  <Link to="/assessment">
                    <Activity className="h-5 w-5 mr-2" />
                    Start Free Assessment
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="bg-white/10 text-white border-white hover:bg-white hover:text-primary" asChild>
                  <Link to="/about">Learn More</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {
    /* Footer */
  }
      <footer className="bg-secondary/50 py-12 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <img src={pinkRibbon} alt="Pink Ribbon" className="h-8 w-8" />
                <span className="text-xl font-bold">Hope Connect</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Empowering women through early detection and comprehensive breast cancer awareness.
              </p>
            </div>

            <div>
              <h3 className="font-bold mb-4">Quick Links</h3>
              <div className="space-y-2">
                <Link to="/assessment" className="block text-sm text-muted-foreground hover:text-primary">
                  Risk Assessment
                </Link>
                <Link to="/upload" className="block text-sm text-muted-foreground hover:text-primary">
                  Upload Files
                </Link>
                <Link to="/dashboard" className="block text-sm text-muted-foreground hover:text-primary">
                  Dashboard
                </Link>
                <Link to="/about" className="block text-sm text-muted-foreground hover:text-primary">
                  About Us
                </Link>
              </div>
            </div>

            <div>
              <h3 className="font-bold mb-4">Contact</h3>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  90141xxxxx
                </p>
                <p>UPI: 90141xxxxx@ibl</p>
                <p className="text-xs mt-4">
                  Available 24/7 for emergency assistance
                </p>
              </div>
            </div>
          </div>

          <div className="text-center pt-8 border-t border-border">
            <p className="text-sm text-muted-foreground">
              © 2024 Hope Connect. All rights reserved. • For educational purposes only - Not a
              substitute for medical advice.
            </p>
          </div>
        </div>
      </footer>
    </div>;
};
export default Index;
