import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useGetMyProfile, useUpsertMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, X, Plus, BadgeCheck } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

const SUBJECTS = [
  "Math", "English", "Science", "History", "Art", "Music", "PE",
  "Biology", "Chemistry", "Physics", "Spanish", "French", "Computer Science",
  "Economics", "Psychology", "Sociology", "Geography", "Special Education",
];

const CARRIERS = [
  { value: "att", label: "AT&T" },
  { value: "verizon", label: "Verizon" },
  { value: "tmobile", label: "T-Mobile" },
  { value: "cricket", label: "Cricket" },
  { value: "sprint", label: "Sprint" },
  { value: "boost", label: "Boost Mobile" },
  { value: "metro", label: "Metro by T-Mobile" },
  { value: "uscellular", label: "US Cellular" },
];

const profileSchema = z.object({
  firstName: z.string().min(1, "First name required"),
  lastName: z.string().min(1, "Last name required"),
  email: z.string().email("Valid email required"),
  phone: z.string().optional(),
  carrier: z.string().optional(),
  bio: z.string().optional(),
  imageUrl: z.string().url("Enter a valid URL").optional().or(z.literal("")),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function SubProfile() {
  const { data: profile, isLoading } = useGetMyProfile();
  const upsert = useUpsertMyProfile();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [subjects, setSubjects] = useState<string[]>([]);
  const [customSubject, setCustomSubject] = useState("");
  const [hasSubCredential, setHasSubCredential] = useState(false);

  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: "", lastName: "", email: "", phone: "", carrier: "", bio: "", imageUrl: "" },
  });

  useEffect(() => {
    if (profile) {
      form.reset({
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        phone: profile.phone ?? "",
        carrier: profile.carrier ?? "",
        bio: profile.bio ?? "",
        imageUrl: profile.imageUrl ?? "",
      });
      setSubjects(profile.subjects ?? []);
      setHasSubCredential(profile.hasSubCredential ?? false);
    }
  }, [profile]);

  const onSubmit = (data: ProfileForm) => {
    upsert.mutate(
      {
        data: {
          ...data,
          subjects,
          hasSubCredential,
          phone: data.phone || undefined,
          carrier: data.carrier || undefined,
          bio: data.bio || undefined,
          imageUrl: data.imageUrl || undefined,
        },
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
          toast({ title: "Profile saved", description: "Your profile has been updated." });
        },
        onError: () => toast({ title: "Error", description: "Failed to save profile.", variant: "destructive" }),
      },
    );
  };

  const toggleSubject = (s: string) => {
    setSubjects((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]);
  };

  const addCustom = () => {
    const t = customSubject.trim();
    if (t && !subjects.includes(t)) {
      setSubjects((prev) => [...prev, t]);
      setCustomSubject("");
    }
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground mt-1">Update your profile information visible to schools.</p>
        </div>

        {/* Rating summary */}
        {profile && profile.totalRatings > 0 && (
          <Card className="border-border mb-6">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                {[1,2,3,4,5].map((s) => (
                  <Star key={s} className={`w-5 h-5 ${s <= Math.round(profile.averageRating ?? 0) ? "text-amber-400 fill-amber-400" : "text-gray-200"}`} />
                ))}
              </div>
              <div>
                <span className="font-semibold text-foreground">{profile.averageRating?.toFixed(1)}</span>
                <span className="text-muted-foreground text-sm ml-1">from {profile.totalRatings} rating{profile.totalRatings !== 1 ? "s" : ""}</span>
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Photo preview */}
          <Card className="border-border">
            <CardContent className="p-5 flex items-center gap-4">
              <Avatar className="w-16 h-16">
                <AvatarImage src={form.watch("imageUrl") || undefined} />
                <AvatarFallback className="text-lg bg-primary/10 text-primary">
                  {form.watch("firstName")?.[0]}{form.watch("lastName")?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <Label htmlFor="imageUrl" className="text-sm font-medium">Profile photo URL</Label>
                <Input
                  id="imageUrl"
                  data-testid="input-image-url"
                  className="mt-1.5"
                  placeholder="https://example.com/photo.jpg"
                  {...form.register("imageUrl")}
                />
                {form.formState.errors.imageUrl && (
                  <p className="text-destructive text-xs mt-1">{form.formState.errors.imageUrl.message}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Basic info */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName" className="text-sm font-medium">First name</Label>
                  <Input id="firstName" data-testid="input-first-name" className="mt-1.5" {...form.register("firstName")} />
                  {form.formState.errors.firstName && <p className="text-destructive text-xs mt-1">{form.formState.errors.firstName.message}</p>}
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-sm font-medium">Last name</Label>
                  <Input id="lastName" data-testid="input-last-name" className="mt-1.5" {...form.register("lastName")} />
                  {form.formState.errors.lastName && <p className="text-destructive text-xs mt-1">{form.formState.errors.lastName.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email" className="text-sm font-medium">Email</Label>
                  <Input id="email" data-testid="input-email" type="email" className="mt-1.5" {...form.register("email")} />
                  {form.formState.errors.email && <p className="text-destructive text-xs mt-1">{form.formState.errors.email.message}</p>}
                </div>
                <div>
                  <Label htmlFor="phone" className="text-sm font-medium">Phone (for SMS)</Label>
                  <Input id="phone" data-testid="input-phone" type="tel" className="mt-1.5" placeholder="+1 (555) 000-0000" {...form.register("phone")} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Mobile carrier</Label>
                  <Select
                    value={form.watch("carrier") ?? ""}
                    onValueChange={(v) => form.setValue("carrier", v)}
                  >
                    <SelectTrigger data-testid="select-carrier" className="mt-1.5">
                      <SelectValue placeholder="Select carrier for SMS" />
                    </SelectTrigger>
                    <SelectContent>
                      {CARRIERS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">Required to receive text notifications</p>
                </div>
              </div>
              <div>
                <Label htmlFor="bio" className="text-sm font-medium">Bio</Label>
                <Textarea id="bio" data-testid="input-bio" className="mt-1.5 resize-none" rows={3} placeholder="Tell schools about your experience and teaching style..." {...form.register("bio")} />
              </div>
            </CardContent>
          </Card>

          {/* Substitute Credential */}
          <Card className="border-border">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <BadgeCheck className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Substitute Credential</p>
                    <p className="text-xs text-muted-foreground">I hold a valid substitute teaching credential</p>
                  </div>
                </div>
                <Switch
                  data-testid="switch-has-sub-credential"
                  checked={hasSubCredential}
                  onCheckedChange={setHasSubCredential}
                />
              </div>
            </CardContent>
          </Card>

          {/* Subjects */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Subjects</CardTitle>
              <CardDescription>Select subjects you're qualified to teach.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2 mb-4">
                {SUBJECTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    data-testid={`subject-${s.toLowerCase()}`}
                    onClick={() => toggleSubject(s)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                      subjects.includes(s)
                        ? "bg-primary text-white border-primary"
                        : "bg-white text-foreground border-border hover:border-primary/50"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {subjects.filter((s) => !SUBJECTS.includes(s)).map((s) => (
                <Badge key={s} className="mr-2 mb-2 gap-1 pr-1">
                  {s}
                  <button type="button" onClick={() => setSubjects((prev) => prev.filter((x) => x !== s))}>
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
              <div className="flex gap-2 mt-3">
                <Input
                  data-testid="input-custom-subject"
                  placeholder="Add custom subject..."
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustom())}
                  className="text-sm"
                />
                <Button type="button" variant="outline" size="sm" onClick={addCustom} className="gap-1">
                  <Plus className="w-3 h-3" /> Add
                </Button>
              </div>
            </CardContent>
          </Card>

          <Button type="submit" data-testid="button-save-profile" disabled={upsert.isPending} className="w-full">
            {upsert.isPending ? "Saving..." : "Save profile"}
          </Button>
        </form>
      </div>
    </AppLayout>
  );
}
