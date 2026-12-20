import type { Post, Product, Service, TeamMember } from "./types";

export const SEED_PRODUCTS: Product[] = [
  {
    id: "pr-fubrione",
    name: "FubriOne",
    tagline: "One API. Every AI.",
    description:
      "An AI inference router for the keys you already own. Connect a provider key or an OpenAI compatible endpoint, and FubriOne finds every model it can reach, checks each one daily with real requests, and serves them behind one endpoint. Pick a ready made alias or create your own router with the models and fallback order you want. Keys are encrypted, never shown again, and you pay your providers directly with no token markup.",
    tags: ["AI inference router"],
    technologies: ["Next.js", "TypeScript", "PostgreSQL", "SSE"],
    statOneLabel: "Routing aliases",
    statOneValue: "8",
    statTwoLabel: "Model check cycle",
    statTwoValue: "24h",
    link: "https://fubrione.xyz",
    status: "Live",
    order: 1,
  },
  {
    id: "pr-deoid",
    name: "Deoid",
    tagline: "The coding agent that shows its work.",
    description:
      "Describe software in plain language. Deoid plans the work, writes real files, runs real commands and shows every diff beside the chat. Chat and Code modes share one workspace with a terminal, file tree, cloud browser and changes panel, and you can dock them side by side. One click publishes to a deoidpages.xyz address with SSL, custom domains and rollback. Bring your own OpenAI compatible provider.",
    tags: ["AI development workspace"],
    technologies: ["Next.js", "TypeScript", "esbuild", "OpenAI-compatible"],
    statOneLabel: "Workspace modes",
    statOneValue: "2",
    statTwoLabel: "Publish",
    statTwoValue: "1 click",
    link: "https://deoid.xyz",
    status: "Live",
    order: 2,
  },
  {
    id: "pr-bloom",
    name: "Bloom",
    tagline: "The all in one Discord bot, free for every server.",
    description:
      "Around 150 slash commands across 21 categories. Moderation, security, music, economy, tickets, logging, leveling, welcome cards, giveaways and more. Every module is free, with no paid tier and no per message billing. Funded by the studio's client work.",
    tags: ["Discord bot"],
    technologies: ["Discord.js", "TypeScript", "Node", "PostgreSQL"],
    statOneLabel: "Slash commands",
    statOneValue: "150+",
    statTwoLabel: "Categories",
    statTwoValue: "21",
    link: "https://bloom.fubrio.in",
    status: "Live",
    order: 3,
  },
];

export const SEED_SERVICES: Service[] = [
  {
    id: "sv-web",
    name: "Websites and web apps",
    summary: "Marketing sites, portals, dashboards and storefronts built to load fast and easy to edit.",
    category: "Build",
    deliverables: ["Marketing sites", "Portals and dashboards", "Storefronts"],
    order: 1,
  },
  {
    id: "sv-mobile",
    name: "Mobile apps",
    summary: "Android, iOS and cross platform builds with a clean handover to your team.",
    category: "Build",
    deliverables: ["Android and iOS", "Cross platform", "Store ready builds"],
    order: 2,
  },
  {
    id: "sv-ai",
    name: "AI tools",
    summary: "Assistants, chat interfaces, search and automation wired into the tools you already use.",
    category: "AI",
    deliverables: ["Assistants and chat", "Search and retrieval", "Workflow automation"],
    order: 3,
  },
  {
    id: "sv-bots",
    name: "Discord bots",
    summary: "Moderation, ticketing, economy and community systems, from Bloom modules to custom bots.",
    category: "Community",
    deliverables: ["Moderation and security", "Tickets and roles", "Economy and leveling"],
    order: 4,
  },
  {
    id: "sv-games",
    name: "Games",
    summary: "Browser games, 2D and 3D projects and Minecraft systems for communities and brands.",
    category: "Creative",
    deliverables: ["Browser games", "2D and 3D projects", "Minecraft systems"],
    order: 5,
  },
  {
    id: "sv-hosting",
    name: "Hosting and servers",
    summary: "Minecraft, Discord bot, website, VPS and database hosting. Plans start at Rs 29 per month.",
    category: "Infrastructure",
    deliverables: ["Minecraft hosting", "Bot and app hosting", "VPS and databases"],
    order: 6,
  },
  {
    id: "sv-design",
    name: "Design and branding",
    summary: "Logos, social kits, interfaces and packaging that fit the product behind them.",
    category: "Creative",
    deliverables: ["Logos and identity", "Interface design", "Social kits"],
    order: 7,
  },
  {
    id: "sv-care",
    name: "Maintenance",
    summary: "Fixes, updates and someone to call when it breaks. Stay on a retainer or take the keys and run.",
    category: "Infrastructure",
    deliverables: ["Fixes and updates", "Monitoring", "Support retainers"],
    order: 8,
  },
];

