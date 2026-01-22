# 🔧 ToyyibPay Setup & Troubleshooting

## ❌ Error: Cannot read properties of undefined (reading 'BillCode')

This error means the ToyyibPay API response is not returning the expected data structure.

## 🔍 Common Causes

1. **Invalid Secret Key** - Wrong or expired secret key
2. **Invalid Category Code** - Category doesn't exist or is inactive
3. **Account Not Verified** - ToyyibPay account needs verification
4. **API Endpoint Issue** - Using wrong URL (sandbox vs production)
5. **Missing Configuration** - Environment variables not set

## ✅ Fix Steps

### Step 1: Check Configuration

Run the test script to diagnose:

```bash
cd /Users/sociolla/Documents/Iamindonesia/api-ezumrah
node test-toyyibpay.js
```

This will:
- ✅ Check if credentials are configured
- ✅ Test creating a bill
- ✅ Show the actual API response
- ✅ Identify the issue

### Step 2: Verify .env File

Open `.env` and check:

```bash
# ToyyibPay Configuration
TOYYIBPAY_BASE_URL=https://toyyibpay.com
TOYYIBPAY_SECRET_KEY=your-secret-key-here
TOYYIBPAY_CATEGORY_CODE=your-category-code-here
TOYYIBPAY_CALLBACK_URL=https://your-domain.com/api/v1/callback/toyyibpay
TOYYIBPAY_RETURN_URL=ezumrah://payment
```

**Important:**
- Don't use quotes around values
- No spaces around `=`
- Replace placeholders with actual values

### Step 3: Get ToyyibPay Credentials

#### A. Sign Up / Login

1. Go to https://toyyibpay.com
2. Sign up or login
3. Complete verification (if required)

#### B. Get Secret Key

1. Go to **Settings** → **Account Info**
2. Copy your **User Secret Key**
3. Add to `.env`:
   ```
   TOYYIBPAY_SECRET_KEY=xyz123abc456...
   ```

#### C. Create Category

1. Go to **Package** → **Create Package**
2. Fill in:
   - **Package Name:** ezumrah Services
   - **Description:** Umrah services payment
   - **Status:** Active
3. Click **Create**
4. Copy the **Category Code**
5. Add to `.env`:
   ```
   TOYYIBPAY_CATEGORY_CODE=abc123xyz
   ```

### Step 4: Test Configuration

```bash
cd api-ezumrah
node test-toyyibpay.js
```

**Expected Output:**
```
✅ Configuration Check: All OK
✅ Bill created successfully
   Bill Code: abc123xyz
   Payment URL: https://toyyibpay.com/abc123xyz
```

### Step 5: Restart API

```bash
cd api-ezumrah
npm start
```

## 🧪 Manual Test

You can also test using cURL:

```bash
curl -X POST https://toyyibpay.com/index.php/api/createBill \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "userSecretKey=YOUR_SECRET_KEY" \
  -d "categoryCode=YOUR_CATEGORY_CODE" \
  -d "billName=Test Bill" \
  -d "billDescription=Testing" \
  -d "billPriceSetting=1" \
  -d "billPayorInfo=1" \
  -d "billAmount=1000" \
  -d "billReturnUrl=ezumrah://payment" \
  -d "billCallbackUrl=https://yoursite.com/callback" \
  -d "billExternalReferenceNo=TEST123" \
  -d "billTo=Test User" \
  -d "billEmail=test@example.com" \
  -d "billPhone=0123456789" \
  -d "billSplitPayment=0" \
  -d "billPaymentChannel=2" \
  -d "billChargeToCustomer=0"
```

## 📋 Response Types

### ✅ Success Response

```json
[
  {
    "BillCode": "abc123xyz"
  }
]
```

### ❌ Error Responses

**Invalid Secret Key:**
```json
[
  {
    "error": "Invalid Secret Key"
  }
]
```

**Invalid Category:**
```json
[
  {
    "error": "Invalid Category Code"
  }
]
```

**Missing Required Field:**
```json
[
  {
    "error": "billAmount is required"
  }
]
```

## 🔧 Updated Code Features

The updated `toyyibPayService.js` now:

1. ✅ **Logs raw response** - See exactly what ToyyibPay returns
2. ✅ **Handles multiple response structures** - Array or object
3. ✅ **Better error messages** - Shows actual API errors
4. ✅ **Validates configuration** - Checks credentials on startup
5. ✅ **Debug logging** - Detailed logs for troubleshooting

## 🚨 Common Issues

### Issue 1: "Invalid Secret Key"

**Solution:**
1. Login to ToyyibPay dashboard
2. Go to Settings → Account Info
3. Click "Regenerate Secret Key"
4. Copy new key to `.env`
5. Restart API

### Issue 2: "Invalid Category Code"

**Solution:**
1. Go to Package section
2. Check if category exists and is active
3. Copy the correct Category Code
4. Update `.env`
5. Restart API

### Issue 3: "Account Not Verified"

**Solution:**
1. Check email for verification link
2. Complete KYC if required
3. Contact ToyyibPay support

### Issue 4: Empty Response / Timeout

**Solution:**
1. Check internet connection
2. Verify ToyyibPay service is up
3. Try sandbox URL first: `https://dev.toyyibpay.com`

## 📊 Sandbox vs Production

### Development (Sandbox)

```bash
TOYYIBPAY_BASE_URL=https://dev.toyyibpay.com
```

- Use for testing
- No real money
- Separate credentials

### Production

```bash
TOYYIBPAY_BASE_URL=https://toyyibpay.com
```

- Real payments
- Live credentials
- Business verification required

## 🎯 Quick Checklist

Before testing payment:

- [ ] ToyyibPay account created and verified
- [ ] Secret Key copied to `.env`
- [ ] Category created and active
- [ ] Category Code copied to `.env`
- [ ] Callback URL is publicly accessible
- [ ] Test script passes (`node test-toyyibpay.js`)
- [ ] API server restarted
- [ ] Database recreated with payment_reference field

## 📱 App Testing

After fixing backend:

1. **Clear app data** - Uninstall/reinstall or clear cache
2. **Login fresh** - Use a registered account
3. **Create booking** - Select service and fill details
4. **Pay** - Click payment button
5. **Check logs** - Monitor API console for errors
6. **Verify payment** - Check ToyyibPay dashboard

## 📞 Support

If still having issues:

1. **Check logs:** API console output
2. **Run test:** `node test-toyyibpay.js`
3. **Share error:** Copy the exact error message
4. **Check dashboard:** Login to ToyyibPay and verify settings

## 🔗 Resources

- ToyyibPay Dashboard: https://toyyibpay.com
- API Documentation: https://toyyibpay.com/apireference
- Support: support@toyyibpay.com

---

**Next:** Run `node test-toyyibpay.js` to diagnose your setup! 🚀
