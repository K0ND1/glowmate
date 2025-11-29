import type { Request, Response } from 'express';
import type { AuthRequest } from '../middleware/auth.middleware';
import prisma from '../lib/prisma';
import { Prisma } from '@prisma/client';

// GET /products
export const getProducts = async (req: Request, res: Response) => {
    try {
        const {
            q,
            page = '1',
            limit = '20',
            sort = 'rating_desc',
            includeIngredients,
            excludeIngredients,
            tags,
            tagsLogic = 'any',
            minRating,
            minPrice,
            maxPrice,
            brand,
            category
        } = req.query;

        const pageNum = parseInt(page as string);
        const limitNum = parseInt(limit as string);
        const skip = (pageNum - 1) * limitNum;

        // Build where clause
        const where: Prisma.ProductWhereInput = {};

        // Search query
        if (q) {
            where.OR = [
                { name: { contains: q as string, mode: 'insensitive' } },
                { brand: { contains: q as string, mode: 'insensitive' } }
            ];
        }

        // Brand filter
        if (brand) {
            where.brand = { equals: brand as string, mode: 'insensitive' };
        }

        // Category filter
        if (category) {
            where.category = { equals: category as string, mode: 'insensitive' };
        }

        // Price range
        if (minPrice || maxPrice) {
            where.price = {};
            if (minPrice) where.price.gte = parseFloat(minPrice as string);
            if (maxPrice) where.price.lte = parseFloat(maxPrice as string);
        }

        // Rating
        if (minRating) {
            where.averageRating = { gte: parseFloat(minRating as string) };
        }

        // Tags filtering
        if (tags) {
            const tagList = (tags as string).split(',').map(t => t.trim());
            if (tagsLogic === 'all') {
                where.AND = tagList.map(tag => ({
                    tags: { array_contains: tag }
                }));
            } else {
                where.OR = tagList.map(tag => ({
                    tags: { array_contains: tag }
                }));
            }
        }

        // Ingredient filtering
        if (includeIngredients) {
            const ingredients = (includeIngredients as string).split(',').map(i => i.trim());
            const ingredientFilters = ingredients.map(ing => ({
                ingredients: { array_contains: ing }
            }));

            if (where.AND) {
                if (Array.isArray(where.AND)) {
                    where.AND.push(...ingredientFilters);
                } else {
                    where.AND = [where.AND, ...ingredientFilters];
                }
            } else {
                where.AND = ingredientFilters;
            }
        }

        if (excludeIngredients) {
            const ingredients = (excludeIngredients as string).split(',').map(i => i.trim());
            where.NOT = ingredients.map(ing => ({
                ingredients: { array_contains: ing }
            }));
        }

        // Sorting
        let orderBy: Prisma.ProductOrderByWithRelationInput = {};
        switch (sort) {
            case 'price_asc': orderBy = { price: 'asc' }; break;
            case 'price_desc': orderBy = { price: 'desc' }; break;
            case 'rating_desc': orderBy = { averageRating: 'desc' }; break;
            case 'newest': orderBy = { createdAt: 'desc' }; break;
            default: orderBy = { averageRating: 'desc' };
        }

        const [products, total] = await prisma.$transaction([
            prisma.product.findMany({
                where,
                skip,
                take: limitNum,
                orderBy
            }),
            prisma.product.count({ where })
        ]);

        res.status(200).json({
            data: products,
            meta: {
                total,
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(total / limitNum)
            }
        });

    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
    }
};

// POST /products
export const createProduct = async (req: AuthRequest, res: Response) => {
    try {
        const { name, brand, category, description, ingredients, tags, imageUrl, price, barcode } = req.body;

        if (!name) {
            res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Name is required' });
            return;
        }

        // Check barcode uniqueness
        if (barcode) {
            const existing = await prisma.product.findUnique({ where: { barcode } });
            if (existing) {
                res.status(409).json({ code: 'DUPLICATE_ENTRY', message: 'Product with this barcode already exists' });
                return;
            }
        }

        const product = await prisma.product.create({
            data: {
                name,
                brand,
                category,
                description,
                ingredients: ingredients || [],
                tags: tags || [],
                imageUrl,
                price,
                barcode
            }
        });

        res.status(201).json(product);

    } catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
    }
};

// GET /products/for-me
export const getRecommendations = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.userId;
        const user = await prisma.user.findUnique({ where: { id: userId } });

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const skinProfile = user.skinProfile as any || {};
        const { allergens = [] } = skinProfile;

        const where: Prisma.ProductWhereInput = {
            AND: [
                // Exclude allergens
                ...allergens.map((allergen: string) => ({
                    NOT: { ingredients: { array_contains: allergen } }
                }))
            ]
        };

        const products = await prisma.product.findMany({
            where,
            take: 10,
            orderBy: { averageRating: 'desc' }
        });

        res.status(200).json(products);

    } catch (error) {
        console.error('Get recommendations error:', error);
        res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
    }
};

// GET /products/:barcode (To jest funkcja, której brakowało wcześniej!)
export const getProduct = async (req: Request, res: Response) => {
    try {
        const { barcode } = req.params;

        const product = await prisma.product.findUnique({
            where: { barcode }
        });

        if (!product) {
            res.status(404).json({ code: 'NOT_FOUND', message: 'Product not found' });
            return;
        }

        res.status(200).json(product);

    } catch (error) {
        console.error('Get product by barcode error:', error);
        res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
    }
};