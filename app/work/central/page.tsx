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

const SHOTS = [
  { src: "/screens/central-home.webp", alt: "Central home screen on a phone, featuring the Winter Retreat sign-up announcement", caption: "Home · what's next for everyone" },
  { src: "/screens/central-ack.webp", alt: "An announcement a member has acknowledged, so leaders can see who read it", caption: "Announcements · leaders see who read it" },
  { src: "/screens/central-chat.webp", alt: "The Winter Retreat planning chat, with leaders coordinating carpools and worship", caption: "Chat · real-time, per team and event" },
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
          {SHOTS.map((shot) => (
            <figure key={shot.src}>
              {/* eslint-disable-next-line @next/next/no-img-element -- static webp, already sized */}
              <img src={shot.src} alt={shot.alt} width={388} height={824} loading="eager" />
              <figcaption>{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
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
            Before opening Central to a 200-person ministry, I wanted proof the chat wouldn&apos;t freeze on a Sunday
            morning. I wrote a load-test harness that signs in a fleet of real accounts, holds their websockets open
            against production, and sends numbered messages so every lost or late one shows up.
          </p>
          <p>
            At <b>160 concurrent live clients</b>, all <b>3,680 of 3,680 messages arrived, zero lost</b>. Channel joins
            went 320 for 320 with a p95 of 523&nbsp;ms, and the database never passed 23 of its 60 connections.
          </p>
          <p>
            The run also caught a bug in the test itself: request times looked like 5 seconds until I traced it to
            Node&apos;s 4-thread DNS pool queueing lookups on the test machine. With that fixed, the same probe read
            301&nbsp;ms. The harness now sets the pool size itself, so the mistake can&apos;t come back.
          </p>
        </div>
      </section>

      <section className="section">
        <h2>How I build it</h2>
        <div className="body">
          <p>
            I build Central with Claude Code, set up like a small team rather than a chat window. Several sessions
            run in parallel, each in its own git worktree and dev server so they never collide. Inside a session,
            specialist agents split the work: one writes the code, a tester runs the build and clicks through the
            changed flow in Playwright, and a database reviewer has to sign off on any change to security policies,
            once on the SQL and again against the live database.
          </p>
          <p>
            The guardrails are code, not reminders. Hooks block commits to main and destructive git commands, and lint
            every file as it&apos;s written. One verify script gates every change on the build, lint, lockfile parity,
            and custom checks like &ldquo;no hard-coded colors.&rdquo; Every pull request is sorted into a risk lane by
            which files it touches: tests and docs merge themselves once CI is green, while anything touching data,
            permissions, or sign-in waits for my review. An agent can&apos;t loosen its own rules, because changing
            them is itself the highest-risk lane.
          </p>
          <p>
            Scheduled agents handle upkeep: a daily cleanup pass, a weekday bug fixer, a feature scout, and a weekly
            design-consistency sweep, each reporting back for a yes or no. My time goes to direction and taste. That
            is how one person merged <b>470+ pull requests</b> since March.
          </p>
        </div>
      </section>

      <section className="section">
        <h2>Results</h2>
        <div className="body">
          <p>People use Central every week across Pitt and CMU, and <b>4 ministries</b> run on it as separate tenants.</p>
          <p>
            Behind that: <b>470+ merged pull requests</b> since March 2026, <b>127 Playwright end-to-end specs</b>{" "}guarding the
            flows people use every week, and one codebase that ships to the web, iOS, and Android.
          </p>
        </div>
      </section>

      <nav className="next" aria-label="More work">
        <Link href="/"><span>All work</span><b>← Home</b></Link>
        <Link href="/work/chaeum"><span>Next</span><b>Chaeum →</b></Link>
      </nav>
    </div>
  );
}
