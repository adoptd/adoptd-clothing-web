import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=86400',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // --- 1. Product Categories (WooCommerce -> Next.js) ---
      { source: '/product-category/t-shirts', destination: '/shop/tee-shirts', permanent: true },
      { source: '/product-category/hoodies', destination: '/shop/christian-hoodies-uk', permanent: true },
      { source: '/product-category/tote-bags', destination: '/shop/christian-bags', permanent: true },
      { source: '/product-category/christian-apparel', destination: '/shop', permanent: true },
      { source: '/product-category/blaze-city', destination: '/shop', permanent: true },
      { source: '/product-category/uncategorized', destination: '/shop', permanent: true },
      { source: '/product-category/:slug', destination: '/shop/:slug', permanent: true },

      // --- 2. Nested Old Product URLs (/shop/category/product-slug -> /product/product-slug) ---
      { source: '/shop/blaze-city/:slug', destination: '/product/:slug', permanent: true },
      { source: '/shop/christian-apparel/:slug', destination: '/product/:slug', permanent: true },
      { source: '/shop/tote-bags/:slug', destination: '/product/:slug', permanent: true },
      { source: '/shop/uncategorized/:slug', destination: '/product/:slug', permanent: true },

      // --- 3. Legacy collection URLs ---
      // Preserve visitors and historical search signals from the old standalone T-shirt URL.
      { source: '/tee-shirts', destination: '/shop/tee-shirts', permanent: true },
      { source: '/christian-hoodies-uk', destination: '/shop/christian-hoodies-uk', permanent: true },
      { source: '/sweaters', destination: '/shop', permanent: true },

      // --- 3. Old WordPress Standalone Pages ---
      { source: '/support', destination: '/contact', permanent: false },
      { source: '/my-account', destination: '/checkout', permanent: true },
      { source: '/cart', destination: '/checkout', permanent: true },

      // --- 4. Old Blog Categories & Post URLs ---
      { source: '/category/:slug*', destination: '/blog', permanent: true },
      { source: '/how-adoptd-clothing-came-about-a-faith-based-clothing-brand-built-on-trust-in-god', destination: '/blog', permanent: true },
      { source: '/adopted-by-god-the-meaning-behind-the-name-adoptd', destination: '/blog', permanent: true },
      { source: '/called', destination: '/blog', permanent: true },
      { source: '/faith-based-clothing-share-the-gospel-uk', destination: '/blog', permanent: true },
    ];
  },
  images: {
    // Bypass Vercel image transformations so product images still load after the free transformation allowance is exhausted.
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 7, // 7 days edge caching for optimized images
    remotePatterns: [
      {
        protocol: "https",
        hostname: "twpnniihnevlkxnuysjj.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.airtableusercontent.com",
      },
      {
        protocol: "https",
        hostname: "*.airtableusercontent.com",
      },
      {
        protocol: "https",
        hostname: "v5.airtableusercontent.com",
      },
      {
        protocol: "https",
        hostname: "dl.airtable.com",
      },
      {
        protocol: "https",
        hostname: "**.airtable.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "adoptdchristianclothing.co.uk",
      },
      {
        protocol: "https",
        hostname: "**.public.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: "public.blob.vercel-storage.com",
      },
    ],
  },
};

export default nextConfig;
