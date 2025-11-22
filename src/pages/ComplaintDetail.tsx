import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import Navbar from "@/components/Navbar";
import { MapPin, Clock, User, ArrowLeft, CheckCircle } from "lucide-react";
import { toast } from "sonner";

type Complaint = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  village: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  updated_at: string;
};

type TimelineEntry = {
  id: string;
  status: string;
  notes: string | null;
  created_at: string;
};

const ComplaintDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUserAndFetch = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      fetchComplaint();
      fetchTimeline();
    };
    checkUserAndFetch();
  }, [id, navigate]);

  const fetchComplaint = async () => {
    try {
      const { data, error } = await supabase
        .from("complaints")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setComplaint(data);
    } catch (error: any) {
      toast.error("शिकायत लोड करने में विफल / Failed to load complaint");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const fetchTimeline = async () => {
    try {
      const { data, error } = await supabase
        .from("complaint_timeline")
        .select("*")
        .eq("complaint_id", id)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setTimeline(data || []);
    } catch (error: any) {
      console.error("Timeline fetch error:", error);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      pending: "bg-secondary",
      in_progress: "bg-accent",
      resolved: "bg-success",
    };
    return colors[status] || "bg-muted";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-subtle">
        <Navbar />
        <div className="container mx-auto px-4 py-8 text-center">
          लोड हो रहा है... / Loading...
        </div>
      </div>
    );
  }

  if (!complaint) return null;

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate("/dashboard")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          वापस जाएं / Go Back
        </Button>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="md:col-span-2 space-y-6">
            <Card className="shadow-xl">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-3xl font-display mb-2">
                      {complaint.title}
                    </CardTitle>
                    <CardDescription>
                      शिकायत ID: {complaint.id.slice(0, 8)}...
                    </CardDescription>
                  </div>
                  <Badge className={getStatusColor(complaint.status)}>
                    {complaint.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">विवरण / Description</h3>
                  <p className="text-muted-foreground">{complaint.description}</p>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">श्रेणी / Category</p>
                    <p className="font-semibold capitalize">
                      {complaint.category.replace("_", " ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">प्राथमिकता / Priority</p>
                    <Badge>{complaint.priority}</Badge>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{complaint.village}</span>
                </div>

                {complaint.latitude && complaint.longitude && (
                  <div className="bg-muted p-3 rounded-lg text-sm">
                    स्थान: {complaint.latitude.toFixed(6)}, {complaint.longitude.toFixed(6)}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Timeline */}
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle>स्थिति समयरेखा / Status Timeline</CardTitle>
                <CardDescription>
                  शिकायत की प्रगति ट्रैक करें / Track complaint progress
                </CardDescription>
              </CardHeader>
              <CardContent>
                {timeline.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">
                    कोई समयरेखा प्रविष्टि नहीं / No timeline entries
                  </p>
                ) : (
                  <div className="space-y-4">
                    {timeline.map((entry, idx) => (
                      <div key={entry.id} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`h-8 w-8 rounded-full ${getStatusColor(entry.status)} flex items-center justify-center`}>
                            <CheckCircle className="h-4 w-4 text-white" />
                          </div>
                          {idx < timeline.length - 1 && (
                            <div className="h-12 w-0.5 bg-border" />
                          )}
                        </div>
                        <div className="flex-1 pb-4">
                          <p className="font-semibold capitalize">
                            {entry.status.replace("_", " ")}
                          </p>
                          {entry.notes && (
                            <p className="text-sm text-muted-foreground">{entry.notes}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(entry.created_at).toLocaleString("hi-IN")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>शिकायत विवरण / Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">दर्ज / Submitted</p>
                    <p className="text-sm font-semibold">
                      {new Date(complaint.created_at).toLocaleDateString("hi-IN")}
                    </p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">अंतिम अपडेट / Last Updated</p>
                    <p className="text-sm font-semibold">
                      {new Date(complaint.updated_at).toLocaleDateString("hi-IN")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-accent text-accent-foreground shadow-lg">
              <CardContent className="pt-6">
                <h3 className="font-semibold mb-2">सहायता चाहिए? / Need Help?</h3>
                <p className="text-sm mb-4 opacity-90">
                  किसी भी प्रश्न के लिए हमसे संपर्क करें
                </p>
                <Button variant="secondary" className="w-full">
                  संपर्क करें / Contact Support
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplaintDetail;
