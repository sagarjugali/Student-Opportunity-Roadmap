import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { OrganizationProfileForm } from '../components/OrganizationProfileForm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AcademicStage, CareerGoal } from '../types';

const ACADEMIC_STAGES: Array<AcademicStage | ''> = [
  '',
  'Class 10',
  'Class 11',
  'Class 12',
  'Undergraduate',
  'Postgraduate',
];

const STREAMS = ['', 'Science', 'Commerce', 'Arts', 'Engineering', 'Medicine', 'Law', 'Other'];

const CATEGORIES = ['', 'General', 'OBC', 'SC', 'ST', 'EWS', 'Minority', 'Prefer not to specify'];

const GENDERS = ['', 'Female', 'Male', 'Non-Binary', 'Prefer not to specify'];

const CAREER_GOALS: Array<CareerGoal | ''> = [
  '',
  'Engineering',
  'Medicine',
  'Law',
  'Commerce',
  'Arts',
  'Science',
  'Government Services',
  'Other',
];

const INDIAN_STATES = [
  'Karnataka',
  'Andhra Pradesh',
  'Delhi',
  'Gujarat',
  'Kerala',
  'Maharashtra',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
  'Other Indian States',
];

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('Karnataka');
  const [district, setDistrict] = useState('');
  const [academicStage, setAcademicStage] = useState<AcademicStage | ''>('');
  const [studentClass, setStudentClass] = useState('');
  const [stream, setStream] = useState('');
  const [percentage, setPercentage] = useState('');
  const [category, setCategory] = useState('');
  const [gender, setGender] = useState('');
  const [familyIncome, setFamilyIncome] = useState('');
  const [careerGoal, setCareerGoal] = useState<CareerGoal | ''>('');
  const [preferredField, setPreferredField] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name || '');
    setPhone(user.phone || '');
    setState(user.state || 'Karnataka');
    setDistrict(user.district || '');
    setAcademicStage(user.academic_stage || '');
    setStudentClass(user.student_class || '');
    setStream(user.stream || '');
    setPercentage(user.percentage !== null && user.percentage !== undefined ? String(user.percentage) : '');
    setCategory(user.category || '');
    setGender(user.gender || '');
    setFamilyIncome(
      user.family_income !== null && user.family_income !== undefined ? String(user.family_income) : ''
    );
    setCareerGoal(user.career_goal || '');
    setPreferredField(user.preferred_field || '');
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    }

    let parsedPercentage: number | null = null;
    if (percentage.trim() !== '') {
      const num = Number(percentage);
      if (Number.isNaN(num) || num < 0 || num > 100) {
        nextErrors.percentage = 'Enter a valid percentage between 0 and 100.';
      } else {
        parsedPercentage = num;
      }
    }

    let parsedIncome: number | null = null;
    if (familyIncome.trim() !== '') {
      const num = Number(familyIncome);
      if (Number.isNaN(num) || num < 0) {
        nextErrors.familyIncome = 'Enter a valid non-negative annual family income in INR.';
      } else {
        parsedIncome = num;
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    const result = await updateProfile({
      full_name: fullName.trim(),
      phone: phone.trim(),
      state,
      district: district.trim(),
      academic_stage: academicStage,
      student_class: studentClass.trim(),
      stream,
      percentage: parsedPercentage,
      category,
      gender,
      family_income: parsedIncome,
      career_goal: careerGoal,
      preferred_field: preferredField.trim(),
    });
    setSaving(false);

    if (result.error) {
      showToast(result.error, 'error');
      return;
    }

    showToast('Profile saved. Eligibility checks and roadmap updated.', 'success');
  };

  if (user?.role === 'Organization') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <p className="text-sm font-semibold text-[#1D4ED8]">Organization Verification &amp; Identity</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#0F2547]">
            Organization Account Profile
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Provide your legal identity, registered office communication details, and KYC
            verification documents for manual review by platform administrators.
          </p>
        </div>

        <OrganizationProfileForm />
      </div>
    );
  }

  const isAdminAccount = user?.role === 'Admin';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <p className="text-sm font-semibold text-[#1D4ED8]">Account Profile</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#0F2547]">
          {isAdminAccount ? 'Administrator Account Profile' : 'Student Profile'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {isAdminAccount
            ? 'Manage your platform administrator contact details.'
            : 'Keep your academic details up to date so the rule-based eligibility engine and roadmap display accurate guidance.'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8 space-y-8"
      >
        {/* Basic Details */}
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F2547]">Personal Details</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-[#0F2547]">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547]"
              />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-sm font-medium text-[#0F2547]">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="mt-1.5 w-full rounded-lg border border-[#E2EBF5] bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-sm font-medium text-[#0F2547]">
                Phone Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 00000"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="prof-state" className="block text-sm font-medium text-[#0F2547]">
                State
              </label>
              <select
                id="prof-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2547]"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-district" className="block text-sm font-medium text-[#0F2547]">
                District
              </label>
              <input
                id="prof-district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g., Bengaluru Urban, Mysuru, Dharwad"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547]"
              />
            </div>
          </div>
        </div>

        {!isAdminAccount && (
          <>
            {/* Academic Information */}
            <div className="border-t border-[#EDF2F8] pt-7">
              <h2 className="font-display text-lg font-bold text-[#0F2547]">
                Academic &amp; Eligibility Information
              </h2>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-stage" className="block text-sm font-medium text-[#0F2547]">
                    Academic Stage
                  </label>
                  <select
                    id="prof-stage"
                    value={academicStage}
                    onChange={(e) => setAcademicStage(e.target.value as AcademicStage | '')}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2547]"
                  >
                    {ACADEMIC_STAGES.map((st) => (
                      <option key={st || 'blank'} value={st}>
                        {st || 'Select academic stage'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-class" className="block text-sm font-medium text-[#0F2547]">
                    Class / Year
                  </label>
                  <input
                    id="prof-class"
                    type="text"
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    placeholder="e.g., 1st PUC, Class 12, 2nd Year B.E."
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547]"
                  />
                </div>

                <div>
                  <label htmlFor="prof-stream" className="block text-sm font-medium text-[#0F2547]">
                    Stream
                  </label>
                  <select
                    id="prof-stream"
                    value={stream}
                    onChange={(e) => setStream(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2547]"
                  >
                    {STREAMS.map((item) => (
                      <option key={item || 'blank'} value={item}>
                        {item || 'Select stream'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="prof-percentage"
                    className="block text-sm font-medium text-[#0F2547]"
                  >
                    Academic Percentage (%)
                  </label>
                  <input
                    id="prof-percentage"
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={percentage}
                    onChange={(e) => setPercentage(e.target.value)}
                    placeholder="e.g., 85.5"
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] tabular-nums"
                  />
                  {errors.percentage && (
                    <p className="mt-1 text-xs text-red-600">{errors.percentage}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prof-category"
                    className="block text-sm font-medium text-[#0F2547]"
                  >
                    Category
                  </label>
                  <select
                    id="prof-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2547]"
                  >
                    {CATEGORIES.map((item) => (
                      <option key={item || 'blank'} value={item}>
                        {item || 'Select category'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-gender" className="block text-sm font-medium text-[#0F2547]">
                    Gender
                  </label>
                  <select
                    id="prof-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2547]"
                  >
                    {GENDERS.map((item) => (
                      <option key={item || 'blank'} value={item}>
                        {item || 'Select gender'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-income" className="block text-sm font-medium text-[#0F2547]">
                    Annual Family Income (INR)
                  </label>
                  <input
                    id="prof-income"
                    type="number"
                    min="0"
                    step="1000"
                    value={familyIncome}
                    onChange={(e) => setFamilyIncome(e.target.value)}
                    placeholder="e.g., 350000"
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] tabular-nums"
                  />
                  {errors.familyIncome && (
                    <p className="mt-1 text-xs text-red-600">{errors.familyIncome}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Career Goal & Preferred Field */}
            <div className="border-t border-[#EDF2F8] pt-7">
              <h2 className="font-display text-lg font-bold text-[#0F2547]">
                Career &amp; Roadmap Goals
              </h2>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-goal" className="block text-sm font-medium text-[#0F2547]">
                    Career Goal
                  </label>
                  <select
                    id="prof-goal"
                    value={careerGoal}
                    onChange={(e) => setCareerGoal(e.target.value as CareerGoal | '')}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2547]"
                  >
                    {CAREER_GOALS.map((goal) => (
                      <option key={goal || 'blank'} value={goal}>
                        {goal || 'Select career goal'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-field" className="block text-sm font-medium text-[#0F2547]">
                    Preferred Field / Specialization
                  </label>
                  <input
                    id="prof-field"
                    type="text"
                    value={preferredField}
                    onChange={(e) => setPreferredField(e.target.value)}
                    placeholder="e.g., Computer Science, Clinical Medicine, Corporate Law"
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547]"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        <div className="flex items-center justify-end border-t border-[#EDF2F8] pt-6">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
