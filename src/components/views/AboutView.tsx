import { SEO } from '../SEO';
import { OptimizedImage } from '../ui/OptimizedImage';

export function AboutView() {
  return (
    <section className="pt-24 md:pt-36 pb-24 max-w-4xl mx-auto px-4 text-center">
      <SEO 
        title="Our Story - Maison Al Mubaraka"
        description="Learn about the heritage and artistry behind Maison Al Mubaraka. Discover how we craft the finest perfumes in Dubai using traditional methods and rare ingredients."
      />
      <h1 className="text-5xl font-serif font-bold mb-12 uppercase tracking-widest">Our Story</h1>
      <div className="aspect-video bg-gray-100 rounded-3xl overflow-hidden mb-12">
        <OptimizedImage 
          src="https://picsum.photos/seed/perfume-about/1200/800" 
          alt="About" 
          aspectRatio="aspect-video"
          referrerPolicy="no-referrer"
        />
      </div>
      <div className="space-y-8 text-lg text-gray-600 leading-relaxed text-left">
        <p>
          Founded in the heart of heritage, Al Mubaraka was born from a passion for the ancient art of perfumery. We believe that a fragrance is more than just a scent; it's a memory, an emotion, and a statement of identity.
        </p>
        <p>
          Our master perfumers travel the globe to source the rarest ingredients—from the deep forests of Cambodia for our Oud to the sun-drenched fields of Bulgaria for our Roses. Each bottle is a testament to our commitment to quality, luxury, and tradition.
        </p>
        <p>
          Welcome to Al Mubaraka. Experience the essence of elegance.
        </p>
      </div>
    </section>
  );
}
