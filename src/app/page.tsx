import Hero from "@/components/home/Hero";
import BrandStory from "@/components/home/BrandStory";
import CategoryGrid from "@/components/home/CategoryGrid";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import GiftSection from "@/components/home/GiftSection";
import Lifestyle from "@/components/home/Lifestyle";
import Testimonials from "@/components/home/Testimonials";
import CollectionProof from "@/components/home/CollectionProof";

export default function Home() {
  return (
    <>
      <Hero />
      <CollectionProof />
      <FeaturedProducts />
      <CategoryGrid />
      <BrandStory />
      <GiftSection />
      <Lifestyle />
      <Testimonials />
    </>
  );
}
