import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Navbar from "@/components/Navbar";
import { FileText, Clock, CheckCircle, AlertCircle, Eye } from "lucide-react";
import { toast } from "sonner";

type Complaint = {
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  village: string;
  created_at: string;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      setUser(session.user);
      fetchComplaints(session.user.id);
    };
    checkUser();
  }, [navigate]);

  const fetchComplaints = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("complaints")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setComplaints(data || []);
    } catch (error: any) {
      toast.error("शिकायतें लोड करने में विफल / Failed to load complaints");
    } finally {
      setLoading(false);
    }
  };

  const filteredComplaints = complaints.filter((complaint) => {
    const statusMatch = filterStatus === "all" || complaint.status === filterStatus;
    const categoryMatch = filterCategory === "all" || complaint.category === filterCategory;
    return statusMatch && categoryMatch;
  });

  const stats = [
    {
      title: "कुल / Total",
      value: complaints.length,
      icon: <FileText className="h-5 w-5" />,
      color: "text-primary",
    },
    {
      title: "लंबित / Pending",
      value: complaints.filter((c) => c.status === "pending").length,
      icon: <Clock className="h-5 w-5" />,
      color: "text-secondary",
    },
    {
      title: "प्रगति में / In Progress",
      value: complaints.filter((c) => c.status === "in_progress").length,
      icon: <AlertCircle className="h-5 w-5" />,
      color: "text-accent",
    },
    {
      title: "हल / Resolved",
      value: complaints.filter((c) => c.status === "resolved").length,
      icon: <CheckCircle className="h-5 w-5" />,
      color: "text-success",
    },
  ];

  const getStatusBadge = (status: string) => {
    const variants: { [key: string]: "default" | "secondary" | "destructive" | "outline" } = {
      pending: "secondary",
      in_progress: "default",
      resolved: "outline",
    };
    return variants[status] || "default";
  };

  const getPriorityBadge = (priority: string) => {
    const colors: { [key: string]: string } = {
      high: "bg-destructive text-destructive-foreground",
      medium: "bg-secondary text-secondary-foreground",
      low: "bg-muted text-muted-foreground",
    };
    return colors[priority] || colors.medium;
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-display font-bold mb-2">
            डैशबोर्ड / Dashboard
          </h1>
          <p className="text-muted-foreground">
            अपनी सभी शिकायतों को ट्रैक करें / Track all your complaints
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map((stat, idx) => (
            <Card key={idx} className="shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{stat.title}</p>
                    <p className="text-3xl font-bold">{stat.value}</p>
                  </div>
                  <div className={stat.color}>{stat.icon}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card className="mb-6 shadow-lg">
          <CardHeader>
            <CardTitle>फ़िल्टर / Filters</CardTitle>
            <CardDescription>शिकायतें खोजने के लिए फ़िल्टर लागू करें</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full md:w-[200px]">
                  <SelectValue placeholder="स्थिति / Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">सभी / All</SelectItem>
                  <SelectItem value="pending">लंबित / Pending</SelectItem>
                  <SelectItem value="in_progress">प्रगति में / In Progress</SelectItem>
                  <SelectItem value="resolved">हल / Resolved</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-full md:w-[200px]">
                  <SelectValue placeholder="श्रेणी / Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">सभी / All</SelectItem>
                  <SelectItem value="water_supply">जल आपूर्ति / Water</SelectItem>
                  <SelectItem value="electricity">बिजली / Electricity</SelectItem>
                  <SelectItem value="roads">सड़कें / Roads</SelectItem>
                  <SelectItem value="drainage">निकासी / Drainage</SelectItem>
                  <SelectItem value="health">स्वास्थ्य / Health</SelectItem>
                  <SelectItem value="sanitation">स्वच्छता / Sanitation</SelectItem>
                  <SelectItem value="animal">पशु / Animal</SelectItem>
                  <SelectItem value="other">अन्य / Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Complaints Table */}
        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle>शिकायतें / Complaints</CardTitle>
            <CardDescription>
              {filteredComplaints.length} शिकायतें मिलीं / complaints found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">लोड हो रहा है... / Loading...</div>
            ) : filteredComplaints.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                कोई शिकायत नहीं मिली / No complaints found
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>शीर्षक / Title</TableHead>
                      <TableHead>श्रेणी / Category</TableHead>
                      <TableHead>प्राथमिकता / Priority</TableHead>
                      <TableHead>स्थिति / Status</TableHead>
                      <TableHead>गाँव / Village</TableHead>
                      <TableHead>तिथि / Date</TableHead>
                      <TableHead className="text-right">कार्रवाई / Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredComplaints.map((complaint) => (
                      <TableRow key={complaint.id}>
                        <TableCell className="font-medium">{complaint.title}</TableCell>
                        <TableCell className="capitalize">
                          {complaint.category.replace("_", " ")}
                        </TableCell>
                        <TableCell>
                          <Badge className={getPriorityBadge(complaint.priority)}>
                            {complaint.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadge(complaint.status)}>
                            {complaint.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell>{complaint.village}</TableCell>
                        <TableCell>
                          {new Date(complaint.created_at).toLocaleDateString("hi-IN")}
                        </TableCell>
                        <TableCell className="text-right">
                          <Link to={`/complaint/${complaint.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
