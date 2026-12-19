import { Router } from 'express';
import { pool, withTransaction } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { revokeAllUserSessions } from '../services/session.js';
import { deletePdf } from '../services/storage.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

// --- 1. Teachers & Approvals ---

router.get('/teachers', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         u.id,
         u.full_name AS "fullName",
         u.email,
         u.department,
         u.account_status AS "accountStatus",
         u.approved_at AS "approvedAt",
         u.created_at AS "createdAt"
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE r.name = 'teacher'
       ORDER BY
         CASE u.account_status
           WHEN 'pending' THEN 1
           WHEN 'active' THEN 2
           WHEN 'suspended' THEN 3
           WHEN 'rejected' THEN 4
           ELSE 5
         END,
         u.created_at DESC`
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/teachers/:id/status — Atomic approval/assignment or suspension/session revocation
router.patch('/teachers/:id/status', async (req, res, next) => {
  try {
    const teacherId = Number(req.params.id);
    const status = String(req.body.status || '');
    const allowed = ['active', 'rejected', 'suspended', 'deactivated'];

    if (!Number.isInteger(teacherId) || teacherId <= 0) {
      throw new AppError(400, 'Invalid teacher ID.');
    }
    if (!allowed.includes(status)) {
      throw new AppError(400, 'Invalid account status.');
    }

    const subjectIds = Array.isArray(req.body.subjectIds)
      ? req.body.subjectIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)
      : [];

    await withTransaction(async (client) => {
      const { rows: users } = await client.query(
        `SELECT u.id
         FROM users u
         INNER JOIN roles r ON r.id = u.role_id
         WHERE u.id = $1 AND r.name = 'teacher'
         LIMIT 1`,
        [teacherId]
      );
      if (!users[0]) {
        throw new AppError(404, 'Teacher account not found.');
      }

      if (status === 'active') {
        await client.query(
          `UPDATE users
           SET account_status = 'active', approved_by = $1, approved_at = NOW()
           WHERE id = $2`,
          [req.user.id, teacherId]
        );
        for (const subjectId of subjectIds) {
          await client.query(
            `INSERT INTO teacher_subject_assignments (teacher_id, subject_id, assigned_by)
             VALUES ($1, $2, $3)
             ON CONFLICT (teacher_id, subject_id) DO NOTHING`,
            [teacherId, subjectId, req.user.id]
          );
        }
      } else {
        await client.query('UPDATE users SET account_status = $1 WHERE id = $2', [
          status,
          teacherId,
        ]);
        await revokeAllUserSessions(teacherId, client);
      }
    });

    res.json({ id: teacherId, accountStatus: status });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/assignments — List all teacher-subject assignments
router.get('/assignments', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         tsa.teacher_id AS "teacherId",
         tsa.subject_id AS "subjectId",
         u.full_name AS "teacherName",
         u.email AS "teacherEmail",
         sub.code AS "subjectCode",
         sub.name AS "subjectName",
         sem.name AS "semesterName",
         p.name AS "programmeName",
         p.regulation
       FROM teacher_subject_assignments tsa
       INNER JOIN users u ON u.id = tsa.teacher_id
       INNER JOIN subjects sub ON sub.id = tsa.subject_id
       INNER JOIN semesters sem ON sem.id = sub.semester_id
       INNER JOIN programmes p ON p.id = sem.programme_id
       ORDER BY u.full_name ASC, p.name ASC, sem.semester_number ASC, sub.code ASC`
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/assignments — Assign a teacher to a subject
router.post('/assignments', async (req, res, next) => {
  try {
    const teacherId = Number(req.body.teacherId);
    const subjectId = Number(req.body.subjectId);
    if (!teacherId || !subjectId) {
      throw new AppError(400, 'Teacher and subject are required.');
    }

    const { rows: teachers } = await pool.query(
      `SELECT u.id FROM users u INNER JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1 AND r.name = 'teacher' LIMIT 1`,
      [teacherId]
    );
    if (!teachers[0]) {
      throw new AppError(404, 'Teacher account not found.');
    }

    await pool.query(
      `INSERT INTO teacher_subject_assignments (teacher_id, subject_id, assigned_by)
       VALUES ($1, $2, $3)
       ON CONFLICT (teacher_id, subject_id) DO NOTHING`,
      [teacherId, subjectId, req.user.id]
    );

    res.status(201).json({ teacherId, subjectId });
  } catch (err) {
    next(err);
  }
});

router.delete('/assignments/:teacherId/:subjectId', async (req, res, next) => {
  try {
    await pool.query(
      'DELETE FROM teacher_subject_assignments WHERE teacher_id = $1 AND subject_id = $2',
      [Number(req.params.teacherId), Number(req.params.subjectId)]
    );
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- 2. Academic Structure CRUD ---

router.post('/colleges', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const code = req.body.code ? String(req.body.code).trim() : null;
    if (!name) throw new AppError(400, 'College name is required.');
    const { rows } = await pool.query(
      'INSERT INTO colleges (code, name) VALUES ($1, $2) RETURNING id',
      [code, name]
    );
    res.status(201).json({ id: rows[0].id, code, name });
  } catch (err) {
    next(err);
  }
});

router.post('/programmes', async (req, res, next) => {
  try {
    const collegeId = Number(req.body.collegeId);
    const name = String(req.body.name || '').trim();
    const regulation = String(req.body.regulation || '').trim();
    if (!collegeId || !name || !regulation) {
      throw new AppError(400, 'College, class/programme name, and regulation are required.');
    }
    const { rows } = await pool.query(
      'INSERT INTO programmes (college_id, name, regulation) VALUES ($1, $2, $3) RETURNING id',
      [collegeId, name, regulation]
    );
    res.status(201).json({ id: rows[0].id, collegeId, name, regulation });
  } catch (err) {
    next(err);
  }
});

router.post('/semesters', async (req, res, next) => {
  try {
    const programmeId = Number(req.body.programmeId);
    const semesterNumber = Number(req.body.semesterNumber);
    const name = String(req.body.name || '').trim();
    if (!programmeId || !Number.isInteger(semesterNumber) || !name) {
      throw new AppError(400, 'Programme, semester number, and name are required.');
    }
    const { rows } = await pool.query(
      'INSERT INTO semesters (programme_id, semester_number, name) VALUES ($1, $2, $3) RETURNING id',
      [programmeId, semesterNumber, name]
    );
    res.status(201).json({ id: rows[0].id, programmeId, semesterNumber, name });
  } catch (err) {
    next(err);
  }
});

router.post('/subjects', async (req, res, next) => {
  try {
    const semesterId = Number(req.body.semesterId);
    const code = String(req.body.code || '').trim();
    const name = String(req.body.name || '').trim();
    if (!semesterId || !code || !name) {
      throw new AppError(400, 'Semester, subject code, and subject name are required.');
    }
    const { rows } = await pool.query(
      'INSERT INTO subjects (semester_id, code, name) VALUES ($1, $2, $3) RETURNING id',
      [semesterId, code, name]
    );
    res.status(201).json({ id: rows[0].id, semesterId, code, name });
  } catch (err) {
    next(err);
  }
});

router.post('/modules', async (req, res, next) => {
  try {
    const subjectId = Number(req.body.subjectId);
    const moduleNumber = Number(req.body.moduleNumber);
    const title = String(req.body.title || '').trim();
    if (!subjectId || !Number.isInteger(moduleNumber) || !title) {
      throw new AppError(400, 'Subject, module number, and title are required.');
    }
    const { rows } = await pool.query(
      'INSERT INTO modules (subject_id, module_number, title) VALUES ($1, $2, $3) RETURNING id',
      [subjectId, moduleNumber, title]
    );
    res.status(201).json({ id: rows[0].id, subjectId, moduleNumber, title });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) throw new AppError(400, 'Category name is required.');
    const { rows } = await pool.query(
      'INSERT INTO resource_categories (name) VALUES ($1) RETURNING id',
      [name]
    );
    res.status(201).json({ id: rows[0].id, name });
  } catch (err) {
    next(err);
  }
});

// Delete helpers for academic structure (DB foreign keys block deleting non-empty items)
function addDeleteRoute(path, table, label) {
  router.delete(path, async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError(400, `Invalid ${label} ID.`);
      }
      const result = await pool.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
      if (result.rowCount === 0) {
        throw new AppError(404, `${label} not found.`);
      }
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });
}

