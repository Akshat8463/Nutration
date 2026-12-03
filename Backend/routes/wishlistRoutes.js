
const express = require("express");
const router = express.Router();

const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");

const { authMiddleware } =
    require("../middleware/authMiddleware");

// GET MY WISHLIST
router.get("/", authMiddleware, async (req, res) => {
    try {
        const wishlist = await Wishlist.findOne({
            user: req.user._id
        }).populate("products");

        res.json(wishlist || { products: [] });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch wishlist"
        });
    }
});

// ADD PRODUCT TO WISHLIST
router.post("/:productId", authMiddleware, async (req, res) => {
    try {
        const product = await Product.findOne({
            _id: req.params.productId,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const wishlist = await Wishlist.findOneAndUpdate(
            { user: req.user._id },
            { $addToSet: { products: product._id } },
            { new: true, upsert: true }
        ).populate("products");

        res.json({
            message: "Product added to wishlist",
            wishlist
        });

    } catch (error) {
        res.status(400).json({
            message: "Could not add product to wishlist"
        });
    }
});

// REMOVE PRODUCT FROM WISHLIST
router.delete("/:productId", authMiddleware, async (req, res) => {
    try {
        const wishlist = await Wishlist.findOneAndUpdate(
            { user: req.user._id },
            { $pull: { products: req.params.productId } },
            { new: true }
        ).populate("products");

        res.json({
            message: "Product removed from wishlist",
            wishlist: wishlist || { products: [] }
        });

    } catch (error) {
        res.status(400).json({
            message: "Could not remove product"
        });
    }
});

module.exports = router;
