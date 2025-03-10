'use strict';

import { generateToken } from "../utils/auth.js";

// Mock database
// TODO : delete
const fakeUser = {
    id: 1,
    email: 'John@mail.com',
    password: 'password123',
};

class UserService {
    /**
     * Authenticate a user with email and password
     * @param {string} email - User's email
     * @param {string} password - User's password
     * @returns {Promise<{success: boolean, token?: string}>} Authentication result
     */
    async authenticate(email, password) {
        // TODO : replace with a database check
        if (email === fakeUser.email && password === fakeUser.password) {
            const token = generateToken(fakeUser);
            return { success: true, token };
        }

        return { success: false };
    }
}

export const userService = new UserService();