import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.middleware';
import prisma from '../lib/prisma';

// POST /ai/analyze-routine
export const analyzeRoutine = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.userId;
        const { productBarcodes } = req.body;

        if (!Array.isArray(productBarcodes)) {
            res.status(400).json({ code: 'VALIDATION_ERROR', message: 'productBarcodes must be an array' });
            return;
        }

        // Fetch products
        const products = await prisma.product.findMany({
            where: {
                barcode: { in: productBarcodes }
            }
        });

        // Mock AI analysis
        const analysis = {
            overallScore: 85,
            strengths: [
                'Good hydration coverage with multiple humectants',
                'Balanced actives for anti-aging',
                'No conflicting ingredients detected'
            ],
            concerns: [
                'Consider adding a dedicated sunscreen for daytime',
                'Retinol and AHA should not be used together in the same routine'
            ],
            recommendations: [
                'Move AHA exfoliant to evening routine only',
                'Add a broad-spectrum SPF 30+ product for morning'
            ],
            ingredientInteractions: {
                positive: ['Niacinamide + Hyaluronic Acid'],
                negative: ['Retinol + AHA (use separately)']
            }
        };

        // Save analysis to database
        await prisma.aiAnalysis.create({
            data: {
                userId,
                analysisType: 'routine',
                inputData: { productBarcodes },
                result: analysis
            }
        });

        res.status(200).json(analysis);

    } catch (error) {
        console.error('AI analysis error:', error);
        res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
    }
};
