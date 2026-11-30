// Templates sold in the Dev Neon store. Edit prices, links and copy here —
// the /templates pages read everything from this file.
//
// buyUrl:  your checkout link (Gumroad / Lemon Squeezy product page). The checkout
//          service delivers the ZIP after payment. Never put template ZIPs in /public.
// demoUrl: where the live demo is deployed (e.g. a Vercel URL). Leave empty to hide the button.

export type TemplateKind = "SaaS app" | "Landing page";

export type Template = {
  slug: string;
  name: string;
  kind: TemplateKind;
  niche: string;
  tagline: string;
  description: string;
  price: number;
  accent: string; // brand color of the template, used for small accents on the card
  pages: string[];
  highlights: string[];
  images: string[]; // first image is the cover
  buyUrl?: string;
  demoUrl?: string;
  isNew?: boolean;
};

// Until a buyUrl is set, Buy buttons open an email to this address.
export const storeEmail = "hello@devneon.com";

export const sharedStack = ["Next.js 16", "React 19", "TypeScript", "Tailwind CSS 4"];

export const included = [
  "Full source code (TypeScript)",
  "Responsive down to 375px phones",
  "Accessible markup and keyboard support",
  "One config file for all copy and pricing",
  "README with setup and customizing guide",
  "Free updates for this template",
];

const appPages = (extra: string[]) => [
  "Landing page",
  "Pricing",
  "Contact, privacy, terms",
  "Log in, sign up, reset password",
  "Dashboard overview",
  ...extra,
  "Billing",
  "Settings",
  "404 page",
];

