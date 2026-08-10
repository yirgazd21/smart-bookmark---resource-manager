const nodemailer = require('nodemailer');
const env = require('../config/env');

const sendEmail = async (options) => {
  // Check if SMTP environment variables exist
  const hasSMTP = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD;

  if (!hasSMTP) {
    console.log('\n======================================================================');
    console.log(`[SMTP DEVELOPMENT LOGGER]`);
    console.log(`To:      ${options.to}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Message:\n${options.text}`);
    console.log('======================================================================\n');
    return;
  }

  // Create transporter
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });

  const mailOptions = {
    from: `SmartBookmark <${process.env.SMTP_FROM || 'no-reply@smartbookmark.com'}>`,
    to: options.to,
    subject: options.subject,
    text: options.text
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendEmail };
