require("dotenv").config();

const nodemailer = require("nodemailer");
// HAARAV EMAIL CONFIGURATION

const transporter = nodemailer.createTransport({
    service: "gmail",

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const products = [
    {
        id: 1,
        name: "Premium Sneakers",
        price: 2499,
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600"
    },
    {
        id: 2,
        name: "Wireless Headphones",
        price: 3999,
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600"
    },
    {
        id: 3,
        name: "Classic Watch",
        price: 5499,
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"
    },
    {
        id: 4,
        name: "Premium Backpack",
        price: 1899,
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600"
    }
];

let orders = [];

// HOME API

app.get("/", (req, res) => {
    res.send("HAARAV Backend Connected Successfully!");
});

// GET PRODUCTS

app.get("/api/products", (req, res) => {
    res.json(products);
});

// PLACE ORDER + SEND EMAIL

app.post("/api/orders", async (req, res) => {

   const {
    customerName,
    email,
    phone,
    address,
    city,
    state,
    pincode,
    items
} = req.body;

    if (
    !customerName ||
    !email ||
    !phone ||
    !address ||
    !city ||
    !state ||
    !pincode ||
    !/^[0-9]{10}$/.test(phone) ||
    !/^[0-9]{6}$/.test(pincode) ||
    !Array.isArray(items) ||
    items.length === 0
) {
        return res.status(400).json({
            success: false,
            message: "Please provide valid order details."
        });
    }

    const orderItems = [];

    for (const item of items) {

        const product = products.find(p => p.id === Number(item.id));
        const quantity = Number(item.quantity);

        if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
            return res.status(400).json({
                success: false,
                message: "Invalid product or quantity."
            });
        }

        orderItems.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity
        });
    }

    const total = orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    const order = {
    id: Date.now(),
    customerName,
    email,
    phone,
    address,
    city,
    state,
    pincode,
    items: orderItems,
    total,
    status: "Pending"
};

    orders.push(order);

    const productDetails = orderItems.map(item =>
        `${item.name} - Quantity: ${item.quantity} - ₹${item.price * item.quantity}`
    ).join("\n");

    let emailSent = false;

    try {

        // CUSTOMER CONFIRMATION EMAIL

        await transporter.sendMail({

            from: process.env.EMAIL_USER,

            to: email,

            subject: "HAARAV - Order Confirmation",

            text: `
Hello ${customerName},

Thank you for shopping with HAARAV!

Your order has been successfully placed.

ORDER ID: ${order.id}

ORDER DETAILS:

${productDetails}

TOTAL AMOUNT: ₹${total}

DELIVERY DETAILS:

Name: ${customerName}
Phone: ${phone}
Address: ${address}
City: ${city}
State: ${state}
PIN Code: ${pincode}

ORDER STATUS: Pending

Thank you for choosing HAARAV!

HAARAV Team
            `

        });

        emailSent = true;

        // BUSINESS NOTIFICATION EMAIL

        await transporter.sendMail({

            from: process.env.EMAIL_USER,

            to: process.env.EMAIL_USER,

            subject: "HAARAV - New Order Received",

            text: `
A NEW ORDER HAS BEEN RECEIVED!

CUSTOMER DETAILS

Name: ${customerName}
Email: ${email}
Phone: ${phone}

DELIVERY ADDRESS

Address: ${address}
City: ${city}
State: ${state}
PIN Code: ${pincode}

ORDER DETAILS

Order ID: ${order.id}

${productDetails}

Total Amount: ₹${total}

Status: Pending

HAARAV ADMIN NOTIFICATION
`
            

        });

        console.log("Order confirmation email sent!");

    } catch (error) {

        console.error("Email sending failed:", error);

    }

    res.status(201).json({

        success: true,

        message: "Order placed successfully!",

        emailSent,

        order

    });

});
// HAARAV COMMUNITY NEWSLETTER SUBSCRIPTION

app.post("/api/subscribe", async (req, res) => {

    const email = String(req.body?.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid email address."
        });
    }

    try {

        const mailInfo = await transporter.sendMail({

    from: process.env.EMAIL_USER,

    to: process.env.EMAIL_USER,

    subject: "HAARAV - New Community Subscriber",

    text: `A NEW PERSON HAS JOINED THE HAARAV COMMUNITY!

Subscriber Email: ${email}

HAARAV COMMUNITY NOTIFICATION`

});

console.log("NEWSLETTER EMAIL RESULT:", {
    messageId: mailInfo.messageId,
    accepted: mailInfo.accepted,
    rejected: mailInfo.rejected
});

        return res.status(200).json({
            success: true,
            message: "Successfully joined the HAARAV community."
        });

    } catch (error) {

        console.error("Newsletter notification email failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to complete your subscription. Please try again."
        });

    }

});

// VIEW ORDERS

app.get("/api/orders", (req, res) => {
    res.json(orders);
});

// START SERVER

const PORT = process.env.PORT || 5000;

if (require.main === module) {
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`HAARAV Backend running on port ${PORT}`);
    });
}

module.exports = app;
