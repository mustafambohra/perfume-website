import { motion } from 'motion/react';

export function ShippingView() {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="pt-32 pb-24 max-w-3xl mx-auto px-4"
    >
      <h1 className="text-4xl font-serif italic mb-12">Shipping Policy</h1>
      
      <div className="space-y-8 prose prose-gray">
        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Processing Time</h2>
          <p className="text-gray-600 leading-relaxed">
            All orders are processed within 2-3 business days. Orders are not shipped or delivered on weekends or holidays.
            If we are experiencing a high volume of orders, shipments may be delayed by a few days. Please allow additional days in transit for delivery.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Shipping Rates & Estimates</h2>
          <p className="text-gray-600 leading-relaxed">
            Shipping charges for your order will be calculated and displayed at checkout.
          </p>
          <ul className="mt-4 space-y-2 text-gray-600">
            <li><strong>Standard Shipping:</strong> 5-7 business days</li>
            <li><strong>Express Shipping:</strong> 2-3 business days</li>
            <li><strong>International Shipping:</strong> 10-15 business days (depending on location)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Shipment Confirmation & Tracking</h2>
          <p className="text-gray-600 leading-relaxed">
            You will receive a Shipment Confirmation email once your order has shipped containing your tracking number(s). 
            The tracking number will be active within 24 hours.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Customs, Duties and Taxes</h2>
          <p className="text-gray-600 leading-relaxed">
            Mubaraka Maison De Parfum is not responsible for any customs and taxes applied to your order. 
            All fees imposed during or after shipping are the responsibility of the customer (tariffs, taxes, etc.).
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Damages</h2>
          <p className="text-gray-600 leading-relaxed">
            Mubaraka Maison De Parfum is not liable for any products damaged or lost during shipping. 
            If you received your order damaged, please contact the shipment carrier to file a claim.
          </p>
        </section>
      </div>
    </motion.div>
  );
}
