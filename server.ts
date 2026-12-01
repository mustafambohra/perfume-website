import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import Stripe from 'stripe';
import { GoogleGenAI } from '@google/genai';
import { fetchAllProductsServer } from './src/lib/firestoreRest';
import { PRODUCTS } from './src/constants';
import { toSlug } from './src/lib/slug';
import { generateProductHtml } from './src/lib/seoRenderer';

console.log('Starting server.ts script...');

dotenv.config();

// Lazy initialization of Stripe
let stripe: Stripe | null = null;
const getStripe = () => {
  if (!stripe) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error('STRIPE_SECRET_KEY environment variable is missing.');
    }
    stripe = new Stripe(key);
  }
  return stripe;
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Log all requests
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'ok', 
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString() 
    });
  });

  // Gemini AI Scent Sommelier proxy
  app.post('/api/chat', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({ 
          error: 'The Scent Sommelier service is currently offline (GEMINI_API_KEY is not configured on the server).' 
        });
      }

      const { userMessage, products, chatHistory } = req.body;
      const ai = new GoogleGenAI({ apiKey });
      const model = "gemini-3-flash-preview";

      const productContext = (products || []).map((p: any) => ({
        name: p.name,
        description: p.description,
        category: p.category,
        gender: p.gender,
        notes: p.notes,
        inspiredBy: p.inspiredBy
      }));

      const systemInstruction = `
        You are the "Mubaraka Scent Sommelier," a world-class fragrance expert for Mubaraka Maison De Parfum. 
        
        CRITICAL: BE CONCISE. Keep responses brief and impactful.
        Do not write long paragraphs; use line breaks and bullet points for clarity.
        
        TONE: 
        Elegant, sophisticated, and poetic.
        
        FORMATTING RULES:
        1. Use [Product: NAME] for every product mention so the link works.
        2. Use simple bolding for emphasis (e.g., *Sillage*).
        3. Use single dashes (-) for bullet points.
        4. Ensure there are double newlines between different product descriptions.
        
        CONTEXT:
        BRAND STORY:
        Maison Al Mubaraka is a luxury heritage perfumery based in Dubai, bringing centuries of tradition to modern scents. We specialize in luxury perfume oils, innovative molecules (like our 3% Hedione for diffusion), and pure Dehn Al Oud.

        STORE INFORMATION:
        - Location: Al Mubaraka Perfumes Trading LLC, 28C St - Al Daghaya - Deira - Dubai
        - Phone: +971 54 402 9088 / +971 58 120 7815
        - Working Hours: Mon-Sat (9:30 AM - 2:00 PM & 5:00 PM - 9:30 PM), Fri (9:30 AM - 12:15 PM & 5:00 PM - 9:30 PM), Sun (Closed)

        PRODUCT CATALOG:
        ${JSON.stringify(productContext)}
        
        GUIDELINES:
        1. Briefly explain WHY you chose a fragrance based on notes.
        2. If they are looking for a gift, ask ONE focused question.
        3. Do not use markdown headers (#) or multiple asterisks (***).
      `;

      const response = await ai.models.generateContent({
        model,
        contents: [
          ...(chatHistory || []),
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error('Gemini API Error:', error);
      res.status(500).json({ error: error.message || 'Error processing AI recommendation' });
    }
  });

  // Stripe Checkout Session
  app.post('/api/create-checkout-session', async (req, res) => {
    console.log('Received request for Stripe session:', req.body);
    try {
      const { items, shippingDetails, total, shippingCost, taxes, discountAmount } = req.body;
      
      if (!items || !shippingDetails) {
        return res.status(400).json({ error: 'Missing items or shipping details' });
      }

      const stripeClient = getStripe();

      // Create line items for products
      const line_items = items.map((item: any) => {
        // Ensure image URL is absolute for Stripe
        let imageUrl = item.image;
        if (imageUrl && imageUrl.startsWith('/')) {
          const host = req.headers.host || 'localhost:3000';
          const protocol = req.headers['x-forwarded-proto'] || 'http';
          imageUrl = `${protocol}://${host}${imageUrl}`;
        }

        return {
          price_data: {
            currency: 'aed',
            product_data: {
              name: `MB ${item.name}`,
              description: `${item.selectedVariant.type} - ${item.selectedVariant.size}`,
              images: imageUrl ? [imageUrl] : [],
            },
            unit_amount: Math.round(item.selectedVariant.price * 100),
          },
          quantity: item.quantity,
        };
      });

      // Add Shipping & Taxes as a line item if applicable
      const shippingAndTaxes = (shippingCost || 0) + (taxes || 0);
      if (shippingAndTaxes > 0) {
        line_items.push({
          price_data: {
            currency: 'aed',
            product_data: {
              name: 'Shipping & Taxes',
            },
            unit_amount: Math.round(shippingAndTaxes * 100),
          },
          quantity: 1,
        });
      }

      // Handle discounts via Stripe coupons
      let discounts = [];
      if (discountAmount > 0) {
        try {
          const coupon = await stripeClient.coupons.create({
            amount_off: Math.round(discountAmount * 100),
            currency: 'aed',
            duration: 'once',
            name: 'Privilege Reward Discount',
          });
          discounts.push({ coupon: coupon.id });
        } catch (couponError) {
          console.error('Error creating Stripe coupon:', couponError);
          // Fallback: If coupon fails, we could subtract from the shipping line item if possible
          // or just proceed without it and log the error.
        }
      }

      const host = req.headers.host || 'localhost:3000';
      const protocol = req.headers['x-forwarded-proto'] || 'http';
      const origin = `${protocol}://${host}`;

      const session = await stripeClient.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items,
        discounts,
        mode: 'payment',
        success_url: `${origin}?view=checkout&status=success&orderId=${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
        cancel_url: `${origin}?view=checkout`,
        customer_email: shippingDetails.email,
        metadata: {
          shipping_address: shippingDetails.address,
          shipping_city: shippingDetails.city,
          shipping_phone: shippingDetails.phone,
          total_aed: total.toString()
        }
      });

      res.json({ id: session.id, url: session.url });
    } catch (error: any) {
      console.error('Stripe Session Error:', error);
      res.status(500).json({ 
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined 
      });
    }
  });

  // Global Error Handler for API
  app.use('/api', (err: any, req: any, res: any, next: any) => {
    console.error('API Error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal Server Error',
    });
  });

  // SEO: Sitemap
  app.get('/sitemap.xml', (req, res) => {
    res.header('Content-Type', 'application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://almubaraka.com/</loc><priority>1.0</priority></url>
  <url><loc>https://almubaraka.com/collections</loc><priority>0.8</priority></url>
  <url><loc>https://almubaraka.com/about</loc><priority>0.5</priority></url>
</urlset>`);
  });

  // SEO: Robots.txt
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    res.send("User-agent: *\nAllow: /\nSitemap: https://almubaraka.com/sitemap.xml");
  });

  // API Route: Notify Order (Simulated Email)
  app.post('/api/notify-order', async (req, res) => {
    const orderData = req.body;
    const recipientEmail = 'almubarakaorders@gmail.com';

    console.log('--- NEW ORDER RECEIVED ---');
    console.log(`Order ID: ${orderData.orderId}`);
    console.log(`Customer: ${orderData.shippingDetails.firstName} ${orderData.shippingDetails.lastName}`);
    console.log(`Email: ${orderData.shippingDetails.email}`);
    console.log(`Address: ${orderData.shippingDetails.address}, ${orderData.shippingDetails.city}, ${orderData.shippingDetails.state} ${orderData.shippingDetails.zip}`);
    console.log(`Payment: ${orderData.paymentMethod}`);
    console.log('Items:', JSON.stringify(orderData.items, null, 2));
    console.log(`Total: ${orderData.total}`);
    console.log(`NOTIFYING: ${recipientEmail}`);
    console.log('---------------------------');

    // Attempt to send real email if SMTP credentials provided
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        const subtotal = orderData.total - (orderData.total >= 150 ? 0 : 25);
        const shippingText = orderData.total >= 150 ? 'COMPLIMENTARY' : 'AED 25.00';
        const formattedSubtotal = Number(subtotal).toFixed(2);
        const formattedTotal = Number(orderData.total).toFixed(2);
        const currentDate = new Date().toLocaleDateString('en-AE', { day: 'numeric', month: 'long', year: 'numeric' });
        const currentYear = new Date().getFullYear();

        const itemsHtml = orderData.items.map((item: any) => {
          const itemPrice = (Number(item.selectedVariant.price || 0) * Number(item.quantity || 1)).toFixed(2);
          return `
            <tr>
              <td style="padding: 16px 0; border-bottom: 1px solid #F0EFEA; width: 70px; vertical-align: top;">
                <img src="${item.image}" alt="${item.name}" style="width: 56px; height: 56px; object-fit: cover; display: block; background-color: #F8F7F4; border: 1px solid #ECEAE4;" />
              </td>
              <td style="padding: 16px 0 16px 16px; border-bottom: 1px solid #F0EFEA; vertical-align: top;">
                <p style="margin: 0; font-family: 'Times New Roman', Times, 'Playfair Display', serif; font-size: 14px; letter-spacing: 0.05em; text-transform: uppercase; color: #111111; font-weight: 500;">
                  ${item.name}
                </p>
                <p style="margin: 4px 0 0; font-family: 'Montserrat', Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 0.15em; text-transform: uppercase; color: #8C827A;">
                  ${item.selectedVariant.type} &middot; ${item.selectedVariant.size}
                </p>
                <p style="margin: 4px 0 0; font-family: 'Montserrat', Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: #8C827A;">
                  QTY: ${item.quantity}
                </p>
              </td>
              <td style="padding: 16px 0; border-bottom: 1px solid #F0EFEA; text-align: right; vertical-align: top; font-family: 'Montserrat', Helvetica, Arial, sans-serif; font-size: 12px; font-weight: 500; letter-spacing: 0.05em; color: #111111; white-space: nowrap;">
                AED ${itemPrice}
              </td>
            </tr>
          `;
        }).join('');

        const mailOptions = {
          from: `"Al Mubaraka Orders" <${process.env.SMTP_USER}>`,
          to: recipientEmail,
          subject: `New Order Received - #${orderData.orderId}`,
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Order Confirmation</title>
            </head>
            <body style="margin: 0; padding: 40px 10px; background-color: #FAF9F6; font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #111111; -webkit-font-smoothing: antialiased;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border: 1px solid #ECEAE4;">
                      
                      <!-- Shop Header Bar -->
                      <tr>
                        <td style="padding: 42px 30px 32px; text-align: center; border-bottom: 1px solid #ECEAE4;">
                          <h1 style="margin: 0; font-family: 'Times New Roman', Times, 'Playfair Display', serif; font-size: 21px; font-weight: 300; letter-spacing: 0.45em; text-transform: uppercase; color: #111111; line-height: 1;">
                            AL MUBARAKA
                          </h1>
                          <p style="margin: 10px 0 0; font-size: 8px; font-weight: 400; letter-spacing: 0.35em; text-transform: uppercase; color: #B49960;">
                            Maison De Parfum &middot; Dubai
                          </p>
                        </td>
                      </tr>

                      <!-- Order Status Bar (Date Only) -->
                      <tr>
                        <td style="padding: 16px 36px; background-color: #FAF9F6; border-bottom: 1px solid #ECEAE4; text-align: right;">
                          <span style="font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #8C827A;">
                            ${currentDate}
                          </span>
                        </td>
                      </tr>

                      <!-- Items Table -->
                      <tr>
                        <td style="padding: 10px 36px 0;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                            ${itemsHtml}
                          </table>
                        </td>
                      </tr>

                      <!-- Pricing Summary -->
                      <tr>
                        <td style="padding: 20px 36px 28px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                            <tr>
                              <td style="padding: 6px 0; font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: #8C827A;">
                                Subtotal
                              </td>
                              <td align="right" style="padding: 6px 0; font-size: 12px; color: #111111; letter-spacing: 0.05em;">
                                AED ${formattedSubtotal}
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 6px 0; font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: #8C827A;">
                                Shipping
                              </td>
                              <td align="right" style="padding: 6px 0; font-size: 11px; color: #7C0A02; letter-spacing: 0.15em; font-weight: 500;">
                                ${shippingText}
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-top: 16px; border-top: 1px solid #F0EFEA; font-family: 'Times New Roman', Times, 'Playfair Display', serif; font-size: 12px; letter-spacing: 0.25em; text-transform: uppercase; color: #111111;">
                                Total
                              </td>
                              <td align="right" style="padding-top: 16px; border-top: 1px solid #F0EFEA; font-family: 'Times New Roman', Times, 'Playfair Display', serif; font-size: 18px; font-weight: 500; color: #7C0A02; letter-spacing: 0.05em;">
                                AED ${formattedTotal}
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>

                      <!-- Customer & Destination Details -->
                      <tr>
                        <td style="padding: 26px 36px 32px; background-color: #FAF9F6; border-top: 1px solid #ECEAE4;">
                          <p style="margin: 0 0 14px; font-size: 9px; letter-spacing: 0.25em; text-transform: uppercase; color: #B49960; font-weight: 600;">
                            Delivery Destination
                          </p>
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                            <tr>
                              <td style="font-size: 12px; line-height: 1.7; color: #333333;">
                                <strong style="color: #111111; font-weight: 500; letter-spacing: 0.03em;">${orderData.shippingDetails.firstName} ${orderData.shippingDetails.lastName}</strong><br>
                                ${orderData.shippingDetails.address}<br>
                                ${orderData.shippingDetails.city}, ${orderData.shippingDetails.state} ${orderData.shippingDetails.zip}<br>
                                <span style="color: #777777;">Phone:</span> ${orderData.shippingDetails.phone}<br>
                                <span style="color: #777777;">Email:</span> ${orderData.shippingDetails.email}
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-top: 16px;">
                                <span style="display: inline-block; font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #7C0A02; font-weight: 600; padding: 4px 10px; border: 1px solid rgba(124, 10, 2, 0.2); background-color: #FFFFFF;">
                                  Payment: ${orderData.paymentMethod}
                                </span>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>

                      <!-- Footer -->
                      <tr>
                        <td style="padding: 26px 30px; text-align: center; border-top: 1px solid #ECEAE4; background-color: #7C0A02;">
                          <p style="margin: 0; font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #FFFFFF;">
                            &copy; ${currentYear} Al Mubaraka Maison De Parfum. All rights reserved.
                          </p>
                        </td>
                      </tr>

                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
          `,
        };

        await transporter.sendMail(mailOptions);
        console.log('Real email sent successfully to almubarakaorders@gmail.com');
      } catch (err: any) {
        console.error('--- SMTP NOTIFICATION ERROR ---');
        console.error('The order was saved, but the email notification failed.');
        console.error('Reason:', err.message);
        if (err.message.includes('535-5.7.8')) {
          console.error('FIX: You need to use a "Google App Password" instead of your regular password.');
        }
        console.error('--------------------------------');
      }
    } else {
      console.log('SMTP credentials not found. Email notification logged to console only.');
    }

    res.json({ status: 'ok', message: 'Notification processed' });
  });

  // Dynamic sitemap endpoint pulling all 3,000+ products
  app.get('/sitemap.xml', async (req, res) => {
    try {
      const BASE_URL = 'https://almubaraka.com';
      const currentDate = new Date().toISOString().split('T')[0];

      const staticRoutes = [
        { url: '/', changefreq: 'daily', priority: 1.0 },
        { url: '/home', changefreq: 'daily', priority: 0.9 },
        { url: '/collections', changefreq: 'daily', priority: 0.9 },
        { url: '/collections/perfumery', changefreq: 'weekly', priority: 0.8 },
        { url: '/collections/male', changefreq: 'weekly', priority: 0.8 },
        { url: '/collections/female', changefreq: 'weekly', priority: 0.8 },
        { url: '/collections/unisex', changefreq: 'weekly', priority: 0.8 },
        { url: '/best-sellers', changefreq: 'weekly', priority: 0.8 },
        { url: '/gift-sets', changefreq: 'weekly', priority: 0.7 },
        { url: '/customize', changefreq: 'monthly', priority: 0.7 },
        { url: '/about', changefreq: 'monthly', priority: 0.6 },
        { url: '/shipping', changefreq: 'monthly', priority: 0.5 },
        { url: '/returns', changefreq: 'monthly', priority: 0.5 },
        { url: '/faq', changefreq: 'monthly', priority: 0.5 },
        { url: '/contact', changefreq: 'monthly', priority: 0.5 },
        { url: '/tracking', changefreq: 'monthly', priority: 0.4 },
      ];

      // Fetch all products from Firestore or fallback
      let products = await fetchAllProductsServer();
      if (!products || products.length === 0) {
        products = PRODUCTS;
      } else {
        const cloudNames = new Set(products.map(p => (p.name || '').toLowerCase()));
        for (const p of PRODUCTS) {
          if (!cloudNames.has((p.name || '').toLowerCase())) {
            products.push(p);
          }
        }
      }

      const productUrls = products.map(p => {
        const slug = toSlug(p.name || '');
        return {
          url: `/product/${p.id}${slug ? `-${slug}` : ''}`,
          changefreq: 'weekly',
          priority: 0.8,
          lastmod: currentDate
        };
      });

      const allUrls = [
        ...staticRoutes.map(r => ({ ...r, lastmod: currentDate })),
        ...productUrls
      ];

      const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    entry => `  <url>
    <loc>${BASE_URL}${entry.url}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

      res.type('application/xml').send(sitemapXml);
    } catch (e: any) {
      console.error('Error generating dynamic sitemap:', e);
      // Fallback to static sitemap if available
      const sitemapPath = path.join(process.cwd(), process.env.NODE_ENV === 'production' ? 'dist/sitemap.xml' : 'public/sitemap.xml');
      if (fs.existsSync(sitemapPath)) {
        res.type('application/xml').sendFile(sitemapPath);
      } else {
        res.status(500).send('Error generating sitemap');
      }
    }
  });

  app.get('/robots.txt', (req, res) => {
    const robotsPath = path.join(process.cwd(), process.env.NODE_ENV === 'production' ? 'dist/robots.txt' : 'public/robots.txt');
    res.type('text/plain').sendFile(robotsPath);
  });

  // Handle server-side metadata injection for product pages
  const handleProductSSR = async (rawIdOrSlug: string, baseHtml: string, reqUrl: string): Promise<string> => {
    try {
      const decoded = decodeURIComponent(rawIdOrSlug).toLowerCase();
      
      // Look up product from server cache or fetch
      let products = await fetchAllProductsServer();
      if (!products || products.length === 0) {
        products = PRODUCTS;
      }

      const matchedProduct = products.find(p => 
        (p.id && p.id.toLowerCase() === decoded) || 
        (p.id && p.id.toLowerCase() === decoded.split('-')[0]) ||
        (p.name && toSlug(p.name) === decoded) ||
        (p.id && p.name && `${p.id.toLowerCase()}-${toSlug(p.name)}` === decoded)
      ) || PRODUCTS.find(p => 
        (p.id && p.id.toLowerCase() === decoded) || 
        (p.id && p.id.toLowerCase() === decoded.split('-')[0]) ||
        (p.name && toSlug(p.name) === decoded) ||
        (p.id && p.name && `${p.id.toLowerCase()}-${toSlug(p.name)}` === decoded)
      );

      if (matchedProduct) {
        return generateProductHtml(baseHtml, matchedProduct, reqUrl);
      }
    } catch (err) {
      console.warn('Error during product SSR metadata injection:', err);
    }
    return baseHtml;
  };

  // Vite middleware for dev mode
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    // Dynamic SSR in dev mode
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);

        if (url.startsWith('/product/')) {
          const rawIdOrSlug = url.replace('/product/', '').split('?')[0].replace(/\/$/, '');
          template = await handleProductSSR(rawIdOrSlug, template, url);
        }

        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    // In production, serve static files with SSR injection for product routes
    const distPath = path.join(process.cwd(), 'dist');
    console.log(`Serving static files from: ${distPath}`);
    
    app.use(express.static(distPath, { index: false }));

    app.get('*', async (req, res) => {
      const indexPath = path.join(distPath, 'index.html');
      try {
        let template = fs.readFileSync(indexPath, 'utf-8');
        const url = req.originalUrl;

        if (url.startsWith('/product/')) {
          const rawIdOrSlug = url.replace('/product/', '').split('?')[0].replace(/\/$/, '');
          template = await handleProductSSR(rawIdOrSlug, template, url);
        }

        res.status(200).set({ 'Content-Type': 'text/html' }).send(template);
      } catch (err) {
        res.sendFile(indexPath);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is LIVE on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}

console.log('Environment:', process.env.NODE_ENV || 'development');
startServer().catch(err => {
  console.error("Critical error during server startup:", err);
  process.exit(1);
});
