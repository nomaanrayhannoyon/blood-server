import { DonationRequestModel, DonorModel } from "../auth/db.js";
import { createDonationSchema, updateDonationSchema } from "./validation.js";
import type { z } from "zod";

export interface DonationFilters {
  status?: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  createdBy?: string;
  donorId?: string;
  mine?: boolean;
  userId?: string;
  page?: number | string;
  limit?: number | string;
}

export async function getAllDonationRequests(filters: DonationFilters = {}) {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));
  const query: any = {};

  if (filters.status) query.status = filters.status;
  if (filters.bloodGroup) query.bloodGroup = filters.bloodGroup;
  if (filters.district) query.district = filters.district;
  if (filters.upazila) query.upazila = filters.upazila;
  if (filters.createdBy) query.createdBy = filters.createdBy;
  if (filters.donorId) query.donorId = filters.donorId;
  if (filters.mine && filters.userId) {
    query.$or = [{ createdBy: filters.userId }, { donorId: filters.userId }];
  }

  const [requests, total] = await Promise.all([
    DonationRequestModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("donorId", "name email bloodGroup")
      .populate("createdBy", "name email bloodGroup"),
    DonationRequestModel.countDocuments(query),
  ]);

  return { requests, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getDonationRequestById(id: string) {
  const request = await DonationRequestModel.findById(id)
    .populate("donorId", "name email bloodGroup")
    .populate("createdBy", "name email bloodGroup");

  if (!request) throw new Error("Donation request not found");
  return request;
}

export async function createDonationRequest(
  input: z.infer<typeof createDonationSchema>,
  createdBy: string
) {
  const data = createDonationSchema.parse(input);
  const request = await DonationRequestModel.create({ ...data, createdBy, status: "pending" });
  return { request: await getDonationRequestById(String(request._id)) };
}

export async function updateDonationRequest(id: string, updates: any) {
  const existing = await DonationRequestModel.findById(id);
  if (!existing) throw new Error("Donation request not found");

  const data = updateDonationSchema.parse(updates);
  const previousStatus = existing.status;
  const nextStatus = data.status;

  if (nextStatus === "done" && previousStatus !== "done" && existing.donorId) {
    await DonorModel.findOneAndUpdate(
      { userId: existing.donorId },
      {
        $inc: {
          totalDonations: 1,
          totalUnitsDonated: existing.unitsNeeded || 1,
        },
        $set: { lastDonationDate: new Date() },
      },
      { upsert: true, new: true }
    );
  }

  const request = await DonationRequestModel.findByIdAndUpdate(
    id,
    { ...data, updatedAt: new Date() },
    { new: true, runValidators: true }
  )
    .populate("donorId", "name email bloodGroup")
    .populate("createdBy", "name email bloodGroup");

  return { request };
}

export async function deleteDonationRequest(id: string) {
  const request = await DonationRequestModel.findByIdAndDelete(id);
  if (!request) throw new Error("Donation request not found");
  return request;
}
