const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
require("dotenv").config();

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/SmartStudent";

async function resetAdmin() {
  try {
    await mongoose.connect(MONGO_URI);

    const hashedPassword = await bcrypt.hash("ADMIN@123", 10);

    const admin = await User.findOneAndUpdate(
      { email: "admin@smartstudent.com" },
      {
        $set: {
          rollNumber: "ADMIN001",
          password: hashedPassword,
          role: "admin",
        },
      },
      { new: true, runValidators: true }
    );

    if (!admin) {
      console.log("Admin account nahi mila.");
    } else {
      console.log("Admin login ready: ADMIN001 / ADMIN@123");
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error(error);
    await mongoose.disconnect();
  }
}

resetAdmin();