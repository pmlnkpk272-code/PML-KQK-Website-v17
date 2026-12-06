/** Membership form rules — used by the form in the browser and again by the server. */
import { CNIC_RE, EMAIL_RE, PHONE_RE, ageFrom } from "./validation";

export const PROVINCE_OPTIONS = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Gilgit-Baltistan", "Azad Jammu & Kashmir"];
export const EDUCATION_OPTIONS = ["Matric / O-Level", "Intermediate / A-Level", "Bachelor's Degree", "Master's Degree", "PhD / Post-Doctorate", "Diploma / Vocational", "Other"];
export const OCCUPATION_OPTIONS = ["Student", "Government Employee", "Private Sector", "Business / Self-Employed", "Lawyer / Legal Professional", "Doctor / Healthcare", "Teacher / Academic", "Journalist / Media", "Agriculturist / Farmer", "Retired", "Other"];
export const GENDER_OPTIONS = ["Male", "Female", "Transgender / Khawaja Sira"];

export interface ApplicationInput {
  fullName: string;
  guardianName: string;
  dob: string;
  gender: string;
  cnic: string;
  phone: string;
  email: string;
  province: string;
  district: string;
  city: string;
  address: string;
  education: string;
  occupation: string;
  category: string;
  photo: string;
  declaration: boolean;
}

export function validateApplication(f: ApplicationInput, categories: string[]) {
  const e: Partial<Record<keyof ApplicationInput, string>> = {};
  const len = (v: string, min: number, max: number) => v.trim().length >= min && v.trim().length <= max;
  if (!len(f.fullName, 3, 100)) e.fullName = "Enter your full name.";
  if (!len(f.guardianName, 3, 100)) e.guardianName = "Enter your father's / guardian's name.";
  if (!f.dob || !/^\d{4}-\d{2}-\d{2}$/.test(f.dob)) e.dob = "Date of birth is required.";
  else if (ageFrom(f.dob) < 18) e.dob = "You must be at least 18 years old.";
  else if (ageFrom(f.dob) > 110) e.dob = "Enter a valid date of birth.";
  if (!GENDER_OPTIONS.includes(f.gender)) e.gender = "Select your gender.";
  if (!CNIC_RE.test(f.cnic)) e.cnic = "CNIC must be in the format 12345-1234567-1.";
  if (!PHONE_RE.test(f.phone.replace(/\s/g, ""))) e.phone = "Enter a valid mobile number, e.g. 0300-1234567.";
  if (f.email && (!EMAIL_RE.test(f.email) || f.email.length > 120)) e.email = "Enter a valid email address.";
  if (!PROVINCE_OPTIONS.includes(f.province)) e.province = "Select your province.";
  if (!len(f.district, 2, 60)) e.district = "Enter your district.";
  if (!len(f.city, 2, 60)) e.city = "Enter your city.";
  if (!len(f.address, 8, 300)) e.address = "Enter your complete address.";
  if (!EDUCATION_OPTIONS.includes(f.education)) e.education = "Select your education.";
  if (!OCCUPATION_OPTIONS.includes(f.occupation)) e.occupation = "Select your occupation.";
  if (!categories.includes(f.category)) e.category = "Select a membership category.";
  if (!f.photo) e.photo = "A passport-size photograph is required.";
  if (!f.declaration) e.declaration = "You must accept the declaration.";
  return e;
}
