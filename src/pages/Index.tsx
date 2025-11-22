import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import {
  Mic,
  MapPin,
  Bell,
  TrendingUp,
  Shield,
  Users,
  CheckCircle,
  Clock,
  FileText,
} from "lucide-react";

const Index = () => {
  const features = [
    {
      icon: <Mic className="h-8 w-8" />,
      title: "आवाज़ से शिकायत / Voice Complaint",
      description: "हिंदी या अंग्रेजी में अपनी आवाज़ रिकॉर्ड करें",
    },
    {
      icon: <MapPin className="h-8 w-8" />,
      title: "स्थान ट्रैकिंग / Location Tracking",
      description: "स्वचालित GPS स्थान कैप्चर",
    },
    {
      icon: <Bell className="h-8 w-8" />,
      title: "रीयल-टाइम अपडेट / Real-time Updates",
      description: "SMS और WhatsApp सूचनाएं",
    },
    {
      icon: <TrendingUp className="h-8 w-8" />,
      title: "AI वर्गीकरण / AI Classification",
      description: "स्वचालित श्रेणी और प्राथमिकता पहचान",
    },
  ];

  const stats = [
    { label: "शिकायतें दर्ज / Complaints", value: "1,200+", icon: <FileText /> },
    { label: "हल की गई / Resolved", value: "950+", icon: <CheckCircle /> },
    { label: "औसत समय / Avg Time", value: "2.5 दिन", icon: <Clock /> },
    { label: "गाँव / Villages", value: "45+", icon: <Users /> },
  ];

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Navbar />

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in">
          <Badge className="bg-secondary text-secondary-foreground">
            भारत सरकार पहल / Government of India Initiative
          </Badge>
          <h1 className="text-4xl md:text-6xl font-display font-bold leading-tight">
            स्मार्ट ग्राम शिकायत ऐप
            <br />
            <span className="text-3xl md:text-5xl bg-gradient-hero bg-clip-text text-transparent">
              Smart Village Grievance App
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            अपनी आवाज़ बुलंद करें। आसानी से शिकायतें दर्ज करें और वास्तविक समय में ट्रैक करें।
            <br />
            Voice your concerns. File complaints easily and track in real-time.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/submit-complaint">
              <Button size="lg" className="w-full sm:w-auto bg-gradient-hero hover:opacity-90">
                <Mic className="mr-2 h-5 w-5" />
                शिकायत दर्ज करें / Submit Complaint
              </Button>
            </Link>
            <Link to="/dashboard">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                डैशबोर्ड देखें / View Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, idx) => (
              <div key={idx} className="text-center space-y-2 animate-fade-in" style={{ animationDelay: `${idx * 100}ms` }}>
                <div className="flex justify-center">{stat.icon}</div>
                <div className="text-3xl md:text-4xl font-bold">{stat.value}</div>
                <div className="text-sm opacity-90">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
            प्रमुख सुविधाएं / Key Features
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            आधुनिक तकनीक से संचालित समाधान / Modern technology-powered solutions
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, idx) => (
            <Card
              key={idx}
              className="border-2 hover:border-primary hover:shadow-lg transition-all duration-base animate-slide-up"
              style={{ animationDelay: `${idx * 100}ms` }}
            >
              <CardHeader>
                <div className="w-16 h-16 rounded-xl bg-gradient-accent flex items-center justify-center text-accent-foreground mb-4">
                  {feature.icon}
                </div>
                <CardTitle className="text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">{feature.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="bg-muted py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              कैसे काम करता है / How It Works
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              { step: "1", title: "रिकॉर्ड करें / Record", desc: "अपनी शिकायत बोलें या टाइप करें" },
              { step: "2", title: "AI वर्गीकरण / AI Classifies", desc: "स्वचालित श्रेणी और प्राथमिकता" },
              { step: "3", title: "ट्रैक करें / Track", desc: "रीयल-टाइम स्थिति अपडेट प्राप्त करें" },
            ].map((item, idx) => (
              <div key={idx} className="text-center space-y-4 animate-fade-in" style={{ animationDelay: `${idx * 150}ms` }}>
                <div className="w-16 h-16 rounded-full bg-gradient-hero text-white flex items-center justify-center text-2xl font-bold mx-auto">
                  {item.step}
                </div>
                <h3 className="text-xl font-semibold">{item.title}</h3>
                <p className="text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <Card className="bg-gradient-hero text-white shadow-xl">
          <CardContent className="py-12 text-center space-y-6">
            <Shield className="h-16 w-16 mx-auto" />
            <h2 className="text-3xl md:text-4xl font-display font-bold">
              आज ही शुरू करें / Get Started Today
            </h2>
            <p className="text-lg opacity-90 max-w-2xl mx-auto">
              पारदर्शी और कुशल शिकायत समाधान में शामिल हों
              <br />
              Join transparent and efficient grievance resolution
            </p>
            <Link to="/auth">
              <Button size="lg" variant="secondary" className="bg-white text-primary hover:bg-white/90">
                अभी पंजीकरण करें / Register Now
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="bg-primary text-primary-foreground py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm opacity-90">
            © 2025 Smart Village Grievance App. सर्वाधिकार सुरक्षित / All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
