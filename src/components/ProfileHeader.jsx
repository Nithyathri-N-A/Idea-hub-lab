import { useRef, useState } from 'react';
import { readImageFileAsDataUrl } from '../utils/profileValidation.js';
import { CameraIcon, EditIcon, UserIcon } from './Icons.jsx';
import './ProfileHeader.css';

/**
 * Displays the student's avatar (or default icon), photo upload/change controls,
 * name below the photo, Student ID, and Edit Profile trigger.
 */
function ProfileHeader({
  fullName,
  studentId,
  avatarUrl,
  branch,
  college,
  onPhotoChange,
  onEditClick,
}) {
  const fileInputRef = useRef(null);
  const [photoError, setPhotoError] = useState('');

  async function handleFileSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      setPhotoError('');
      const dataUrl = await readImageFileAsDataUrl(file);
      onPhotoChange(dataUrl);
    } catch (error) {
      setPhotoError(error.message);
    }
  }

  return (
    <section className="profile-header-card" aria-label="Student profile summary">
      <div className="profile-header-banner" aria-hidden="true" />

      <div className="profile-header-body">
        <div className="profile-identity-block">
          <div className="profile-avatar-wrapper">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`${fullName} profile`}
                className="profile-avatar-img"
              />
            ) : (
              <div
                className="profile-avatar-placeholder"
                role="img"
                aria-label="Default student profile icon"
              >
                <UserIcon size={48} />
              </div>
            )}

            <button
              type="button"
              className="profile-avatar-upload-badge"
              onClick={() => fileInputRef.current?.click()}
              title={avatarUrl ? 'Change profile photo' : 'Upload profile photo'}
              aria-label={avatarUrl ? 'Change profile photo' : 'Upload profile photo'}
            >
              <CameraIcon size={16} />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="profile-file-input"
              onChange={handleFileSelect}
              aria-label="Upload profile photo"
            />
          </div>

          <div className="profile-name-block">
            <h2 className="profile-student-name">{fullName}</h2>
            <p className="profile-student-id">
              Student ID: <span>{studentId}</span>
            </p>
            <p className="profile-student-meta">
              {branch} &bull; {college}
            </p>
          </div>

          <div className="profile-photo-actions">
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <CameraIcon size={15} />
              <span>{avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
            </button>
            {avatarUrl && (
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={() => {
                  setPhotoError('');
                  onPhotoChange('');
                }}
              >
                Remove
              </button>
            )}
          </div>

          {photoError && (
            <p className="profile-photo-error" role="alert">
              {photoError}
            </p>
          )}
        </div>

        <div className="profile-header-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={onEditClick}
          >
            <EditIcon size={16} />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>
    </section>
  );
}

export default ProfileHeader;
