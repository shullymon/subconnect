import AppLayout from "@/components/AppLayout";
import { useGetMyAssignments } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ClipboardList, MapPin, Calendar, Clock } from "lucide-react";

const statusStyles: Record<string, string> = {
  active: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-gray-100 text-gray-500",
};

export default function SubAssignments() {
  const { data: assignments, isLoading } = useGetMyAssignments();

  return (
    <AppLayout>
      <div className="p-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">My Assignments</h1>
          <p className="text-muted-foreground mt-1">Your complete assignment history.</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        ) : assignments?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No assignments yet</p>
            <p className="text-sm mt-1">Self-assign to open positions to get started.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {assignments?.map((a) => (
              <Card key={a.id} data-testid={`assignment-row-${a.id}`} className="border-border">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground">{a.position?.title ?? "Position"}</h3>
                        <Badge className={`text-xs ${statusStyles[a.status]}`}>{a.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />{a.position?.school ?? "—"}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />{a.position?.date ?? "—"}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />{a.position?.startTime}–{a.position?.endTime}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        Assigned {new Date(a.assignedAt).toLocaleDateString()}
                        {a.assignedBy === "self" ? " (self-assigned)" : " (by admin)"}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-muted-foreground">{a.position?.subject}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
