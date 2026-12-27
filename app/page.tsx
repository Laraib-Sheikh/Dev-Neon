// PORTFOLIO HIDDEN: the games section is the landing page for now.
// To bring the portfolio back, search the project for "PORTFOLIO HIDDEN" and
// follow the note at each place. Here: delete the block below and uncomment the rest.
import GamesLayout from "@/app/devsneongames/layout";
import GamesPage, { generateMetadata as gamesMetadata } from "@/app/devsneongames/page";

export const revalidate = 300;
export const generateMetadata = gamesMetadata;

export default function Home() {
  return (
    <GamesLayout>
      <GamesPage />
    </GamesLayout>
  );
}

/* ---------- Original portfolio home page ---------- */

// import Link from "next/link";
// import TagLabel from "@/components/TagLabel";
// import CaseStudyCard from "@/components/CaseStudyCard";
// import Reveal from "@/components/Reveal";
// import HeroVisual from "@/components/three/HeroVisual";
// import WorkReel from "@/components/WorkReel";
// import LogoEmblemVisual from "@/components/three/LogoEmblemVisual";
// import ServiceGrid from "@/components/ServiceGrid";
// import ProcessTimeline from "@/components/ProcessTimeline";
// import Marquee from "@/components/Marquee";
// import PostCard from "@/components/PostCard";
// import { getAllPosts } from "@/lib/blog";
// import {
//   caseStudies,
//   whyUs,
//   audiences,
//   techStack,
// } from "@/lib/data";
//
// const stages = [
//   { label: "Just an idea", hint: "Concept → MVP" },
//   { label: "A prototype", hint: "Validate → Build" },
//   { label: "An existing app", hint: "Modernize → Scale" },
//   { label: "Needs improvement", hint: "Audit → Evolve" },
// ];
//
// export default function Home() {
//   const latestPosts = getAllPosts()
//     .slice(0, 3)
//     .map(({ html: _html, ...meta }) => meta);
//
//   return (
//     <>
//       {/* Hero */}
//       <section className="relative -mt-16 min-h-[100svh] flex items-center bg-night text-paper overflow-hidden">
//         <HeroVisual />
//         {/* Legibility + depth overlays */}
//         <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-night via-night/80 md:via-night/55 to-night/10" />
//         <div className="pointer-events-none absolute inset-0 bg-night/45 md:hidden" />
//         <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-night to-transparent" />
//         <div
//           className="pointer-events-none absolute inset-0"
//           style={{
//             background:
//               "radial-gradient(ellipse 50% 60% at 15% 50%, rgba(59,227,180,0.10), transparent 70%)",
//           }}
//         />
//
//         <div className="relative w-full max-w-wrap mx-auto px-6 pt-36 pb-28">
//           <div className="max-w-[640px]">
//             <p className="font-mono text-neon text-sm mb-5 animate-fade-up inline-flex items-center gap-2">
//               <span className="w-1.5 h-1.5 rounded-full bg-neon shadow-[0_0_12px_#3BE3B4]" />
//               Dev Neon · software studio
//             </p>
//             <h1
//               className="font-display text-[2.8rem] sm:text-[4rem] font-semibold leading-[1.02] tracking-tight max-w-[15ch] animate-fade-up"
//               style={{ animationDelay: "80ms" }}
//             >
//               Digital products that{" "}
//               <span className="bg-gradient-to-r from-neon via-[#9BF0D6] to-rust bg-clip-text text-transparent">
//                 move businesses forward.
//               </span>
//             </h1>
//             <p
//               className="mt-6 text-lg text-paper/70 max-w-[46ch] leading-relaxed animate-fade-up"
//               style={{ animationDelay: "160ms" }}
//             >
//               We design, develop, and launch SaaS platforms, web apps, mobile
//               experiences, and AI-powered solutions — built for real users and
//               long-term growth.
//             </p>
//             <div
//               className="mt-9 flex flex-wrap gap-4 animate-fade-up"
//               style={{ animationDelay: "240ms" }}
//             >
//               <Link
//                 href="/contact"
//                 className="bg-neon text-night px-6 py-3 rounded-md text-sm font-semibold hover:bg-paper transition-all hover:-translate-y-0.5 shadow-[0_0_32px_rgba(59,227,180,0.35)]"
//               >
//                 Start a project
//               </Link>
//               <Link
//                 href="/work"
//                 className="border border-paper/20 px-6 py-3 rounded-md text-sm font-medium hover:border-neon hover:text-neon transition-all hover:-translate-y-0.5 bg-white/5 backdrop-blur-sm"
//               >
//                 View our work
//               </Link>
//             </div>
//             <p
//               className="mt-10 text-sm text-paper/45 font-mono animate-fade-up"
//               style={{ animationDelay: "320ms" }}
//             >
//               Software. Designed for Growth.
//             </p>
//           </div>
//         </div>
//       </section>
//
//       <Marquee />
//
//       {/* What we build */}
//       <section className="max-w-wrap mx-auto px-6 py-24">
//         <Reveal>
//           <div className="mb-12">
//             <TagLabel>what we build</TagLabel>
//             <h2 className="font-display text-3xl sm:text-4xl font-semibold max-w-[28ch]">
//               Ideas into reliable, scalable software.
//             </h2>
//             <p className="mt-4 text-soft max-w-[52ch] leading-relaxed">
//               From SaaS and dashboards to mobile apps and AI — we transform
//               business ideas into products people actually use.
//             </p>
//           </div>
//         </Reveal>
//         <Reveal delay={100}>
//           <ServiceGrid />
//         </Reveal>
//         <Reveal delay={150}>
//           <div className="mt-10">
//             <Link
//               href="/services"
//               className="text-sm text-green hover:text-green-deep font-medium inline-flex items-center gap-1 group"
//             >
//               Explore all services
//               <span className="transition-transform group-hover:translate-x-1">
//                 →
//               </span>
//             </Link>
//           </div>
//         </Reveal>
//       </section>
//
//       {/* Featured work — scroll-driven 3D reel */}
//       <WorkReel studies={caseStudies.filter((s) => s.recent)} />
//
//       <section className="bg-panel/50 border-b hairline">
//         <div className="max-w-wrap mx-auto px-6 py-24">
//           <Reveal>
//             <div className="mb-8">
//               <TagLabel>more work</TagLabel>
//               <h3 className="font-display text-2xl font-semibold">
//                 Selected concepts & platforms.
//               </h3>
//             </div>
//             <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
//               {caseStudies
//                 .filter((s) => !s.recent)
//                 .slice(0, 3)
//                 .map((s, i) => (
//                   <CaseStudyCard key={s.slug} study={s} index={i + 3} />
//                 ))}
//             </div>
//           </Reveal>
//         </div>
//       </section>
//
//       {/* Process */}
//       <section className="max-w-wrap mx-auto px-6 py-24">
//         <Reveal>
//           <div className="mb-12">
//             <TagLabel>process</TagLabel>
//             <h2 className="font-display text-3xl sm:text-4xl font-semibold max-w-[24ch]">
//               We don&apos;t just write code.
//             </h2>
//             <p className="mt-4 text-soft max-w-[52ch] leading-relaxed">
//               A structured process designed to reduce risk and deliver products
//               efficiently — from discovery to continuous improvement.
//             </p>
//           </div>
//         </Reveal>
//         <Reveal delay={100}>
//           <ProcessTimeline />
//         </Reveal>
//       </section>
//
//       {/* Technologies */}
//       <section className="border-y hairline bg-ink text-paper">
//         <div className="max-w-wrap mx-auto px-6 py-24">
//           <Reveal>
//             <TagLabel>technologies</TagLabel>
//             <h2 className="font-display text-3xl sm:text-4xl font-semibold max-w-[28ch] mb-4 !text-paper">
//               Chosen for the product — not forced into one stack.
//             </h2>
//             <p className="text-paper/65 max-w-[52ch] leading-relaxed mb-14">
//               We pick the right tools for each build so your software stays
//               maintainable and ready to grow.
//             </p>
//           </Reveal>
//           <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
//             {Object.entries(techStack).map(([group, items], i) => (
//               <Reveal key={group} delay={i * 60}>
//                 <div>
//                   <p className="font-mono text-xs text-rust mb-3">{group}</p>
//                   <div className="flex flex-wrap gap-2">
//                     {items.map((t) => (
//                       <span
//                         key={t}
//                         className="text-sm text-paper/80 border border-paper/15 px-2.5 py-1 rounded-md hover:border-green hover:text-paper transition-colors"
//                       >
//                         {t}
//                       </span>
//                     ))}
//                   </div>
//                 </div>
//               </Reveal>
//             ))}
//           </div>
//         </div>
//       </section>
//
//       {/* Why Dev Neon */}
//       <section className="max-w-wrap mx-auto px-6 py-24">
//         <Reveal>
//           <div className="mb-12">
//             <TagLabel>why dev neon</TagLabel>
//             <h2 className="font-display text-3xl sm:text-4xl font-semibold max-w-[22ch]">
//               Built around your business, not just the brief.
//             </h2>
//           </div>
//         </Reveal>
//         <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
//           {whyUs.map((item, i) => (
//             <Reveal key={item.name} delay={i * 70}>
//               <div className="border-t-2 border-green pt-5 group">
//                 <h3 className="font-display text-lg font-semibold mb-2.5 group-hover:text-green transition-colors">
//                   {item.name}
//                 </h3>
//                 <p className="text-sm text-soft leading-relaxed">{item.detail}</p>
//               </div>
//             </Reveal>
//           ))}
//         </div>
//       </section>
//
//       {/* Who we work with */}
//       <section className="bg-panel/60 border-y hairline">
//         <div className="max-w-wrap mx-auto px-6 py-24">
//           <Reveal>
//             <div className="mb-12">
//               <TagLabel>who we work with</TagLabel>
//               <h2 className="font-display text-3xl sm:text-4xl font-semibold max-w-[20ch]">
//                 Partners at every stage.
//               </h2>
//             </div>
//           </Reveal>
//           <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
//             {audiences.map((a, i) => (
//               <Reveal key={a.name} delay={i * 70}>
//                 <div className="card-interactive bg-white border hairline rounded-xl p-6 h-full hover:border-green">
//                   <h3 className="font-display font-semibold text-lg mb-2.5">
//                     {a.name}
//                   </h3>
//                   <p className="text-sm text-soft leading-relaxed">{a.detail}</p>
//                 </div>
//               </Reveal>
//             ))}
//           </div>
//         </div>
//       </section>
//
//       {/* From idea to product */}
//       <section className="max-w-wrap mx-auto px-6 py-24">
//         <Reveal>
//           <div className="text-center mb-12">
//             <TagLabel>from idea to product</TagLabel>
//             <h2 className="font-display text-3xl sm:text-4xl font-semibold max-w-[24ch] mx-auto">
//               You don&apos;t need everything figured out.
//             </h2>
//             <p className="mt-4 text-soft max-w-[44ch] mx-auto leading-relaxed">
//               Wherever you are in the journey, we help determine the next step.
//             </p>
//           </div>
//         </Reveal>
//         <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
//           {stages.map((s, i) => (
//             <Reveal key={s.label} delay={i * 60}>
//               <div className="relative text-center rounded-xl border hairline bg-white/70 p-6 hover:border-green transition-colors group">
//                 <span className="font-mono text-xs text-green mb-3 block">
//                   {String(i + 1).padStart(2, "0")}
//                 </span>
//                 <p className="font-display font-semibold mb-1.5">{s.label}</p>
//                 <p className="text-xs text-soft font-mono opacity-70 group-hover:opacity-100 transition-opacity">
//                   {s.hint}
//                 </p>
//               </div>
//             </Reveal>
//           ))}
//         </div>
//       </section>
//
//       {/* Latest from the blog */}
//       {latestPosts.length > 0 && (
//         <section className="max-w-wrap mx-auto px-6 pb-24">
//           <Reveal>
//             <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
//               <div>
//                 <TagLabel>blog</TagLabel>
//                 <h2 className="font-display text-3xl sm:text-4xl font-semibold max-w-[22ch]">
//                   Latest insights & tech updates.
//                 </h2>
//               </div>
//               <Link href="/blog" className="text-sm font-medium text-green hover:text-green-deep">
//                 View all posts →
//               </Link>
//             </div>
//           </Reveal>
//           <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
//             {latestPosts.map((p, i) => (
//               <Reveal key={p.slug} delay={i * 60}>
//                 <PostCard post={p} />
//               </Reveal>
//             ))}
//           </div>
//         </section>
//       )}
//
//       {/* CTA — dark neon panel with the 3D logo */}
//       <section className="max-w-wrap mx-auto px-6 pt-8">
//         <Reveal>
//           <div className="relative overflow-hidden rounded-3xl bg-night text-paper border border-neon/15">
//             <div
//               className="pointer-events-none absolute inset-0"
//               style={{
//                 background:
//                   "radial-gradient(ellipse 45% 70% at 78% 50%, rgba(59,227,180,0.16), transparent 70%), radial-gradient(ellipse 40% 50% at 10% 100%, rgba(217,98,43,0.10), transparent 70%)",
//               }}
//             />
//             <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon/60 to-transparent" />
//
//             <div className="relative grid md:grid-cols-[1.1fr_1fr] items-center gap-6 px-8 sm:px-12 py-14 md:py-10">
//               <div>
//                 <p className="font-mono text-sm text-neon mb-4">&lt;let&apos;s build&gt;</p>
//                 <h2 className="font-display text-3xl sm:text-[2.6rem] leading-[1.08] font-semibold max-w-[18ch] mb-6">
//                   Let&apos;s build something{" "}
//                   <span className="bg-gradient-to-r from-neon via-[#9BF0D6] to-rust bg-clip-text text-transparent">
//                     great.
//                   </span>
//                 </h2>
//                 <p className="text-paper/70 max-w-[44ch] mb-10 leading-relaxed">
//                   Tell us what you&apos;re building, what problem you&apos;re
//                   solving, and where you want to go. We&apos;ll help you find
//                   the best path forward.
//                 </p>
//                 <div className="flex flex-wrap items-center gap-4">
//                   <Link
//                     href="/contact"
//                     className="inline-block bg-neon text-night px-7 py-3.5 rounded-md text-sm font-semibold hover:bg-paper transition-all hover:-translate-y-0.5 shadow-[0_0_32px_rgba(59,227,180,0.35)]"
//                   >
//                     Start your project
//                   </Link>
//                   <a
//                     href="mailto:hello@devneon.com"
//                     className="inline-block border border-paper/20 px-7 py-3.5 rounded-md text-sm font-medium hover:border-neon hover:text-neon transition-all bg-white/5"
//                   >
//                     hello@devneon.com
//                   </a>
//                 </div>
//               </div>
//
//               <LogoEmblemVisual className="h-[260px] md:h-[420px] -mx-6 md:mx-0" />
//             </div>
//           </div>
//         </Reveal>
//       </section>
//     </>
//   );
// }
