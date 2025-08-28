require('dotenv').config();
const nodemailer = require('nodemailer');

async function testEmailConfig() {
  console.log('Testing email configuration...\n');
  
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;
  
  if (!emailUser || !emailPass) {
    console.error('❌ Email configuration missing!');
    console.log('Please create a .env file with:');
    console.log('EMAIL_USER=your-email@gmail.com');
    console.log('EMAIL_PASS=your-app-password');
    return;
  }
  
  console.log(`📧 Email User: ${emailUser}`);
  console.log(`🔑 Email Pass: ${emailPass ? '***configured***' : '❌ missing'}`);
  
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: emailUser,
      pass: emailPass
    },
    tls: {
      rejectUnauthorized: false
    }
  });
  
  try {
    console.log('\n🔍 Verifying email configuration...');
    await transporter.verify();
    console.log('✅ Email configuration is valid!');
    
    console.log('\n📤 Testing email sending...');
    const testEmail = {
      from: emailUser,
      to: emailUser, // Send to yourself for testing
      subject: 'Test Email - Offer Letter Generator',
      html: `
        <h2>Test Email</h2>
        <p>This is a test email from your Offer Letter Generator application.</p>
        <p>If you receive this email, your email configuration is working correctly!</p>
        <p>Time: ${new Date().toLocaleString()}</p>
      `
    };
    
    await transporter.sendMail(testEmail);
    console.log('✅ Test email sent successfully!');
    console.log('📬 Check your inbox for the test email.');
    
  } catch (error) {
    console.error('❌ Email test failed:', error.message);
    
    if (error.message.includes('Invalid login')) {
      console.log('\n💡 Common solutions:');
      console.log('1. Make sure you\'re using an App Password, not your regular Gmail password');
      console.log('2. Enable 2-Step Verification in your Google Account');
      console.log('3. Generate a new App Password for "Mail"');
    } else if (error.message.includes('Username and Password not accepted')) {
      console.log('\n💡 Try using an App Password instead of your regular password');
    }
  }
}

testEmailConfig();
