
const express = require("express");
const router = express.Router();

const Order = require("../models/order");
const Product = require("../models/Product");

const {
    authMiddleware,
    adminMiddleware
} = require("../middleware/authMiddleware");

// ==================================
// PLACE NEW ORDER
// ==================================

router.post("/", authMiddleware, async (req, res) => {
    let updatedProducts = [];

    try {
        const {
            products,
            customerName,
            phone,
            address,
            city,
            pincode,
            payment
        } = req.body;

        if (
            !Array.isArray(products) ||
            products.length === 0 ||
            !customerName ||
            !phone ||
            !address ||
            !city ||
            !pincode
        ) {
            return res.status(400).json({
                message: "Please provide all order details"
            });
        }

        // Combine duplicate product IDs
        const quantities = new Map();

        for (const item of products) {
            const id = String(item.productId || "");
            const quantity = Number(item.quantity);

            if (!/^[a-fA-F0-9]{24}$/.test(id) ||
                !Number.isInteger(quantity) ||
                quantity < 1) {
                return res.status(400).json({
                    message: "Invalid product or quantity"
                });
            }

            quantities.set(
                id,
                (quantities.get(id) || 0) + quantity
            );
        }

        const orderItems = [];
        let total = 0;

        for (const [productId, quantity] of quantities) {
            // Decrease stock only if enough stock is available
            const product = await Product.findOneAndUpdate(
                {
                    _id: productId,
                    isActive: true,
                    stock: { $gte: quantity }
                },
                {
                    $inc: { stock: -quantity }
                },
                {
                    new: true
                }
            );

            if (!product) {
                throw new Error(
                    "Product not found or insufficient stock"
                );
            }

            updatedProducts.push({
                productId,
                quantity
            });

            orderItems.push({
                product: product._id,
                name: product.name,
                price: product.price,
                quantity
            });

            total += product.price * quantity;
        }

        const order = await Order.create({
            user: req.user._id,
            orderId: "FN-" + Date.now(),
            products: orderItems,
            total,
            customerName,
            phone,
            address,
            city,
            pincode,
            payment: payment || "Cash on Delivery"
        });

        res.status(201).json({
            message: "Order placed successfully",
            order
        });

    } catch (error) {
        // Restore stock if order creation fails
        for (const item of updatedProducts) {
            await Product.updateOne(
                { _id: item.productId },
                { $inc: { stock: item.quantity } }
            );
        }

        res.status(400).json({
            message: error.message || "Order placement failed"
        });
    }
});

// ==================================
// MY ORDERS (CUSTOMER)
// ==================================

router.get("/my-orders", authMiddleware, async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        res.json(orders);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch your orders"
        });
    }
});

// ==================================
// ALL ORDERS (ADMIN ONLY)
// ==================================

router.get(
    "/all",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const orders = await Order.find()
                .populate("user", "name email")
                .sort({ createdAt: -1 });

            res.json(orders);

        } catch (error) {
            res.status(500).json({
                message: "Failed to fetch all orders"
            });
        }
    }
);

// ==================================
// UPDATE ORDER STATUS (ADMIN ONLY)
// ==================================

router.patch(
    "/:id/status",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const allowedStatuses = [
                "Pending",
                "Confirmed",
                "Shipped",
                "Delivered",
                "Cancelled"
            ];

            const { status } = req.body;

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid order status"
                });
            }

            const order = await Order.findByIdAndUpdate(
                req.params.id,
                { status },
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!order) {
                return res.status(404).json({
                    message: "Order not found"
                });
            }

            res.json({
                message: "Order status updated successfully",
                order
            });

        } catch (error) {
            res.status(400).json({
                message: error.message
            });
        }
    }
);

module.exports = router;
