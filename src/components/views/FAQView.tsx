import { motion } from 'motion/react';
import { Accordion } from '../ui/Accordion';

export function FAQView() {
  const faqs = [
    {
      question: "What is the difference between EDP and Parfum?",
      answer: "Eau de Parfum (EDP) typically contains 15-20% fragrance oil and lasts about 5-8 hours. Parfum (Extrait de Parfum) is the most concentrated form with 20-40% oil, offering superior longevity and depth, often lasting 24 hours or more."
    },
    {
      question: "Are your fragrance oils skin-safe?",
      answer: "Yes, all our concentrated fragrance oils are formulated to be skin-safe. However, we always recommend a patch test before full application, especially if you have sensitive skin."
    },
    {
      question: "Do you offer international shipping?",
      answer: "Yes, we ship our perfumes worldwide. Shipping costs and delivery times vary by destination and will be calculated at checkout."
    },
    {
      question: "Can I customize a fragrance?",
      answer: "Absolutely. Through our 'Customize' feature, you can build your own scent profile. Our master perfumers will then craft your unique blend."
    },
    {
      question: "How should I store my perfumes?",
      answer: "Perfumes should be stored in a cool, dark place away from direct sunlight and extreme temperature fluctuations (like bathrooms) to maintain their olfactory integrity."
    },
    {
      question: "Are your products vegan and cruelty-free?",
      answer: "We are committed to ethical perfumery. All our ingredients are cruelty-free, and we do not use animal-derived musks or fixatives."
    }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="pt-32 pb-24 max-w-3xl mx-auto px-4"
    >
      <h1 className="text-4xl font-serif italic mb-12 text-center">Frequently Asked Questions</h1>
      
      <div className="space-y-4">
        {faqs.map((faq, index) => (
          <div key={index}>
            <Accordion 
              title={faq.question}
            >
              <p className="text-gray-600 leading-relaxed py-2">
                {faq.answer}
              </p>
            </Accordion>
          </div>
        ))}
      </div>

      <div className="mt-16 p-8 bg-cream rounded-3xl text-center">
        <h3 className="text-lg font-serif italic mb-2">Still have questions?</h3>
        <p className="text-gray-500 text-sm mb-6">We're here to help you find your signature scent.</p>
        <button className="text-[10px] font-bold uppercase tracking-widest border-b border-black pb-1 hover:text-mahogany hover:border-mahogany transition-colors">
          Email Support
        </button>
      </div>
    </motion.div>
  );
}
