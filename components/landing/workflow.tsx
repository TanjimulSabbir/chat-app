const STEPS = [
  {
    n: "01",
    title: "Sign in with your number",
    body: "Enter a phone number and a name. New numbers are registered on the spot — there's no separate sign-up screen.",
  },
  {
    n: "02",
    title: "Find someone, or start a group",
    body: "Search by name or number to open a direct thread, or gather three or more people into a named group.",
  },
  {
    n: "03",
    title: "Talk in real time",
    body: "Messages land instantly over WebSocket for everyone in the thread, with read state and timestamps built in.",
  },
];

export function Workflow() {
  return (
    <section id="how-it-works" className="border-y border-border bg-surface/40 py-20 md:py-28">
      <div className="global-container">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-balance font-display text-3xl font-bold tracking-tight sm:text-4xl">
            From phone number to first message, in three steps
          </h2>
        </div>

        <div className="relative mt-14 grid gap-10 md:grid-cols-3">
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-border md:block" />
          {STEPS.map((step) => (
            <div key={step.n} className="relative">
              <span className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background font-display text-sm font-semibold text-primary">
                {step.n}
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
