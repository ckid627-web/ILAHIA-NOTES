import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/rateLimit.js';
import { singlePdfUpload, validatePdfContent } from '../middleware/upload.js';
import { AppError } from '../middleware/errorHandler.js';
import { deletePdf, savePdfBuffer } from '../services/storage.js';

const router = Router();
router.use(requireAuth, requireRole('teacher', 'admin'));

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

// GET /api/teacher/uploads — Logged-in teacher's own uploads
router.get('/uploads', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         r.id,
         r.title,
         r.academic_year AS "academicYear",
         r.original_filename AS "originalFilename",
         r.file_size_bytes AS "fileSizeBytes",
         r.status,
         r.created_at AS "createdAt",
         sub.code AS "subjectCode",
         sub.name AS "subjectName",
         m.title AS "moduleTitle",
         c.name AS "categoryName"
       FROM resources r
       INNER JOIN subjects sub ON sub.id = r.subject_id
       LEFT JOIN modules m ON m.id = r.module_id
       INNER JOIN resource_categories c ON c.id = r.category_id
       WHERE r.uploaded_by = $1
       ORDER BY r.created_at DESC`,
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

      if (!Number.isInteger(subjectId) || subjectId <= 0) {
        throw new AppError(400, 'Select a valid subject.');
      }
      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        throw new AppError(400, 'Select a valid resource type.');
      }
      if (!title || title.length > 180) {
        throw new AppError(400, 'Enter a valid title (1–180 characters).');
      }

      if (req.user.role === 'teacher') {
        const { rows: assigned } = await pool.query(
          'SELECT 1 FROM teacher_subject_assignments WHERE teacher_id = $1 AND subject_id = $2 LIMIT 1',
          [req.user.id, subjectId]
        );
        if (!assigned[0]) {
          throw new AppError(403, 'You are not assigned to upload for this subject.');
        }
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

// DELETE /api/teacher/uploads/:id — Delete own uploaded PDF
router.delete('/uploads/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'Invalid resource ID.');
    }

    const { rows } = await pool.query(
      'SELECT storage_key AS "storageKey", uploaded_by AS "uploadedBy" FROM resources WHERE id = $1 LIMIT 1',
      [id]
    );
    const record = rows[0];
    if (!record) {
      throw new AppError(404, 'Resource not found.');
    }
    if (req.user.role !== 'admin' && String(record.uploadedBy) !== String(req.user.id)) {
      throw new AppError(403, 'You can only delete your own uploads.');
    }

    await pool.query('DELETE FROM resources WHERE id = $1', [id]);
    await deletePdf(record.storageKey);

    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

export default router;
