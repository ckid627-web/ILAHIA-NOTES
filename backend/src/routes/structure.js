import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/colleges', async (_req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT id, code, name FROM colleges ORDER BY name ASC');
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/programmes', async (req, res, next) => {
  try {
    const collegeId = req.query.collegeId ? Number(req.query.collegeId) : null;
    const { rows } = collegeId
      ? await pool.query(
          `SELECT p.id, p.college_id AS "collegeId", c.name AS "collegeName", p.name, p.regulation
           FROM programmes p
           INNER JOIN colleges c ON c.id = p.college_id
           WHERE p.college_id = $1
           ORDER BY p.regulation DESC, p.name ASC`,
          [collegeId]
        )
      : await pool.query(
          `SELECT p.id, p.college_id AS "collegeId", c.name AS "collegeName", p.name, p.regulation
           FROM programmes p
           INNER JOIN colleges c ON c.id = p.college_id
           ORDER BY p.regulation DESC, p.name ASC`
        );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/semesters', async (req, res, next) => {
  try {
    const programmeId = req.query.programmeId ? Number(req.query.programmeId) : null;
    const { rows } = programmeId
      ? await pool.query(
          `SELECT s.id, s.programme_id AS "programmeId", s.semester_number AS "semesterNumber", s.name,
                  p.name AS "programmeName", p.regulation
           FROM semesters s
           INNER JOIN programmes p ON p.id = s.programme_id
           WHERE s.programme_id = $1
           ORDER BY s.semester_number ASC`,
          [programmeId]
        )
      : await pool.query(
          `SELECT s.id, s.programme_id AS "programmeId", s.semester_number AS "semesterNumber", s.name,
                  p.name AS "programmeName", p.regulation
           FROM semesters s
           INNER JOIN programmes p ON p.id = s.programme_id
           ORDER BY p.name ASC, s.semester_number ASC`
        );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/subjects', async (req, res, next) => {
  try {
    const semesterId = req.query.semesterId ? Number(req.query.semesterId) : null;
    const { rows } = semesterId
      ? await pool.query(
          `SELECT sub.id, sub.semester_id AS "semesterId", sub.code, sub.name,
                  sem.semester_number AS "semesterNumber", sem.name AS "semesterName",
                  p.id AS "programmeId", p.name AS "programmeName", p.regulation
           FROM subjects sub
           INNER JOIN semesters sem ON sem.id = sub.semester_id
           INNER JOIN programmes p ON p.id = sem.programme_id
           WHERE sub.semester_id = $1
           ORDER BY sub.code ASC`,
          [semesterId]
        )
      : await pool.query(
          `SELECT sub.id, sub.semester_id AS "semesterId", sub.code, sub.name,
                  sem.semester_number AS "semesterNumber", sem.name AS "semesterName",
                  p.id AS "programmeId", p.name AS "programmeName", p.regulation
           FROM subjects sub
           INNER JOIN semesters sem ON sem.id = sub.semester_id
           INNER JOIN programmes p ON p.id = sem.programme_id
           ORDER BY p.name ASC, sem.semester_number ASC, sub.code ASC`
        );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/modules', async (req, res, next) => {
  try {
    const subjectId = req.query.subjectId ? Number(req.query.subjectId) : null;
    const { rows } = subjectId
      ? await pool.query(
          `SELECT id, subject_id AS "subjectId", module_number AS "moduleNumber", title
           FROM modules
           WHERE subject_id = $1
           ORDER BY module_number ASC`,
          [subjectId]
        )
      : await pool.query(
          `SELECT id, subject_id AS "subjectId", module_number AS "moduleNumber", title
           FROM modules
           ORDER BY subject_id ASC, module_number ASC`
        );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT id, name FROM resource_categories ORDER BY name ASC');
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
