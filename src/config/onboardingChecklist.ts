import { BusinessType } from '../types';
import { getIndustryGroup } from './industryConfig';

export interface OnboardingChecklistTask {
  id: string;
  label: string;
  description: string;
  to: string;
}

export function getOnboardingTasksForBusinessType(
  businessType?: BusinessType | string | null
): OnboardingChecklistTask[] {
  const group = getIndustryGroup(businessType);

  if (group === 'restaurant') {
    return [
      { id: 'menu_categories', label: 'Create menu categories', description: 'Organize starters, mains, drinks & desserts.', to: '/dashboard/restaurant/categories' },
      { id: 'menu_items', label: 'Add food items & prices', description: 'Upload dish photos, variants & add-ons.', to: '/dashboard/restaurant/products' },
      { id: 'tables_qr', label: 'Create tables & print QR codes', description: 'Generate table QR codes for dine-in ordering.', to: '/dashboard/restaurant/tables' },
      { id: 'payment_methods', label: 'Configure payment methods', description: 'Set up cash at table and manual transfer details.', to: '/dashboard/restaurant/payments' },
      { id: 'restaurant_settings', label: 'Set hours, tax & branding', description: 'Finalize your restaurant profile and menu link.', to: '/dashboard/restaurant/settings' },
    ];
  }

  if (group === 'real_estate') {
    return [
      { id: 'agency_profile', label: 'Complete agency settings', description: 'Add tagline, license # and default commission rate.', to: '/dashboard/real-estate/settings' },
      { id: 'first_property', label: 'Add your first property listing', description: 'Upload photos, price, area size and submit for approval.', to: '/dashboard/real-estate/properties' },
      { id: 'invite_agents', label: 'Invite property agents', description: 'Assign brokers to handle leads and site visits.', to: '/dashboard/staff' },
      { id: 'review_crm', label: 'Review CRM pipeline & site visits', description: 'Track inquiries from new lead to closed deal.', to: '/dashboard/real-estate/leads' },
    ];
  }

  if (group === 'home_services') {
    return [
      { id: 'hs_profile', label: 'Complete provider profile', description: 'Add business bio, phone, and storefront banner.', to: '/dashboard/home-services/profile' },
      { id: 'hs_services', label: 'Add services & starting rates', description: 'Publish services so customers can book online.', to: '/dashboard/home-services/services' },
      { id: 'hs_areas', label: 'Set service areas & cities', description: 'Define which neighborhoods you cover.', to: '/dashboard/home-services/areas' },
      { id: 'hs_payments', label: 'Configure payment options', description: 'Enable cash on completion or manual transfers.', to: '/dashboard/home-services/settings' },
    ];
  }

  if (group === 'gym') {
    return [
      { id: 'gym_plans', label: 'Create membership packages', description: 'Define monthly, quarterly or annual gym fees.', to: '/dashboard/packages' },
      { id: 'gym_members', label: 'Register your first member', description: 'Start tracking renewals and dues.', to: '/dashboard/members' },
      { id: 'gym_qr', label: 'Print QR attendance card', description: 'Enable quick check-in at reception.', to: '/dashboard/attendance' },
      { id: 'gym_settings', label: 'Set hours & payment details', description: 'Share your public gym page.', to: '/dashboard/settings' },
    ];
  }

  if (group === 'clinic') {
    return [
      { id: 'clinic_doctors', label: 'Add doctors / practitioners', description: 'Configure consultation schedules.', to: '/dashboard/doctors' },
      { id: 'clinic_patients', label: 'Register patient profile', description: 'Start private administrative recordkeeping.', to: '/dashboard/patients' },
      { id: 'clinic_settings', label: 'Set clinic timings & fees', description: 'Publish your booking page.', to: '/dashboard/settings' },
    ];
  }

  if (group === 'car_dealer' || group === 'carwash') {
    return [
      { id: 'auto_catalog', label: group === 'car_dealer' ? 'Add first vehicle listing' : 'Create wash packages', description: 'Configure pricing and details.', to: group === 'car_dealer' ? '/dashboard/vehicles' : '/dashboard/packages' },
      { id: 'auto_staff', label: 'Add team members', description: 'Assign roles for queue or showroom sales.', to: '/dashboard/staff' },
      { id: 'auto_settings', label: 'Update hours & contact info', description: 'Publish your storefront URL.', to: '/dashboard/settings' },
    ];
  }

  return [
    { id: 'categories', label: 'Review product categories', description: 'Organize your storefront catalog cleanly.', to: '/dashboard/categories' },
    { id: 'first_product', label: 'Add your first product', description: 'Upload clear photos, stock count, and PKR price.', to: '/dashboard/products' },
    { id: 'payments', label: 'Configure payment & delivery', description: 'Enable COD, pickup, or manual transfer details.', to: '/dashboard/settings' },
    { id: 'storefront', label: 'Customize storefront & QR', description: 'Share your link with customers on WhatsApp.', to: '/dashboard/marketing' },
  ];
}
