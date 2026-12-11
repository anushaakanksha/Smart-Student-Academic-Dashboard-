
const express = require("express");

const studentAuth = require("../middleware/studentAuth");
const {
  getDashboard,
  updateAssignmentStatus,
} = require("../controllers/studentController");

const router = express.Router();

router.get("/dashboard", studentAuth, getDashboard);

// Student can update the status of their own assignment.
router.patch(
  "/assignments/:id/status",
  studentAuth,
  updateAssignmentStatus
);

module.exports = router;

