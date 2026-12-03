
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.send("Fluke Nutrition Backend is Running!");
});

// AUTH ROUTES
app.use("/api/auth", require("./routes/authRoutes"));

// PRODUCT ROUTES
app.use("/api/products", require("./routes/productRoutes"));

// ORDER ROUTES
app.use("/api/orders", require("./routes/orderRoutes"));

// WISHLIST ROUTES
app.use("/api/wishlist", require("./routes/wishlistRoutes"));

// Start server
const startServer = async () => {
    try {
        await connectDB();

        app.listen(process.env.PORT || 5000, () => {
            console.log("Server running on port 5000");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
