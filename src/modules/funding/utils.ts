import { FundingRecordModel } from "../auth/db";

export async function getFundingRecords() {
  return await FundingRecordModel.find()
    .sort({ createdAt: -1 })
    .limit(50);
}

export async function createFundingRecord(input: {
  title: string;
  description: string;
  amount: number;
  donorId?: string;
}) {
  const record = new FundingRecordModel({
    title: input.title,
    description: input.description,
    amount: input.amount,
    donorId: input.donorId,
  });
  
  await record.save();
  return record;
}