import AppLayout from "@/components/AppLayout";
import { useGetAdminDashboard, useGetSubsBySubject } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Users, Briefcase, ClipboardList, TrendingUp, ArrowRight, MapPin, Calendar } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EF4444", "#06B6D4", "#EC4899"];

const statusStyles: Record<string, string> = {
  active: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-gray-100 text-gray-500",
};

export default function AdminDashboard() {
  const { data: dashboard, isLoading } = useGetAdminDashboard();
  const { data: bySubject } = useGetSubsBySubject();

  return (
    <AppLayout isAdmin>
      <div className="p-8 max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground" data-testid="admin-dashboard-heading">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-1">Overview of your substitute management system.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/positions">
              <Button variant="outline" size="sm">Post Position</Button>
            </Link>
            <Link href="/admin/assign">
              <Button size="sm">Assign Sub</Button>
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {isLoading ? (
            [...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
          ) : (
            [
              { label: "Total Subs", value: dashboard?.totalSubs, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
              { label: "Active Subs", value: dashboard?.activeSubs, icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
              { label: "Open Positions", value: dashboard?.openPositions, icon: Briefcase, color: "text-amber-600", bg: "bg-amber-50" },
              { label: "Total Assignments", value: dashboard?.totalAssignments, icon: ClipboardList, color: "text-purple-600", bg: "bg-purple-50" },
            ].map(({ label, value, icon: Icon, color, bg }) => (
              <Card key={label} className="border-border">
                <CardContent className="p-5">
                  <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center mb-3`}>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                  <p className="text-2xl font-bold text-foreground" data-testid={`admin-stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>{value ?? "—"}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          {/* Subs by Subject Chart */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Subs by Subject</CardTitle>
            </CardHeader>
            <CardContent>
              {!bySubject || bySubject.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={bySubject.slice(0, 8)} layout="vertical" margin={{ left: 0, right: 20, top: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(220 13% 90%)" />
                    <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="subject" tick={{ fontSize: 12 }} width={90} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ background: "white", border: "1px solid hsl(220 13% 88%)", borderRadius: 8, fontSize: 12 }}
                      formatter={(value: number) => [`${value} sub${value !== 1 ? "s" : ""}`, "Count"]}
                    />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {bySubject.slice(0, 8).map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Positions */}
          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-semibold">Upcoming Open Positions</CardTitle>
              <Link href="/admin/positions">
                <Button variant="ghost" size="sm" className="text-xs gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
              ) : dashboard?.upcomingPositions?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No open positions</div>
              ) : (
                <div className="space-y-2">
                  {dashboard?.upcomingPositions?.map((p) => (
                    <div key={p.id} data-testid={`upcoming-position-${p.id}`} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/40 transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{p.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" />{p.school} · <Calendar className="w-3 h-3" />{p.date}
                        </p>
                      </div>
                      <Badge className="bg-blue-100 text-blue-700 text-xs">{p.subject}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Assignments */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Recent Assignments</CardTitle>
            <Link href="/admin/history">
              <Button variant="ghost" size="sm" className="text-xs gap-1">
                View history <ArrowRight className="w-3 h-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : dashboard?.recentAssignments?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">No assignments yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Sub</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">School</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Subject</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Date</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard?.recentAssignments?.map((a) => (
                      <tr key={a.id} data-testid={`recent-assignment-${a.id}`} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-2.5 px-3 font-medium text-foreground">{a.subName}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{a.school}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{a.subject}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{a.date}</td>
                        <td className="py-2.5 px-3">
                          <Badge className={`text-xs ${statusStyles[a.status]}`}>{a.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
