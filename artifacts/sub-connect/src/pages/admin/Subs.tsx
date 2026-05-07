import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { useListSubs, useGetSubRatings, getGetSubRatingsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Star, Search, Filter, Mail, Phone, BookOpen } from "lucide-react";

const SUBJECTS = ["All", "Math", "English", "Science", "History", "Art", "Music", "PE", "Biology", "Chemistry", "Physics", "Spanish", "French", "Computer Science"];

function StarDisplay({ rating }: { rating: number | null }) {
  const stars = Math.round(rating ?? 0);
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map((s) => (
        <Star key={s} className={`w-3.5 h-3.5 ${s <= stars ? "text-amber-400 fill-amber-400" : "text-gray-200"}`} />
      ))}
    </div>
  );
}

function SubDetailModal({ sub, open, onClose }: { sub: any; open: boolean; onClose: () => void }) {
  const { data: ratings } = useGetSubRatings(sub?.id, {
    query: { enabled: !!sub?.id && open, queryKey: getGetSubRatingsQueryKey(sub?.id) },
  });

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
                <AvatarFallback className="text-lg bg-primary/10 text-primary">{sub.firstName[0]}{sub.lastName[0]}</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-foreground text-lg">{sub.firstName} {sub.lastName}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <StarDisplay rating={sub.averageRating} />
                  <span className="text-sm text-muted-foreground">({sub.totalRatings} rating{sub.totalRatings !== 1 ? "s" : ""})</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="w-4 h-4" /><span>{sub.email}</span>
              </div>
              {sub.phone && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-4 h-4" /><span>{sub.phone}</span>
                </div>
              )}
            </div>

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

  const params = {
    ...(subject !== "All" ? { subject } : {}),
  };

  const { data: subs, isLoading } = useListSubs(params);

  const filtered = subs?.filter((s) => {
    const name = `${s.firstName} ${s.lastName}`.toLowerCase();
    return name.includes(search.toLowerCase());
  });

  return (
    <AppLayout isAdmin>
      <div className="p-8 max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Substitutes</h1>
          <p className="text-muted-foreground mt-1">Browse and manage your substitute roster.</p>
        </div>

        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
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
            <SelectTrigger data-testid="select-sub-subject" className="w-44">
              <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Subject" />
            </SelectTrigger>
            <SelectContent>
              {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40" />)}
          </div>
        ) : filtered?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No substitutes found</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered?.map((sub) => (
              <Card
                key={sub.id}
                data-testid={`sub-card-${sub.id}`}
                className="border-border hover:border-primary/30 hover:shadow-md transition-all cursor-pointer"
                onClick={() => setSelectedSub(sub)}
              >
                <CardContent className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={sub.imageUrl ?? undefined} />
                      <AvatarFallback className="text-sm bg-primary/10 text-primary">{sub.firstName[0]}{sub.lastName[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{sub.firstName} {sub.lastName}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <StarDisplay rating={sub.averageRating} />
                        <span className="text-xs text-muted-foreground">({sub.totalRatings})</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {sub.subjects?.slice(0, 3).map((s: string) => (
                      <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                    ))}
                    {(sub.subjects?.length ?? 0) > 3 && (
                      <Badge variant="outline" className="text-xs">+{sub.subjects!.length - 3}</Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <SubDetailModal sub={selectedSub} open={!!selectedSub} onClose={() => setSelectedSub(null)} />
    </AppLayout>
  );
}
