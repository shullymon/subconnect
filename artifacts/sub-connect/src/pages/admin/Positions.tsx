import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import AppLayout from "@/components/AppLayout";
import {
  useListPositions,
  useCreatePosition,
  useUpdatePosition,
  useDeletePosition,
  getListPositionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, MapPin, Calendar, Clock, Trash2, Edit, Briefcase } from "lucide-react";

const positionSchema = z.object({
  title: z.string().min(1),
  school: z.string().min(1),
  subject: z.string().min(1),
  gradeLevel: z.string().optional(),
  date: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  description: z.string().optional(),
});

type PositionForm = z.infer<typeof positionSchema>;

const statusColors: Record<string, string> = {
  open: "bg-green-100 text-green-700",
  filled: "bg-blue-100 text-blue-700",
  cancelled: "bg-gray-100 text-gray-500",
};

export default function AdminPositions() {
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [showForm, setShowForm] = useState(false);
  const [editingPos, setEditingPos] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const params = filterStatus !== "all" ? { status: filterStatus } : {};
  const { data: positions, isLoading } = useListPositions(params as any);

  const createPos = useCreatePosition();
  const updatePos = useUpdatePosition();
  const deletePos = useDeletePosition();

  const form = useForm<PositionForm>({
    resolver: zodResolver(positionSchema),
    defaultValues: { title: "", school: "", subject: "", gradeLevel: "", date: "", startTime: "08:00", endTime: "15:00", description: "" },
  });

  const openNew = () => {
    form.reset({ title: "", school: "", subject: "", gradeLevel: "", date: "", startTime: "08:00", endTime: "15:00", description: "" });
    setEditingPos(null);
    setShowForm(true);
  };

  const openEdit = (pos: any) => {
    form.reset({
      title: pos.title,
      school: pos.school,
      subject: pos.subject,
      gradeLevel: pos.gradeLevel ?? "",
      date: pos.date,
      startTime: pos.startTime,
      endTime: pos.endTime,
      description: pos.description ?? "",
    });
    setEditingPos(pos);
    setShowForm(true);
  };

  const onSubmit = (data: PositionForm) => {
    const payload = { ...data, gradeLevel: data.gradeLevel || undefined, description: data.description || undefined };
    if (editingPos) {
      updatePos.mutate(
        { id: editingPos.id, data: payload },
        {
          onSuccess: () => { qc.invalidateQueries({ queryKey: getListPositionsQueryKey() }); setShowForm(false); toast({ title: "Position updated" }); },
          onError: () => toast({ title: "Error", variant: "destructive" }),
        },
      );
    } else {
      createPos.mutate(
        { data: payload },
        {
          onSuccess: () => { qc.invalidateQueries({ queryKey: getListPositionsQueryKey() }); setShowForm(false); toast({ title: "Position created" }); },
          onError: () => toast({ title: "Error", variant: "destructive" }),
        },
      );
    }
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deletePos.mutate(
      { id: deleteId },
      {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListPositionsQueryKey() }); setDeleteId(null); toast({ title: "Position deleted" }); },
        onError: () => toast({ title: "Error deleting", variant: "destructive" }),
      },
    );
  };

  return (
    <AppLayout isAdmin>
      <div className="p-8 max-w-5xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Positions</h1>
            <p className="text-muted-foreground mt-1">Manage open substitute teaching positions.</p>
          </div>
          <Button data-testid="button-new-position" onClick={openNew} className="gap-2">
            <Plus className="w-4 h-4" /> Post Position
          </Button>
        </div>

        <div className="flex gap-2 mb-6">
          {["all", "open", "filled", "cancelled"].map((s) => (
            <Button
              key={s}
              data-testid={`filter-${s}`}
              variant={filterStatus === s ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus(s)}
              className="capitalize"
            >
              {s === "all" ? "All" : s}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        ) : positions?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No positions found</p>
            <Button variant="link" onClick={openNew}>Post your first position</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {positions?.map((pos) => (
              <Card key={pos.id} data-testid={`position-row-${pos.id}`} className="border-border">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground">{pos.title}</h3>
                        <Badge className={`text-xs ${statusColors[pos.status]}`}>{pos.status}</Badge>
                        <Badge variant="outline" className="text-xs">{pos.subject}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{pos.school}</span>
                        <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{pos.date}</span>
                        <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{pos.startTime} – {pos.endTime}</span>
                      </div>
                      {pos.assignedSubName && (
                        <p className="text-xs text-blue-600 mt-1.5">Assigned to: {pos.assignedSubName}</p>
                      )}
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button variant="outline" size="sm" onClick={() => openEdit(pos)} data-testid={`button-edit-${pos.id}`}>
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setDeleteId(pos.id)} data-testid={`button-delete-${pos.id}`} className="text-destructive hover:text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit dialog */}
      <Dialog open={showForm} onOpenChange={(o) => !o && setShowForm(false)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingPos ? "Edit Position" : "Post New Position"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input data-testid="input-position-title" className="mt-1" {...form.register("title")} placeholder="e.g., 7th Grade Math Teacher" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>School</Label>
                <Input data-testid="input-position-school" className="mt-1" {...form.register("school")} placeholder="School name" />
              </div>
              <div>
                <Label>Subject</Label>
                <Input data-testid="input-position-subject" className="mt-1" {...form.register("subject")} placeholder="e.g., Math" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Grade Level</Label>
                <Input data-testid="input-position-grade" className="mt-1" {...form.register("gradeLevel")} placeholder="e.g., 7th Grade" />
              </div>
              <div>
                <Label>Date</Label>
                <Input data-testid="input-position-date" type="date" className="mt-1" {...form.register("date")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start time</Label>
                <Input data-testid="input-position-start" type="time" className="mt-1" {...form.register("startTime")} />
              </div>
              <div>
                <Label>End time</Label>
                <Input data-testid="input-position-end" type="time" className="mt-1" {...form.register("endTime")} />
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea data-testid="input-position-desc" className="mt-1 resize-none" rows={3} {...form.register("description")} placeholder="Any additional details..." />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" data-testid="button-submit-position" disabled={createPos.isPending || updatePos.isPending}>
                {createPos.isPending || updatePos.isPending ? "Saving..." : editingPos ? "Update" : "Post Position"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete position?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove the position and any assignments linked to it.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
