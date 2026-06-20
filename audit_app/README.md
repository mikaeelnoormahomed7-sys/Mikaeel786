# PwC Audit Intelligence Platform

An AI-powered auditing assistant built with Claude Opus 4.8, trained in PwC methodology and international auditing standards.

## Features

- **Image Analysis**: Upload photos of audit workpapers, financial statements, exam questions, or any audit document for expert analysis
- **PwC Methodology**: Deep knowledge of PwC audit approach, ISA/PCAOB standards, IFRS & US GAAP
- **Clarification-First**: Never assumes — always asks for more context before answering
- **Exact Remediation**: Provides numbered, step-by-step fix instructions for every audit issue
- **100% Accurate**: Precise standard references (e.g., ISA 315.25, ASC 606-10-55-3)
- **Streaming Responses**: Real-time streaming for long audit analyses
- **Domain Navigation**: Quick-access buttons for 12 audit domains

## Setup

### 1. Install dependencies
```bash
cd audit_app
pip install -r requirements.txt
```

### 2. Set your Anthropic API key
```bash
export ANTHROPIC_API_KEY="your-api-key-here"
```

### 3. Run the application
```bash
python app.py
```

### 4. Open in browser
Navigate to: `http://localhost:5000`

## Usage

### Typing a question
Type any audit question in the input box and press Enter.

### Uploading an image
Click the 📎 icon to attach an image of:
- Audit exam questions
- Financial statement extracts
- Working paper screenshots
- Trial balance / ledger screenshots
- Any audit problem on paper

### Selecting a domain
Use the left sidebar to pre-select an audit domain (Revenue Recognition, Internal Controls, etc.) before asking your question.

## Audit Domains Covered

| Domain | Standards |
|--------|-----------|
| Revenue Recognition | IFRS 15, ASC 606 |
| Internal Controls | COSO, SOX 302/404 |
| Financial Statements | ISA 700-720, PCAOB AS 3101 |
| Risk Assessment | ISA 315 |
| Audit Sampling | ISA 530 |
| Fraud Detection | ISA 240 |
| Audit Reporting | ISA 700-720, ISA 701 (KAMs) |
| IT Audit | ITGC, COBIT |
| Going Concern | ISA 570 |
| Group Audits | ISA 600 |
| Accounting Estimates | ISA 540 |
| Related Parties | ISA 550 |

## Architecture

```
audit_app/
├── app.py              # Flask backend + Claude API integration
├── requirements.txt    # Python dependencies
├── templates/
│   └── index.html      # Web UI
└── static/
    ├── css/style.css   # Dark theme PwC-inspired styling
    └── js/app.js       # Frontend logic (streaming, markdown, image upload)
```
