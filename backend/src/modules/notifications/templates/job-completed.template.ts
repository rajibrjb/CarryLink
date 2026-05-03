// backend/src/modules/notifications/templates/job-completed.template.ts

interface JobCompletedData {
  travelerName: string;
  senderName: string;
  itemDescription: string;
  travelerPayout: number;
  currency: string;
  jobId: string;
  frontendUrl: string;
}

export function jobCompletedTemplate(data: JobCompletedData) {
  const subject = `🎉 Job Completed - Payment Released!`;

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
    .highlight { background: #d1fae5; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center; border: 2px solid #10b981; }
    .button { display: inline-block; background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Job Completed!</h1>
    </div>
    <div class="content">
      <p>Hi ${data.travelerName},</p>
      <p>Congratulations! <strong>${data.senderName}</strong> has confirmed receipt of the item. The job is now complete!</p>

      <div class="highlight">
        <h2 style="margin: 0; color: #10b981;">💰 ${data.currency} ${data.travelerPayout.toFixed(2)}</h2>
        <p style="margin: 5px 0; color: #059669;">Payment has been released to your account!</p>
      </div>

      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Item:</span>
          <span>${data.itemDescription}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Sender:</span>
          <span>${data.senderName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span><strong>✅ Completed</strong></span>
        </div>
      </div>

      <p>Thank you for being a reliable traveler on CarrySpace! Keep up the great work.</p>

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
Job Completed!

Hi ${data.travelerName},

Congratulations! ${data.senderName} has confirmed receipt of the item. The job is now complete!

💰 ${data.currency} ${data.travelerPayout.toFixed(2)}
Payment has been released to your account!

Item: ${data.itemDescription}
Sender: ${data.senderName}
Status: ✅ Completed

Thank you for being a reliable traveler on CarrySpace! Keep up the great work.

View Job Details: ${data.frontendUrl}/jobs/${data.jobId}

© 2024 CarrySpace. All rights reserved.
  `;

  return { subject, html, text };
}
