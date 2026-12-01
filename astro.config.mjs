import { defineConfig } from 'astro/config';
export default defineConfig({ site: 'https://elena-sheleg-nutrition.toastyitem16.chatgpt.site', output: 'static', trailingSlash: 'always', devToolbar: { enabled: false }, redirects: {
 '/resources/': '/info-products/',
 '/resources/food-diary/': '/info-products/food-diary/',
 '/resources/first-meeting/': '/info-products/first-meeting/',
 '/resources/family-meals/': '/info-products/family-meals/',
} });
