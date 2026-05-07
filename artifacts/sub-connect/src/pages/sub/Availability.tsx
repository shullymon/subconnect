import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useGetMyAvailability, useSetMyAvailability, getGetMyAvailabilityQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { X, Plus, Calendar } from "lucide-react";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface WeeklyAvail {
  dayOfWeek: number;
  isAvailable: boolean;
  notes: string;
}

interface SpecificDate {
  specificDate: string;
  isAvailable: boolean;
  notes: string;
}

export default function SubAvailability() {
  const { data: availability, isLoading } = useGetMyAvailability();
  const setAvail = useSetMyAvailability();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [weekly, setWeekly] = useState<WeeklyAvail[]>(
    DAYS.map((_, i) => ({ dayOfWeek: i, isAvailable: i >= 1 && i <= 5, notes: "" })),
  );
  const [specific, setSpecific] = useState<SpecificDate[]>([]);
  const [newDate, setNewDate] = useState("");

  useEffect(() => {
    if (!availability) return;
    const weeklyEntries = availability.filter((a) => a.dayOfWeek != null);
    const specificEntries = availability.filter((a) => a.specificDate != null);

    if (weeklyEntries.length > 0) {
      setWeekly(
        DAYS.map((_, i) => {
          const entry = weeklyEntries.find((e) => e.dayOfWeek === i);
          return { dayOfWeek: i, isAvailable: entry?.isAvailable ?? (i >= 1 && i <= 5), notes: entry?.notes ?? "" };
        }),
      );
    }
    setSpecific(specificEntries.map((e) => ({ specificDate: e.specificDate!, isAvailable: e.isAvailable, notes: e.notes ?? "" })));
  }, [availability]);

  const save = () => {
    const entries = [
      ...weekly.map((w) => ({ dayOfWeek: w.dayOfWeek, isAvailable: w.isAvailable, notes: w.notes || undefined })),
      ...specific.map((s) => ({ specificDate: s.specificDate, isAvailable: s.isAvailable, notes: s.notes || undefined })),
    ];
    setAvail.mutate(
      { data: { entries } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetMyAvailabilityQueryKey() });
          toast({ title: "Availability saved" });
        },
        onError: () => toast({ title: "Error saving", variant: "destructive" }),
      },
    );
  };

  const addSpecificDate = () => {
    if (!newDate) return;
    if (specific.some((s) => s.specificDate === newDate)) return;
    setSpecific((prev) => [...prev, { specificDate: newDate, isAvailable: true, notes: "" }]);
    setNewDate("");
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Availability</h1>
          <p className="text-muted-foreground mt-1">Set the days and dates you're available to substitute.</p>
        </div>

        {/* Weekly */}
        <Card className="border-border mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Weekly Availability</CardTitle>
            <CardDescription>Toggle which days you're generally available each week.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {weekly.map((w, i) => (
                <div key={i} className="flex items-center gap-4 py-2 border-b border-border last:border-0">
                  <Switch
                    data-testid={`switch-day-${i}`}
                    id={`day-${i}`}
                    checked={w.isAvailable}
                    onCheckedChange={(checked) =>
                      setWeekly((prev) => prev.map((d, di) => di === i ? { ...d, isAvailable: checked } : d))
                    }
                  />
                  <Label htmlFor={`day-${i}`} className={`w-24 font-medium text-sm ${w.isAvailable ? "text-foreground" : "text-muted-foreground"}`}>
                    {DAYS[i]}
                  </Label>
                  {w.isAvailable && (
                    <Input
                      data-testid={`input-notes-day-${i}`}
                      className="flex-1 text-sm h-8"
                      placeholder="Notes (e.g., morning only)..."
                      value={w.notes}
                      onChange={(e) =>
                        setWeekly((prev) => prev.map((d, di) => di === i ? { ...d, notes: e.target.value } : d))
                      }
                    />
                  )}
                  <Badge
                    className={`text-xs ml-auto ${w.isAvailable ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}
                  >
                    {w.isAvailable ? "Available" : "Unavailable"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Specific dates */}
        <Card className="border-border mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Specific Dates</CardTitle>
            <CardDescription>Override availability for specific dates (e.g., holidays, personal days).</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 mb-4">
              <Input
                data-testid="input-new-date"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="flex-1"
              />
              <Button type="button" variant="outline" onClick={addSpecificDate} className="gap-1">
                <Plus className="w-4 h-4" /> Add date
              </Button>
            </div>
            {specific.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No specific dates added</p>
              </div>
            ) : (
              <div className="space-y-2">
                {specific.map((s, i) => (
                  <div key={i} data-testid={`specific-date-${i}`} className="flex items-center gap-3 p-3 rounded-lg border border-border">
                    <span className="text-sm font-medium text-foreground w-32 flex-shrink-0">{s.specificDate}</span>
                    <Switch
                      data-testid={`switch-specific-${i}`}
                      checked={s.isAvailable}
                      onCheckedChange={(checked) =>
                        setSpecific((prev) => prev.map((d, di) => di === i ? { ...d, isAvailable: checked } : d))
                      }
                    />
                    <span className="text-xs text-muted-foreground">{s.isAvailable ? "Available" : "Unavailable"}</span>
                    <Input
                      className="flex-1 text-sm h-8"
                      placeholder="Notes..."
                      value={s.notes}
                      onChange={(e) =>
                        setSpecific((prev) => prev.map((d, di) => di === i ? { ...d, notes: e.target.value } : d))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setSpecific((prev) => prev.filter((_, di) => di !== i))}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Button data-testid="button-save-availability" onClick={save} disabled={setAvail.isPending} className="w-full">
          {setAvail.isPending ? "Saving..." : "Save availability"}
        </Button>
      </div>
    </AppLayout>
  );
}
