import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: NextRequest) {
  const orderData = await req.json();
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
      const currentDate = new Date().toLocaleDateString('en-AE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const currentYear = new Date().getFullYear();

      const itemsHtml = orderData.items
        .map((item: any) => {
          const itemPrice = (
            Number(item.selectedVariant.price || 0) * Number(item.quantity || 1)
          ).toFixed(2);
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
        })
        .join('');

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
                      <tr>
                        <td style="padding: 16px 36px; background-color: #FAF9F6; border-bottom: 1px solid #ECEAE4; text-align: right;">
                          <span style="font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #8C827A;">
                            ${currentDate}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 36px 0;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                            ${itemsHtml}
                          </table>
                        </td>
                      </tr>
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

  return NextResponse.json({ status: 'ok', message: 'Notification processed' });
}
