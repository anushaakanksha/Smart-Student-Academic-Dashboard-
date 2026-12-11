
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Attendance = require("../models/Attendance");
const Assignment = require("../models/Assignment");
const Result = require("../models/Result");

const clean = (value) =>
  typeof value === "string" ? value.trim() : value;

const validSemester = (semester) => {
  const number = Number(semester);
  return Number.isInteger(number) && number >= 1 && number <= 8;
};

const findStudentProfile = async (rollNumber) =>
  User.findOne({
    role: "student",
    rollNumber: clean(rollNumber),
  }).select(
    "name rollNumber registrationNumber course department"
  );

// ===============================
// LIST STUDENTS
// ===============================
const listStudents = async (req, res) => {
  try {
    const students = await User.find({ role: "student" })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.json({ students });
  } catch (error) {
    console.error("List students error:", error);
    return res.status(500).json({
      message: "Unable to load students.",
    });
  }
};

// ===============================
// ADD STUDENT
// ===============================
const addStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      rollNumber,
      registrationNumber,
      course,
      department,
      password,
    } = req.body;

    if (
      ![
        name,
        email,
        rollNumber,
        registrationNumber,
        course,
        department,
        password,
      ].every((value) => clean(value))
    ) {
      return res.status(400).json({
        message: "Please fill in all student details and login credentials.",
      });
    }

    const normalizedRoll = clean(rollNumber);
    const normalizedEmail = clean(email).toLowerCase();

    const duplicate = await User.findOne({
      $or: [
        { rollNumber: normalizedRoll },
        { email: normalizedEmail },
      ],
    });

    if (duplicate) {
      return res.status(409).json({
        message:
          duplicate.rollNumber === normalizedRoll
            ? "That roll number already exists."
            : "That email is already registered.",
      });
    }

    const student = await User.create({
      name: clean(name),
      email: normalizedEmail,
      rollNumber: normalizedRoll,
      registrationNumber: clean(registrationNumber),
      course: clean(course),
      department: clean(department),
      password: await bcrypt.hash(password, 10),
      role: "student",
    });

    const result = student.toObject();
    delete result.password;

    return res.status(201).json({
      student: result,
      message: "Student added successfully.",
    });
  } catch (error) {
    console.error("Add student error:", error);

    return res.status(500).json({
      message: "Unable to add student.",
    });
  }
};

// ===============================
// UPDATE STUDENT
// ===============================
const updateStudent = async (req, res) => {
  try {
    const {
      name,
      registrationNumber,
      course,
      department,
    } = req.body;

    if (
      ![name, registrationNumber, course, department].every(
        (value) => clean(value)
      )
    ) {
      return res.status(400).json({
        message:
          "Name, registration number, course and department are required.",
      });
    }

    const student = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "student",
      },
      {
        $set: {
          name: clean(name),
          registrationNumber: clean(registrationNumber),
          course: clean(course),
          department: clean(department),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!student) {
      return res.status(404).json({
        message: "Student account not found.",
      });
    }

    return res.json({
      student,
      message: "Student profile updated successfully.",
    });
  } catch (error) {
    console.error("Update student error:", error);

    return res.status(500).json({
      message: "Unable to update student.",
    });
  }
};

// ===============================
// GET ATTENDANCE
// Optional filters: rollNumber, semester
// ===============================
const getAttendance = async (req, res) => {
  try {
    const filter = {};

    if (req.query.rollNumber) {
      filter.rollNumber = clean(req.query.rollNumber);
    }

    if (req.query.semester) {
      if (!validSemester(req.query.semester)) {
        return res.status(400).json({
          message: "Semester must be between 1 and 8.",
        });
      }

      filter.semester = Number(req.query.semester);
    }

    const attendance = await Attendance.find(filter).sort({
      date: -1,
      createdAt: -1,
    });

    return res.json({ attendance });
  } catch (error) {
    console.error("Get attendance error:", error);

    return res.status(500).json({
      message: "Unable to load attendance.",
    });
  }
};

// ===============================
// ADD ATTENDANCE
// ===============================
const addAttendance = async (req, res) => {
  try {
    const {
      rollNumber,
      semester,
      date,
      status,
      notes,
    } = req.body;

    if (
      !clean(rollNumber) ||
      semester === undefined ||
      semester === null ||
      semester === "" ||
      !clean(date) ||
      !clean(status)
    ) {
      return res.status(400).json({
        message: "Roll number, semester, date and status are required.",
      });
    }

    if (!validSemester(semester)) {
      return res.status(400).json({
        message: "Semester must be between 1 and 8.",
      });
    }

    if (!["Present", "Absent", "Late"].includes(status)) {
      return res.status(400).json({
        message: "Invalid attendance status.",
      });
    }

    const student = await findStudentProfile(rollNumber);

    if (!student) {
      return res.status(404).json({
        message:
          "Student roll number not found. Add/register the student first.",
      });
    }

    const record = await Attendance.create({
      rollNumber: student.rollNumber,
      studentName: student.name,
      registrationNumber: student.registrationNumber,
      course: student.course,
      department: student.department,
      semester: Number(semester),
      date,
      status,
      notes: clean(notes) || "",
    });

    return res.status(201).json({
      attendance: record,
      message: "Attendance saved successfully.",
    });
  } catch (error) {
    console.error("Add attendance error:", error);

    return res.status(500).json({
      message: "Unable to save attendance.",
      error: error.message,
    });
  }
};

