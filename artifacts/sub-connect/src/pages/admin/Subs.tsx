import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import {
  useListSubs,
  useGetSubRatings,
  getGetSubRatingsQueryKey,
  useGetSubAvailability,
  getGetSubAvailabilityQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Star, Search, Filter, Mail, Phone, Users, BadgeCheck } from "lucide-react";

const SUBJECTS = [
  "All", "Math", "English", "Science", "History", "Art", "Music", "PE",
  "Biology", "Chemistry", "Physics", "Spanish", "French", "Computer Science", "Special Education",
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function StarDisplay({ rating }: { rating: number | null }) {
  const stars = Math.round(rating ?? 0);
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} className={`w-3 h-3 ${s <= stars ? "text-amber-400 fill-amber-400" : "text-gray-200"}`} />
      ))}
    </div>
  );
}

function AvailabilityDots({ subId }: { subId: number }) {
  const { data: availability } = useGetSubAvailability(subId, {
    query: { queryKey: getGetSubAvailabilityQueryKey(subId) },
  });
  const weekly = availability?.filter((a) => a.dayOfWeek != null) ?? [];

  return (
    <div className="flex gap-1">
      {DAYS.map((day, i) => {
        const entry = weekly.find((a) => a.dayOfWeek === i);
        const available = entry?.isAvailable ?? false;
        return (
          <span
            key={day}
            title={`${day}: ${available ? "Available" : "Unavailable"}`}
            className={`inline-flex items-center justify-center w-7 h-6 rounded text-xs font-medium ${
              available ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
            }`}
          >
            {day.slice(0, 1)}
          </span>
        );
      })}
    </div>
  );
}

