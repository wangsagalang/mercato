export type Role = "user" | "contributor" | "moderator" | "admin";

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  avatar_url: string | null;
  is_active?: number;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
}

export interface Unit {
  id: string;
  name: string;
  symbol: string;
  description?: string | null;
  conversion_group?: string | null;
}

export interface Region {
  id: string;
  name: string;
  region_type: string;
  latitude: number | null;
  longitude: number | null;
  province_code: string | null;
}

export interface Market {
  id: string;
  name: string;
  slug: string;
  region_id: string;
  region_name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  market_type: string;
  is_active: number;
}

export interface Commodity {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category_id: string;
  category_name: string;
  category_slug: string;
  unit_id: string;
  unit_symbol: string;
  is_active: number;
  updated_at: string;
}

export interface PriceObservation {
  id: string;
  commodity_id: string;
  market_id: string;
  region_id: string;
  price: number;
  observation_date: string;
  collected_at: string;
  source_id: string;
  source_name: string;
  source_type: string;
  verification_status: string;
  freshness_status: string;
}

export interface LatestPrice {
  market_id: string;
  market_name: string;
  region_id: string;
  region_name: string;
  price: number;
  observation_date: string;
  collected_at: string;
  source_name: string;
  source_type: string;
  verification_status: string;
}

export interface CommoditySnapshot extends Commodity {
  latest_avg: number | null;
  latest_min: number | null;
  latest_max: number | null;
  market_count: number;
  change_pct: number | null;
  change_abs: number | null;
  previous_avg: number | null;
  last_observed_at: string | null;
  source_names: string;
}

export interface PriceStats {
  average: number;
  min: number;
  max: number;
  latest: number;
  previous: number;
  changePct: number;
  changeAbs: number;
  volatility: number;
  observations: number;
  periodDays: number;
}
