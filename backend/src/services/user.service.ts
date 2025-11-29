import prisma from "../lib/prisma";

// Typ danych, które przyjdą z aplikacji (Onboarding)
interface SkinProfileData {
  skinType: string;    // np. "Oily", "Dry"
  concerns: string[];  // np. ["Acne", "Wrinkles"]
  allergies: string[]; // np. ["Nuts", "Aloe"]
}

export const updateUserProfile = async (userId: string, data: SkinProfileData) => {
  // Aktualizujemy użytkownika o podanym ID
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      // Zapisujemy dane jako JSON w kolumnie skinProfile
      skinProfile: {
        type: data.skinType,
        concerns: data.concerns,
        allergies: data.allergies,
        updatedAt: new Date().toISOString()
      }
    },
    // Zwracamy tylko wybrane pola (bez hasła!)
    select: {
      id: true,
      name: true,
      email: true,
      skinProfile: true
    }
  });

  return updatedUser;
};