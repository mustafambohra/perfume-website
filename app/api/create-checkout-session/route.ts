import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

let stripe: Stripe | null = null;
function getStripe() {
  if (!stripe) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error('STRIPE_SECRET_KEY environment variable is required');
    }
    stripe = new Stripe(key);
  }
  return stripe;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log('Received request for Stripe session:', body);
    const { items, shippingDetails, total, shippingCost, taxes, discountAmount } = body;

    if (!items || !shippingDetails) {
      return NextResponse.json({ error: 'Missing items or shipping details' }, { status: 400 });
    }

    const stripeClient = getStripe();
    const host = req.headers.get('host') || 'localhost:3000';
    const protocol = req.headers.get('x-forwarded-proto') || 'http';
    const origin = `${protocol}://${host}`;

    const line_items = items.map((item: any) => {
      let imageUrl = item.image;
      if (imageUrl && imageUrl.startsWith('/')) {
        imageUrl = `${origin}${imageUrl}`;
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

    const discounts: { coupon: string }[] = [];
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
      }
    }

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
        total_aed: total.toString(),
      },
    });

    return NextResponse.json({ id: session.id, url: session.url });
  } catch (error: any) {
    console.error('Stripe Session Error:', error);
    return NextResponse.json(
      {
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
