import prisma from "../lib/prisma"; 
import bcrypt from "bcrypt";

export const register = async (email: string, passwordRaw: string, name: string) => {
  // 1. Sprawdź czy user istnieje
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("Użytkownik o takim emailu już istnieje");
  }

  // 2. Zahashuj hasło
  const hashedPassword = await bcrypt.hash(passwordRaw, 10);

  // 3. Stwórz usera
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
    },
  });

  return user;
};