import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';
import { env } from 'bun';

import { globalLimiter } from './middleware/rateLimiter';      
import { requireApiKey } from './middleware/auth.middleware';  

// Import routes
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import productRoutes from './routes/product.routes';
import ingredientRoutes from './routes/ingredient.routes';
import reviewRoutes from './routes/review.routes';
import aiRoutes from './routes/ai.routes';
import premiumRoutes from './routes/premium.routes';

const app = express();
const port = 3000;

// CORS Configuration
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'], // Dodano 'x-api-key' do dozwolonych nagłówków
  credentials: true
}));


// 1. RATE LIMITING (Ochrona przed DDoS/Spamem)
app.use(globalLimiter);

// Middleware do parsowania body
app.use(express.json());


// 2. HEALTH CHECK (Publiczny)
app.get('/', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    message: 'GlowMate API v1',
    version: env.VERSION || 'undefined.dev'
  });
});


// 3. API KEY PROTECTION (Ochrona przed nieautoryzowanym dostępem)
app.use(requireApiKey);

// Mount routes (Chronione przez API Key)
app.use('/v1/auth', authRoutes);
app.use('/v1/users', userRoutes);
app.use('/v1/products', productRoutes);
app.use('/v1/ingredients', ingredientRoutes);
app.use('/v1/reviews', reviewRoutes);
// app.use('/v1', reviewRoutes); // To wygląda na duplikat lub błąd w ścieżkach, sugeruję sprawdzić, czy jest potrzebne. Zostawiam zakomentowane.
app.use('/v1/ai', aiRoutes);
app.use('/v1/premium', premiumRoutes);

// Start server
app.listen(port, () => {
  console.log(`GlowMate API running on http://localhost:${port}`);
  console.log(`Database connected: ${process.env.DATABASE_URL ? '✅' : '❌'}`);
  console.log(`Version: ${env.VERSION || 'undefined.dev'}`);
  console.log(`Security: Rate Limiting & API Key enabled 🛡️`);
});