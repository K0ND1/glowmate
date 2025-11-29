import type { Request, Response } from 'express';
// Importujemy Twoją logikę z serwisu
import * as ProductService from '../services/product.service';

export const getProduct = async (req: Request, res: Response) => {
  try {
    const { barcode } = req.params; // Pobieramy kod kreskowy z adresu URL

    if (!barcode) {
      res.status(400).json({ error: "Brak kodu kreskowego" });
      return; 
    }

    // Wołamy Twoją funkcję z serwisu
    const product = await ProductService.getProductByBarcode(barcode);
    
    res.json(product); // Odsyłamy produkt do aplikacji
  } catch (error: any) {
    console.error(error);
    // Jeśli nie znaleziono produktu lub błąd bazy
    res.status(404).json({ error: error.message || "Produkt nie znaleziony" });
  }
};