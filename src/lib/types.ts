export interface Creator {
  id: string;
  name: string;
  handle: string;
  channelUrl: string;
  subscribersDisplay: string;
  subscribersCount: number;
  avgViews: string;
  niche: string;
  platform: string;
  order: number;
}

export interface Brand {
  id: string;
  name: string;
  link: string;
  description: string;
  tags: string[];
  order: number;
}

export interface Review {
  id: string;
  name: string;
  stars: number;
  message: string;
  role: string;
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
  website: string;
  founder: boolean;
  order: number;
}

export interface SiteData {
  creators: Creator[];
  brands: Brand[];
  reviews: Review[];
  team: TeamMember[];
}
