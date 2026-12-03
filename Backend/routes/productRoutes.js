
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");

const {
    authMiddleware,
    adminMiddleware
} = require("../middleware/authMiddleware");

// ==================================
// GET ALL PRODUCTS (CUSTOMER)
// ==================================

router.get("/", async (req, res) => {
    try {
        const products = await Product.find({
            isActive: true
        });

        res.json(products);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch products"
        });
    }
});

// ==================================
// ADD PRODUCT (ADMIN ONLY)
// ==================================

router.post(
    "/",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const {
                name,
                description,
                price,
                image,
                category,
                stock
            } = req.body;

            if (!name || price === undefined) {
                return res.status(400).json({
                    message: "Product name and price are required"
                });
            }

            const product = await Product.create({
                name,
                description,
                price,
                image,
                category,
                stock: stock ?? 0
            });

            res.status(201).json({
                message: "Product added successfully",
                product
            });

        } catch (error) {
            res.status(400).json({
                message: error.code === 11000
                    ? "Product already exists"
                    : error.message
            });
        }
    }
);

// ==================================
// UPDATE PRODUCT (ADMIN ONLY)
// ==================================

router.put(
    "/:id",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const product = await Product.findByIdAndUpdate(
                req.params.id,
                req.body,
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!product) {
                return res.status(404).json({
                    message: "Product not found"
                });
            }

            res.json({
                message: "Product updated successfully",
                product
            });

        } catch (error) {
            res.status(400).json({
                message: error.message
            });
        }
    }
);

// ==================================
// UPDATE STOCK (ADMIN ONLY)
// ==================================

router.patch(
    "/:id/stock",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const stock = Number(req.body.stock);

            if (
                !Number.isInteger(stock) ||
                stock < 0
            ) {
                return res.status(400).json({
                    message: "Enter a valid stock quantity"
                });
            }

            const product = await Product.findByIdAndUpdate(
                req.params.id,
                { stock },
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!product) {
                return res.status(404).json({
                    message: "Product not found"
                });
            }

            res.json({
                message: "Stock updated successfully",
                product
            });

        } catch (error) {
            res.status(400).json({
                message: error.message
            });
        }
    }
);

// ==================================
// DELETE PRODUCT (ADMIN ONLY)
// ==================================

router.delete(
    "/:id",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const product = await Product.findByIdAndUpdate(
                req.params.id,
                { isActive: false },
                { new: true }
            );

            if (!product) {
                return res.status(404).json({
                    message: "Product not found"
                });
            }

            res.json({
                message: "Product deleted successfully"
            });

        } catch (error) {
            res.status(500).json({
                message: "Failed to delete product"
            });
        }
    }
);

module.exports = router;
