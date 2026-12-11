const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// REGISTER STUDENT
const register = async (req, res) => {
  try {
    const { name, rollNumber, registrationNumber, course, department, email, password } = req.body;

    if (!name || !rollNumber || !registrationNumber || !course || !department || !email || !password) {
      return res.status(400).json({
        message: "Please complete all required student details",
      });
    }

    const normalizedRoll = rollNumber.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ $or: [{ rollNumber: normalizedRoll }, { email: normalizedEmail }] });

    if (existingUser) {
      return res.status(400).json({
        message: existingUser.rollNumber === normalizedRoll ? "That roll number is already registered" : "That email is already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Public registration always creates a student account.
    const user = await User.create({
      name: name.trim(),
      rollNumber: normalizedRoll,
      registrationNumber: registrationNumber.trim(),
      course: course.trim(),
      department: department.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "student",
    });

    return res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        rollNumber: user.rollNumber,
        registrationNumber: user.registrationNumber,
        course: user.course,
        department: user.department,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};

// LOGIN BY ROLL NUMBER
const login = async (req, res) => {
  try {
    const { rollNumber, password } = req.body;

    if (!rollNumber || !password) {
      return res.status(400).json({
        message: "Roll number and password are required",
      });
    }

    const user = await User.findOne({
      rollNumber: rollNumber.trim(),
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid roll number or password",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid roll number or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "Server login configuration is incomplete: JWT_SECRET is missing" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        rollNumber: user.rollNumber,
        registrationNumber: user.registrationNumber,
        course: user.course,
        department: user.department,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = { register, login };
