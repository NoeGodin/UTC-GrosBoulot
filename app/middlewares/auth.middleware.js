import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const authMiddleware = (req, res, next) => {
    // Check if authorization header is set
    if (req.headers?.authorization) {
        try {
            // Decode & verify the JWT token
            req.user = jwt.verify(req.headers.authorization, process.env.JWT_SECRET);
        } catch (err) {
            // If token verification fails, return 401 status code
            return res.status(401).json({
                error: {
                    msg: 'Failed to authenticate token!'
                }
            });
        }
    } else {
        // If no authorization header is present, return 401 status code
        return res.status(401).json({
            error: {
                msg: 'No token!'
            }
        });
    }
    next();
};

export default authMiddleware;
