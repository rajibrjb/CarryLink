// backend/src/modules/notifications/templates/job-delivered.template.ts

interface JobDeliveredData {
  senderName: string;
  travelerName: string;
  itemDescription: string;
  deliveryLocation: string;
  jobId: string;
  frontendUrl: string;
}

export function jobDeliveredTemplate(data: JobDeliveredData) {
  const subject = `✅ ${data.travelerName} Delivered Your Item!`;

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
    .alert { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .button { display: inline-block; background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✅ Item Delivered!</h1>
    </div>
    <div class="content">
      <p>Hi ${data.senderName},</p>
      <p><strong>${data.travelerName}</strong> has delivered your item and uploaded a photo as proof!</p>

      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Item:</span>
          <span>${data.itemDescription}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Delivery Location:</span>
          <span>${data.deliveryLocation}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span><strong>Delivered</strong></span>
        </div>
      </div>

      <div class="alert">
        <strong>⚠️ Action Required</strong><br>
        Please confirm receipt of your item. Once confirmed, payment will be released to the traveler.
      </div>

      <center>
        <a href="${data.frontendUrl}/jobs/${data.jobId}" class="button">Confirm Receipt & View Photo</a>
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
Item Delivered!

Hi ${data.senderName},

${data.travelerName} has delivered your item and uploaded a photo as proof!

Item: ${data.itemDescription}
Delivery Location: ${data.deliveryLocation}
Status: Delivered

⚠️ Action Required
Please confirm receipt of your item. Once confirmed, payment will be released to the traveler.

Confirm Receipt & View Photo: ${data.frontendUrl}/jobs/${data.jobId}

© 2024 CarrySpace. All rights reserved.
  `;

  return { subject, html, text };
}
