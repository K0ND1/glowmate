import { describe, it, expect, mock, beforeEach } from "bun:test";
import { register } from "./auth.service"; 

const mockCreate = mock();
const mockFindUnique = mock();

mock.module("../lib/prisma", () => ({
  default: {
    user: {
      findUnique: mockFindUnique,
      create: mockCreate,
    },
  },
}));

describe("Auth Service - Rejestracja", () => {
  

  beforeEach(() => {
    mockCreate.mockClear();
    mockFindUnique.mockClear();
  });

  it("powinien pomyślnie zarejestrować nowego użytkownika", async () => {
    
    mockFindUnique.mockResolvedValue(null);
    
    
    mockCreate.mockResolvedValue({
      id: "user-123",
      email: "nowy@test.pl",
      name: "Test User",
      password: "hashed_password_123"
    });

    
    const result = await register("nowy@test.pl", "haslo123", "Test User");


    expect(result).toBeDefined();
    expect(result.email).toBe("nowy@test.pl");
    

    expect(mockFindUnique).toHaveBeenCalledTimes(1);

    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it("powinien rzucić błąd, gdy email jest już zajęty", async () => {
   
    mockFindUnique.mockResolvedValue({ id: "existing-id", email: "zajety@test.pl" });

    expect(async () => {
      await register("zajety@test.pl", "haslo123", "Ktoś Tam");
    }).toThrow(); 
  });
});