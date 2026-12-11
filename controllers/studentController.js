
const mongoose = require("mongoose");

const Attendance = require("../models/Attendance");
const Assignment = require("../models/Assignment");
const Result = require("../models/Result");

const getDashboard = async (req, res) => {
  try {
    // studentAuth should attach the authenticated student to req.user.
    const user = req.user;

    if (!user || !user.rollNumber) {
      return res.status(401).json({
        message: "Student authentication information is missing.",
      });
    }

    const rollNumber = user.rollNumber;

    const [attendance, assignments, results] = await Promise.all([
      Attendance.find({ rollNumber }).sort({
        semester: 1,
        date: -1,
      }),

      Assignment.find({ rollNumber }).sort({
        semester: 1,
        dueDate: 1,
      }),

      Result.find({ rollNumber }).sort({
        semester: 1,
        subject: 1,
      }),
    ]);

    return res.json({
      student: {
        id: user._id,
        name: user.name,
        email: user.email,
        rollNumber: user.rollNumber,
        registrationNumber: user.registrationNumber,
        course: user.course,
        department: user.department,
      },
      attendance,
      assignments,
      results,
    });
  } catch (error) {
    console.error("Student dashboard error:", error);

    return res.status(500).json({
      message: "Unable to load student dashboard.",
    });
  }
};

const updateAssignmentStatus = async (req, res) => {
  try {
    const user = req.user;

    if (!user || !user.rollNumber) {
      return res.status(401).json({
        message: "Student authentication information is missing.",
      });
    }

    const { status } = req.body;

    // Students can mark work as pending or completed.
    // "Completed" is stored as "Submitted" to remain compatible
    // with the existing Assignment schema.
    const allowedStatuses = {
      Pending: "Assigned",
      Completed: "Submitted",
    };

    if (!Object.prototype.hasOwnProperty.call(allowedStatuses, status)) {
      return res.status(400).json({
        message: "Status must be Pending or Completed.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid assignment ID.",
      });
    }

    // Match both ID and authenticated student's roll number.
    // This prevents one student from changing another student's assignment.
    const assignment = await Assignment.findOneAndUpdate(
      {
        _id: req.params.id,
        rollNumber: user.rollNumber,
      },
      {
        $set: {
          status: allowedStatuses[status],
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found for this student.",
      });
    }

    return res.json({
      assignment,
      message: "Assignment status updated successfully.",
    });
  } catch (error) {
    console.error("Assignment status update error:", error);

    return res.status(500).json({
      message: "Unable to update assignment status.",
    });
  }
};

module.exports = {
  getDashboard,
  updateAssignmentStatus,
};

