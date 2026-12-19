import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/rateLimit.js';
import { singlePdfUpload, validatePdfContent } from '../middleware/upload.js';
import { AppError } from '../middleware/errorHandler.js';
import { deletePdf, savePdfBuffer } from '../services/storage.js';

const router = Router();
router.use(requireAuth, requireRole('teacher', 'admin'));

/**
 * Shared Subject Control check:
 * Admins have access to every subject; Teachers have full access to subjects assigned to them.
 */
async function assertSubjectAccess(user, subjectId) {
  if (!Number.isInteger(subjectId) || subjectId <= 0) {
    throw new AppError(400, 'Invalid subject ID.');
  }
  if (user.role === 'admin') return;

  const { rows } = await pool.query(
    'SELECT 1 FROM teacher_subject_assignments WHERE teacher_id = $1 AND subject_id = $2 LIMIT 1',
    [user.id, subjectId]
  );
  if (!rows[0]) {
    throw new AppError(403, 'You are not assigned to this subject.');
  }
}

// GET /api/teacher/subjects — Assigned subjects for teachers; ALL subjects for admins
router.get('/subjects', async (req, res, next) => {
  try {
    const { rows } =
      req.user.role === 'admin'
        ? await pool.query(
            `SELECT
               sub.id,
               sub.code,
               sub.name,
               sem.id AS "semesterId",
               sem.semester_number AS "semesterNumber",
               sem.name AS "semesterName",
               p.id AS "programmeId",
               p.name AS "programmeName",
               p.regulation
             FROM subjects sub
             INNER JOIN semesters sem ON sem.id = sub.semester_id
             INNER JOIN programmes p ON p.id = sem.programme_id
             ORDER BY p.regulation DESC, p.name ASC, sem.semester_number ASC, sub.code ASC`
          )
        : await pool.query(
            `SELECT
               sub.id,
               sub.code,
               sub.name,
               sem.id AS "semesterId",
               sem.semester_number AS "semesterNumber",
               sem.name AS "semesterName",
               p.id AS "programmeId",
               p.name AS "programmeName",
               p.regulation
             FROM teacher_subject_assignments tsa
             INNER JOIN subjects sub ON sub.id = tsa.subject_id
             INNER JOIN semesters sem ON sem.id = sub.semester_id
             INNER JOIN programmes p ON p.id = sem.programme_id
             WHERE tsa.teacher_id = $1
             ORDER BY p.regulation DESC, p.name ASC, sem.semester_number ASC, sub.code ASC`,
            [req.user.id]
          );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/teacher/subjects/:subjectId/resources — All files in an assigned subject
router.get('/subjects/:subjectId/resources', async (req, res, next) => {
  try {
    const subjectId = Number(req.params.subjectId);
    await assertSubjectAccess(req.user, subjectId);

    const { rows } = await pool.query(
      `SELECT
         r.id,
         r.subject_id AS "subjectId",
         r.module_id AS "moduleId",
         r.category_id AS "categoryId",
         r.title,
         r.academic_year AS "academicYear",
         r.original_filename AS "originalFilename",
         r.file_size_bytes AS "fileSizeBytes",
         r.status,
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
       WHERE r.subject_id = $1
       ORDER BY m.module_number ASC NULLS LAST, r.title ASC, r.created_at DESC`,
      [subjectId]
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/teacher/subjects/:subjectId/modules — Add a module inside assigned subject
router.post('/subjects/:subjectId/modules', async (req, res, next) => {
  try {
    const subjectId = Number(req.params.subjectId);
    await assertSubjectAccess(req.user, subjectId);

    const moduleNumber = Number(req.body.moduleNumber);
    const title = String(req.body.title || '').trim();
    if (!Number.isInteger(moduleNumber) || moduleNumber < 1 || !title || title.length > 160) {
      throw new AppError(400, 'Enter a valid module number (1+) and title.');
    }

    const { rows } = await pool.query(
      `INSERT INTO modules (subject_id, module_number, title)
       VALUES ($1, $2, $3)
       RETURNING id, subject_id AS "subjectId", module_number AS "moduleNumber", title`,
      [subjectId, moduleNumber, title]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/teacher/subjects/:subjectId/modules/:moduleId — Delete empty module inside assigned subject
router.delete('/subjects/:subjectId/modules/:moduleId', async (req, res, next) => {
  try {
    const subjectId = Number(req.params.subjectId);
    const moduleId = Number(req.params.moduleId);
    await assertSubjectAccess(req.user, subjectId);

    if (!Number.isInteger(moduleId) || moduleId <= 0) {
      throw new AppError(400, 'Invalid module ID.');
    }

    const result = await pool.query(
      'DELETE FROM modules WHERE id = $1 AND subject_id = $2',
      [moduleId, subjectId]
    );
    if (result.rowCount === 0) {
      throw new AppError(404, 'Module not found in this subject.');
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// GET /api/teacher/uploads — Logged-in teacher's own uploads
router.get('/uploads', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         r.id,
         r.subject_id AS "subjectId",
         r.module_id AS "moduleId",
         r.category_id AS "categoryId",
         r.title,
         r.academic_year AS "academicYear",
         r.original_filename AS "originalFilename",
         r.file_size_bytes AS "fileSizeBytes",
         r.status,
         r.created_at AS "createdAt",
         sub.code AS "subjectCode",
         sub.name AS "subjectName",
         m.module_number AS "moduleNumber",
         m.title AS "moduleTitle",
         c.name AS "categoryName"
       FROM resources r
       INNER JOIN subjects sub ON sub.id = r.subject_id
       LEFT JOIN modules m ON m.id = r.module_id
       INNER JOIN resource_categories c ON c.id = r.category_id
       WHERE r.uploaded_by = $1
       ORDER BY sub.code ASC, m.module_number ASC NULLS LAST, r.title ASC, r.created_at DESC`,
      [req.user.id]
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/teacher/uploads — Direct publish (status='active') scoped to assigned subjects
router.post(
  '/uploads',
  uploadLimiter,
  singlePdfUpload,
  validatePdfContent,
  async (req, res, next) => {
    let storageKey = null;
    try {
      const subjectId = Number(req.body.subjectId);
      const categoryId = Number(req.body.categoryId);
      const moduleId = req.body.moduleId ? Number(req.body.moduleId) : null;
      const title = String(req.body.title || '').trim();
      const academicYear = req.body.academicYear
        ? String(req.body.academicYear).trim().slice(0, 20)
        : null;

      await assertSubjectAccess(req.user, subjectId);

      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        throw new AppError(400, 'Select a valid resource type.');
      }
      if (!title || title.length > 180) {
        throw new AppError(400, 'Enter a valid title (1–180 characters).');
      }

      storageKey = await savePdfBuffer(req.file.buffer);

      const { rows } = await pool.query(
        `INSERT INTO resources (
           subject_id, module_id, category_id, uploaded_by,
           title, academic_year, original_filename, storage_key,
           mime_type, file_size_bytes, status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'application/pdf', $9, 'active')
         RETURNING id`,
        [
          subjectId,
          moduleId,
          categoryId,
          req.user.id,
          title,
          academicYear,
          req.file.originalname.slice(0, 255),
          storageKey,
          req.file.size,
        ]
      );

      return res.status(201).json({
        id: rows[0].id,
        title,
        status: 'active',
      });
    } catch (err) {
      if (storageKey) {
        await deletePdf(storageKey).catch(() => {});
      }
      return next(err);
    }
  }
);

// PATCH /api/teacher/uploads/:id — Edit PDF metadata within an assigned subject (or Admin)
router.patch('/uploads/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'Invalid resource ID.');
    }

    const { rows } = await pool.query(
      'SELECT subject_id AS "subjectId" FROM resources WHERE id = $1 LIMIT 1',
      [id]
    );
    const existing = rows[0];
    if (!existing) {
      throw new AppError(404, 'Resource not found.');
    }

    await assertSubjectAccess(req.user, existing.subjectId);

    const title = String(req.body.title || '').trim();
    const categoryId = Number(req.body.categoryId);
    const moduleId = req.body.moduleId ? Number(req.body.moduleId) : null;
    const academicYear = req.body.academicYear
      ? String(req.body.academicYear).trim().slice(0, 20)
      : null;

    if (!title || title.length > 180) {
      throw new AppError(400, 'Enter a valid title (1–180 characters).');
    }
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      throw new AppError(400, 'Select a valid resource type.');
    }

    const { rows: updated } = await pool.query(
      `UPDATE resources
       SET title = $1, category_id = $2, module_id = $3, academic_year = $4
       WHERE id = $5
       RETURNING id, title, category_id AS "categoryId", module_id AS "moduleId", academic_year AS "academicYear"`,
      [title, categoryId, moduleId, academicYear, id]
    );

    res.json({ resource: updated[0] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/teacher/uploads/:id — Delete PDF within an assigned subject (or Admin)
router.delete('/uploads/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'Invalid resource ID.');
    }

    const { rows } = await pool.query(
      'SELECT storage_key AS "storageKey", subject_id AS "subjectId" FROM resources WHERE id = $1 LIMIT 1',
      [id]
    );
    const record = rows[0];
    if (!record) {
      throw new AppError(404, 'Resource not found.');
    }

    await assertSubjectAccess(req.user, record.subjectId);

    await pool.query('DELETE FROM resources WHERE id = $1', [id]);
    await deletePdf(record.storageKey);

    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

export default router;
