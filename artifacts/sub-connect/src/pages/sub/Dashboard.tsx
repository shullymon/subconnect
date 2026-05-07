import { useUser } from "@clerk/react";
import { Link } from "wouter";
import { Calendar, Briefcase, Star, ClipboardList, ArrowRight, AlertCircle } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMyProfile, useGetMyAssignments, useListPositions } from "@workspace/api-client-react";

export default function SubDashboard() {
  const { user } = useUser();
  const { data: profile, isLoading: profileLoading } = useGetMyProfile();
  const { data: assignments, isLoading: assignmentsLoading } = useGetMyAssignments();
  const { data: openPositions } = useListPositions({ status: "open" });

  const upcomingAssignments = assignments?.filter((a) => a.status === "active") ?? [];
  const completedAssignments = assignments?.filter((a) => a.status === "completed") ?? [];
  const recentCompleted = completedAssignments.slice(0, 3);

  const statusColor: Record<string, string> = {
    active: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-500",
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground" data-testid="dashboard-heading">
            Welcome back, {user?.firstName}
          </h1>
          <p className="text-muted-foreground mt-1">Here's what's happening with your substitute work.</p>
        </div>

        {/* Profile incomplete warning */}
        {!profileLoading && !profile && (
          <div className="mb-6 p-4 rounded-lg border border-amber-200 bg-amber-50 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-800">Complete your profile</p>
              <p className="text-xs text-amber-600">Set up your profile to start appearing to schools.</p>
            </div>
            <Link href="/sub/profile">
              <Button size="sm" variant="outline" className="text-amber-700 border-amber-300">
                Set up profile
              </Button>
            </Link>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: "Upcoming",
              value: upcomingAssignments.length,
              icon: Calendar,
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
            {
              label: "Completed",
              value: completedAssignments.length,
              icon: ClipboardList,
              color: "text-green-600",
              bg: "bg-green-50",
            },
            {
              label: "Open Positions",
              value: openPositions?.length ?? "—",
              icon: Briefcase,
              color: "text-purple-600",
              bg: "bg-purple-50",
            },
            {
              label: "Avg Rating",
              value: profile?.averageRating != null ? profile.averageRating.toFixed(1) : "—",
              icon: Star,
              color: "text-amber-600",
              bg: "bg-amber-50",
            },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} className="border-border">
              <CardContent className="p-5">
                <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center mb-3`}>
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
                <p className="text-2xl font-bold text-foreground" data-testid={`stat-${label.toLowerCase()}`}>{value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Upcoming Assignments */}
          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-semibold">Upcoming Assignments</CardTitle>
              <Link href="/sub/assignments">
                <Button variant="ghost" size="sm" className="text-xs gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {assignmentsLoading ? (
                <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
              ) : upcomingAssignments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No upcoming assignments</p>
                  <Link href="/sub/positions">
                    <Button variant="link" size="sm" className="mt-1 text-xs">Browse open positions</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {upcomingAssignments.slice(0, 4).map((a) => (
                    <div key={a.id} data-testid={`assignment-card-${a.id}`} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{a.position?.title}</p>
                        <p className="text-xs text-muted-foreground">{a.position?.school} · {a.position?.date}</p>
                      </div>
                      <Badge className={`text-xs ${statusColor[a.status]}`}>{a.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Links */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[
                  { href: "/sub/availability", label: "Update Availability", icon: Calendar, desc: "Set the days you're available" },
                  { href: "/sub/positions", label: "Browse Positions", icon: Briefcase, desc: `${openPositions?.length ?? 0} open positions available` },
                  { href: "/sub/profile", label: "Edit Profile", icon: ClipboardList, desc: "Update bio, subjects, and photo" },
                ].map(({ href, label, icon: Icon, desc }) => (
                  <Link key={href} href={href}>
                    <div data-testid={`quick-action-${label.toLowerCase().replace(/\s+/g, "-")}`} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 hover:border-primary/30 transition-all cursor-pointer group">
                      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10 transition-colors">
                        <Icon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{label}</p>
                        <p className="text-xs text-muted-foreground">{desc}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
