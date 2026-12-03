
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Product = require("./models/Product");

const products = [
    {
        name: "Whey Protein",
        description: "Premium Protein Supplement",
        price: 1999,
        image: "https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=500",
        category: "Whey Protein",
        stock: 20
    },
    {
        name: "Creatine Monohydrate",
        description: "Fitness Supplement",
        price: 899,
        image: "https://images.unsplash.com/photo-1579722821273-0f6c7d44362f?w=500",
        category: "Creatine",
        stock: 20
    },
    {
        name: "Mass Gainer",
        description: "High Calorie Supplement",
        price: 1499,
        image: "https://images.unsplash.com/photo-1622484212850-eb596d769edc?w=500",
        category: "Mass Gainer",
        stock: 20
    },
    {
        name: "Pre Workout",
        description: "Workout Supplement",
        price: 799,
        image: "https://images.unsplash.com/photo-1594498653385-d5172c532c00?w=500",
        category: "Pre Workout",
        stock: 20
    }
];

async function seedProducts() {
    try {
        await connectDB();

        for (const product of products) {
            await Product.updateOne(
                { name: product.name },
                { $setOnInsert: product },
                { upsert: true }
            );
        }

        console.log("All 4 products added successfully!");

    } catch (error) {
        console.error("Product seeding failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

seedProducts();
