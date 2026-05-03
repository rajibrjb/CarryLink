// backend/src/modules/notifications/templates/job-paid.template.ts

interface JobPaidData {
  travelerName: string;
  senderName: string;
  itemDescription: string;
  agreedPrice: number;
  travelerPayout: number;
  currency: string;
  pickupLocation: string;
  jobId: string;
  frontendUrl: string;
}

export function jobPaidTemplate(data: JobPaidData) {
  const subject = `💰 Payment Received - Ready to Pickup!`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #10b981; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px; }
    .details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 1px solid #e5e7eb; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
    .detail-label { font-weight: bold; color: #6b7280; }
    .highlight { background: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center; }
    .button { display: inline-block; background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>💰 Payment Received!</h1>
    </div>
    <div class="content">
      <p>Hi ${data.travelerName},</p>
      <p><strong>${data.senderName}</strong> has paid for the delivery. You can now proceed with pickup!</p>

      <div class="highlight">
        <h2 style="margin: 0; color: #2563eb;">You'll Earn: ${data.currency} ${data.travelerPayout.toFixed(2)}</h2>
        <p style="margin: 5px 0; color: #6b7280; font-size: 14px;">After platform fees</p>
      </div>

      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Item:</span>
          <span>${data.itemDescription}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Pickup Location:</span>
          <span>${data.pickupLocation}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Total Payment:</span>
          <span>${data.currency} ${data.agreedPrice.toFixed(2)}</span>
        </div>
      </div>

      <p><strong>Next Steps:</strong></p>
      <ul>
        <li>Contact the sender to arrange pickup</li>
        <li>Pickup the item</li>
        <li>Take a photo as proof of pickup</li>
        <li>Mark the job as "Picked Up" in the app</li>
      </ul>

      <center>
        <a href="${data.frontendUrl}/jobs/${data.jobId}" class="button">View Job & Chat with Sender</a>
      </center>

      <div class="footer">
        <p>© 2024 CarrySpace. All rights reserved.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;

  const text = `
Payment Received!

Hi ${data.travelerName},

${data.senderName} has paid for the delivery. You can now proceed with pickup!

You'll Earn: ${data.currency} ${data.travelerPayout.toFixed(2)} (after platform fees)

Item: ${data.itemDescription}
Pickup Location: ${data.pickupLocation}
Total Payment: ${data.currency} ${data.agreedPrice.toFixed(2)}

Next Steps:
- Contact the sender to arrange pickup
- Pickup the item
- Take a photo as proof of pickup
- Mark the job as "Picked Up" in the app

View Job & Chat with Sender: ${data.frontendUrl}/jobs/${data.jobId}

© 2024 CarrySpace. All rights reserved.
  `;

  return { subject, html, text };
}
