import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  useListPositions,
  useSelfAssignPosition,
  getListPositionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { MapPin, Clock, BookOpen, Search, Filter, Calendar, GraduationCap } from "lucide-react";

const SUBJECTS = [
  "All", "Math", "English", "Science", "History", "Art", "Music", "PE",
  "Biology", "Chemistry", "Physics", "Spanish", "French", "Computer Science",
  "Special Education",
];

export default function SubPositions() {
  const [subject, setSubject] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const params = {
    status: "open" as const,
    ...(subject !== "All" ? { subject } : {}),
    ...(dateFilter ? { date: dateFilter } : {}),
  };

  const { data: positions, isLoading } = useListPositions(params);
  const selfAssign = useSelfAssignPosition();

  const handleAssign = () => {
    if (!confirmId) return;
    selfAssign.mutate(
      { id: confirmId },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListPositionsQueryKey() });
          setConfirmId(null);
          toast({ title: "Position assigned!", description: "You will receive a notification with details." });
        },
        onError: (e: any) => {
          setConfirmId(null);
          toast({ title: "Could not assign", description: e?.message ?? "Position may already be filled.", variant: "destructive" });
        },
      },
    );
  };

  const confirmPos = positions?.find((p) => p.id === confirmId);

  return (
    <AppLayout>
      <div className="p-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Open Positions</h1>
          <p className="text-muted-foreground mt-1">Browse and self-assign to available substitute positions.</p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-date-filter"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="pl-9"
              placeholder="Filter by date"
            />
          </div>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger data-testid="select-subject-filter" className="w-44">
              <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Subject" />
            </SelectTrigger>
            <SelectContent>
              {SUBJECTS.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(subject !== "All" || dateFilter) && (
            <Button variant="ghost" onClick={() => { setSubject("All"); setDateFilter(""); }}>
              Clear
            </Button>
          )}
        </div>

        {/* Positions list */}
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
          </div>
        ) : positions?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No open positions found</p>
            <p className="text-sm mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="space-y-4">
            {positions?.map((pos) => (
              <Card key={pos.id} data-testid={`position-card-${pos.id}`} className="border-border hover:border-primary/30 hover:shadow-md transition-all">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground">{pos.title}</h3>
                        <Badge className="bg-blue-100 text-blue-700 text-xs">{pos.subject}</Badge>
                        {pos.gradeLevel && <Badge variant="outline" className="text-xs">{pos.gradeLevel}</Badge>}
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mt-2">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />{pos.school}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />{pos.date}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />{pos.startTime} – {pos.endTime}
                        </span>
                      </div>
                      {pos.description && (
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{pos.description}</p>
                      )}
                    </div>
                    <Button
                      data-testid={`button-assign-${pos.id}`}
                      onClick={() => setConfirmId(pos.id)}
                      className="flex-shrink-0"
                    >
                      Assign me
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Confirm dialog */}
      <Dialog open={!!confirmId} onOpenChange={(open) => !open && setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Assignment</DialogTitle>
            <DialogDescription>
              You're about to assign yourself to this position. You'll receive a notification with details.
            </DialogDescription>
          </DialogHeader>
          {confirmPos && (
            <div className="p-4 rounded-lg bg-muted space-y-2 text-sm">
              <p><strong>{confirmPos.title}</strong></p>
              <p className="text-muted-foreground">{confirmPos.school} · {confirmPos.subject}</p>
              <p className="text-muted-foreground">{confirmPos.date} · {confirmPos.startTime}–{confirmPos.endTime}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button>
            <Button data-testid="button-confirm-assign" onClick={handleAssign} disabled={selfAssign.isPending}>
              {selfAssign.isPending ? "Assigning..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
