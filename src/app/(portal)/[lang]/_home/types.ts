import type { LocalizedFrontendConfig } from '@/lib/frontend-config';

export type HomeConfig = LocalizedFrontendConfig['home'];
export type HeroConfig = Partial<HomeConfig['hero']>;
export type StoryConfig = Partial<HomeConfig['story']>;
export type FeaturesConfig = Partial<HomeConfig['features']>;
export type StatItem = HomeConfig['stats']['items'][number];
export type CtaConfig = Partial<HomeConfig['cta']>;
