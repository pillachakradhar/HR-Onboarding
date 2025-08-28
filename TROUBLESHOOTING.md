# Troubleshooting Guide

## "Failed to Fetch" Error - Solutions

### 1. **Server Not Running**
**Problem**: The most common cause of "failed to fetch" is that the server isn't running.

**Solution**:
```bash
# Start the server
npm start
```

**Check**: Open http://localhost:3000 in your browser. You should see the offer letter generator interface.

### 2. **Email Configuration Issues**

#### Step 1: Create Environment File
Create a `.env` file in the project root:
```
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
PORT=3000
```

#### Step 2: Test Email Configuration
```bash
npm run test-email
```

This will test your email setup and provide specific error messages.

#### Step 3: Gmail App Password Setup
1. Go to [Google Account Settings](https://myaccount.google.com/)
2. Enable 2-Step Verification
3. Go to Security > App passwords
4. Generate app password for "Mail"
5. Use this password in your `.env` file

### 3. **CORS Issues**
**Problem**: Browser blocking requests due to CORS policy.

**Solution**: The server now has improved CORS configuration. Make sure you're accessing the app through:
- http://localhost:3000
- http://127.0.0.1:3000

**Don't** open the HTML file directly in the browser.

### 4. **Network/Firewall Issues**
**Problem**: Firewall or antivirus blocking the connection.

**Solution**:
- Temporarily disable firewall/antivirus
- Check if port 3000 is blocked
- Try a different port by changing `PORT=3001` in `.env`

### 5. **Node.js Version Issues**
**Problem**: Incompatible Node.js version.

**Solution**:
```bash
# Check Node.js version
node --version

# Should be >= 16.0.0
```

## Step-by-Step Debugging

### 1. Check Server Status
```bash
# Start server
npm start

# You should see: "Offer Letter Generator listening on http://localhost:3000"
```

### 2. Test Email Configuration
```bash
npm run test-email
```

### 3. Check Browser Console
1. Open browser developer tools (F12)
2. Go to Console tab
3. Try sending an email
4. Look for specific error messages

### 4. Check Network Tab
1. Open browser developer tools (F12)
2. Go to Network tab
3. Try sending an email
4. Look for failed requests and their details

## Common Error Messages and Solutions

### "Email configuration is missing"
- Create `.env` file with EMAIL_USER and EMAIL_PASS

### "Email configuration is invalid"
- Check your email credentials
- Use App Password for Gmail, not regular password

### "Unable to connect to the server"
- Make sure server is running (`npm start`)
- Check if port 3000 is available
- Try accessing http://localhost:3000 directly

### "Failed to send email"
- Check your internet connection
- Verify email credentials
- Check if your email provider allows SMTP access

## Alternative Email Providers

### Outlook/Hotmail
Update the transporter in `server.js`:
```javascript
const transporter = nodemailer.createTransporter({
  service: 'outlook',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
```

### Custom SMTP
```javascript
const transporter = nodemailer.createTransporter({
  host: 'smtp.your-provider.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
```

## Getting Help

If you're still experiencing issues:

1. Run the test script: `npm run test-email`
2. Check the browser console for errors
3. Verify your `.env` file is in the correct location
4. Make sure all dependencies are installed: `npm install`
5. Try restarting the server after making changes


