import { Link } from "wouter";
import { BookOpen, Calendar, Star, Bell, Users, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-foreground text-lg">SubConnect</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/sign-in">
              <Button variant="ghost" data-testid="sign-in-button">Sign in</Button>
            </Link>
            <Link href="/sign-up">
              <Button data-testid="sign-up-button">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          Substitute teacher management, simplified
        </div>
        <h1 className="text-5xl font-bold text-foreground tracking-tight mb-6 leading-tight">
          Connect schools with<br />
          <span className="text-primary">qualified substitutes</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          A streamlined platform for school districts to manage their substitute roster and for subs to find and accept teaching assignments.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/sign-up">
            <Button size="lg" data-testid="cta-sub-signup" className="gap-2">
              Join as a Substitute
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/sign-up">
            <Button size="lg" variant="outline" data-testid="cta-admin-signup">
              Admin Access
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white border-y border-border py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center text-foreground mb-4">Everything you need</h2>
          <p className="text-center text-muted-foreground mb-14 max-w-xl mx-auto">
            A complete toolkit for substitute management — from scheduling to ratings.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Calendar,
                title: "Smart Availability",
                desc: "Subs set weekly availability and specific dates. Admins see who's free instantly.",
              },
              {
                icon: Bell,
                title: "Instant Notifications",
                desc: "Subs receive email and SMS alerts the moment they're assigned to a position.",
              },
              {
                icon: Users,
                title: "Sub Management",
                desc: "Browse profiles, check subjects, review availability, and assign with one click.",
              },
              {
                icon: Star,
                title: "5-Star Ratings",
                desc: "Schools rate substitutes after each assignment to build a quality roster.",
              },
              {
                icon: BookOpen,
                title: "Position Posting",
                desc: "Post open positions and let subs self-assign when they see a good fit.",
              },
              {
                icon: CheckCircle2,
                title: "Full History",
                desc: "Complete assignment and rating history for every sub in your district.",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="p-6 rounded-xl border border-border hover:border-primary/30 hover:shadow-md transition-all">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <h2 className="text-3xl font-bold text-foreground mb-4">Ready to get started?</h2>
        <p className="text-muted-foreground mb-8">Join districts and subs already using SubConnect.</p>
        <Link href="/sign-up">
          <Button size="lg" data-testid="bottom-cta-button" className="gap-2">
            Create your account
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <p>SubConnect — Substitute teacher management platform</p>
      </footer>
    </div>
  );
}
