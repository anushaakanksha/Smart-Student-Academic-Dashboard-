const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

async function studentAuth(req, res, next) {
const authorization = req.headers.authorization || "";
const token = authorization.startsWith("Bearer ")
? authorization.slice(7).trim()
: "";

if (!token) {
return res.status(401).json({
message: "Login token missing. Please log in again.",
});
}

try {
const secret = process.env.JWT_SECRET;


if (!secret) {
  console.error("JWT_SECRET is missing in .env");
  return res.status(500).json({
    message: "Server authentication configuration is missing.",
  });
}

const decoded = jwt.verify(token, secret);

if (String(decoded.role || "").trim().toLowerCase() !== "student") {
  return res.status(403).json({
    message: "Student access required.",
  });
}

const userId = decoded.id || decoded._id || decoded.userId;
let user = null;

if (userId && mongoose.isValidObjectId(userId)) {
  user = await User.findById(userId).select("-password");
}

if (!user && decoded.rollNumber) {
  user = await User.findOne({
    rollNumber: decoded.rollNumber,
  }).select("-password");
}

if (!user) {
  return res.status(401).json({
    message: "Student account not found. Please log in again.",
  });
}

if (String(user.role || "").trim().toLowerCase() !== "student") {
  return res.status(403).json({
    message: "This account does not have student access.",
  });
}

req.user = user;
req.studentId = user._id;

return next();


} catch (error) {
console.error("Student authentication error:", error.message);


return res.status(401).json({
  message: "Session invalid or expired. Please log in again.",
});


}
}

module.exports = studentAuth;
