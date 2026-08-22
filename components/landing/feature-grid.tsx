import { Users, RadioTower, ScrollText, ShieldCheck, MousePointerClick, EyeOff } from "lucide-react";

const FEATURES = [
  {
    icon: RadioTower,
    title: "Real-time by default",
    body: "Messages arrive over a live WebSocket connection the moment they're sent — no polling, no refresh.",
  },
  {
    icon: Users,
    title: "Direct & group, same flow",
    body: "Start a 1:1 thread or spin up a group with admins and members using one consistent send path.",
  },
  {
    icon: ScrollText,
    title: "History that just loads",
    body: "Full conversation history streams in with clear loading, empty, and error states — never a blank panel.",
  },
  {
    icon: MousePointerClick,
    title: "Scroll behavior that respects you",
    body: "Stays pinned to the latest message while you're caught up, and never yanks you down mid-read.",
  },
  {
    icon: ShieldCheck,
    title: "Admin controls that make sense",
    body: "Group admins rename, add, and remove members without hunting through nested menus.",
  },
  {
    icon: EyeOff,
    title: "Nothing sent by accident",
    body: "Empty messages can't be sent, and failed sends are flagged inline so nothing silently disappears.",
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="global-container py-20 md:py-28">
      <div className="mx-auto max-w-xl text-center">
        <h2 className="text-balance font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Built for the conversation, not around it
        </h2>
        <p className="mt-3 text-muted-foreground">
          Every screen in PulseChat exists to get out of the way of talking to people.
        </p>
      </div>

      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, body }) => (
          <div
            key={title}
            className="group rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-primary/40"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
