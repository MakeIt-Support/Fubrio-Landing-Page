import { createClient } from "@supabase/supabase-js";
import { SEED_POSTS, SEED_PRODUCTS, SEED_SERVICES, SEED_TEAM } from "./seed";
import type { Post, Product, Service, SiteData, TeamMember } from "./types";

type Row = Record<string, unknown>;

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === "number" ? value : Number(value) || fallback;
}

function list(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function mapProduct(row: Row): Product {
  return {
    id: str(row.id),
    name: str(row.name),
    tagline: str(row.tagline),
    description: str(row.description),
    tags: list(row.tags),
    technologies: list(row.technologies),
    statOneLabel: str(row.stat_one_label),
    statOneValue: str(row.stat_one_value),
    statTwoLabel: str(row.stat_two_label),
    statTwoValue: str(row.stat_two_value),
    link: str(row.link),
    status: str(row.status, "Live"),
    order: num(row.sort_order),
  };
}

function mapService(row: Row): Service {
  return {
    id: str(row.id),
    name: str(row.name),
    summary: str(row.summary),
    category: str(row.category, "Build"),
    deliverables: list(row.deliverables),
    order: num(row.sort_order),
  };
}

function mapPost(row: Row): Post {
  return {
    id: str(row.id),
    title: str(row.title),
    excerpt: str(row.excerpt),
    content: str(row.content),
    tag: str(row.tag, "Studio"),
    readTime: num(row.read_time, 4),
    date: str(row.published_at).slice(0, 10),
    order: num(row.sort_order),
  };
}

function mapTeam(row: Row): TeamMember {
  return {
    id: str(row.id),
    name: str(row.name),
    role: str(row.role),
    bio: str(row.bio),
    photo: str(row.photo),
    email: str(row.email),
    linkedin: str(row.linkedin),
    instagram: str(row.instagram),
    website: str(row.website),
    founder: Boolean(row.founder),
    order: num(row.sort_order),
  };
}

export async function getSiteData(): Promise<SiteData> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return { products: SEED_PRODUCTS, services: SEED_SERVICES, posts: SEED_POSTS, team: SEED_TEAM };
  }

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [productsRes, servicesRes, postsRes, teamRes] = await Promise.all([
      supabase
        .from("products")
        .select(
          "id,name,tagline,description,tags,technologies,stat_one_label,stat_one_value,stat_two_label,stat_two_value,link,status,sort_order",
        )
        .order("sort_order", { ascending: true }),
      supabase
        .from("services")
        .select("id,name,summary,category,deliverables,sort_order")
        .order("sort_order", { ascending: true }),
      supabase
        .from("posts")
        .select("id,title,excerpt,content,tag,read_time,published_at,sort_order")
        .order("sort_order", { ascending: true }),
      supabase
        .from("team_members")
        .select("id,name,role,bio,photo,email,linkedin,instagram,website,founder,sort_order")
        .order("sort_order", { ascending: true }),
    ]);

    const products = productsRes.data?.map((r) => mapProduct(r as Row)) ?? [];
    const services = servicesRes.data?.map((r) => mapService(r as Row)) ?? [];
    const posts = postsRes.data?.map((r) => mapPost(r as Row)) ?? [];
    const team = teamRes.data?.map((r) => mapTeam(r as Row)) ?? [];

    return {
      products: products.length ? products : SEED_PRODUCTS,
      services: services.length ? services : SEED_SERVICES,
      posts: posts.length ? posts : SEED_POSTS,
      team: team.length ? team : SEED_TEAM,
    };
  } catch {
    return { products: SEED_PRODUCTS, services: SEED_SERVICES, posts: SEED_POSTS, team: SEED_TEAM };
  }
}
