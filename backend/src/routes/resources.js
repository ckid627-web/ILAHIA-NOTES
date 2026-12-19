import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { openPdfBufferOrStream } from '../services/storage.js';

const router = Router();
router.use(requireAuth);

function sanitizeDownloadFilename(name) {
  return String(name || 'document.pdf').replace(/[^\w.\- ]+/g, '_');
}

// GET /api/resources — Search, cascading filters, and pagination (active files only)
router.get('/', async (req, res, next) => {
  try {
    const where = [`r.status = 'active'`];
    const params = [];
    const addParam = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    if (req.query.programmeId) {
      where.push(`p.id = ${addParam(Number(req.query.programmeId))}`);
    }
    if (req.query.semesterId) {
      where.push(`sem.id = ${addParam(Number(req.query.semesterId))}`);
    }
    if (req.query.subjectId) {
      where.push(`sub.id = ${addParam(Number(req.query.subjectId))}`);
    }
    if (req.query.moduleId) {
      where.push(`m.id = ${addParam(Number(req.query.moduleId))}`);
    }
    if (req.query.categoryId) {
      where.push(`c.id = ${addParam(Number(req.query.categoryId))}`);
    }
    if (req.query.academicYear) {
      where.push(`r.academic_year = ${addParam(String(req.query.academicYear).trim())}`);
    }
    if (req.query.q && String(req.query.q).trim() !== '') {
      const placeholder = addParam(`%${String(req.query.q).trim()}%`);
      where.push(`(r.title ILIKE ${placeholder} OR sub.code ILIKE ${placeholder} OR sub.name ILIKE ${placeholder})`);
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 12));
    const offset = (page - 1) * pageSize;

    const whereSql = where.join(' AND ');

    const { rows: countRows } = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM resources r
       INNER JOIN subjects sub ON sub.id = r.subject_id
       INNER JOIN semesters sem ON sem.id = sub.semester_id
       INNER JOIN programmes p ON p.id = sem.programme_id
       LEFT JOIN modules m ON m.id = r.module_id
       INNER JOIN resource_categories c ON c.id = r.category_id
       WHERE ${whereSql}`,
      params
    );

    const total = Number(countRows[0]?.total || 0);
    const limitPh = addParam(pageSize);
    const offsetPh = addParam(offset);

    const { rows: items } = await pool.query(
      `SELECT
         r.id,
         r.title,
         r.academic_year AS "academicYear",
         r.original_filename AS "originalFilename",
         r.file_size_bytes AS "fileSizeBytes",
         r.created_at AS "createdAt",
         p.name AS "programmeName",
         p.regulation,
         sem.name AS "semesterName",
         sub.code AS "subjectCode",
         sub.name AS "subjectName",
         m.module_number AS "moduleNumber",
         m.title AS "moduleTitle",
         c.name AS "categoryName",
         u.full_name AS "uploaderName"
       FROM resources r
       INNER JOIN subjects sub ON sub.id = r.subject_id
       INNER JOIN semesters sem ON sem.id = sub.semester_id
       INNER JOIN programmes p ON p.id = sem.programme_id
       LEFT JOIN modules m ON m.id = r.module_id
       INNER JOIN resource_categories c ON c.id = r.category_id
       INNER JOIN users u ON u.id = r.uploaded_by
       WHERE ${whereSql}
       ORDER BY m.module_number ASC NULLS LAST, r.title ASC, r.created_at DESC
       LIMIT ${limitPh} OFFSET ${offsetPh}`,
      params
    );

    res.json({
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/resources/:id — Single resource metadata
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'Invalid resource ID.');
    }

    const { rows } = await pool.query(
      `SELECT
         r.id,
         r.title,
         r.academic_year AS "academicYear",
         r.original_filename AS "originalFilename",
         r.file_size_bytes AS "fileSizeBytes",
         r.status,
         r.created_at AS "createdAt",
         p.name AS "programmeName",
         p.regulation,
         sem.name AS "semesterName",
         sub.id AS "subjectId",
         sub.code AS "subjectCode",
         sub.name AS "subjectName",
         m.id AS "moduleId",
         m.module_number AS "moduleNumber",
         m.title AS "moduleTitle",
         c.name AS "categoryName",
         u.full_name AS "uploaderName"
       FROM resources r
       INNER JOIN subjects sub ON sub.id = r.subject_id
       INNER JOIN semesters sem ON sem.id = sub.semester_id
       INNER JOIN programmes p ON p.id = sem.programme_id
       LEFT JOIN modules m ON m.id = r.module_id
       INNER JOIN resource_categories c ON c.id = r.category_id
       INNER JOIN users u ON u.id = r.uploaded_by
       WHERE r.id = $1
         AND (r.status = 'active' OR $2 = 'admin' OR r.uploaded_by = $3)
       LIMIT 1`,
      [id, req.user.role, req.user.id]
    );

    if (!rows[0]) {
      throw new AppError(404, 'Resource not found.');
    }

    res.json({ resource: rows[0] });
  } catch (err) {
    next(err);
  }
});

async function sendResourceFile(req, res, next, disposition) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'Invalid resource ID.');
    }

    const { rows } = await pool.query(
      `SELECT original_filename AS "originalFilename", storage_key AS "storageKey"
       FROM resources
       WHERE id = $1
         AND (status = 'active' OR $2 = 'admin' OR uploaded_by = $3)
       LIMIT 1`,
      [id, req.user.role, req.user.id]
    );

    const file = rows[0];
    if (!file) {
      throw new AppError(404, 'Resource not found.');
    }

    const content = await openPdfBufferOrStream(file.storageKey).catch(() => {
      throw new AppError(404, 'Stored PDF file is currently unavailable.');
    });

    const filename = sanitizeDownloadFilename(file.originalFilename);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);

    if (content.type === 'buffer') {
      return res.send(content.data);
    }

    content.data.on('error', next);
    return content.data.pipe(res);
  } catch (err) {
    return next(err);
  }
}

router.get('/:id/preview', (req, res, next) => sendResourceFile(req, res, next, 'inline'));
router.get('/:id/download', (req, res, next) => sendResourceFile(req, res, next, 'attachment'));

export default router;
