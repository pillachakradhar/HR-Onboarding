# Offer Letter Generator API

Simple Express API to generate offer letters from a DOCX template using `docxtemplater` and `pizzip`.

## Prerequisites

- Node.js 16+ installed (on Windows typically at `C:\\Program Files\\nodejs\\`).
- A DOCX template named `Appointment Letter.docx` placed in the project root. Use placeholders like `{{candidateName}}`, `{{designation}}`, `{{salary}}`, `{{joiningDate}}`, `{{hrName}}`, `{{date}}`.

## Install

```bash
npm install
```

If `npm` is not on PATH, use the full path (Windows example):

```powershell
& 'C:\\Program Files\\nodejs\\npm.cmd' install
```

## Run

```bash
npm start
```

or (Windows, using full path):

```powershell
& 'C:\\Program Files\\nodejs\\node.exe' server.js
```

## Endpoint

POST `/generate-offer`

JSON body:

```json
{
  "candidateName": "Jane Doe",
  "designation": "Software Engineer",
  "salary": "₹12,00,000",
  "joiningDate": "2025-09-01",
  "hrName": "Alex HR",
  "date": "2025-08-20"
}
```

Response: a downloadable `.docx` file with placeholders replaced.





