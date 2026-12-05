import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "@/stores/auth";
import { TASK_TYPE_ICONS, TASK_TYPE_LABELS } from "@/lib/constants";
import type { TaskType } from "@/types";

const HOW_IT_WORKS = [
  {
    title: "Describe your errand",
    body: "Type it the way you'd tell a friend — “submit my property papers at the sub-registrar office tomorrow morning, budget ₹350”.",
  },
  {
    title: "AI drafts the details",
    body: "TaskFlex reads your request, structures it into a task and shows you exactly what it understood. You edit anything before it goes live.",
  },
  {
    title: "You confirm, we match",
    body: "Only after your confirmation do we notify verified runners near the location — ranked by distance, skills, rating and reliability.",
  },
  {
    title: "Track, pay, rate",
    body: "Follow the runner live, chat in-app, and release payment only when you confirm the errand is done. Then rate each other.",
  },
];

const TASK_TYPES: TaskType[] = [
  "appointment_assistance",
  "queue_standing",
  "government_office",
  "document_submission",
  "parcel_collection",
  "grocery_pickup",
  "bank_assistance",
];

export default function Home() {
  const user = useAuthStore((s) => s.user);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = heroRef.current;
    const panel = root?.querySelector<HTMLElement>("[data-liquid-glass]");
    if (!root || !panel || !("WebGLRenderingContext" in window)) return;

    let cancelled = false;
    let destroy: (() => void) | undefined;
    panel.dataset.config = JSON.stringify({
      blurAmount: 0.12,
      refraction: 0.34,
      chromAberration: 0.018,
      edgeHighlight: 0.2,
      specular: 0.16,
      cornerRadius: 30,
      zRadius: 26,
      opacity: 0.92,
      shadowOpacity: 0.18,
      shadowSpread: 18,
    });

    const loadLiquidGlass = new Function("url", "return import(url)") as (url: string) => Promise<{ LiquidGlass: { init: (options: { root: HTMLElement; glassElements: HTMLElement[] }) => Promise<{ destroy: () => void }> } }>;
    void loadLiquidGlass("https://cdn.jsdelivr.net/npm/@ybouane/liquidglass/dist/index.js")
      .then(async ({ LiquidGlass }: { LiquidGlass: { init: (options: { root: HTMLElement; glassElements: HTMLElement[] }) => Promise<{ destroy: () => void }> } }) => {
        const instance = await LiquidGlass.init({ root, glassElements: [panel] });
        if (cancelled) instance.destroy();
        else destroy = () => instance.destroy();
      })
      .catch(() => {
        // The layered CSS glass styles remain as a lightweight fallback if WebGL or the CDN is unavailable.
      });
    return () => { cancelled = true; destroy?.(); };
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-lg font-black text-white">T</span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Task<span className="text-primary-600">Flex</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            {user ? (
              <Link to={user.role === "ADMIN" ? "/admin" : user.role === "WORKER" ? "/worker" : "/app"} className="btn-primary">
                Open app
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost hidden sm:inline-flex">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section ref={heroRef} className="tf-hero-stage relative isolate mx-auto grid max-w-7xl gap-8 overflow-hidden px-4 py-10 sm:px-8 sm:py-16 lg:min-h-[600px] lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-12">
          <img
            className="tf-hero-photo pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover"
            src="https://images.unsplash.com/photo-1774560745853-bcd965d85d12?auto=format&fit=crop&w=2200&q=85"
            alt=""
            aria-hidden="true"
            crossOrigin="anonymous"
            fetchPriority="high"
          />
          <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-indigo-950/25" />
          <div className="tf-orbital-glow pointer-events-none absolute -right-20 -top-16 -z-10 h-96 w-96 rounded-full" />
          <div className="tf-enter relative z-10 py-4 text-white lg:py-10">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-accent-700">
              <span aria-hidden="true">✦</span> AI-understands, you confirm — errands in your city
            </p>
            <h1 className="max-w-2xl text-4xl font-black leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
              Your day, with a little more <span className="text-sky-300">space in it.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              Hospital registrations. Standing in government-office queues. Document drop-offs and parcel pickups.
              Describe it in plain words — TaskFlex parses it, confirms it with you, and sends it to verified
              runners nearby.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to={user ? (user.role === "CUSTOMER" ? "/app/new" : user.role === "WORKER" ? "/worker" : "/admin") : "/register"} className="btn-primary px-6 py-3 text-base">
                Post an errand
              </Link>
              <Link to="/register?role=WORKER" className="btn border border-white/30 bg-white/10 px-6 py-3 text-base text-white backdrop-blur-xl hover:bg-white/20">
                Become a runner
              </Link>
            </div>
            <p className="mt-5 text-xs text-white/65">
              Free to join · Runners are ID-verified · You approve every errand before it&apos;s dispatched
            </p>
          </div>

          <div data-liquid-glass className="tf-glass-surface tf-enter relative z-10 space-y-4 rounded-[1.8rem] p-5 sm:p-7" style={{ animationDelay: "120ms" }}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-500">Your next errand</p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Ready to match</span>
              </div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">You type</p>
              <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                “Need someone to submit my property tax documents at the Belagavi corporation office
                tomorrow 11am. Budget ₹300.”
              </p>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">TaskFlex understands</p>
              <div className="space-y-2 rounded-xl border border-primary-100 bg-primary-50/60 p-4 text-sm">
                <p className="font-semibold text-slate-800">Document submission · Government office</p>
                <p className="text-slate-600">📍 Belagavi corporation office · 🕐 tomorrow, 11:00</p>
                <p className="text-slate-600">💰 ₹300 · ⏱ ~60 min · documents_handling skill</p>
                <p className="flex items-center gap-1.5 text-xs font-medium text-primary-700">
                  <span className="inline-block h-2 w-2 rounded-full bg-primary-500" />
                  91% confidence — edit anything, then confirm to dispatch
                </p>
              </div>
          </div>
        </section>

        <section className="border-y border-slate-100 bg-slate-50 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Errands we handle</h2>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
              {(TASK_TYPES as TaskType[]).map((t) => (
                <div key={t} className="card flex flex-col items-center gap-2 p-4 text-center hover:-translate-y-1 hover:shadow-md">
                  <span className="text-3xl">{TASK_TYPE_ICONS[t]}</span>
                  <span className="text-xs font-semibold text-slate-700">{TASK_TYPE_LABELS[t]}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">How it works</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={step.title} className="card tf-enter p-5" style={{ animationDelay: `${i * 70}ms` }}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-3 font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <div className="rounded-3xl bg-primary-700 px-6 py-12 text-center sm:px-12">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Your time is worth more than a queue.</h2>
            <p className="mx-auto mt-3 max-w-xl text-primary-100">
              Join as a customer to delegate errands, or as a verified runner to earn on your own schedule.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn bg-white px-6 py-3 text-base text-primary-700 hover:bg-primary-50">
                Create an account
              </Link>
              <Link to="/login" className="btn border border-primary-300 px-6 py-3 text-base text-white hover:bg-primary-600">
                Sign in
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16">
          <div className="grid overflow-hidden rounded-3xl border border-white/80 bg-white/70 shadow-xl backdrop-blur-xl md:grid-cols-[1fr_1.1fr]">
            <img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=80" alt="Fresh produce ready for a grocery errand" loading="lazy" className="h-64 w-full object-cover md:h-full" />
            <div className="flex flex-col justify-center p-7 sm:p-10">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-primary-700">Time back, on your terms</p>
              <h2 className="mt-3 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">The small things, handled with care.</h2>
              <p className="mt-3 max-w-xl leading-relaxed text-slate-600">From a grocery pickup to an important document drop-off, connect with a nearby runner and follow every step in one place.</p>
              <Link to="/register?role=WORKER" className="mt-6 inline-flex w-fit items-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700">Explore runner opportunities <span className="ml-2" aria-hidden="true">→</span></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-100 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-slate-400 sm:flex-row">
          <p>© 2026 TaskFlex. All rights reserved.</p>
          <p>Real errands, handled by real people.</p>
        </div>
      </footer>
    </div>
  );
}
