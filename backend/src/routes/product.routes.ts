import { Router } from 'express';
// Wychodzimy z folderu routes (..) i wchodzimy do controllers
import { getProduct } from '../controllers/product.controller';

const router = Router();

// GET /v1/products/:barcode
// Np. /v1/products/5901234567890
router.get('/:barcode', getProduct);

export default router;