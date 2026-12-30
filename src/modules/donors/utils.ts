import { UserModel, DonorModel, DonationRequestModel } from "../auth/db.js";
import { normalizeDistrict } from "../../constants/locations.js";

function buildDonor(user: any, totalDonations: number, lastDonationDate?: Date | null) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    bloodGroup: user.bloodGroup,
    district: user.district,
    upazila: user.upazila,
    avatar: user.avatar,
    role: user.role,
    isBlocked: user.isBlocked,
    totalDonations,
    lastDonationDate: lastDonationDate || null,
  };
}

async function getDonationStats(userId: string) {
  const donor = await DonorModel.findOne({ userId }).select("totalDonations lastDonationDate");
  if (donor) {
    return {
      totalDonations: donor.totalDonations || 0,
      lastDonationDate: donor.lastDonationDate,
    };
  }
  const requests = await DonationRequestModel.countDocuments({
    $or: [{ createdBy: userId }, { donorId: userId }],
    status: "done",
  });
  return { totalDonations: requests, lastDonationDate: undefined };
}

export async function getDonorById(id: string) {
  const user = await UserModel.findById(id).select("-password");
  if (!user) throw new Error("Donor not found");
  const stats = await getDonationStats(id);
  return buildDonor(user, stats.totalDonations, stats.lastDonationDate);
}

export async function searchDonors(filters: {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  name?: string;
  page?: number | string;
  limit?: number | string;
}) {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 12));
  const query: any = { isBlocked: false, role: { $in: ["donor", "volunteer", "admin"] } };

  if (filters.bloodGroup) query.bloodGroup = filters.bloodGroup;
  if (filters.district) query.district = normalizeDistrict(filters.district);
  if (filters.upazila) query.upazila = filters.upazila;
  if (filters.name) query.name = { $regex: filters.name, $options: "i" };
  if (filters.bloodGroup) query.bloodGroup = filters.bloodGroup;

  const [users, total] = await Promise.all([
    UserModel.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    UserModel.countDocuments(query),
  ]);

  const donors = await Promise.all(
    users.map(async (user) => {
      const stats = await getDonationStats(String(user._id));
      return buildDonor(user, stats.totalDonations, stats.lastDonationDate);
    })
  );

  return { donors, total, page, limit, totalPages: Math.ceil(total / limit) };
}
