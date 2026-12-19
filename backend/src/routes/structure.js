import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
// Allow browsers to cache read-heavy academic structure briefly for snappy navigation
router.use((req, res, next) => {
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'private, max-age=30, stale-while-revalidate=60');
  }
  next();
});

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
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;

    const params = [];
    const countJoinConds = [`r.status = 'active'`];
    if (categoryId) {
      params.push(categoryId);
      countJoinConds.push(`r.category_id = $${params.length}`);
    }

    let whereSql = '';
    if (collegeId) {
      params.push(collegeId);
      whereSql = `WHERE p.college_id = $${params.length}`;
    }

    const { rows } = await pool.query(
      `SELECT
         p.id,
         p.college_id AS "collegeId",
         c.name AS "collegeName",
         p.name,
         p.regulation,
         COUNT(r.id)::int AS "fileCount"
       FROM programmes p
       INNER JOIN colleges c ON c.id = p.college_id
       LEFT JOIN semesters sem ON sem.programme_id = p.id
       LEFT JOIN subjects sub ON sub.semester_id = sem.id
       LEFT JOIN resources r ON r.subject_id = sub.id AND ${countJoinConds.join(' AND ')}
       ${whereSql}
       GROUP BY p.id, c.name
       ORDER BY p.regulation DESC, p.id ASC`,
      params
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/semesters', async (req, res, next) => {
  try {
    const programmeId = req.query.programmeId ? Number(req.query.programmeId) : null;
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;

    const params = [];
    const countJoinConds = [`r.status = 'active'`];
    if (categoryId) {
      params.push(categoryId);
      countJoinConds.push(`r.category_id = $${params.length}`);
    }

    let whereSql = '';
    if (programmeId) {
      params.push(programmeId);
      whereSql = `WHERE s.programme_id = $${params.length}`;
    }

    const { rows } = await pool.query(
      `SELECT
         s.id,
         s.programme_id AS "programmeId",
         s.semester_number AS "semesterNumber",
         s.name,
         p.name AS "programmeName",
         p.regulation,
         COUNT(DISTINCT sub.id)::int AS "subjectCount",
         COUNT(r.id)::int AS "fileCount"
       FROM semesters s
       INNER JOIN programmes p ON p.id = s.programme_id
       LEFT JOIN subjects sub ON sub.semester_id = s.id
       LEFT JOIN resources r ON r.subject_id = sub.id AND ${countJoinConds.join(' AND ')}
       ${whereSql}
       GROUP BY s.id, p.name, p.regulation
       ORDER BY p.name ASC, s.semester_number ASC`,
      params
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/subjects', async (req, res, next) => {
  try {
    const semesterId = req.query.semesterId ? Number(req.query.semesterId) : null;
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;

    const params = [];
    const countJoinConds = [`r.status = 'active'`];
    if (categoryId) {
      params.push(categoryId);
      countJoinConds.push(`r.category_id = $${params.length}`);
    }

    let whereSql = '';
    if (semesterId) {
      params.push(semesterId);
      whereSql = `WHERE sub.semester_id = $${params.length}`;
    }

    const { rows } = await pool.query(
      `SELECT
         sub.id,
         sub.semester_id AS "semesterId",
         sub.code,
         sub.name,
         sem.semester_number AS "semesterNumber",
         sem.name AS "semesterName",
         p.id AS "programmeId",
         p.name AS "programmeName",
         p.regulation,
         COUNT(r.id)::int AS "fileCount"
       FROM subjects sub
       INNER JOIN semesters sem ON sem.id = sub.semester_id
       INNER JOIN programmes p ON p.id = sem.programme_id
       LEFT JOIN resources r ON r.subject_id = sub.id AND ${countJoinConds.join(' AND ')}
       ${whereSql}
       GROUP BY sub.id, sem.semester_number, sem.name, p.id, p.name, p.regulation
       ORDER BY p.name ASC, sem.semester_number ASC, sub.code ASC`,
      params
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
