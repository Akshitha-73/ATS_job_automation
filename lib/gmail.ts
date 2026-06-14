import nodemailer from "nodemailer";

interface SendEmailParams {
  to: string;
  subject: string;
  body: string;
  pdfBuffer: Buffer;
  pdfFilename: string;
  accessToken: string;
  fromEmail: string;
}

export async function sendEmailWithAttachment({
  to,
  subject,
  body,
  pdfBuffer,
  pdfFilename,
  accessToken,
  fromEmail,
}: SendEmailParams): Promise<void> {
  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: {
      type: "OAuth2",
      user: fromEmail,
      accessToken,
    },
  });

  await transport.sendMail({
    from: fromEmail,
    to,
    subject,
    text: body,
    attachments: [
      {
        filename: pdfFilename,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
}