export const templates: Template[] = [
  {
    slug: "lumora",
    name: "Lumora",
    kind: "Landing page",
    niche: "AI / developer tools",
    tagline: "A dark, neon landing page for AI and infrastructure startups.",
    description:
      "A high-impact single page with giant display type, an animated particle and neon-grid background, words that light up as you scroll, and live analytics widgets. Change one color variable to make it yours.",
    price: 39,
    accent: "#C6FF3D",
    pages: ["Hero with animated canvas", "Scroll-lit manifesto", "Products bento", "Features accordion", "Process", "Analytics bento", "Pricing with seat counter", "FAQ, CTA, footer"],
    highlights: ["Animated canvas hero (pauses off-screen)", "Count-up stats and scroll-reveal", "Seat-based pricing calculator", "Zero image files — all graphics are code"],
    images: ["/templates/lumora-1.png", "/templates/lumora-2.png", "/templates/lumora-3.png"],
    isNew: true,
  },
  {
    slug: "nimbus",
    name: "Nimbus",
    kind: "SaaS app",
    niche: "General SaaS starter",
    tagline: "A complete SaaS starter: marketing site, sign-in and dashboard.",
    description:
      "Everything a new SaaS needs on day one: a landing page, pricing with a monthly/yearly switch, sign-in screens and a full dashboard with customers, billing and settings. Light and dark mode throughout.",
    price: 49,
    accent: "#4F46E5",
    pages: appPages(["Customers table"]),
    highlights: ["Light and dark mode, no flash on load", "Interactive revenue chart", "Searchable, filterable customers table", "Rebrand by changing one color"],
    images: ["/templates/nimbus-1.png", "/templates/nimbus-2.png", "/templates/nimbus-3.png"],
  },
  {
    slug: "quill",
    name: "Quill",
    kind: "SaaS app",
    niche: "AI writing assistant",
    tagline: "An editorial-style AI writing app for marketing teams.",
    description:
      "Serif headlines, an emerald palette and a document editor with an AI suggestions panel you can accept or dismiss. Includes a document library, team page and usage-based billing.",
    price: 59,
    accent: "#10B981",
    pages: appPages(["Documents library", "Document editor with AI panel", "Team"]),
    highlights: ["Editor view with AI suggestion panel", "Voice-match and SEO score cards", "Document search and format filters", "Marked spot to plug in your AI provider"],
    images: ["/templates/quill-1.png", "/templates/quill-2.png", "/templates/quill-3.png"],
  },
  {
    slug: "pipeline",
    name: "Pipeline",
    kind: "SaaS app",
    niche: "Sales CRM",
    tagline: "A sales CRM with a drag-and-drop deals board.",
    description:
      "A confident blue CRM for small sales teams. The deals board supports drag and drop and keyboard moves, with stage totals. Includes contacts, quota tracking per rep and follow-ups.",
    price: 59,
    accent: "#2563EB",
    pages: appPages(["Deals kanban board", "Contacts"]),
    highlights: ["Drag-and-drop + keyboard kanban", "Stage counts and pipeline value", "Quota attainment per rep", "Contacts with search and filters"],
    images: ["/templates/pipeline-1.png", "/templates/pipeline-2.png", "/templates/pipeline-3.png"],
  },
  {
    slug: "taskflow",
    name: "TaskFlow",
    kind: "SaaS app",
    niche: "Project management",
    tagline: "Friendly project management for remote teams.",
    description:
      "A violet, rounded UI with project cards, an accessible kanban board and a team page with online status. The landing page tells a follow-the-sun story for distributed teams.",
    price: 59,
    accent: "#7C3AED",
    pages: appPages(["Projects", "Task board", "Team"]),
    highlights: ["Kanban with accessible move buttons", "Project progress and due dates", "Workload per person chart", "Team presence filters"],
    images: ["/templates/taskflow-1.png", "/templates/taskflow-2.png", "/templates/taskflow-3.png"],
  },
  {
    slug: "ledgerly",
    name: "Ledgerly",
    kind: "SaaS app",
    niche: "Invoicing & expenses",
    tagline: "Invoicing and expense tracking for freelancers and small businesses.",
    description:
      "A deep-teal finance UI with tabular numbers everywhere. Invoices with Paid/Pending/Overdue tabs, expense categories with budget warnings, and an income-vs-expenses chart.",
    price: 59,
    accent: "#0F766E",
    pages: appPages(["Invoices", "Expenses", "Clients"]),
    highlights: ["Invoice status tabs with totals", "Budget bars with over-budget warnings", "Keyboard-friendly income chart", "Currency guide in the README"],
    images: ["/templates/ledgerly-1.png", "/templates/ledgerly-2.png", "/templates/ledgerly-3.png"],
  },
  {
    slug: "bookly",
    name: "Bookly",
    kind: "SaaS app",
    niche: "Appointment booking",
    tagline: "Online booking for salons, coaches and clinics.",
    description:
      "A warm coral app with a public booking flow (service, date, time, confirm), a weekly calendar with staff filters, and a services catalogue with deposits.",
    price: 69,
    accent: "#F97362",
    pages: [...appPages(["Week calendar", "Services", "Clients"]), "Public booking page"],
    highlights: ["4-step public booking widget", "Week calendar with overlap handling", "Staff filter and appointment details", "Services with duration, price, deposit"],
    images: ["/templates/bookly-1.png", "/templates/bookly-2.png", "/templates/bookly-3.png"],
  },
  {
    slug: "learnhub",
    name: "LearnHub",
    kind: "SaaS app",
    niche: "Online courses",
    tagline: "A course platform for creators who sell online classes.",
    description:
      "Indigo and amber with a serif display face. A course player mock in the hero, a filterable catalogue, course management with revenue, and a students table with progress.",
    price: 59,
    accent: "#4F46E5",
    pages: appPages(["Courses", "Students"]),
    highlights: ["Filterable course catalogue", "Gradient course covers, no images needed", "Student progress tracking", "Sales channel breakdown"],
    images: ["/templates/learnhub-1.png", "/templates/learnhub-2.png", "/templates/learnhub-3.png"],
  },
  {
    slug: "mailwave",
    name: "MailWave",
    kind: "Landing page",
    niche: "Email marketing",
    tagline: "A hot-pink neon landing page for email and automation tools.",
    description:
      "Flowing animated light waves, an interactive automation-flow builder, a campaign results bento and a filterable integrations grid. Pricing scales with contact-list size.",
    price: 39,
    accent: "#FF3DF2",
    pages: ["Wave-animated hero", "Automation flow builder", "Results bento", "Integrations grid", "Toolkit accordion", "List-size pricing slider", "FAQ, CTA, footer"],
    highlights: ["Interactive automation flow diagram", "Animated sine-wave canvas", "List-size pricing slider", "Integrations with category filters"],
    images: ["/templates/mailwave-1.png", "/templates/mailwave-2.png", "/templates/mailwave-3.png"],
    isNew: true,
  },
  {
    slug: "cipher",
    name: "Cipher",
    kind: "Landing page",
    niche: "Cybersecurity",
    tagline: "A cyan, HUD-style landing page for security and threat-detection products.",
    description:
      "A radar sweep hero with live blips, a pausable live threat feed, compliance badges and an animated detection diagram. Priced per protected endpoint.",
    price: 39,
    accent: "#3DFCFF",
    pages: ["Radar hero", "Compliance strip", "Live threat feed", "Detection diagram", "Platform accordion", "Endpoint pricing", "FAQ, CTA, footer"],
    highlights: ["Radar canvas with alert blips", "Live threat feed (pausable, screen-reader friendly)", "Animated scan-line diagram", "Per-endpoint pricing"],
    images: ["/templates/cipher-1.png", "/templates/cipher-2.png", "/templates/cipher-3.png"],
    isNew: true,
  },
];

export const bundle = {
  name: "All-access bundle",
  description: "All 10 templates, plus every template we release in the next 12 months.",
  price: 199,
  buyUrl: undefined as string | undefined,
};
