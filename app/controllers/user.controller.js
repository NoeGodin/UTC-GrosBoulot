'use strict';

import { Router } from 'express';
import { User } from '../entities/index.js';
import jwt from "jsonwebtoken";
import {generateToken} from "../utils/auth.js";

const router = Router();

// Mock database
// TODO : delete
const fakeUser = {
    id: 1,
    email: 'John@mail.com',
    password: 'password123',
};

router.post('/login', (req, res) => {
    const { email, password } = req.body;

    // TODO : replace with a database check
    if (email === fakeUser.email && password === fakeUser.password) {
        const token = generateToken(fakeUser);
        return res.json({ token });
    }

    return res.status(401).json({ message: 'Invalid credentials' });
});

export { router as userController };
