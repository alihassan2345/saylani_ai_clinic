import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { patientService } from '../../services/patientService';
import {
  FiCalendar,
  FiFileText,
  FiStethoscope,
  FiClock,
  FiActivity,
  FiAlertTriangle,
  FiCheckCircle,
  FiChevronDown,
  FiChevronRight,
} from 'react-icons/fi';

const MedicalHistoryTimeline = ({ patientId, limit = 50 }) => {
  const [loading, setLoading] = useState(true);
  const [timeline, setTimeline] = useState([]);
  const [stats, setStats] = useState(null);
  const [patient, setPatient] = useState(null);
  const [expandedItems, setExpandedItems] = useState({});

  useEffect(() => {
    if (patientId) {
      fetchTimeline();
    }
  }, [patientId]);

  const fetchTimeline = async () => {
    try {
      setLoading(true);
      const response = await patientService.getMedicalHistoryTimeline(patientId, { limit });
      setTimeline(response.data.data.timeline);
      setStats(response.data.data.stats);
      setPatient(response.data.data.patient);
    } catch (error) {
      console.error('Failed to fetch timeline:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (itemId) => {
    setExpandedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const getEventIcon = (type) => {
    switch (type) {
      case 'appointment':
        return FiCalendar;
      case 'prescription':
        return FiFileText;
      case 'diagnosis':
        return FiStethoscope;
      default:
        return FiActivity;
    }
  };

  const getEventColor = (type, item) => {
    if (type === 'diagnosis') {
      if (item.riskLevel === 'critical' || item.riskLevel === 'high')
        return 'bg-danger-500 text-white';
      if (item.riskLevel === 'medium') return 'bg-warning-500 text-white';
      return 'bg-success-500 text-white';
    }
    switch (type) {
      case 'appointment':
        if (item.status === 'completed') return 'bg-success-500 text-white';
        if (item.status === 'cancelled') return 'bg-gray-400 text-white';
        return 'bg-primary-500 text-white';
      case 'prescription':
        if (item.status === 'active') return 'bg-success-500 text-white';
        if (item.status === 'expired') return 'bg-warning-500 text-white';
        return 'bg-medical-purple text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getEventBadge = (type, item) => {
    if (type === 'appointment' || type === 'prescription') {
      return (
        <span
          className={`badge badge-${
            item.status === 'completed' || item.status === 'active'
              ? 'success'
              : item.status === 'cancelled' || item.status === 'expired'
              ? 'warning'
              : 'primary'
          }`}
        >
          {item.status}
        </span>
      );
    }
    if (type === 'diagnosis' && item.riskLevel) {
      return (
        <span
          className={`badge badge-${
            item.riskLevel === 'high' || item.riskLevel === 'critical'
              ? 'danger'
              : item.riskLevel === 'medium'
              ? 'warning'
              : 'success'
          }`}
        >
          {item.riskLevel} risk
        </span>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!timeline || timeline.length === 0) {
    return (
      <div className="card text-center py-12">
        <FiClock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
        <h3 className="text-lg font-semibold text-gray-900">No medical history found</h3>
        <p className="text-gray-500 mt-2">This patient has no recorded medical events</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card text-center p-4">
            <FiCalendar className="w-6 h-6 mx-auto mb-2 text-primary-600" />
            <p className="text-xl font-bold">{stats.totalAppointments}</p>
            <p className="text-xs text-gray-500">Appointments</p>
          </div>
          <div className="card text-center p-4">
            <FiCheckCircle className="w-6 h-6 mx-auto mb-2 text-success-600" />
            <p className="text-xl font-bold">{stats.completedAppointments}</p>
            <p className="text-xs text-gray-500">Completed</p>
          </div>
          <div className="card text-center p-4">
            <FiFileText className="w-6 h-6 mx-auto mb-2 text-medical-purple" />
            <p className="text-xl font-bold">{stats.totalPrescriptions}</p>
            <p className="text-xs text-gray-500">Prescriptions</p>
          </div>
          <div className="card text-center p-4">
            <FiStethoscope className="w-6 h-6 mx-auto mb-2 text-warning-600" />
            <p className="text-xl font-bold">{stats.totalDiagnoses}</p>
            <p className="text-xs text-gray-500">AI Diagnoses</p>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-6">Medical History Timeline</h3>
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200"></div>

          <div className="space-y-6">
            {timeline.map((event) => {
              const Icon = getEventIcon(event.type);
              const isExpanded = expandedItems[event._id];

              return (
                <div key={`${event.type}-${event._id}`} className="relative flex gap-6">
                  {/* Icon */}
                  <div
                    className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 ${getEventColor(
                      event.type,
                      event
                    )}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>

                  {/* Content Card */}
                  <div className="flex-1 bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-gray-900">{event.title}</h4>
                          {getEventBadge(event.type, event)}
                        </div>
                        <p className="text-sm text-gray-600">{event.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(event.date).toLocaleDateString()}
                        </p>
                        {event.time && (
                          <p className="text-xs text-gray-500">{event.time}</p>
                        )}
                      </div>
                    </div>

                    {/* Doctor Info */}
                    {event.doctor && (
                      <p className="text-sm text-gray-600 mb-3">
                        <span className="font-medium">Dr.</span> {event.doctor.name}
                        {event.doctor.specialization && (
                          <span className="text-gray-500"> ({event.doctor.specialization})</span>
                        )}
                      </p>
                    )}

                    {/* Expandable Details */}
                    {(event.type === 'appointment' ||
                      event.type === 'prescription' ||
                      event.type === 'diagnosis') && (
                      <div className="mt-3">
                        <button
                          onClick={() => toggleExpand(event._id)}
                          className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                        >
                          {isExpanded ? (
                            <>
                              <FiChevronDown className="w-4 h-4" />
                              Show less
                            </>
                          ) : (
                            <>
                              <FiChevronRight className="w-4 h-4" />
                              Show details
                            </>
                          )}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 p-3 bg-white rounded border space-y-2">
                            {event.type === 'appointment' && (
                              <>
                                {event.diagnosis && (
                                  <p className="text-sm">
                                    <span className="font-medium">Diagnosis:</span>{' '}
                                    {event.diagnosis}
                                  </p>
                                )}
                                {event.treatment && (
                                  <p className="text-sm">
                                    <span className="font-medium">Treatment:</span> {event.treatment}
                                  </p>
                                )}
                                {event.followUp && (
                                  <p className="text-sm">
                                    <span className="font-medium">Follow-up:</span>{' '}
                                    {new Date(event.followUp.date).toLocaleDateString()}
                                    {event.followUp.notes && ` - ${event.followUp.notes}`}
                                  </p>
                                )}
                              </>
                            )}

                            {event.type === 'prescription' && (
                              <>
                                <p className="text-sm font-medium">Medicines:</p>
                                <ul className="text-sm text-gray-600 space-y-1">
                                  {event.medicines?.slice(0, 5).map((med, i) => (
                                    <li key={i}>
                                      • {med.name} - {med.dosage} ({med.frequency})
                                    </li>
                                  ))}
                                  {event.medicines?.length > 5 && (
                                    <li className="text-gray-400">
                                      +{event.medicines.length - 5} more...
                                    </li>
                                  )}
                                </ul>
                                {event.instructions && (
                                  <p className="text-sm">
                                    <span className="font-medium">Instructions:</span>{' '}
                                    {event.instructions}
                                  </p>
                                )}
                              </>
                            )}

                            {event.type === 'diagnosis' && (
                              <>
                                <p className="text-sm font-medium">Symptoms:</p>
                                <div className="flex flex-wrap gap-2">
                                  {event.symptoms?.slice(0, 10).map((symptom, i) => (
                                    <span
                                      key={i}
                                      className="text-xs bg-gray-100 px-2 py-1 rounded"
                                    >
                                      {symptom.name}
                                      {symptom.severity && ` (${symptom.severity})`}
                                    </span>
                                  ))}
                                </div>
                                {event.aiResponse?.possibleConditions?.length > 0 && (
                                  <>
                                    <p className="text-sm font-medium mt-2">
                                      Possible Conditions:
                                    </p>
                                    <ul className="text-sm text-gray-600 space-y-1">
                                      {event.aiResponse.possibleConditions
                                        .slice(0, 3)
                                        .map((condition, i) => (
                                          <li key={i}>
                                            • {condition.name} (
                                            {condition.probability || 'N/A'}% probability)
                                          </li>
                                        ))}
                                    </ul>
                                  </>
                                )}
                                {event.flags?.isHighRisk && (
                                  <div className="mt-2 p-2 bg-danger-50 border border-danger-200 rounded">
                                    <p className="text-sm text-danger-700 flex items-center gap-1">
                                      <FiAlertTriangle className="w-4 h-4" />
                                      High Risk Case
                                    </p>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicalHistoryTimeline;
