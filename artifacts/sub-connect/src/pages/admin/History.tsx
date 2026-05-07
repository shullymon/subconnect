import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import {
  useGetAssignmentHistory,
  useCreateRating,
  useCancelAssignment,
  getGetAssignmentHistoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, History, MapPin, Calendar, Filter, X } from "lucide-react";

const statusColors: Record<string, string> = {
  active: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-gray-100 text-gray-500",
};

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          onMouseEnter={() => setHovered(s)}
          onMouseLeave={() => setHovered(0)}
          data-testid={`star-${s}`}
          className="transition-transform hover:scale-110"
        >
          <Star className={`w-7 h-7 transition-colors ${s <= (hovered || value) ? "text-amber-400 fill-amber-400" : "text-gray-200"}`} />
        </button>
      ))}
    </div>
  );
}

export default function AdminHistory() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [ratingModal, setRatingModal] = useState<any>(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: history, isLoading } = useGetAssignmentHistory({ limit: 100 });
  const createRating = useCreateRating();
  const cancelAssignment = useCancelAssignment();

  const filtered = history?.filter((a) => statusFilter === "all" || a.status === statusFilter);

  const handleRate = () => {
    if (!ratingModal) return;
    createRating.mutate(
      { data: { assignmentId: ratingModal.id, stars, comment: comment || undefined } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetAssignmentHistoryQueryKey() });
          setRatingModal(null);
          setStars(5);
          setComment("");
          toast({ title: "Rating submitted" });
        },
        onError: () => toast({ title: "Error submitting rating", variant: "destructive" }),
      },
    );
  };

  const handleCancel = (id: number) => {
    cancelAssignment.mutate(
      { id },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetAssignmentHistoryQueryKey() });
          toast({ title: "Assignment cancelled" });
        },
        onError: () => toast({ title: "Error cancelling", variant: "destructive" }),
      },
    );
  };

  return (
    <AppLayout isAdmin>
      <div className="p-8 max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Assignment History</h1>
          <p className="text-muted-foreground mt-1">View and manage all assignments across the district.</p>
        </div>

        <div className="flex gap-2 mb-6">
          {["all", "active", "completed", "cancelled"].map((s) => (
            <Button
              key={s}
              data-testid={`history-filter-${s}`}
              variant={statusFilter === s ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(s)}
              className="capitalize"
            >
              {s === "all" ? "All" : s}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : filtered?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <History className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No assignments found</p>
          </div>
        ) : (
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/60 border-b border-border">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">Sub</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">School</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">Subject</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">Date</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">Rating</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered?.map((a) => (
                    <tr key={a.id} data-testid={`history-row-${a.id}`} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-medium text-foreground">{a.subName}</td>
                      <td className="py-3 px-4 text-muted-foreground">{a.school}</td>
                      <td className="py-3 px-4 text-muted-foreground">{a.subject}</td>
                      <td className="py-3 px-4 text-muted-foreground">{a.date}</td>
                      <td className="py-3 px-4">
                        <Badge className={`text-xs ${statusColors[a.status]}`}>{a.status}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        {a.rating != null ? (
                          <div className="flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            <span className="text-sm font-medium">{a.rating}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1.5">
                          {a.rating == null && (a.status === "completed" || a.status === "active") && (
                            <Button
                              size="sm"
                              variant="outline"
                              data-testid={`button-rate-${a.id}`}
                              onClick={() => { setRatingModal(a); setStars(5); setComment(""); }}
                              className="text-xs h-7 px-2"
                            >
                              Rate
                            </Button>
                          )}
                          {a.status === "active" && (
                            <Button
                              size="sm"
                              variant="outline"
                              data-testid={`button-cancel-${a.id}`}
                              onClick={() => handleCancel(a.id)}
                              className="text-xs h-7 px-2 text-destructive hover:text-destructive"
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Rating modal */}
      <Dialog open={!!ratingModal} onOpenChange={(o) => !o && setRatingModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rate Substitute</DialogTitle>
          </DialogHeader>
          {ratingModal && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-muted text-sm">
                <p className="font-medium">{ratingModal.subName}</p>
                <p className="text-muted-foreground">{ratingModal.school} · {ratingModal.subject} · {ratingModal.date}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-foreground mb-2">Rating</p>
                <StarPicker value={stars} onChange={setStars} />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground mb-1.5">Comment (optional)</p>
                <Textarea
                  data-testid="input-rating-comment"
                  rows={3}
                  placeholder="How did the substitute perform?"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="resize-none"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRatingModal(null)}>Cancel</Button>
            <Button data-testid="button-submit-rating" onClick={handleRate} disabled={createRating.isPending}>
              {createRating.isPending ? "Submitting..." : "Submit Rating"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
