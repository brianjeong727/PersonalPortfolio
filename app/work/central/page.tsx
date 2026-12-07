import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import Screen from "@/components/Screen";
import Scrolly, { type Panel, type Step } from "@/components/Scrolly";
import Tint from "@/components/Tint";
import {
  CentralArchitecture,
  CentralCode,
  CentralPipeline,
  CentralPolicyCode,
} from "@/components/figures";
import { RECORDINGS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Central",
  description: "Case study: a multi-tenant church operating system used weekly at Pitt and CMU.",
};

/** Real screens from the live demo ministry (fake members), captured from joincentral.app. */
const SHOT_ROWS = [
  [
    { src: "/central/home.webp", w: 1600, h: 1000, caption: "Home · what's next, and the chats waiting on you", alt: "Central home screen: a featured Winter Retreat announcement above the user's unread chats." },
    { src: "/central/phone-chat.webp", w: 780, h: 1688, caption: "The same app on iOS", alt: "Central on a phone: a team chat where members coordinate retreat carpools." },
  ],
  [
    { src: "/central/roles.webp", w: 1600, h: 1000, caption: "Event workspace · who owns each part", alt: "Winter Retreat event workspace, Roles tab: roles still needing someone and roles already covered." },
    { src: "/central/announcements.webp", w: 1600, h: 1000, caption: "Announcements · pinned, then newest", alt: "Central announcements page with a pinned welcome post and event cards members can RSVP to." },
  ],
];

const PANELS: Panel[] = [
  { node: <CentralArchitecture />, caption: "fig. architecture" },
  { node: <CentralPolicyCode />, caption: "real code · row-level security policy" },
  { node: <CentralCode />, caption: "real code · group balancing" },
  { node: <CentralPipeline />, caption: "fig. worship-prep pipeline" },
];

const STEPS: Step[] = [
  {
    kicker: "How it works",
    title: "One Next.js app, one Postgres database",
    body: "The same codebase ships to the web and, through Capacitor, to iOS and Android. Supabase provides auth and Postgres. Each ministry is a tenant, and each tenant's teams carry their own roles and permissions.",
    panel: 0,
  },
  {
    kicker: "Decision 01",
    title: "Tenant boundaries live in the database",
    body: "Every table is guarded by Postgres row-level security, so a query can only ever see its own ministry's rows. Team permissions are JSONB arrays that policies check directly, so adding a permission doesn't need a migration.",
    tradeoff: "the rules live in SQL instead of TypeScript, so they're harder to test. That's exactly where the bug below came from.",
    panel: 1,
  },
  {
    kicker: "Decision 02",
    title: "Fair small groups you can explain in one sentence",
    body: "Members are dealt round-robin by graduation year, visitors fill the smallest groups, then the algorithm swaps pairs of people until nobody is stuck with last season's group.",
    tradeoff: "local search won't find the perfect grouping, but it runs instantly in the browser and leaders can see why someone landed where they did.",
    panel: 2,
  },
  {
    kicker: "Decision 03",
    title: "AI only where it gives hours back",
    body: "Worship prep meant retyping lyrics from chord charts into slides every week. Now the leader uploads the chart PDF, Tesseract.js reads it in the browser, and the Anthropic API strips out chords and metadata and returns the lyrics by section, one slide each.",
    tradeoff: "OCR runs on the leader's own device, so it costs nothing per run but is slow on an old phone. If OCR or the API call fails, that song falls back to a title slide instead of blocking the whole deck.",
    panel: 3,
  },
];

