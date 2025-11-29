import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { randomBytes } from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

export const register = async (req: Request, res: Response) => {
    try {
        const { email, password, name, age, skinType, skinConditions, allergens } = req.body;

        // Validation: Required fields
        if (!email || !password || !name || age === undefined || !skinType) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Invalid input data.',
                details: 'Missing required fields: email, password, name, age, skinType'
            });
            return;
        }

        // Validation: Email format and length
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email) || email.length > 255) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Invalid input data.',
                details: 'Email must be a valid email address and at most 255 characters'
            });
            return;
        }

        // Validation: Password length
        if (password.length < 8 || password.length > 128) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Invalid input data.',
                details: 'Password must be between 8 and 128 characters'
            });
            return;
        }

        // Validation: Name length
        if (name.length < 1 || name.length > 100) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Invalid input data.',
                details: 'Name must be between 1 and 100 characters'
            });
            return;
        }

        // Validation: Age range
        if (!Number.isInteger(age) || age < 13 || age > 120) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Invalid input data.',
                details: 'Age must be an integer between 13 and 120'
            });
            return;
        }

        // Validation: SkinType enum
        const validSkinTypes = ['normal', 'dry', 'oily', 'combination', 'sensitive', 'mature'];
        if (!validSkinTypes.includes(skinType)) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Invalid input data.',
                details: `SkinType must be one of: ${validSkinTypes.join(', ')}`
            });
            return;
        }

        // Validation: skinConditions (optional)
        if (skinConditions !== undefined) {
            if (!Array.isArray(skinConditions) || skinConditions.length > 10) {
                res.status(400).json({
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid input data.',
                    details: 'skinConditions must be an array with at most 10 items'
                });
                return;
            }
            for (const condition of skinConditions) {
                if (typeof condition !== 'string' || condition.length > 50) {
                    res.status(400).json({
                        code: 'VALIDATION_ERROR',
                        message: 'Invalid input data.',
                        details: 'Each skinCondition must be a string with at most 50 characters'
                    });
                    return;
                }
            }
        }

        // Validation: allergens (optional)
        if (allergens !== undefined) {
            if (!Array.isArray(allergens) || allergens.length > 20) {
                res.status(400).json({
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid input data.',
                    details: 'allergens must be an array with at most 20 items'
                });
                return;
            }
            for (const allergen of allergens) {
                if (typeof allergen !== 'string' || allergen.length > 100) {
                    res.status(400).json({
                        code: 'VALIDATION_ERROR',
                        message: 'Invalid input data.',
                        details: 'Each allergen must be a string with at most 100 characters'
                    });
                    return;
                }
            }
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            res.status(409).json({
                code: 'EMAIL_EXISTS',
                message: 'A user with this email already exists.'
            });
            return;
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user into database using Prisma
        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name,
                age,
                skinProfile: {
                    skinType,
                    skinConditions: skinConditions || [],
                    allergens: allergens || []
                }
            }
        });

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Return response matching OpenAPI spec
        res.status(201).json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                age: user.age,
                skinType: skinType,
                skinConditions: skinConditions || [],
                allergens: allergens || [],
                isPremium: false,
                createdAt: user.createdAt
            }
        });

    } catch (error: any) {
        console.error('Registration error:', error);

        // Handle duplicate email (Prisma unique constraint fallback)
        if (error.code === 'P2002') {
            res.status(409).json({
                code: 'EMAIL_EXISTS',
                message: 'A user with this email already exists.'
            });
            return;
        }

        res.status(500).json({
            code: 'INTERNAL_ERROR',
            message: 'Internal server error'
        });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Email and password are required'
            });
            return;
        }

        // Find user by email using Prisma
        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user || user.deletedAt) {
            res.status(401).json({
                code: 'INVALID_CREDENTIALS',
                message: 'Invalid credentials.'
            });
            return;
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            res.status(401).json({
                code: 'INVALID_CREDENTIALS',
                message: 'Invalid credentials.'
            });
            return;
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Extract skinProfile data
        const skinProfileData = user.skinProfile as any || {};

        res.status(200).json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                age: user.age || 0,
                skinType: skinProfileData.skinType || 'normal',
                skinConditions: skinProfileData.skinConditions || [],
                allergens: skinProfileData.allergens || [],
                isPremium: false,
                createdAt: user.createdAt
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            code: 'INTERNAL_ERROR',
            message: 'Internal server error'
        });
    }
};

export const forgotPassword = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;

        if (!email) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Email is required'
            });
            return;
        }

        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (user && !user.deletedAt) {
            // Generate reset token
            const token = randomBytes(32).toString('hex');
            const expiresAt = new Date(Date.now() + 3600000); // 1 hour

            // Save token to database
            await prisma.passwordResetToken.create({
                data: {
                    userId: user.id,
                    token,
                    expiresAt
                }
            });

            // In a real application, send email here
            console.log(`Password reset token for ${email}: ${token}`);
        }

        // Always return 200 to prevent email enumeration
        res.status(200).json({
            message: 'If an account with this email exists, a password reset link has been sent.'
        });

    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            code: 'INTERNAL_ERROR',
            message: 'Internal server error'
        });
    }
};

export const resetPassword = async (req: Request, res: Response) => {
    try {
        const { token, password } = req.body;

        if (!token || !password) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Token and password are required'
            });
            return;
        }

        if (password.length < 8) {
            res.status(400).json({
                code: 'VALIDATION_ERROR',
                message: 'Password must be at least 8 characters'
            });
            return;
        }

        // Find valid token
        const resetToken = await prisma.passwordResetToken.findFirst({
            where: {
                token,
                expiresAt: { gt: new Date() },
                usedAt: null
            },
            include: { user: true }
        });

        if (!resetToken) {
            res.status(400).json({
                code: 'INVALID_TOKEN',
                message: 'Invalid or expired token.'
            });
            return;
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Update user password and mark token as used
        await prisma.$transaction([
            prisma.user.update({
                where: { id: resetToken.userId },
                data: { password: hashedPassword }
            }),
            prisma.passwordResetToken.update({
                where: { id: resetToken.id },
                data: { usedAt: new Date() }
            })
        ]);

        res.status(200).json({
            message: 'Password has been successfully reset.'
        });

    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            code: 'INTERNAL_ERROR',
            message: 'Internal server error'
        });
    }
};
