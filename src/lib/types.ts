export interface Product {
  id: string;
  name: string;
  tagline: string;
  description: string;
  tags: string[];
  technologies: string[];
  statOneLabel: string;
  statOneValue: string;
  statTwoLabel: string;
  statTwoValue: string;
  link: string;
  status: string;
  order: number;
}

export interface Service {
  id: string;
  name: string;
  summary: string;
  category: string;
  deliverables: string[];
  order: number;
}

export interface Post {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  tag: string;
  readTime: number;
  date: string;
  order: number;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo: string;
  email: string;
  linkedin: string;
  instagram: string;
  website: string;
  founder: boolean;
  order: number;
}

export interface SiteData {
  products: Product[];
  services: Service[];
  posts: Post[];
  team: TeamMember[];
}
