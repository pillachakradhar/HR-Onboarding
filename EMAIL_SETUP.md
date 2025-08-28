# Email Setup Guide

## To fix the "failed to fetch" error when sending emails:

### 1. Set up Environment Variables

Create a `.env` file in the project root with the following content:

```
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
PORT=3000
```

### 2. Gmail App Password Setup

For Gmail, you need to use an App Password, not your regular password:

1. Go to your [Google Account settings](https://myaccount.google.com/)
2. Enable 2-Step Verification if not already enabled
3. Go to Security > App passwords
4. Generate a new app password for "Mail"
5. Use that password in the `EMAIL_PASS` environment variable

### 3. Install dotenv (Optional but Recommended)

```bash
npm install dotenv
```

Then add this line at the top of `server.js`:
```javascript
require('dotenv').config();
```

### 4. Alternative Email Services

If you prefer not to use Gmail, you can modify the transporter configuration in `server.js`:

#### For Outlook/Hotmail:
```javascript
const transporter = nodemailer.createTransport({
  service: 'outlook',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
```

#### For Custom SMTP:
```javascript
const transporter = nodemailer.createTransport({
  host: 'smtp.your-provider.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
```

### 5. Test the Configuration

After setting up the environment variables, restart your server and try sending an email. The improved error handling will now provide more specific error messages if there are configuration issues.

### Common Issues and Solutions:

1. **"Email configuration is missing"** - Set the EMAIL_USER and EMAIL_PASS environment variables
2. **"Email configuration is invalid"** - Check your email credentials and ensure you're using an App Password for Gmail
3. **"Failed to fetch"** - This usually means the server isn't running or there's a CORS issue. Make sure the server is running on the correct port
4. **Network errors** - Check your internet connection and firewall settings


