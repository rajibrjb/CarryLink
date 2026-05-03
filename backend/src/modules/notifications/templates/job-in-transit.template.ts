// backend/src/modules/notifications/templates/job-in-transit.template.ts

interface JobInTransitData {
  senderName: string;
  travelerName: string;
  itemDescription: string;
  deliveryLocation: string;
  jobId: string;
  frontendUrl: string;
}

export function jobInTransitTemplate(data: JobInTransitData) {
  const subject = `🚀 Your Item is In Transit!`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #3b82f6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px; }
    .details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 1px solid #e5e7eb; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
    .detail-label { font-weight: bold; color: #6b7280; }
    .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚀 Item In Transit!</h1>
    </div>
    <div class="content">
      <p>Hi ${data.senderName},</p>
      <p><strong>${data.travelerName}</strong> has marked your item as in transit!</p>

      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Item:</span>
          <span>${data.itemDescription}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Delivery Destination:</span>
          <span>${data.deliveryLocation}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span><strong>In Transit</strong></span>
        </div>
      </div>

      <p>Your item is on its way! The traveler will notify you once it arrives at the destination.</p>

      <center>
        <a href="${data.frontendUrl}/jobs/${data.jobId}" class="button">Track Delivery</a>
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
Item In Transit!

Hi ${data.senderName},

${data.travelerName} has marked your item as in transit!

Item: ${data.itemDescription}
Delivery Destination: ${data.deliveryLocation}
Status: In Transit

Your item is on its way! The traveler will notify you once it arrives at the destination.

Track Delivery: ${data.frontendUrl}/jobs/${data.jobId}

© 2024 CarrySpace. All rights reserved.
  `;

  return { subject, html, text };
}
