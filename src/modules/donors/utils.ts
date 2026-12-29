import { UserModel, DonorModel, DonationRequestModel } from "../auth/db";

export async function getDonorById(id: string) {
  const user = await UserModel.findById(id).select("-password");
  if (!user) {
    throw new Error("User not found");
  }
  
  const donor = await DonorModel.findOne({ userId: id }).select("-__v");
  
  let totalDonations = 0;
  if (donor) {
    totalDonations = donor.totalDonations;
  } else {
    // Count donation requests created by this user
    const requests = await DonationRequestModel.countDocuments({ createdBy: id });
    totalDonations = requests;
  }
  
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    bloodGroup: user.bloodGroup,
    district: user.district,
    upazila: user.upazila,
    avatar: user.avatar,
    role: user.role,
    isBlocked: user.isBlocked,
    totalDonations,
  };
}

export async function searchDonors(filters: {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}) {
  const query: any = {};
  
  if (filters.bloodGroup) query.bloodGroup = filters.bloodGroup;
  if (filters.district) query.district = filters.district;
  if (filters.upazila) query.upazila = filters.upazila;
  
  // Only return non-blocked users
  query.isBlocked = false;
  
  const users = await UserModel.find(query)
    .select("-password")
    .limit(20);
  
  const donors = await Promise.all(users.map(async (user) => {
    const donor = await DonorModel.findOne({ userId: user._id }).select("-__v");
    let totalDonations = 0;
    if (donor) {
      totalDonations = donor.totalDonations;
    } else {
      const requests = await DonationRequestModel.countDocuments({ createdBy: user._id });
      totalDonations = requests;
    }
    
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      bloodGroup: user.bloodGroup,
      district: user.district,
      upazila: user.upazila,
      avatar: user.avatar,
      role: user.role,
      isBlocked: user.isBlocked,
      totalDonations,
    };
  }));
  
  return donors;
}