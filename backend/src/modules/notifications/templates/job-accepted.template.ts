// backend/src/modules/notifications/templates/job-accepted.template.ts

interface JobAcceptedData {
  travelerName: string;
  senderName: string;
  itemDescription: string;
  agreedPrice: number;
  currency: string;
  jobId: string;
  frontendUrl: string;
}

export function jobAcceptedTemplate(data: JobAcceptedData) {
  const subject = `✅ ${data.senderName} Accepted Your Job Offer!`;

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
    .button { display: inline-block; background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .alert { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✅ Job Offer Accepted!</h1>
    </div>
    <div class="content">
      <p>Hi ${data.travelerName},</p>
      <p>Great news! <strong>${data.senderName}</strong> has accepted your job offer!</p>

      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Item:</span>
          <span>${data.itemDescription}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Agreed Price:</span>
          <span>${data.currency} ${data.agreedPrice.toFixed(2)}</span>
        </div>
      </div>

      <div class="alert">
        <strong>⏳ Awaiting Payment</strong><br>
        The sender needs to pay for the delivery before you can proceed. You'll be notified once payment is received.
      </div>

      <center>
        <a href="${data.frontendUrl}/jobs/${data.jobId}" class="button">View Job Details</a>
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
Job Offer Accepted!

Hi ${data.travelerName},

Great news! ${data.senderName} has accepted your job offer!

Item: ${data.itemDescription}
Agreed Price: ${data.currency} ${data.agreedPrice.toFixed(2)}

⏳ Awaiting Payment
The sender needs to pay for the delivery before you can proceed. You'll be notified once payment is received.

View Job Details: ${data.frontendUrl}/jobs/${data.jobId}

© 2024 CarrySpace. All rights reserved.
  `;

  return { subject, html, text };
}
