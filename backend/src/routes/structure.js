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
          `SELECT id, college_id AS "collegeId", name, regulation
           FROM programmes
           WHERE college_id = $1
           ORDER BY name ASC, regulation DESC`,
          [collegeId]
        )
      : await pool.query(
          `SELECT id, college_id AS "collegeId", name, regulation
           FROM programmes
           ORDER BY name ASC, regulation DESC`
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
          `SELECT id, programme_id AS "programmeId", semester_number AS "semesterNumber", name
           FROM semesters
           WHERE programme_id = $1
           ORDER BY semester_number ASC`,
          [programmeId]
        )
      : await pool.query(
          `SELECT id, programme_id AS "programmeId", semester_number AS "semesterNumber", name
           FROM semesters
           ORDER BY programme_id ASC, semester_number ASC`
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
          `SELECT id, semester_id AS "semesterId", code, name
           FROM subjects
           WHERE semester_id = $1
           ORDER BY code ASC`,
          [semesterId]
        )
      : await pool.query(
          `SELECT id, semester_id AS "semesterId", code, name
           FROM subjects
           ORDER BY code ASC`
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
