const axios = require('axios');

class ToyyibPayService {
    constructor() {
        this.baseUrl = process.env.TOYYIBPAY_BASE_URL || 'https://toyyibpay.com';
        this.userSecretKey = process.env.TOYYIBPAY_SECRET_KEY;
        this.categoryCode = process.env.TOYYIBPAY_CATEGORY_CODE;
        this.callbackUrl = process.env.TOYYIBPAY_CALLBACK_URL || 'http://localhost:8000/api/v1/callback/toyyibpay';
        this.returnUrl = process.env.TOYYIBPAY_RETURN_URL || 'ezumrah://payment';

        // Validate required credentials
        if (!this.userSecretKey) {
            console.error('⚠️  TOYYIBPAY_SECRET_KEY is not configured in .env');
        }
        if (!this.categoryCode) {
            console.error('⚠️  TOYYIBPAY_CATEGORY_CODE is not configured in .env');
        }

        console.log('🔧 ToyyibPay Service initialized:', {
            baseUrl: this.baseUrl,
            hasSecretKey: !!this.userSecretKey,
            hasCategoryCode: !!this.categoryCode,
            callbackUrl: this.callbackUrl,
            returnUrl: this.returnUrl
        });
    }

    /**
     * Create Category (Run once during setup)
     * @param {string} catname - Category Name
     * @param {string} catdescription - Category Description
     * @returns {Promise<string>} Category Code
     */
    async createCategory(catname, catdescription) {
        try {
            const formData = new FormData();
            formData.append('catname', catname);
            formData.append('catdescription', catdescription);
            formData.append('userSecretKey', this.userSecretKey);

            const response = await axios.post(
                `${this.baseUrl}/index.php/api/createCategory`,
                formData,
                {
                    headers: { 'Content-Type': 'multipart/form-data' }
                }
            );

            console.log('✅ ToyyibPay category created:', response.data);
            return response.data[0].CategoryCode;
        } catch (error) {
            console.error('❌ ToyyibPay create category error:', error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * Create Bill/Invoice for payment
     * @param {Object} billData - Bill details
     * @returns {Promise<Object>} Bill code and payment URL
     */
    async createBill(billData) {
        try {
            const {
                order_id,
                bill_name,
                bill_description,
                amount, // in RM (e.g., 100.50)
                customer_name,
                customer_email,
                customer_phone,
                external_reference_no
            } = billData;

            // Convert amount to cents (toyyibPay expects amount in cents)
            const amountInCents = Math.round(parseFloat(amount) * 100);

            const formData = new URLSearchParams();
            formData.append('userSecretKey', this.userSecretKey);
            formData.append('categoryCode', this.categoryCode);
            formData.append('billName', bill_name || `Order ${order_id}`);
            formData.append('billDescription', bill_description || `Payment for order ${order_id}`);
            formData.append('billPriceSetting', '1'); // 1 = fixed price
            formData.append('billPayorInfo', '1'); // 1 = require payer info
            formData.append('billAmount', amountInCents.toString());
            formData.append('billReturnUrl', this.returnUrl);
            formData.append('billCallbackUrl', this.callbackUrl);
            formData.append('billExternalReferenceNo', external_reference_no || order_id);
            formData.append('billTo', customer_name || 'Customer');
            formData.append('billEmail', customer_email || '');

            // ToyyibPay requires phone number - validate and use default if needed
            let cleanPhone = customer_phone ? customer_phone.trim().replace(/[\s\-\(\)]/g, '') : '';

            // Use default test phone number if empty or invalid
            if (!cleanPhone || cleanPhone.length < 8) {
                cleanPhone = '60123456789'; // Default Malaysian phone for testing
                console.warn(`⚠️  Invalid or missing phone number, using default test number: ${cleanPhone}`);
            }

            formData.append('billPhone', cleanPhone);

            formData.append('billSplitPayment', '0'); // No split payment
            formData.append('billSplitPaymentArgs', '');
            formData.append('billPaymentChannel', '2'); // 0=FPX, 1=Card, 2=Both
            formData.append('billContentEmail', 'Thank you for your purchase!');
            formData.append('billChargeToCustomer', '0'); // Charge to customer
            formData.append('billExpiryDays', '3'); // Bill expires in 3 days

            console.log('📤 Creating ToyyibPay bill:', {
                order_id,
                amount: amountInCents,
                customer_email
            });

            const response = await axios.post(
                `${this.baseUrl}/index.php/api/createBill`,
                formData,
                {
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
                }
            );

            console.log('📥 ToyyibPay raw response:', JSON.stringify(response.data, null, 2));

            // Handle different response structures
            let billCode;

            // Case 1: Response is an array with BillCode
            if (Array.isArray(response.data) && response.data.length > 0 && response.data[0].BillCode) {
                billCode = response.data[0].BillCode;
            }
            // Case 2: Response is an object with BillCode
            else if (response.data.BillCode) {
                billCode = response.data.BillCode;
            }
            // Case 3: Response is an array with objects containing error
            else if (Array.isArray(response.data) && response.data.length > 0) {
                const errorMsg = response.data[0];
                throw new Error(`ToyyibPay API Error: ${JSON.stringify(errorMsg)}`);
            }
            // Case 4: Unknown structure
            else {
                throw new Error(`Unexpected ToyyibPay response structure: ${JSON.stringify(response.data)}`);
            }

            const paymentUrl = `${this.baseUrl}/${billCode}`;

            console.log('✅ ToyyibPay bill created:', {
                billCode,
                paymentUrl
            });

            return {
                bill_code: billCode,
                payment_url: paymentUrl,
                amount: amount,
                amount_cents: amountInCents
            };
        } catch (error) {
            console.error('❌ ToyyibPay create bill error:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });

            // Provide more helpful error message
            if (error.message.includes('ToyyibPay API Error')) {
                throw error;
            } else if (error.response?.data) {
                throw new Error(`Failed to create payment bill: ${JSON.stringify(error.response.data)}`);
            } else {
                throw new Error(`Failed to create payment bill: ${error.message}`);
            }
        }
    }

    /**
     * Get Bill Transactions / Check Payment Status
     * @param {string} billCode - Bill Code
     * @param {string} billpaymentStatus - Payment status (1=success, 2=pending, 3=failed)
     * @returns {Promise<Array>} Transaction details
     */
    async getBillTransactions(billCode, billpaymentStatus = null) {
        try {
            const formData = new URLSearchParams();
            formData.append('billCode', billCode);
            if (billpaymentStatus) {
                formData.append('billpaymentStatus', billpaymentStatus);
            }

            const response = await axios.post(
                `${this.baseUrl}/index.php/api/getBillTransactions`,
                formData,
                {
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
                }
            );

            return response.data;
        } catch (error) {
            console.error('❌ ToyyibPay get transactions error:', error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * Check single transaction status
     * @param {string} billCode - Bill Code
     * @returns {Promise<Object>} Transaction status
     */
    async checkTransactionStatus(billCode) {
        try {
            const transactions = await this.getBillTransactions(billCode);

            if (!transactions || transactions.length === 0) {
                return {
                    status: 'pending',
                    payment_status: '4', // Pending
                    message: 'No payment transaction found'
                };
            }

            // Get the latest transaction
            const latestTransaction = transactions[0];

            return {
                status: this.mapPaymentStatus(latestTransaction.billpaymentStatus),
                payment_status: latestTransaction.billpaymentStatus,
                transaction_date: latestTransaction.billPaymentDate,
                payment_channel: latestTransaction.billpaymentChannel,
                amount: latestTransaction.billpaymentAmount,
                invoice_no: latestTransaction.billpaymentInvoiceNo,
                settlement_status: latestTransaction.billpaymentSettlement,
                settlement_date: latestTransaction.billpaymentSettlementDate,
                reference_no: latestTransaction.billExternalReferenceNo
            };
        } catch (error) {
            console.error('❌ ToyyibPay check status error:', error.message);
            throw error;
        }
    }

    /**
     * Inactive/Cancel Bill
     * @param {string} billCode - Bill Code
     * @returns {Promise<Object>} Result
     */
    async inactiveBill(billCode) {
        try {
            const formData = new URLSearchParams();
            formData.append('secretKey', this.userSecretKey);
            formData.append('billCode', billCode);

            const response = await axios.post(
                `${this.baseUrl}/index.php/api/inactiveBill`,
                formData,
                {
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
                }
            );

            return response.data;
        } catch (error) {
            console.error('❌ ToyyibPay inactive bill error:', error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * Handle ToyyibPay Callback
     * @param {Object} callbackData - Callback data from toyyibPay
     * @returns {Promise<Object>} Processed callback data
     */
    async handleCallback(callbackData) {
        try {
            // Handle both form data and JSON formats
            const data = callbackData;
            
            const {
                refno,           // Payment reference no
                status,          // 1=success, 2=pending, 3=fail
                reason,          // Reason for status
                billcode,        // Bill code
                billCode,        // Alternative field name
                order_id,        // External reference no
                orderId,         // Alternative field name
                orderid,         // Alternative field name
                amount,          // Payment amount
                transaction_time, // Transaction datetime
                transactionTime  // Alternative field name
            } = data;

            // Normalize field names (handle different formats)
            const normalizedOrderId = order_id || orderId || orderid;
            const normalizedBillCode = billcode || billCode;
            const normalizedTransactionTime = transaction_time || transactionTime;

            console.log('📥 ToyyibPay callback data received:', {
                refno,
                status,
                order_id: normalizedOrderId,
                billcode: normalizedBillCode,
                amount,
                transaction_time: normalizedTransactionTime,
                reason
            });

            // Validate required fields
            if (!normalizedOrderId) {
                throw new Error('Order ID is missing from callback data');
            }

            if (status === undefined || status === null) {
                throw new Error('Status is missing from callback data');
            }

            // Map toyyibPay status to our system
            const paymentStatus = this.mapPaymentStatus(String(status));

            const processedData = {
                order_id: normalizedOrderId,
                payment_status: paymentStatus,
                transaction_id: refno || null,
                bill_code: normalizedBillCode || null,
                amount: amount ? parseFloat(amount) : null,
                transaction_time: normalizedTransactionTime || new Date().toISOString(),
                status_code: String(status),
                reason: reason || null,
                payment_method: 'toyyibpay'
            };

            console.log('✅ Processed callback data:', processedData);

            return processedData;
        } catch (error) {
            console.error('❌ ToyyibPay handle callback error:', error);
            console.error('Callback data received:', callbackData);
            throw error;
        }
    }

    /**
     * Map toyyibPay payment status to our system status
     * @param {string} toyyibPayStatus - toyyibPay status code (1,2,3,4)
     * @returns {string} Mapped status
     */
    mapPaymentStatus(toyyibPayStatus) {
        const statusMap = {
            '1': 'paid',      // Success
            '2': 'pending',   // Pending
            '3': 'failed',    // Failed
            '4': 'pending'    // Pending (default)
        };

        return statusMap[toyyibPayStatus] || 'pending';
    }

    /**
     * Format amount for display (cents to RM)
     * @param {number} amountInCents - Amount in cents
     * @returns {string} Formatted amount (e.g., "RM 100.50")
     */
    formatAmount(amountInCents) {
        const amountInRM = (parseInt(amountInCents) / 100).toFixed(2);
        return `RM ${amountInRM}`;
    }

    /**
     * Parse amount from RM to cents
     * @param {number} amountInRM - Amount in RM
     * @returns {number} Amount in cents
     */
    parseAmount(amountInRM) {
        return Math.round(parseFloat(amountInRM) * 100);
    }

    /**
     * Get Bank List from ToyyibPay
     * @returns {Promise<Array>} List of available banks
     */
    async getBank() {
        try {
            const formData = new URLSearchParams();
            formData.append('userSecretKey', this.userSecretKey);

            console.log('📥 Getting bank list from ToyyibPay...');

            const response = await axios.post(
                `${this.baseUrl}/index.php/api/getBank`,
                formData,
                {
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
                }
            );

            console.log('✅ Bank list retrieved:', {
                count: Array.isArray(response.data) ? response.data.length : 0
            });

            return response.data;
        } catch (error) {
            console.error('❌ ToyyibPay get bank error:', error.response?.data || error.message);
            throw error;
        }
    }
}

module.exports = new ToyyibPayService();
