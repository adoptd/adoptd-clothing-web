'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Product } from '@/types';
import { useCartStore } from '@/store/useCartStore';
import { ColorSwatchPicker } from '@/components/product/ColorSwatchPicker';
import { SizeSelector } from '@/components/product/SizeSelector';
import { SizeGuideModal } from '@/components/product/SizeGuideModal';
import { ProductCard } from '@/components/product/ProductCard';
import { ShoppingBag, Truck, ShieldCheck, Check, Sparkles, BookOpen } from 'lucide-react';
import { getProductFallbackImage, resolveProductImage } from '@/lib/images';

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
}

interface GalleryItem {
  url: string;
  colorName?: string;
  label?: string;
}

export function ProductDetailClient({
  product,
  relatedProducts,
}: ProductDetailClientProps) {
  const hasMultipleColors = product.colors.length > 1;

  // Initial load: Main Featured Image is displayed; do NOT automatically select a color photograph
  const [selectedColorName, setSelectedColorName] = useState<string | null>(
    hasMultipleColors ? null : (product.colors[0]?.name || null)
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    product.availableSizes[0] || 'M'
  );
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [colorSelectionError, setColorSelectionError] = useState<boolean>(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState<boolean>(false);
  const [isAddedAnimation, setIsAddedAnimation] = useState<boolean>(false);

  const addItem = useCartStore((state) => state.addItem);
  const openCart = useCartStore((state) => state.openCart);
  const cartItems = useCartStore((state) => state.items);
  const lastAddTimeRef = useRef<number>(0);

  const effectiveColorForCheck = selectedColorName || product.colors[0]?.name || 'Default';
  const currentVariantCartId = `${product.id}-${selectedSize}-${effectiveColorForCheck}`;
  const existingCartItem = cartItems.find((item) => item.id === currentVariantCartId);
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});
  const fallback = getProductFallbackImage(product.category, product.slug);

  // Build aggregated gallery of all available photographs:
  // Requirement: Main Featured Image must ALWAYS be position 0 in the gallery
  const galleryItems: GalleryItem[] = [];
  const seenUrls = new Set<string>();

  // 1. Position 0: Main Featured Image from Airtable (default product photograph)
  const resolvedMainImage = resolveProductImage(product.featuredImage, product.category, product.slug);
  if (resolvedMainImage) {
    seenUrls.add(resolvedMainImage);
    galleryItems.push({
      url: resolvedMainImage,
      label: 'Main Featured',
    });
  }

  // 2. Subsequent positions: One specific photograph for each color variant
  product.colors.forEach((color) => {
    const primaryImg = color.images[0];
    if (primaryImg) {
      const resolved = resolveProductImage(primaryImg, product.category, product.slug);
      if (resolved && !seenUrls.has(resolved)) {
        seenUrls.add(resolved);
        galleryItems.push({
          url: resolved,
          colorName: color.name,
          label: color.name,
        });
      }
    }
  });

  if (galleryItems.length === 0) {
    galleryItems.push({
      url: fallback,
      label: 'Main Featured',
    });
  }

  const currentGalleryItem = galleryItems[activeImageIndex] || galleryItems[0];
  const rawDisplayImage = currentGalleryItem?.url || fallback;
  const initialDisplay = resolveProductImage(rawDisplayImage, product.category, product.slug);
  const currentDisplayImage = imgErrorMap[rawDisplayImage] ? fallback : initialDisplay;

  // Selected color variant lookup
  const selectedColorVariant = product.colors.find(
    (c) => c.name.toLowerCase() === selectedColorName?.toLowerCase()
  );

  const handleColorChange = (colorName: string) => {
    setSelectedColorName(colorName);
    setColorSelectionError(false);

    // Find the gallery item matching this exact color
    const matchIdx = galleryItems.findIndex(
      (item) => item.colorName?.toLowerCase() === colorName.toLowerCase()
    );

    if (matchIdx !== -1) {
      // Switch immediately to this color's photograph
      setActiveImageIndex(matchIdx);
    } else {
      // If this color has no photograph in Airtable, retain Main Featured Image (position 0)
      // Never substitute an unrelated color photograph
      setActiveImageIndex(0);
    }
  };

  const handleResetColor = () => {
    setSelectedColorName(null);
    setColorSelectionError(false);
    // Restore original Main Featured Image
    setActiveImageIndex(0);
  };

  const handleGalleryClick = (idx: number) => {
    setActiveImageIndex(idx);
    const item = galleryItems[idx];
    if (item?.colorName) {
      setSelectedColorName(item.colorName);
      setColorSelectionError(false);
    } else if (idx === 0 && hasMultipleColors) {
      // Clicking the Main Featured Image thumbnail resets active color
      setSelectedColorName(null);
      setColorSelectionError(false);
    }
  };

  const handleAddToCart = () => {
    // If multi-color product and no color is selected, prompt user
    if (hasMultipleColors && !selectedColorName) {
      setColorSelectionError(true);
      return;
    }

    // If this exact product/size/colour is already in the bag, open the bag instead of silently doubling quantity
    if (existingCartItem) {
      openCart();
      return;
    }

    // Guard against accidental rapid double-taps / double-clicks
    const now = Date.now();
    if (now - lastAddTimeRef.current < 1500) {
      return;
    }
    lastAddTimeRef.current = now;

    const effectiveColor = selectedColorName || product.colors[0]?.name || 'Default';
    const designLabel = product.scriptureReference
      ? `${product.name} (${product.scriptureReference})`
      : product.name;
    const variantLabel = `${product.categoryName} — ${effectiveColor} / Size ${selectedSize}`;

    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      size: selectedSize,
      color: effectiveColor,
      image: currentDisplayImage,
      quantity: 1,
      design: designLabel,
      variant: variantLabel,
    });

    setIsAddedAnimation(true);
    setTimeout(() => setIsAddedAnimation(false), 2000);
  };

  return (
    <div className="space-y-20">
      {/* Top Product Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
        
        {/* Gallery / Images Column */}
        <div className="space-y-4">
          <div className="relative aspect-[4/5] w-full bg-stone-100 rounded-2xl overflow-hidden border border-stone-200 shadow-sm">
            <Image
              src={currentDisplayImage}
              alt={`${product.name}${selectedColorName ? ` in ${selectedColorName}` : ''} - Christian ${product.categoryName.toLowerCase()} from Adoptd`}
              fill
              priority
              onError={() => setImgErrorMap((prev) => ({ ...prev, [rawDisplayImage]: true }))}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center transition-all duration-300"
            />
            {!product.inStock ? (
              <span className="absolute top-4 left-4 bg-stone-900/90 text-white text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-md shadow-sm">
                Out of Stock
              </span>
            ) : product.compareAtPrice && product.compareAtPrice > product.price ? (
              <span className="absolute top-4 left-4 bg-[#00736a] text-white text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-md">
                Special Offer
              </span>
            ) : null}
          </div>

          {/* Grid-Style Image Gallery Below Main Hero Photo */}
          {galleryItems.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 pt-2">
              {galleryItems.map((item, idx) => {
                const isSelected = idx === activeImageIndex;
                const initialThumb = resolveProductImage(item.url, product.category, product.slug);
                const displayThumb = imgErrorMap[item.url] ? fallback : initialThumb;
                return (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => handleGalleryClick(idx)}
                    className={`group relative aspect-[4/5] w-full rounded-xl overflow-hidden border-2 transition-all duration-200 cursor-pointer focus:outline-none bg-stone-100 ${
                      isSelected
                        ? 'border-[#00736a] ring-2 ring-[#00736a]/30 shadow-md opacity-100'
                        : 'border-stone-200/90 opacity-75 hover:opacity-100 hover:border-stone-400'
                    }`}
                    aria-label={`View ${product.name} ${item.label || ''}`}
                  >
                    <Image
                      src={displayThumb}
                      alt={`${product.name} ${item.label || ''}`}
                      fill
                      onError={() => setImgErrorMap((prev) => ({ ...prev, [item.url]: true }))}
                      sizes="(max-width: 640px) 25vw, (max-width: 1024px) 15vw, 120px"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1 right-1 bg-stone-900/80 text-[9px] text-white px-1 py-0.5 rounded font-medium max-w-[90%] truncate">
                      {item.label || (item.colorName ? item.colorName : 'Main')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Details & Selection Column */}
        <div className="space-y-8">
          <div>
            <div className="mb-1">
              {({
                'tee-shirts': '/shop/tee-shirts',
                'christian-hoodies-uk': '/shop/christian-hoodies-uk',
                'christian-bags': '/shop/christian-bags',
                christmas: '/shop/christmas',
                'gym-sportswear': '/shop/gym-sportswear',
              } as Partial<Record<typeof product.category, string>>)[product.category] ? (
                <Link
                  href={({
                    'tee-shirts': '/shop/tee-shirts',
                    'christian-hoodies-uk': '/shop/christian-hoodies-uk',
                    'christian-bags': '/shop/christian-bags',
                    christmas: '/shop/christmas',
                    'gym-sportswear': '/shop/gym-sportswear',
                  } as Partial<Record<typeof product.category, string>>)[product.category]!}
                  className="text-xs uppercase tracking-[0.25em] text-stone-500 font-bold hover:text-[#00736a] underline underline-offset-4"
                >
                  {product.categoryName}
                </Link>
              ) : (
                <span className="text-xs uppercase tracking-[0.25em] text-stone-500 font-bold">
                  {product.categoryName}
                </span>
              )}
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl font-black text-stone-950 leading-tight">
              {product.name}
            </h1>

            {/* Price Row */}
            <div className="flex items-baseline space-x-3 mt-4">
              <span className="font-black text-3xl sm:text-4xl text-stone-950">
                £{product.price.toFixed(2)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-lg text-stone-400 line-through">
                  £{product.compareAtPrice.toFixed(2)}
                </span>
              )}
              <span className="text-xs sm:text-sm text-stone-500 font-medium pl-3 border-l border-stone-200">
                Taxes included • Tracked UK Delivery (£3.95)
              </span>
            </div>
          </div>

          {/* Scripture Verse Inspiration */}
          {product.scriptureReference && (
            <div className="p-5 bg-stone-50 border-l-4 border-stone-800 rounded-r-xl text-sm sm:text-base text-stone-800 italic flex items-start space-x-3">
              <BookOpen className="w-5 h-5 text-stone-600 flex-shrink-0 mt-0.5" />
              <span>{product.scriptureReference}</span>
            </div>
          )}

          {/* Color Swatch Picker */}
          {product.colors.length > 0 && (
            <div className="space-y-1.5">
              <ColorSwatchPicker
                colors={product.colors}
                selectedColor={selectedColorName}
                onSelectColor={handleColorChange}
                onResetColor={hasMultipleColors && selectedColorName ? handleResetColor : undefined}
              />
              {colorSelectionError && (
                <p className="text-xs font-semibold text-rose-600 animate-pulse pt-1">
                  Please select a colour before adding to your bag.
                </p>
              )}
              {selectedColorName && !selectedColorVariant?.hasSpecificImage && selectedColorVariant?.images.length === 0 && (
                <p className="text-xs text-stone-600 bg-stone-100 border border-stone-200 rounded-lg p-2.5 mt-2">
                  Showing Main Featured Image. Your order will be prepared in <strong>{selectedColorName}</strong>.
                </p>
              )}
            </div>
          )}

          {/* Size Selector */}
          {product.availableSizes.length > 0 && (
            <SizeSelector
              sizes={product.availableSizes}
              selectedSize={selectedSize}
              onSelectSize={setSelectedSize}
              onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
            />
          )}

          {/* Out of Stock Notice */}
          {!product.inStock && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm font-medium">
              This item is currently out of stock. Please check back soon or contact us for restock dates.
            </div>
          )}

          {/* Add to Bag Button */}
          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!product.inStock || isAddedAnimation}
              className="w-full py-5 px-8 bg-stone-950 text-white rounded-xl font-black text-base tracking-wider uppercase hover:bg-stone-800 transition-all flex items-center justify-center space-x-2 shadow-xl disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {!product.inStock ? (
                <span>Out of Stock</span>
              ) : isAddedAnimation ? (
                <>
                  <Check className="w-6 h-6 text-emerald-400" />
                  <span>Added to Your Bag!</span>
                </>
              ) : existingCartItem ? (
                <>
                  <ShoppingBag className="w-6 h-6 text-emerald-400" />
                  <span>In Your Bag ({existingCartItem.quantity}) — View Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-6 h-6" />
                  <span>Add to Bag • £{product.price.toFixed(2)}</span>
                </>
              )}
            </button>
          </div>

          {/* Shipping & Quality Badges */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-stone-200 text-sm text-stone-600">
            <div className="flex items-center space-x-2">
              <Truck className="w-5 h-5 text-stone-900" />
              <span>Fast & Tracked UK Shipping</span>
            </div>
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-stone-900" />
              <span>Ethical Apparel Sourcing</span>
            </div>
          </div>

          {/* Description & Care Accordion */}
          <div className="space-y-4 pt-4 border-t border-stone-200 text-base text-stone-700">
            <div>
              <h3 className="font-serif font-bold text-stone-900 text-lg mb-2">Description</h3>
              {((product.longDescription || product.description) ? (
                (product.longDescription || product.description).includes('<') && (product.longDescription || product.description).includes('>') ? (
                  <div
                    className="leading-relaxed text-stone-600 text-sm sm:text-base space-y-3 [&>p]:leading-relaxed [&>p]:mb-3 [&_strong]:text-stone-950 [&_strong]:font-bold"
                    dangerouslySetInnerHTML={{ __html: product.longDescription || product.description }}
                  />
                ) : (
                  <div className="leading-relaxed text-stone-600 text-sm sm:text-base whitespace-pre-line space-y-3">
                    {product.longDescription || product.description}
                  </div>
                )
              ) : (
                <p className="text-sm text-stone-500 italic">No description available.</p>
              ))}
            </div>

            {product.careInstructions && (
              <div className="pt-2">
                <h4 className="font-semibold text-stone-900 text-xs uppercase tracking-wider mb-1">
                  Care Guidelines
                </h4>
                <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
                  {product.careInstructions}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        type={product.sizeGuideType}
        customNotes={product.customSizeNotes}
      />

      {/* Related Products / Cross-Sells */}
      {relatedProducts.length > 0 && (
        <section className="pt-16 border-t border-stone-200">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-xs uppercase tracking-[0.25em] text-stone-500 font-bold">
              Complete The Look
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-950 mt-1">
              You May Also Like
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((relProduct) => (
              <ProductCard key={relProduct.id} product={relProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile-only Sticky Add to Bag Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 px-3 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-stone-900 truncate">{product.name}</p>
            <p className="text-xs text-stone-500 truncate">
              {selectedColorName}{selectedSize ? ` • ${selectedSize}` : ''} • £{product.price.toFixed(2)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!product.inStock || isAddedAnimation}
            className="flex-shrink-0 py-2.5 px-5 bg-stone-950 text-white rounded-lg font-bold text-xs tracking-wider uppercase hover:bg-stone-800 transition flex items-center space-x-1.5 disabled:opacity-40"
          >
            {!product.inStock ? (
              <span>Out of Stock</span>
            ) : isAddedAnimation ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Added</span>
              </>
            ) : existingCartItem ? (
              <>
                <ShoppingBag className="w-4 h-4 text-emerald-400" />
                <span>View Bag ({existingCartItem.quantity})</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Bag</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
