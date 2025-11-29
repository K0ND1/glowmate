import { Router } from 'express';
// DODAJ TUTAJ 'updateProfile' do listy importów:
import { getMe, updateMe, deleteMe, getSkincareRoutine, updateSkincareRoutine, updateProfile } from '../controllers/user.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken); // To jest super - chroni wszystko poniżej!

router.get('/me', getMe);
router.put('/me', updateMe);
router.delete('/me', deleteMe);
router.get('/me/skincare-routine', getSkincareRoutine);
router.put('/me/skincare-routine', updateSkincareRoutine);

// --- DODAJ TĘ LINIJKĘ (Zadanie: Profil użytkownika/Onboarding) ---
router.put('/profile', updateProfile); 

export default router;