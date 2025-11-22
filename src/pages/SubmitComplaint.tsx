import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import { Mic, MicOff, MapPin, Upload } from "lucide-react";

const categories = [
  { value: "water_supply", label: "जल आपूर्ति / Water Supply" },
  { value: "electricity", label: "बिजली / Electricity" },
  { value: "roads", label: "सड़कें / Roads" },
  { value: "drainage", label: "जल निकासी / Drainage" },
  { value: "health", label: "स्वास्थ्य / Health" },
  { value: "sanitation", label: "स्वच्छता / Sanitation" },
  { value: "animal", label: "पशु / Animal" },
  { value: "other", label: "अन्य / Other" },
];

const priorities = [
  { value: "low", label: "कम / Low" },
  { value: "medium", label: "मध्यम / Medium" },
  { value: "high", label: "उच्च / High" },
];

const SubmitComplaint = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("medium");
  const [village, setVillage] = useState("");
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      setUser(session.user);

      // Fetch user profile for village
      const { data: profile } = await supabase
        .from("profiles")
        .select("village")
        .eq("id", session.user.id)
        .single();

      if (profile?.village) {
        setVillage(profile.village);
      }
    };
    checkUser();
  }, [navigate]);

  useEffect(() => {
    // Get user's location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Location error:", error);
          toast.error("स्थान प्राप्त नहीं हो सका / Could not get location");
        }
      );
    }
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const audioText = "Voice recording captured (transcription would be implemented with AI)";
        setDescription(audioText);
        toast.success("रिकॉर्डिंग पूर्ण / Recording completed");
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast.success("रिकॉर्डिंग शुरू / Recording started");
    } catch (error) {
      toast.error("माइक्रोफ़ोन एक्सेस विफल / Microphone access failed");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from("complaints").insert([{
        user_id: user.id,
        title,
        description,
        category: category as any,
        priority: priority as any,
        village,
        latitude: location?.lat || null,
        longitude: location?.lng || null,
      }]);

      if (error) throw error;

      toast.success("शिकायत सफलतापूर्वक दर्ज की गई / Complaint submitted successfully!");
      navigate("/dashboard");
    } catch (error: any) {
      toast.error(error.message || "शिकायत दर्ज करने में विफल / Failed to submit complaint");
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-2xl mx-auto shadow-xl">
          <CardHeader>
            <CardTitle className="text-3xl font-display">
              शिकायत दर्ज करें / Submit Complaint
            </CardTitle>
            <CardDescription>
              अपनी समस्या का विवरण प्रदान करें / Provide details about your issue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Voice Recording */}
              <div className="space-y-2">
                <Label>आवाज़ रिकॉर्डिंग / Voice Recording</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={isRecording ? "bg-destructive" : "bg-gradient-accent"}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="mr-2 h-4 w-4" />
                        रुकें / Stop
                      </>
                    ) : (
                      <>
                        <Mic className="mr-2 h-4 w-4" />
                        रिकॉर्ड करें / Record
                      </>
                    )}
                  </Button>
                  {isRecording && (
                    <div className="flex items-center text-destructive animate-pulse">
                      <div className="h-3 w-3 rounded-full bg-destructive mr-2" />
                      रिकॉर्डिंग... / Recording...
                    </div>
                  )}
                </div>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">शीर्षक / Title *</Label>
                <Input
                  id="title"
                  placeholder="संक्षिप्त शीर्षक दर्ज करें"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">विवरण / Description *</Label>
                <Textarea
                  id="description"
                  placeholder="अपनी समस्या का विस्तृत विवरण दें"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  required
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category">श्रेणी / Category *</Label>
                <Select value={category} onValueChange={setCategory} required>
                  <SelectTrigger>
                    <SelectValue placeholder="श्रेणी चुनें / Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Priority */}
              <div className="space-y-2">
                <Label htmlFor="priority">प्राथमिकता / Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {priorities.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Village */}
              <div className="space-y-2">
                <Label htmlFor="village">गाँव / Village *</Label>
                <Input
                  id="village"
                  placeholder="गाँव का नाम"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  required
                />
              </div>

              {/* Location Info */}
              {location && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted p-3 rounded-lg">
                  <MapPin className="h-4 w-4" />
                  <span>
                    स्थान: {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                  </span>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "जमा किया जा रहा है..." : "शिकायत दर्ज करें / Submit Complaint"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SubmitComplaint;
