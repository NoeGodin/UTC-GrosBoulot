import multer from "multer";
import path from "path";
import fs from "fs";

export const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    //sous-dossier utilisateur/offre
    const userDir = path.join(
      uploadDir,
      req.user.email,
      req.body.offerId.toString(),
    );
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    cb(null, userDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});

export const fileFilter = (req, file, cb) => {
  // fichiers accepées
  const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/jpeg",
    "image/png",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Type de fichier non autorisé. Seuls PDF, DOC, DOCX, JPEG et PNG sont acceptés.",
      ),
      false,
    );
  }
};

// taille max
export const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

/**
 * Configure un middleware Multer pour gérer un nombre dynamique de pièces jointes
 * @param {number} numberOfPieces - Nombre de pièces jointes à traiter
 * @returns {Function} Middleware Multer configuré
 */
export const configureMultipleUploads = (numberOfPieces) => {
  const uploadFields = [];

  for (let i = 0; i < numberOfPieces; i++) {
    uploadFields.push({ name: `attachment_${i}`, maxCount: 1 });
  }

  return upload.fields(uploadFields);
};

/**
 * Gère les erreurs d'upload de fichiers
 * @param {Error} err - Erreur survenue
 * @param {Object} req - Requête Express
 * @param {Object} res - Réponse Express
 * @param {Function} next - Fonction suivante
 */
export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).render("008-NORMAL-candidacy", {
        errorMessage: "Un fichier dépasse la taille maximale autorisée (10 Mo)",
        offer: { indication: "", numberOfRequestedPieces: 0 }, // Ajouter les propriétés nécessaires
        is_draft: true,
        existingAttachments: {}, // Assurez-vous que cette propriété est définie
      });
    }
    return res.status(400).render("008-NORMAL-candidacy", {
      errorMessage: `Erreur lors du téléchargement: ${err.message}`,
      offer: { indication: "", numberOfRequestedPieces: 0 },
      is_draft: true,
      existingAttachments: {},
    });
  }

  if (err) {
    return res.status(400).render("008-NORMAL-candidacy", {
      errorMessage: err.message,
      offer: { indication: "", numberOfRequestedPieces: 0 },
      is_draft: true,
      existingAttachments: {},
    });
  }

  next();
};

/**
 * Applique le middleware d'upload avec gestion des promesses
 * @param {Function} uploadMiddleware - Middleware Multer configuré
 * @returns {Function} Middleware asynchrone
 */
export const asyncUpload = (uploadMiddleware) => {
  return (req, res) => {
    return new Promise((resolve, reject) => {
      uploadMiddleware(req, res, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve(req.files);
        }
      });
    });
  };
};
