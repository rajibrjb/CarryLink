// backend/src/modules/notifications/templates/job-picked-up.template.ts

interface JobPickedUpData {
  senderName: string;
  travelerName: string;
  itemDescription: string;
  pickupLocation: string;
  jobId: string;
  frontendUrl: string;
}

export function jobPickedUpTemplate(data: JobPickedUpData) {
  const subject = `📦 ${data.travelerName} Picked Up Your Item!`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #8b5cf6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px; }
    .details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 1px solid #e5e7eb; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
    .detail-label { font-weight: bold; color: #6b7280; }
    .button { display: inline-block; background: #8b5cf6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📦 Item Picked Up!</h1>
    </div>
    <div class="content">
      <p>Hi ${data.senderName},</p>
      <p><strong>${data.travelerName}</strong> has picked up your item and uploaded a photo as proof!</p>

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
          <span class="detail-label">Status:</span>
          <span><strong>In Transit</strong></span>
        </div>
      </div>

      <p>Your item is now in transit. You can track the delivery progress and chat with the traveler at any time.</p>

      <center>
        <a href="${data.frontendUrl}/jobs/${data.jobId}" class="button">Track Delivery & View Photo</a>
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
Item Picked Up!

Hi ${data.senderName},

${data.travelerName} has picked up your item and uploaded a photo as proof!

Item: ${data.itemDescription}
Pickup Location: ${data.pickupLocation}
Status: In Transit

Your item is now in transit. You can track the delivery progress and chat with the traveler at any time.

Track Delivery & View Photo: ${data.frontendUrl}/jobs/${data.jobId}

© 2024 CarrySpace. All rights reserved.
  `;

  return { subject, html, text };
}