addDeleteRoute('/colleges/:id', 'colleges', 'College');
addDeleteRoute('/programmes/:id', 'programmes', 'Class');
addDeleteRoute('/semesters/:id', 'semesters', 'Semester');
addDeleteRoute('/subjects/:id', 'subjects', 'Subject');
addDeleteRoute('/modules/:id', 'modules', 'Module');
addDeleteRoute('/categories/:id', 'resource_categories', 'Type');

// --- 3. Uploads Oversight ---

router.get('/resources', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         r.id,
         r.subject_id AS "subjectId",
         r.module_id AS "moduleId",
         r.category_id AS "categoryId",
         r.title,
         r.academic_year AS "academicYear",
         r.status,
         r.original_filename AS "originalFilename",
         r.file_size_bytes AS "fileSizeBytes",
         r.created_at AS "createdAt",
         sub.code AS "subjectCode",
         sub.name AS "subjectName",
         m.module_number AS "moduleNumber",
         m.title AS "moduleTitle",
         c.name AS "categoryName",
         u.full_name AS "uploaderName"
       FROM resources r
       INNER JOIN subjects sub ON sub.id = r.subject_id
       LEFT JOIN modules m ON m.id = r.module_id
       INNER JOIN resource_categories c ON c.id = r.category_id
       INNER JOIN users u ON u.id = r.uploaded_by
       ORDER BY sub.code ASC, m.module_number ASC NULLS LAST, r.title ASC, r.created_at DESC`
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

router.delete('/resources/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'Invalid resource ID.');
    }

    const { rows } = await pool.query(
      'SELECT storage_key AS "storageKey" FROM resources WHERE id = $1 LIMIT 1',
      [id]
    );
    if (!rows[0]) {
      throw new AppError(404, 'Resource not found.');
    }

    await pool.query('DELETE FROM resources WHERE id = $1', [id]);
    await deletePdf(rows[0].storageKey);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
