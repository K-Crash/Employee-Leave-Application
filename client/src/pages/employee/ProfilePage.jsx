import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { changePasswordApi } from '../../api/auth';
import PageContainer from '../../components/layout/PageContainer';
import PageTitle from '../../components/layout/PageTitle';
import Card from '../../components/ui/Card';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { formatDateTime } from '../../components/features/dateFormatters';

export default function ProfilePage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');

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
        subtitle="View your registered CvSU-CEIT account information or update your account password."
        actions={
          user?.role === 'admin' ? (
            <Link to="/admin/employees" className="btn btn--primary">
              Manage Employee Profiles →
            </Link>
          ) : null
        }
      />

      <div className="two-col-grid">
        <Card title="Personal & Department Details (Read-Only)">
          <p className="text-muted" style={{ fontSize: '0.86rem', marginBottom: '1rem' }}>
            {user?.role === 'admin'
              ? 'To edit employee profile information (full name, CEIT department, or position), open the Employees directory.'
              : "Profile details are managed exclusively by the CEIT Dean's Office Administrator. Contact the administrator if any information requires updating."}
          </p>

          <FormField id="prof-name" label="Registered Full Name">
            <Input
              id="prof-name"
              value={user?.name || ''}
              disabled
              readOnly
            />
          </FormField>

          <FormField id="prof-email" label="University Email Address">
            <Input
              id="prof-email"
              value={user?.email || ''}
              disabled
              readOnly
            />
          </FormField>

          <FormField id="prof-role" label="Assigned System Role">
            <Input
              id="prof-role"
              value={
                user?.role === 'admin'
                  ? "Administrator (CEIT Dean's Office)"
                  : 'Employee (Faculty / Staff)'
              }
              disabled
              readOnly
            />
          </FormField>

          <FormField id="prof-sex" label="Sex">
            <Input
              id="prof-sex"
              value={
                user?.sex ||
                'Not Set — Please contact the administrator to update your profile.'
              }
              disabled
              readOnly
            />
          </FormField>

          <FormField id="prof-dept" label="Assigned CEIT Department / Unit">
            <Input
              id="prof-dept"
              value={user?.department || ''}
              disabled
              readOnly
            />
          </FormField>

          <FormField id="prof-pos" label="Assigned Position">
            <Input
              id="prof-pos"
              value={user?.position || ''}
              disabled
              readOnly
            />
          </FormField>

          <p className="text-muted" style={{ fontSize: '0.82rem', marginTop: '0.75rem', marginBottom: 0 }}>
            Last Login: <strong>{formatDateTime(user?.lastLoginAt)}</strong>
          </p>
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
