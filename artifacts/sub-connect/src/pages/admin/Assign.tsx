import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import {
  useListPositions,
  useListSubs,
  useGetSubAvailability,
  useCreateAssignment,
  getListPositionsQueryKey,
  getGetSubAvailabilityQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, CheckCircle2, Calendar, MapPin, Clock, UserCheck, Users } from "lucide-react";

function StarDisplay({ rating }: { rating: number | null }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map((s) => (
        <Star key={s} className={`w-3 h-3 ${s <= Math.round(rating ?? 0) ? "text-amber-400 fill-amber-400" : "text-gray-200"}`} />
      ))}
    </div>
  );
}

function SubAvailabilityBadge({ subId, date }: { subId: number; date: string }) {
  const { data: avail } = useGetSubAvailability(subId, {
    query: { enabled: !!subId && !!date, queryKey: getGetSubAvailabilityQueryKey(subId) },
  });

  if (!avail || !date) return null;

  const dayOfWeek = new Date(date + "T00:00:00").getDay();
  const specificMatch = avail.find((a) => a.specificDate === date);
  const weeklyMatch = avail.find((a) => a.dayOfWeek === dayOfWeek);

  const isAvail = specificMatch?.isAvailable ?? weeklyMatch?.isAvailable ?? false;
  const hasData = specificMatch || weeklyMatch;

  if (!hasData) return <Badge className="text-xs bg-gray-100 text-gray-500">Unknown</Badge>;
  return (
    <Badge className={`text-xs ${isAvail ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
      {isAvail ? "Available" : "Unavailable"}
    </Badge>
  );
}

export default function AdminAssign() {
  const [selectedPosition, setSelectedPosition] = useState<any>(null);
  const [selectedSub, setSelectedSub] = useState<any>(null);
  const [notes, setNotes] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: openPositions, isLoading: posLoading } = useListPositions({ status: "open" });
  const subParams = subjectFilter !== "All" ? { subject: subjectFilter } : {};
  const { data: subs, isLoading: subsLoading } = useListSubs(subParams as any);

  const createAssignment = useCreateAssignment();

  const availableSubjects = [...new Set(subs?.flatMap((s) => s.subjects ?? []) ?? [])].sort();

  const handleAssign = () => {
    if (!selectedPosition || !selectedSub) return;
    createAssignment.mutate(
      { data: { positionId: selectedPosition.id, subId: selectedSub.id, notes: notes || undefined } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListPositionsQueryKey() });
          setSelectedPosition(null);
          setSelectedSub(null);
          setNotes("");
          toast({ title: "Sub assigned!", description: `${selectedSub.firstName} assigned to ${selectedPosition.title}` });
        },
        onError: (e: any) => toast({ title: "Error", description: e?.message, variant: "destructive" }),
      },
    );
  };

  return (
    <AppLayout isAdmin>
      <div className="p-8 max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Assign Substitute</h1>
          <p className="text-muted-foreground mt-1">Select a position, then choose an available substitute.</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Step 1: Pick position */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-semibold">1</div>
              <h2 className="font-semibold text-foreground">Select a Position</h2>
            </div>
            {posLoading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
            ) : openPositions?.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground border border-border rounded-lg">
                <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No open positions</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {openPositions?.map((pos) => (
                  <Card
                    key={pos.id}
                    data-testid={`assign-position-${pos.id}`}
                    className={`border cursor-pointer transition-all ${selectedPosition?.id === pos.id ? "border-primary bg-primary/5 shadow-sm" : "border-border hover:border-primary/30"}`}
                    onClick={() => setSelectedPosition(pos)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium text-foreground text-sm">{pos.title}</p>
                            <Badge variant="outline" className="text-xs">{pos.subject}</Badge>
                          </div>
                          <div className="text-xs text-muted-foreground space-y-0.5">
                            <p className="flex items-center gap-1"><MapPin className="w-3 h-3" />{pos.school}</p>
                            <p className="flex items-center gap-1"><Calendar className="w-3 h-3" />{pos.date} · <Clock className="w-3 h-3" />{pos.startTime}–{pos.endTime}</p>
                          </div>
                        </div>
                        {selectedPosition?.id === pos.id && <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Step 2: Pick sub */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-semibold ${selectedPosition ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}>2</div>
              <h2 className={`font-semibold ${selectedPosition ? "text-foreground" : "text-muted-foreground"}`}>Select a Substitute</h2>
            </div>

            {selectedPosition && (
              <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                <SelectTrigger className="mb-3 w-full" data-testid="select-sub-filter">
                  <SelectValue placeholder="Filter by subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All subjects</SelectItem>
                  {availableSubjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            )}

            {!selectedPosition ? (
              <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
                <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Select a position first</p>
              </div>
            ) : subsLoading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {subs?.map((sub) => (
                  <Card
                    key={sub.id}
                    data-testid={`assign-sub-${sub.id}`}
                    className={`border cursor-pointer transition-all ${selectedSub?.id === sub.id ? "border-primary bg-primary/5 shadow-sm" : "border-border hover:border-primary/30"}`}
                    onClick={() => setSelectedSub(sub)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-9 h-9">
                          <AvatarImage src={sub.imageUrl ?? undefined} />
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">{sub.firstName[0]}{sub.lastName[0]}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground text-sm">{sub.firstName} {sub.lastName}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <StarDisplay rating={sub.averageRating} />
                            <span className="text-xs text-muted-foreground">({sub.totalRatings})</span>
                            <SubAvailabilityBadge subId={sub.id} date={selectedPosition?.date} />
                          </div>
                        </div>
                        {selectedSub?.id === sub.id && <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Confirm panel */}
        {selectedPosition && selectedSub && (
          <Card className="mt-6 border-primary/30 bg-primary/5">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground mb-2">Assignment Summary</h3>
                  <p className="text-sm text-muted-foreground mb-1">
                    <strong className="text-foreground">{selectedSub.firstName} {selectedSub.lastName}</strong> → <strong className="text-foreground">{selectedPosition.title}</strong>
                  </p>
                  <p className="text-sm text-muted-foreground">{selectedPosition.school} · {selectedPosition.date}</p>
                  <div className="mt-3">
                    <Label className="text-sm">Notes (optional)</Label>
                    <Textarea
                      data-testid="input-assignment-notes"
                      className="mt-1 resize-none bg-white"
                      rows={2}
                      placeholder="Any special instructions for the sub..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>
                <Button
                  data-testid="button-confirm-assignment"
                  onClick={handleAssign}
                  disabled={createAssignment.isPending}
                  className="flex-shrink-0 gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  {createAssignment.isPending ? "Assigning..." : "Confirm Assignment"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
