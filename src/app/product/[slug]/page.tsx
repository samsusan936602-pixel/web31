import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { productService } from "@/services/product.service";
import ProductDetail from "@/components/product/ProductDetail";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await productService.getProduct(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.title,
    description: product.description.slice(0, 160),
    openGraph: {
      title: product.title,
      description: product.description.slice(0, 160),
      images: product.images.slice(0, 1),
    },
  };
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const products = await productService.getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await productService.getProduct(slug);
  if (!product) notFound();

  const related = await productService.getRelatedProducts(slug, 4);

  return <ProductDetail product={product} related={related} />;
}
