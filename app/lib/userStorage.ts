import fs from "fs"
import path from "path"
import bcrypt from "bcryptjs"

const DATA_DIR = path.join(process.cwd(), "data")
const USERS_FILE = path.join(DATA_DIR, "users.json")

export interface User {
  id: string
  name: string
  email: string
  password: string // hashed
  role: string
  createdAt: string
}

// Ensure data directory exists
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

// Load users from file
function loadUsers(): User[] {
  ensureDataDir()

  if (!fs.existsSync(USERS_FILE)) {
    return []
  }

  try {
    const data = fs.readFileSync(USERS_FILE, "utf8")
    return JSON.parse(data)
  } catch (error) {
    console.error("Error loading users:", error)
    return []
  }
}

// Save users to file
function saveUsers(users: User[]) {
  ensureDataDir()

  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2))
  } catch (error) {
    console.error("Error saving users:", error)
    throw new Error("Failed to save user data")
  }
}

// Create a new user
export async function createUser(name: string, email: string, password: string): Promise<User> {
  const users = loadUsers()

  // Check if user already exists
  const existingUser = users.find((user) => user.email.toLowerCase() === email.toLowerCase())
  if (existingUser) {
    throw new Error("User with this email already exists")
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12)

  // Create new user
  const newUser: User = {
    id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: "student",
    createdAt: new Date().toISOString(),
  }

  users.push(newUser)
  saveUsers(users)

  return newUser
}

// Find user by email
export function findUserByEmail(email: string): User | null {
  const users = loadUsers()
  return users.find((user) => user.email.toLowerCase() === email.toLowerCase()) || null
}

// Find user by ID
export function findUserById(id: string): User | null {
  const users = loadUsers()
  return users.find((user) => user.id === id) || null
}

// Verify user password
export async function verifyPassword(user: User, password: string): Promise<boolean> {
  return bcrypt.compare(password, user.password)
}

// Get all users (for admin purposes)
export function getAllUsers(): Omit<User, "password">[] {
  const users = loadUsers()
  return users.map(({ password, ...user }) => user)
}
