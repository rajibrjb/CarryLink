// backend/src/modules/notifications/templates/job-created.template.ts

interface JobCreatedData {
  senderName: string;
  travelerName: string;
  itemDescription: string;
  fromCity: string;
  toCity: string;
  agreedPrice: number;
  currency: string;
  jobId: string;
  frontendUrl: string;
}

export function jobCreatedTemplate(data: JobCreatedData) {
  const subject = `New Job Offer from ${data.travelerName}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px; }
    .details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 1px solid #e5e7eb; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
    .detail-label { font-weight: bold; color: #6b7280; }
    .button { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 New Job Offer Received!</h1>
    </div>
    <div class="content">
      <p>Hi ${data.senderName},</p>
      <p><strong>${data.travelerName}</strong> has created a job offer for your delivery request!</p>

      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Item:</span>
          <span>${data.itemDescription}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Route:</span>
          <span>${data.fromCity} → ${data.toCity}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Offered Price:</span>
          <span>${data.currency} ${data.agreedPrice.toFixed(2)}</span>
        </div>
      </div>

      <p>Review the offer and accept if you're happy with the terms. Once accepted, you'll need to pay to confirm the job.</p>

      <center>
        <a href="${data.frontendUrl}/jobs/${data.jobId}" class="button">View Job Offer</a>
      </center>

      <div class="footer">
        <p>© 2024 CarrySpace. All rights reserved.</p>
        <p>You received this email because you have an active delivery request on CarrySpace.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;

  const text = `
New Job Offer Received!

Hi ${data.senderName},

${data.travelerName} has created a job offer for your delivery request!

Item: ${data.itemDescription}
Route: ${data.fromCity} → ${data.toCity}
Offered Price: ${data.currency} ${data.agreedPrice.toFixed(2)}

Review the offer and accept if you're happy with the terms.

View Job Offer: ${data.frontendUrl}/jobs/${data.jobId}

© 2024 CarrySpace. All rights reserved.
  `;

  return { subject, html, text };
}
