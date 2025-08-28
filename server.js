require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');
const nodemailer = require('nodemailer');

const app = express();

// Middleware - Updated CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5000', 'http://127.0.0.1:5000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Serve UI at root
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check
app.get('/healthz', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Helper to safely build a filename
function toSafeFilename(input) {
  if (!input || typeof input !== 'string') return 'document';
  return input.replace(/[^a-z0-9\-_]+/gi, '_').replace(/^_+|_+$/g, '').substring(0, 80) || 'document';
}

function buildAliasData(source) {
  const out = {};
  Object.entries(source).forEach(([key, value]) => {
    const val = value == null ? '' : value;
    const k1 = String(key);
    const k2 = k1.trim();
    const k3 = k2.toLowerCase();
    const k4 = k2.replace(/\s+/g, '');
    const k5 = k4.toLowerCase();
    out[k1] = val;
    out[k2] = val;
    out[k3] = val;
    out[k4] = val;
    out[k5] = val;
  });
  return out;
}

function createNormalizedParser(dict) {
  return (tag) => {
    const raw = String(tag);
    const trimmed = raw.trim();
    const candidates = [
      trimmed,
      trimmed.toLowerCase(),
      trimmed.replace(/\s+/g, ''),
      trimmed.toLowerCase().replace(/\s+/g, ''),
    ];
    return {
      get: () => {
        for (const c of candidates) {
          if (Object.prototype.hasOwnProperty.call(dict, c)) return dict[c];
        }
        return '';
      },
    };
  };
}

// POST /generate-offer
app.post('/generate-offer', (req, res) => {
  const { candidateName, companyName, designation, department, salary, joiningDate, hrName, date, email, probationPeriod } = req.body || {};

  // Basic validation
  const missing = [
    ['candidateName', candidateName],
    ['designation', designation],
    ['salary', salary],
    ['joiningDate', joiningDate],
    ['hrName', hrName],
  ].filter(([, value]) => value === undefined || value === null || value === '').map(([key]) => key);

  if (missing.length) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: `Missing required fields: ${missing.join(', ')}`,
    });
  }

  try {
    // Load DOCX template (ensure the file exists in the project root)
    const templatePath = path.join(__dirname, 'Appointment Letter.docx');
    if (!fs.existsSync(templatePath)) {
      return res.status(404).json({
        error: 'TEMPLATE_NOT_FOUND',
        message: `Template not found at ${templatePath}`,
      });
    }

    const content = fs.readFileSync(templatePath, 'binary');

    const effectiveDate = date || new Date().toISOString().slice(0, 10);

    const data = {
      // camelCase keys (from API/UI)
      candidateName,
      companyName,
      designation,
      department: department || '',
      salary,
      joiningDate,
      hrName,
      date: effectiveDate,
      email,
      probationPeriod,
      // Common spaced/cased variants found in templates
      'Candidate name': candidateName,
      'Candidate Name': candidateName,
      'Company name': companyName,
      'Company Name': companyName,
      'Designation': designation,
      'Department': department || '',
      'Salary': salary,
      'Stipend': salary,
      'Joining date': joiningDate,
      'Joining Date': joiningDate,
      'HR name': hrName,
      'HR Name': hrName,
      'Date': effectiveDate,
      'Email': email,
      'email': email,
      'Probation period': probationPeriod,
      'Probation Period': probationPeriod,
      'probation period': probationPeriod,
      'ProbationPeriod': probationPeriod,
      'probationPeriod': probationPeriod,
      'Probation': probationPeriod,
      'probation': probationPeriod,
    };

    const aliasData = buildAliasData(data);
    const parser = createNormalizedParser(aliasData);

    const renderWithDelimiters = (delims) => {
      const zipLocal = new PizZip(content);
      const docLocal = new Docxtemplater(zipLocal, {
        paragraphLoop: true,
        linebreaks: true,
        delimiters: delims,
        nullGetter: () => '',
        parser,
      });
      docLocal.render(aliasData);
      return docLocal;
    };

    // First try with {{ }}
    let doc = renderWithDelimiters({ start: '{{', end: '}}' });
    let fullText = '';
    try { fullText = doc.getFullText ? doc.getFullText() : ''; } catch (_) {}

    // If still contains {{, retry with { }
    if (fullText && /\{\{[^}]+\}\}/.test(fullText)) {
      doc = renderWithDelimiters({ start: '{', end: '}' });
    }

    const buffer = doc.getZip().generate({
      type: 'nodebuffer',
      compression: 'DEFLATE',
    });

    const safeName = toSafeFilename(candidateName || 'candidate');
    const fileName = `offer_letter_${safeName}.docx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.status(200).send(buffer);
  } catch (error) {
    // Attempt to extract helpful docxtemplater error info
    let details;
    if (error && error.properties && Array.isArray(error.properties.errors)) {
      details = error.properties.errors.map((e) => e.properties && (e.properties.explanation || e.properties.id)).filter(Boolean);
    }

    return res.status(500).json({
      error: 'DOCUMENT_GENERATION_FAILED',
      message: 'An error occurred while generating the offer letter.',
      details,
    });
  }
});

// POST /send-offer
app.post('/send-offer', async (req, res) => {
  const { candidateName, companyName, designation, department, salary, joiningDate, hrName, date, email, probationPeriod } = req.body || {};

  // Basic validation
  const missing = [
    ['candidateName', candidateName],
    ['designation', designation],
    ['salary', salary],
    ['joiningDate', joiningDate],
    ['hrName', hrName],
    ['email', email],
  ].filter(([, value]) => value === undefined || value === null || value === '').map(([key]) => key);

  if (missing.length) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: `Missing required fields: ${missing.join(', ')}`,
    });
  }

  try {
    // Generate the offer letter first
    const templatePath = path.join(__dirname, 'Appointment Letter.docx');
    if (!fs.existsSync(templatePath)) {
      return res.status(404).json({
        error: 'TEMPLATE_NOT_FOUND',
        message: `Template not found at ${templatePath}`,
      });
    }

    const content = fs.readFileSync(templatePath, 'binary');
    const effectiveDate = date || new Date().toISOString().slice(0, 10);

    const data = {
      candidateName,
      companyName,
      designation,
      department: department || '',
      salary,
      joiningDate,
      hrName,
      date: effectiveDate,
      email,
      probationPeriod,
      'Candidate name': candidateName,
      'Candidate Name': candidateName,
      'Company name': companyName,
      'Company Name': companyName,
      'Designation': designation,
      'Department': department || '',
      'Salary': salary,
      'Stipend': salary,
      'Joining date': joiningDate,
      'Joining Date': joiningDate,
      'HR name': hrName,
      'HR Name': hrName,
      'Date': effectiveDate,
      'Email': email,
      'email': email,
      'Probation period': probationPeriod,
      'Probation Period': probationPeriod,
      'probation period': probationPeriod,
    };

    const aliasData = buildAliasData(data);
    const parser = createNormalizedParser(aliasData);

    const renderWithDelimiters = (delims) => {
      const zipLocal = new PizZip(content);
      const docLocal = new Docxtemplater(zipLocal, {
        paragraphLoop: true,
        linebreaks: true,
        delimiters: delims,
        nullGetter: () => '',
        parser,
      });
      docLocal.render(aliasData);
      return docLocal;
    };

    let doc = renderWithDelimiters({ start: '{{', end: '}}' });
    let fullText = '';
    try { fullText = doc.getFullText ? doc.getFullText() : ''; } catch (_) {}

    if (fullText && /\{\{[^}]+\}\}/.test(fullText)) {
      doc = renderWithDelimiters({ start: '{', end: '}' });
    }

    const buffer = doc.getZip().generate({
      type: 'nodebuffer',
      compression: 'DEFLATE',
    });

    // Configure email transporter with better error handling
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;
    
    if (!emailUser || !emailPass) {
      return res.status(500).json({
        error: 'EMAIL_CONFIG_ERROR',
        message: 'Email configuration is missing. Please set EMAIL_USER and EMAIL_PASS environment variables.',
        details: 'Email credentials not configured'
      });
    }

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

    // Verify transporter configuration
    try {
      await transporter.verify();
    } catch (verifyError) {
      console.error('Email transporter verification failed:', verifyError);
      return res.status(500).json({
        error: 'EMAIL_CONFIG_ERROR',
        message: 'Email configuration is invalid. Please check your email credentials.',
        details: verifyError.message
      });
    }

    const safeName = toSafeFilename(candidateName || 'candidate');
    const fileName = `Offer_Letter_${safeName}.docx`;

    // Email content
    const mailOptions = {
      from: emailUser,
      to: email,
      subject: `Offer Letter - ${designation} Position at ${companyName || 'Our Company'}`,
      html: `
        <h2>Dear ${candidateName},</h2>
        <p>We are pleased to attach your offer letter for the position of <strong>${designation}</strong>${department ? ` in the ${department} department` : ''}.</p>
        <p><strong>Key Details:</strong></p>
        <ul>
          <li><strong>Position:</strong> ${designation}</li>
          <li><strong>Company:</strong> ${companyName || 'TBD'}</li>
          <li><strong>Annual Salary:</strong> ${salary}</li>
          <li><strong>Joining Date:</strong> ${joiningDate}</li>
          <li><strong>Probation Period:</strong> ${probationPeriod || '—'}</li>
        </ul>
        <p>Please review the attached offer letter and confirm your acceptance at the earliest.</p>
        <br>
        <p>Best regards,</p>
        <p><strong>${hrName}</strong><br>Human Resources<br>${companyName || 'Our Company'}</p>
      `,
      attachments: [
        {
          filename: fileName,
          content: buffer,
          contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        }
      ]
    };

    // Send email
    await transporter.sendMail(mailOptions);

    res.status(200).json({
      success: true,
      message: `Offer letter sent successfully to ${email}`
    });

  } catch (error) {
    console.error('Error sending email:', error);
    return res.status(500).json({
      error: 'EMAIL_SEND_FAILED',
      message: 'Failed to send offer letter via email.',
      details: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Offer Letter Generator listening on http://localhost:${PORT}`);
});


