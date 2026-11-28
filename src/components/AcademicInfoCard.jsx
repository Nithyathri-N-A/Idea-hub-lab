import {
  BuildingIcon,
  CalendarIcon,
  GraduationCapIcon,
  HashIcon,
  MapPinIcon,
} from './Icons.jsx';
import './AcademicInfoCard.css';

/**
 * Displays the student's academic details in a responsive grid.
 */
function AcademicInfoCard({ city, college, branch, yearOfStudy, usn }) {
  const fields = [
    { label: 'City', value: city, icon: MapPinIcon },
    { label: 'College', value: college, icon: BuildingIcon },
    { label: 'Branch', value: branch, icon: GraduationCapIcon },
    { label: 'Year of Study', value: yearOfStudy, icon: CalendarIcon },
    { label: 'USN (University Seat Number)', value: usn, icon: HashIcon },
  ];

  return (
    <section className="profile-card" aria-labelledby="academic-info-heading">
      <div className="profile-card-header">
        <div>
          <h3 id="academic-info-heading" className="profile-card-title">
            Academic Information
          </h3>
          <p className="profile-card-subtitle">
            Institution and enrollment details
          </p>
        </div>
      </div>

      <dl className="academic-grid">
        {fields.map((field) => {
          const Icon = field.icon;
          return (
            <div key={field.label} className="academic-item">
              <dt className="academic-label">
                <span className="academic-icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
                <span>{field.label}</span>
              </dt>
              <dd className="academic-value">{field.value || 'Not provided'}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export default AcademicInfoCard;