function SubDetailModal({ sub, open, onClose }: { sub: any; open: boolean; onClose: () => void }) {
  const { data: ratings } = useGetSubRatings(sub?.id, {
    query: { enabled: !!sub?.id && open, queryKey: getGetSubRatingsQueryKey(sub?.id) },
  });
  const { data: availability } = useGetSubAvailability(sub?.id, {
    query: { enabled: !!sub?.id && open, queryKey: getGetSubAvailabilityQueryKey(sub?.id) },
  });

  const weeklyAvail = availability?.filter((a) => a.dayOfWeek != null) ?? [];
  const specificAvail = availability?.filter((a) => a.specificDate != null) ?? [];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Substitute Profile</DialogTitle>
        </DialogHeader>
        {sub && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="w-16 h-16">
                <AvatarImage src={sub.imageUrl ?? undefined} />
                <AvatarFallback className="text-lg bg-primary/10 text-primary">
                  {sub.firstName[0]}{sub.lastName[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-foreground text-lg">{sub.firstName} {sub.lastName}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <StarDisplay rating={sub.averageRating} />
                  <span className="text-sm text-muted-foreground">
                    ({sub.totalRatings} rating{sub.totalRatings !== 1 ? "s" : ""})
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="w-4 h-4" /><span>{sub.email}</span>
              </div>
              {sub.phone && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-4 h-4" /><span>{sub.phone}</span>
                </div>
              )}
            </div>

            {sub.hasSubCredential && (
              <div className="flex items-center gap-2 text-sm text-primary font-medium">
                <BadgeCheck className="w-4 h-4" />
                Holds substitute teaching credential
              </div>
            )}

            {sub.bio && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Bio</p>
                <p className="text-sm text-foreground">{sub.bio}</p>
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Subjects</p>
              <div className="flex flex-wrap gap-1.5">
                {sub.subjects?.map((s: string) => (
                  <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Weekly Availability</p>
              <div className="flex gap-1.5 flex-wrap">
                {DAYS.map((day, i) => {
                  const entry = weeklyAvail.find((a) => a.dayOfWeek === i);
                  const available = entry?.isAvailable ?? false;
                  return (
                    <div
                      key={day}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                        available ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
              {specificAvail.length > 0 && (
                <div className="mt-3 space-y-1">
                  <p className="text-xs text-muted-foreground mb-1">Specific date overrides:</p>
                  {specificAvail.map((s, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-foreground">{s.specificDate}</span>
                      <Badge className={`text-xs ${s.isAvailable ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                        {s.isAvailable ? "Available" : "Unavailable"}
                      </Badge>
                      {s.notes && <span className="text-muted-foreground">{s.notes}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {ratings && ratings.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Recent Ratings</p>
                <div className="space-y-2">
                  {ratings.slice(0, 5).map((r) => (
                    <div key={r.id} className="p-3 rounded-lg bg-muted">
                      <div className="flex items-center justify-between mb-1">
                        <StarDisplay rating={r.stars} />
                        <span className="text-xs text-muted-foreground">{r.school}</span>
                      </div>
                      {r.comment && <p className="text-xs text-muted-foreground">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function AdminSubs() {
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("All");
  const [selectedSub, setSelectedSub] = useState<any>(null);

  const params = { ...(subject !== "All" ? { subject } : {}) };
  const { data: subs, isLoading } = useListSubs(params);

  const filtered = subs?.filter((s) => {
    const name = `${s.firstName} ${s.lastName}`.toLowerCase();
    return name.includes(search.toLowerCase());
  });

  return (
    <AppLayout isAdmin>
      <div className="p-8 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Substitutes</h1>
          <p className="text-muted-foreground mt-1">All registered substitutes and their weekly availability.</p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-search-subs"
              className="pl-9"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger data-testid="select-sub-subject" className="w-48">
              <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Filter by subject" />
            </SelectTrigger>
            <SelectContent>
              {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Day legend */}
        <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
          <span>Availability key:</span>
          <span className="inline-flex items-center gap-1">
            <span className="w-4 h-4 rounded bg-green-100 inline-block" /> Available
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-4 h-4 rounded bg-gray-100 inline-block" /> Unavailable
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : filtered?.length === 0 ? (
          <Card className="border-border">
            <CardContent className="py-16 text-center text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No substitutes found</p>
              <p className="text-sm mt-1">Substitutes will appear here once they register and complete their profile.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="rounded-lg border border-border overflow-hidden">
            {/* Header row */}
            <div className="grid grid-cols-[1fr_auto_auto] gap-4 px-4 py-2.5 bg-muted text-xs font-medium text-muted-foreground uppercase tracking-wide border-b border-border">
              <span>Substitute</span>
              <span className="w-56 text-center">Weekly Availability (S M T W T F S)</span>
              <span className="w-28 text-right">Subjects</span>
            </div>

            {filtered?.map((sub, idx) => (
              <div
                key={sub.id}
                data-testid={`sub-card-${sub.id}`}
                onClick={() => setSelectedSub(sub)}
                className={`grid grid-cols-[1fr_auto_auto] gap-4 px-4 py-3 items-center cursor-pointer hover:bg-muted/50 transition-colors ${
                  idx !== 0 ? "border-t border-border" : ""
                }`}
              >
                {/* Name + contact */}
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar className="w-9 h-9 flex-shrink-0">
                    <AvatarImage src={sub.imageUrl ?? undefined} />
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {sub.firstName[0]}{sub.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-medium text-foreground truncate">
                        {sub.firstName} {sub.lastName}
                      </p>
                      {sub.hasSubCredential && (
                        <BadgeCheck className="w-3.5 h-3.5 text-primary flex-shrink-0" aria-label="Has sub credential" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <StarDisplay rating={sub.averageRating} />
                      <span className="text-xs text-muted-foreground truncate">{sub.email}</span>
                    </div>
                  </div>
                </div>

                {/* Availability chips */}
                <div className="w-56">
                  <AvailabilityDots subId={sub.id} />
                </div>

                {/* Subjects */}
                <div className="w-28 flex flex-wrap justify-end gap-1">
                  {sub.subjects?.slice(0, 2).map((s: string) => (
                    <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                  ))}
                  {(sub.subjects?.length ?? 0) > 2 && (
                    <Badge variant="outline" className="text-xs">+{sub.subjects!.length - 2}</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SubDetailModal sub={selectedSub} open={!!selectedSub} onClose={() => setSelectedSub(null)} />
    </AppLayout>
  );
}
