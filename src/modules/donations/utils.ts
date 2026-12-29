import { DonationRequestModel } from "../auth/db";

interface CreateDonationRequestInput {
  title: string;
  description: string;
  bloodGroup: string;
  unitsNeeded: number;
  district: string;
  upazila: string;
  donorId?: string;
  createdBy: string;
}

interface FilterOptions {
  status?: string;
  bloodGroup?: string;
  district?: string;
}

export async function getAllDonationRequests(filters: FilterOptions = {}) {
  const query: any = {};
  
  if (filters.status) query.status = filters.status;
  if (filters.bloodGroup) query.bloodGroup = filters.bloodGroup;
  if (filters.district) query.district = filters.district;
  
  // Donors can only see their own requests unless they're admin
  // This will be filtered at the route level based on user role
  
  return await DonationRequestModel.find(query)
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("donorId", "name email bloodGroup")
    .populate("createdBy", "name email");
}

export async function getDonationRequestById(id: string) {
  const request = await DonationRequestModel.findById(id)
    .populate("donorId", "name email bloodGroup")
    .populate("createdBy", "name email");
  
  if (!request) {
    throw new Error("Donation request not found");
  }
  return request;
}

export async function createDonationRequest(input: CreateDonationRequestInput) {
  const request = new DonationRequestModel({
    title: input.title,
    description: input.description,
    bloodGroup: input.bloodGroup,
    unitsNeeded: input.unitsNeeded || 1,
    district: input.district,
    upazila: input.upazila,
    status: "pending",
    donorId: input.donorId,
    createdBy: input.createdBy,
  });
  
  await request.save();
  return { request };
}

export async function updateDonationRequest(id: string, updates: any) {
  const request = await DonationRequestModel.findByIdAndUpdate(
    id, 
    { ...updates, updatedAt: new Date() }, 
    { new: true }
  )
    .populate("donorId", "name email bloodGroup")
    .populate("createdBy", "name email");
  
  if (!request) {
    throw new Error("Donation request not found");
  }
  return { request };
}

export async function deleteDonationRequest(id: string) {
  const request = await DonationRequestModel.findByIdAndDelete(id);
  
  if (!request) {
    throw new Error("Donation request not found");
  }
  return request;
}