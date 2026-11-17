import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { updateMyProfileApi } from '../../api/users';
import { changePasswordApi } from '../../api/auth';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import Card from '../../components/ui/Card';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import {
  CEIT_DEPARTMENTS,
  formatDateTime,
} from '../../components/features/dateFormatters';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(
    user?.department || CEIT_DEPARTMENTS[0]
  );
  const [position, setPosition] = useState(user?.position || 'Instructor');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    if (name.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }

    setProfileSaving(true);
    try {
      const res = await updateMyProfileApi({
        name: name.trim(),
        department,
        position,
      });
      setUser(res.data);
      showToast('Profile information updated successfully.', 'success');
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError('');

    if (!currentPassword) {
      setPwdError('Current password is required.');
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      setPwdError(
        'New password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwdError('New password and confirmation do not match.');
      return;
    }

    setPwdSaving(true);
    try {
      await changePasswordApi({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Your password has been updated.', 'success');
    } catch (err) {
      setPwdError(err.message || 'Failed to update password.');
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <PageContainer>
      <PageTitle
        title="My Account Profile"
        subtitle="View your CvSU-CEIT account information, update permitted profile details, or change your password."
      />

      <div className="two-col-grid">
        <Card title="Personal & Department Details">
          {profileError && (
            <div
              className="state-box state-box--error"
              style={{ padding: '0.75rem 1rem', marginBottom: '1rem', textAlign: 'left' }}
              role="alert"
            >
              {profileError}
            </div>
          )}

          <form onSubmit={handleSaveProfile} noValidate>
            <FormField
              id="prof-email"
              label="University Email Address (Read-Only)"
            >
              <Input id="prof-email" value={user?.email || ''} disabled />
            </FormField>

            <FormField id="prof-role" label="Assigned System Role (Read-Only)">
              <Input
                id="prof-role"
                value={
                  user?.role === 'admin'
                    ? "Administrator (CEIT Dean's Office)"
                    : 'Employee (Faculty / Staff)'
                }
                disabled
              />
            </FormField>

            <FormField id="prof-name" label="Full Name" required>
              <Input
                id="prof-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>

            <FormField id="prof-dept" label="CEIT Department / Unit" required>
              <Select
                id="prof-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                {CEIT_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField id="prof-pos" label="Position" required>
              <Select
                id="prof-pos"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="Professor">Professor</option>
                <option value="Instructor">Instructor</option>
                <option value="Staff">University Staff</option>
                {user?.role === 'admin' && (
                  <option value="Administrator">Administrator</option>
                )}
              </Select>
            </FormField>

            <p className="text-muted" style={{ fontSize: '0.82rem' }}>
              Last Login: {formatDateTime(user?.lastLoginAt)}
            </p>

            <div className="form-actions">
              <Button type="submit" variant="primary" loading={profileSaving}>
                Save Profile Changes
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Change Account Password">
          {pwdError && (
            <div
              className="state-box state-box--error"
              style={{ padding: '0.75rem 1rem', marginBottom: '1rem', textAlign: 'left' }}
              role="alert"
            >
              {pwdError}
            </div>
          )}

          <form onSubmit={handleChangePassword} noValidate>
            <FormField
              id="pwd-current"
              label="Current Password"
              required
            >
              <Input
                id="pwd-current"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </FormField>

            <FormField
              id="pwd-new"
              label="New Password"
              required
              hint="Minimum 8 characters with uppercase, lowercase, and a number."
            >
              <Input
                id="pwd-new"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </FormField>

            <FormField
              id="pwd-confirm"
              label="Confirm New Password"
              required
            >
              <Input
                id="pwd-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
              />
            </FormField>

            <div className="form-actions">
              <Button type="submit" variant="primary" loading={pwdSaving}>
                Update Password
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </PageContainer>
  );
}
