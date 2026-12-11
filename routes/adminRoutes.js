
const express = require("express");

const adminAuth = require("../middleware/adminAuth");
const admin = require("../controllers/adminController");

const router = express.Router();

router.use(adminAuth);

router.get("/students", admin.listStudents);
router.post("/students", admin.addStudent);
router.put("/students/:id", admin.updateStudent);

router.get("/attendance", admin.getAttendance);
router.post("/attendance", admin.addAttendance);

router.get("/assignments", admin.getAssignments);
router.post("/assignments", admin.addAssignment);

router.get("/results", admin.getResults);
router.post("/results", admin.addResult);

module.exports = router;
