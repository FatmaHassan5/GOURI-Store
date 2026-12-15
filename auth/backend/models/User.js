
const mongoose = require("mongoose");

// Define the structure of a User document
const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: [2, "Name must be at least 2 characters"]
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Please enter a valid email"
            ]
        },

        phone: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true,
            validate: {
                validator: function (value) {
                    const digits = value.replace(/\D/g, "");
                    return digits.length >= 10 && digits.length <= 15;
                },
                message: "Please enter a valid phone number"
            }
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [8, "Password must be at least 8 characters"],
            select: false
        }
    },
    {
        timestamps: true
    }
);

// Create the User model
const User = mongoose.model("User", userSchema);

module.exports = User;
