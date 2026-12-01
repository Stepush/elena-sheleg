import type { APIRoute } from 'astro';
export const GET: APIRoute = ({site}) => {
 const routes=['','about/','education/','services/','info-products/','information/','info-products/food-diary/','info-products/first-meeting/','info-products/family-meals/'];
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(route=>`<url><loc>${new URL(route,site)}</loc></url>`).join('')}</urlset>`,{headers:{'Content-Type':'application/xml; charset=utf-8'}});
};
