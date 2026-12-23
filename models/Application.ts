import mongoose, { Schema, type Document } from "mongoose";
import type { ApplicationStatus } from "@/lib/membership";

export interface IPerson { name: string; membershipNo: string; firmPhone: string }
export interface IAppDocument { kind: string; url: string; name: string }

/** A membership application sent from the website's "Become a member" form. */
export interface IApplication extends Document {
  appNo: string;
  category: string;
  status: ApplicationStatus;

  fullName: string;
  fatherName: string;
  cnic: string;
  ntn: string;
  dateOfBirth: string;
  gender: "Male" | "Female" | "";
  qualification: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  district: string;
  country: string;
  photo: string;
  /** Student card, honorary letter, etc.: what shows a free applicant qualifies. */
  proof: string;

  organization: string;
  designation: string;
  institution: string;
  program: string;

  firmName: string;
  nature: string;
  sectors: string[];
  businessAddress: string;
  businessDistrict: string;
  landAcres: string;
  officePhone: string;
  businessNtn: string;
  proposer: IPerson;
  seconder: IPerson;
  documents: IAppDocument[];

  payment: { amount: string; currency: string; mode: string; reference: string; date: string; screenshot: string };

  adminNote: string;
  reviewedBy: string;
  reviewedAt?: Date;
  member?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const str = { type: String, default: "", trim: true };
const PersonSchema = new Schema<IPerson>({ name: str, membershipNo: str, firmPhone: str }, { _id: false });

const ApplicationSchema = new Schema<IApplication>(
  {
    appNo: { type: String, required: true, unique: true },
    category: { type: String, required: true },
    status: { type: String, enum: ["new", "approved", "rejected"], default: "new", index: true },
    fullName: { ...str, required: true }, fatherName: str, cnic: str, ntn: str, dateOfBirth: str,
    gender: { type: String, enum: ["Male", "Female", ""], default: "" },
    qualification: str, phone: str, whatsapp: str, email: str, address: str, district: str, country: str, photo: str, proof: str,
    organization: str, designation: str, institution: str, program: str,
    firmName: str, nature: str, sectors: { type: [String], default: [] }, businessAddress: str, businessDistrict: str,
    landAcres: str, officePhone: str, businessNtn: str,
    proposer: { type: PersonSchema, default: () => ({}) },
    seconder: { type: PersonSchema, default: () => ({}) },
    documents: { type: [new Schema<IAppDocument>({ kind: str, url: str, name: str }, { _id: false })], default: [] },
    payment: {
      type: new Schema({ amount: str, currency: str, mode: str, reference: str, date: str, screenshot: str }, { _id: false }),
      default: () => ({}),
    },
    adminNote: str, reviewedBy: str, reviewedAt: Date,
    member: { type: Schema.Types.ObjectId, ref: "Member", default: undefined },
  },
  { timestamps: true },
);
ApplicationSchema.index({ createdAt: -1 });

const Application = (mongoose.models.Application as mongoose.Model<IApplication>) || mongoose.model<IApplication>("Application", ApplicationSchema);
export default Application;
