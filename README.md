# AyurvaPro Admin Dashboard

## 🚀 Running the Application

Run each app from its own project directory:

### **1. Start the backend**
```bash
cd Ayurva_backend
npm start
```

### **2. Start the admin dashboard**
```bash
cd Ayurva_admin
npm run dev
```

Vite prints the actual local admin URL in the terminal. The local API default is `http://localhost:5000/api`, matching the backend's configured port in this workspace. On `admin.ayuvapro.com`, the API default is `https://ayuvapro.com/api`; other deployed admin domains default to their own `/api` path. Set `VITE_API_URL` if the backend is hosted at another address. Do not copy production credentials into local files.

Admin identities must be provisioned through the organization's approved secure bootstrap process. Do not promote an account through a public registration endpoint or use sample/default credentials. Sign in with the registered email or phone and password. On first sign-in, the login page displays an authenticator QR code; confirm its six-digit code before the dashboard opens. Later sign-ins require a fresh authenticator code. The backend must have `KYC_ENCRYPTION_KEY` configured to store MFA secrets securely. Privileged affiliate and finance operations also require an MFA-verified session and the corresponding backend role.

## Affiliate package catalogue

Open **Affiliate Packages** to create package drafts from active product catalogue entries. Review and activate a version only after its business/compliance approval is documented.

## Affiliate programme operations

1. **Affiliate Programme**: enter an approved policy into a versioned draft, record the real approval references, then activate it. Enable customer enrollment only when the programme and its published documents are ready.
2. **Affiliate Packages**: create and activate approved product package versions.
3. **Affiliate Commission Rules**: finance-authorized staff create and activate approved commission rules after an active policy exists.
4. **Affiliate Reviews**: authorized affiliate managers document risk decisions. Clearing risk does not replace payment, verified phone, current consent, or eligibility checks.
5. **Affiliate KYC & Payouts**: finance-authorized staff review KYC documents and payout destinations, approve eligible commission transitions, and move payouts through request review, processing, and recorded settlement. Confirm a bank/provider reference before marking a payout paid; this dashboard records the transfer outcome and does not send money.

The server checks required configuration and that an approval reference is present; it does not independently verify external legal/finance approvals. Use genuine approval references and do not invent policy values.

## Separate MLM operations

Use **MLM Payments** to review captured MLM package payments and **MLM KYC** to review MLM member identity applications. MLM registration, member codes, payments and dashboard are separate from affiliate enrollment, Affiliate IDs, packages, and reviews.

## 🔧 Troubleshooting

### **Backend not starting?**
```bash
cd Ayurva_backend
npm start
```

### **Frontend not starting?**
```bash
cd Ayurva_admin
npm run dev
```

### **Login failing?**
1. Make sure the backend is running.
2. Check that the admin app points to the correct backend API:
   ```
   VITE_API_URL=http://localhost:5000/api
   ```
3. Complete the authenticator MFA challenge/setup.
4. For a `403`, verify the required role and MFA session with the system administrator. A general admin login does not necessarily grant every finance/affiliate role.
