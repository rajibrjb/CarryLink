// backend/src/modules/notifications/templates/job-rejected.template.ts

interface JobRejectedData {
  travelerName: string;
  senderName: string;
  itemDescription: string;
  reason?: string;
  jobId: string;
  frontendUrl: string;
}

export function jobRejectedTemplate(data: JobRejectedData) {
  const subject = `Job Offer Declined by ${data.senderName}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #6b7280; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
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
      <h1>Job Offer Update</h1>
    </div>
    <div class="content">
      <p>Hi ${data.travelerName},</p>
      <p>Unfortunately, <strong>${data.senderName}</strong> has declined your job offer.</p>

      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Item:</span>
          <span>${data.itemDescription}</span>
        </div>
        ${data.reason ? `
        <div class="detail-row">
          <span class="detail-label">Reason:</span>
          <span>${data.reason}</span>
        </div>
        ` : ''}
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span><strong>Cancelled</strong></span>
        </div>
      </div>

      <p>Don't worry! There are many other delivery opportunities waiting for you on CarrySpace.</p>

      <center>
        <a href="${data.frontendUrl}/requests" class="button">Browse More Requests</a>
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
Job Offer Update

Hi ${data.travelerName},

Unfortunately, ${data.senderName} has declined your job offer.

Item: ${data.itemDescription}
${data.reason ? `Reason: ${data.reason}\n` : ''}Status: Cancelled

Don't worry! There are many other delivery opportunities waiting for you on CarrySpace.

Browse More Requests: ${data.frontendUrl}/requests

© 2024 CarrySpace. All rights reserved.
  `;

  return { subject, html, text };
}
