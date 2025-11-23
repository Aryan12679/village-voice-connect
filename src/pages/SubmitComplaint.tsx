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
import { Mic, MicOff, MapPin } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { buildSuggestionFromTranscript, ComplaintSuggestion } from "@/lib/ai";
import { blobToBase64 } from "@/lib/utils";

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

type ComplaintFormOverrides = Partial<{
  title: string;
  description: string;
  category: string;
  priority: string;
  village: string;
  audioUrl: string | null;
}>;

type AiStatus = "idle" | "listening" | "processing" | "auto-submitting";

const aiStatusMessages: Record<AiStatus, string> = {
  idle: "तैयार / Ready",
  listening: "आवाज़ सुनी जा रही है / Listening",
  processing: "एआई प्रोसेस कर रहा है / Processing",
  "auto-submitting": "स्वतः शिकायत दर्ज हो रही है / Auto submitting",
};

const SubmitComplaint = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiStatus>("idle");
  const [aiTranscript, setAiTranscript] = useState("");
  const [autoSubmitEnabled, setAutoSubmitEnabled] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("medium");
  const [village, setVillage] = useState("");
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioUploading, setAudioUploading] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  const applySuggestion = (suggestion: ComplaintSuggestion, transcript: string) => {
    setTitle(suggestion.title);
    setDescription(suggestion.description);
    setCategory(suggestion.category);
    setPriority(suggestion.priority);
    setAiTranscript(transcript);
    setAiStatus("idle");
    setConfirmDialogOpen(true);
  };

  const uploadAudioRecording = async (blob: Blob) => {
    if (!user) return null;
    const path = `${user.id}/${Date.now()}.webm`;
    setAudioUploading(true);
    const { error } = await supabase.storage
      .from("complaint-audio")
      .upload(path, blob, {
        cacheControl: "3600",
        contentType: "audio/webm",
        upsert: true,
      });
    setAudioUploading(false);
    if (error) {
      console.error("audio upload error", error);
      throw error;
    }
    const { data } = supabase.storage.from("complaint-audio").getPublicUrl(path);
    return data?.publicUrl || null;
  };

  const requestTranscription = async (blob: Blob) => {
    try {
      const base64 = await blobToBase64(blob);
      const { data, error } = await supabase.functions.invoke<{
        transcript: string;
        suggestion: ComplaintSuggestion;
      }>("transcribe", {
        body: {
          audioBase64: base64,
          language: "hi",
        },
      });

      if (error) {
        console.error("transcription function error", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("transcription invoke failed", error);
      return null;
    }
  };

  const handleAudioBlob = async (blob: Blob) => {
    try {
      setAiStatus("processing");
      let url: string | null = null;
      try {
        url = await uploadAudioRecording(blob);
      } catch (error: any) {
        console.error("audio upload failed", error);
        toast.error("ऑडियो स्टोर नहीं हो सका, फिर भी एआई जारी रहेगा / Audio storage failed, continuing with AI");
      }
      setAudioUrl(url);

      const response = await requestTranscription(blob);
      const transcript = response?.transcript?.trim() || "Voice recording captured. कृपया स्वतः भरे गए विवरण की जाँच करें.";
      const suggestion = response?.suggestion || buildSuggestionFromTranscript(transcript);

      applySuggestion(suggestion, transcript);
    } catch (error) {
      console.error("handleAudioBlob failure", error);
      toast.error("रिकॉर्डिंग प्रोसेस नहीं हो सकी / Unable to process recording");
      setAiStatus("idle");
    }
  };

  const startSpeechRecognition = () => {
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      return false;
    }

    const recognition = new SpeechRecognitionClass();
    recognition.lang = "hi-IN";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalTranscript = "";

    recognition.onstart = () => {
      setIsRecording(true);
      setAiStatus("listening");
      setAiTranscript("");
    };

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join(" ")
        .trim();
      finalTranscript = transcript;
      setAiTranscript(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      toast.error("AI ट्रांसक्रिप्शन विफल / AI transcription failed");
      setIsRecording(false);
      setAiStatus("idle");
    };

    recognition.onend = () => {
      setIsRecording(false);
      setAiStatus("processing");
      recognitionRef.current = null;
      if (!finalTranscript) {
        setAiStatus("idle");
        toast.error("कोई आवाज़ कैप्चर नहीं हुई / No speech captured");
        return;
      }
      const suggestion = buildSuggestionFromTranscript(finalTranscript);
      setAudioUrl(null);
      applySuggestion(suggestion, finalTranscript);
    };

    recognitionRef.current = recognition;
    recognition.start();
    toast.success("AI रिकॉर्डिंग शुरू / AI recording started");
    return true;
  };

  const startMediaRecorderFlow = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("यह डिवाइस रिकॉर्डिंग को सपोर्ट नहीं करता / Device cannot record audio");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaRecorderRef.current = null;
        setIsRecording(false);
        if (!chunksRef.current.length) {
          setAiStatus("idle");
          toast.error("रिकॉर्डिंग उपलब्ध नहीं / No recording captured");
          return;
        }
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        chunksRef.current = [];
        await handleAudioBlob(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setAiStatus("listening");
      setAiTranscript("");
      toast.success("रिकॉर्डिंग शुरू / Recording started");
    } catch (error) {
      console.error("startRecording error", error);
      toast.error("माइक्रोफ़ोन एक्सेस विफल / Microphone access failed");
    }
  };

  const startRecording = async () => {
    const usingSpeechRecognition = startSpeechRecognition();
    if (!usingSpeechRecognition) {
      await startMediaRecorderFlow();
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      return;
    }
    if (mediaRecorderRef.current && isRecording) {
      setAiStatus("processing");
      mediaRecorderRef.current.stop();
    }
  };

  const submitComplaint = async (overrides?: ComplaintFormOverrides) => {
    if (!user) return;
    if (loading) return;

    const payload = {
      title: overrides?.title ?? title,
      description: overrides?.description ?? description,
      category: overrides?.category ?? category,
      priority: overrides?.priority ?? priority,
      village: overrides?.village ?? village,
      audioUrl: overrides?.audioUrl ?? audioUrl,
    };

    if (!payload.title || !payload.description || !payload.category || !payload.village) {
      toast.error("एआई डेटा अधूरा है / AI data is incomplete. Please review fields.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from("complaints").insert([{
        user_id: user.id,
        title: payload.title,
        description: payload.description,
        category: payload.category as any,
        priority: payload.priority as any,
        village: payload.village,
        audio_url: payload.audioUrl || null,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitComplaint();
  };

  const handleConfirmSubmit = async () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setConfirmDialogOpen(false);
    setAiStatus("auto-submitting");
    await submitComplaint({ audioUrl });
    setAiStatus("idle");
  };

  const handleCancelConfirmation = () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setConfirmDialogOpen(false);
  };

  useEffect(() => {
    if (!confirmDialogOpen || !autoSubmitEnabled) {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
      return;
    }

    setCountdown(5);
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownRef.current) {
            clearInterval(countdownRef.current);
            countdownRef.current = null;
          }
          handleConfirmSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
    };
  }, [confirmDialogOpen, autoSubmitEnabled]);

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

              <div className="flex flex-col gap-2 rounded-lg border border-dashed p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">AI ऑटो-सबमिट</p>
                    <p className="text-xs text-muted-foreground">
                      रिकॉर्डिंग के बाद एआई स्वतः श्रेणी चुने और शिकायत दर्ज करे
                    </p>
                  </div>
                  <Switch checked={autoSubmitEnabled} onCheckedChange={setAutoSubmitEnabled} />
                </div>
                <p className="text-xs text-muted-foreground">
                  स्थिति: {aiStatusMessages[aiStatus]}
                </p>
              </div>

              {aiTranscript && (
                <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                  <p className="font-semibold mb-1">AI ट्रांसक्रिप्ट / AI Transcript</p>
                  <p className="text-muted-foreground whitespace-pre-line">{aiTranscript}</p>
                </div>
              )}

              {audioUploading && (
                <div className="rounded-lg border border-dashed bg-muted/40 p-3 text-sm text-muted-foreground">
                  ऑडियो अपलोड हो रहा है... / Uploading audio...
                </div>
              )}

              {audioUrl && (
                <div className="rounded-lg border bg-muted/70 p-3 space-y-2">
                  <p className="text-sm font-medium">रिकॉर्डिंग सुनें / Playback</p>
                  <audio controls src={audioUrl} className="w-full" />
                </div>
              )}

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
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>एआई ने शिकायत तैयार की / AI prepared your complaint</AlertDialogTitle>
            <AlertDialogDescription>
              {autoSubmitEnabled
                ? `स्वतः ${countdown} सेकंड में जमा हो जाएगी जब तक आप रोकें नहीं / Auto submits in ${countdown}s unless you cancel`
                : "कृपया नीचे विवरण की पुष्टि करें / Please review and confirm."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="rounded-lg bg-muted/40 p-3 text-sm space-y-2">
            <div>
              <span className="font-semibold">शीर्षक:</span> {title || "-"}
            </div>
            <div>
              <span className="font-semibold">विवरण:</span> {description || "-"}
            </div>
            <div className="flex flex-wrap gap-4">
              <span className="font-semibold">श्रेणी:</span>
              <span>{categories.find((c) => c.value === category)?.label || category || "-"}</span>
            </div>
            <div className="flex flex-wrap gap-4">
              <span className="font-semibold">प्राथमिकता:</span>
              <span>{priorities.find((p) => p.value === priority)?.label || priority}</span>
            </div>
            {audioUrl && (
              <div className="text-xs text-muted-foreground">
                ऑडियो लिंक संग्रहीत: <a href={audioUrl} target="_blank" rel="noreferrer" className="underline">रिकॉर्डिंग</a>
              </div>
            )}
          </div>

          <AlertDialogFooter>
            <div className="text-xs text-muted-foreground mr-auto">
              {autoSubmitEnabled
                ? `रद्द करें पर क्लिक करके स्वतः जमा रोकें / Click cancel to stop auto submit`
                : "संतुष्ट होने पर जमा करें / Submit when satisfied"}
            </div>
            <AlertDialogCancel onClick={handleCancelConfirmation}>रद्द करें</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmSubmit} disabled={loading}>
              पुष्टि करें और जमा करें
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SubmitComplaint;
