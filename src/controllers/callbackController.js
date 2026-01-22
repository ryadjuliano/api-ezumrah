const { Order } = require('../models');

const callbackController = {
    // Handle finish callback (when user completes/cancels payment)
    handleFinish: async (req, res) => {
        try {
            const { order_id, status_code, transaction_status } = req.query;
            
            console.log('📥 Payment finish callback:', {
                order_id,
                status_code,
                transaction_status,
                query: req.query
            });

            // Determine status
            let redirectStatus = 'pending';
            if (status_code === '200' || transaction_status === 'settlement' || transaction_status === 'capture') {
                redirectStatus = 'success';
            } else if (status_code === '201' || transaction_status === 'pending') {
                redirectStatus = 'pending';
            } else {
                redirectStatus = 'failed';
            }

            // Redirect to React Native deep link or show success page
            const deepLink = `ezumrah://payment/finish?orderId=${order_id}&status=${redirectStatus}`;
            
            // Send HTML page that will redirect to app or show message
            res.send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Payment ${redirectStatus === 'success' ? 'Successful' : redirectStatus === 'pending' ? 'Pending' : 'Failed'}</title>
                    <style>
                        body {
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                            margin: 0;
                            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        }
                        .container {
                            text-align: center;
                            background: white;
                            padding: 40px;
                            border-radius: 20px;
                            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
                            max-width: 400px;
                            margin: 20px;
                        }
                        .icon {
                            font-size: 80px;
                            margin-bottom: 20px;
                        }
                        h1 {
                            color: #333;
                            margin-bottom: 10px;
                        }
                        p {
                            color: #666;
                            line-height: 1.6;
                            margin-bottom: 30px;
                        }
                        .order-id {
                            background: #f5f5f5;
                            padding: 15px;
                            border-radius: 10px;
                            margin-bottom: 20px;
                            font-family: monospace;
                            color: #333;
                        }
                        .button {
                            display: inline-block;
                            background: #20A39E;
                            color: white;
                            padding: 15px 30px;
                            border-radius: 10px;
                            text-decoration: none;
                            font-weight: bold;
                            transition: background 0.3s;
                        }
                        .button:hover {
                            background: #1a8a86;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        ${redirectStatus === 'success' ? `
                            <div class="icon">✅</div>
                            <h1>Payment Successful!</h1>
                            <p>Your payment has been processed successfully.</p>
                        ` : redirectStatus === 'pending' ? `
                            <div class="icon">⏳</div>
                            <h1>Payment Pending</h1>
                            <p>Your payment is being processed. Please wait for confirmation.</p>
                        ` : `
                            <div class="icon">❌</div>
                            <h1>Payment Failed</h1>
                            <p>There was an issue processing your payment. Please try again.</p>
                        `}
                        <div class="order-id">Order ID: ${order_id || 'N/A'}</div>
                        <p>You can close this window and return to the app.</p>
                        <a href="${deepLink}" class="button">Return to App</a>
                    </div>
                    <script>
                        // Try to close the window after 3 seconds
                        setTimeout(() => {
                            window.close();
                        }, 3000);
                        
                        // Try to redirect to app deep link
                        setTimeout(() => {
                            window.location.href = '${deepLink}';
                        }, 1000);
                    </script>
                </body>
                </html>
            `);
        } catch (error) {
            console.error('Finish callback error:', error);
            res.status(500).send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <title>Error</title>
                    <style>
                        body {
                            font-family: Arial, sans-serif;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                            margin: 0;
                            background: #f5f5f5;
                        }
                        .container {
                            text-align: center;
                            background: white;
                            padding: 40px;
                            border-radius: 10px;
                            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>❌ Error</h1>
                        <p>An error occurred. Please return to the app.</p>
                    </div>
                </body>
                </html>
            `);
        }
    },

    // Handle error callback
    handleError: async (req, res) => {
        try {
            const { order_id } = req.query;
            
            console.log('❌ Payment error callback:', req.query);

            const deepLink = `ezumrah://payment/error?orderId=${order_id}`;
            
            res.send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Payment Error</title>
                    <style>
                        body {
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                            margin: 0;
                            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
                        }
                        .container {
                            text-align: center;
                            background: white;
                            padding: 40px;
                            border-radius: 20px;
                            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
                            max-width: 400px;
                            margin: 20px;
                        }
                        .icon {
                            font-size: 80px;
                            margin-bottom: 20px;
                        }
                        h1 {
                            color: #F44336;
                            margin-bottom: 10px;
                        }
                        p {
                            color: #666;
                            line-height: 1.6;
                            margin-bottom: 30px;
                        }
                        .button {
                            display: inline-block;
                            background: #F44336;
                            color: white;
                            padding: 15px 30px;
                            border-radius: 10px;
                            text-decoration: none;
                            font-weight: bold;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="icon">❌</div>
                        <h1>Payment Error</h1>
                        <p>There was an error processing your payment.</p>
                        <a href="${deepLink}" class="button">Return to App</a>
                    </div>
                    <script>
                        setTimeout(() => {
                            window.location.href = '${deepLink}';
                        }, 2000);
                    </script>
                </body>
                </html>
            `);
        } catch (error) {
            console.error('Error callback handler error:', error);
            res.status(500).send('Error');
        }
    },

    // Handle pending callback
    handlePending: async (req, res) => {
        try {
            const { order_id } = req.query;
            
            console.log('⏳ Payment pending callback:', req.query);

            const deepLink = `ezumrah://payment/pending?orderId=${order_id}`;
            
            res.send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Payment Pending</title>
                    <style>
                        body {
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                            margin: 0;
                            background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%);
                        }
                        .container {
                            text-align: center;
                            background: white;
                            padding: 40px;
                            border-radius: 20px;
                            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
                            max-width: 400px;
                            margin: 20px;
                        }
                        .icon {
                            font-size: 80px;
                            margin-bottom: 20px;
                        }
                        h1 {
                            color: #FF9800;
                            margin-bottom: 10px;
                        }
                        p {
                            color: #666;
                            line-height: 1.6;
                            margin-bottom: 30px;
                        }
                        .button {
                            display: inline-block;
                            background: #FF9800;
                            color: white;
                            padding: 15px 30px;
                            border-radius: 10px;
                            text-decoration: none;
                            font-weight: bold;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="icon">⏳</div>
                        <h1>Payment Pending</h1>
                        <p>Your payment is being processed. We'll notify you once it's confirmed.</p>
                        <a href="${deepLink}" class="button">Return to App</a>
                    </div>
                    <script>
                        setTimeout(() => {
                            window.location.href = '${deepLink}';
                        }, 2000);
                    </script>
                </body>
                </html>
            `);
        } catch (error) {
            console.error('Pending callback handler error:', error);
            res.status(500).send('Error');
        }
    }
};

module.exports = callbackController;
