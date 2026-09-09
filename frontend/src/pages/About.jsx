import { Navigation } from "@/components/Navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Phone, Mail, MapPin, Users, Award, Target } from "lucide-react";
import pinkRibbon from "@/assets/pink-ribbon.png";
import adieshwar from "@/assets/adieshwar.jpg";
import bro1 from "@/assets/bro1.jpg";
import bro2 from "@/assets/bro2.jpg";
import bro3 from "@/assets/bro3.jpg";
import mam from "@/assets/mam.jpg";
import sis1 from "@/assets/sis1.jpg";
import mam1 from "@/assets/mam1.jpg";
export default function About() {
  return <div className="min-h-screen bg-background">
      <Navigation />
      
      {
    /* Hero Section */
  }
      <div className="bg-gradient-hero text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <img src={pinkRibbon} alt="Pink Ribbon" className="h-20 w-20 mx-auto mb-6" />
          <h1 className="text-5xl font-bold mb-4">About Hope Connect</h1>
          <p className="text-xl max-w-2xl mx-auto text-white/90">
            Empowering women through early detection and comprehensive breast cancer awareness
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {
    /* Mission Section */
  }
          <Card className="shadow-soft mb-8">
            <CardContent className="pt-8">
              <div className="flex items-start gap-4 mb-6">
                <Target className="h-8 w-8 text-primary flex-shrink-0" />
                <div>
                  <h2 className="text-2xl font-bold mb-3">Our Mission</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Hope Connect is dedicated to saving lives through early detection and education
                    about breast cancer. We believe that knowledge is power, and by providing accessible
                    risk assessment tools and AI-powered analysis, we aim to make breast health
                    monitoring available to everyone.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 mb-6">
                <Award className="h-8 w-8 text-primary flex-shrink-0" />
                <div>
                  <h2 className="text-2xl font-bold mb-3">What We Offer</h2>
                  <ul className="space-y-2 text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Comprehensive risk assessment questionnaires based on clinical guidelines
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      AI-powered medical image analysis using CNN deep learning algorithms
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Secure storage of medical records and assessment history
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Personalized recommendations based on your risk profile
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      24/7 access to educational resources and support
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <Users className="h-8 w-8 text-primary flex-shrink-0" />
                <div>
                  <h2 className="text-2xl font-bold mb-3">Our Technology</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    We utilize state-of-the-art Convolutional Neural Networks (CNN) and deep learning
                    algorithms, specifically trained on medical imaging datasets. Our AI models achieve
                    85-95% accuracy in analyzing mammograms and other breast imaging studies. However,
                    we emphasize that our tools are designed to complement, not replace, professional
                    medical evaluation.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {
    /* Contact Section */
  }
          <Card className="shadow-soft mb-8">
            <CardContent className="pt-8">
              <h2 className="text-2xl font-bold mb-6 text-center">Contact Us</h2>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="flex items-start gap-4">
                  <Phone className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold mb-1">Emergency Hotline</h3>
                    <p className="text-2xl font-bold text-primary">90141xxxxx</p>
                    <p className="text-sm text-muted-foreground">Available 24/7</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Mail className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold mb-1">Email Support</h3>
                    <p className="text-primary">supportxyz@hopeconnect.com</p>
                    <p className="text-sm text-muted-foreground">Response within 24 hours</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 md:col-span-2">
                  <MapPin className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold mb-1">Location</h3>
                    <p className="text-muted-foreground">
                      Hyderabad
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {
    /* Payment/Donation Section */
  }
          <Card className="shadow-soft border-2 border-primary">
            <CardContent className="pt-8">
              <div className="text-center">
                <Heart className="h-12 w-12 text-primary mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-3">Support Our Mission</h2>
                <p className="text-muted-foreground mb-6">
                  Your contributions help us provide free screening resources and support to
                  underserved communities. Every donation makes a difference in saving lives.
                </p>

                <div className="bg-secondary p-6 rounded-lg mb-6">
                  <p className="text-sm text-muted-foreground mb-2">UPI Payment</p>
                  <p className="text-2xl font-bold mb-2">90141xxxxx@ibl</p>
                  <p className="text-sm text-muted-foreground">or</p>
                  <p className="text-2xl font-bold mt-2">90141xxxxx</p>
                </div>

                <Button size="lg" className="shadow-glow">
                  <Heart className="h-5 w-5 mr-2" />
                  Make a Donation
                </Button>

                <p className="text-xs text-muted-foreground mt-4">
                  Hope Connect is a registered non-profit organization. All donations are tax-deductible.
                </p>
              </div>
            </CardContent>
          </Card>

          {
    /* Team Section */
  }
          <Card className="shadow-soft mt-8">
            <CardContent className="pt-8">
              <h2 className="text-2xl font-bold mb-6 text-center">Our Dedicated Team</h2>
              <p className="text-center text-muted-foreground mb-8 leading-relaxed max-w-2xl mx-auto">
                Hope Connect is powered by a team of medical professionals, data scientists,
                software engineers, and passionate advocates dedicated to fighting breast cancer.
                Our multidisciplinary approach ensures that we provide the most accurate, accessible,
                and compassionate care possible.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {
    /* Team Member 1 */
  }
                <div className="text-center">
                  <img src={adieshwar} alt="Adieshwar Reddy Mogili" className="w-24 h-24 rounded-full mx-auto mb-4 object-cover" />
                  <h3 className="font-semibold text-lg mb-1">Adieshwar Reddy Mogili</h3>
                  <p className="text-primary font-medium mb-2">Team Leader</p>
                  <p className="text-sm text-muted-foreground mb-1">Email: mogiliadieshwarreddy5919@gmail.com</p>
                </div>

                {
    /* Team Member 2 */
  }
                <div className="text-center">
                  <img src={bro1} alt="M. Santhosh Kumar" className="w-24 h-24 rounded-full mx-auto mb-4 object-cover" />
                  <h3 className="font-semibold text-lg mb-1">M. Santhosh Kumar</h3>
                  <p className="text-primary font-medium mb-2">Team Member</p>
                </div>

                {
    /* Team Member 3 */
  }
                <div className="text-center">
                  <img src={bro2} alt="M. Ganesh" className="w-24 h-24 rounded-full mx-auto mb-4 object-cover" />
                  <h3 className="font-semibold text-lg mb-1">M. Ganesh</h3>
                  <p className="text-primary font-medium mb-2">Team Member</p>
                </div>

                {
    /* Team Member 4 */
  }
                <div className="text-center">
                  <img src={bro3} alt="M. Sai Kumar" className="w-24 h-24 rounded-full mx-auto mb-4 object-cover" />
                  <h3 className="font-semibold text-lg mb-1">M. Sai Kumar</h3>
                  <p className="text-primary font-medium mb-2">Team Member</p>
                </div>

                {
    /* Team Member 5 */
  }
                <div className="text-center">
                  <img src={mam} alt="Prof Ramya" className="w-24 h-24 rounded-full mx-auto mb-4 object-cover" />
                  <h3 className="font-semibold text-lg mb-1">Prof Ramya</h3>
                  <p className="text-primary font-medium mb-2">Team Guide</p>
                </div>

                {
    /* Team Member 6 */
  }
                <div className="text-center">
                  <img src={sis1} alt="M. Harshitha Reddy" className="w-24 h-24 rounded-full mx-auto mb-4 object-cover" />
                  <h3 className="font-semibold text-lg mb-1">M. Harshitha Reddy</h3>
                  <p className="text-primary font-medium mb-2">Team Member</p>
                </div>

                {
    /* Team Member 7 */
  }
                <div className="text-center">
                  <img src={mam1} alt="Prof Kalyani" className="w-24 h-24 rounded-full mx-auto mb-4 object-cover" />
                  <h3 className="font-semibold text-lg mb-1">Prof Kalyani</h3>
                  <p className="text-primary font-medium mb-2">Team Guide</p>
                </div>
              </div>

              <div className="text-center mt-8">
                <p className="text-sm text-muted-foreground italic">
                  This platform was built and is maintained by our dedicated team of professionals committed to breast cancer awareness and early detection.
                </p>
              </div>
            </CardContent>
          </Card>

          {
    /* Disclaimer */
  }
          <Card className="mt-8 border-warning">
            <CardContent className="pt-6">
              <h3 className="font-bold mb-3">Important Medical Disclaimer</h3>
              <div className="text-sm text-muted-foreground space-y-2">
                <p>
                  <strong>For Educational Purposes Only:</strong> The risk assessments and AI
                  analysis tools provided by Hope Connect are for educational and informational
                  purposes only.
                </p>
                <p>
                  <strong>Not a Substitute for Professional Care:</strong> This platform does not
                  provide medical diagnosis, treatment, or professional medical advice. Always
                  consult with a qualified healthcare provider for any medical concerns.
                </p>
                <p>
                  <strong>Emergency Situations:</strong> If you experience any concerning symptoms
                  or have found abnormalities, contact your healthcare provider immediately or call
                  emergency services.
                </p>
                <p>
                  <strong>AI Limitations:</strong> While our AI models achieve high accuracy rates,
                  they are tools to support awareness and cannot replace comprehensive medical
                  evaluation by trained professionals.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>;
}
