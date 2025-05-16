import express from 'express';

const router = express.Router();

router.get('/register', (req, res) => {
  res.render('002-register', {
    title: 'Inscription',
    userType: null,
    error: req.query.error
  });
});

router.get('/login', (req, res) => {
  res.render('001-login', {
    title: 'Connexion',
    userType: null,
    error: req.query.error,
    success: req.query.success
  });
});

export { router as authController };