export const SEED_POSTS: Post[] = [
  {
    id: "fb-fubrione",
    title: "FubriOne now lets you build your own router",
    excerpt:
      "FubriOne started as one endpoint over the keys you own. You can now create your own router with the models and fallback order you choose.",
    content:
      "FubriOne is our AI inference router. You connect the provider keys you already own, and FubriOne finds every model those keys can reach, checks each one with real requests and serves them behind one OpenAI compatible API.\n\nNew in FubriOne is custom routers. Alongside the eight ready made aliases, you can now create your own router, choose which of your verified models it can use, set the fallback order and use it like any other model name in your code.\n\nThe ready made aliases still cover the common cases: auto, fast, cheap, quality, reasoning, coding, vision and embedding. A custom router is for when you want a fixed set of models for a product, a team or a cost limit.\n\nUnder the hood the rules stay the same. Keys are encrypted with AES-256-GCM, model checks run on a 24 hour cycle, routing skips models that are down or retired, and there is no token markup. You pay your providers directly.",
    tag: "FubriOne",
    readTime: 3,
    date: "2026-12-18",
    order: 1,
  },
  {
    id: "fb-deoid",
    title: "Deoid: chat, code and publish in one workspace",
    excerpt:
      "Deoid now runs chat and code in the same window, with a terminal, file tree, cloud browser and changes panel you can dock where you like.",
    content:
      "Deoid is our coding agent. You describe what you want in plain language, and Deoid plans the work, writes real files, runs real commands and shows you the output.\n\nThe latest update brings Chat and Code modes closer together. Chat is for planning and questions. Code mode opens the editor, preview and file tree. You can dock the terminal, files, cloud browser and changes panel beside the chat or below it, resize them, and switch modes without losing your layout.\n\nChanges are shown as real diffs, and checks show their real output. If a command fails, Deoid shows the failure instead of claiming it worked.\n\nWhen a project is ready, Publish puts it on a deoidpages.xyz address with SSL. You can attach your own domain, see earlier deploys and roll back in one click. Deoid works with any OpenAI compatible provider, and your provider keys stay in your browser.",
    tag: "Deoid",
    readTime: 3,
    date: "2026-12-12",
    order: 2,
  },
  {
    id: "fb-aliases",
    title: "How FubriOne picks a model for each request",
    excerpt:
      "Aliases are policies, not model names. Here is what each alias means and what happens when a provider fails in the middle of a request.",
    content:
      "A model name is a promise you have to keep. If the provider retires that model or it slows down, your code breaks. An alias is a rule that FubriOne applies at request time.\n\nFubriOne/auto picks the best overall model for the request. Fast picks the lowest time to first token, cheap the lowest cost per token, and quality the highest score from verified benchmarks. Reasoning, coding, vision and embedding cover their own jobs. You can still call any verified model directly with provider/model-id.\n\nBefore a request goes out, FubriOne filters out models that are down or retired. It scores the rest on health, speed and cost, then tries the best one. If a provider fails before the stream starts, the next healthy model takes over, up to five attempts. Once a stream has started it finishes on the same model, so you never get a mixed reply.\n\nEvery model has a status you can read: discovered, verified, unavailable or retired. Each change lands in your history feed.",
    tag: "FubriOne",
    readTime: 4,
    date: "2026-12-05",
    order: 3,
  },
  {
    id: "bloom-3",
    title: "Bloom 3.x: what actually changed",
    excerpt:
      "Faster command handling, a stricter security module, and a configuration wizard that no longer needs the docs.",
    content:
      "Bloom 3 is less about new commands and more about the ones you already use behaving predictably.\n\nCommand handling is faster because hot paths stopped re-reading configuration on every invocation. Module config is cached per server and cleared when it changes. Security defaults are stricter: anti-raid needs a threshold you set yourself, anti-nuke alerts the owner before acting on mass deletions, and panic lockdown is one command with a confirmation step.\n\nConfiguration is a wizard. /config walks each module, shows the current value and writes only what you change. Everything here ships in the free bot.",
    tag: "Bloom",
    readTime: 3,
    date: "2026-11-26",
    order: 4,
  },
  {
    id: "fb-scope",
    title: "How we scope and price a project",
    excerpt:
      "Fixed price, fixed scope, written before any code. Here is the process, including the parts that usually go wrong.",
    content:
      "A quote that arrives without questions is a guess. Before we price anything we want to know what the product does on its worst day, who maintains it afterwards, and what already exists.\n\nWe scope in writing: screens, states, data, integrations, and what is explicitly out. Empty and error states are in scope. Pricing is fixed for that scope. If it changes, we quote the change separately rather than absorbing it silently and delivering late.\n\nWhat breaks projects is rarely code. It is a decision nobody made: who approves copy, where the data lives, what happens when a payment fails. We put those in the document with a name against each, and we deliver in parts you can use.",
    tag: "Studio",
    readTime: 5,
    date: "2026-11-18",
    order: 5,
  },
  {
    id: "bloom-free",
    title: "Why Bloom has no paid tier",
    excerpt:
      "A bot that locks features behind a subscription creates a second job: selling. We would rather run one bot well.",
    content:
      "Bloom started as the bot our own servers needed: moderation that does not backfire, logging that is readable, tickets that close themselves.\n\nThe obvious next step was a premium tier. We did not take it. Paid tiers mean billing code, plan checks and support for people who paid, all of which take time away from making the bot better. Moderation and security are also the first things a paywall would target, which means a server that cannot pay would be a server without anti-raid protection.\n\nSo Bloom stays free, funded by client work. There is no per-message billing and no locked command.",
    tag: "Bloom",
    readTime: 4,
    date: "2026-11-08",
    order: 6,
  },
  {
    id: "fb-india",
    title: "Running a small studio from India",
    excerpt:
      "Time zones, payments, and the plain logistics of building software for clients who are asleep when you ship.",
    content:
      "Most of our clients are not in our time zone. That is not a problem to solve, it is a constraint to plan around.\n\nAsync first: written briefs, recorded walkthroughs, one shared document per project instead of calls half the team attends at 11pm. Payments are priced in a stable currency, with the fee bearer stated on the invoice. Servers are chosen for latency where users are, not where we are.\n\nAnd the README is the on call engineer. When the person who built a system is eight hours away, documentation is not optional. We write it before launch, not after the first incident.",
    tag: "Studio",
    readTime: 4,
    date: "2026-10-28",
    order: 7,
  },
];

export const SEED_TEAM: TeamMember[] = [
  {
    id: "tm-nithin",
    name: "K Nithin",
    role: "Founder & CEO",
    bio: "Founded Fubrio and leads product, engineering and client work. Works with clients directly, from the first call to the final handover.",
    photo: "/team/k-nithin.webp",
    email: "hello@fubrio.in",
    linkedin: "https://www.linkedin.com/in/nithin-k-b8082a424",
    instagram: "https://www.instagram.com/wassup1t/",
    website: "https://fubrio.in",
    founder: true,
    order: 1,
  },
  {
    id: "tm-fahad",
    name: "Fahad Malik",
    role: "Co-founder",
    bio: "Co-founder at Fubrio. Works with the founder on business, partnerships and the direction of the studio and its products.",
    photo: "",
    email: "",
    linkedin: "https://www.linkedin.com/in/fahadmalik-tokyo",
    instagram: "",
    website: "",
    founder: true,
    order: 2,
  },
];