export default function CentralPage() {
  return (
    <div className="cs">
      <Tint value="central" />
      <Link className="back" href="/#central">← All work</Link>

      <header className="cs-hero">
        <h1>Central</h1>
        <p className="line">A church operating system I designed, built, and still run for my own ministry.</p>
        <dl className="facts">
          <div><dt>Role</dt><dd>Solo designer and engineer</dd></div>
          <div><dt>Timeline</dt><dd>Aug 2025 – now</dd></div>
          <div><dt>Users</dt><dd>Weekly, Pitt and CMU</dd></div>
          <div><dt>Live</dt><dd><a href="https://joincentral.app" target="_blank" rel="noopener noreferrer">joincentral.app ↗</a></dd></div>
        </dl>
        <div className="shots">
          {SHOT_ROWS.map((row, i) => (
            <div key={i} className={`row ${i === 0 ? "with-phone" : "pair"}`}>
              {row.map((s) => (
                <figure key={s.src}>
                  <a href={s.src} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized webp, no optimizer needed */}
                    <img src={s.src} alt={s.alt} width={s.w} height={s.h} />
                  </a>
                  <figcaption>{s.caption}</figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
        <p className="reel-label">Or watch the full demo reel</p>
        <ViewTransition name="shot-central" share="morph">
          <Screen src={RECORDINGS.central?.full} poster={RECORDINGS.central?.poster} label="Central demo reel" wide still controls />
        </ViewTransition>
      </header>

      <section className="section">
        <h2>The problem</h2>
        <div className="body">
          <p>
            My own campus ministry, 197 members at the time, ran on four disconnected tools. Announcements lived in Messenger, files in
            Drive, sign-ups in forms, and worship sets in WorshipTools. As finance and operations director I was the
            one stitching them together every week, so I knew exactly where it broke.
          </p>
        </div>
      </section>

      <Scrolly steps={STEPS} panels={PANELS} />

      <section className="section">
        <h2>What broke</h2>
        <div className="body">
          <p>
            <b>A write policy that forgot which ministry it was in.</b>{" "}While building event budgets, I found that
            the write policies on event plans checked for a planning permission but never checked the ministry. A
            planner in one ministry could run an unfiltered update or delete and reach every ministry&apos;s plans.
          </p>
          <p>
            I proved it before fixing it: inside a transaction that rolled back, an unfiltered delete from a
            member-tier account matched 80 rows across all 4 ministries. The fix scoped both the row and the
            permission lookup to the caller&apos;s ministry. The same probes then touched only that ministry&apos;s
            35 rows, cross-ministry inserts were denied, and no real planner lost access.
          </p>
          <p>
            I shipped the policy fix on its own, separate from the feature that surfaced it, so it could go out
            immediately.
          </p>
        </div>
      </section>

      <section className="section">
        <h2>Under load</h2>
        <div className="body">
          <p>
            Before launch, the app froze during a test meeting with only a few leaders logged in. Before a whole ministry
            opened it at once, I wanted proof that chat would hold.
          </p>
          <p>
            I wrote a load-test harness that signs in a fleet of test accounts, holds their realtime connections
            open, and sends numbered messages into one large group chat so every gap shows up. Against production,
            with <b>160 concurrent clients</b>: <b>3,680 of 3,680 messages delivered, none lost</b>, 320 channel
            joins with no failures, and the database peaked at 23 of its 60 connections.
          </p>
          <p>
            The first runs looked like failures: requests stalled for 90 seconds while the database sat idle.
            The bottleneck was my home router carrying 160 connections from one IP, plus Node&apos;s 4-thread DNS
            pool. Real users arrive from different networks, so the fix belonged in the test rig, not the app.
          </p>
        </div>
      </section>

      <section className="section">
        <h2>How I build it</h2>
        <div className="body wide">
          <p>
            I build Central with Claude Code, set up so my time goes to decisions and review instead of typing.
            The setup lives in the repo, so every session starts with the same rules.
          </p>
          <div className="cards">
            <div className="card">
              <span className="label">Parallel sessions</span>
              <p>Three fixed worktree slots, each with its own branch and dev server port, so up to three features move at once without stepping on each other.</p>
            </div>
            <div className="card">
              <span className="label">Specialist agents</span>
              <p>A read-only explorer scouts unfamiliar code, an engineer is the only agent allowed to write, a tester clicks through the changed flow in Playwright, and a security reviewer must sign off on anything that touches tables, policies, or auth.</p>
            </div>
            <div className="card">
              <span className="label">Hooks</span>
              <p>Guardrails the agent can&apos;t talk its way past: lint on every file write, no commits or pushes to main, and no destructive git commands, added after one once wiped uncommitted work.</p>
            </div>
            <div className="card">
              <span className="label">Review before merge</span>
              <p>Nothing reaches main until I&apos;ve reviewed it and typed the ship command myself, which merges through a pull request only after a clean build. Repeat mistakes become lint rules and CI checks.</p>
            </div>
          </div>
          <p>
            So far that&apos;s <b>471 merged pull requests</b>, with <b>127 Playwright end-to-end specs</b> guarding the
            flows people use every week.
          </p>
        </div>
      </section>

      <section className="section">
        <h2>Results</h2>
        <div className="body">
          <p>People use Central every week across Pitt and CMU, and <b>4 ministries</b> run on it as separate tenants.</p>
          <p>One codebase ships to the web, iOS, and Android.</p>
        </div>
      </section>

      <nav className="next" aria-label="More work">
        <Link href="/"><span>All work</span><b>← Home</b></Link>
        <Link href="/work/chaeum"><span>Next</span><b>Chaeum →</b></Link>
      </nav>
    </div>
  );
}
