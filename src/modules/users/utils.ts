import { UserModel } from "../auth/db";

// Get all users with optional filtering
export async function getAllUsers() {
  return await UserModel.find().select("-password");
}

// Get user by ID
export async function getUserById(id: string) {
  const user = await UserModel.findById(id).select("-password");
  if (!user) {
    throw new Error("User not found");
  }
  return user;
}

// Update user block status
export async function updateUserBlockStatus(id: string, isBlocked: boolean) {
  const user = await UserModel.findByIdAndUpdate(
    id, 
    { isBlocked }, 
    { new: true }
  ).select("-password");
  
  if (!user) {
    throw new Error("User not found");
  }
  return { user };
}

// Update user role
export async function updateUserRole(id: string, role: string) {
  const validRoles = ["admin", "donor", "volunteer"];
  if (!validRoles.includes(role)) {
    throw new Error("Invalid role");
  }
  
  const user = await UserModel.findByIdAndUpdate(
    id, 
    { role }, 
    { new: true }
  ).select("-password");
  
  if (!user) {
    throw new Error("User not found");
  }
  return { user };
}