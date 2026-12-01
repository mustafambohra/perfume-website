import { motion } from 'motion/react';

export function ReturnsView() {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="pt-32 pb-24 max-w-3xl mx-auto px-4"
    >
      <h1 className="text-4xl font-serif italic mb-12">Returns & Exchanges</h1>
      
      <div className="space-y-8 prose prose-gray">
        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Our Commitment</h2>
          <p className="text-gray-600 leading-relaxed">
            At Mubaraka Maison De Parfum, we take pride in the craftsmanship of our fragrances. If you are not entirely satisfied with your purchase, we're here to help.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Returns</h2>
          <p className="text-gray-600 leading-relaxed">
            You have 14 calendar days to return an item from the date you received it. 
            To be eligible for a return, your item must be unused and in the same condition that you received it. 
            Your item must be in the original packaging.
          </p>
          <p className="mt-4 text-sm text-mahogany font-medium">
            * Please note: Fragrance oils and custom blends are final sale due to their bespoke nature.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Refunds</h2>
          <p className="text-gray-600 leading-relaxed">
            Once we receive your item, we will inspect it and notify you that we have received your returned item. 
            We will immediately notify you on the status of your refund after inspecting the item.
            If your return is approved, we will initiate a refund to your credit card (or original method of payment).
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Exchanges</h2>
          <p className="text-gray-600 leading-relaxed">
            If you would like to exchange your fragrance for another scent, please contact our support team. 
            Exchanges are subject to product availability and the same condition requirements as returns.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Shipping Costs</h2>
          <p className="text-gray-600 leading-relaxed">
            You will be responsible for paying for your own shipping costs for returning your item. 
            Shipping costs are non-refundable.
          </p>
        </section>
      </div>
    </motion.div>
  );
}
