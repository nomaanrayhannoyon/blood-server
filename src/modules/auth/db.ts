import mongoose from "mongoose";

// Connect to MongoDB
export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is required");
  }
  await mongoose.connect(uri);
  console.log("MongoDB connected successfully");
};

// User Schema
const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    bloodGroup: { type: String },
    district: { type: String },
    upazila: { type: String },
    avatar: { type: String },
    role: { type: String, enum: ["admin", "donor", "volunteer"], default: "donor" },
    isBlocked: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    id: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
UserSchema.index({ role: 1 });
UserSchema.index({ isBlocked: 1 });

export const UserModel = mongoose.model("User", UserSchema);

// Donation Request Schema
const DonationRequestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    bloodGroup: { type: String, required: true },
    unitsNeeded: { type: Number, default: 1 },
    location: { type: String },
    district: { type: String },
    upazila: { type: String },
    status: { type: String, enum: ["pending", "inProgress", "done", "canceled"], default: "pending" },
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    id: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

DonationRequestSchema.index({ status: 1 });
DonationRequestSchema.index({ bloodGroup: 1 });
DonationRequestSchema.index({ district: 1 });

export const DonationRequestModel = mongoose.model("DonationRequest", DonationRequestSchema);

// Donor Schema
const DonorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    totalDonations: { type: Number, default: 0 },
    lastDonationDate: { type: Date },
    totalUnitsDonated: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    id: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const DonorModel = mongoose.model("Donor", DonorSchema);

// Payment Record Schema
const PaymentRecordSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true },
    stripePaymentId: { type: String, required: true },
    status: { type: String, enum: ["pending", "succeeded", "failed"], default: "pending" },
    description: { type: String },
    stripeSessionId: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    id: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

PaymentRecordSchema.index({ stripePaymentId: 1 }, { unique: true });
PaymentRecordSchema.index({ userId: 1 });

export const PaymentRecordModel = mongoose.model("PaymentRecord", PaymentRecordSchema);

// Funding Record Schema
const FundingRecordSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    amount: { type: Number, required: true },
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    stripeSessionId: { type: String },
    status: { type: String, enum: ["pending", "completed", "failed"], default: "completed" },
    createdAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    id: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);
FundingRecordSchema.index({ stripeSessionId: 1 }, { sparse: true, unique: true });

export const FundingRecordModel = mongoose.model("FundingRecord", FundingRecordSchema);

export const db = mongoose;

console.log("Models loaded successfully - UserModel:", UserModel.modelName);