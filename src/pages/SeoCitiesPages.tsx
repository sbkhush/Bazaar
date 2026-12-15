import React from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { resolveLegacyCityRedirectPath } from '../data/pakistanHierarchy';

/**
 * Legacy `/cities` route cleanly redirects to the nationwide All-Pakistan directory (`/business-software`)
 * preserving bookmarks without enforcing any 13-city limit.
 */
export const SeoCitiesHubPage: React.FC = () => {
  return <Navigate to="/business-software" replace />;
};

/**
 * Legacy `/cities/:citySlug` route cleanly redirects to `/business-software/:provinceSlug/:citySlug`
 * while consolidating canonical equity into the nationwide location tree.
 */
export const SeoCityDetailPage: React.FC = () => {
  const { citySlug } = useParams<{ citySlug: string }>();
  const target = resolveLegacyCityRedirectPath(citySlug);
  return <Navigate to={target} replace />;
};
