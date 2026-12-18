import pakistaniBanner from '../assets/images/theme_pakistani_banner_1797618716009.jpg';
import fastFoodBanner from '../assets/images/theme_fastfood_banner_1797618716487.jpg';
import bbqBanner from '../assets/images/theme_bbq_banner_1797618717237.jpg';
import chineseBanner from '../assets/images/theme_chinese_banner_1797618716132.jpg';
import cafeBanner from '../assets/images/theme_cafe_banner_1797618717390.jpg';
import bakeryBanner from '../assets/images/theme_bakery_banner_1797618718108.jpg';
import type { RestaurantThemeId } from '../types/restaurant';

export const RESTAURANT_THEME_DEFAULT_BANNERS: Partial<Record<RestaurantThemeId, string>> = {
  pakistani: pakistaniBanner,
  fast_food: fastFoodBanner,
  bbq: bbqBanner,
  chinese: chineseBanner,
  cafe: cafeBanner,
  bakery_desserts: bakeryBanner,
};
