import { DonationRequestModel, UserModel, PaymentRecordModel, FundingRecordModel } from "../auth/db.js";

export async function getStatistics() {
  // Total donation requests
  const totalRequests = await DonationRequestModel.countDocuments();
  
  // Requests by status
  const pendingRequests = await DonationRequestModel.countDocuments({ status: "pending" });
  const inProgressRequests = await DonationRequestModel.countDocuments({ status: "inProgress" });
  const doneRequests = await DonationRequestModel.countDocuments({ status: "done" });
  const canceledRequests = await DonationRequestModel.countDocuments({ status: "canceled" });
  
  // Total users by role
  const totalDonors = await UserModel.countDocuments({ role: "donor" });
  const totalVolunteers = await UserModel.countDocuments({ role: "volunteer" });
  const totalAdmins = await UserModel.countDocuments({ role: "admin" });
  
  // Total payments
  const totalPayments = await PaymentRecordModel.countDocuments();
  const totalAmountCollected = await PaymentRecordModel.aggregate([
    { $match: { status: "succeeded" } },
    { $group: { _id: null, total: { $sum: "$amount" } } }
  ]);
  const totalCollected = totalAmountCollected.length > 0 ? totalAmountCollected[0].total : 0;
  
  // Total funding
  const totalFunding = await FundingRecordModel.aggregate([
    { $group: { _id: null, total: { $sum: "$amount" } } }
  ]);
  const fundingTotal = totalFunding.length > 0 ? totalFunding[0].total : 0;
  
  // Recent activity (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const recentRequests = await DonationRequestModel.countDocuments({
    createdAt: { $gte: sevenDaysAgo },
  });
  
  const recentPayments = await PaymentRecordModel.countDocuments({
    createdAt: { $gte: sevenDaysAgo },
  });
  
  return {
    totalRequests,
    pendingRequests,
    inProgressRequests,
    doneRequests,
    canceledRequests,
    totalDonors,
    totalVolunteers,
    totalAdmins,
    totalPayments,
    totalCollected: Number(totalCollected),
    fundingTotal: Number(fundingTotal),
    recentRequests,
    recentPayments,
  };
}