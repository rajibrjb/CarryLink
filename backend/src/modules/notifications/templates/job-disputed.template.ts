// backend/src/modules/notifications/templates/job-disputed.template.ts

interface JobDisputedData {
  recipientName: string;
  initiatorName: string;
  itemDescription: string;
  disputeReason: string;
  jobId: string;
  frontendUrl: string;
}

export function jobDisputedTemplate(data: JobDisputedData) {
  const subject = `⚠️ Dispute Opened for Job`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #ef4444; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px; }
    .details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 1px solid #e5e7eb; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
    .detail-label { font-weight: bold; color: #6b7280; }
    .alert { background: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .button { display: inline-block; background: #ef4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚠️ Dispute Opened</h1>
    </div>
    <div class="content">
      <p>Hi ${data.recipientName},</p>
      <p><strong>${data.initiatorName}</strong> has opened a dispute for this job.</p>

      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Item:</span>
          <span>${data.itemDescription}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Opened By:</span>
          <span>${data.initiatorName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Reason:</span>
          <span>${data.disputeReason}</span>
        </div>
      </div>

      <div class="alert">
        <strong>What happens next?</strong><br>
        Our support team has been notified and will review the dispute. Payment is currently on hold. Please provide any additional information or evidence to help resolve the issue.
      </div>

      <center>
        <a href="${data.frontendUrl}/jobs/${data.jobId}" class="button">View Dispute Details</a>
      </center>

      <div class="footer">
        <p>© 2024 CarrySpace. All rights reserved.</p>
        <p>If you have questions, contact support@carryspace.com</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;

  const text = `
Dispute Opened

Hi ${data.recipientName},

${data.initiatorName} has opened a dispute for this job.

Item: ${data.itemDescription}
Opened By: ${data.initiatorName}
Reason: ${data.disputeReason}

What happens next?
Our support team has been notified and will review the dispute. Payment is currently on hold. Please provide any additional information or evidence to help resolve the issue.

View Dispute Details: ${data.frontendUrl}/jobs/${data.jobId}

© 2024 CarrySpace. All rights reserved.
If you have questions, contact support@carryspace.com
  `;

  return { subject, html, text };
}