// ===============================
// GET ASSIGNMENTS
// Optional filters: rollNumber, semester
// ===============================
const getAssignments = async (req, res) => {
  try {
    const filter = {};

    if (req.query.rollNumber) {
      filter.rollNumber = clean(req.query.rollNumber);
    }

    if (req.query.semester) {
      if (!validSemester(req.query.semester)) {
        return res.status(400).json({
          message: "Semester must be between 1 and 8.",
        });
      }

      filter.semester = Number(req.query.semester);
    }

    const assignments = await Assignment.find(filter).sort({
      dueDate: 1,
      createdAt: -1,
    });

    return res.json({ assignments });
  } catch (error) {
    console.error("Get assignments error:", error);

    return res.status(500).json({
      message: "Unable to load assignments.",
    });
  }
};

// ===============================
// ADD ASSIGNMENT
// ===============================
const addAssignment = async (req, res) => {
  try {
    const {
      title,
      rollNumber,
      semester,
      dueDate,
      status,
      description,
    } = req.body;

    if (
      !clean(title) ||
      !clean(rollNumber) ||
      semester === undefined ||
      semester === null ||
      semester === "" ||
      !clean(dueDate)
    ) {
      return res.status(400).json({
        message:
          "Title, roll number, semester and due date are required.",
      });
    }

    if (!validSemester(semester)) {
      return res.status(400).json({
        message: "Semester must be between 1 and 8.",
      });
    }

    const allowedStatuses = ["Assigned", "Submitted", "Reviewed"];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid assignment status.",
      });
    }

    const student = await findStudentProfile(rollNumber);

    if (!student) {
      return res.status(404).json({
        message:
          "Student roll number not found. Add/register the student first.",
      });
    }

    const record = await Assignment.create({
      title: clean(title),
      rollNumber: student.rollNumber,
      studentName: student.name,
      registrationNumber: student.registrationNumber,
      course: student.course,
      department: student.department,
      semester: Number(semester),
      dueDate,
      status: status || "Assigned",
      description: clean(description) || "",
    });

    return res.status(201).json({
      assignment: record,
      message: "Assignment added successfully.",
    });
  } catch (error) {
    console.error("Add assignment error:", error);

    return res.status(500).json({
      message: "Unable to save assignment.",
      error: error.message,
    });
  }
};

// ===============================
// GET RESULTS
// Optional filters: rollNumber, semester
// ===============================
const getResults = async (req, res) => {
  try {
    const filter = {};

    if (req.query.rollNumber) {
      filter.rollNumber = clean(req.query.rollNumber);
    }

    if (req.query.semester) {
      if (!validSemester(req.query.semester)) {
        return res.status(400).json({
          message: "Semester must be between 1 and 8.",
        });
      }

      filter.semester = Number(req.query.semester);
    }

    const results = await Result.find(filter).sort({
      semester: 1,
      subject: 1,
      createdAt: -1,
    });

    return res.json({ results });
  } catch (error) {
    console.error("Get results error:", error);

    return res.status(500).json({
      message: "Unable to load results.",
    });
  }
};

// ===============================
// ADD RESULT
// One subject per result record
// ===============================
const addResult = async (req, res) => {
  try {
    const {
      rollNumber,
      semester,
      subject,
      marks,
      maxMarks,
      term,
    } = req.body;

    if (
      !clean(rollNumber) ||
      semester === undefined ||
      semester === null ||
      semester === "" ||
      !clean(subject) ||
      marks === undefined ||
      marks === null ||
      marks === "" ||
      maxMarks === undefined ||
      maxMarks === null ||
      maxMarks === ""
    ) {
      return res.status(400).json({
        message:
          "Roll number, semester, subject, marks and maximum marks are required.",
      });
    }

    if (!validSemester(semester)) {
      return res.status(400).json({
        message: "Semester must be between 1 and 8.",
      });
    }

    const scoredMarks = Number(marks);
    const maximumMarks = Number(maxMarks);

    if (
      !Number.isFinite(scoredMarks) ||
      !Number.isFinite(maximumMarks) ||
      scoredMarks < 0 ||
      maximumMarks <= 0 ||
      scoredMarks > maximumMarks
    ) {
      return res.status(400).json({
        message: "Marks must be between 0 and maximum marks.",
      });
    }

    const student = await findStudentProfile(rollNumber);

    if (!student) {
      return res.status(404).json({
        message:
          "Student roll number not found. Add/register the student first.",
      });
    }

    const result = await Result.create({
      rollNumber: student.rollNumber,
      studentName: student.name,
      registrationNumber: student.registrationNumber,
      course: student.course,
      department: student.department,
      semester: Number(semester),
      subject: clean(subject),
      marks: scoredMarks,
      maxMarks: maximumMarks,
      term: clean(term) || "",
    });

    return res.status(201).json({
      result,
      message: "Result saved successfully.",
    });
  } catch (error) {
    console.error("Add result error:", error);

    return res.status(500).json({
      message: "Unable to save result.",
      error: error.message,
    });
  }
};

module.exports = {
  listStudents,
  addStudent,
  updateStudent,
  getAttendance,
  addAttendance,
  getAssignments,
  addAssignment,
  getResults,
  addResult,
};

